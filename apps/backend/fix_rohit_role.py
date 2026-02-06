from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.models.security import Role, UserRole
from hrms_api.wsgi import app

with app.app_context():
    email = "rohit@demo.local"
    u = User.query.filter_by(email=email).first()
    r_sup = Role.query.filter_by(code="supervisor").first()
    
    if u and r_sup:
        print(f"Fixing role for {u.full_name}...")
        # Wipes all roles
        UserRole.query.filter_by(user_id=u.id).delete()
        # Add supervisor
        db.session.add(UserRole(user_id=u.id, role_id=r_sup.id))
        db.session.commit()
        print("Role updated to 'supervisor'.")
    else:
        print("User or Role not found.")
