from flask import Blueprint, request, jsonify
from hrms_api.services.dashboard_payroll_service import get_payroll_summary, get_payroll_trend
from hrms_api.rbac import require_perm

dashboard_payroll_bp = Blueprint('dashboard_payroll', __name__, url_prefix='/api/v1/dashboard/payroll')

@dashboard_payroll_bp.route('/summary', methods=['GET'])
@require_perm("dashboard.payroll.view")
def summary():
    company_id = request.args.get('company_id')
    year = request.args.get('year')
    month = request.args.get('month')
    
    if not company_id:
        return jsonify({"success": False, "error": "company_id is required"}), 400
        
    try:
        y = int(year) if year else None
        m = int(month) if month else None
        
        data = get_payroll_summary(int(company_id), y, m)
        return jsonify({"success": True, "data": data})
    except ValueError:
        return jsonify({"success": False, "error": "Invalid year/month"}), 400
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@dashboard_payroll_bp.route('/trend', methods=['GET'])
@require_perm("dashboard.payroll.view")
def trend():
    company_id = request.args.get('company_id')
    months = request.args.get('months', 6)
    
    if not company_id:
        return jsonify({"success": False, "error": "company_id is required"}), 400
        
    try:
        data = get_payroll_trend(int(company_id), int(months))
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
