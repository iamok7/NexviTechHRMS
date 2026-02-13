
import os
import sys
from sqlalchemy import text

# Add project root to path so we can import app
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.models.employee import Employee
from hrms_api.models.master import Company
from hrms_api.models.payroll.cycle import PayCycle

def cleanup_except_omkar():
    app = create_app()
    with app.app_context():
        print("Starting cleanup...")
        
        # 1. Identify User to Keep
        target_email = "omkar@swstk.in"
        user_to_keep = User.query.filter_by(email=target_email).first()
        
        if not user_to_keep:
            print(f"CRITICAL ERROR: User '{target_email}' not found!")
            print("Aborting cleanup to prevent total data loss.")
            return
            
        keep_user_id = user_to_keep.id
        print(f"✅ Found user to keep: {user_to_keep.email} (ID: {keep_user_id})")
        
        # 2. Define tables to truncate in order of dependency (most dependent first)
        # Using TRUNCATE CASCADE where possible for speed and cleanliness
        # But for specific tables where we need to keep one row (users), we use DELETE
        
        tables_to_truncate = [
            # Transactional & Logs
            "attendance_punches",
            "attendance_monthly_rollups",
            "attendance_daily_logs", # If exists
            "face_attendance_logs",
            "audit_logs", # If exists
            "notifications",
            "conversation_participants",
            "messages",
            "conversations",
            "tasks",
            "onboarding_requests",
            "leave_requests",
            "leave_allocations", # If exists
            
            # Payroll
            "pay_run_item_lines",
            "pay_run_items",
            "pay_runs",
            
            # Employee Related
            "employee_documents",
            "payslips",
            "employee_pay_profiles", # If exists
            "employee_bank_accounts", # If exists
            
            # Hierarchy
            "designations",
            "departments",
            "grades", 
            "cost_centers",
            "locations",
            "clients",
            
            # Setup
            "weekly_off_rules",
            "leave_policies",
            "holidays",
            "pay_cycles",
            
            # Core
            "companies" 
        ]
        
        print("\n🗑️ Truncating tables...")
        for table in tables_to_truncate:
             try:
                # Check if table exists first? Or just try truncate
                # Using CASCADE to handle foreign keys
                db.session.execute(text(f"TRUNCATE TABLE {table} CASCADE"))
                db.session.commit()
                print(f"   ✓ Truncated {table}")
             except Exception as e:
                db.session.rollback()
                if "does not exist" in str(e):
                    # Try to see if it's a known table that might not exist in all envs
                    print(f"   - Skipped {table} (not found)")
                else:
                    print(f"   ⚠ Error truncating {table}: {e}")

        # 3. Special handling for Employees
        # Employees rely on Users, Companies
        # We need to delete ALL employees. User 'omkar' might be linked to an employee?
        # If 'omkar' is an employee, we should theoretically keep his employee record? 
        # BUT request says "remove all employees".
        # So we delete ALL employees.
        
        print("\n🗑️ Deleting ALL Employees...")
        try:
            # We might need to break links first if strict circular FKs exist
            # but usually Employee -> User is nullable or can be deleted.
            num_deleted = Employee.query.delete()
            db.session.commit()
            print(f"   ✓ Deleted {num_deleted} employees")
        except Exception as e:
            db.session.rollback()
            print(f"   ⚠ Error deleting employees: {e}")
            # Try truncate as fallback
            try:
                 db.session.execute(text("TRUNCATE TABLE employees CASCADE"))
                 db.session.commit()
                 print("   ✓ Truncated employees (fallback)")
            except Exception as e2:
                 print(f"   ⚠ Failed to truncate employees: {e2}")

        # 4. Filter Users
        print(f"\n🗑️ Deleting all users except ID {keep_user_id}...")
        try:
            # DELETE FROM users WHERE id != keep_user_id
            stmt = text("DELETE FROM users WHERE id != :uid")
            result = db.session.execute(stmt, {"uid": keep_user_id})
            db.session.commit()
            print(f"   ✓ Deleted {result.rowcount} users")
        except Exception as e:
            db.session.rollback()
            print(f"   ⚠ Error deleting users: {e}")

        # 5. Final Verification
        print("\n📊 Final Verification:")
        u_count = User.query.count()
        e_count = Employee.query.count()
        c_count = Company.query.count()
        pc_count = PayCycle.query.count()
        
        print(f"   Users: {u_count} (Should be 1)")
        print(f"   Employees: {e_count} (Should be 0)")
        print(f"   Companies: {c_count} (Should be 0)")
        print(f"   Pay Cycles: {pc_count} (Should be 0)")
        
        if u_count == 1 and e_count == 0:
            print("\n✅ Cleanup SUCCESSFUL!")
        else:
            print("\n⚠️ Cleanup finished with unexpected counts.")

if __name__ == "__main__":
    cleanup_except_omkar()
