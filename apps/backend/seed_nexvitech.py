import sys
import os
import pandas as pd
import random
from datetime import date, datetime, timedelta
from decimal import Decimal
from sqlalchemy import func

# Add path to find hrms_api
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), 'hrms_api')))
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.master import Company, Location, Department, Designation, Grade
from hrms_api.models.employee import Employee
from hrms_api.models.user import User
from hrms_api.models.security import UserRole, Role
from hrms_api.models.leave import LeaveType, LeavePolicy, EmployeeLeaveBalance
from hrms_api.models.attendance_punch import AttendancePunch
from hrms_api.models.attendance_rollup import AttendanceRollup
from hrms_api.models.payroll.components import SalaryComponent, EmployeeSalary
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem, PayRunItemLine
from hrms_api.models.payroll.cycle import PayCycle
from hrms_api.models.payroll.compliance_models import PfConfig, EsicConfig, PtConfig
from hrms_api.services.leave_policy_service import ensure_balances_for_company_year
from hrms_api.services.pay_run_service import create_pay_run, calculate_pay_run_items, approve_pay_run, lock_pay_run
from hrms_api.services.compliance_service import generate_compliances_for_pay_run
from hrms_api.services.payslip_service import PayslipService

app = create_app()

DATA_DIR = "data/nexvitech"
ATTENDANCE_FILE = os.path.join(DATA_DIR, "11.XYZ Attendance Aug 2025.xlsx")
COMPLIANCE_FILE = os.path.join(DATA_DIR, "6.NEXVITECH COMPLIANCE WORKING SEPT-2025.xlsx")

def get_or_create(model, **kwargs):
    instance = model.query.filter_by(**kwargs).first()
    if instance:
        return instance
    instance = model(**kwargs)
    db.session.add(instance)
    db.session.flush()
    return instance

def seed_nexvitech():
    with app.app_context():
        print("Starting NexviTech Seeding...")
        
        # 1. Company
        company = get_or_create(Company, code="NEXVI", name="NexviTech")
        company.is_active = True
        company.default_country = "IN"
        company.default_state = "MH"
        db.session.commit()
        print(f"Company: {company.name} ({company.id})")
        
        # 2. Read Attendance Excel
        if not os.path.exists(ATTENDANCE_FILE):
            print(f"Error: {ATTENDANCE_FILE} not found.")
            return
            
        df_att = pd.read_excel(ATTENDANCE_FILE)
        # Normalize columns
        df_att.columns = [str(c).strip() for c in df_att.columns]
        
        # 3. Masters (Location, Dept, Desig, Grade)
        loc_map = {}
        dept_map = {}
        desig_map = {}
        grade_map = {}
        
        # Locations
        if "Location" in df_att.columns:
            for loc_name in df_att["Location"].unique():
                if pd.isna(loc_name): continue
                l = get_or_create(Location, company_id=company.id, name=str(loc_name))
                loc_map[str(loc_name)] = l
        
        # Departments
        if "Department" in df_att.columns:
            for dept_name in df_att["Department"].unique():
                if pd.isna(dept_name): continue
                d = get_or_create(Department, company_id=company.id, name=str(dept_name))
                dept_map[str(dept_name)] = d
                
        # Designations (Link to first dept found or generic)
        # In this model, Designation is linked to Department. 
        # We will try to link to the department in the row.
        
        # Grades
        if "Grade" in df_att.columns:
            for grade_name in df_att["Grade"].unique():
                if pd.isna(grade_name): continue
                g = get_or_create(Grade, name=str(grade_name)) # Grade is global in this system? Or company specific? Model check: Grade has no company_id usually.
                grade_map[str(grade_name)] = g
                
        db.session.commit()
        
        # 4. Employees & Users
        print("Seeding Employees...")
        role_emp = Role.query.filter_by(code="employee").first()
        role_hr = Role.query.filter_by(code="hr_admin").first() # Assuming hr_admin exists
        
        employees = []
        
        for idx, row in df_att.iterrows():
            emp_code = str(row.get("Emp Code", f"NEX-{1000+idx}"))
            name = row.get("Name", "Unknown")
            if " " in name:
                fname, lname = name.split(" ", 1)
            else:
                fname, lname = name, ""
                
            dept_name = str(row.get("Department"))
            desig_name = str(row.get("Designation"))
            loc_name = str(row.get("Location"))
            grade_name = str(row.get("Grade"))
            email = row.get("Email")
            
            # Resolve IDs
            dept = dept_map.get(dept_name)
            loc = loc_map.get(loc_name)
            grade = grade_map.get(grade_name)
            
            # Designation
            desig = None
            if dept and desig_name and desig_name != "nan":
                desig = Designation.query.filter_by(department_id=dept.id, name=desig_name).first()
                if not desig:
                    desig = Designation(department_id=dept.id, name=desig_name)
                    db.session.add(desig)
                    db.session.flush()
            
            # Create User
            if not email or str(email) == "nan":
                email = f"{fname.lower()}.{lname.lower() if lname else 'user'}@nexvitech.in"
                
            user = User.query.filter_by(email=email).first()
            if not user:
                user = User(email=email, full_name=name, status="active")
                user.set_password("Welcome123")
                db.session.add(user)
                db.session.flush()
                
                # Role
                r = role_hr if idx == 0 else role_emp # First user is HR
                if r:
                    if not UserRole.query.filter_by(user_id=user.id, role_id=r.id).first():
                        db.session.add(UserRole(user_id=user.id, role_id=r.id))
            
            # Create Employee
            emp = Employee.query.filter_by(company_id=company.id, code=emp_code).first()
            if not emp:
                emp = Employee(
                    company_id=company.id,
                    code=emp_code,
                    first_name=fname,
                    last_name=lname,
                    email=email,
                    user_id=user.id,
                    department_id=dept.id if dept else None,
                    designation_id=desig.id if desig else None,
                    location_id=loc.id if loc else None,
                    grade_id=grade.id if grade else None,
                    doj=date(2025, 1, 1),
                    status="active",
                    employment_type="fulltime"
                )
                db.session.add(emp)
                db.session.flush()
            
            employees.append(emp)
            
            # 5. Attendance (Aug 2025)
            # Columns 1..31
            for d in range(1, 32):
                col = str(d)
                if col in row:
                    status = str(row[col]).upper().strip()
                    if status == "nan": continue
                    
                    dt = date(2025, 8, d)
                    
                    # If P -> Present (IN/OUT)
                    # If WO -> Weekly Off
                    # If A -> Absent
                    
                    if status == "P":
                        # Create Punches
                        # Check if exists
                        exists = AttendancePunch.query.filter(
                            AttendancePunch.employee_id == emp.id,
                            func.date(AttendancePunch.ts) == dt
                        ).first()
                        
                        if not exists:
                            in_time = datetime.combine(dt, datetime.min.time().replace(hour=9, minute=0))
                            out_time = datetime.combine(dt, datetime.min.time().replace(hour=18, minute=0))
                            db.session.add(AttendancePunch(employee_id=emp.id, ts=in_time, direction="IN", method="excel"))
                            db.session.add(AttendancePunch(employee_id=emp.id, ts=out_time, direction="OUT", method="excel"))
                            
        db.session.commit()
        print(f"Seeded {len(employees)} employees and attendance.")
        
        # 6. Compliance
        print("Seeding Compliance...")
        # PF
        pf_conf = PfConfig.query.filter_by(company_id=company.id).first()
        if not pf_conf:
            pf_conf = PfConfig(
                company_id=company.id,
                employee_rate=12.00,
                employer_rate_epf=3.67,
                employer_rate_eps=8.33,
                wage_ceiling=15000.00,
                base_wage_components=["BASIC", "DA"]
            )
            db.session.add(pf_conf)
            
        # ESIC
        esic_conf = EsicConfig.query.filter_by(company_id=company.id).first()
        if not esic_conf:
            esic_conf = EsicConfig(
                company_id=company.id,
                employee_rate=0.75,
                employer_rate=3.25,
                wage_ceiling=21000.00,
                base_wage_components=["GROSS"]
            )
            db.session.add(esic_conf)
            
        # PT
        pt_conf = PtConfig.query.filter_by(company_id=company.id).first()
        if not pt_conf:
            pt_conf = PtConfig(
                company_id=company.id,
                # code="PT_NEX_MH_25", # Not in model
                state_code="MH", # Model has state_code
                # effective_from=date(2025, 4, 1), # Not in model
                slabs_json=[ # Model has slabs_json, not value
                        {"min": 0, "max": 7500, "amount": 0},
                        {"min": 7501, "max": 10000, "amount": 175},
                        {"min": 10001, "max": 999999, "amount": 200}
                ]
            )
            db.session.add(pt_conf)
        db.session.commit()
        
        # 7. Salary Components & Structure
        # Ensure components exist
        comps = [
            ("BASIC", "Basic Salary", "earning"),
            ("HRA", "House Rent Allowance", "earning"),
            ("PF_EMP", "PF Employee", "deduction"),
            ("PT", "Professional Tax", "deduction"),
            ("ESI_EMP", "ESIC Employee", "deduction")
        ]
        comp_objs = {}
        for c, n, t in comps:
            obj = SalaryComponent.query.filter_by(code=c).first()
            if not obj:
                obj = SalaryComponent(code=c, name=n, type=t)
                db.session.add(obj)
                db.session.flush()
            comp_objs[c] = obj
            
        # Assign dummy salary structure to all employees
        for emp in employees:
            # Check if salary exists
            if not EmployeeSalary.query.filter_by(employee_id=emp.id).first():
                basic = Decimal(20000)
                hra = Decimal(10000)
                # Add
                db.session.add(EmployeeSalary(employee_id=emp.id, component_id=comp_objs["BASIC"].id, amount=basic))
                db.session.add(EmployeeSalary(employee_id=emp.id, component_id=comp_objs["HRA"].id, amount=hra))
                # Stat components usually auto-calculated but we might need 0 entries or flags? 
                # System calculates them based on config, but usually we don't add them to EmployeeSalary unless they are overrides.
                # But for PayRunItemLine generation, we might need them.
                # Let's assume the PayRun logic handles statutory calculation separately or we add them here.
                # For now, just Basic + HRA.
        db.session.commit()

        # 8. Pay Cycle
        pc = PayCycle.query.filter_by(company_id=company.id, code="NEX_M").first()
        if not pc:
            pc = PayCycle(
                company_id=company.id,
                name="NexviTech Monthly",
                code="NEX_M",
                period_type="monthly",
                period_anchor_day=1,
                payday_rule={"type": "end_of_month"},
                timezone="Asia/Kolkata",
                active=True
            )
            db.session.add(pc)
            db.session.commit()
            
        # 9. Pay Runs (Aug, Sept)
        for month in [8, 9]:
            start_date = date(2025, month, 1)
            # End date
            if month == 8: end_date = date(2025, 8, 31)
            else: end_date = date(2025, 9, 30)
            
            print(f"Processing PayRun for {start_date.strftime('%B %Y')}...")
            
            # Check if exists
            pr = PayRun.query.filter_by(company_id=company.id, period_start=start_date).first()
            if not pr:
                # Create
                pr = create_pay_run(
                    company_id=company.id, 
                    year=start_date.year, 
                    month=start_date.month, 
                    pay_cycle_id=pc.id, 
                    run_name=None, 
                    current_user_id=1
                )
                db.session.commit()
                
                # Calculate
                calculate_pay_run_items(pr.id, current_user_id=1)
                db.session.commit()
                
                # Approve
                approve_pay_run(pr.id, current_user_id=1)
                db.session.commit()
                
                # Lock
                lock_pay_run(pr.id, current_user_id=1)
                db.session.commit()
                
                # Generate Payslips
                PayslipService().generate_payslips_for_pay_run(pr.id, current_user_id=1)
                
                # Generate Compliance
                generate_compliances_for_pay_run(pr.id, current_user_id=1)
                db.session.commit()
                print(f"PayRun {pr.id} completed.")
            else:
                print("PayRun already exists.")

        # 10. Leave
        # Types
        cl = get_or_create(LeaveType, company_id=company.id, code="CL", name="Casual Leave", is_paid=True)
        sl = get_or_create(LeaveType, company_id=company.id, code="SL", name="Sick Leave", is_paid=True)
        pl = get_or_create(LeaveType, company_id=company.id, code="PL", name="Privilege Leave", is_paid=True)
        
        # Policies
        for lt, ent in [(cl, 12), (sl, 8), (pl, 18)]:
            pol = LeavePolicy.query.filter_by(company_id=company.id, leave_type_id=lt.id, year=2025).first()
            if not pol:
                pol = LeavePolicy(
                    company_id=company.id,
                    leave_type_id=lt.id,
                    year=2025,
                    entitlement_per_year=ent,
                    accrual_pattern="annual_fixed"
                )
                db.session.add(pol)
        db.session.commit()
        
        # Sync Balances
        ensure_balances_for_company_year(company.id, 2025)
        print("Leave Balances Synced.")
        
        print("NexviTech Seeding Completed Successfully!")

if __name__ == "__main__":
    seed_nexvitech()
