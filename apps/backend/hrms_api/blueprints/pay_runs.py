from flask import Blueprint, request, jsonify
from hrms_api.extensions import db
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.services.pay_run_service import (
    create_pay_run, calculate_pay_run_items, approve_pay_run, 
    lock_pay_run, unlock_pay_run, auto_generate_pay_runs, PayRunServiceError
)
from hrms_api.rbac import require_perm
from flask_jwt_extended import get_jwt_identity

bp = Blueprint("pay_runs", __name__, url_prefix="/api/v1/pay-runs")

@bp.route('', methods=['POST'])
@require_perm('payroll.run.create')
def create():
    data = request.get_json()
    try:
        run = create_pay_run(
            company_id=data.get('company_id'),
            year=data.get('year'),
            month=data.get('month'),
            pay_cycle_id=data.get('pay_cycle_id'),
            run_name=data.get('run_name'),
            current_user_id=get_jwt_identity()
        )
        return jsonify({"success": True, "data": {
            "id": run.id,
            "status": run.status,
            "period_start": run.period_start.isoformat(),
            "period_end": run.period_end.isoformat()
        }}), 201
    except PayRunServiceError as e:
        return jsonify({"success": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@bp.route('', methods=['GET'])
@require_perm('payroll.run.view')
def list_runs():
    company_id = request.args.get('company_id')
    year = request.args.get('year')
    month = request.args.get('month')
    
    query = PayRun.query
    if company_id:
        try:
            query = query.filter_by(company_id=int(company_id))
        except ValueError:
            return jsonify({"success": False, "error": "company_id must be an integer"}), 400
    if year:
        try:
            query = query.filter_by(year=int(year))
        except ValueError:
            return jsonify({"success": False, "error": "year must be an integer"}), 400
    if month:
        try:
            query = query.filter_by(month=int(month))
        except ValueError:
            return jsonify({"success": False, "error": "month must be an integer"}), 400
        
    runs = query.order_by(PayRun.id.desc()).all()
    
    return jsonify({"success": True, "data": [{
        "id": r.id,
        "run_name": r.run_name,
        "year": r.year,
        "month": r.month,
        "status": r.status,
        "period_start": r.period_start.isoformat(),
        "period_end": r.period_end.isoformat(),
        "created_at": r.created_at.isoformat()
    } for r in runs]})

@bp.route('/<int:id>', methods=['GET'])
@require_perm('payroll.run.view')
def get_run(id):
    run = PayRun.query.get_or_404(id)
    return jsonify({"success": True, "data": {
        "id": run.id,
        "run_name": run.run_name,
        "year": run.year,
        "month": run.month,
        "status": run.status,
        "period_start": run.period_start.isoformat(),
        "period_end": run.period_end.isoformat(),
        "created_at": run.created_at.isoformat(),
        "calculated_at": run.calculated_at.isoformat() if run.calculated_at else None,
        "approved_at": run.approved_at.isoformat() if run.approved_at else None,
        "locked_at": run.locked_at.isoformat() if run.locked_at else None
    }})

@bp.route('/<int:id>/calculate', methods=['POST'])
@require_perm('payroll.run.calculate')
def calculate(id):
    data = request.get_json() or {}
    force = data.get('force', False)
    try:
        result = calculate_pay_run_items(
            pay_run_id=id,
            current_user_id=get_jwt_identity(),
            force=force
        )
        return jsonify({"success": True, "data": result})
    except PayRunServiceError as e:
        return jsonify({"success": False, "error": str(e)}), 400

@bp.route('/<int:id>/items', methods=['GET'])
@require_perm('payroll.run.view')
def list_items(id):
    items = PayRunItem.query.filter_by(pay_run_id=id).all()
    return jsonify({"success": True, "data": [{
        "id": i.id,
        "employee_id": i.employee_id,
        "employee_code": i.employee.code if i.employee else None,
        "employee_name": f"{i.employee.first_name} {i.employee.last_name}" if i.employee else None,
        "paid_days": i.paid_days,
        "present_days": i.present_days,
        "weekly_off_days": i.weekly_off_days,
        "holiday_days": i.holiday_days,
        "lop_days": i.lop_days,
        "leave_paid_days": i.leave_paid_days,
        "leave_unpaid_days": i.leave_unpaid_days,
        "overtime_minutes": i.overtime_minutes or 0,
        "gross": float(i.gross or 0),
        "deductions": float(i.deductions or 0),
        "net": float(i.net or 0),
        "pf": float(i.pf or 0),
        "esi": float(i.esi or 0),
        "pt": float(i.pt or 0),
        "lwf": float(i.lwf or 0),
        "components": i.components_json
    } for i in items]})

@bp.route('/<int:id>', methods=['DELETE'])
@require_perm('payroll.run.create') # Use create perm (easier for troubleshooting)
def delete_run(id):
    run = PayRun.query.get_or_404(id)
    # Allow deleting locked runs for testing/cleanup
    # if run.status == 'locked':
    #      return jsonify({"success": False, "error": "Cannot delete locked pay run"}), 400
    
    # Items cascade delete usually? If not, manual delete
    PayRunItem.query.filter_by(pay_run_id=id).delete()
    db.session.delete(run)
    db.session.commit()
    return jsonify({"success": True, "message": "Pay run deleted"})

@bp.route('/<int:id>/approve', methods=['POST'])
@require_perm('payroll.run.approve')
def approve(id):
    try:
        run = approve_pay_run(id, get_jwt_identity())
        return jsonify({"success": True, "data": {"status": run.status}})
    except PayRunServiceError as e:
        return jsonify({"success": False, "error": str(e)}), 400

@bp.route('/<int:id>/lock', methods=['POST'])
@require_perm('payroll.run.lock')
def lock(id):
    try:
        run = lock_pay_run(id, get_jwt_identity())
        return jsonify({"success": True, "data": {"status": run.status}})
    except PayRunServiceError as e:
        return jsonify({"success": False, "error": str(e)}), 400


@bp.route('/<int:id>/unlock', methods=['POST'])
@require_perm('payroll.run.lock')
def unlock(id):
    try:
        run = unlock_pay_run(id, get_jwt_identity())
        return jsonify({"success": True, "data": {"status": run.status}})
    except PayRunServiceError as e:
        return jsonify({"success": False, "error": str(e)}), 400

@bp.route('/auto-generate', methods=['POST'])
@require_perm('payroll.run.create') 
def auto_generate():
    data = request.get_json() or {}
    year = data.get('year')
    month = data.get('month')
    company_id = data.get('company_id')
    
    if not year or not month:
        return jsonify({"success": False, "error": "Year and Month are required"}), 400
        
    try:
        results = auto_generate_pay_runs(
            year=int(year),
            month=int(month),
            company_id=int(company_id) if company_id else None,
            current_user_id=get_jwt_identity()
        )
        return jsonify({"success": True, "data": results})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
