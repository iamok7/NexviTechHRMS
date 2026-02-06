from hrms_api import create_app, db
from hrms_api.models.payroll.payslip import Payslip
from hrms_api.models.payroll.pay_run import PayRun

app = create_app()

def check_payslips():
    with app.app_context():
        # Check total payslips
        count = Payslip.query.count()
        print(f"Total Payslip Records in DB: {count}")
        
        if count > 0:
            latest = Payslip.query.order_by(Payslip.id.desc()).first()
            print(f"Latest Payslip ID: {latest.id} for Employee {latest.employee_id}")
            
        # Check if we have PayRun 5
        run = PayRun.query.get(5)
        if run:
            count_run = Payslip.query.filter_by(pay_run_id=5).count()
            print(f"Payslips for PayRun 5: {count_run}")

if __name__ == "__main__":
    check_payslips()
