from flask import Blueprint, request, jsonify
from hrms_api.extensions import db
from hrms_api.models.leave import LeavePolicy
from hrms_api.common.auth import requires_roles, requires_perms
from hrms_api.rbac import require_perm

leave_policies_bp = Blueprint("leave_policies", __name__, url_prefix="/api/v1/leave/policies")

@leave_policies_bp.route("", methods=["GET"])
@require_perm("leave.policy.manage")
def list_policies():
    company_id = request.args.get("company_id")
    client_id = request.args.get("client_id")
    year = request.args.get("year")
    
    query = LeavePolicy.query
    if company_id:
        try:
            query = query.filter_by(company_id=int(company_id))
        except ValueError:
            return jsonify({"error": "company_id must be an integer"}), 400
            
    if client_id:
        try:
            query = query.filter_by(client_id=int(client_id))
        except ValueError:
            return jsonify({"error": "client_id must be an integer"}), 400
    else:
        # If no client specified, only show global company policies?
        # Or allow viewing all? For settings UI, we usually want specific context.
        # Let's default to global (client_id is null) if not provided, to avoid mixing.
        query = query.filter(LeavePolicy.client_id.is_(None))
            
    if year:
        try:
            query = query.filter_by(year=int(year))
        except ValueError:
            return jsonify({"error": "year must be an integer"}), 400
        
    policies = query.all()
    return jsonify([{
        "id": p.id,
        "company_id": p.company_id,
        "client_id": p.client_id,
        "leave_type_id": p.leave_type_id,
        "leave_type_name": p.leave_type.name if p.leave_type else None,
        "grade_id": p.grade_id,
        "grade_name": p.grade.name if p.grade else "Default",
        "year": p.year,
        "entitlement_per_year": float(p.entitlement_per_year),
        "accrual_pattern": p.accrual_pattern,
        "carry_forward_max": float(p.carry_forward_max) if p.carry_forward_max else None,
        "allow_negative": p.allow_negative,
        "max_negative_balance": float(p.max_negative_balance) if p.max_negative_balance else None,
        "is_active": p.is_active
    } for p in policies])

@leave_policies_bp.route("", methods=["POST"])
@require_perm("leave.policy.manage")
def create_policy():
    data = request.get_json()
    
    # Basic validation
    required = ["company_id", "leave_type_id", "year", "entitlement_per_year"]
    for f in required:
        if f not in data:
            return jsonify({"error": f"Missing field: {f}"}), 400
            
    policy = LeavePolicy(
        company_id=data["company_id"],
        client_id=data.get("client_id"),
        leave_type_id=data["leave_type_id"],
        grade_id=data.get("grade_id"), # None means default
        year=data["year"],
        entitlement_per_year=data["entitlement_per_year"],
        accrual_pattern=data.get("accrual_pattern", "annual_fixed"),
        carry_forward_max=data.get("carry_forward_max"),
        allow_negative=data.get("allow_negative", False),
        max_negative_balance=data.get("max_negative_balance"),
        is_active=data.get("is_active", True)
    )
    
    try:
        db.session.add(policy)
        db.session.commit()
        return jsonify({"message": "Policy created", "id": policy.id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 400

@leave_policies_bp.route("/<int:id>", methods=["PUT"])
@require_perm("leave.policy.manage")
def update_policy(id):
    policy = LeavePolicy.query.get_or_404(id)
    data = request.get_json()
    
    if "entitlement_per_year" in data:
        policy.entitlement_per_year = data["entitlement_per_year"]
    if "accrual_pattern" in data:
        policy.accrual_pattern = data["accrual_pattern"]
    if "carry_forward_max" in data:
        policy.carry_forward_max = data["carry_forward_max"]
    if "allow_negative" in data:
        policy.allow_negative = data["allow_negative"]
    if "max_negative_balance" in data:
        policy.max_negative_balance = data["max_negative_balance"]
    if "is_active" in data:
        policy.is_active = data["is_active"]
        
    db.session.commit()
    return jsonify({"message": "Policy updated"})
