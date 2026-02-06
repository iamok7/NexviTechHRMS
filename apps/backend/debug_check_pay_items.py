from hrms_api import create_app, db
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.models.master import Company

app = create_app()

def check_pay_items():
    with app.app_context():
        # Find latest run
        run = PayRun.query.order_by(PayRun.id.desc()).first()
        if not run:
            print("No PayRuns found.")
            return

        print(f"Latest PayRun: ID {run.id} | Status: {run.status} | Period: {run.year}-{run.month}")
        
        # Count Items
        items = PayRunItem.query.filter_by(pay_run_id=run.id).all()
        print(f"Total PayRunItems: {len(items)}")
        
        if items:
            print("Sample Item:")
            i = items[0]
            print(f" - Emp ID: {i.employee_id}")
            print(f" - Gross: {i.gross_pay}")
            print(f" - Net: {i.net_pay}")

if __name__ == "__main__":
    check_pay_items()
