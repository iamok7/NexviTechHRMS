from hrms_api.extensions import db
from hrms_api import create_app
from hrms_api.seed_rbac import run

app = create_app()
with app.app_context():
    print("Running RBAC seed...")
    result = run()
    print(f"Result: {result}")
