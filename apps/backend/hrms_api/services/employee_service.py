from datetime import datetime
from sqlalchemy import select
from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.master import Company, Location, Department, Designation, Grade, CostCenter
from hrms_api.models.client import Client
from hrms_api.models.user import User
from hrms_api.models.security import Role, UserRole
from hrms_api.models.employee_bank import EmployeeBankAccount
from hrms_api.services.leave_policy_service import ensure_balances_for_company_year

def _parse_date(val):
    if not val: return None
    if isinstance(val, (date,)): return val
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%Y/%m/%d"):
        try: return datetime.strptime(val, fmt).date()
        except Exception: pass
    return None

def _attach_employee_role_if_user_exists(emp: Employee, role_code: str = "employee", replace: bool = False, password: str = None):
    # (Same logic as in employees.py)
    user = None
    uid = getattr(emp, "user_id", None)
    if uid:
        user = db.session.get(User, uid)
    
    if user is None and emp.email:
        user = db.session.scalar(select(User).where(User.email == emp.email.lower()))
        
    if user is None and emp.email:
        try:
            full_name = f"{emp.first_name} {emp.last_name or ''}".strip()
            user = User(email=emp.email.lower(), full_name=full_name, status='active')
            user.set_password(password or "Welcome@123")
            db.session.add(user)
            db.session.flush() 
        except Exception:
            pass
            
    if user and password:
        user.set_password(password)

    if user:
        if not emp.user_id:
            emp.user_id = user.id
            db.session.add(emp)
            
        _ensure_user_has_role(user.id, role_code, replace=replace)

def _ensure_user_has_role(user_id: int, role_code: str = "employee", replace: bool = False) -> bool:
    role = db.session.scalar(select(Role).where(Role.code == role_code))
    if not role: return False
    
    if replace:
        existing_role_ids = db.session.scalars(select(UserRole.role_id).where(UserRole.user_id == user_id)).all()
        if len(existing_role_ids) == 1 and existing_role_ids[0] == role.id:
            return False 
        db.session.query(UserRole).filter(UserRole.user_id == user_id).delete()
        db.session.add(UserRole(user_id=user_id, role_id=role.id))
        return True

    exists = db.session.scalar(select(UserRole).where(UserRole.user_id == user_id, UserRole.role_id == role.id))
    if exists: return False
    db.session.add(UserRole(user_id=user_id, role_id=role.id))
    return True

def create_new_employee(data):
    """
    Centralized logic to create a new employee.
    """
    def _as_int(val, name):
        if not val: return None
        try: return int(val)
        except: raise ValueError(f"{name} must be integer")

    # 1. Parsing & Validation
    cid  = _as_int(data.get("company_id"),    "company_id")
    lid  = _as_int(data.get("location_id"),   "location_id")
    did  = _as_int(data.get("department_id"), "department_id")
    dsid = _as_int(data.get("designation_id"),"designation_id")
    gid  = _as_int(data.get("grade_id"),      "grade_id")
    ccid = _as_int(data.get("cost_center_id"),"cost_center_id")
    clid = _as_int(data.get("client_id"),     "client_id")
    mid  = _as_int(data.get("manager_id"),    "manager_id")

    code  = (data.get("code") or "").strip()
    email = (data.get("email") or "").strip().lower()
    first = (data.get("first_name") or "").strip()

    if not code:
        import time
        code = f"EMP-{int(time.time())}"

    if not (email and first and cid):
        raise ValueError("company_id, first_name, email are required")

    # FK Checks
    if not Company.query.get(cid): raise ValueError("Invalid company_id")
    # (Add other FK checks here if strictness required, skipping for brevity but recommended)

    # Uniques
    if Employee.query.filter_by(company_id=cid, code=code).first():
        raise ValueError("Employee code already exists for this company")
    if Employee.query.filter_by(email=email).first():
        raise ValueError("Email already exists")
    
    aadhar = (data.get("aadhar_number") or "").strip()
    if aadhar and Employee.query.filter_by(aadhar_number=aadhar).first():
        raise ValueError("Aadhar number already exists")

    # 2. Create Employee
    from datetime import date
    
    # helper for date parsing
    def parse_dt(x):
        if not x: return None
        # if string
        if isinstance(x, str):
            for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%Y/%m/%d"):
                try: return datetime.strptime(x, fmt).date()
                except: pass
        return x

    x = Employee(
        company_id=cid,
        location_id=lid,
        department_id=did,
        designation_id=dsid,
        grade_id=gid,
        cost_center_id=ccid,
        client_id=clid,
        manager_id=mid,
        code=code,
        email=email,
        first_name=first,
        last_name=(data.get("last_name") or "").strip() or None,
        phone=(data.get("phone") or "").strip() or None,
        employment_type=(data.get("employment_type") or "fulltime").lower(),
        status=(data.get("status") or "active").lower(),
        doj=parse_dt(data.get("doj")),
        dol=parse_dt(data.get("dol")),
        pan=(data.get("pan") or "").strip() or None,
        uan=(data.get("uan") or "").strip() or None,
        pf_number=(data.get("pf_number") or "").strip() or None,
        esi_number=(data.get("esi_number") or "").strip() or None,
        payment_mode=(data.get("payment_mode") or "bank_transfer").lower(),
        aadhar_number=aadhar or None,
        bank_name=(data.get("bank_name") or "").strip() or None,
        bank_account_no=(data.get("bank_account_no") or "").strip() or None,
        ifsc_code=(data.get("ifsc_code") or "").strip() or None,
    )

    db.session.add(x)
    db.session.flush()

    # 3. Bank Account
    if x.bank_account_no and x.ifsc_code and x.bank_name:
        db.session.add(EmployeeBankAccount(
            employee_id=x.id,
            bank_name=x.bank_name,
            ifsc=x.ifsc_code,
            account_number=x.bank_account_no,
            is_primary=True
        ))

    # 4. User & Role
    req_role = (data.get("role") or "employee").strip().lower()
    req_pass = (data.get("password") or "").strip() or None
    _attach_employee_role_if_user_exists(x, role_code=req_role, password=req_pass)

    db.session.commit()

    # 5. Leave Balances
    try:
        ensure_balances_for_company_year(
            company_id=x.company_id,
            year=datetime.utcnow().year,
            employee_ids=[x.id]
        )
    except:
        pass

    return x
