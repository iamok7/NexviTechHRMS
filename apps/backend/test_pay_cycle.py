
import sys
import os
sys.path.insert(0, os.getcwd())
from hrms_api import create_app, db
from hrms_api.models.master import Company, Department
from hrms_api.models.client import Client
from hrms_api.models.employee import Employee
from hrms_api.models.user import User

app = create_app()

with app.app_context():
    # 1. Setup Company with Pay Cycle
    print("Setting up Company...")
    comp = Company.query.filter_by(name="Test Corp").first()
    if not comp:
        comp = Company(name="Test Corp", code="TC01", pay_cycle_start_day=26)
        db.session.add(comp)
    else:
        comp.pay_cycle_start_day = 26
    
    db.session.commit()
    print(f"Company ID: {comp.id}, Start Day: {comp.pay_cycle_start_day}")

    # 2. Setup Employee
    print("Setting up Employee...")
    user = User.query.filter_by(email="omkar@swstk.in").first()
    if not user:
        print("User omkar@swstk.in not found!")
        sys.exit(1)

    emp = Employee.query.filter_by(user_id=user.id).first()
    if not emp:
        emp = Employee(
            user_id=user.id,
            company_id=comp.id,
            code="EMP001",
            first_name="Omkar",
            last_name="Test",
            email="omkar@swstk.in",  # Required
            doj=date(2025, 1, 1)     # Correct field name
        )
        db.session.add(emp)
    else:
        emp.company_id = comp.id
    
    db.session.commit()
    print(f"Employee ID: {emp.id} linked to User {user.id}")

    # 3. Test Cycle Dates Service
    from hrms_api.services.pay_cycle_service import get_cycle_dates
    s, e = get_cycle_dates(2025, 12, 26)
    print(f"Cycle for Dec 2025 (Start 26): {s} to {e}")

    # 4. Invoke API Logic (Manual test)
    # Equivalent to GET /calendar?year=2025&month=12
    # Logic: cycle_start_day = 26
    # Should get Nov 26 to Dec 25
    if s.day == 26 and s.month == 11 and e.day == 25 and e.month == 12:
        print("SUCCESS: Date logic is correct!")
    else:
        print("FAILURE: Date logic mismatch!")

