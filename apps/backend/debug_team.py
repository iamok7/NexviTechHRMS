from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.user import User
from hrms_api.wsgi import app

with app.app_context():
    email = "shiva@swstk.in"
    u = User.query.filter(User.email.ilike(email)).first()
    if not u:
        print(f"User {email} not found")
    else:
        me = Employee.query.filter_by(user_id=u.id).first()
        if not me:
            print(f"Employee record for {email} not found")
        else:
            print(f"Supervisor: {me.first_name} {me.last_name}")
            print(f" - Company ID: {me.company_id}")
            print(f" - Client ID: {me.client_id}")
            print(f" - Dept ID: {me.department_id}")
            
            # Simulate the query
            q = Employee.query.filter(Employee.id != me.id)
            if me.company_id:
                q = q.filter(Employee.company_id == me.company_id)
            if me.client_id:
                q = q.filter(Employee.client_id == me.client_id)
            if me.department_id:
                q = q.filter(Employee.department_id == me.department_id)
            
            team = q.all()
            print(f"\nFound {len(team)} team members matching criteria:")
            for t in team:
                print(f" - {t.first_name} {t.last_name} (Comp:{t.company_id}, Cli:{t.client_id}, Dept:{t.department_id})")
