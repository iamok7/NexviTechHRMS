# hrms_api/blueprints/weekly_off.py
"""
Weekly Off Rules CRUD API
Supports Company > Client > Department > Designation hierarchy
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required

from hrms_api.extensions import db
from hrms_api.models.attendance import WeeklyOffRule

# Optional RBAC
try:
    from hrms_api.common.auth import requires_perms
except Exception:
    def requires_perms(_):
        def _wrap(fn): return fn
        return _wrap


bp = Blueprint("weekly_off", __name__, url_prefix="/api/v1/weekly-offs")


def _ok(data=None, status=200, **meta):
    payload = {"success": True, "data": data}
    if meta:
        payload["meta"] = meta
    return jsonify(payload), status


def _fail(msg, status=400):
    return jsonify({"success": False, "error": {"message": msg}}), status


WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


# ---------- LIST ----------
@bp.get("/")
@jwt_required(optional=True)
def list_rules():
    """
    GET /api/v1/weekly-offs
    Query params:
        - company_id (required)
        - client_id (optional)
        - department_id (optional)
        - designation_id (optional)
    """
    company_id = request.args.get("company_id", type=int)
    if not company_id:
        return _fail("company_id is required", 400)
    
    q = WeeklyOffRule.query.filter(WeeklyOffRule.company_id == company_id)
    
    # Optional filters
    client_id = request.args.get("client_id", type=int)
    if client_id:
        q = q.filter(WeeklyOffRule.client_id == client_id)
    
    department_id = request.args.get("department_id", type=int)
    if department_id:
        q = q.filter(WeeklyOffRule.department_id == department_id)
    
    designation_id = request.args.get("designation_id", type=int)
    if designation_id:
        q = q.filter(WeeklyOffRule.designation_id == designation_id)
    
    # Only active by default
    include_inactive = request.args.get("include_inactive", "").lower() == "true"
    if not include_inactive:
        q = q.filter(WeeklyOffRule.is_active == True)
    
    rules = q.order_by(WeeklyOffRule.weekday.asc()).all()
    
    return _ok([r.to_dict() for r in rules])


# ---------- CREATE ----------
@bp.post("/")
@jwt_required()
def create_rule():
    """
    POST /api/v1/weekly-offs
    Body:
        - company_id (required)
        - client_id (optional)
        - department_id (optional)
        - designation_id (optional)
        - weekday: 0-6 (0=Monday, 6=Sunday)
        - is_alternate: bool (default false)
        - week_numbers: "2,4" for alternate weeks
    """
    data = request.get_json() or {}
    
    company_id = data.get("company_id")
    if not company_id:
        return _fail("company_id is required", 400)
    
    weekday = data.get("weekday")
    if weekday is None or not (0 <= weekday <= 6):
        return _fail("weekday must be 0-6 (Monday-Sunday)", 400)
    
    rule = WeeklyOffRule(
        company_id=company_id,
        client_id=data.get("client_id"),
        department_id=data.get("department_id"),
        designation_id=data.get("designation_id"),
        location_id=data.get("location_id"),
        weekday=weekday,
        is_alternate=data.get("is_alternate", False),
        week_numbers=data.get("week_numbers"),
        is_active=True
    )
    
    try:
        db.session.add(rule)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return _fail(f"Failed to create rule: {str(e)}", 400)
    
    return _ok(rule.to_dict(), 201)


# ---------- UPDATE ----------
@bp.put("/<int:rule_id>")
@jwt_required()
def update_rule(rule_id):
    """
    PUT /api/v1/weekly-offs/<id>
    """
    rule = WeeklyOffRule.query.get(rule_id)
    if not rule:
        return _fail("Rule not found", 404)
    
    data = request.get_json() or {}
    
    if "weekday" in data:
        rule.weekday = data["weekday"]
    if "is_alternate" in data:
        rule.is_alternate = data["is_alternate"]
    if "week_numbers" in data:
        rule.week_numbers = data["week_numbers"]
    if "is_active" in data:
        rule.is_active = data["is_active"]
    if "client_id" in data:
        rule.client_id = data["client_id"]
    if "department_id" in data:
        rule.department_id = data["department_id"]
    if "designation_id" in data:
        rule.designation_id = data["designation_id"]
    
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return _fail(f"Failed to update rule: {str(e)}", 400)
    
    return _ok(rule.to_dict())


# ---------- DELETE ----------
@bp.delete("/<int:rule_id>")
@jwt_required()
def delete_rule(rule_id):
    """
    DELETE /api/v1/weekly-offs/<id>
    Soft delete - sets is_active = False
    """
    rule = WeeklyOffRule.query.get(rule_id)
    if not rule:
        return _fail("Rule not found", 404)
    
    # Soft delete
    rule.is_active = False
    db.session.commit()
    
    return _ok({"deleted": True, "id": rule_id})


# ---------- BULK CREATE ----------
@bp.post("/bulk")
@jwt_required()
def bulk_create():
    """
    POST /api/v1/weekly-offs/bulk
    Body:
        - company_id (required)
        - client_id (optional)
        - department_id (optional)
        - designation_id (optional)
        - weekdays: [0, 6] (array of weekdays)
    """
    data = request.get_json() or {}
    
    company_id = data.get("company_id")
    if not company_id:
        return _fail("company_id is required", 400)
    
    weekdays = data.get("weekdays", [])
    if not weekdays:
        return _fail("weekdays array is required", 400)
    
    created = []
    for wd in weekdays:
        if not (0 <= wd <= 6):
            continue
        
        # Check if rule already exists
        existing = WeeklyOffRule.query.filter(
            WeeklyOffRule.company_id == company_id,
            WeeklyOffRule.client_id == data.get("client_id"),
            WeeklyOffRule.department_id == data.get("department_id"),
            WeeklyOffRule.designation_id == data.get("designation_id"),
            WeeklyOffRule.weekday == wd,
            WeeklyOffRule.is_alternate == False
        ).first()
        
        if existing:
            if not existing.is_active:
                existing.is_active = True
                created.append(existing.to_dict())
            continue
        
        rule = WeeklyOffRule(
            company_id=company_id,
            client_id=data.get("client_id"),
            department_id=data.get("department_id"),
            designation_id=data.get("designation_id"),
            weekday=wd,
            is_alternate=False,
            is_active=True
        )
        db.session.add(rule)
        created.append({"weekday": wd, "weekday_name": WEEKDAY_NAMES[wd]})
    
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return _fail(f"Failed to create rules: {str(e)}", 400)
    
    return _ok({"created": len(created), "rules": created}, 201)
