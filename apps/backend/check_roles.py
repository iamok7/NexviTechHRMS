from hrms_api.extensions import db
from hrms_api.models.security import Role
from hrms_api.wsgi import app

with app.app_context():
    roles = Role.query.all()
    print("--- ROLES IN DB ---")
    for r in roles:
        print(f"ID: {r.id}, Code: {r.code}")
