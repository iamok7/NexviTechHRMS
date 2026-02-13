
from hrms_api import create_app
from hrms_api.models.payroll.policies import PayrollHierarchySetting

def inspect_all():
    app = create_app()
    with app.app_context():
        settings = PayrollHierarchySetting.query.all()
        print(f"Total Settings: {len(settings)}")
        for s in settings:
            print(f"\n--- Setting {s.id} ---")
            print(f"  Company: {s.company_id}, Client: {s.client_id}, Dept: {s.department_id}, Desig: {s.designation_id}")
            rules = s.rules or {}
            print(f"  basic_amount: {rules.get('basic_amount')}")
            print(f"  special_allowance_amount: {rules.get('special_allowance_amount')}")
            print(f"  hra_percentage: {rules.get('hra_percentage')}")
            print(f"  bonus_percentage: {rules.get('bonus_percentage')}")
            print(f"  lww_percentage: {rules.get('lww_percentage')}")
            print(f"  other_allowance_amount: {rules.get('other_allowance_amount')}")
            print(f"  Full rules: {rules}")

if __name__ == "__main__":
    inspect_all()
