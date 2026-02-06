from hrms_api import create_app, db
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.master import Company

app = create_app()

def lock_rollups():
    with app.app_context():
        company_name_part = "NexviTech"
        company = Company.query.filter(Company.name.ilike(f"%{company_name_part}%")).first()
        
        if not company:
            return
            
        print(f"Locking Rollups for: {company.name}")
        
        rollups = AttendanceMonthlyRollup.query.filter_by(
            company_id=company.id,
            year=2026,
            month=1,
            status='draft'
        ).all()
        
        print(f"Found {len(rollups)} draft rollups.")
        
        for r in rollups:
            r.status = 'locked'
        
        db.session.commit()
        print(f"Successfully locked {len(rollups)} rollups.")

if __name__ == "__main__":
    lock_rollups()
