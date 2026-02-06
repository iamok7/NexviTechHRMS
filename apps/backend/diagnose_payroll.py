from hrms_api.wsgi import app
from hrms_api.models.employee import Employee
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.payroll.cycle import PayCycle
from hrms_api.models.payroll.pay_run import PayRunItem
from hrms_api.extensions import db
from sqlalchemy import or_

def diagnose():
    ctx = app.app_context()
    ctx.push()
    
    print("--- Payroll Diagnostic ---")
    
    # 1. Find Employee
    search = "Sandip"
    emp = Employee.query.filter(Employee.first_name.ilike(f"%{search}%")).first()
    if not emp:
        print(f"Employee '{search}' not found.")
        return
        
    print(f"Emp: {emp.first_name} (ID: {emp.id})")
    
    # 2. Check Rollup (Dec 2025)
    month = 12
    year = 2025
    rollup = AttendanceMonthlyRollup.query.filter_by(employee_id=emp.id, month=month, year=year).first()
    
    if rollup:
        print(f"Rollup: YES | Status: {rollup.status} | Source: {rollup.raw_stats.get('source_type')}")
        print(f"Overrides: {rollup.raw_stats.get('financial_overrides')}")
    else:
        print(f"Rollup: NO for {month}/{year}")
        
    # 3. Check Pay Cycles
    cycles = PayCycle.query.filter_by(company_id=emp.company_id, active=True).all()
    found = False
    for c in cycles:
        match = True
        if c.department_id and c.department_id != emp.department_id: match = False
        if c.designation_id and c.designation_id != emp.designation_id: match = False
        
        if match:
            print(f"MATCH Cycle: {c.name} (ID: {c.id})")
            found = True

    if not found:
        print("NO MATCHING CYCLES")

if __name__ == "__main__":
    diagnose()
