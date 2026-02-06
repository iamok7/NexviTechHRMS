"""
Add pay_cycle_start_day to companies, clients, departments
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
        print("Adding pay_cycle_start_day columns...")
        
        tables = ["companies", "clients", "departments"]
        
        for table in tables:
            try:
                # Default to 1 (1st of month)
                db.session.execute(text(f"ALTER TABLE {table} ADD COLUMN pay_cycle_start_day INTEGER DEFAULT 1"))
                print(f"✅ Added column to {table}")
            except Exception as e:
                if "already exists" in str(e):
                    print(f"- Column already exists in {table}")
                else:
                    print(f"❌ Error on {table}: {e}")
                
        db.session.commit()
        print("Done.")

if __name__ == "__main__":
    migrate()
