
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.models.security import Role, Permission, RolePermission, UserRole
from hrms_api.rbac import _perm_set_for

app = create_app()
with app.app_context():
    users = User.query.all()
    print(f"Total Users: {len(users)}")
    for u in users:
        roles = [r.code for r in u.roles]
        perms = _perm_set_for(u.id)
        print(f"User: {u.email} (ID: {u.id})")
        print(f"  Roles: {roles}")
        print(f"  Perms Count: {len(perms)}")
        if "leave.types.read" in perms:
            print("  [OK] Has leave.types.read")
        else:
            print("  [MISSING] No leave.types.read")
        print("-" * 20)
