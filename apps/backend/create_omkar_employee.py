
import sys
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.models.employee import Employee
from hrms_api.models.master import Company

app = create_app()

with app.app_context():
    print("--- Creating Employee Record for Omkar ---")
    
    email = "omkar@swstk.in"
    user = User.query.filter_by(email=email).first()
    
    if not user:
        print(f"User {email} not found!")
        sys.exit(1)
        
    print(f"Found User: {user.email} (ID: {user.id})")
    
    # Check if already linked
    existing_emp = Employee.query.filter_by(user_id=user.id).first()
    if existing_emp:
        print(f"User is already linked to Employee: {existing_emp.first_name} (ID: {existing_emp.id})")
        sys.exit(0)
        
    # Check if employee exists by email but not linked
    existing_emp_email = Employee.query.filter_by(email=email).first()
    if existing_emp_email:
        print(f"Employee with email {email} exists but not linked. Linking now...")
        existing_emp_email.user_id = user.id
        db.session.commit()
        print("Linked successfully.")
        sys.exit(0)
        
    # Create new employee
    company = Company.query.first()
    if not company:
        print("No company found! Cannot create employee.")
        sys.exit(1)
        
    print(f"Using Company: {company.name} (ID: {company.id})")
    
    new_emp = Employee(
        company_id=company.id,
        code="EMP-OMKAR",
        email=email,
        first_name="Omkar",
        last_name="User",
        user_id=user.id,
        designation_id=None, # or fetch if needed
        department_id=None 
    )
    
    db.session.add(new_emp)
    db.session.commit()
    
    print(f"Created Employee: {new_emp.first_name} {new_emp.last_name} (ID: {new_emp.id}, Code: {new_emp.code})")
