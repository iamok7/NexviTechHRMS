from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.models.security import Role, UserRole
from hrms_api.wsgi import app

with app.app_context():
    email = "admin@demo.local"
    u = User.query.filter_by(email=email).first()
    r_admin = Role.query.filter_by(code="admin").first()
    
    if u and r_admin:
        print(f"Restoring ADMIN role for {u.full_name}...")
        # Wipe all roles
        UserRole.query.filter_by(user_id=u.id).delete()
        # Add admin
        db.session.add(UserRole(user_id=u.id, role_id=r_admin.id))
        db.session.commit()
        print("Role restored to 'admin'.")
    else:
        print("User or Role not found.")
