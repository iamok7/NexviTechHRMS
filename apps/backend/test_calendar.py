"""Quick test to debug calendar API output"""
from hrms_api.wsgi import app
from hrms_api.blueprints.attendance_calendar import _compute_day, _rules_for
from hrms_api.models.employee import Employee
from datetime import date

with app.app_context():
    # Test with employee 155 (from the screenshot)
    emp = Employee.query.filter(Employee.id == 155).first()
    if not emp:
        emp = Employee.query.first()
    
    print(f"Employee: {emp.first_name} {emp.last_name} (ID: {emp.id})")
    
    rules = _rules_for(emp)
    
    # Test a day in December 2025
    test_date = date(2025, 12, 15)
    day_data = _compute_day(emp, test_date, rules, include_punches=True, include_shift=True)
    
    print(f"\nDate: {test_date}")
    print(f"Status: {day_data.get('status')}")
    print(f"Is Weekly Off: {day_data.get('is_weekly_off')}")
    print(f"Is Holiday: {day_data.get('is_holiday')}")
    print(f"Is Leave: {day_data.get('is_leave')}")
    print(f"Punches: {day_data.get('punches')}")
    print(f"\nFull day_data keys: {list(day_data.keys())}")
