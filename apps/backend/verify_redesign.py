from hrms_api.wsgi import app
from hrms_api.models.attendance_punch import AttendancePunch
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.employee import Employee
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.models.payroll.cycle import PayCycle
from hrms_api.services.attendance_monthly_rollup_service import generate_monthly_rollups
from hrms_api.services.pay_run_service import create_pay_run, calculate_pay_run_items
from hrms_api.extensions import db
from datetime import datetime, date

def verify_pipeline():
    ctx = app.app_context()
    ctx.push()
    
    print("--- Verifying Unified Payroll Pipeline ---")
    
    # 1. Setup Data
    emp_id = 120
    year = 2026
    month = 1
    company_id = 2
    
    # 1. Clean Runs & Items FIRST (FK Dependency)
    cycle = PayCycle.query.filter_by(department_id=2).first()
    if cycle:
        runs = PayRun.query.filter_by(company_id=company_id, cycle_id=cycle.id, year=year, month=month).all()
        for r in runs:
             PayRunItem.query.filter_by(pay_run_id=r.id).delete()
             db.session.delete(r)
    
    # 2. Clean Rollup & Punches
    AttendanceMonthlyRollup.query.filter_by(employee_id=emp_id, month=month).delete()
    AttendancePunch.query.filter_by(employee_id=emp_id, method='excel').delete()
    
    db.session.commit()
    
    # 2. Insert Mock Excel Punch...
    # "Excel says: Present, 2 hours OT, Rate 200/hr"
    d = date(2026, 1, 1) # Jan 1st 2026
    meta = {
        "status": "P",
        "ot_hours": 2.0,
        "total_hours": 11.0,
        "rate": 200.0, # Explicit Rate
        "source": "techpro_excel"
    }
    
    p_in = AttendancePunch(
        company_id=company_id, employee_id=emp_id, 
        ts=datetime(2026, 1, 1, 9, 0), direction='in', 
        method='excel', source_meta=meta
    )
    db.session.add(p_in)
    db.session.commit()
    print("Created Mock Excel Punch with Rate=200, OT=2hrs")
    
    # 3. Generate Rollup (Phase 1 Test)
    print("Generating Rollup...")
    res = generate_monthly_rollups(company_id, year, month, [emp_id], force=True)
    
    rollup = AttendanceMonthlyRollup.query.filter_by(employee_id=emp_id, month=month).first()
    if not rollup:
        print("FAIL: Rollup not created")
        return
        
    print(f"Rollup Status: {rollup.status}")
    print(f"Notes: {rollup.notes}")
    import json
    print(f"RAW STATS: {json.dumps(rollup.raw_stats, default=str)}")
    overrides = (rollup.raw_stats or {}).get('financial_overrides', {})
    print(f"Financial Overrides: {overrides}")
    
    # Enable Logging for PayRun
    import sys
    import logging
    logger = logging.getLogger('hrms_api.services.pay_run_service')
    logger.setLevel(logging.DEBUG)
    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(logging.DEBUG)
    logger.addHandler(handler)
    
    if rollup.status != 'locked':
        print("FAIL: Rollup NOT Auto-Locked")
    else:
        print("PASS: Rollup Auto-Locked")
        
    expected_ot_amt = 2.0 * 200.0 # 400
    calc_ot_amt = overrides.get('total_ot_amount', 0)
    if calc_ot_amt == expected_ot_amt:
        print(f"PASS: Calc OT Amount Matches ({calc_ot_amt})")
    else:
        print(f"FAIL: Calc OT Amount Mismatch. Got {calc_ot_amt}, Expected {expected_ot_amt}")
        
    # 4. Run Payroll (Phase 2 Test)
    # Ensure Cycle exists
    cycle = PayCycle.query.filter_by(department_id=2).first() 
    if not cycle:
        print("No Factory Cycle found, skipping Phase 2")
        return
        
    print(f"Running Payroll with Cycle {cycle.id}...")
    run = create_pay_run(company_id, year, month, cycle.id, "Pipeline Verify", 1)
    
    # Calculate
    calc_res = calculate_pay_run_items(run.id, 1, force=True)
    print(f"Payroll Result: {calc_res}")
    
    item = PayRunItem.query.filter_by(pay_run_id=run.id, employee_id=emp_id).first()
    if not item:
        print("FAIL: Item not created")
        return
        
    # Check OT Component
    components = item.components_json or []
    ot_comp = next((c for c in components if c['code'] == 'OT'), None)
    
    if ot_comp:
        print(f"OT Component: {ot_comp}")
        if float(ot_comp['amount']) == 400.0:
            print("PASS: Payroll used Override Amount (400.0)")
        else:
            print(f"FAIL: Payroll used Standard Amount ({ot_comp['amount']})")
    else:
        print("FAIL: No OT Component Found")
        
    print("\n=== VERIFICATION COMPLETE ===")

if __name__ == "__main__":
    verify_pipeline()
