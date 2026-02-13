
from hrms_api import create_app, db
from hrms_api.models.master import Designation
from hrms_api.models.payroll.policies import PayrollHierarchySetting
from hrms_api.models.employee import Employee

app = create_app()

def check_deo():
    with app.app_context():
        print("Checking DEO Configuration...")
        
        # 1. Find DEO Designation
        deos = Designation.query.filter(Designation.name.ilike("%DEO%")).all()
        
        if not deos:
            print("No Designation found matching 'DEO'")
            # List all to see
            all_d = Designation.query.limit(20).all()
            print("Available Designations:", [d.name for d in all_d])
        else:
            for deo in deos:
                print(f"Found Designation: {deo.name} (ID: {deo.id})")
                
                # Check Settings
                setting = PayrollHierarchySetting.query.filter_by(designation_id=deo.id).first()
                if setting:
                    print(f"  Hierarchy Setting ID: {setting.id}")
                    print(f"  Rules: {setting.rules}")
                else:
                    print("  No PayrollHierarchySetting found for this designation.")
                    
                # Check Employees
                emps = Employee.query.filter_by(designation_id=deo.id).all()
                print(f"  Employees with this designation: {len(emps)}")
                for e in emps:
                     print(f"    - {e.first_name} {e.last_name}")

if __name__ == "__main__":
    check_deo()
