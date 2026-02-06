"""Add department_id, designation_id, is_active to weekly_off_rules manually"""
from hrms_api.wsgi import app
from hrms_api.extensions import db
from sqlalchemy import text

with app.app_context():
    # Check if columns exist
    with db.engine.connect() as conn:
        # Add department_id column if not exists
        try:
            conn.execute(text("""
                ALTER TABLE weekly_off_rules 
                ADD COLUMN IF NOT EXISTS department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL
            """))
            print("department_id column added or already exists")
        except Exception as e:
            print(f"department_id: {e}")
        
        # Add designation_id column if not exists
        try:
            conn.execute(text("""
                ALTER TABLE weekly_off_rules 
                ADD COLUMN IF NOT EXISTS designation_id INTEGER REFERENCES designations(id) ON DELETE SET NULL
            """))
            print("designation_id column added or already exists")
        except Exception as e:
            print(f"designation_id: {e}")
        
        # Add is_active column if not exists
        try:
            conn.execute(text("""
                ALTER TABLE weekly_off_rules 
                ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE
            """))
            print("is_active column added or already exists")
        except Exception as e:
            print(f"is_active: {e}")
        
        conn.commit()
    
    print("Done!")
