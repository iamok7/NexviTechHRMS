from datetime import date
from hrms_api import create_app, db
from hrms_api.models.master import Company
from hrms_api.models.employee import Employee
from hrms_api.models.payroll.pay_profile import EmployeePayProfile

app = create_app()

def assign_defaults():
    with app.app_context():
        # 1. Find Company
        company_name_part = "NexviTech"
        company = Company.query.filter(Company.name.ilike(f"%{company_name_part}%")).first()
        
        if not company:
            return

        print(f"Assigning Salary Profiles for: {company.name}")
        
        employees = Employee.query.filter_by(company_id=company.id).all()
        
        count = 0
        for emp in employees:
            # Check existance
            profile = EmployeePayProfile.query.filter_by(employee_id=emp.id).first()
            if not profile:
                print(f"Assigning default profile to {emp.first_name} {emp.last_name}")
                profile = EmployeePayProfile(
                    employee_id=emp.id,
                    effective_from=date(2026, 1, 1),
                    pay_type="monthly_fixed",
                    monthly_gross=25000.00,
                    pf_enabled=True,
                    esi_enabled=True,
                    pt_enabled=True,
                    lwf_enabled=True,
                    regime="new"
                )
                db.session.add(profile)
                count += 1
            else:
                # Ensure effective Date covers Jan
                if profile.effective_from > date(2026, 1, 31):
                    profile.effective_from = date(2026, 1, 1)
                    print(f"Updated effective date for {emp.first_name}")
        
        db.session.commit()
        print(f"Assigned {count} new profiles.")

if __name__ == "__main__":
    assign_defaults()
