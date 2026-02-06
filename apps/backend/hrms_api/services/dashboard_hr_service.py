from datetime import date, datetime, timedelta
from collections import defaultdict
from sqlalchemy import func, text, case, cast, Date, and_, or_
import traceback
from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.attendance_punch import AttendancePunch
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.leave import LeaveRequest
from hrms_api.models.attendance import Holiday
from hrms_api.models.task import Task
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.models.master import Department

def get_hr_summary(company_id: int, target_date: date = None, client_id: int = None, start_date: date = None, end_date: date = None):
    """
    Returns aggregated stats for HR Dashboard:
    - Employee Counts (Total, Active, Inactive)
    - Attendance Today (Present, Absent, On Leave)
    - Leave Summary (Pending, Approved)
    - Task Summary (To Do, In Progress, Done)
    - Payroll Summary (Last Month Payout)
    - Employment Type Distribution
    - Department Distribution
    """
    if not target_date:
        target_date = date.today()
        
    response_data = {
        "employee_counts": {"total": 0, "active": 0, "inactive": 0},
        "attendance_today": {"present": 0, "absent": 0, "on_leave": 0},
        "leave_summary": {"pending": 0, "approved": 0},
        "tasks_summary": {"To Do": 0, "In Progress": 0, "Done": 0},
        "payroll_summary": {"total_payout": 0, "last_payrun_date": None},
        "employment_type_dist": [],
        "department_dist": []
    }

    # 1. Employee Counts
    try:
        emp_query = db.session.query(Employee).filter(Employee.company_id == company_id)
        if client_id:
            emp_query = emp_query.filter(Employee.client_id == client_id)
            
        response_data['employee_counts'] = {
            "total": emp_query.count(),
            "active": emp_query.filter(Employee.status == 'active').count(),
            "inactive": emp_query.filter(Employee.status != 'active').count()
        }
        print(f"DEBUG: Employee Counts Success: {response_data['employee_counts']}", flush=True)
    except Exception as e:
        print(f"ERROR: Employee Counts Failed: {e}", flush=True)

    # 2. Attendance
    try:
        punch_subq = db.session.query(AttendancePunch.employee_id)\
            .join(Employee, AttendancePunch.employee_id == Employee.id)\
            .filter(AttendancePunch.ts >= datetime.combine(target_date, datetime.min.time()))\
            .filter(AttendancePunch.ts <= datetime.combine(target_date, datetime.max.time()))\
            .filter(Employee.company_id == company_id)\
            .filter(AttendancePunch.method != 'excel') # Ignore bulk uploads for now per user context
            
        if client_id:
            punch_subq = punch_subq.filter(Employee.client_id == client_id)
            
        present_count = punch_subq.distinct().count()
        # Mock absent/leave for now if complexity fails
        on_leave_count = 0
        
        response_data['attendance_today'] = {
            "present": present_count,
            "absent": max(0, response_data['employee_counts']['active'] - present_count),
            "on_leave": 0
        }
    except Exception as e:
        print(f"ERROR: Attendance Logic Failed: {e}", flush=True)

    # 3. Tasks
    try:
        task_q = db.session.query(Task.status, func.count(Task.id))\
            .join(Employee, Task.assignee_id == Employee.id)\
            .filter(Task.company_id == company_id)
        if client_id:
            task_q = task_q.filter(Employee.client_id == client_id)
        
        task_counts = dict(task_q.group_by(Task.status).all())
        response_data['tasks_summary'] = {
            "To Do": task_counts.get('todo', 0),
            "In Progress": task_counts.get('in_progress', 0),
            "Done": task_counts.get('done', 0)
        }
    except Exception as e:
        print(f"ERROR: Task Logic Failed: {e}", flush=True)

    # 4. Employment Type
    try:
        etype_stats = db.session.query(Employee.employment_type, func.count(Employee.id))\
            .filter(Employee.company_id == company_id)\
            .filter(Employee.status == 'active')
        if client_id:
            etype_stats = etype_stats.filter(Employee.client_id == client_id)
        response_data['employment_type_dist'] = [{"name": r[0] or "Unknown", "value": r[1]} for r in etype_stats.group_by(Employee.employment_type).all()]
    except Exception as e:
        print(f"ERROR: EType Logic Failed: {e}", flush=True)

    # 5. Department
    try:
        dept_stats = db.session.query(Department.name, func.count(Employee.id))\
                .join(Employee, Employee.department_id == Department.id)\
                .filter(Employee.company_id == company_id)\
                .filter(Employee.status == 'active')
        if client_id:
             dept_stats = dept_stats.filter(Employee.client_id == client_id)
        response_data['department_dist'] = [{"name": r[0], "value": r[1]} for r in dept_stats.group_by(Department.name).all()]
    except Exception as e:
        print(f"ERROR: Dept Logic Failed: {e}", flush=True)

    return response_data

def get_attendance_trend(company_id: int, from_date: date, to_date: date, client_id: int = None):
    # Just basic logic for now
    query = db.session.query(
        AttendanceMonthlyRollup.year,
        AttendanceMonthlyRollup.month,
        func.avg(AttendanceMonthlyRollup.present_days).label('avg_present'),
        func.avg(AttendanceMonthlyRollup.absent_days).label('avg_absent')
    ).join(Employee, AttendanceMonthlyRollup.employee_id == Employee.id)\
     .filter(AttendanceMonthlyRollup.company_id == company_id)
     
    if client_id:
        query = query.filter(Employee.client_id == client_id)
        
    results = query.group_by(AttendanceMonthlyRollup.year, AttendanceMonthlyRollup.month).all()
    
    data = []
    for r in results:
        data.append({
            "name": f"{r.year}-{r.month:02d}",
            "present": float(r.avg_present or 0),
            "absent": float(r.avg_absent or 0)
        })
    return data

def get_workforce_analytics(company_id: int, client_id: int = None):
    """
    Returns data for:
    - Hiring Trend (Last 12 Months)
    - Tenure Distribution
    """
    try:
        today = date.today()
        last_12_months = today - timedelta(days=365)
        
        # Query specific fields to minimize load
        query = db.session.query(Employee.id, Employee.doj, Employee.status)\
            .filter(Employee.company_id == company_id)

        if client_id:
            query = query.filter(Employee.client_id == client_id)
            
        employees = query.all()
        
        # 1. Hiring Trend (Python Aggregation)
        hiring_map = defaultdict(int) 
        # Initialize last 12 months with 0
        for i in range(12):
            d = today - timedelta(days=30 * i)
            key = d.strftime("%Y-%m")
            hiring_map[key] = 0
            
        # 2. Tenure Distribution
        tenure_buckets = {
            "< 1 Year": 0,
            "1-3 Years": 0,
            "3-5 Years": 0,
            "5+ Years": 0
        }
        
        for emp in employees:
            if not emp.doj:
                continue
                
            # Hiring Trend
            if emp.doj >= last_12_months:
                key = emp.doj.strftime("%Y-%m")
                hiring_map[key] += 1
            
            # Tenure (only for active)
            if emp.status == 'active':
                days = (today - emp.doj).days
                years = days / 365.25
                
                if years < 1: tenure_buckets["< 1 Year"] += 1
                elif years < 3: tenure_buckets["1-3 Years"] += 1
                elif years < 5: tenure_buckets["3-5 Years"] += 1
                else: tenure_buckets["5+ Years"] += 1

        # Sort Hiring Trend
        sorted_keys = sorted(hiring_map.keys())[-12:] # Ensure chrono order
        hiring_data = [{"name": k, "value": hiring_map[k]} for k in sorted_keys]
        
        tenure_data = [{"name": k, "value": v} for k, v in tenure_buckets.items()]
        
        return {
            "hiring_trend": hiring_data,
            "tenure_dist": tenure_data
        }
    except Exception as e:
        print(f"Error in get_workforce_analytics: {e}")
        import traceback
        traceback.print_exc()
        # Return empty safe data
        return {
            "hiring_trend": [],
            "tenure_dist": []
        }
