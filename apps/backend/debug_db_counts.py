from hrms_api import create_app
from hrms_api.models.employee import Employee
from hrms_api.models.master import Company
from hrms_api.models.client import Client

app = create_app()
with app.app_context():
    emp_count = Employee.query.count()
    comp_count = Company.query.count()
    client_count = Client.query.count()
    
    print(f"Total Companies: {comp_count}")
    print(f"Total Clients: {client_count}")
    print(f"Total Employees: {emp_count}")
    
    if emp_count > 0:
        print("Last 5 Employees:")
        for emp in Employee.query.order_by(Employee.id.desc()).limit(5).all():
            print(f" - {emp.first_name} {emp.last_name} ({emp.email}) | Code: {emp.code} | Company: {emp.company.name if emp.company else 'None'}")
