import sys
import os
sys.path.append(os.getcwd())

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.models.security import user_permission_codes

app = create_app()

with app.app_context():
    email = "sujit@nexvitech.in"
    user = User.query.filter_by(email=email).first()
    if not user:
        print(f"User {email} not found")
        sys.exit(1)
        
    print(f"User: {user.full_name} ({user.email})")
    
    # Check Roles
    print("Roles:", [ur.role.code for ur in user.user_roles])
    
    # Check Effective Permissions
    perms = user_permission_codes(user.id)
    print("Effective Permissions:")
    for p in sorted(perms):
        print(f" - {p}")
        
    if "clients.read" in perms:
        print("\n✅ clients.read is PRESENT")
    else:
        print("\n❌ clients.read is MISSING")
