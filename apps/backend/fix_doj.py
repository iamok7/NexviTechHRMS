from datetime import date
from hrms_api import create_app, db
from hrms_api.models.master import Company
from hrms_api.models.employee import Employee

app = create_app()

def fix_doj():
    with app.app_context():
        # 1. Find Company
        company_name_part = "NexviTech"
        company = Company.query.filter(Company.name.ilike(f"%{company_name_part}%")).first()
        
        if not company:
            print("Company not found.")
            return

        print(f"Fixing DOJ for: {company.name}")

        # 2. Get Employees with missing DOJ
        employees = Employee.query.filter_by(company_id=company.id).all()
        
        count = 0
        for emp in employees:
            if not emp.doj:
                emp.doj = date(2026, 1, 1)
                count += 1
        
        db.session.commit()
        print(f"Updated DOJ for {count} employees to 2026-01-01.")

if __name__ == "__main__":
    fix_doj()
