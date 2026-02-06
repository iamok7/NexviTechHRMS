from hrms_api import create_app, db
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.master import Company

app = create_app()

def check_rollup_status():
    with app.app_context():
        company_name_part = "NexviTech"
        company = Company.query.filter(Company.name.ilike(f"%{company_name_part}%")).first()
        
        if not company:
            return

        print(f"Checking Rollups for: {company.name}")
        
        rollups = AttendanceMonthlyRollup.query.filter_by(
            company_id=company.id,
            year=2026,
            month=1
        ).all()
        
        print(f"Found {len(rollups)} rollups.")
        
        locked_count = 0
        draft_count = 0
        
        for r in rollups:
            if r.status == 'locked':
                locked_count += 1
            else:
                draft_count += 1
                
        print(f"Locked: {locked_count}")
        print(f"Draft: {draft_count}")

if __name__ == "__main__":
    check_rollup_status()
