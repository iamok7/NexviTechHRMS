from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.models.employee import Employee
from hrms_api.models.master import Company
from hrms_api.wsgi import app
import time

TARGET_COMPANY_ID = 2  # Tech Pro Enterprises as default

with app.app_context():
    users = User.query.all()
    company = Company.query.get(TARGET_COMPANY_ID)
    if not company:
        company = Company.query.first()
        if not company:
            print("No companies found! Cannot create employees.")
            exit(1)
            
    print(f"Using Default Company: {company.name} (ID: {company.id})")
    
    count = 0
    for u in users:
        # Check linkage by ID or Email
        emp = Employee.query.filter_by(user_id=u.id).first()
        if not emp and u.email:
            emp = Employee.query.filter_by(email=u.email).first()
            if emp and not emp.user_id:
                print(f"Linking existing employee {emp.first_name} to user {u.email}")
                emp.user_id = u.id
                db.session.add(emp)
                count += 1
                continue
                
        if not emp:
            print(f"Creating Employee for User: {u.full_name} ({u.email})")
            
            # Split name
            parts = (u.full_name or "User").split()
            fname = parts[0]
            lname = " ".join(parts[1:]) if len(parts) > 1 else ""
            
            new_emp = Employee(
                company_id=company.id,
                user_id=u.id,
                code=f"SYS-{u.id}-{int(time.time())}"[:30],
                first_name=fname,
                last_name=lname,
                email=u.email,
                status="active",
                employment_type="fulltime",
                designation_id=None,
                department_id=None,
                doj=None
            )
            db.session.add(new_emp)
            count += 1

    if count > 0:
        db.session.commit()
        print(f"\nSuccessfully synced {count} users to employees! 🚀")
    else:
        print("\nAll users already have employee records.")
