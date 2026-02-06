from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.wsgi import app

with app.app_context():
    email = "rohit@demo.local"
    u = User.query.filter_by(email=email).first()
    if not u:
        print(f"User {email} not found")
    else:
        print(f"User: {u.id} - {u.full_name}")
        print("Roles:")
        for r in u.roles:
            print(f" - {r.code}")
