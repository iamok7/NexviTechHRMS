from hrms_api.wsgi import app
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.models.payroll.pay_profile import EmployeePayProfile
from hrms_api.models.payroll.cycle import PayCycle
from hrms_api.models.employee import Employee
from hrms_api.extensions import db
from datetime import date
from sqlalchemy import or_

def debug_calc():
    ctx = app.app_context()
    ctx.push()
    
    emp_id = 120
    company_id = 2
    year = 2025
    month = 12
    
    print(f"--- Debugging Payroll for Emp {emp_id} ---")
    
    # 1. Rollup
    rollup = AttendanceMonthlyRollup.query.filter_by(
        company_id=company_id, year=year, month=month, status='locked', employee_id=emp_id
    ).first()
    
    if not rollup:
        print("FAIL: No Locked Rollup found!")
        r_draft = AttendanceMonthlyRollup.query.filter_by(
            company_id=company_id, year=year, month=month, employee_id=emp_id
        ).first()
        if r_draft:
             print(f"Found DRAFT rollup: {r_draft.id}")
        else:
             print("No rollup found at all.")
        return

    print(f"PASS: Found Rollup {rollup.id}. OT: {rollup.overtime_minutes}")

    # 2. Employee
    emp = Employee.query.get(emp_id)
    if not emp:
        print("FAIL: Employee not found")
        return
    print(f"PASS: Found Employee. Desig: {emp.designation_id}")

    # 3. Pay Profile
    period_end = date(2025, 12, 31)
    profile = EmployeePayProfile.query.filter(
        EmployeePayProfile.employee_id == emp_id,
        EmployeePayProfile.effective_from <= period_end,
        or_(EmployeePayProfile.effective_to.is_(None), EmployeePayProfile.effective_to >= period_end)
    ).order_by(EmployeePayProfile.effective_from.desc()).first()
    
    if not profile:
        print("FAIL: No Pay Profile found covering Dec 31, 2025")
        # Check if any profile exists
        any_prof = EmployeePayProfile.query.filter_by(employee_id=emp_id).all()
        print(f"Existing profiles: {[p.effective_from for p in any_prof]}")
        return
        
    print(f"PASS: Found Profile {profile.id}. Gross: {profile.monthly_gross}")

    # 4. Dry Run Logic
    print("--- Logic Check ---")
    # Basic logic
    gross_base = profile.monthly_gross or 0
    print(f"Base: {gross_base}")
    # Components?
    # Assume Legacy
    print("Using Legacy Rules")
    
    # Check OT Logic
    ot_mins = float(rollup.overtime_minutes or 0)
    ot_hours = round(ot_mins / 60.0, 2)
    print(f"OT Hours: {ot_hours}")
    
    ot_rate = 0
    if emp.designation:
        print(f"Designation: {emp.designation.name}, Rate: {emp.designation.ot_rate}")
        ot_rate = float(emp.designation.ot_rate or 0)
    
    earned_ot = round(ot_hours * ot_rate, 2)
    print(f"Calculated OT Amount: {earned_ot}")

if __name__ == "__main__":
    debug_calc()
