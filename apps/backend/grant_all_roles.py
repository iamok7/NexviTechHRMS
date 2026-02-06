from hrms_api import create_app, db
from hrms_api.models.user import User
from hrms_api.models.security import Role, Permission, RolePermission, UserRole

app = create_app()

def grant_roles():
    with app.app_context():
        # 1. Ensure Roles Exist
        roles_to_check = ['admin', 'hr', 'manager']
        role_objs = {}
        
        for code in roles_to_check:
            r = Role.query.filter_by(code=code).first()
            if not r:
                print(f"Creating role: {code}")
                r = Role(code=code)
                db.session.add(r)
                db.session.commit()
            role_objs[code] = r
            
        # 2. Assign All Permissions to Admin (Superuser)
        # We did this before, but let's ensure it covers everything.
        all_perms = Permission.query.all()
        admin_role = role_objs['admin']
        existing_perm_ids = {rp.permission_id for rp in admin_role.permissions}
        
        for p in all_perms:
            if p.id not in existing_perm_ids:
                db.session.add(RolePermission(role_id=admin_role.id, permission_id=p.id))
        db.session.commit()
        print("Ensured Admin has ALL permissions.")

        # 3. Grant Roles to Target Users
        target_emails = ["admin@demo.local", "omkar@swstk.in"]
        
        for email in target_emails:
            user = User.query.filter_by(email=email).first()
            if not user:
                print(f"Skipping {email} (Not found)")
                continue

            print(f"Processing User: {user.email} (ID: {user.id})")
            
            # Assign all 3 roles
            current_role_ids = {ur.role_id for ur in user.user_roles}
            
            for code, role in role_objs.items():
                if role.id not in current_role_ids:
                    print(f"  -> Assigning role: {code}")
                    ur = UserRole(user_id=user.id, role_id=role.id)
                    db.session.add(ur)
                else:
                    print(f"  -> Already has role: {code}")
            
            db.session.commit()

if __name__ == "__main__":
    grant_roles()
