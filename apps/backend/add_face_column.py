"""
Quick script to add face_attendance_enabled column to employees table
Run with: python add_face_column.py
"""
import sys
sys.path.insert(0, '.')

from hrms_api.extensions import db
from hrms_api.wsgi import app

with app.app_context():
    try:
        # Check if column already exists
        result = db.session.execute(db.text("""
            SELECT column_name FROM information_schema.columns 
            WHERE table_name = 'employees' AND column_name = 'face_attendance_enabled'
        """))
        if result.fetchone():
            print("Column 'face_attendance_enabled' already exists!")
        else:
            # Add the column
            db.session.execute(db.text("""
                ALTER TABLE employees 
                ADD COLUMN face_attendance_enabled BOOLEAN NOT NULL DEFAULT FALSE
            """))
            db.session.commit()
            print("✅ Column 'face_attendance_enabled' added successfully!")
    except Exception as e:
        print(f"❌ Error: {e}")
        db.session.rollback()
