from flask import Blueprint, request, jsonify
from datetime import datetime, date, timedelta
from hrms_api.services.dashboard_hr_service import get_hr_summary, get_attendance_trend
from hrms_api.rbac import require_perm

dashboard_hr_bp = Blueprint('dashboard_hr', __name__, url_prefix='/api/v1/dashboard/hr')

@dashboard_hr_bp.route('/summary', methods=['GET'])
@require_perm("dashboard.hr.view")
def summary():
    company_id = request.args.get('company_id')
    date_str = request.args.get('date')
    client_id_str = request.args.get('client_id')
    start_str = request.args.get('start_date')
    end_str = request.args.get('end_date')
    
    if not company_id:
        return jsonify({"success": False, "error": "company_id is required"}), 400
        
    target_date = None
    if date_str:
        try:
            target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            return jsonify({"success": False, "error": "Invalid date format (YYYY-MM-DD)"}), 400

    start_date = None
    if start_str:
        try:
            start_date = datetime.strptime(start_str, "%Y-%m-%d").date()
        except ValueError:
            pass # Ignore invalid

    end_date = None
    if end_str:
        try:
            end_date = datetime.strptime(end_str, "%Y-%m-%d").date()
        except ValueError:
            pass

    client_id = int(client_id_str) if client_id_str and client_id_str.isdigit() else None
            
    try:
        data = get_hr_summary(int(company_id), target_date, client_id, start_date, end_date)
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@dashboard_hr_bp.route('/attendance-trend', methods=['GET'])
@require_perm("dashboard.hr.view")
def attendance_trend():
    company_id = request.args.get('company_id')
    from_str = request.args.get('from')
    to_str = request.args.get('to')
    
    if not all([company_id, from_str, to_str]):
        return jsonify({"success": False, "error": "company_id, from, and to are required"}), 400
        
    try:
        from_date = datetime.strptime(from_str, "%Y-%m-%d").date()
        to_date = datetime.strptime(to_str, "%Y-%m-%d").date()
        
        data = get_attendance_trend(int(company_id), from_date, to_date)
        return jsonify({"success": True, "data": data})
    except ValueError:
        return jsonify({"success": False, "error": "Invalid date format (YYYY-MM-DD)"}), 400
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@dashboard_hr_bp.route('/analytics/workforce', methods=['GET'])
@require_perm("dashboard.hr.view")
def workforce_analytics():
    company_id = request.args.get('company_id')
    client_id_str = request.args.get('client_id')
    
    if not company_id:
        return jsonify({"success": False, "error": "company_id is required"}), 400
        
    client_id = int(client_id_str) if client_id_str and client_id_str.isdigit() else None
    
    try:
        from hrms_api.services.dashboard_hr_service import get_workforce_analytics
        data = get_workforce_analytics(int(company_id), client_id)
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
