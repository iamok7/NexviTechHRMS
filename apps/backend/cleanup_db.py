"""
Direct database cleanup - Keep only omkar@swstk.in (ID 10)
Using TRUNCATE CASCADE to handle foreign keys
"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from hrms_api import create_app
from hrms_api.extensions import db
from sqlalchemy import text

app = create_app()

def safe_truncate(table_name):
    """Safely truncate a table with CASCADE"""
    try:
        db.session.execute(text(f"TRUNCATE TABLE {table_name} CASCADE"))
        db.session.commit()
        print(f"   ✓ Truncated {table_name}")
        return True
    except Exception as e:
        db.session.rollback()
        if "does not exist" in str(e):
            print(f"   - Skipped {table_name} (doesn't exist)")
        else:
            print(f"   ⚠ Error on {table_name}: {str(e)[:60]}")
        return False

def cleanup():
    with app.app_context():
        keep_user_id = 10  # omkar@swstk.in
        
        # Save the user we want to keep
        r = db.session.execute(text("SELECT email, full_name, password_hash, status FROM users WHERE id = :uid"), {"uid": keep_user_id})
        user_data = r.fetchone()
        
        if not user_data:
            print("❌ User with ID 10 not found!")
            return
        
        print(f"✅ Saving user: {user_data[0]}")
        saved_user = {
            "email": user_data[0],
            "full_name": user_data[1],
            "password_hash": user_data[2],
            "status": user_data[3] or "active"
        }
        
        print("\n🗑️ Truncating all tables with CASCADE...")
        
        # Truncate in correct order
        tables = [
            "attendance_punches",
            "attendance_monthly_rollups", 
            "face_attendance_logs",
            "employee_face_profiles",
            "leave_requests",
            "onboarding_requests",
            "messages",
            "tasks",
            "pay_run_item_lines",
            "pay_run_items",
            "pay_runs",
            "employees",
            "users",
        ]
        
        for table in tables:
            safe_truncate(table)
        
        print("\n🔄 Re-inserting the kept user...")
        db.session.execute(text("""
            INSERT INTO users (email, full_name, password_hash, status, created_at) 
            VALUES (:email, :full_name, :password_hash, :status, NOW())
        """), saved_user)
        db.session.commit()
        print(f"   ✓ Re-inserted user: {saved_user['email']}")
        
        # Verify and get new ID
        r = db.session.execute(text("SELECT id FROM users WHERE email = :email"), {"email": saved_user['email']})
        new_id = r.scalar()
        print(f"   New user ID: {new_id}")
        
        # Final counts
        print("\n📊 Final counts:")
        for table in ['users', 'employees']:
            try:
                r = db.session.execute(text(f"SELECT COUNT(*) FROM {table}"))
                count = r.scalar()
                print(f"   - {table}: {count}")
            except:
                pass
        
        print("\n✅ Cleanup complete!")

if __name__ == "__main__":
    print("="*50)
    print("DATABASE CLEANUP (USING TRUNCATE CASCADE)")
    print("="*50 + "\n")
    cleanup()
