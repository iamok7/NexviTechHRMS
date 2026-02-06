from hrms_api import create_app, db
from hrms_api.models.user import User

app = create_app()

def check_users():
    with app.app_context():
        emails = ["admin@demo.local", "omkar@swstk.in"]
        for email in emails:
            u = User.query.filter_by(email=email).first()
            if u:
                print(f"User found: {email} (ID: {u.id})")
            else:
                print(f"User NOT found: {email}")

if __name__ == "__main__":
    check_users()
