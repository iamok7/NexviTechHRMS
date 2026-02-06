"""
Test script to debug employee import issues
"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import pandas as pd
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.user import User

app = create_app()

def test_import():
    df = pd.read_excel(r'C:\Users\omkar\Desktop\HRMS\apps\e.xlsx')
    print(f"Found {len(df)} rows in Excel")
    print("\nEmployee details from Excel:")
    
    with app.app_context():
        for index, row in df.iterrows():
            email = str(row.get("Email", "")).strip()
            first_name = row.get("First Name", "")
            emp_code = str(row.get("Employee Code", "")).strip()
            
            print(f"\n--- Row {index} ---")
            print(f"  Code: {emp_code}")
            print(f"  Name: {first_name}")
            print(f"  Email: {email}")
            
            # Check if employee already exists
            existing_emp = Employee.query.filter_by(email=email).first()
            if existing_emp:
                print(f"  ⚠️  Employee ALREADY EXISTS in DB with ID: {existing_emp.id}")
            else:
                print(f"  ✅ No existing employee with this email")
            
            # Check if user exists
            existing_user = User.query.filter_by(email=email).first()
            if existing_user:
                print(f"  ⚠️  User ALREADY EXISTS in DB with ID: {existing_user.id}")
            else:
                print(f"  ✅ No existing user with this email")
            
            # Check employee code uniqueness
            if emp_code and emp_code != "nan":
                code_exists = Employee.query.filter_by(code=emp_code).first()
                if code_exists and (not existing_emp or code_exists.id != existing_emp.id):
                    print(f"  ❌ DUPLICATE CODE! Already used by employee ID: {code_exists.id}")

if __name__ == "__main__":
    test_import()
