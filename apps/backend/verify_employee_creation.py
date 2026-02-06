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
from flask_jwt_extended import create_access_token

app = create_app()

def run_test():
    with app.app_context():
        print("Setting up test data...")
        
        # Ensure admin user for token
        admin_user = User.query.filter_by(email="admin@demo.local").first()
        if not admin_user:
            print("Creating admin user...")
            admin_user = User(email="admin@demo.local", full_name="Admin", status="active")
            admin_user.set_password("4445")
            db.session.add(admin_user)
            db.session.commit()

        token = create_access_token(identity=str(admin_user.id))
        headers = {"Authorization": f"Bearer {token}"}
        
        client = app.test_client()
        
        # 1. Test Auto-Code Generation
        print("\nTesting Auto-Code Generation...")
        payload = {
            "company_id": 1,
            "first_name": "AutoCode",
            "last_name": "Test",
            "email": "autocode@test.local",
            "employment_type": "fulltime",
            "status": "active",
            "doj": "2025-01-01"
            # No code provided
        }
        
        # Cleanup previous run
        old_emp = Employee.query.filter_by(email="autocode@test.local").first()
        if old_emp:
            db.session.delete(old_emp)
            db.session.commit()
            
        res = client.post("/api/v1/employees", json=payload, headers=headers)
        print(f"Status: {res.status_code}", flush=True)
        if res.status_code != 201:
            print(f"Error: {res.json}", flush=True)
        assert res.status_code == 201
        
        data = res.json["data"]
        print(f"Generated Code: {data['code']}")
        assert data['code'].startswith("EMP-")
        
        # 2. Test Auto-User Creation
        print("\nTesting Auto-User Creation...")
        email = "autouser@test.local"
        payload = {
            "company_id": 1,
            "first_name": "AutoUser",
            "last_name": "Test",
            "email": email,
            "employment_type": "fulltime",
            "status": "active",
            "doj": "2025-01-01"
            # No code provided
        }
        
        # Cleanup previous run
        old_emp = Employee.query.filter_by(email=email).first()
        if old_emp:
            db.session.delete(old_emp)
        old_user = User.query.filter_by(email=email).first()
        if old_user:
            db.session.delete(old_user)
        db.session.commit()
        
        res = client.post("/api/v1/employees", json=payload, headers=headers)
        print(f"Status: {res.status_code}", flush=True)
        if res.status_code != 201:
            print(f"Error: {res.json}", flush=True)
        assert res.status_code == 201
        
        # Check User
        new_user = User.query.filter_by(email=email).first()
        assert new_user is not None
        print(f"User Created: {new_user.email}")
        
        # Check Link
        new_emp = Employee.query.filter_by(email=email).first()
        assert new_emp.user_id == new_user.id
        print(f"User Linked: emp.user_id={new_emp.user_id} == user.id={new_user.id}")
        
        print("\nVerification Passed!")

if __name__ == "__main__":
    run_test()
