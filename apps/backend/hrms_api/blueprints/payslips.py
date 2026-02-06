from flask import Blueprint, request, jsonify, make_response
from flask_jwt_extended import get_jwt_identity
from hrms_api.extensions import db
from hrms_api.models.payroll.payslip import Payslip
from hrms_api.services.payslip_service import PayslipService
from hrms_api.services.payroll_common import get_pay_run_for_period
from hrms_api.blueprints.auth_decorators import token_required
from hrms_api.rbac import require_perm

payroll_payslips_bp = Blueprint("payroll_payslips", __name__, url_prefix="/api/v1/payroll/payslips")
payroll_payslips_bp.strict_slashes = False  # Fixes redirect issue that strips Authorization header
svc = PayslipService()

@payroll_payslips_bp.route("", methods=["GET"])
@payroll_payslips_bp.route("/", methods=["GET"])
@token_required
# @require_perm("payroll.payslip.view_all") # Temporarily disabled for debugging
def list_all_payslips(current_user):
    """
    List payslips with filters (year, month, company).
    """
    page = int(request.args.get("page", 1))
    limit = int(request.args.get("limit", 20))
    
    filters = {}
    if request.args.get("company_id"):
        filters["company_id"] = int(request.args.get("company_id"))
    if request.args.get("year"):
        filters["year"] = int(request.args.get("year"))
    if request.args.get("month"):
        filters["month"] = int(request.args.get("month"))
    if request.args.get("employee_id"):
        filters["employee_id"] = int(request.args.get("employee_id"))
        
    pagination = svc.list_payslips_generic(page, limit, filters)
    
    items = []
    for p in pagination.items:
        items.append({
            "id": p.id,
            "employee_id": p.employee_id,
            "employee_code": p.employee_code,
            "employee_name": p.employee_name,
            "designation_name": p.designation_name,
            "department_name": p.department_name,
            "net_pay": float(p.net_pay) if p.net_pay else 0,
            "gross_earnings": float(p.gross_earnings) if p.gross_earnings else 0,
            "gross_pay": float(p.gross_earnings) if p.gross_earnings else 0,  # Alias for frontend
            "paid_days": float(p.paid_days) if p.paid_days else 0,
            "days_worked": float(p.paid_days) if p.paid_days else 0,  # Alias for frontend
            "lop_days": float(p.lop_days) if p.lop_days else 0,
            "status": p.status,
            "generated_at": p.generated_at.isoformat() if p.generated_at else None,
        })
        
    return jsonify({
        "success": True,
        "data": {
            "items": items,
            "total": pagination.total,
            "page": page,
            "limit": limit
        }
    })

# --- Admin Endpoints ---

@payroll_payslips_bp.route("/pay-runs/<int:pay_run_id>/generate", methods=["POST"])
@token_required
@require_perm("payroll.payslip.generate")
def generate_payslips(current_user, pay_run_id):
    """
    Generate payslip snapshots for a PayRun.
    """
    data = request.get_json() or {}
    force = data.get("force", False)
    
    try:
        # current_user is passed from decorator, but we need ID.
        # Assuming current_user is User object or we use get_jwt_identity()
        # The decorator passes User object usually.
        user_id = current_user.id
        
        result = svc.generate_payslips_for_pay_run(pay_run_id, user_id, force=force)
        return jsonify({"success": True, "data": result})
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@payroll_payslips_bp.route("/pay-runs/<int:pay_run_id>", methods=["GET"])
@token_required
@require_perm("payroll.payslip.view_all")
def list_payslips(current_user, pay_run_id):
    """
    List generated payslips for a PayRun.
    """
    page = int(request.args.get("page", 1))
    limit = int(request.args.get("limit", 50))
    
    filters = {}
    if request.args.get("employee_id"):
        filters["employee_id"] = int(request.args.get("employee_id"))
    if request.args.get("search"):
        filters["search"] = request.args.get("search")
        
    pagination = svc.list_payslips_for_pay_run(pay_run_id, page, limit, filters)
    
    items = []
    for p in pagination.items:
        items.append({
            "id": p.id,
            "employee_id": p.employee_id,
            "employee_code": p.employee_code,
            "employee_name": p.employee_name,
            "net_pay": float(p.net_pay),
            "gross_earnings": float(p.gross_earnings),
            "status": p.status,
            "generated_at": p.generated_at.isoformat() if p.generated_at else None
        })
        
    return jsonify({
        "success": True,
        "data": items,
        "meta": {
            "page": page,
            "limit": limit,
            "total": pagination.total
        }
    })

@payroll_payslips_bp.route("/<int:id>", methods=["GET"])
@token_required
# @require_perm("payroll.payslip.view_all")  # Temporarily disabled for debugging
def get_payslip(current_user, id):
    """
    Get full details of a single Payslip snapshot.
    """
    payslip = Payslip.query.get_or_404(id)
    dto = svc.build_payslip_dto(payslip)
    return jsonify({"success": True, "data": dto})
