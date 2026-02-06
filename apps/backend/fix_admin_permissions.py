from hrms_api import create_app, db
from hrms_api.models.security import Role, Permission, RolePermission, UserRole
from hrms_api.models.user import User

app = create_app()

def grant_all_perms():
    with app.app_context():
        # 1. Get Admin Role
        admin_role = Role.query.filter_by(code='admin').first()
        if not admin_role:
            print("Admin role not found! Creating...")
            # Role only has code
            admin_role = Role(code='admin')
            db.session.add(admin_role)
            db.session.commit()
            
        print(f"Target Role: {admin_role.code} (ID: {admin_role.id})")

        # 2. Get All Permissions
        all_perms = Permission.query.all()
        print(f"Found {len(all_perms)} total permissions defined in DB.")
        
        # 3. Assign All Perms to Admin
        count = 0
        current_perm_ids = {rp.permission_id for rp in admin_role.permissions}
        
        for p in all_perms:
            if p.id not in current_perm_ids:
                rp = RolePermission(role_id=admin_role.id, permission_id=p.id)
                db.session.add(rp)
                count += 1
                
        db.session.commit()
        print(f"Added {count} new permissions to Admin role.")
        
        # 4. Ensure User 1 is Admin
        user = User.query.get(1)
        if user:
            print(f"Checking User 1 ({user.email})...")
            has_role = any(ur.role_id == admin_role.id for ur in user.user_roles)
            if not has_role:
                print("Assigning Admin role to User 1...")
                ur = UserRole(user_id=user.id, role_id=admin_role.id)
                db.session.add(ur)
                db.session.commit()
            else:
                print("User 1 already has Admin role.")
        else:
            print("User 1 not found.")

        # 5. List specific relevant perms just to be sure
        payslip_perm = Permission.query.filter_by(code='payroll.payslip.view_all').first()
        if payslip_perm:
            print(f"Verified 'payroll.payslip.view_all' is present. ID: {payslip_perm.id}")
        else:
            print("WARNING: 'payroll.payslip.view_all' permission DOES NOT EXIST in DB. It might need seeding.")
            # Auto-seed if missing since we just added the code that requires it
            p = Permission(code='payroll.payslip.view_all', name='View All Payslips', group='payroll')
            db.session.add(p)
            db.session.commit()
            # Add to admin
            db.session.add(RolePermission(role_id=admin_role.id, permission_id=p.id))
            db.session.commit()
            print("Created and assigned 'payroll.payslip.view_all'.")

if __name__ == "__main__":
    grant_all_perms()
