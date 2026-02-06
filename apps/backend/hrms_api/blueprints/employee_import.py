from datetime import datetime
import pandas as pd
import random
from io import BytesIO
from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required
from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.master import Company, Department, Designation, Location
from hrms_api.models.client import Client
from hrms_api.models.user import User

print("Loading employee_import blueprint module...")
bp = Blueprint("employee_import", __name__, url_prefix="/api/v1/emp-import")

def _get_or_create(model, defaults=None, **kwargs):
    instance = model.query.filter_by(**kwargs).first()
    if instance:
        return instance
    
    params = dict(kwargs)
    if defaults:
        params.update(defaults)
        
    instance = model(**params)
    db.session.add(instance)
    db.session.flush() # Flush to get ID
    return instance

@bp.get("/template")
# @jwt_required()
def get_template():
    # Define columns
    columns = [
        "Employee Code", "First Name", "Last Name", "Email", "Phone", "Gender", "Date of Joining (YYYY-MM-DD)",
        "Company", "Client", "Department", "Designation", "Location",
        "Employment Type", "Manager Email",
        "Aadhar Number", "UAN", "PF Number", "ESIC Number",
        "Bank Name", "Account Number", "IFSC Code", "Payment Mode"
    ]
    
    df = pd.DataFrame(columns=columns)
    
    # Add a sample row
    sample = {
        "Employee Code": "EMP001", "First Name": "John", "Last Name": "Doe", "Email": "john.doe@example.com", "Phone": "9876543210", 
        "Gender": "Male", "Date of Joining (YYYY-MM-DD)": "2025-01-01",
        "Company": "Tech Corp", "Client": "Client A", "Department": "IT", "Designation": "Developer", "Location": "New York",
        "Employment Type": "fulltime", "Manager Email": "manager@example.com",
        "Aadhar Number": "123456789012", "UAN": "100200300400", "PF Number": "MH/PUN/1234567", "ESIC Number": "1234567890",
        "Bank Name": "HDFC Bank", "Account Number": "1234567890", "IFSC Code": "HDFC0001234", "Payment Mode": "bank_transfer"
    }
    df = pd.concat([df, pd.DataFrame([sample])], ignore_index=True)
    
    output = BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Employees')
        # Simple export without formatting to avoid engine specific issues
        pass
            
    output.seek(0)
    
    return send_file(
        output, 
        mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", 
        as_attachment=True, 
        download_name="employee_import_template.xlsx"
    )

@bp.post("/upload")
@jwt_required()
def upload_employees():
    if 'file' not in request.files:
        return jsonify({"success": False, "message": "No file uploaded"}), 400
        
    file = request.files['file']
    if not file.filename.endswith(('.xls', '.xlsx')):
        return jsonify({"success": False, "message": "Invalid file format. Please upload Excel file."}), 400
        
    try:
        df = pd.read_excel(file)
        
        created_count = 0
        updated_count = 0
        errors = []
        
        # Strip whitespace from column names
        df.columns = df.columns.str.strip()
        
        
        with open("import_debug.log", "a") as log:
            log.write(f"\n--- Import Started at {datetime.now()} ---\n")
            
        for index, row in df.iterrows():
            try:
                # Basic Validation
                email = str(row.get("Email", "")).strip()
                
                with open("import_debug.log", "a") as log:
                    log.write(f"Processing Row {index}, Email: {email}\n")
                
                if not email or email == "nan":
                    continue # Skip empty rows
                
                first_name = row.get("First Name", "")
                last_name = row.get("Last Name", "")
                
                # Get employee code first for duplicate check
                emp_code = str(row.get("Employee Code", "")).strip()
                if emp_code == "nan" or emp_code == "":
                    emp_code = None
                
                # Check existence by email OR by employee code (both are unique)
                employee = Employee.query.filter_by(email=email).first()
                
                # Also check by employee code if provided (for same company)
                company_name = str(row.get("Company", "")).strip()
                company = None
                if company_name and company_name != "nan":
                    company = Company.query.filter_by(name=company_name).first()
                
                if not employee and emp_code and company:
                    # Check if employee with this code already exists in the same company
                    employee = Employee.query.filter_by(code=emp_code, company_id=company.id).first()
                    if employee:
                        with open("import_debug.log", "a") as log:
                            log.write(f"  Found existing employee by code {emp_code} in company {company_name}\n")
                
                is_new = False
                if not employee:
                    employee = Employee(email=email)
                    is_new = True
                
                employee.first_name = first_name
                employee.last_name = last_name
                employee.phone = str(row.get("Phone", "")).replace(".0", "")
                employee.gender = str(row.get("Gender", "")).lower()
                
                # Employee Code (Use from Excel if provided, else auto-generate)
                if emp_code:
                    employee.code = emp_code
                elif not employee.code:
                    employee.code = f"EMP-{int(datetime.utcnow().timestamp())}-{random.randint(1000,9999)}"
                
                # Parse Date of Joining
                doj_raw = row.get("Date of Joining (YYYY-MM-DD)")
                if pd.notna(doj_raw):
                    try:
                        employee.doj = pd.to_datetime(doj_raw).date()
                    except Exception as e:
                        with open("import_debug.log", "a") as log:
                            log.write(f"  DOJ parse error: {e}\n")
                
                # Masters Creation Logic - reuse company_name and company from earlier check
                if company_name and company_name != "nan":
                    # Create company if it doesn't exist
                    if not company:
                        defaults = {"code": f"CMP-{int(datetime.utcnow().timestamp())}-{random.randint(100,999)}"}
                        company = _get_or_create(Company, defaults=defaults, name=company_name)
                    employee.company_id = company.id
                    
                    # Logic for Client (Needs Company)
                    client_name = str(row.get("Client", "")).strip()
                    if client_name and client_name != "nan":
                        defaults = {"code": f"CLI-{int(datetime.utcnow().timestamp())}-{random.randint(100,999)}"}
                        client = _get_or_create(Client, defaults=defaults, name=client_name, company_id=company.id)
                        employee.client_id = client.id
                        
                    # Logic for Department (Needs Company + Client)
                    dept_name = str(row.get("Department", "")).strip()
                    if dept_name and dept_name != "nan":
                        # Simplification: Create under the company/client found above
                        department = Department.query.filter_by(name=dept_name, company_id=company.id).first()
                        if not department:
                            department = Department(name=dept_name, company_id=company.id)
                            # Link to client if exists
                            if employee.client_id:
                                department.client_id = employee.client_id
                            db.session.add(department)
                            db.session.flush()
                        employee.department_id = department.id
                        
                        # Logic for Designation (Needs Department)
                        desig_name = str(row.get("Designation", "")).strip()
                        if desig_name and desig_name != "nan":
                            designation = Designation.query.filter_by(name=desig_name, department_id=department.id).first()
                            if not designation:
                                designation = Designation(name=desig_name, department_id=department.id)
                                db.session.add(designation)
                                db.session.flush()
                            employee.designation_id = designation.id

                # Location
                loc_name = str(row.get("Location", "")).strip()
                if loc_name and loc_name != "nan":
                    location = Location.query.filter_by(name=loc_name).first()
                    if not location:
                        location = Location(name=loc_name)
                        if employee.company_id:
                            location.company_id = employee.company_id
                        db.session.add(location)
                        db.session.flush()
                    employee.location_id = location.id

                # Manager Lookup
                manager_email = str(row.get("Manager Email", "")).strip()
                if manager_email and manager_email != "nan":
                    manager = Employee.query.filter_by(email=manager_email).first()
                    if manager:
                        employee.manager_id = manager.id

                # Other fields
                et = str(row.get("Employment Type", "")).lower()
                if et in ["fulltime", "parttime", "contract", "intern"]:
                    employee.employment_type = et
                
                # Statutory - properly clean values
                def clean_value(val):
                    """Clean a value - remove .0 suffix and handle nan"""
                    s = str(val).strip().replace(".0", "")
                    return s if s and s.lower() != "nan" else None
                
                aadhar = clean_value(row.get("Aadhar Number", ""))
                if aadhar:
                    employee.aadhar_number = aadhar
                    
                uan = clean_value(row.get("UAN", ""))
                if uan:
                    employee.uan = uan
                    
                pf = clean_value(row.get("PF Number", ""))
                if pf:
                    employee.pf_number = pf
                    
                esi = clean_value(row.get("ESIC Number", ""))
                if esi:
                    employee.esi_number = esi
                
                # Bank details
                bank = clean_value(row.get("Bank Name", ""))
                if bank:
                    employee.bank_name = bank
                    
                acc = clean_value(row.get("Account Number", ""))
                if acc:
                    employee.bank_account_no = acc
                    
                ifsc = clean_value(row.get("IFSC Code", ""))
                if ifsc:
                    employee.ifsc_code = ifsc
                # Normalize payment_mode
                pm_raw = str(row.get("Payment Mode", "")).lower().strip().replace(" ", "_")
                # Map ONLINE to bank_transfer
                if pm_raw == "online":
                    pm_raw = "bank_transfer"
                if pm_raw in ["bank_transfer", "cash", "cheque"]:
                    employee.payment_mode = pm_raw
                else:
                    employee.payment_mode = "bank_transfer"  # Default fallback

                # User Account & Auth Link
                if is_new:
                    # Create User for login (since Employee model doesn't store password)
                    user = User.query.filter_by(email=email).first()
                    if not user:
                        full_name = f"{first_name} {last_name}".strip() or email.split('@')[0]
                        user = User(
                            email=email,
                            full_name=full_name,
                            status="active"
                        )
                        user.set_password("welcome123")
                        db.session.add(user)
                        db.session.flush() # Flush to get ID
                    
                    employee.user_id = user.id
                    employee.status = "active"
                    db.session.add(employee)
                    created_count += 1
                else:
                    # If updating existing employee, check if user link is missing
                    if not employee.user_id:
                        user = User.query.filter_by(email=email).first()
                        if user:
                            employee.user_id = user.id
                    
                    updated_count += 1
                    
            except Exception as e:
                with open("import_debug.log", "a") as log:
                    log.write(f"ERROR Row {index}: {e}\n")
                errors.append(f"Row {index + 2}: {str(e)}")
                
        db.session.commit()
        print(f"DEBUG: Commit complete. Errors: {errors}", flush=True)

        return jsonify({
            "success": True,
            "message": f"Processed {created_count + updated_count} records. Created: {created_count}, Updated: {updated_count}",
            "errors": errors
        })
        
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to process file: {str(e)}"}), 500
