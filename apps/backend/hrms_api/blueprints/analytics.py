from datetime import datetime, timedelta
from flask import Blueprint, jsonify, request
from sqlalchemy import func, desc, and_
from hrms_api.extensions import db
from hrms_api.models.payroll.payslip import Payslip
from hrms_api.models.monthly_attendance import MonthlyAttendance
from hrms_api.models.attendance_punch import AttendancePunch
from hrms_api.models.employee import Employee
from hrms_api.models.master import Company, Department
from hrms_api.models.client import Client

analytics_bp = Blueprint('analytics', __name__, url_prefix='/api/v1/analytics')

@analytics_bp.route('/dashboard', methods=['GET'])
def get_analytics_dashboard():
    try:
        now = datetime.now()
        current_month = now.month
        current_year = now.year
        
        # Filters
        company_id = request.args.get('company_id', type=int)
        client_id = request.args.get('client_id', type=int)
        
        # 1. Financials: Total Net Pay for Current Month
        pay_query = db.session.query(func.sum(Payslip.net_pay))\
            .join(Employee, Payslip.employee_id == Employee.id)\
            .filter(Payslip.month == current_month, Payslip.year == current_year)
            
        if company_id:
            pay_query = pay_query.filter(Payslip.company_id == company_id)
        if client_id:
            pay_query = pay_query.filter(Employee.client_id == client_id)
            
        total_payout = pay_query.scalar() or 0
            
        # 2. Attendance Leaderboard: Output (Present Days)
        # Default: Top Companies. If Company selected: Top Clients. If Client selected: Top Departments.
        
        leaderboard_data = []
        
        base_lb_query = db.session.query(
            func.sum(MonthlyAttendance.present_days).label('total_attendance')
        ).join(Employee, MonthlyAttendance.employee_id == Employee.id)\
         .filter(MonthlyAttendance.month == current_month, MonthlyAttendance.year == current_year)

        if client_id:
            # Group by Department
            lb_query = base_lb_query.add_columns(Department.name.label('label'))\
                .outerjoin(Department, Employee.department_id == Department.id)\
                .filter(Employee.client_id == client_id)
            if company_id:
                lb_query = lb_query.filter(Employee.company_id == company_id)
            
            rows = lb_query.group_by(Department.name).order_by(desc('total_attendance')).limit(5).all()
            leaderboard_data = [{"name": r.label or "Unknown Dept", "value": float(r.total_attendance)} for r in rows]
            
        elif company_id:
            # Group by Client
            lb_query = base_lb_query.add_columns(Client.name.label('label'))\
                .outerjoin(Client, Employee.client_id == Client.id)\
                .filter(Employee.company_id == company_id)
            
            rows = lb_query.group_by(Client.name).order_by(desc('total_attendance')).limit(5).all()
            leaderboard_data = [{"name": r.label or "Head Office", "value": float(r.total_attendance)} for r in rows]
            
        else:
            # Group by Company (Default)
            lb_query = base_lb_query.add_columns(Company.name.label('label'))\
                .join(Company, Employee.company_id == Company.id)
            
            rows = lb_query.group_by(Company.name).order_by(desc('total_attendance')).limit(5).all()
            leaderboard_data = [{"name": r.label, "value": float(r.total_attendance)} for r in rows]

        # 3. 7-Day Trend (Daily Unique Employees Present)
        seven_days_ago = now - timedelta(days=6)
        trend_query = db.session.query(
            func.date(AttendancePunch.ts).label('date'),
            func.count(func.distinct(AttendancePunch.employee_id)).label('count')
        ).join(Employee, AttendancePunch.employee_id == Employee.id)\
         .filter(AttendancePunch.ts >= seven_days_ago)
         
        if company_id:
            trend_query = trend_query.filter(AttendancePunch.company_id == company_id)
        if client_id:
            trend_query = trend_query.filter(Employee.client_id == client_id)
            
        trend_rows = trend_query.group_by(func.date(AttendancePunch.ts)).order_by('date').all()
        
        # Map to all 7 days to avoid gaps
        trend_dict = {r.date.strftime('%Y-%m-%d'): int(r.count) for r in trend_rows}
        dates = [(now - timedelta(days=i)) for i in range(6, -1, -1)]
        
        trend = {
            "labels": [d.strftime('%a') for d in dates],
            "data": [trend_dict.get(d.strftime('%Y-%m-%d'), 0) for d in dates]
        }
            
        # 4. Workforce Distribution
        # Dynamic Grouping similar to Leaderboard
        workforce_data = []
        base_wf_query = db.session.query(func.count(Employee.id).label('count')).filter(Employee.status == 'active')
        
        if client_id:
             # Group by Department
            wf_query = base_wf_query.add_columns(Department.name.label('label'))\
                .outerjoin(Department, Employee.department_id == Department.id)\
                .filter(Employee.client_id == client_id)
            if company_id:
                wf_query = wf_query.filter(Employee.company_id == company_id)
            rows = wf_query.group_by(Department.name).all()
        elif company_id:
            # Group by Client
            wf_query = base_wf_query.add_columns(Client.name.label('label'))\
                .outerjoin(Client, Employee.client_id == Client.id)\
                .filter(Employee.company_id == company_id)
            rows = wf_query.group_by(Client.name).all()
        else:
            # Group by Company
            wf_query = base_wf_query.add_columns(Company.name.label('label'))\
                .join(Company, Employee.company_id == Company.id)
            rows = wf_query.group_by(Company.name).all()
            
        workforce = [
            {
                "name": r.label or ("Head Office" if company_id else "Unknown"),
                "count": r.count,
                "color": "#" + "".join([hex(hash(r.label or "x") % 255)[2:].zfill(2) for _ in range(3)])
            }
            for r in rows
        ]

        return jsonify({
            "success": True,
            "data": {
                "financials": {
                    "total_payout": float(total_payout),
                    "currency": "INR"
                },
                "leaderboard": leaderboard_data,
                "trend": trend,
                "workforce": workforce
            }
        }), 200

    except Exception as e:
        print(f"Analytics Error: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "message": str(e)}), 500
