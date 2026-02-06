import sys
import os
from datetime import date
from decimal import Decimal

# Add project root to path
sys.path.append(os.path.abspath("c:/Users/omkar/Desktop/HRMS/apps/backend"))

from hrms_api import create_app, db
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem, PayRunItemLine
from hrms_api.models.payroll.components import SalaryComponent
from hrms_api.models.employee import Employee
from hrms_api.models.master import Company, Department, Designation, Location, Grade, CostCenter
from hrms_api.models.employee_bank import EmployeeBankAccount
from hrms_api.services.payslip_service import PayslipService

def test_payslip_generation():
    app = create_app()
    with app.app_context():
        print("Setting up test data...")
        
        # 1. Ensure Company
        company = Company.query.filter_by(code="TEST_CO").first()
        if not company:
            company = Company(code="TEST_CO", name="Test Company")
            db.session.add(company)
            db.session.commit()
            
        # 2. Ensure Employee
        emp = Employee.query.filter_by(code="TEST_EMP").first()
        if not emp:
            emp = Employee(
                company_id=company.id,
                code="TEST_EMP",
                email="test@example.com",
                first_name="Test",
                last_name="User",
                employment_type="fulltime",
                status="active",
                doj=date(2023, 1, 1)
            )
            db.session.add(emp)
            db.session.commit()
            
        # 3. Ensure Bank
        bank = EmployeeBankAccount.query.filter_by(employee_id=emp.id).first()
        if not bank:
            bank = EmployeeBankAccount(
                employee_id=emp.id,
                bank_name="Test Bank",
                ifsc="TEST0001",
                account_number="1234567890",
                is_primary=True
            )
            db.session.add(bank)
            db.session.commit()
            
        # 4. Ensure Components
        comps = {
            "BASIC": ("Basic", "earning"),
            "HRA": ("HRA", "earning"),
            "PF_EMP": ("PF Employee", "deduction"),
            "PF_ER": ("PF Employer", "deduction"), # usually deduction type but employer contrib
            "PT": ("Professional Tax", "deduction")
        }
        comp_map = {}
        for code, (name, ctype) in comps.items():
            c = SalaryComponent.query.filter_by(code=code).first()
            if not c:
                c = SalaryComponent(code=code, name=name, type=ctype)
                db.session.add(c)
                db.session.commit()
            comp_map[code] = c
            
        # 5. Create PayRun
        run = PayRun(
            company_id=company.id,
            period_start=date(2025, 11, 1),
            period_end=date(2025, 11, 30),
            status="locked"
        )
        db.session.add(run)
        db.session.commit()
        
        # 6. Create Item
        item = PayRunItem(
            pay_run_id=run.id,
            employee_id=emp.id,
            gross=50000,
            net=45000,
            calc_meta={"days_worked": 30, "lop_days": 0}
        )
        db.session.add(item)
        db.session.commit()
        
        # 7. Create Lines
        lines = [
            (comp_map["BASIC"], 30000),
            (comp_map["HRA"], 20000),
            (comp_map["PF_EMP"], 1800),
            (comp_map["PT"], 200),
            (comp_map["PF_ER"], 1800)
        ]
        
        for comp, amt in lines:
            line = PayRunItemLine(
                item_id=item.id,
                component_id=comp.id,
                amount=amt
            )
            db.session.add(line)
        db.session.commit()
        
        print("Data setup complete. Testing service...")
        
        svc = PayslipService()
        dto = svc.build_payslip_dto(item)
        
        print("\n--- Payslip DTO ---")
        print(f"Employee: {dto['employee']['name']} ({dto['employee']['code']})")
        print(f"Net Pay: {dto['totals']['net_pay']}")
        print(f"Gross Pay: {dto['totals']['gross_pay']}")
        print(f"Earnings: {dto['earnings_summary']}")
        print(f"Deductions: {dto['deductions_summary']}")
        print(f"Employer Contrib: {dto['employer_contributions']}")
        
        # Basic assertions
        assert dto['totals']['gross_pay'] == 50000
        assert dto['earnings_summary']['basic'] == 30000
        assert dto['deductions_summary']['pf_employee'] == 1800
        assert dto['employer_contributions']['pf_employer'] == 1800
        
        print("\n--- HTML Generation ---")
        html = svc.render_payslip_html(dto)
        print(f"HTML generated, length: {len(html)}")
        if "Test User" in html and "30000" in html:
            print("HTML content verification passed.")
        else:
            print("HTML content verification FAILED.")
            
        print("\nTest Complete!")

if __name__ == "__main__":
    test_payslip_generation()
