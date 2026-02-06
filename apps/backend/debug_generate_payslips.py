from hrms_api import create_app, db
from hrms_api.services.payslip_service import PayslipService
from hrms_api.models.payroll.pay_run import PayRun

app = create_app()

def generate_slips():
    with app.app_context():
        run_id = 5
        run = PayRun.query.get(run_id)
        if not run:
            print("PayRun 5 not found!")
            return

        print(f"Generating Payslips for PayRun {run.id} ({run.year}-{run.month})...")
        
        try:
            svc = PayslipService()
            # 1. Lock Query
            if run.status != 'locked':
                print(f"Locking PayRun {run.id}...")
                run.status = 'locked'
                db.session.commit()
            
            # force=True to regenerate if any exist (though count is 0)
            res = svc.generate_payslips_for_pay_run(run.id, current_user_id=1, force=True)
            print("Success!")
            print(f"Generated: {res.get('generated_count')} payslips.")
        except Exception as e:
            print(f"Error: {e}")

if __name__ == "__main__":
    generate_slips()
