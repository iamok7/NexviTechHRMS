import sys
import os

sys.path.append(os.getcwd())

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.security import Role, Permission, RolePermission

app = create_app()

with app.app_context():
    # 1. Get Manager Role
    manager_role = Role.query.filter_by(code="manager").first()
    if not manager_role:
        print("Error: 'manager' role not found.")
        sys.exit(1)

    # 2. Define Permissions to Add
    perms_to_add = [
        "clients.read",
        "master.companies.read",
        "master.departments.read",
        # Add others if needed for analytics
    ]

    print(f"Checking permissions for role: {manager_role.code}")

    for perm_code in perms_to_add:
        # Check if permission exists in DB
        perm = Permission.query.filter_by(code=perm_code).first()
        if not perm:
            # Create permission if it doesn't exist (safety fallback)
            perm = Permission(code=perm_code, name=f"Auto-generated {perm_code}")
            db.session.add(perm)
            db.session.flush()
            print(f"Created permission: {perm_code}")

        # Check if role has permission
        rp = RolePermission.query.filter_by(role_id=manager_role.id, permission_id=perm.id).first()
        if not rp:
            rp = RolePermission(role_id=manager_role.id, permission_id=perm.id)
            db.session.add(rp)
            print(f"Granted {perm_code} to Manager")
        else:
            print(f"Manager already has {perm_code}")

    db.session.commit()
    print("Permissions updated successfully.")
