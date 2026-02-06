import sys
import os

# Ensure we can import from current directory
sys.path.append(os.getcwd())

from hrms_api.extensions import db
from hrms_api.models.master import Company
from hrms_api.models.attendance_punch import AttendancePunch
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.employee import Employee

def clear_data():
    name_query = "Tech Pro"
    print(f"Searching for company with name like: {name_query}")
    company = Company.query.filter(Company.name.ilike(f"%{name_query}%")).first()
    
    if not company:
        print(f"Company matching '{name_query}' not found.")
        # Debug: list all companies
        print("Available companies:")
        for c in Company.query.all():
            print(f" - {c.name}")
        return

    print(f"Found Company: {company.name} (ID: {company.id})")
    
    # 1. Delete Punches
    # Note: AttendancePunch has company_id
    try:
        deleted_punches = AttendancePunch.query.filter(AttendancePunch.company_id == company.id).delete()
        db.session.commit() # Commit punches first
        print(f"Deleted {deleted_punches} AttendancePunch records.")
    except Exception as e:
        db.session.rollback()
        print(f"Error deleting punches: {e}")
        return
    
    # 2. Delete Monthly Rollups (These don't have company_id usually, linked via Employee)
    # Find all employees of this company
    employees = Employee.query.filter(Employee.company_id == company.id).all()
    emp_ids = [e.id for e in employees]
    print(f"Found {len(employees)} employees.")
    
    if emp_ids:
        try:
             deleted_rollups = AttendanceMonthlyRollup.query.filter(
                AttendanceMonthlyRollup.employee_id.in_(emp_ids)
             ).delete(synchronize_session=False)
             db.session.commit()
             print(f"Deleted {deleted_rollups} AttendanceMonthlyRollup records.")
        except Exception as e:
             db.session.rollback()
             print(f"Error deleting rollups (likely linked to Payroll): {e}")
             print("Skipping rollup deletion. Import will overwrite/update them later.")
    else:
        print("No employees found, skipping rollup deletion.")

    print("Cleanup Complete!")

if __name__ == "__main__":
    from hrms_api import create_app
    app = create_app()
    with app.app_context():
        clear_data()
