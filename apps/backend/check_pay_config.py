
import sys
import os

# Add the parent directory to the Python path so hrms_api can be imported
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '.')))

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.master import Company, Department
from hrms_api.models.client import Client
from hrms_api.models.employee import Employee
from hrms_api.models.payroll.cycle import PayCycle
from datetime import date

app = create_app()

with app.app_context():
    print("--- Pay Cycle Configuration Check ---")
    
    # Check Companies
    companies = Company.query.all()
    for c in companies:
        print(f"Company: {c.name} (ID: {c.id})")
        print(f"  - Legacy Pay Cycle Start Day: {c.pay_cycle_start_day}")
        
        # Check active PayCycle from new table
        pcs = PayCycle.query.filter_by(company_id=c.id).all()
        if pcs:
            print(f"  - New PayCycle Table Entries: {len(pcs)}")
            for pc in pcs:
                print(f"    - ID: {pc.id}, Method: {pc.period_type}, Anchor Day: {pc.period_anchor_day}, Active: {pc.active}")
        else:
            print("  - No entries in 'pay_cycles' table.")

    # Check Clients
    clients = Client.query.all()
    for c in clients:
        if c.pay_cycle_start_day:
            print(f"Client: {c.name} (ID: {c.id}) - Start Day: {c.pay_cycle_start_day}")

    # Check Departments
    depts = Department.query.filter(Department.pay_cycle_start_day != None).all()
    for d in depts:
        print(f"Dept: {d.name} (ID: {d.id}) - Start Day: {d.pay_cycle_start_day}")

    print("\n--- Employee Sample ---")
    emp = Employee.query.first()
    if emp:
        print(f"Employee: {emp.first_name} (ID: {emp.id})")
        
        # Simulate service call
        try:
            from hrms_api.services.pay_cycle_service import get_pay_cycle_start_day, get_cycle_dates
            start_day = get_pay_cycle_start_day(emp.company_id, getattr(emp, 'client_id', None), getattr(emp, 'department_id', None))
            print(f"  - Resolved Start Day: {start_day}")
            
            # Check current month dates
            today = date.today()
            s, e = get_cycle_dates(today.year, today.month, start_day)
            print(f"  - Current Calculated Cycle: {s} to {e}")
        except Exception as e:
             print(f"Error calculating dates: {e}")
    else:
        print("No employees found.")
