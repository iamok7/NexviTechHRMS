from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required
from hrms_api.extensions import db
from hrms_api.models.leave import EmployeeLeaveBalance, LeaveRequest, LeaveType
from hrms_api.models.employee import Employee
from hrms_api.services.leave_policy_service import ensure_balances_for_company_year, apply_leave_request_to_balance
from hrms_api.common.auth import requires_roles, requires_perms
from hrms_api.rbac import require_perm
from hrms_api.services.notification_service import create_notification

leave_bp = Blueprint("leave", __name__, url_prefix="/api/v1")

# --- Leave Types (Master) ---

@leave_bp.route("/leave/types", methods=["POST"])
@require_perm("leave.types.manage")
def create_leave_type():
    data = request.get_json()
    company_id = data.get("company_id")
    client_id = data.get("client_id")
    code = data.get("code")
    name = data.get("name")
    
    if not all([company_id, code, name]):
        return jsonify({"success": False, "error": "company_id, code, and name are required"}), 400
        
    # Check uniqueness
    exists = LeaveType.query.filter_by(
        company_id=company_id, 
        client_id=client_id, 
        code=code
    ).first()
    if exists:
        return jsonify({"success": False, "error": f"Leave type with code '{code}' already exists for this company/client"}), 400
        
    lt = LeaveType(
        company_id=company_id,
        client_id=client_id,
        code=code,
        name=name,
        is_paid=data.get("is_paid", True),
        color=data.get("color"),
        sort_order=data.get("sort_order", 0),
        is_active=data.get("is_active", True)
    )
    db.session.add(lt)
    db.session.commit()
    
    return jsonify({
        "success": True,
        "data": {
            "id": lt.id,
            "company_id": lt.company_id,
            "client_id": lt.client_id,
            "code": lt.code,
            "name": lt.name,
            "is_paid": lt.is_paid,
            "is_active": lt.is_active,
            "color": lt.color,
            "sort_order": lt.sort_order
        }
    }), 201

@leave_bp.route("/leave/types", methods=["GET"])
@jwt_required() 
def list_leave_types():
    company_id = request.args.get("company_id")
    
    if not company_id:
        # Try to deduce from current user
        current_user = get_jwt_identity()
        user_id = None
        if isinstance(current_user, dict):
            user_id = current_user.get("id")
        else:
            try: user_id = int(current_user)
            except: pass
            
        if user_id:
            emp = Employee.query.filter_by(user_id=user_id).first()
            if emp:
                company_id = emp.company_id
                
    if not company_id:
        return jsonify({"success": False, "error": "company_id is required"}), 400
        
    try:
        company_id = int(company_id)
    except ValueError:
        return jsonify({"success": False, "error": "company_id must be an integer"}), 400
        
    query = LeaveType.query.filter_by(company_id=company_id)
    
    # Infer client_id if not provided
    client_id = request.args.get("client_id")
    
    # Logic:
    # 1. If client_id is explicitly passed (e.g., Settings dropdown), we show Global + Specific for that client.
    # 2. If not passed, we infer from User.
    #    a. If User has client_id -> Show Global + Specific.
    #    b. If User has NO client_id (e.g. HQ employee) -> Show Global only (or all? let's default to Global + All Client types if they are admins? No, keep it simple).
    
    if not client_id:
        # Try to infer from current user
        current_user = get_jwt_identity()
        user_id = None
        if isinstance(current_user, dict):
            user_id = current_user.get("id")
        else:
            try: user_id = int(current_user)
            except: pass
            
        if user_id:
            emp = Employee.query.filter_by(user_id=user_id).first()
            if emp and emp.client_id:
                client_id = emp.client_id

    if client_id:
        # Show Global (None) OR Client Specific
        query = query.filter((LeaveType.client_id == int(client_id)) | (LeaveType.client_id.is_(None)))
    else:
        # No client context (e.g. Company Admin or HQ employee). 
        # For now, if we are just listing for dropdowns, usually we want Global. 
        # But if we are "Managing" types, we might want all. 
        # Given this is mostly used for "Apply Leave" or "Settings List", let's handle "Apply Leave" case (Active ones).
        # If I am HQ, I see only Global.
        query = query.filter(LeaveType.client_id.is_(None))
    
    # Optional filters
    is_active = request.args.get("is_active")
    if is_active is not None:
        active_bool = is_active.lower() == "true"
        query = query.filter(LeaveType.is_active == active_bool)
        
    search = request.args.get("search")
    if search:
        query = query.filter(LeaveType.name.ilike(f"%{search}%") | LeaveType.code.ilike(f"%{search}%"))
        
    # Sorting
    query = query.order_by(LeaveType.sort_order.asc(), LeaveType.code.asc())
    
    # Pagination
    page = int(request.args.get("page", 1))
    limit = int(request.args.get("size", 50))
    
    pagination = query.paginate(page=page, per_page=limit, error_out=False)
    
    data = []
    for lt in pagination.items:
        data.append({
            "id": lt.id,
            "company_id": lt.company_id,
            "code": lt.code,
            "name": lt.name,
            "is_paid": lt.is_paid,
            "is_active": lt.is_active,
            "color": lt.color,
            "sort_order": lt.sort_order
        })
        
    return jsonify({
        "success": True,
        "data": data,
        "meta": {
            "page": page,
            "size": limit,
            "total": pagination.total
        }
    })

@leave_bp.route("/leave/types/<int:id>", methods=["GET"])
@jwt_required()
def get_leave_type(id):
    lt = LeaveType.query.get_or_404(id)
    return jsonify({
        "success": True,
        "data": {
            "id": lt.id,
            "company_id": lt.company_id,
            "client_id": lt.client_id,
            "code": lt.code,
            "name": lt.name,
            "is_paid": lt.is_paid,
            "is_active": lt.is_active,
            "color": lt.color,
            "sort_order": lt.sort_order
        }
    })

@leave_bp.route("/leave/types/<int:id>", methods=["PUT"])
@require_perm("leave.types.manage")
def update_leave_type(id):
    lt = LeaveType.query.get_or_404(id)
    data = request.get_json()
    
    # Update fields
    if "name" in data: lt.name = data["name"]
    if "is_paid" in data: lt.is_paid = data["is_paid"]
    if "color" in data: lt.color = data["color"]
    if "sort_order" in data: lt.sort_order = data["sort_order"]
    if "is_active" in data: lt.is_active = data["is_active"]
    if "client_id" in data: lt.client_id = data["client_id"]
    
    # Code update requires uniqueness check
    if "code" in data and data["code"] != lt.code:
        new_code = data["code"]
        exists = LeaveType.query.filter(
            LeaveType.company_id == lt.company_id,
            LeaveType.client_id == lt.client_id,
            LeaveType.code == new_code,
            LeaveType.id != lt.id
        ).first()
        if exists:
            return jsonify({"success": False, "error": f"Code '{new_code}' already in use"}), 400
        lt.code = new_code
        
    db.session.commit()
    
    return jsonify({
        "success": True,
        "data": {
            "id": lt.id,
            "company_id": lt.company_id,
            "code": lt.code,
            "name": lt.name,
            "is_paid": lt.is_paid,
            "is_active": lt.is_active,
            "color": lt.color,
            "sort_order": lt.sort_order
        }
    })

@leave_bp.route("/leave/types/<int:id>/activate", methods=["POST"])
@require_perm("leave.types.manage")
def activate_leave_type(id):
    lt = LeaveType.query.get_or_404(id)
    lt.is_active = True
    db.session.commit()
    return jsonify({"success": True, "data": {"id": lt.id, "is_active": True}})

@leave_bp.route("/leave/types/<int:id>/deactivate", methods=["POST"])
@require_perm("leave.types.manage")
def deactivate_leave_type(id):
    lt = LeaveType.query.get_or_404(id)
    lt.is_active = False
    db.session.commit()
    return jsonify({"success": True, "data": {"id": lt.id, "is_active": False}})

# --- Balances ---

@leave_bp.route("/leave/balances/generate", methods=["POST"])
@require_perm("leave.balance.generate")
def generate_balances():
    data = request.get_json()
    company_id = data.get("company_id")
    year = data.get("year")
    
    if not company_id or not year:
        return jsonify({"error": "company_id and year are required"}), 400
        
    # If employee_ids provided, do only for them, else all
    employee_ids = data.get("employee_ids", [])
    
    if employee_ids:
        from hrms_api.services.leave_policy_service import ensure_balances_for_employee_year
        for eid in employee_ids:
            ensure_balances_for_employee_year(company_id, eid, year)
    else:
        ensure_balances_for_company_year(company_id, year)
        
    return jsonify({"message": "Balances generated/synced successfully"})

@leave_bp.route("/leave/balances", methods=["GET"])
@require_perm("leave.balance.read")
def get_employee_balances():
    employee_id = request.args.get("employee_id")
    year = request.args.get("year")
    
    if not employee_id or not year:
        return jsonify({"error": "employee_id and year are required"}), 400
        
    try:
        employee_id = int(employee_id)
        year = int(year)
    except ValueError:
        return jsonify({"error": "employee_id and year must be integers"}), 400
        
    balances = EmployeeLeaveBalance.query.filter_by(
        employee_id=employee_id,
        year=year
    ).all()
    
    return jsonify([{
        "leave_type_id": b.leave_type_id,
        "leave_type_name": b.leave_type.name,
        "opening": float(b.opening_balance),
        "accrued": float(b.accrued),
        "used": float(b.used),
        "adjusted": float(b.adjusted),
        "closing": b.available
    } for b in balances])

@leave_bp.route("/self/leave/balances", methods=["GET"])
@require_perm("leave.balance.view_self")
def get_my_balances():
    current_user = get_jwt_identity()
    
    employee_id = None
    # 1. If identity is a dict (legacy or custom claim structure)
    if isinstance(current_user, dict):
        employee_id = current_user.get("employee_id")
        if not employee_id:
            user_id = current_user.get("id")
            if user_id:
                try:
                    user_id = int(user_id)
                    emp = Employee.query.filter_by(user_id=user_id).first()
                    if emp: employee_id = emp.id
                except ValueError:
                    pass # user_id not an int, ignore

    # 2. If identity is a string (standard auth_v1)
    else:
        # It's the user_id
        try:
            user_id = int(current_user)
            emp = Employee.query.filter_by(user_id=user_id).first()
            if emp:
                employee_id = emp.id
        except ValueError:
            pass # user_id not an int, ignore

    if not employee_id:
        return jsonify({"error": "Employee profile not found for this user"}), 404

    year_arg = request.args.get("year")
    if year_arg:
        try:
            year = int(year_arg)
        except ValueError:
            return jsonify({"error": "year must be an integer"}), 400
    else:
        year = datetime.now().year
    
    balances = EmployeeLeaveBalance.query.filter_by(
        employee_id=employee_id,
        year=year
    ).all()
    
    return jsonify([{
        "leave_type_id": b.leave_type_id,
        "leave_type_name": b.leave_type.name,
        "opening": float(b.opening_balance),
        "accrued": float(b.accrued),
        "used": float(b.used),
        "adjusted": float(b.adjusted),
        "closing": b.available
    } for b in balances])

# --- Requests ---

@leave_bp.route("/leave/requests", methods=["GET"])
@require_perm("leave.apply") # or leave.read, using apply perm for basic access
def list_leave_requests():
    employee_id = request.args.get("employee_id")
    from_date = request.args.get("from")
    to_date = request.args.get("to")
    
    query = LeaveRequest.query
    
    if employee_id:
        query = query.filter(LeaveRequest.employee_id == employee_id)
        
    if from_date:
        query = query.filter(LeaveRequest.start_date >= from_date)
    if to_date:
        query = query.filter(LeaveRequest.end_date <= to_date)
        
    # Order by newest first
    requests = query.order_by(LeaveRequest.created_at.desc()).all()
    
    data = []
    for r in requests:
        # Serialize actions
        actions_data = []
        for a in r.actions:
            acted_by_name = "System"
            if a.acted_by:
                # Try to get employee name if linked, else username
                emp = Employee.query.filter_by(user_id=a.acted_by.id).first()
                if emp:
                    acted_by_name = f"{emp.first_name} {emp.last_name}"
                else:
                    acted_by_name = a.acted_by.username
                    
            actions_data.append({
                "action": a.action,
                "comment": a.comment,
                "acted_by": acted_by_name,
                "acted_at": a.acted_at.isoformat()
            })
            
        data.append({
            "id": r.id,
            "employee_id": r.employee_id,
            "employee_name": f"{r.employee.first_name} {r.employee.last_name}" if r.employee else "Unknown",
            "leave_type_id": r.leave_type_id,
            "leave_type_name": r.leave_type.name,
            "start_date": r.start_date.isoformat(),
            "end_date": r.end_date.isoformat(),
            "days": float(r.total_days),
            "reason": r.reason,
            "status": r.status,
            "actions": actions_data
        })
        
    return jsonify({"success": True, "data": data})

@leave_bp.route("/leave/requests", methods=["POST"])
@require_perm("leave.apply")
def apply_leave():
    data = request.get_json()
    # Basic fields
    employee_id = data.get("employee_id")
    leave_type_id = data.get("leave_type_id")
    start_date = data.get("start_date")
    end_date = data.get("end_date")
    
    # Validation...
    emp = Employee.query.get(employee_id)
    if not emp:
        return jsonify({"error": "Employee not found"}), 404
        
    s = datetime.strptime(start_date, "%Y-%m-%d").date()
    e = datetime.strptime(end_date, "%Y-%m-%d").date()
    # Simple working days calculation (placeholder)
    days = (e - s).days + 1
    
    current_user = get_jwt_identity()
    user_id = None
    if isinstance(current_user, dict):
        user_id = current_user.get("id")
    else:
        try:
            user_id = int(current_user)
        except:
            pass

    req = LeaveRequest(
        company_id=emp.company_id,
        employee_id=employee_id,
        leave_type_id=leave_type_id,
        start_date=s,
        end_date=e,
        total_days=days,
        reason=data.get("reason"),
        status="pending_supervisor", # Initial status
        applied_by_user_id=user_id
    )
    db.session.add(req)
    db.session.commit()
    
    # Notify Supervisor
    # TODO: Implement lookup for supervisor and send notification
    
    return jsonify({"message": "Leave applied successfully", "id": req.id}), 201

@leave_bp.route("/leave/requests/<int:id>/approve", methods=["POST"])
@require_perm("leave.approve")
def approve_leave(id):
    req = LeaveRequest.query.get_or_404(id)
    data = request.get_json()
    comment = data.get("comment", "")
    
    current_user = get_jwt_identity()
    user_id = None
    user_role = None
    if isinstance(current_user, dict):
        user_id = current_user.get("id")
        user_role = current_user.get("role")
    else:
        # Fallback for simple ID
        try:
            user_id = int(current_user)
            # Fetch user to get role if needed, or rely on permissions
            from hrms_api.models.user import User
            u = User.query.get(user_id)
            if u: user_role = u.role
        except:
            pass

    if req.status == "approved":
        return jsonify({"message": "Already approved"}), 200

    # Logic for Double Approval
    if req.status == "pending_supervisor":
        # Supervisor Approval
        # Ideally check if user_id is the supervisor. For now, we trust the permission 'leave.approve'.
        # Assuming only Supervisors/Managers and HR/Admins have this perm.
        
        req.status = "pending_hr"
        req.supervisor_approved_by_user_id = user_id
        req.supervisor_approved_at = datetime.utcnow()
        
        action = LeaveApprovalAction(
            leave_request_id=req.id,
            action="approved_supervisor",
            comment=comment,
            acted_by_user_id=user_id
        )
        db.session.add(action)
        db.session.commit()
        
        # Notify HR?
        return jsonify({"message": "Supervisor approval recorded. Pending HR approval."})

    elif req.status == "pending_hr":
        # HR Approval
        # Ideally check if role is HR or Admin
        # if user_role not in ['hr', 'admin']:
        #    return jsonify({"error": "Only HR can provide final approval"}), 403
            
        try:
            apply_leave_request_to_balance(req, direction="apply")
            
            req.status = "approved"
            req.hr_approved_by_user_id = user_id
            req.hr_approved_at = datetime.utcnow()
            req.approved_by_user_id = user_id # Legacy/Final
            req.approved_at = datetime.utcnow() # Legacy/Final
            
            action = LeaveApprovalAction(
                leave_request_id=req.id,
                action="approved_hr",
                comment=comment,
                acted_by_user_id=user_id
            )
            db.session.add(action)
            
            db.session.commit()
            
            create_notification(
                employee_id=req.employee_id,
                title="Leave Approved",
                body=f"Your leave request for {req.total_days} days ({req.start_date} to {req.end_date}) has been approved.",
                category="leave",
                type="success",
                data={"leave_request_id": req.id}
            )
            
            return jsonify({"message": "Leave approved fully."})
        except ValueError as e:
            return jsonify({"error": str(e)}), 400
            
    else:
         return jsonify({"message": f"Action invalid for status {req.status}"}), 400

@leave_bp.route("/leave/requests/<int:id>/reject", methods=["POST"])
@require_perm("leave.approve")
def reject_leave(id):
    req = LeaveRequest.query.get_or_404(id)
    data = request.get_json()
    comment = data.get("comment", "")
    
    current_user = get_jwt_identity()
    user_id = None
    if isinstance(current_user, dict):
        user_id = current_user.get("id")
    else:
        try: user_id = int(current_user)
        except: pass
        
    if req.status == "rejected":
        return jsonify({"message": "Already rejected"}), 200
        
    prev_status = req.status
    req.status = "rejected"
    req.rejection_reason = comment
    
    action = LeaveApprovalAction(
        leave_request_id=req.id,
        action="rejected",
        comment=comment,
        acted_by_user_id=user_id
    )
    db.session.add(action)
    
    if prev_status == "approved":
        # Revert balance
        apply_leave_request_to_balance(req, direction="revert")
        
    db.session.commit()
    
    create_notification(
        employee_id=req.employee_id,
        title="Leave Rejected",
        body=f"Your leave request was rejected. Reason: {comment}",
        category="leave",
        type="error",
        data={"leave_request_id": req.id}
    )
    
    return jsonify({"message": "Leave rejected"})
