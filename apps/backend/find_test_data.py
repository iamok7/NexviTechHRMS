
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.payroll.cycle import PayCycle
from hrms_api.models.payroll.pay_profile import EmployeePayProfile

def debug_data():
    app = create_app()
    with app.app_context():
        print("--- Debug Data Values ---")
        
        emp_count = Employee.query.count()
        print(f"Total Employees: {emp_count}")
        
        employees = Employee.query.limit(5).all()
        for e in employees:
            print(f"Emp: {e.id}, Status: {e.status}, Company: {e.company_id}")
            
        profiles = EmployeePayProfile.query.limit(5).all()
        print(f"Total Pay Profiles: {EmployeePayProfile.query.count()}")
        for p in profiles:
            print(f"Profile: {p.id}, Emp: {p.employee_id}, Effective: {p.effective_from} to {p.effective_to}")
            
        cycles = PayCycle.query.limit(5).all()
        print(f"Total Cycles: {PayCycle.query.count()}")
        for c in cycles:
            print(f"Cycle: {c.id}, Company: {c.company_id}, Active: {c.active}")

if __name__ == "__main__":
    debug_data()
