from hrms_api import create_app
from hrms_api.extensions import db
from sqlalchemy import text

try:
    app = create_app()
    with app.app_context():
        print("Fixing attendance_punches...")
        # Check count first
        count = db.session.execute(text("SELECT COUNT(*) FROM attendance_punches WHERE company_id IS NULL")).scalar()
        print(f"Found {count} null records.")
        
        if count > 0:
            db.session.execute(text("UPDATE attendance_punches SET company_id = 1 WHERE company_id IS NULL"))
            db.session.commit()
            print("Fixed company_id records.")
            
        count_dir = db.session.execute(text("SELECT COUNT(*) FROM attendance_punches WHERE direction IS NULL")).scalar()
        print(f"Found {count_dir} null direction records.")
        if count_dir > 0:
            db.session.execute(text("UPDATE attendance_punches SET direction = 'in' WHERE direction IS NULL"))
            db.session.commit()
            print("Fixed direction records.")
        else:
            print("No fix needed for direction.")
except Exception as e:
    print(f"Error: {e}")
