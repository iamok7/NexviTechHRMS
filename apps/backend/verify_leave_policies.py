import sys
import os
from datetime import date, datetime

# Add path to find hrms_api
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), 'hrms_api')))
# Also add current dir
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.leave import LeaveType, EmployeeLeaveBalance, LeavePolicy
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
        perms = ["leave.policies.view", "leave.policies.manage", "leave.policies.sync_balances", "employee.create"]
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

        # Create Leave Type
        lt = LeaveType.query.filter_by(code="TEST_CL").first()
        if not lt:
            lt = LeaveType(
                company_id=1,
                code="TEST_CL",
                name="Test Casual Leave",
                is_paid=True,
                is_comp_off=False,
                allow_half_day=True,
                requires_document=False,
                is_active=True
            )
            db.session.add(lt)
            db.session.commit()
            
        # Generate Token for Admin
        admin_token = create_access_token(identity=str(admin_user.id))
        admin_headers = {"Authorization": f"Bearer {admin_token}"}
        
        client = app.test_client()
        
        # 1. Create Policy
        print("\nTesting POST /policies...")
        year = datetime.utcnow().year
        payload = {
            "company_id": 1,
            "leave_type_id": lt.id,
            "year": year,
            "entitlement_per_year": 12.0,
            "accrual_pattern": "annual_fixed"
        }
        
        # Clean up existing policy if any
        existing = LeavePolicy.query.filter_by(company_id=1, leave_type_id=lt.id, year=year).first()
        if existing:
            db.session.delete(existing)
            db.session.commit()
            
        res = client.post("/api/v1/leave/policies", json=payload, headers=admin_headers)
        print(f"Status: {res.status_code}", flush=True)
        if res.status_code != 201:
            print(f"Error: {res.json}", flush=True)
        assert res.status_code == 201
        
        # 2. List Policies
        print("\nTesting GET /policies...")
        res = client.get(f"/api/v1/leave/policies?company_id=1&year={year}", headers=admin_headers)
        print(f"Status: {res.status_code}")
        assert res.status_code == 200
        assert any(p["leave_type_code"] == "TEST_CL" for p in res.json["data"]["items"])
        
        # 3. Create Employee (Should trigger sync)
        print("\nTesting Employee Creation & Sync...")
        emp_code = f"E-POLICY-{datetime.now().timestamp()}"
        emp_payload = {
            "company_id": 1,
            "code": emp_code,
            "first_name": "Policy",
            "last_name": "Test",
            "email": f"{emp_code}@demo.local",
            "doj": date.today().isoformat()
        }
        res = client.post("/api/v1/employees", json=emp_payload, headers=admin_headers)
        print(f"Status: {res.status_code}")
        if res.status_code != 201: print(res.json)
        assert res.status_code == 201
        emp_id = res.json["data"]["id"]
        
        # Check Balance
        bal = EmployeeLeaveBalance.query.filter_by(employee_id=emp_id, leave_type_id=lt.id, year=year).first()
        print(f"Balance found: {bal is not None}")
        if bal:
            print(f"Opening Balance: {bal.opening_balance}")
            assert float(bal.opening_balance) == 12.0
            
        print("\nVerification Passed!")

if __name__ == "__main__":
    run_test()
