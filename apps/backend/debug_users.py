from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.models.employee import Employee
from hrms_api.models.master import Company, Designation
from hrms_api.wsgi import app

with app.app_context():
    companies = Company.query.all()
    print(f"Companies: {[(c.id, c.name) for c in companies]}")
    
    users = User.query.all()
    print(f"\nTotal Users: {len(users)}")
    
    missing_emp = []
    for u in users:
        emp = Employee.query.filter_by(user_id=u.id).first()
        if not emp:
            # Fallback check by email
            if u.email:
                emp = Employee.query.filter_by(email=u.email).first()
        
        if not emp:
            missing_emp.append(u)
            print(f"User missing Employee record: ID={u.id}, Email={u.email}, Name={u.full_name}")
            
    print(f"\nTotal Users missing Employee record: {len(missing_emp)}")
