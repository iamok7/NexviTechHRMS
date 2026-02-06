from hrms_api.extensions import db
from hrms_api.models.security import Role, Permission, RolePermission

def run():
    print("Granting permissions to Supervisor...")
    supervisor = Role.query.filter_by(code="supervisor").first()
    if not supervisor:
        print("Role 'supervisor' not found!")
        return

    perms_to_add = [
        "master.departments.read",
        "master.designations.read",
        # Add onboarding perms just in case I enforce them later
        # "onboarding.request.create", 
        # "onboarding.request.read_own"
    ]

    for perm_code in perms_to_add:
        perm = Permission.query.filter_by(code=perm_code).first()
        if not perm:
            print(f"Permission '{perm_code}' not found. Creating it...")
            perm = Permission(code=perm_code, name=perm_code)  # No description field
            db.session.add(perm)
            db.session.commit()
        
        # Check link
        link = RolePermission.query.filter_by(role_id=supervisor.id, permission_id=perm.id).first()
        if not link:
            print(f"Linking '{perm_code}' to 'supervisor'")
            db.session.add(RolePermission(role_id=supervisor.id, permission_id=perm.id))
        else:
            print(f"'{perm_code}' already linked")

    db.session.commit()
    print("Done.")

if __name__ == "__main__":
    # If run directly, you need app context
    from hrms_api import create_app
    app = create_app()
    with app.app_context():
        run()
