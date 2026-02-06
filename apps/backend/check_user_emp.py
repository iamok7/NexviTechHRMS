"""
Check if employee has user_id linked
"""
import sys
sys.path.insert(0, '.')

from hrms_api.extensions import db
from hrms_api.wsgi import app
from hrms_api.models.employee import Employee
from hrms_api.models.user import User

with app.app_context():
    # Check user 14 (suhas)
    user = User.query.get(14)
    print(f"User: {user.email if user else 'Not found'}")
    
    # Check if any employee has user_id = 14
    emp = Employee.query.filter_by(user_id=14).first()
    if emp:
        print(f"Employee found: ID={emp.id}, Name={emp.first_name} {emp.last_name}, user_id={emp.user_id}")
    else:
        print("No employee with user_id=14 found")
        
    # List employees with email matching
    emp2 = Employee.query.filter_by(email='suhas@swstk.in').first()
    if emp2:
        print(f"Employee by email: ID={emp2.id}, Name={emp2.first_name} {emp2.last_name}, user_id={emp2.user_id}")
