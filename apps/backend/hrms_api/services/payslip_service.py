from dataclasses import dataclass, asdict
from decimal import Decimal
from typing import List, Dict, Any, Optional
from datetime import datetime
from sqlalchemy.orm import joinedload
from sqlalchemy import extract

from hrms_api.extensions import db
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.models.payroll.payslip import Payslip
from hrms_api.models.payroll.compliance_models import PfContribution, EsicContribution, PtContribution
from hrms_api.models.employee import Employee
from hrms_api.models.employee_bank import EmployeeBankAccount
from hrms_api.models.master import Company, Department, Designation, Location, Grade, CostCenter
from hrms_api.services.notification_service import create_notification

@dataclass
class PayslipComponent:
    code: str
    name: str
    amount: Decimal

@dataclass
class PayslipDTO:
    company: Dict[str, Any]
    employee: Dict[str, Any]
    run: Dict[str, Any]
    attendance: Dict[str, Any]
    earnings: List[PayslipComponent]
    earnings_summary: Dict[str, Any]
    deductions: List[PayslipComponent]
    deductions_summary: Dict[str, Any]
    employer_contributions: Dict[str, Any]
    totals: Dict[str, Any]
    ytd: Optional[Dict[str, Any]] = None

EARNING_COMPONENT_CODES = {"BASIC", "HRA", "SPL_ALLOW", "SPECIAL"}
PF_EMP_CODES = {"PF_EMP"}
ESI_EMP_CODES = {"ESI_EMP"}
PT_CODES = {"PT", "PT_MH"}
LWF_EMP_CODES = {"LWF", "LWF_EMP"}
PF_ER_CODES = {"PF_ER", "PF_ER_EPF", "PF_ER_EPS"}
ESI_ER_CODES = {"ESI_ER"}
LWF_ER_CODES = {"LWF_ER"}

class PayslipService:
    
    def generate_payslips_for_pay_run(self, pay_run_id: int, current_user_id: int, force: bool = False) -> dict:
        """
        Generates Payslip snapshots for all items in a PayRun.
        """
        pay_run = PayRun.query.get(pay_run_id)
        if not pay_run:
            raise ValueError("PayRun not found")
            
        # Ensure PayRun is locked (or at least approved, but spec says locked recommended)
        if pay_run.status != 'locked':
            # We can allow 'approved' too if needed, but 'locked' is safer.
            # Let's stick to 'locked' as per spec recommendation.
            if pay_run.status != 'approved': # Allow approved for testing flexibility? Spec said "locked or at least approved".
                 raise ValueError(f"PayRun must be locked or approved to generate payslips (current: {pay_run.status})")

        items = PayRunItem.query.filter_by(pay_run_id=pay_run_id).options(
            joinedload(PayRunItem.employee).joinedload(Employee.department),
            joinedload(PayRunItem.employee).joinedload(Employee.designation),
            joinedload(PayRunItem.employee).joinedload(Employee.location)
        ).all()
        
        created_count = 0
        updated_count = 0
        skipped_count = 0
        
        for item in items:
            existing = Payslip.query.filter_by(pay_run_id=pay_run_id, pay_run_item_id=item.id).first()
            
            if existing:
                if existing.status == 'final' and not force:
                    skipped_count += 1
                    continue
                # Update existing
                self._update_payslip_from_item(existing, item, pay_run, current_user_id)
                updated_count += 1
            else:
                # Create new
                new_payslip = Payslip()
                self._update_payslip_from_item(new_payslip, item, pay_run, current_user_id)
                db.session.add(new_payslip)
                created_count += 1
                
                # Notify Employee
                create_notification(
                    employee_id=item.employee_id,
                    title="Payslip Generated",
                    body=f"Your payslip for {pay_run.period_start.strftime('%B %Y')} is now available.",
                    category="payslip",
                    type="info",
                    data={"payslip_id": new_payslip.id, "year": pay_run.period_start.year, "month": pay_run.period_start.month}
                )
                
        db.session.commit()
        
        return {
            "pay_run_id": pay_run_id,
            "payslips_created": created_count,
            "payslips_updated": updated_count,
            "payslips_skipped": skipped_count
        }

    def _update_payslip_from_item(self, payslip: Payslip, item: PayRunItem, run: PayRun, user_id: int):
        emp = item.employee
        
        # 1. Basic Links & Period
        payslip.pay_run_id = run.id
        payslip.pay_run_item_id = item.id
        payslip.company_id = run.company_id
        payslip.employee_id = emp.id
        payslip.year = run.period_start.year
        payslip.month = run.period_start.month
        
        # 2. Employee Snapshot
        payslip.employee_code = emp.code
        payslip.employee_name = f"{emp.first_name} {emp.last_name or ''}".strip()
        payslip.department_name = emp.department.name if emp.department else None
        payslip.designation_name = emp.designation.name if emp.designation else None
        payslip.location_name = emp.location.name if emp.location else None
        
        # 3. Financials from PayRunItem
        payslip.gross_earnings = item.gross
        payslip.net_pay = item.net
        # total_deductions = gross - net (approx, or calculate from components)
        # Better to calculate from components to be precise
        
        # 4. Parse Components
        comps = item.components_json or [] # List of {code, name, amount, type}
        earnings = []
        deductions = []
        total_ded = Decimal(0)
        
        for c in comps:
            amt = Decimal(str(c.get('amount', 0)))
            entry = {
                "code": c.get('code'),
                "name": c.get('name'),
                "amount": float(amt)
            }
            ctype = c.get('type')
            
            if ctype == 'earning':
                earnings.append(entry)
            elif ctype == 'deduction':
                deductions.append(entry)
                total_ded += amt
                
        payslip.earnings_json = earnings
        payslip.deductions_json = deductions
        payslip.total_deductions = total_ded
        
        # 5. Base Details
        meta = item.calc_meta or {}
        payslip.paid_days = float(meta.get('days_worked', 0)) # Assuming days_worked = paid_days roughly
        payslip.lop_days = float(meta.get('lop_days', 0))
        # ctc?
        
        # 6. Compliance Contributions (Fetch from tables)
        # PfContribution
        pf = PfContribution.query.filter_by(pay_run_id=run.id, employee_id=emp.id).first()
        if pf:
            payslip.pf_employee_contrib = pf.employee_contrib
            payslip.pf_employer_contrib = pf.employer_contrib_epf + pf.employer_contrib_eps
            
        # EsicContribution
        esic = EsicContribution.query.filter_by(pay_run_id=run.id, employee_id=emp.id).first()
        if esic:
            payslip.esic_employee_contrib = esic.employee_contrib
            payslip.esic_employer_contrib = esic.employer_contrib
            
        # PtContribution
        pt = PtContribution.query.filter_by(pay_run_id=run.id, employee_id=emp.id).first()
        if pt:
            payslip.pt_tax = pt.tax_amount
            
        # 7. Meta
        payslip.status = 'draft' # Initially draft, maybe 'final' if run is locked?
        # If run is locked, payslips should be final?
        # Let's set to final if run is locked.
        if run.status == 'locked':
            payslip.status = 'final'
            
        payslip.generated_at = datetime.utcnow()
        payslip.generated_by = user_id

    def list_payslips_for_pay_run(self, pay_run_id: int, page: int = 1, limit: int = 50, filters: dict = None):
        q = Payslip.query.filter_by(pay_run_id=pay_run_id)
        
        if filters:
            if filters.get('employee_id'):
                q = q.filter(Payslip.employee_id == filters['employee_id'])
            if filters.get('search'):
                s = f"%{filters['search']}%"
                q = q.filter(
                    (Payslip.employee_name.ilike(s)) | 
                    (Payslip.employee_code.ilike(s))
                )
                
        return q.paginate(page=page, per_page=limit, error_out=False)

    def list_payslips_generic(self, page: int = 1, limit: int = 20, filters: dict = None):
        """
        List payslips with generic filters.
        """
        q = Payslip.query
        
        if filters:
            if filters.get('company_id'):
                q = q.filter(Payslip.company_id == filters['company_id'])
            if filters.get('year'):
                q = q.filter(Payslip.year == filters['year'])
            if filters.get('month'):
                q = q.filter(Payslip.month == filters['month'])
            if filters.get('employee_id'):
                q = q.filter(Payslip.employee_id == filters['employee_id'])
                
        # Order by latest
        q = q.order_by(Payslip.year.desc(), Payslip.month.desc(), Payslip.employee_id.asc())
        
        return q.paginate(page=page, per_page=limit, error_out=False)

    def get_payslip_for_employee_month(self, company_id: int, employee_id: int, year: int, month: int) -> Optional[Payslip]:
        return Payslip.query.filter_by(
            company_id=company_id,
            employee_id=employee_id,
            year=year,
            month=month
        ).first()

    def build_payslip_dto(self, payslip: Payslip) -> dict:
        """
        Constructs the Payslip DTO from a Payslip snapshot.
        """
        # Reconstruct DTO from snapshot data
        # This is slightly different from previous build_payslip_dto which used PayRunItem
        
        # Convert JSON lists to objects
        earnings = [PayslipComponent(code=e['code'], name=e['name'], amount=Decimal(str(e['amount']))) for e in payslip.earnings_json]
        deductions = [PayslipComponent(code=d['code'], name=d['name'], amount=Decimal(str(d['amount']))) for d in payslip.deductions_json]
        
        # Summaries
        gross_earnings = Decimal(str(payslip.gross_earnings))
        total_deductions = Decimal(str(payslip.total_deductions))
        net_pay = Decimal(str(payslip.net_pay))
        
        pf_emp = Decimal(str(payslip.pf_employee_contrib or 0))
        esic_emp = Decimal(str(payslip.esic_employee_contrib or 0))
        pt = Decimal(str(payslip.pt_tax or 0))
        
        # Employer
        pf_er = Decimal(str(payslip.pf_employer_contrib or 0))
        esic_er = Decimal(str(payslip.esic_employer_contrib or 0))
        
        dto = PayslipDTO(
            company={
                "id": payslip.company_id,
                # We might need to fetch company name if not stored in payslip (it's not)
                # But we have company_id.
                # For now, let's fetch company or assume caller has it?
                # Let's fetch it briefly or just ID.
                "id": payslip.company_id
            },
            employee={
                "id": payslip.employee_id,
                "code": payslip.employee_code,
                "name": payslip.employee_name,
                "department": payslip.department_name,
                "designation": payslip.designation_name,
                "location": payslip.location_name,
                # "bank_account": ... (not in snapshot, fetch if needed or skip)
            },
            run={
                "pay_run_id": payslip.pay_run_id,
                "year": payslip.year,
                "month": payslip.month,
                "status": payslip.status
            },
            attendance={
                "paid_days": payslip.paid_days,
                "lop_days": payslip.lop_days,
                "working_days": payslip.paid_days + payslip.lop_days,
                "ot_hours": next((c.get('units', 0) for c in payslip.earnings_json if c.get('code') == 'OT'), 0)
            },
            earnings=earnings,
            earnings_summary={
                "gross_earnings": gross_earnings
            },
            deductions=deductions,
            deductions_summary={
                "pf_employee": pf_emp,
                "esic_employee": esic_emp,
                "professional_tax": pt,
                "total_deductions": total_deductions
            },
            employer_contributions={
                "pf_employer": pf_er,
                "esic_employer": esic_er
            },
            totals={
                "gross_pay": gross_earnings,
                "net_pay": net_pay
            }
        )
        return asdict(dto)

    def render_payslip_html(self, dto: dict) -> str:
        from flask import render_template
        return render_template("payroll/payslip.html", payslip=dto)
