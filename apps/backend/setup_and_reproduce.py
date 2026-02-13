
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.payroll.cycle import PayCycle
from hrms_api.models.payroll.pay_profile import EmployeePayProfile
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.services.pay_run_service import create_pay_run, calculate_pay_run_items
from datetime import date, datetime
import json

def setup_and_run():
    app = create_app()
    with app.app_context():
        print("--- Setup and Reproduce ---")
        
        # 1. Employee
        emp_id = 7 # Exist in previous output
        emp = Employee.query.get(emp_id)
        if not emp:
            print(f"Employee {emp_id} not found.")
            return
        print(f"Using Employee {emp_id} ({emp.first_name}) in Company {emp.company_id}")
        
        # 2. Pay Cycle
        cycle = PayCycle.query.filter_by(company_id=emp.company_id, active=True).first()
        if not cycle:
            print("No active cycle found.")
            return
        print(f"Using Cycle {cycle.id}")
        
        # 3. Pay Profile
        profile = EmployeePayProfile.query.filter_by(employee_id=emp_id).first()
        if not profile:
            print("Creating dummy pay profile...")
            profile = EmployeePayProfile(
                employee_id=emp_id,
                effective_from=date(2025, 1, 1),
                pay_type='monthly_fixed',
                monthly_gross=20000,
                pf_enabled=True,
                esi_enabled=True,
                pt_enabled=True,
                lwf_enabled=True,
                regime='new'
            )
            db.session.add(profile)
            db.session.commit()
            print("Profile created.")
        else:
            print(f"Using existing profile: Emp={profile.employee_id}, Gross: {profile.monthly_gross}")
            
        # 4. Rollup (Dec 2025)
        month = 12
        year = 2025
        rollup = AttendanceMonthlyRollup.query.filter_by(
            employee_id=emp_id, year=year, month=month
        ).first()
        
        if not rollup:
            print("Creating dummy rollup...")
            rollup = AttendanceMonthlyRollup(
                company_id=emp.company_id,
                employee_id=emp_id,
                year=year,
                month=month,
                paid_days=31,
                present_days=31,
                status='locked'
            )
            db.session.add(rollup)
            db.session.commit()
            print("Rollup created.")
        else:
            print(f"Using existing rollup: {rollup.id}")
            if rollup.status != 'locked':
                 rollup.status = 'locked'
                 db.session.commit()
        
        # 5. Pay Run
        run = PayRun.query.filter_by(
            company_id=emp.company_id, cycle_id=cycle.id, year=year, month=month
        ).first()
        
        if not run:
            print("Creating Pay Run...")
            # We need a user ID for 'created_by'. Assuming 1.
            run = create_pay_run(
                company_id=emp.company_id,
                year=year,
                month=month,
                pay_cycle_id=cycle.id,
                run_name="Test Run Dec 2025",
                current_user_id=1
            )
            print(f"Pay Run created: {run.id}")
        else:
            print(f"Using existing Pay Run: {run.id}")
            if run.status != 'draft':
                # Reset to draft to recalculate
                run.status = 'draft'
                db.session.commit()

        # 6. Calculate
        print("Calculating...")
        res = calculate_pay_run_items(run.id, current_user_id=1, force=True)
        print(f"Result: {res}")
        
        # 7. Check Item
        item = PayRunItem.query.filter_by(pay_run_id=run.id, employee_id=emp_id).first()
        if item:
            print("\n--- Calculated Components ---")
            comps = item.components_json
            if isinstance(comps, str):
                comps = json.loads(comps)
            for c in comps:
                print(f"{c['code']}: {c['amount']} (Rate: {c.get('rate')})")
        else:
            print("No PayRunItem found for employee.")

if __name__ == "__main__":
    setup_and_run()
