from hrms_api.wsgi import app
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.models.payroll.cycle import PayCycle
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.employee import Employee
from hrms_api.models.master import Department
from hrms_api.services.pay_run_service import create_pay_run, calculate_pay_run_items
from hrms_api.extensions import db
from datetime import date

def verify_cycle_scoping():
    ctx = app.app_context()
    ctx.push()
    
    print("--- Verifying Pay Cycle Scoping ---")
    
    company_id = 2
    year = 2025
    month = 12
    
    # 1. Setup Test Data
    # Ensure Employee 120 is in a specific Dept
    emp = Employee.query.get(120)
    if not emp:
        print("Employee 120 not found")
        return

    # Create dummy department if needed or use existing
    dept_factory = Department.query.filter_by(name="Factory").first()
    if not dept_factory:
        dept_factory = Department(name="Factory", company_id=company_id)
        db.session.add(dept_factory)
        db.session.commit()
    
    # Assign Emp 120 to Factory
    emp.department_id = dept_factory.id
    db.session.commit()
    print(f"Employee 120 assigned to Dept: {dept_factory.name} ({dept_factory.id})")
    
    # Ensure Rollup is Locked
    rollup = AttendanceMonthlyRollup.query.filter_by(employee_id=120, month=12).first()
    if rollup:
        rollup.status = 'locked'
        db.session.commit()
    else:
        print("Rollup not found! Cannot verify.")
        return

    # 2. creating TWO Cycles
    # Cycle A: Scoped to Factory (Should include Emp 120)
    cycle_factory = PayCycle(
        company_id=company_id,
        name="Factory Cycle Test",
        period_anchor_day=1,
        department_id=dept_factory.id, # SCOPED
        active=True
    )
    db.session.add(cycle_factory)
    
    # Cycle B: Scoped to Admin (Should EXCLUDE Emp 120)
    dept_admin = Department.query.filter_by(name="Admin").first() or Department(name="Admin", company_id=company_id)
    db.session.add(dept_admin)
    db.session.flush()
    
    cycle_admin = PayCycle(
        company_id=company_id,
        name="Admin Cycle Test",
        period_anchor_day=1,
        department_id=dept_admin.id, # DIFFERENT SCOPE
        active=True
    )
    db.session.add(cycle_admin)
    db.session.commit()
    
    print(f"Created/Found Cycles: Factory={cycle_factory.id}, Admin={cycle_admin.id}")
    
    # 3. Process Factory Cycle (Expected: 1 Item)
    run_factory = create_pay_run(company_id, year, month, cycle_factory.id, "Test Factory Run", 1)
    res_factory = calculate_pay_run_items(run_factory.id, 1, force=True)
    print(f"Factory Run Result: {res_factory}")
    
    item_factory = PayRunItem.query.filter_by(pay_run_id=run_factory.id, employee_id=120).first()
    if item_factory:
        print("PASS: Employee 120 included in Factory Cycle")
    else:
        print("FAIL: Employee 120 MISSING from Factory Cycle")

    # 4. Process Admin Cycle (Expected: 0 Items for Emp 120)
    run_admin = create_pay_run(company_id, year, month, cycle_admin.id, "Test Admin Run", 1)
    res_admin = calculate_pay_run_items(run_admin.id, 1, force=True)
    print(f"Admin Run Result: {res_admin}")
    
    item_admin = PayRunItem.query.filter_by(pay_run_id=run_admin.id, employee_id=120).first()
    if not item_admin:
        print("PASS: Employee 120 CORRECTLY EXCLUDED from Admin Cycle")
    else:
        print("FAIL: Employee 120 WRONGLY INCLUDED in Admin Cycle")
        
    # Cleanup
    # db.session.delete(cycle_factory)
    # db.session.delete(cycle_admin)
    # db.session.commit()

if __name__ == "__main__":
    verify_cycle_scoping()
