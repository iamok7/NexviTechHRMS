
from hrms_api import create_app
from hrms_api.models.user import User

app = create_app()
with app.app_context():
    for u in User.query.all():
        print(f"{u.email} | Roles: {[r.code for r in u.roles]}")
