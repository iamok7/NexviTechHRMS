from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from hrms_api.extensions import db
from hrms_api.services.face_attendance_service import FaceAttendanceService
from hrms_api.services.face_enrollment_service import FaceEnrollmentService
from hrms_api.models.face_profile import EmployeeFaceProfile
from hrms_api.models.face_log import FaceAttendanceLog
from hrms_api.common.auth import requires_roles, requires_perms
from hrms_api.models.employee import Employee
from hrms_api.models.user import User

bp = Blueprint("attendance_face", __name__, url_prefix="/api/v1/attendance/face")

def _fail(msg, status=400):
    return jsonify({"success": False, "error": {"message": msg}}), status

def _ok(data=None, **kwargs):
    res = {"success": True}
    if data is not None:
        res["data"] = data
    res.update(kwargs)
    return jsonify(res)

# --- Enrollment Endpoints ---

@bp.post("/enroll")
@requires_roles("admin", "hr") 
def enroll_face():
    # multipart/form-data
    # company_id, employee_id, images[], provider (opt), label (opt)
    
    if "images[]" not in request.files and "image" not in request.files:
        return _fail("No images provided")
    
    files = request.files.getlist("images[]")
    if not files and "image" in request.files:
        files = [request.files["image"]]
        
    emp_id = request.form.get("employee_id")
    company_id = request.form.get("company_id")
    
    if not emp_id or not company_id:
        return _fail("employee_id and company_id are required")
        
    label = request.form.get("label")
    provider = request.form.get("provider", "internal")
    
    try:
        res = FaceEnrollmentService.enroll_faces_for_employee(
            company_id=int(company_id),
            employee_id=int(emp_id),
            images=files,
            provider=provider,
            label=label,
            current_user_id=get_jwt_identity()
        )
        if not res["success"]:
            return _fail(res.get("error", "Enrollment failed"))
        return _ok(res)
    except Exception as e:
        return _fail(str(e), 500)

@bp.get("/enrollments")
@requires_roles("admin", "hr")
def list_enrollments():
    emp_id = request.args.get("employee_id", type=int)
    company_id = request.args.get("company_id", type=int)
    
    if not emp_id or not company_id:
        return _fail("employee_id and company_id are required")
        
    data = FaceEnrollmentService.get_enrollments(company_id, emp_id)
    return _ok(data)

# --- Punch Endpoints ---

@bp.post("/punch")
# @jwt_required() # Optional? Kiosk might use device token or public API with code?
# For now, let's keep it open or require generic auth?
# Spec says "device_code (optional; required for kiosks)".
# If mobile, we likely have JWT.
def submit_punch():
    # multipart/form-data
    # company_id, device_code, lat, lng, captured_at, image
    
    if "image" not in request.files:
        return _fail("No image provided")
        
    company_id = request.form.get("company_id", type=int)
    employee_id = request.form.get("employee_id", type=int) # Extract employee_id

    if not company_id:
        return _fail("company_id is required")
        
    device_code = request.form.get("device_code")
    lat = request.form.get("latitude", type=float)
    lng = request.form.get("longitude", type=float)
    captured_at_str = request.form.get("captured_at")
    
    captured_at = None
    if captured_at_str:
        try:
            captured_at = datetime.fromisoformat(captured_at_str.replace("Z", "+00:00"))
        except:
            pass
            
    try:
        res = FaceAttendanceService.process_face_punch(
            company_id=company_id,
            image_file=request.files["image"],
            device_code=device_code,
            latitude=lat,
            longitude=lng,
            captured_at=captured_at,
            current_user_id=None, # Could extract from JWT if present
            employee_id=employee_id # Pass employee_id
        )
        
        if not res["success"]:
            return _fail(res.get("error", "Punch failed"))
            
        return _ok(res)
    except Exception as e:
        return _fail(str(e), 500)

@bp.post("/verify")
def verify_face():
    if "image" not in request.files:
        return _fail("No image provided")
        
    try:
        res = FaceAttendanceService.verify_face_match(request.files["image"])
        if not res["success"]:
            return _fail(res.get("error", "Verification failed"))
        return _ok(res)
    except Exception as e:
        return _fail(str(e), 500)

# --- Legacy/Admin Endpoints ---

@bp.get("/logs")
@requires_roles("admin", "hr")
def list_logs():
    q = FaceAttendanceLog.query
    
    emp_id = request.args.get("employee_id", type=int)
    if emp_id:
        q = q.filter(FaceAttendanceLog.employee_id == emp_id)
        
    date_str = request.args.get("date")
    if date_str:
        try:
            d = datetime.strptime(date_str, "%Y-%m-%d").date()
            q = q.filter(db.func.date(FaceAttendanceLog.created_at) == d)
        except:
            pass
            
    status = request.args.get("status") # MARKED, REJECTED
    if status:
        q = q.filter(FaceAttendanceLog.result == status)
        
    page = request.args.get("page", 1, type=int)
    limit = request.args.get("limit", 50, type=int)
    
    pagination = q.order_by(FaceAttendanceLog.created_at.desc()).paginate(page=page, per_page=limit, error_out=False)
    
    items = []
    for log in pagination.items:
        items.append({
            "id": log.id,
            "employee_id": log.employee_id,
            "employee_name": f"{log.employee.first_name} {log.employee.last_name}" if log.employee else None,
            "at": log.created_at.isoformat(),
            "result": log.result,
            "face_status": log.face_status,
            "location_status": log.location_status,
            "distance_m": log.distance_m,
            "punch_id": log.punch_id,
            "error_message": log.error_message,
            "device_code": log.device_code
        })
        
    return _ok(items, meta={"page": page, "limit": limit, "total": pagination.total})
