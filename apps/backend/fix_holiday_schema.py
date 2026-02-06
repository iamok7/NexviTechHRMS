from hrms_api.extensions import db
from hrms_api.wsgi import app
from sqlalchemy import text

with app.app_context():
    try:
        # Add is_active column
        db.session.execute(text("ALTER TABLE holidays ADD COLUMN is_active BOOLEAN DEFAULT TRUE"))
        db.session.commit()
        print("Successfully added 'is_active' column to 'holidays' table.")
    except Exception as e:
        print(f"Error: {e}")
        db.session.rollback()
