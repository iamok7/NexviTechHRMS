from hrms_api import create_app, db
from hrms_api.models.master import Company, Designation
from hrms_api.models.client import Client

app = create_app()

def list_designations():
    with app.app_context():
        company_name_part = "NexviTech"
        company = Company.query.filter(Company.name.ilike(f"%{company_name_part}%")).first()
        
        if not company:
            return

        print(f"Company: {company.name}")
        
        desigs = Designation.query.all()
        # Filter manually if not directly linked (Designation usually linked to Department, but let's list all first)
        
        print("Available Designations:")
        for d in desigs:
            dept_name = d.department.name if d.department else "None"
            print(f"- ID: {d.id} | Name: {d.name} | Dept: {dept_name}")

if __name__ == "__main__":
    list_designations()
