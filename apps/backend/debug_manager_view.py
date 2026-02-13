import sys
import os
sys.path.append(os.getcwd())

from hrms_api import create_app
from hrms_api.models.user import User
from hrms_api.models.employee import Employee
from hrms_api.models.security import Role, UserRole

app = create_app()

with app.app_context():
    email = "sujit@nexvitech.in"
    u = User.query.filter_by(email=email).first()
    if not u:
        print(f"User {email} NOT FOUND!")
        sys.exit(1)
        
    print(f"User: {u.email} (ID: {u.id})")
    print(f"Roles: {u.role_codes()}")
    
    # Check if 'manager' is in roles
    is_manager = 'manager' in u.role_codes()
    print(f"Is Manager? {is_manager}")
    
    # Check logic from attendance_supervisor.py
    if is_manager:
        emps = Employee.query.filter_by(status='active').all()
        print(f"Query found {len(emps)} active employees")
        for e in emps[:5]:
            print(f" - {e.first_name} {e.last_name} (ID: {e.id}, Comp: {e.company_id})")
    else:
        print("Logic would fall back to department check")
        
    # Check if there are ANY employees
    total_emps = Employee.query.count()
    print(f"Total Employees in DB: {total_emps}")
