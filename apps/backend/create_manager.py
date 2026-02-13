import sys
import os

# Add the project directory to the python path
sys.path.append(os.getcwd())

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.models.security import Role, UserRole

app = create_app()

with app.app_context():
    email = "sujit@nexvitech.in"
    
    # Check if user exists
    user = User.query.filter_by(email=email).first()
    if not user:
        user = User(
            email=email,
            full_name="Sujit Manager",
            status="active"
        )
        user.set_password("4445")
        db.session.add(user)
        db.session.flush()
        print(f"Created user {email}")
    else:
        print(f"User {email} already exists")
    
    # Assign Manager Role
    manager_role = Role.query.filter_by(code="manager").first()
    if not manager_role:
        print("Error: 'manager' role not found in DB. Run seed_rbac.py first.")
        sys.exit(1)
        
    # Check if already has role
    has_role = UserRole.query.filter_by(user_id=user.id, role_id=manager_role.id).first()
    if not has_role:
        ur = UserRole(user_id=user.id, role_id=manager_role.id)
        db.session.add(ur)
        print(f"Assigned 'manager' role to {email}")
    else:
        print(f"User {email} already has 'manager' role")
        
    db.session.commit()
    print("Done.")
