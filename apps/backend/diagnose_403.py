
import sys
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.models.employee import Employee
from hrms_api.rbac import _perm_set_for

app = create_app()

with app.app_context():
    print("--- Diagnosing 403 Forbidden on /api/v1/self/dashboard ---")
    users = User.query.all()
    print(f"Total Users: {len(users)}")
    
    issues_found = 0
    
    for u in users:
        # Check Employee Linkage
        emp = Employee.query.filter_by(user_id=u.id).first()
        is_linked = emp is not None
        
        # Check Permissions
        perms = _perm_set_for(u.id)
        has_perm = "ess.dashboard.view" in perms
        
        roles = [r.code for r in u.roles]
        
        status = "OK"
        if not is_linked:
            status = "MISSING_EMPLOYEE"
            issues_found += 1
        elif not has_perm:
            status = "MISSING_PERMISSION"
            issues_found += 1
            
        print(f"User: {u.email:<30} | ID: {u.id:<3} | Roles: {str(roles):<20} | Linked: {str(is_linked):<5} | Has Perm: {str(has_perm):<5} | Status: {status}")
        
    print(f"\nTotal Issues Found: {issues_found}")
    if issues_found > 0:
        print("Suggestion: Run grant_all_roles.py or verify_employee_creation.py to fix linkage/permissions.")
