from hrms_api.extensions import db
from hrms_api.models.master import Company
from hrms_api.models.attendance_punch import AttendancePunch
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.employee import Employee

def clear_data():
    name_query = "Tech Pro"
    company = Company.query.filter(Company.name.ilike(f"%{name_query}%")).first()
    
    if not company:
        print(f"Company matching '{name_query}' not found.")
        return

    print(f"Found Company: {company.name} (ID: {company.id})")
    
    # 1. Delete Punches
    # Note: AttendancePunch has company_id
    deleted_punches = AttendancePunch.query.filter(AttendancePunch.company_id == company.id).delete()
    print(f"Deleted {deleted_punches} AttendancePunch records.")
    
    # 2. Delete Monthly Rollups (These don't have company_id usually, linked via Employee)
    # Find all employees of this company
    employees = Employee.query.filter(Employee.company_id == company.id).all()
    emp_ids = [e.id for e in employees]
    
    if emp_ids:
        deleted_rollups = AttendanceMonthlyRollup.query.filter(
            AttendanceMonthlyRollup.employee_id.in_(emp_ids)
        ).delete(synchronize_session=False)
        print(f"Deleted {deleted_rollups} AttendanceMonthlyRollup records.")
    else:
        print("No employees found, skipping rollup deletion.")

    db.session.commit()
    print("Cleanup Complete!")

if __name__ == "__main__":
    from hrms_api import create_app
    app = create_app()
    with app.app_context():
        clear_data()
