from hrms_api import create_app, db
from hrms_api.models.employee import Employee
from hrms_api.models.master import Company

app = create_app()

def check_doj():
    with app.app_context():
        company_name_part = "NexviTech"
        company = Company.query.filter(Company.name.ilike(f"%{company_name_part}%")).first()
        
        if not company:
            return

        print(f"Checking employees for {company.name}...")
        
        employees = Employee.query.filter_by(company_id=company.id).all()
        
        print(f"Total Employees: {len(employees)}")
        for emp in employees:
            print(f"ID: {emp.id} | Email: {emp.email} | DOJ: {emp.doj} | Status: {emp.status}")

if __name__ == "__main__":
    check_doj()
