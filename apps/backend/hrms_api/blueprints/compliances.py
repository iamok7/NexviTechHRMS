from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from hrms_api.extensions import db
from hrms_api.services.compliance_service import (
    generate_compliances_for_pay_run,
    lock_compliances_for_pay_run,
    ComplianceServiceError
)
from hrms_api.models.payroll.compliance_models import (
    PfContribution, EsicContribution, PtContribution
)
from hrms_api.rbac import require_perm

bp = Blueprint("compliances", __name__, url_prefix="/api/v1/compliances")

@bp.route('/pay-runs/<int:pay_run_id>/generate', methods=['POST'])
@require_perm('payroll.compliance.generate')
def generate(pay_run_id):
    data = request.get_json() or {}
    force = data.get('force', False)
    try:
        result = generate_compliances_for_pay_run(
            pay_run_id=pay_run_id,
            current_user_id=get_jwt_identity(),
            force=force
        )
        return jsonify({"success": True, "data": result})
    except ComplianceServiceError as e:
        return jsonify({"success": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@bp.route('/pay-runs/<int:pay_run_id>/lock', methods=['POST'])
@require_perm('payroll.compliance.lock')
def lock(pay_run_id):
    try:
        lock_compliances_for_pay_run(pay_run_id, get_jwt_identity())
        return jsonify({"success": True, "message": "Compliances locked successfully"})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@bp.route('/pay-runs/<int:pay_run_id>/pf', methods=['GET'])
@require_perm('payroll.compliance.view')
def get_pf(pay_run_id):
    items = PfContribution.query.filter_by(pay_run_id=pay_run_id).all()
    return jsonify({"success": True, "data": [{
        "id": i.id,
        "employee_id": i.employee_id,
        "pf_number": i.pf_number,
        "uan": i.uan,
        "wage_base": float(i.wage_base),
        "employee_contrib": float(i.employee_contrib),
        "employer_contrib_epf": float(i.employer_contrib_epf),
        "employer_contrib_eps": float(i.employer_contrib_eps),
        "status": i.status
    } for i in items]})

@bp.route('/pay-runs/<int:pay_run_id>/esic', methods=['GET'])
@require_perm('payroll.compliance.view')
def get_esic(pay_run_id):
    items = EsicContribution.query.filter_by(pay_run_id=pay_run_id).all()
    return jsonify({"success": True, "data": [{
        "id": i.id,
        "employee_id": i.employee_id,
        "esic_number": i.esic_number,
        "wage_base": float(i.wage_base),
        "employee_contrib": float(i.employee_contrib),
        "employer_contrib": float(i.employer_contrib),
        "status": i.status
    } for i in items]})

@bp.route('/pay-runs/<int:pay_run_id>/pt', methods=['GET'])
@require_perm('payroll.compliance.view')
def get_pt(pay_run_id):
    items = PtContribution.query.filter_by(pay_run_id=pay_run_id).all()
    return jsonify({"success": True, "data": [{
        "id": i.id,
        "employee_id": i.employee_id,
        "state_code": i.state_code,
        "wage_base": float(i.wage_base),
        "tax_amount": float(i.tax_amount),
        "status": i.status
    } for i in items]})
