"""
Seed script to import employees and attendance from Excel sheet.
Creates missing departments/designations automatically.
Seeds attendance for past 3 months with some imagined data.
"""
import pandas as pd
from datetime import datetime, date, timedelta
import random
import sys
import os

# Add parent dir to path for imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from hrms_api.wsgi import app
from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.master import Department, Designation, Company
from hrms_api.models.client import Client
from hrms_api.models.attendance_punch import AttendancePunch

# Configuration
EXCEL_PATH = r"C:\Users\omkar\Desktop\HRMS\apps\11.XYZ Attendance Aug 2025.xlsx"
COMPANY_NAME = "XYZ Corp"
CLIENT_NAME = "XYZ Client"
COMPANY_CODE = "XYZ"

def get_or_create_company():
    """Get or create the company."""
    company = Company.query.filter_by(name=COMPANY_NAME).first()
    if not company:
        company = Company(name=COMPANY_NAME, code=COMPANY_CODE, is_active=True)
        db.session.add(company)
        db.session.commit()
        print(f"Created company: {COMPANY_NAME}")
    return company

def get_or_create_client(company):
    """Get or create the client."""
    client = Client.query.filter_by(name=CLIENT_NAME, company_id=company.id).first()
    if not client:
        client = Client(name=CLIENT_NAME, company_id=company.id, is_active=True)
        db.session.add(client)
        db.session.commit()
        print(f"Created client: {CLIENT_NAME}")
    return client

def get_or_create_department(name, company_id, client_id=None):
    """Get or create a department by name."""
    if not name or pd.isna(name):
        return None
    name = str(name).strip()
    if not name:
        return None
    
    dept = Department.query.filter_by(name=name, company_id=company_id).first()
    if not dept:
        dept = Department(name=name, company_id=company_id, client_id=client_id, is_active=True)
        db.session.add(dept)
        db.session.commit()
        print(f"Created department: {name}")
    return dept

def get_or_create_designation(name, department_id, client_id=None):
    """Get or create a designation by name."""
    if not name or pd.isna(name) or not department_id:
        return None
    name = str(name).strip()
    if not name:
        return None
    
    desig = Designation.query.filter_by(name=name, department_id=department_id).first()
    if not desig:
        desig = Designation(name=name, department_id=department_id, client_id=client_id, is_active=True)
        db.session.add(desig)
        db.session.commit()
        print(f"Created designation: {name}")
    return desig

def create_attendance_punches(employee, company, present_dates):
    """Create attendance punch records for given dates."""
    created = 0
    for d in present_dates:
        # Check if punch already exists
        existing = AttendancePunch.query.filter_by(
            employee_id=employee.id,
            ts=datetime.combine(d, datetime.min.time().replace(hour=9))
        ).first()
        
        if not existing:
            # Create IN punch at 9 AM
            punch_in = AttendancePunch(
                company_id=company.id,
                employee_id=employee.id,
                ts=datetime.combine(d, datetime.min.time().replace(hour=9)),
                direction="in",
                method="excel",
                note="Seeded from Excel"
            )
            db.session.add(punch_in)
            
            # Create OUT punch at 6 PM
            punch_out = AttendancePunch(
                company_id=company.id,
                employee_id=employee.id,
                ts=datetime.combine(d, datetime.min.time().replace(hour=18)),
                direction="out",
                method="excel",
                note="Seeded from Excel"
            )
            db.session.add(punch_out)
            created += 1
    
    return created

def generate_random_attendance(start_date, end_date, attendance_rate=0.85):
    """Generate random attendance dates with given rate."""
    present_dates = []
    current = start_date
    while current <= end_date:
        # Skip Sundays (weekday 6)
        if current.weekday() != 6:
            if random.random() < attendance_rate:
                present_dates.append(current)
        current += timedelta(days=1)
    return present_dates

def main():
    with app.app_context():
        print("=" * 60)
        print("Starting Employee and Attendance Seeding")
        print("=" * 60)
        
        # Read Excel
        print(f"\nReading Excel: {EXCEL_PATH}")
        df = pd.read_excel(EXCEL_PATH, header=None)
        
        # Get headers from row 2
        headers = df.iloc[2].tolist()
        
        # Get date columns (columns 19 onwards until we hit non-date)
        date_columns = []
        for i in range(19, len(headers)):
            val = headers[i]
            if pd.notna(val) and isinstance(val, (datetime, pd.Timestamp)):
                date_columns.append((i, pd.to_datetime(val).date()))
        
        print(f"Found {len(date_columns)} date columns")
        
        # Get or create company and client
        company = get_or_create_company()
        client = get_or_create_client(company)
        
        # Create a default department for employees without one
        default_dept = get_or_create_department("Operations", company.id, client.id)
        
        # Process employee rows (starting from row 4, index 4)
        employees_created = 0
        employees_updated = 0
        attendance_created = 0
        
        for idx in range(4, len(df)):
            row = df.iloc[idx]
            
            # Skip if no employee code
            emp_code = row.iloc[1]
            if pd.isna(emp_code):
                continue
            
            emp_code = str(int(emp_code)) if isinstance(emp_code, float) else str(emp_code)
            emp_name = str(row.iloc[2]) if pd.notna(row.iloc[2]) else ""
            designation_name = str(row.iloc[8]) if pd.notna(row.iloc[8]) else None
            department_name = str(row.iloc[15]) if pd.notna(row.iloc[15]) else None
            
            if not emp_name:
                continue
            
            # Get or create department
            if department_name:
                dept = get_or_create_department(department_name, company.id, client.id)
            else:
                dept = default_dept
            
            # Get or create designation (needs department first)
            desig = None
            if designation_name and dept:
                desig = get_or_create_designation(designation_name, dept.id, client.id)
            
            # Parse name into first/last
            name_parts = emp_name.split()
            first_name = name_parts[0] if len(name_parts) > 0 else emp_name
            last_name = " ".join(name_parts[1:]) if len(name_parts) > 1 else ""
            
            # Check if employee exists
            employee = Employee.query.filter_by(code=emp_code).first()
            
            try:
                if not employee:
                    # Generate email from emp_code
                    emp_email = f"{emp_code.lower()}@xyz.com"
                    
                    employee = Employee(
                        code=emp_code,
                        first_name=first_name,
                        last_name=last_name,
                        email=emp_email,
                        company_id=company.id,
                        client_id=client.id,
                        department_id=dept.id if dept else None,
                        designation_id=desig.id if desig else None
                    )
                    db.session.add(employee)
                    db.session.commit()
                    employees_created += 1
                    print(f"Created employee: {emp_code} - {emp_name}")
                else:
                    # Update if needed
                    if dept and not employee.department_id:
                        employee.department_id = dept.id
                    if desig and not employee.designation_id:
                        employee.designation_id = desig.id
                    if not employee.client_id:
                        employee.client_id = client.id
                    db.session.commit()
                    employees_updated += 1
                
                # Process attendance from Excel
                present_dates_excel = []
                for col_idx, dt in date_columns:
                    val = row.iloc[col_idx]
                    if pd.notna(val) and str(val).strip().upper() == 'P':
                        present_dates_excel.append(dt)
                
                # Create attendance for Excel dates
                count = create_attendance_punches(employee, company, present_dates_excel)
                attendance_created += count
                
                # Generate attendance for past 3 months (imaginary)
                # Month 1: Oct 2025 (3 months back)
                month1_start = date(2025, 10, 1)
                month1_end = date(2025, 10, 31)
                past_dates_1 = generate_random_attendance(month1_start, month1_end, 0.88)
                count1 = create_attendance_punches(employee, company, past_dates_1)
                
                # Month 2: Nov 2025 (2 months back)
                month2_start = date(2025, 11, 1)
                month2_end = date(2025, 11, 30)
                past_dates_2 = generate_random_attendance(month2_start, month2_end, 0.85)
                count2 = create_attendance_punches(employee, company, past_dates_2)
                
                # Month 3: Dec 2025 (1 month back)
                month3_start = date(2025, 12, 1)
                month3_end = date(2025, 12, 31)
                past_dates_3 = generate_random_attendance(month3_start, month3_end, 0.82)
                count3 = create_attendance_punches(employee, company, past_dates_3)
                
                attendance_created += count1 + count2 + count3
                
                # Commit attendance in batches
                if idx % 10 == 0:
                    db.session.commit()
                    
            except Exception as e:
                db.session.rollback()
                print(f"Error processing employee {emp_code}: {e}")
                continue
        
        # Final commit
        db.session.commit()
        
        print("\n" + "=" * 60)
        print("Seeding Complete!")
        print("=" * 60)
        print(f"Employees created: {employees_created}")
        print(f"Employees updated: {employees_updated}")
        print(f"Attendance punches created: {attendance_created}")
        print(f"Company: {company.name} (ID: {company.id})")
        print(f"Client: {client.name} (ID: {client.id})")

if __name__ == "__main__":
    main()
