from hrms_api import create_app, db
from hrms_api.models.user import User
from hrms_api.models.security import Role, UserRole

app = create_app()

def list_users():
    with app.app_context():
        users = User.query.all()
        print(f"Found {len(users)} users.")
        
        for u in users:
            roles = [ur.role.code for ur in u.user_roles]
            print(f"User ID: {u.id} | Name: {u.full_name} | Email: {u.email} | Roles: {roles}")

if __name__ == "__main__":
    list_users()
