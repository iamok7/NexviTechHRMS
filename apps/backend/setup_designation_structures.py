from hrms_api import create_app, db
from hrms_api.models.master import Company, Designation
from hrms_api.models.payroll.policies import PayrollHierarchySetting

app = create_app()

def setup_structures():
    with app.app_context():
        # 1. Find Company
        company_name_part = "NexviTech"
        company = Company.query.filter(Company.name.ilike(f"%{company_name_part}%")).first()
        if not company:
            print("Company not found.")
            return

        print(f"Configuring Structures for: {company.name}")

        # 2. Map Designations to Rules
        # Designation Name -> Rules Config
        structure_map = {
            "Analyst": {
                "basic_amount": 15000,
                "special_allowance_amount": 5000,
                "hra_percentage": 40,
                "bonus_percentage": 8.33,
                "traveling_allowance_amount": 2000,
                "pf_enabled": True,
                "esi_enabled": True
            },
            "Developer": {
                "basic_amount": 25000,
                "special_allowance_amount": 10000,
                "hra_percentage": 40,
                "bonus_percentage": 8.33,
                "traveling_allowance_amount": 3000,
                "pf_enabled": True,
                "esi_enabled": False # > 21k
            },
            "HR Executive": {
                "basic_amount": 20000,
                "special_allowance_amount": 8000,
                "hra_percentage": 40,
                "bonus_percentage": 8.33,
                "traveling_allowance_amount": 2500,
                "pf_enabled": True,
                "esi_enabled": False
            },
            "QA Engineer": {
                "basic_amount": 18000,
                "special_allowance_amount": 7000,
                "hra_percentage": 40,
                "bonus_percentage": 8.33,
                "traveling_allowance_amount": 2000,
                "pf_enabled": True,
                "esi_enabled": False
            }
        }
        
        # 3. Apply Settings
        count = 0
        for desig_name, rules in structure_map.items():
            desig = Designation.query.filter_by(name=desig_name).first() # Assuming unique names or first match okay
            # Better to filter by department too if known, but simple name match matches the list I saw
            
            if not desig:
                print(f"Skipping {desig_name} (Not found)")
                continue
                
            print(f"Applying structure for {desig.name} (ID: {desig.id})")
            
            # Check existing setting
            setting = PayrollHierarchySetting.query.filter_by(
                company_id=company.id,
                designation_id=desig.id
            ).first()
            
            if not setting:
                setting = PayrollHierarchySetting(
                    company_id=company.id,
                    designation_id=desig.id,
                    rules=rules
                )
                db.session.add(setting)
                count += 1
            else:
                setting.rules = rules
                count += 1
                
        db.session.commit()
        print(f"configured {count} designation structures.")

if __name__ == "__main__":
    setup_structures()
