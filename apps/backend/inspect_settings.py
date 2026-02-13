
from hrms_api import create_app
from hrms_api.models.payroll.policies import PayrollHierarchySetting

def inspect_settings():
    app = create_app()
    with app.app_context():
        print("--- Inspecting Settings ---")
        setting = PayrollHierarchySetting.query.get(3)
        if setting:
            print(f"Setting 3 Rules: {setting.rules}")
        else:
            print("Setting 3 not found.")

if __name__ == "__main__":
    inspect_settings()
