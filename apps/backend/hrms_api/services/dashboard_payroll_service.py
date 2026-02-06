from datetime import date, datetime, timedelta
from sqlalchemy import func, desc
from hrms_api.extensions import db
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.models.payroll.compliance_models import PfContribution, EsicContribution, PtContribution
from hrms_api.models.payroll.payslip import Payslip

def get_payroll_summary(company_id: int, year: int = None, month: int = None):
    if not year or not month:
        today = date.today()
        year = today.year
        month = today.month
        
    # 1. Current Pay Run
    pay_run = PayRun.query.filter_by(
        company_id=company_id,
        year=year,
        month=month
    ).first()
    
    run_data = None
    if pay_run:
        # Aggregate totals
        totals = db.session.query(
            func.count(PayRunItem.id).label('count'),
            func.sum(PayRunItem.gross).label('total_gross'),
            func.sum(PayRunItem.net).label('total_net')
        ).filter(PayRunItem.pay_run_id == pay_run.id).first()
        
        run_data = {
            "id": pay_run.id,
            "year": pay_run.year,
            "month": pay_run.month,
            "run_name": pay_run.run_name,
            "status": pay_run.status,
            "calculated_at": pay_run.calculated_at.isoformat() if pay_run.calculated_at else None,
            "approved_at": pay_run.approved_at.isoformat() if pay_run.approved_at else None,
            "locked_at": pay_run.locked_at.isoformat() if pay_run.locked_at else None,
            "employee_count": totals.count or 0,
            "total_gross": float(totals.total_gross or 0),
            "total_net": float(totals.total_net or 0)
        }
        
    # 2. Statutory Summary (if run exists)
    stat_summary = {
        "pf": {"employee_total": 0, "employer_total": 0},
        "esic": {"employee_total": 0, "employer_total": 0},
        "pt": {"total": 0}
    }
    
    if pay_run:
        pf = db.session.query(
            func.sum(PfContribution.employee_contrib),
            func.sum(PfContribution.employer_contrib_epf + PfContribution.employer_contrib_eps)
        ).filter(PfContribution.pay_run_id == pay_run.id).first()
        
        if pf:
            stat_summary["pf"]["employee_total"] = float(pf[0] or 0)
            stat_summary["pf"]["employer_total"] = float(pf[1] or 0)
            
        esic = db.session.query(
            func.sum(EsicContribution.employee_contrib),
            func.sum(EsicContribution.employer_contrib)
        ).filter(EsicContribution.pay_run_id == pay_run.id).first()
        
        if esic:
            stat_summary["esic"]["employee_total"] = float(esic[0] or 0)
            stat_summary["esic"]["employer_total"] = float(esic[1] or 0)
            
        pt = db.session.query(func.sum(PtContribution.tax_amount))\
            .filter(PtContribution.pay_run_id == pay_run.id).scalar()
        stat_summary["pt"]["total"] = float(pt or 0)
        
    # 3. Payslip Status
    payslip_gen = 0
    if pay_run:
        payslip_gen = Payslip.query.filter_by(
            company_id=company_id,
            year=year,
            month=month
        ).count()
        
    payslip_status = {
        "generated": payslip_gen,
        "not_generated": (run_data["employee_count"] - payslip_gen) if run_data else 0
    }
    
    return {
        "current_pay_run": run_data,
        "statutory_summary": stat_summary,
        "payslip_status": payslip_status
    }

def get_payroll_trend(company_id: int, months_back: int = 6):
    # Fetch last N PayRuns
    runs = PayRun.query.filter_by(company_id=company_id)\
        .order_by(PayRun.year.desc(), PayRun.month.desc())\
        .limit(months_back).all()
        
    # Reverse to show chronological
    runs.reverse()
    
    gross_series = []
    net_series = []
    
    for r in runs:
        # Need to aggregate items for each run
        totals = db.session.query(
            func.sum(PayRunItem.gross),
            func.sum(PayRunItem.net)
        ).filter(PayRunItem.pay_run_id == r.id).first()
        
        gross_series.append({
            "month": r.month,
            "year": r.year,
            "value": float(totals[0] or 0)
        })
        net_series.append({
            "month": r.month,
            "year": r.year,
            "value": float(totals[1] or 0)
        })
        
    return {
        "series": [
            {"metric": "total_gross", "data": gross_series},
            {"metric": "total_net", "data": net_series}
        ]
    }
