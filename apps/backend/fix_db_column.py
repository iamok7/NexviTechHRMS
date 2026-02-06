from hrms_api.extensions import db
from sqlalchemy import text
from hrms_api.wsgi import app

def fix_db():
    with app.app_context():
        try:
            with db.engine.connect() as conn:
                conn.execute(text("ALTER TABLE employees ADD COLUMN IF NOT EXISTS bank_name VARCHAR(100);"))
                conn.commit()
            print("Successfully added bank_name column.")
        except Exception as e:
            print(f"Error: {e}")

if __name__ == "__main__":
    fix_db()
