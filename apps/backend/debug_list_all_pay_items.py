from hrms_api import create_app, db
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem

app = create_app()

def list_runs():
    with app.app_context():
        runs = PayRun.query.order_by(PayRun.id.desc()).all()
        print(f"Found {len(runs)} PayRuns.")
        
        for r in runs:
            count = PayRunItem.query.filter_by(pay_run_id=r.id).count()
            print(f"ID: {r.id} | Period: {r.year}-{r.month} | Status: {r.status} | Item Count: {count}")
            
            if count > 2:
                # Show sample
                item = PayRunItem.query.filter_by(pay_run_id=r.id).first()
                print(f"   -> Sample: Emp {item.employee_id}, Gross: {item.gross}, Net: {item.net}")

if __name__ == "__main__":
    list_runs()
