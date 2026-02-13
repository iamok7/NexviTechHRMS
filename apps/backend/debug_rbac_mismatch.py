
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.security import Role, RolePermission, UserRole
from hrms_api.models.user import User

app = create_app()

with app.app_context():
    print("--- RBAC Debug ---")
    roles = Role.query.all()
    for r in roles:
        perm_count = RolePermission.query.filter_by(role_id=r.id).count()
        print(f"Role: '{r.code}' (ID: {r.id}) - Permissions: {perm_count}")
        
    email = "omkar@swstk.in"
    u = User.query.filter_by(email=email).first()
    if u:
        print(f"\nUser: {u.email} (ID: {u.id})")
        for ur in u.user_roles:
            print(f" - Linked to Role: '{ur.role.code}' (ID: {ur.role.id})")
