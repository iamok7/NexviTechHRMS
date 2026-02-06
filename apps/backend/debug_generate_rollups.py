from hrms_api import create_app, db
from hrms_api.models.master import Company
from hrms_api.services.attendance_monthly_rollup_service import generate_monthly_rollups
import json

app = create_app()

def run_generation():
    with app.app_context():
        # 1. Find Company
        company_name_part = "NexviTech"
        company = Company.query.filter(Company.name.ilike(f"%{company_name_part}%")).first()
        
        if not company:
            print(f"Company containing '{company_name_part}' not found.")
            return

        print(f"Generating Rollups for: {company.name} (ID: {company.id})")

        # 2. Run Generation for Jan 2026
        # Force=True to overwrite if any exist
        result = generate_monthly_rollups(
            company_id=company.id,
            year=2026,
            month=1,
            force=True,
            current_user_id=1 # Admin
        )
        
        print("\n--- Generation Result ---")
        print(json.dumps(result, indent=2))

if __name__ == "__main__":
    run_generation()
