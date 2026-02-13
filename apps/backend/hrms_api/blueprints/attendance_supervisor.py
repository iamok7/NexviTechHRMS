from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.user import User
from hrms_api.models.attendance_punch import AttendancePunch

bp = Blueprint("attendance_supervisor", __name__, url_prefix="/api/v1/attendance")

# ---------- helpers ----------
def _ok(data=None, status=200, **meta):
    payload = {"success": True, "data": data}
    if meta:
        payload["meta"] = meta
    return jsonify(payload), status

def _fail(msg, status=400):
    return jsonify({"success": False, "error": {"message": msg}}), status

# ---------- Endpoints ----------

@bp.get("/department-employees")
@jwt_required()
def get_department_employees():
    """
    Get all employees in the current user's department.
    """
    user_id = get_jwt_identity()
    current_user_id = int(user_id)
    
    user = User.query.get(current_user_id)
    roles = user.role_codes() if user else []
    
    is_privileged = any(r in roles for r in ["admin", "manager", "hr"])
    
    if is_privileged:
        # Privileged users see everyone
        emps = Employee.query.filter_by(status='active').all()
    else:
        # Regular supervisors see only their department
        me = Employee.query.filter_by(user_id=current_user_id).first()
        if not me:
            return _fail("User is not linked to an employee record", 404)
            
        if not me.department_id:
            return _fail("You are not assigned to any department", 400)
        
        emps = Employee.query.filter_by(
            department_id=me.department_id,
            status='active'
        ).all()
    
    # ATTENDANCE STATUS CHECK
    date_param = request.args.get('date')
    if date_param:
        try:
            today = datetime.strptime(date_param, "%Y-%m-%d").date()
        except ValueError:
            return _fail("Invalid date format")
    else:
        today = datetime.now().date()
        
    start_of_day = datetime.combine(today, datetime.min.time())
    end_of_day = datetime.combine(today, datetime.max.time())
    
    # Get all employee IDs
    emp_ids = [e.id for e in emps]
    
    print(f"DEBUG: Checking status for {len(emp_ids)} employees on {today}", flush=True)

    # Query punches for these employees for today
    if emp_ids:
        punches = AttendancePunch.query.filter(
            AttendancePunch.employee_id.in_(emp_ids),
            AttendancePunch.ts >= start_of_day,
            AttendancePunch.ts <= end_of_day
        ).all()
        # Create a set of present employee IDs
        present_ids = {p.employee_id for p in punches}
        print(f"DEBUG: Found {len(punches)} punches. Present IDs: {present_ids}", flush=True)
    else:
        present_ids = set()

    # OT Check
    ot_punches = AttendancePunch.query.filter(
        AttendancePunch.employee_id.in_(emp_ids),
        db.func.date(AttendancePunch.ts) == today,
        AttendancePunch.note == 'Overtime Record'
    ).all()
    
    ot_map = {}
    for p in ot_punches:
        if p.source_meta and "ot_hours" in p.source_meta:
            ot_map[p.employee_id] = p.source_meta["ot_hours"]

    data = []
    for e in emps:
        data.append({
            "id": e.id,
            "company_id": e.company_id,
            "company_name": e.company.name if e.company else None,
            "client_name": e.client.name if e.client else None,
            "code": e.code,
            "first_name": e.first_name,
            "last_name": e.last_name,
            "designation": e.designation.name if e.designation else None,
            "department": e.department.name if e.department else None,
            "status": "Present" if e.id in present_ids else "Absent",
            "ot_hours": ot_map.get(e.id, "")
        })
        
    return _ok(data)


@bp.post("/mark-bulk")
@jwt_required()
def mark_bulk_attendance():
    """
    Bulk mark attendance for employees.
    Payload:
    {
       "employee_ids": [1, 2, 5],
       "status": "Present" | "Absent" | "Half Day",
       "date": "YYYY-MM-DD"
    }
    """
    req = request.get_json()
    current_user_id = int(get_jwt_identity())
    emp_ids = req.get("employee_ids", [])
    status_code = req.get("status")
    date_str = req.get("date")
    
    if not emp_ids or not status_code or not date_str:
        return _fail("Missing required fields: employee_ids, status, date")
        
    try:
        target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        return _fail("Invalid date format", 400)
        
    # Validation: Ensure user is supervisor of these employees or atleast same dept? 
    # For now, trusting the ID list but ideally should validate permission.
    
    # Check duplicate punches or clear existing for that day?
    # Simple logic: Insert Punch with 'manual' method.
    
    success_count = 0
    skipped_details = []
    
    start_ts = datetime.combine(target_date, datetime.min.time()).replace(hour=9, minute=0)
    end_ts = datetime.combine(target_date, datetime.min.time()).replace(hour=18, minute=0)
    
    # Fetch employees to get company_id
    employees = Employee.query.filter(Employee.id.in_(emp_ids)).all()
    
    # Pre-fetch current user's company as fallback
    supervisor = Employee.query.filter_by(user_id=current_user_id).first()
    fallback_company_id = supervisor.company_id if supervisor else None

    if status_code == "Present":
        for emp in employees:
            eid = emp.id
            cid = emp.company_id or fallback_company_id
            
            if not cid:
                print(f"WARNING: Skipping Employee {eid} ({emp.first_name}) - No Company ID", flush=True)
                skipped_details.append({"id": eid, "reason": "No Company ID"})
                continue 

            # Check existing
            exists = AttendancePunch.query.filter(
                AttendancePunch.employee_id == eid,
                db.func.date(AttendancePunch.ts) == target_date
            ).count()
            
            if exists == 0:
                p_in = AttendancePunch(
                    company_id=cid,
                    employee_id=eid,
                    ts=start_ts,
                    direction='in',
                    method='excel',
                    note='Supervisor Bulk Entry',
                    source_meta={"entered_by": current_user_id}
                )
                p_out = AttendancePunch(
                    company_id=cid,
                    employee_id=eid,
                    ts=end_ts,
                    direction='out',
                    method='excel',
                    note='Supervisor Bulk Entry',
                    source_meta={"entered_by": current_user_id} 
                )
                db.session.add(p_in)
                db.session.add(p_out)
                success_count += 1
            else:
                 # Already present?
                 print(f"INFO: Skipping Employee {eid} - Already has punches", flush=True)
                 # We count this as "success" effectively as they are present
                 skipped_details.append({"id": eid, "reason": "Already Marked"})
                
    elif status_code == "Absent":
         # Logic for Absent
         for emp in employees:
            eid = emp.id
            AttendancePunch.query.filter(
                AttendancePunch.employee_id == eid,
                db.func.date(AttendancePunch.ts) == target_date,
                AttendancePunch.note == 'Supervisor Bulk Entry'
            ).delete(synchronize_session=False)
            success_count += 1

    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return _fail(f"Database Commit Error: {str(e)}", 500)
    
    return _ok({
        "processed": success_count,
        "skipped": skipped_details,
        "status": status_code
    })

@bp.post("/overtime")
@jwt_required()
def add_overtime():
    req = request.get_json()
    current_user_id = int(get_jwt_identity())
    
    emp_id = req.get("employee_id")
    date_str = req.get("date")
    hours = req.get("hours")
    
    if not emp_id or not date_str or hours is None:
        return _fail("Missing fields")
        
    try:
        hours = float(hours)
        target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        return _fail("Invalid format")
        
    # We store OT as a special punch or update existing?
    # Strategy: Create a special 'OT' punch that doesn't affect in/out but holds metadata
    # But punch requires direction.
    # Let's use direction='in' (dummy) at 00:00 with method='excel' and note='Overtime Record'
    
    # Check if exists
    existing = AttendancePunch.query.filter(
        AttendancePunch.employee_id == emp_id,
        db.func.date(AttendancePunch.ts) == target_date,
        AttendancePunch.note == 'Overtime Record'
    ).first()
    
    if existing:
        existing.source_meta = {"ot_hours": hours, "entered_by": current_user_id}
        existing.method = 'excel'
    else:
        ts = datetime.combine(target_date, datetime.min.time()) # Midnight
        p = AttendancePunch(
            employee_id=emp_id,
            company_id=Employee.query.get(emp_id).company_id, # Fetch company
            ts=ts,
            direction='out', # Use 'out' to be less disruptive? Or 'in'? 
            # If we use method='excel', it might be treated as valid punch.
            # Best is to rely on 'note' to filter it OUT of normal calculations if needed.
            method='excel', 
            note='Overtime Record',
            source_meta={"ot_hours": hours, "entered_by": current_user_id},
            device_id='OT_MANUAL'
        )
        db.session.add(p)
        
    db.session.commit()
    return _ok({"msg": "Overtime saved", "hours": hours})

@bp.post("/overtime-bulk")
@jwt_required()
def mark_bulk_overtime():
    """
    Bulk mark overtime.
    Payload: {
        "date": "YYYY-MM-DD",
        "items": [
            {"employee_id": 1, "hours": 2.5},
            {"employee_id": 2, "hours": 1.0}
        ]
    }
    """
    req = request.get_json()
    current_user_id = int(get_jwt_identity())
    date_str = req.get("date")
    items = req.get("items", [])
    
    if not date_str or not items:
        return _fail("Missing date or items")
        
    try:
        target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        return _fail("Invalid date format")
        
    count = 0
    
    # Pre-fetch existing OT punches for this date to minimize queries
    emp_ids = [item['employee_id'] for item in items]
    existing_punches = AttendancePunch.query.filter(
        AttendancePunch.employee_id.in_(emp_ids),
        db.func.date(AttendancePunch.ts) == target_date,
        AttendancePunch.note == 'Overtime Record'
    ).all()
    
    existing_map = {p.employee_id: p for p in existing_punches}
    
    for item in items:
        eid = item.get('employee_id')
        hours = item.get('hours')
        
        try:
            val = float(hours)
            if val < 0: continue
        except (ValueError, TypeError):
            continue # Skip invalid
            
        # Update or Create
        if eid in existing_map:
            p = existing_map[eid]
            p.source_meta = {"ot_hours": val, "entered_by": current_user_id}
            p.method = 'excel' # Ensure method is set
        else:
            # Create new
            # Need company_id
            emp = Employee.query.get(eid)
            if not emp: continue
            
            ts = datetime.combine(target_date, datetime.min.time())
            p = AttendancePunch(
                employee_id=eid,
                company_id=emp.company_id,
                ts=ts,
                direction='out',
                method='excel',
                note='Overtime Record',
                source_meta={"ot_hours": val, "entered_by": current_user_id},
                device_id='OT_MANUAL'
            )
            db.session.add(p)
        count += 1

    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return _fail(f"Database Error: {str(e)}")
        
    return _ok({"msg": "Bulk OT saved", "processed": count})

@bp.get("/overtime-data")
@jwt_required()
def get_overtime_data():
    """
    Get OT hours for employees on a specific date or range.
    Query: 
      Single date: ?date=YYYY-MM-DD
      Range: ?from=YYYY-MM-DD&to=YYYY-MM-DD
      Optional: &employee_ids=1,2,3
    """
    date_str = request.args.get("date")
    start_date_str = request.args.get("start_date") or request.args.get("from")
    end_date_str = request.args.get("end_date") or request.args.get("to")
    emp_ids_str = request.args.get("employee_ids", "")
    
    print(f"DEBUG: OT Request - date={date_str}, start={start_date_str}, end={end_date_str}, emp_ids={emp_ids_str}", flush=True)

    q = AttendancePunch.query.filter(AttendancePunch.note == 'Overtime Record')

    if start_date_str and end_date_str:
        try:
             # Sanitize inputs
             clean_start = start_date_str.strip().replace('"', '').replace("'", "")
             clean_end = end_date_str.strip().replace('"', '').replace("'", "")
             
             s_date = datetime.strptime(clean_start, "%Y-%m-%d").date()
             e_date = datetime.strptime(clean_end, "%Y-%m-%d").date()
             
             # Create timestamp range for safe comparison (inclusive of end date's full day)
             start_ts = datetime.combine(s_date, datetime.min.time())
             end_ts = datetime.combine(e_date, datetime.max.time())
             
             q = q.filter(AttendancePunch.ts >= start_ts, AttendancePunch.ts <= end_ts)
        except ValueError as e:
             # Return exact error for debugging
             return _fail(f"Date Parsing Failed. Input: start='{start_date_str}', end='{end_date_str}'. Error: {str(e)}")
        except Exception as e:
             print(f"DEBUG: Unexpected error in OT filter: {e}", flush=True)
             return _fail(f"Server error: {str(e)}", 500)
    elif date_str:
        try:
            target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
            start_ts = datetime.combine(target_date, datetime.min.time())
            end_ts = datetime.combine(target_date, datetime.max.time())
            q = q.filter(AttendancePunch.ts >= start_ts, AttendancePunch.ts <= end_ts)
        except ValueError:
            return _fail("Invalid date format")
    else:
        return _fail("Missing date parameter (date OR from/to)")
    
    # Optional: filter by employee IDs
    
    # Optional: filter by employee IDs
    if emp_ids_str:
        try:
            ids = [int(x.strip()) for x in emp_ids_str.split(",") if x.strip()]
            if ids:
                q = q.filter(AttendancePunch.employee_id.in_(ids))
        except:
            pass
    
    punches = q.all()
    
    result = {}
    for p in punches:
        eid = str(p.employee_id)
        ot_hours = float(p.source_meta.get("ot_hours", 0)) if p.source_meta else 0.0
        
        if eid not in result:
            result[eid] = {
                "hours": 0.0,
                "entered_by": p.source_meta.get("entered_by") if p.source_meta else None
            }
        
        result[eid]["hours"] += ot_hours
    
    return _ok(result)

@bp.get("/verification")
@jwt_required()
def get_verification():
    emp_id = request.args.get("employee_id")
    date_str = request.args.get("date")
    
    if not emp_id or not date_str:
        return _fail("Missing args")
        
    target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
    
    # Find punch with photo
    punch = AttendancePunch.query.filter(
        AttendancePunch.employee_id == emp_id,
        db.func.date(AttendancePunch.ts) == target_date,
        AttendancePunch.photo_url != None
    ).order_by(AttendancePunch.ts.desc()).first()
    
    if not punch:
        return _ok({"has_data": False})
        
    return _ok({
        "has_data": True,
        "photo_url": punch.photo_url,
        "time": punch.ts.strftime("%H:%M"),
        "score": float(punch.face_score) if punch.face_score else None,
        "method": punch.method,
        "location": punch.location_id
    })
