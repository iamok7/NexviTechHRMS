"""
One-time migration script to update all PayrollHierarchySetting records
to the standard salary structure:
  - HRA:   5%    of Basic + DA (Special Allowance)
  - Bonus: 8.33% of Basic + DA (Special Allowance)
  - LWW:   5%    of Basic + DA (Special Allowance)
"""

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.payroll.policies import PayrollHierarchySetting
import copy

TARGET = {
    "hra_percentage": 5,
    "bonus_percentage": 8.33,
    "lww_percentage": 5,
}

def run():
    app = create_app()
    with app.app_context():
        settings = PayrollHierarchySetting.query.all()
        print(f"Found {len(settings)} PayrollHierarchySetting record(s).\n")

        for s in settings:
            old_rules = copy.deepcopy(s.rules or {})
            new_rules = dict(s.rules or {})

            changed = []
            for key, new_val in TARGET.items():
                old_val = new_rules.get(key)
                if old_val != new_val:
                    changed.append(f"  {key}: {old_val} -> {new_val}")
                new_rules[key] = new_val

            if changed:
                s.rules = new_rules
                print(f"Setting {s.id} (Company={s.company_id}, Desig={s.designation_id}):")
                for c in changed:
                    print(c)
            else:
                print(f"Setting {s.id} — already up-to-date, skipping.")

        db.session.commit()
        print("\nDone. All settings updated and committed.")

if __name__ == "__main__":
    run()
