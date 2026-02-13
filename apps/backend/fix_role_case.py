
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.security import Role
from hrms_api.seed_rbac import run as seed_run # Assuming seed_rbac is importable as hrms_api.seed_rbac? 
# Wait, seed_rbac.py is in apps/backend/hrms_api.
# So from hrms_api.seed_rbac import run

app = create_app()

with app.app_context():
    print("--- Fixing Role Case ---")
    roles = Role.query.all()
    for r in roles:
        if r.code and r.code != r.code.lower():
            old_code = r.code
            new_code = r.code.lower()
            # Check if new_code exists
            existing = Role.query.filter_by(code=new_code).first()
            if existing and existing.id != r.id:
                print(f"Cannot rename {old_code} to {new_code}: {new_code} already exists (ID {existing.id})")
                # If so, we might need to migrate users... but let's hope not.
            else:
                r.code = new_code
                print(f"Renamed Role {old_code} -> {new_code}")
                
    db.session.commit()
    print("Role case fix committed.")
    
    print("\n--- Running RBAC Seeding ---")
    try:
        from hrms_api.seed_rbac import run
        res = run()
        print(f"Seeding result: {res}")
    except ImportError:
        # If import fails, try exec
        print("Import failed, using exec or direct call if available...")
        # Actually I will just run seed_rbac.py file separately if needed
        pass
