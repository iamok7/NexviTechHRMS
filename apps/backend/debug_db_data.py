from hrms_api.extensions import db
from hrms_api.models.master import Company
from hrms_api.models.employee import Employee
from hrms_api.models.task import Task
from hrms_api.wsgi import app

def check_data():
    with app.app_context():
        companies = Company.query.all()
        print(f"Companies: {len(companies)}")
        for c in companies:
            emp_count = Employee.query.filter_by(company_id=c.id).count()
            task_count = Task.query.filter_by(company_id=c.id).count()
            print(f"ID: {c.id}, Name: {c.name}, Employees: {emp_count}, Tasks: {task_count}")

if __name__ == "__main__":
    check_data()
