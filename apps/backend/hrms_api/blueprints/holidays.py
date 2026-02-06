# Holidays API Blueprint
from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from hrms_api.extensions import db
from hrms_api.models.attendance import Holiday
from hrms_api.models.master import Company
from hrms_api.models.client import Client

holidays_bp = Blueprint("holidays", __name__, url_prefix="/api/v1/holidays")


def _ok(data=None, status=200, **meta):
    payload = {"success": True, "data": data}
    if meta:
        payload["meta"] = meta
    return jsonify(payload), status


def _fail(msg, status=400):
    return jsonify({"success": False, "error": {"message": msg}}), status


@holidays_bp.get("")
@jwt_required()
def list_holidays():
    """List holidays with optional filters."""
    company_id = request.args.get("company_id", type=int)
    client_id = request.args.get("client_id", type=int)
    year = request.args.get("year", type=int, default=datetime.now().year)
    
    query = Holiday.query.filter(Holiday.is_active == True)
    
    if company_id:
        query = query.filter(Holiday.company_id == company_id)
    if client_id:
        query = query.filter((Holiday.client_id == client_id) | (Holiday.client_id.is_(None)))
    
    # Filter by year
    query = query.filter(
        db.extract('year', Holiday.date) == year
    )
    
    holidays = query.order_by(Holiday.date.asc()).all()
    
    return _ok([h.to_dict() for h in holidays])


@holidays_bp.post("")
@jwt_required()
def create_holiday():
    """Create a new holiday."""
    data = request.get_json() or {}
    
    required = ["company_id", "date", "name"]
    for field in required:
        if not data.get(field):
            return _fail(f"{field} is required")
    
    # Parse date
    try:
        holiday_date = datetime.strptime(data["date"], "%Y-%m-%d").date()
    except ValueError:
        return _fail("Invalid date format. Use YYYY-MM-DD")

    # Validate client belongs to company
    if data.get("client_id"):
        client = Client.query.get(data["client_id"])
        if not client:
            return _fail("Client not found")
        if client.company_id != int(data["company_id"]):
            return _fail("Client does not belong to the selected company")
    
    # Check for duplicate
    existing = Holiday.query.filter_by(
        company_id=data["company_id"],
        client_id=data.get("client_id"),
        date=holiday_date
    ).first()
    
    if existing:
        return _fail("Holiday already exists for this date and company/client")
    
    holiday = Holiday(
        company_id=data["company_id"],
        client_id=data.get("client_id"),
        date=holiday_date,
        name=data["name"],
        description=data.get("description"),
        is_recurring=data.get("is_recurring", False),
        # department_id=data.get("department_id")
    )
    
    db.session.add(holiday)
    db.session.commit()
    
    return _ok(holiday.to_dict(), 201)


@holidays_bp.put("/<int:id>")
@jwt_required()
def update_holiday(id):
    """Update a holiday."""
    holiday = Holiday.query.get(id)
    if not holiday:
        return _fail("Holiday not found", 404)
    
    data = request.get_json() or {}
    
    if "date" in data:
        try:
            holiday.date = datetime.strptime(data["date"], "%Y-%m-%d").date()
        except ValueError:
            return _fail("Invalid date format")
    
    if "name" in data:
        holiday.name = data["name"]
    if "description" in data:
        holiday.description = data["description"]
    if "is_recurring" in data:
        holiday.is_recurring = data["is_recurring"]
    if "client_id" in data:
        holiday.client_id = data["client_id"]
    # if "department_id" in data:
    #     holiday.department_id = data["department_id"]
    if "is_active" in data:
        holiday.is_active = data["is_active"]
    
    db.session.commit()
    return _ok(holiday.to_dict())


@holidays_bp.delete("/<int:id>")
@jwt_required()
def delete_holiday(id):
    """Delete (soft) a holiday."""
    holiday = Holiday.query.get(id)
    if not holiday:
        return _fail("Holiday not found", 404)
    
    holiday.is_active = False
    db.session.commit()
    
    return _ok({"message": "Holiday deleted"})


@holidays_bp.post("/bulk")
@jwt_required()
def bulk_create_holidays():
    """Create multiple holidays at once (for importing standard holidays)."""
    data = request.get_json() or {}
    holidays_data = data.get("holidays", [])
    company_id = data.get("company_id")
    
    if not company_id:
        return _fail("company_id is required")
    
    created = []
    for h in holidays_data:
        try:
            holiday_date = datetime.strptime(h["date"], "%Y-%m-%d").date()
            
            # Skip if already exists
            existing = Holiday.query.filter_by(
                company_id=company_id,
                client_id=h.get("client_id"),
                date=holiday_date
            ).first()
            
            if not existing:
                holiday = Holiday(
                    company_id=company_id,
                    client_id=h.get("client_id"),
                    date=holiday_date,
                    name=h["name"],
                    description=h.get("description"),
                    is_recurring=h.get("is_recurring", False)
                )
                db.session.add(holiday)
                created.append(holiday)
        except Exception as e:
            continue
    
    db.session.commit()
    
    return _ok({
        "created": len(created),
        "holidays": [h.to_dict() for h in created]
    }, 201)
