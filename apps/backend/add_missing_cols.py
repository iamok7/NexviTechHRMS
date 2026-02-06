"""
Add missing columns to employees table
"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from hrms_api import create_app
from hrms_api.extensions import db
from sqlalchemy import text

app = create_app()

def migrate():
    with app.app_context():
        print("Checking for missing columns...")
        
        # Add gender
        try:
            db.session.execute(text("ALTER TABLE employees ADD COLUMN gender VARCHAR(20)"))
            print("✅ Added column: gender")
        except Exception as e:
            if "already exists" in str(e):
                print("- Column 'gender' already exists")
            else:
                print(f"❌ Error adding 'gender': {e}")
        
        # Add date_of_birth
        try:
            db.session.execute(text("ALTER TABLE employees ADD COLUMN date_of_birth DATE"))
            print("✅ Added column: date_of_birth")
        except Exception as e:
            if "already exists" in str(e):
                print("- Column 'date_of_birth' already exists")
            else:
                print(f"❌ Error adding 'date_of_birth': {e}")
                
        db.session.commit()
        print("Done.")

if __name__ == "__main__":
    migrate()
