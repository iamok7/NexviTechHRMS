
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.security import Role, Permission, RolePermission

app = create_app()
with app.app_context():
    print("Permissions for each role:")
    for role in Role.query.all():
        perms = [p.permission.code for p in role.permissions]
        print(f"Role: {role.code}")
        print(f"  Perms: {perms}")
        print("-" * 20)
