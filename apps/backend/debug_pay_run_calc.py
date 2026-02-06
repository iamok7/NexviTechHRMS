from hrms_api import create_app, db
from hrms_api.models.payroll.pay_run import PayRun
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.services.pay_run_service import calculate_pay_run_items
import json

app = create_app()

def debug_calc():
    with app.app_context():
        run_id = 5
        run = PayRun.query.get(run_id)
        if not run:
            print(f"PayRun {run_id} not found!")
            # Try to find recent run
            run = PayRun.query.order_by(PayRun.id.desc()).first()
            if run:
                print(f"Using latest PayRun ID: {run.id}")
                run_id = run.id
            else:
                return

        print(f"Debugging PayRun {run.id}: Company={run.company_id}, Period={run.year}-{run.month}")

        # Check Rollups
        rollups = AttendanceMonthlyRollup.query.filter_by(
            company_id=run.company_id,
            year=run.year,
            month=run.month,
            status='locked'
        ).all()
        print(f"Locked Rollups found in DB matching criteria: {len(rollups)}")

        # Run Calc
        try:
            print("Running calculation...")
            res = calculate_pay_run_items(run.id, 1, force=True)
            print("Result:", json.dumps(res, indent=2))
        except Exception as e:
            print(f"Error during calc: {e}")

if __name__ == "__main__":
    debug_calc()
