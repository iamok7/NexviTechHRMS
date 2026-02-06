from hrms_api.wsgi import app
from hrms_api.extensions import db
from hrms_api.models.master import Company
from hrms_api.models.user import User
from hrms_api.models.employee import Employee
from hrms_api.models.attendance_punch import AttendancePunch
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem, PayRunItemLine
from hrms_api.models.payroll.cycle import PayCycle
from hrms_api.models.payroll.pay_profile import EmployeePayProfile
from sqlalchemy import text

def reset_database():
    print("WARNING: This will wipe ALL data except Admin User 'omkar@swstk.in'")
    ctx = app.app_context()
    ctx.push()
    
    admin_email = "omkar@swstk.in"
    admin_user = User.query.filter_by(email=admin_email).first()
    
    if not admin_user:
        print(f"CRITICAL: Admin user '{admin_email}' not found. Aborting to prevent lockout.")
        return

    admin_id = admin_user.id
    print(f"Preserving Admin User ID: {admin_id}")

    def safe_delete_table(table_name):
        try:
            # print(f"  Deleting {table_name}...")
            db.session.execute(text(f"DELETE FROM {table_name}"))
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            print(f"  Warning: Failed to delete {table_name} ({e})")

    print("0. Deleting Chat & Notification Data...")
    safe_delete_table("messages")
    safe_delete_table("conversation_participants")
    safe_delete_table("conversations")
    safe_delete_table("notifications")
    
    print("1. Deleting Payroll & Ancillary Data...")
    safe_delete_table("employee_documents")
    safe_delete_table("payslips")
    
    try:
        db.session.query(PayRunItemLine).delete()
        db.session.query(PayRunItem).delete()
        db.session.query(PayRun).delete()
        db.session.query(PayCycle).delete()
        db.session.commit()
    except Exception as e:
        print(f"Error in Payroll Wipe: {e}")
        db.session.rollback()

    print("2. Deleting Attendance Data...")
    try:
        db.session.query(AttendanceMonthlyRollup).delete()
        db.session.query(AttendancePunch).delete()
        db.session.commit()
    except Exception as e:
        print(f"Error in Attendance Wipe: {e}")
        db.session.rollback()

    print("3. Deleting Employee Data...")
    try:
        db.session.query(EmployeePayProfile).delete()
        db.session.query(Employee).delete()
        db.session.commit()
    except Exception as e:
        print(f"Error in Employee Wipe: {e}")
        db.session.rollback()

    print("4. Deleting Master Data...")
    safe_delete_table("payroll_hierarchy_settings")
    safe_delete_table("employee_bank_accounts")
    safe_delete_table("designations")
    safe_delete_table("departments")
    safe_delete_table("grades")
    safe_delete_table("locations")
    safe_delete_table("clients")
    
    try:
        db.session.execute(text("DELETE FROM weekly_off_rules"))
        db.session.execute(text("DELETE FROM leave_policies"))
        db.session.execute(text("DELETE FROM leave_types"))
        db.session.execute(text("DELETE FROM holidays"))
        db.session.query(Company).delete()
        db.session.commit()
    except Exception as e:
        print(f"Error in Company Wipe: {e}")
        db.session.rollback()
    
    print("5. Deleting Users (Except Admin)...")
    try:
        db.session.query(User).filter(User.id != admin_id).delete()
        db.session.commit()
    except Exception as e:
        print(f"Error deleting users: {e}")
        db.session.rollback()
    
    # Verify
    u_count = User.query.count()
    print(f"Remaining Users: {u_count} (Should be 1)")
    
    if u_count > 1:
        print("Verification: Admin user preserved, but some other users persist due to unhandled constraints.")

if __name__ == "__main__":
    reset_database()
