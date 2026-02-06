from datetime import date, timedelta
from typing import Tuple, Optional
from hrms_api.extensions import db
from hrms_api.models.master import Company, Department
from hrms_api.models.client import Client

def get_pay_cycle_start_day(company_id: int, client_id: Optional[int] = None, department_id: Optional[int] = None) -> int:
    """
    Determine the pay cycle starting day based on hierarchy:
    Department PayCycle > Client PayCycle > Company PayCycle > 
    (Legacy) Department > Client > Company > Default (1)
    """
    from hrms_api.models.payroll.cycle import PayCycle
    
    # helper to check PayCycle table
    def _check_pc_table(scope_company, scope_client=None, scope_dept=None):
        q = PayCycle.query.filter_by(company_id=scope_company, active=True)
        if scope_dept:
             q = q.filter_by(department_id=scope_dept)
        elif scope_client:
             q = q.filter_by(client_id=scope_client)
        else:
             # Company-wide: ensure no specific client/dept is set
             q = q.filter(PayCycle.department_id.is_(None), PayCycle.client_id.is_(None))
             
        # Order by priority usually? or just take first
        pc = q.order_by(PayCycle.id.desc()).first()
        if pc and pc.period_anchor_day:
            return pc.period_anchor_day
        return None

    # 1. Check PayCycle Table (New Config)
    # A. Department Level
    if department_id:
        day = _check_pc_table(company_id, scope_dept=department_id)
        if day: return day
        
    # B. Client Level
    if client_id:
        day = _check_pc_table(company_id, scope_client=client_id)
        if day: return day
        
    # C. Company Level
    day = _check_pc_table(company_id)
    if day: return day

    # --- FALLBACK TO LEGACY COLUMNS ---
    
    # 1. Check Department
    if department_id:
        dept = Department.query.get(department_id)
        if dept and dept.pay_cycle_start_day:
            return dept.pay_cycle_start_day
            
    # 2. Check Client (if linked)
    if client_id:
        client = Client.query.get(client_id)
        if client and client.pay_cycle_start_day:
            return client.pay_cycle_start_day
            
    # 3. Check Company
    company = Company.query.get(company_id)
    if company and company.pay_cycle_start_day:
        return company.pay_cycle_start_day
        
    # 4. Default
    return 1

def get_cycle_dates(year: int, month: int, start_day: int) -> Tuple[date, date]:
    """
    Calculate the start and end dates for a specific billing month (year, month).
    
    If start_day == 1:
        Returns standard month (1st to last day).
        Example: year=2025, month=12, start_day=1 -> 2025-12-01 to 2025-12-31
        
    If start_day > 1 (e.g., 26):
        Returns split month (prev month start_day to curr month start_day - 1).
        Example: year=2025, month=12, start_day=26 -> 2025-11-26 to 2025-12-25
    """
    import calendar

    if start_day == 1:
        month_start = date(year, month, 1)
        # Last day of month
        last_day = calendar.monthrange(year, month)[1]
        month_end = date(year, month, last_day)
        return month_start, month_end
        
    else:
        # Split cycle logic
        # Cycle for "December" (month=12) with start=26 means it ENDS in Dec.
        # So it starts in Nov.
        
        # End Date: year, month, start_day - 1
        # Start Date: prev_month, start_day
        
        # 1. Determine Start Date (Previous Month)
        if month == 1:
            prev_year = year - 1
            prev_month = 12
        else:
            prev_year = year
            prev_month = month - 1
            
        last_day_prev = calendar.monthrange(prev_year, prev_month)[1]
        safe_start_day = min(start_day, last_day_prev)
        date_start = date(prev_year, prev_month, safe_start_day)
        
        # 2. Determine End Date (Current Month)
        last_day_curr = calendar.monthrange(year, month)[1]
        target_end_day = start_day - 1
        safe_end_day = min(target_end_day, last_day_curr)
        date_end = date(year, month, safe_end_day)
        
        return date_start, date_end
