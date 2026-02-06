import sys
import os
from datetime import date, datetime

# Add path to find hrms_api
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), 'hrms_api')))
# Also add current dir
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.user import User
from hrms_api.models.security import Role, Permission, RolePermission, UserRole
from flask_jwt_extended import create_access_token

app = create_app()

def run_test():
    with app.app_context():
        print("Setting up test data...")
        
        # Ensure admin user
        admin_user = User.query.filter_by(email="admin@demo.local").first()
        if not admin_user:
            print("Creating admin user...")
            admin_user = User(email="admin@demo.local", full_name="Admin", status="active")
            admin_user.set_password("4445")
            db.session.add(admin_user)
            db.session.commit()

        # Ensure permissions
        perms = ["hr.dashboard.view"]
        for p_code in perms:
            perm = Permission.query.filter_by(code=p_code).first()
            if not perm:
                perm = Permission(code=p_code, name=p_code)
                db.session.add(perm)
        db.session.commit()
            
        # Grant permission to admin
        admin_role = Role.query.filter_by(code="admin").first()
        for p_code in perms:
            perm = Permission.query.filter_by(code=p_code).first()
            if not RolePermission.query.filter_by(role_id=admin_role.id, permission_id=perm.id).first():
                db.session.add(RolePermission(role_id=admin_role.id, permission_id=perm.id))
        db.session.commit()
        
        # Ensure admin has role
        if not UserRole.query.filter_by(user_id=admin_user.id, role_id=admin_role.id).first():
            db.session.add(UserRole(user_id=admin_user.id, role_id=admin_role.id))
            db.session.commit()

        # Ensure employee user
        emp_user = User.query.filter_by(email="emp@swstk.in").first()
        if not emp_user:
             emp_user = User(email="emp@swstk.in", full_name="Demo Employee", status="active")
             emp_user.set_password("4445")
             db.session.add(emp_user)
             db.session.commit()
             
        # Link employee to user
        emp = Employee.query.filter_by(email="emp@swstk.in").first()
        if emp:
            emp.user_id = emp_user.id
            db.session.commit()
        else:
            print("Warning: Employee emp@swstk.in not found. Skipping ESS test.")

        # Generate Tokens
        admin_token = create_access_token(identity=str(admin_user.id))
        admin_headers = {"Authorization": f"Bearer {admin_token}"}
        
        emp_token = create_access_token(identity=str(emp_user.id))
        emp_headers = {"Authorization": f"Bearer {emp_token}"}
        
        client = app.test_client()
        
        # 1. Test ESS Dashboard
        if emp:
            print("\nTesting GET /api/v1/self/dashboard...")
            res = client.get("/api/v1/self/dashboard", headers=emp_headers)
            print(f"Status: {res.status_code}", flush=True)
            if res.status_code != 200:
                print(f"Error: {res.json}", flush=True)
            assert res.status_code == 200
            data = res.json["data"]
            print(f"Profile: {data['profile']['name']}")
            print(f"Today Status: {data['today_attendance']['status']}")
        
        # 2. Test HR Dashboard
        print("\nTesting GET /api/v1/hr/dashboard...")
        res = client.get(f"/api/v1/hr/dashboard?company_id=1", headers=admin_headers)
        print(f"Status: {res.status_code}", flush=True)
        if res.status_code != 200:
            print(f"Error: {res.json}", flush=True)
        assert res.status_code == 200
        data = res.json["data"]
        print(f"Headcount Total: {data['headcount']['total_employees']}")
        print(f"Today Present: {data['today_attendance']['summary']['present']}")
            
        print("\nVerification Passed!")

if __name__ == "__main__":
    run_test()
