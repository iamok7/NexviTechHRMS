
import sys
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.rbac import _perm_set_for

app = create_app()
with app.app_context():
    email = sys.argv[1] if len(sys.argv) > 1 else "hr@swstk.in"
    u = User.query.filter_by(email=email).first()
    if not u:
        print(f"User {email} not found")
        sys.exit(1)
    
    roles = [r.code for r in u.roles]
    perms = _perm_set_for(u.id)
    print(f"User: {u.email} (ID: {u.id})")
    print(f"Roles: {roles}")
    print(f"Perms Count: {len(perms)}")
    print("Permissions:")
    for p in sorted(list(perms)):
        print(f" - {p}")
