from hrms_api.wsgi import app
from hrms_api.extensions import db
from hrms_api.models.security import UserPermission
from sqlalchemy import text

with app.app_context():
    print("Checking for user_permissions table...")
    inspector = db.inspect(db.engine)
    if "user_permissions" not in inspector.get_table_names():
        print("Creating user_permissions table...")
        UserPermission.__table__.create(db.engine)
        print("Table 'user_permissions' created successfully!")
    else:
        print("Table 'user_permissions' already exists.")
