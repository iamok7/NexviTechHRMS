from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from hrms_api.models.master import Company, Department
from hrms_api.models.client import Client
from hrms_api.models.payroll.cycle import PayCycle
from hrms_api.extensions import db

bp = Blueprint("pay_cycle_config", __name__, url_prefix="/api/v1/attendance/pay-cycle-config")

@bp.post("")
@jwt_required()
def update_config():
    """
    Update Pay Cycle Configuration for an Entity.
    Body:
      {
        "level": "company" | "client" | "department",
        "entity_id": <int>,
        "start_day": <int> (1-28)
      }
    """
    data = request.get_json()
    level = data.get("level")
    entity_id = data.get("entity_id")
    start_day = data.get("start_day")

    if not all([level, entity_id, start_day]):
        return jsonify({"success": False, "error": {"message": "Missing required fields"}}), 400
        
    try:
        start_day = int(start_day)
        if not (1 <= start_day <= 31):
            return jsonify({"success": False, "error": {"message": "Start day must be between 1 and 31"}}), 400
    except ValueError:
         return jsonify({"success": False, "error": {"message": "Invalid start day"}}), 400

    target = None
    company_id = None
    client_id = None
    department_id = None
    
    pay_cycle_query = PayCycle.query

    if level == "company":
        target = Company.query.get(entity_id)
        if target:
            company_id = target.id
            pay_cycle_query = pay_cycle_query.filter(
                PayCycle.company_id == company_id,
                PayCycle.client_id == None,
                PayCycle.department_id == None
            )

    elif level == "client":
        target = Client.query.get(entity_id)
        if target:
            client_id = target.id
            company_id = target.company_id
            pay_cycle_query = pay_cycle_query.filter(
                PayCycle.client_id == client_id,
                PayCycle.department_id == None
            )

    elif level == "department":
        target = Department.query.get(entity_id)
        if target:
            department_id = target.id
            company_id = target.company_id
            client_id = target.client_id
            pay_cycle_query = pay_cycle_query.filter(
                PayCycle.department_id == department_id
            )

    else:
        return jsonify({"success": False, "error": {"message": "Invalid level"}}), 400
        
    if not target:
        return jsonify({"success": False, "error": {"message": f"{level.title()} not found"}}), 404
        
    # 1. Update the Entity's direct attribute (Source of Truth 1)
    target.pay_cycle_start_day = start_day
    
    # 2. Update/Create PayCycle record (Source of Truth 2 - For List & Payroll)
    if not company_id and level != 'company':
         # Attempt to fallback if company_id is missing on client/dept (unlikely but safe)
         if level == 'client':
             pass # Client might default to global? But usually belongs to company.
         pass

    if company_id:
        # Check for existing PayCycle
        pc = pay_cycle_query.first()
        
        cycle_name = f"{target.name} Pay Cycle"
        
        if pc:
            # Update existing
            pc.period_anchor_day = start_day
            pc.name = cycle_name # Ensure name matches entity if renamed
            # Can also update active status etc if we pass it
        else:
            # Create new
            pc = PayCycle(
                company_id=company_id,
                client_id=client_id,
                department_id=department_id,
                name=cycle_name,
                period_anchor_day=start_day,
                period_type='monthly',
                active=True,
                timezone='Asia/Kolkata', # Default
                priority=100
            )
            db.session.add(pc)

    db.session.commit()
    
    return jsonify({
        "success": True, 
        "message": f"Updated pay cycle for {level} {target.name}",
        "data": {
            "level": level,
            "id": target.id,
            "start_day": start_day
        }
    })
