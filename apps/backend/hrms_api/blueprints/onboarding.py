from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from hrms_api.extensions import db
from hrms_api.models.onboarding_request import OnboardingRequest
from hrms_api.models.user import User
from hrms_api.models.master import Department, Designation

bp = Blueprint("onboarding", __name__, url_prefix="/api/v1/onboarding")

# --- Helpers ---
def _ok(data=None, **kwargs):
    payload = {"success": True}
    if data is not None:
        payload["data"] = data
    payload.update(kwargs)
    return jsonify(payload), 200

def _fail(msg, code=400):
    return jsonify({"success": False, "error": {"message": msg}}), code

# --- Endpoints ---

@bp.post("/request")
@jwt_required()
def create_request():
    """
    Supervisor creates a new onboarding request.
    Payload: { first_name, last_name, email, phone, department_id, designation_id }
    """
    user_id = int(get_jwt_identity())
    
    # Handle both JSON (legacy/web) and Multipart (mobile with files)
    if request.content_type and 'multipart/form-data' in request.content_type:
        req_data = request.form
    else:
        req_data = request.get_json() or {}

    required = ["first_name", "email", "department_id", "designation_id"]
    for f in required:
        if not req_data.get(f):
            return _fail(f"Missing required field: {f}")

    new_req = OnboardingRequest(
        requester_id=user_id,
        first_name=req_data.get("first_name"),
        last_name=req_data.get("last_name"),
        email=req_data.get("email"),
        phone=req_data.get("phone"),
        department_id=req_data.get("department_id"),
        designation_id=req_data.get("designation_id"),
        status="pending"
    )

    db.session.add(new_req)
    db.session.flush() # Flush to get ID

    db.session.flush() # Flush to get ID

    # Handle File Uploads (Expect 'documents' key with multiple files)
    print(f"DEBUG: creating request {new_req.id}, files={request.files}", flush=True)
    if 'documents' in request.files:
        files = request.files.getlist('documents')
        print(f"DEBUG: Found {len(files)} files under 'documents'", flush=True)
        from hrms_api.models.employee_document import EmployeeDocument
        from werkzeug.utils import secure_filename
        import os
        from flask import current_app
        import uuid

        upload_folder = os.path.join(current_app.root_path, 'static/uploads/docs')
        os.makedirs(upload_folder, exist_ok=True)

        for file in files:
            if file and file.filename:
                orig_name = secure_filename(file.filename)
                ext = os.path.splitext(orig_name)[1]
                unique_name = f"doc_{new_req.id}_{uuid.uuid4().hex}{ext}"
                file_path = os.path.join(upload_folder, unique_name)
                
                file.save(file_path)
                
                new_doc = EmployeeDocument(
                    request_id=new_req.id,
                    file_url=f"static/uploads/docs/{unique_name}",
                    file_type=file.mimetype, # Might be None if not provided
                    name=orig_name
                )
                db.session.add(new_doc)

    db.session.commit()

    return _ok(new_req.to_dict(), message="Request created successfully")

@bp.get("/requests")
@jwt_required()
def get_my_requests():
    """
    Get requests created by the current user (Supervisor).
    """
    user_id = int(get_jwt_identity())
    requests = OnboardingRequest.query.filter_by(requester_id=user_id).order_by(OnboardingRequest.created_at.desc()).all()
    return _ok([r.to_dict() for r in requests])

@bp.get("/pending")
@jwt_required()
def get_pending_requests():
    """
    Get all pending requests (Admin only).
    TODO: Add role check.
    """
    requests = OnboardingRequest.query.filter_by(status="pending").order_by(OnboardingRequest.created_at.desc()).all()
    return _ok([r.to_dict() for r in requests])

from hrms_api.services.employee_service import create_new_employee

@bp.post("/complete/<int:req_id>")
@jwt_required()
def complete_request(req_id):
    """
    Complete request -> Create Employee (Full Data) -> Mark Approved.
    """
    onb_req = OnboardingRequest.query.get(req_id)
    if not onb_req:
        return _fail("Request not found", 404)
        
    if onb_req.status != "pending":
        return _fail(f"Request is already {onb_req.status}")

    data = request.get_json() or {}
    
    # Ensure critical fields from request are preserved if not overridden (sanity check)
    # But usually the frontend sends the FULL form data.
    
    try:
        # Create Employee using the service
        new_emp = create_new_employee(data)
        
        # Link and Approve
        # Link and Approve
        onb_req.status = "approved"
        onb_req.employee_id = new_emp.id
        
        # Move documents to employee (Link them)
        from hrms_api.models.employee_document import EmployeeDocument
        docs = EmployeeDocument.query.filter_by(request_id=onb_req.id).all()
        for doc in docs:
            doc.employee_id = new_emp.id
            
        db.session.commit()
        
        return _ok({
            "request_id": onb_req.id,
            "employee_id": new_emp.id,
            "status": "approved"
        }, message="Employee created and request approved successfully")
        
    except ValueError as e:
        return _fail(str(e), 400)
    except Exception as e:
        db.session.rollback()
        import traceback
        traceback.print_exc()
        return _fail("Failed to create employee: " + str(e), 500)

@bp.post("/approve/<int:req_id>")
@jwt_required()
def approve_request(req_id):
    """
    Approve a request -> Simple Mark Approved (Legacy).
    """
    # ... legacy logic ...
    onb_req = OnboardingRequest.query.get(req_id)
    if not onb_req:
        return _fail("Request not found", 404)
    
    if onb_req.status != "pending":
        return _fail(f"Request is already {onb_req.status}")

    onb_req.status = "approved"
    db.session.commit()
    return _ok(message="Request approved")


@bp.post("/reject/<int:req_id>")
@jwt_required()
def reject_request(req_id):
    """
    Reject a request.
    """
    req_data = request.get_json() or {}
    reason = req_data.get("reason")
    
    onb_req = OnboardingRequest.query.get(req_id)
    if not onb_req:
        return _fail("Request not found", 404)
        
    if onb_req.status != "pending":
        return _fail(f"Request is already {onb_req.status}")

    onb_req.status = "rejected"
    onb_req.rejection_reason = reason
    db.session.commit()
    
    return _ok(message="Request rejected")
