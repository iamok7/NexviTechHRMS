import sys
import os
from datetime import date, timedelta

# Add path to find hrms_api
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), 'hrms_api')))
# Also add current dir
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.leave import LeaveType, EmployeeLeaveBalance, LeaveRequest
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

        # Ensure employee
        emp = Employee.query.first()
        if not emp:
            print("Creating demo employee...")
            # Need company first
            from hrms_api.models.master import Company
            c = Company.query.filter_by(code="DEMO").first()
            if not c:
                c = Company(code="DEMO", name="Demo Co")
                db.session.add(c)
                db.session.commit()
            
            emp = Employee(
                company_id=c.id,
                code="E-TEST",
                email="test@demo.local",
                first_name="Test",
                status="active"
            )
            db.session.add(emp)
            db.session.commit()
        
        emp_user = User.query.filter_by(email=emp.email).first()
        if not emp_user:
            emp_user = User(email=emp.email, full_name=emp.first_name, status="active")
            emp_user.set_password("4445")
            db.session.add(emp_user)
            db.session.commit()

        # Ensure permissions
        perm_code = "leave.request.approve"
        perm = Permission.query.filter_by(code=perm_code).first()
        if not perm:
            perm = Permission(code=perm_code, name="Approve Leave")
            db.session.add(perm)
            db.session.commit()
            
        # Grant permission to admin
        admin_role = Role.query.filter_by(code="admin").first()
        if not admin_role:
            admin_role = Role(code="admin", name="Admin")
            db.session.add(admin_role)
            db.session.commit()
            
        if not RolePermission.query.filter_by(role_id=admin_role.id, permission_id=perm.id).first():
            db.session.add(RolePermission(role_id=admin_role.id, permission_id=perm.id))
            db.session.commit()
            
        if not UserRole.query.filter_by(user_id=admin_user.id, role_id=admin_role.id).first():
            db.session.add(UserRole(user_id=admin_user.id, role_id=admin_role.id))
            db.session.commit()

        # Create Leave Type
        lt = LeaveType.query.filter_by(code="TEST_PL").first()
        if not lt:
            lt = LeaveType(
                company_id=emp.company_id,
                code="TEST_PL",
                name="Test Privilege Leave",
                is_paid=True,
                is_comp_off=False,
                allow_half_day=True,
                requires_document=False,
                is_active=True
            )
            db.session.add(lt)
            db.session.commit()
        
        # Grant Balance
        year = date.today().year
        bal = EmployeeLeaveBalance.query.filter_by(employee_id=emp.id, leave_type_id=lt.id, year=year).first()
        if not bal:
            bal = EmployeeLeaveBalance(
                employee_id=emp.id,
                leave_type_id=lt.id,
                year=year,
                opening_balance=10,
                accrued=0,
                used=0,
                adjusted=0
            )
            db.session.add(bal)
            db.session.commit()
        else:
            # Reset used
            bal.used = 0
            bal.opening_balance = 10
            db.session.commit()

        # Generate Token for Employee
        emp_token = create_access_token(identity=str(emp_user.id))
        emp_headers = {"Authorization": f"Bearer {emp_token}"}
        
        # Generate Token for Admin
        admin_token = create_access_token(identity=str(admin_user.id))
        admin_headers = {"Authorization": f"Bearer {admin_token}"}
        
        client = app.test_client()
        
        # 1. Get Types
        print("\nTesting GET /types...")
        res = client.get("/api/v1/leave/types", headers=emp_headers)
        print(f"Status: {res.status_code}")
        if res.status_code != 200: print(res.json)
        assert res.status_code == 200
        assert any(t["code"] == "TEST_PL" for t in res.json["data"])
        
        # 2. Get Balances
        print("\nTesting GET /balances...")
        res = client.get(f"/api/v1/leave/balances?employee_id={emp.id}", headers=emp_headers)
        print(f"Status: {res.status_code}")
        if res.status_code != 200: print(res.json)
        assert res.status_code == 200
        bal_data = next(b for b in res.json["data"] if b["leave_type"]["code"] == "TEST_PL")
        print(f"Balance: {bal_data['available']}")
        assert bal_data["available"] == 10.0
        
        # 3. Apply Leave
        print("\nTesting POST /requests...")
        start = date.today() + timedelta(days=1)
        end = start + timedelta(days=1) # 2 days
        payload = {
            "employee_id": emp.id,
            "leave_type_id": lt.id,
            "start_date": start.isoformat(),
            "end_date": end.isoformat(),
            "reason": "Vacation"
        }
        res = client.post("/api/v1/leave/requests", json=payload, headers=emp_headers)
        print(f"Status: {res.status_code}")
        if res.status_code != 200: print(res.json)
        assert res.status_code == 200
        req_id = res.json["data"]["id"]
        print(f"Request ID: {req_id}")
        
        # 4. List Requests
        print("\nTesting GET /requests...")
        res = client.get(f"/api/v1/leave/requests?employee_id={emp.id}", headers=emp_headers)
        print(f"Status: {res.status_code}")
        assert res.status_code == 200
        assert any(r["id"] == req_id for r in res.json["data"])
        
        # 5. Approve Request (Admin)
        print("\nTesting Approve (Admin)...")
        res = client.post(f"/api/v1/leave/requests/{req_id}/approve", headers=admin_headers)
        print(f"Status: {res.status_code}")
        if res.status_code != 200: print(res.json)
        assert res.status_code == 200
        assert res.json["data"]["status"] == "approved"
        
        # 6. Check Balance Deducted
        print("\nChecking Balance Deducted...")
        res = client.get(f"/api/v1/leave/balances?employee_id={emp.id}", headers=emp_headers)
        bal_data = next(b for b in res.json["data"] if b["leave_type"]["code"] == "TEST_PL")
        print(f"New Balance: {bal_data['available']}")
        assert bal_data["available"] == 8.0 # 10 - 2
        
        print("\nVerification Passed!")

if __name__ == "__main__":
    run_test()
