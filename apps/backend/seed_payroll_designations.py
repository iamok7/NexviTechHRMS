"""
Seed Payroll Settings for Designations in Tech Pro / Hyundai
"""
from hrms_api.wsgi import app
from hrms_api.extensions import db
from hrms_api.models.master import Designation
from hrms_api.models.payroll.policies import PayrollHierarchySetting
import json

COMPANY_ID = 2
CLIENT_ID = 2

# Salary Tiers based on keywords
TIERS = {
    "SUPERVISOR": 35000,
    "SUPERWISER": 35000,
    "DME": 35000,
    "WELDER": 25000,
    "FITTER": 25000,
    "MACHINIST": 25000,
    "ELECTRITION": 25000,
    "PAINTER": 22000,
    "CRANE": 22000,
    "DRIVER": 22000,
    "GRINDER": 18000,
    "HELPER": 18000
}
DEFAULT_BASIC = 20000

def get_basic_for_desig(name):
    name_upper = name.upper()
    for key, amount in TIERS.items():
        if key in name_upper:
            return amount
    return DEFAULT_BASIC

with app.app_context():
    # 1. Clear existing designation settings for this client to avoid duplicates
    # PayrollHierarchySetting.query.filter_by(company_id=COMPANY_ID, client_id=CLIENT_ID).filter(PayrollHierarchySetting.designation_id != None).delete()
    # db.session.commit()
    
    # 2. Get all designations
    # We join with department to ensure we only get ours
    # But easier to just iterate all designations and check if their dept belongs to company 2
    
    # Better: Query Designations via Department
    from hrms_api.models.master import Department
    depts = Department.query.filter_by(company_id=COMPANY_ID, client_id=CLIENT_ID).all()
    dept_ids = [d.id for d in depts]
    
    designations = Designation.query.filter(Designation.department_id.in_(dept_ids)).all()
    print(f"Found {len(designations)} designations to seed settings for.")
    
    created_count = 0
    updated_count = 0
    
    for desig in designations:
        basic = get_basic_for_desig(desig.name)
        
        # Define Rules structure
        rules = {
            "basic_amount": basic,
            "hra_percentage": 40.0,
            
            # Statutory
            "pf_enabled": True,
            "pf_employer_contribution": 12.0,
            "pf_employee_contribution": 12.0,
            
            "esi_enabled": True,
            "esi_employer_contribution": 3.25,
            "esi_employee_contribution": 0.75,
            
            "pt_enabled": True,
            "lwf_enabled": True,
            "lwf_amount": 0, # Auto-calc usually
            
            # Allowances
            "special_allowance_amount": 1500 if basic > 20000 else 500,
            "site_allowance_amount": 500 if "Site" in desig.name else 0,
            "traveling_allowance_amount": 800 if basic > 25000 else 400,
            "other_allowance_amount": 0,
            
            # Deductions
            "canteen_deduction": 650, # Standard canteen
            "bonus_percentage": 8.33
        }
        
        # Check if exists
        setting = PayrollHierarchySetting.query.filter_by(
            company_id=COMPANY_ID, 
            client_id=CLIENT_ID,
            designation_id=desig.id
        ).first()
        
        if setting:
            setting.rules = rules
            updated_count += 1
        else:
            setting = PayrollHierarchySetting(
                company_id=COMPANY_ID,
                client_id=CLIENT_ID,
                # department_id=desig.department_id, # Optional: bind to designation specific
                # Binding to designation implies department usually, but field is nullable. 
                # Let's bind strictly to designation.
                designation_id=desig.id,
                rules=rules
            )
            db.session.add(setting)
            created_count += 1
            
    db.session.commit()
    print(f"Seeding Complete.")
    print(f"Created: {created_count}")
    print(f"Updated: {updated_count}")
