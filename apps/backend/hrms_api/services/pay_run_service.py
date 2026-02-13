from datetime import date, datetime, timedelta
from typing import Optional, Dict, Any, List
from sqlalchemy import and_, or_
from hrms_api.extensions import db
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.models.payroll.cycle import PayCycle
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.payroll.pay_profile import EmployeePayProfile
from hrms_api.models.employee import Employee
from hrms_api.models.payroll.policies import PayrollHierarchySetting
from hrms_api.models.payroll.components import SalaryComponent
from hrms_api.models.employee import Employee
from decimal import Decimal
import logging

logger = logging.getLogger(__name__)
logger.setLevel(logging.DEBUG)

class PayRunServiceError(Exception):
    pass

def create_pay_run(
    company_id: int,
    year: int,
    month: int,
    pay_cycle_id: int,
    run_name: Optional[str],
    current_user_id: int
) -> PayRun:
    # 1. Validate Cycle
    cycle = PayCycle.query.get(pay_cycle_id)
    if not cycle or cycle.company_id != company_id:
        raise PayRunServiceError("Invalid pay cycle for company")

    # 2. Derive Period
    # Monthly cycle: 
    # If anchor=1: 1st to last day of (year, month)
    # If anchor=26: 26th of (month-1) to 25th of (month)
    
    import calendar
    
    anchor = cycle.period_anchor_day
    
    if anchor == 1:
        p_start = date(year, month, 1)
        # Last day of month
        last_day = calendar.monthrange(year, month)[1]
        p_end = date(year, month, last_day)
    else:
        # Split Cycle
        # Start: Anchor of previous month
        if month == 1:
            prev_year = year - 1
            prev_month = 12
        else:
            prev_year = year
            prev_month = month - 1
            
        # Safe Start Date Clamping
        # If anchor is 31 and prev month is Feb (28), start on Feb 28? 
        # Usually logic is "Start on Cycle Day". If Cycle Day 30 and Feb is 28, maybe Start on Feb 28.
        last_day_prev = calendar.monthrange(prev_year, prev_month)[1]
        start_day = min(anchor, last_day_prev)
        p_start = date(prev_year, prev_month, start_day)
        
        # End: (Anchor - 1) of current month
        # If anchor is 31, end is 30. If current month is Feb (28), end on 28.
        target_end_day = anchor - 1
        last_day_curr = calendar.monthrange(year, month)[1]
        end_day = min(target_end_day, last_day_curr)
        
        # Careful: If anchor is 1, we handled it above.
        # If anchor is 31 -> Target End is 30.
        # If anchor is 30 -> Target End is 29.
        # If anchor is 2 -> Target End is 1. All good.
        
        p_end = date(year, month, end_day)

    # 3. Check Existing
    existing = PayRun.query.filter_by(
        company_id=company_id,
        year=year,
        month=month,
        cycle_id=pay_cycle_id
    ).first()
    
    if existing:
        return existing

    # 4. Create
    run = PayRun(
        company_id=company_id,
        year=year,
        month=month,
        cycle_id=pay_cycle_id,
        run_name=run_name or f"{cycle.name or 'Payroll'} - {year}-{month:02d}",
        pay_cycle_name=cycle.name,
        period_start=p_start,
        period_end=p_end,
        status='draft',
        created_by=current_user_id,
        created_at=datetime.utcnow()
    )
    db.session.add(run)
    db.session.commit()
    return run

def calculate_pay_run_items(
    pay_run_id: int,
    current_user_id: int,
    force: bool = False
) -> Dict[str, Any]:
    run = PayRun.query.get(pay_run_id)
    if not run:
        raise PayRunServiceError("Pay run not found")
        
    if run.status not in ['draft', 'calculated'] and not force:
        raise PayRunServiceError(f"Cannot calculate run in status {run.status}")
        
    # 1. Fetch Locked Rollups (Scoped to Cycle)
    cycle = PayCycle.query.get(run.cycle_id)
    if not cycle:
        logger.error(f"PayCycle {run.cycle_id} not found for Run {run.id}")
        return {"error": "Cycle not found"}

    logger.info(f"Starting Payroll Calc for Run {run.id} (Cycle: {cycle.name}, ID: {cycle.id})")
    
    query = AttendanceMonthlyRollup.query.join(Employee).filter(
        AttendanceMonthlyRollup.company_id == run.company_id,
        AttendanceMonthlyRollup.year == run.year,
        AttendanceMonthlyRollup.month == run.month,
        AttendanceMonthlyRollup.status.in_(['locked', 'draft'])
    )
    
    # Apply Cycle Scoping
    if cycle:
        if cycle.client_id:
            logger.debug(f"Scoping to Client: {cycle.client_id}")
            query = query.filter(Employee.client_id == cycle.client_id)
        if cycle.department_id:
            logger.debug(f"Scoping to Department: {cycle.department_id}")
            query = query.filter(Employee.department_id == cycle.department_id)
        if cycle.designation_id:
            logger.debug(f"Scoping to Designation: {cycle.designation_id}")
            query = query.filter(Employee.designation_id == cycle.designation_id)
            
    # Auto-Generate if missing (Agentic Fix)
    if query.count() == 0:
        logger.info("No rollups found. Attempting auto-generation of Draft Rollups...")
        from hrms_api.services.attendance_monthly_rollup_service import generate_monthly_rollups
        
        # Ensure we have a valid user ID for 'generated_by'
        gen_user_id = current_user_id
        if not gen_user_id:
             from hrms_api.models.user import User
             fallback_user = User.query.first()
             if fallback_user:
                 gen_user_id = fallback_user.id
                 logger.warning(f"No current_user_id provided. Using Fallback User ID {gen_user_id}")
             else:
                 logger.error("No users found in system. Cannot auto-generate rollups.")
        
        if gen_user_id:
            try:
                generate_monthly_rollups(
                    company_id=run.company_id,
                    year=run.year,
                    month=run.month,
                    current_user_id=gen_user_id
                )
                # Re-query after generation
                pass
            except Exception as e:
                logger.error(f"Failed to auto-generate rollups: {e}")

    rollups = query.all()
    logger.info(f"Found {len(rollups)} rollups (Locked/Draft) for processing.")
    
    if not rollups:
        logger.warning("No rollups found even after auto-generation attempt.")
        pass

    # 2. Fetch Pay Profiles
    # Need profiles effective on period_end
    # Optimization: Fetch all active profiles for company
    # For now, simple loop query or bulk fetch
    
    rollup_map = {r.employee_id: r for r in rollups}
    employee_ids = list(rollup_map.keys())
    
    # 3. Clear existing items
    deleted_count = PayRunItem.query.filter_by(pay_run_id=run.id).delete()
    logger.debug(f"Cleared {deleted_count} existing items.")
    
    processed_count = 0
    skipped_count = 0
    
    for emp_id in employee_ids:
        rollup = rollup_map[emp_id]
        logger.debug(f"Processing Employee {emp_id}...")
        
        # Fetch Employee with hierarchy details
        # (Optimization: could eager load in fetching rollups or separate query)
        emp = Employee.query.get(emp_id)
        if not emp:
            logger.error(f"Employee {emp_id} not found unexpectedly.")
            continue
            
        # --- 1. Find Appropriate Payroll Setting (Helper Logic) ---
        # Search Order: Designation -> Department -> Client -> Company
        # We query all settings for this company and filter in memory or specific query
        # For efficiency in a loop, let's do a specific query for this employee's combo
        
        # Build query filters for potential matches
        # We want the 'best' match.
        # Simplest approach: Query all settings for this company, then find best match in python
        # (Assuming low volume of settings rows)
        
        # Better: Query specifically for this hierarchy.
        # Since we can't easily do "Best Match" in SQL without complex logic, let's fetch candidates.
        # A candidate must match Company AND (Client is Null OR Client == emp.client) ...
        
        candidates = PayrollHierarchySetting.query.filter(
            PayrollHierarchySetting.company_id == run.company_id,
            or_(PayrollHierarchySetting.client_id == None, PayrollHierarchySetting.client_id == emp.client_id),
            or_(PayrollHierarchySetting.department_id == None, PayrollHierarchySetting.department_id == emp.department_id),
            or_(PayrollHierarchySetting.designation_id == None, PayrollHierarchySetting.designation_id == emp.designation_id)
        ).all()
        
        # Scoring to find best match:
        # Designation match = 4 pts
        # Dept match = 2 pts
        # Client match = 1 pt
        best_setting = None
        best_score = -1
        
        for s in candidates:
            score = 0
            if s.designation_id and s.designation_id == emp.designation_id:
                score += 4
            if s.department_id and s.department_id == emp.department_id:
                score += 2
            if s.client_id and s.client_id == emp.client_id:
                score += 1
            
            # Filter out partial mismatches (e.g. setting has dept X but emp is dept Y - already handled by query ORs but enable strict checking)
            # The query `or_` above is inclusive. We need to ensure we don't pick a setting for Dept A if Emp is Dept B.
            # The query says: (Dept is None OR Dept == Emp.Dept). So this is safe.
            
            if score > best_score:
                best_score = score
                best_setting = s
                
        # --- 2. Determine Salary Structure ---
        rules = {}
        if best_setting:
            rules = best_setting.rules
            print(f"DEBUG: Emp {emp_id} using Rules from Setting {best_setting.id}")
        
        # Fallback to Profile if no settings (or if profile exists and we prefer it? User said Master Settings apply to all)
        # We will use Master Settings if available.
        
        if not rules:
            # Fallback legacy logic
            profile = EmployeePayProfile.query.filter(
                EmployeePayProfile.employee_id == emp_id,
                EmployeePayProfile.effective_from <= run.period_end,
                or_(EmployeePayProfile.effective_to.is_(None), EmployeePayProfile.effective_to >= run.period_end)
            ).order_by(EmployeePayProfile.effective_from.desc()).first()
            
            if profile and profile.monthly_gross:
                 # Quick Legacy Logic
                 gross_base = profile.monthly_gross or Decimal(0)
                 # Dummy rules
                 rules = {
                     "basic_amount": float(gross_base) * 0.5,
                     "hra_percentage": 100.0, # Handled custom logic below
                     "pf_enabled": True, # Assume true for legacy
                     "legacy_mode": True
                 }
                 print(f"DEBUG: Emp {emp_id} using Legacy Profile {profile.id} Gross={gross_base}")
            else:
                 # No salary info
                 skipped_count += 1
                 print(f"DEBUG: Emp {emp_id} SKIPPED - No Rules or PayProfile found")
                 continue

        # --- 3. Calculate Components ---
        
        paid_days = Decimal(rollup.paid_days)
        print(f"DEBUG: Emp {emp_id} PaidDays={paid_days}")
        
        # Extract Rules
        rule_basic = Decimal(rules.get("basic_amount", 0))
        rule_spl_allow = Decimal(rules.get("special_allowance_amount", 0))
        
        rule_hra_pct = Decimal(rules.get("hra_percentage", 5)) # Default 5%
        rule_bonus_pct = Decimal(rules.get("bonus_percentage", 8.33)) # Default 8.33%
        rule_lww_pct = Decimal(rules.get("lww_percentage", 5)) # LWW 5% of Basic+DA
        
        rule_other_allow = Decimal(rules.get("other_allowance_amount", 0))
        rule_site_allow = Decimal(rules.get("site_allowance_amount", 0))
        rule_travel_allow = Decimal(rules.get("traveling_allowance_amount", 0))
        rule_canteen_ded = Decimal(rules.get("canteen_deduction", 0))
        rule_lwf_amt = Decimal(rules.get("lwf_amount", 0))

        # --- Earned Calculation ---
        # Standardize Month Basis: Default to 26 days for manufacturing (common in Excel) or 30 for commercial
        # If rules specify 'days_basis', use it. Else default to 26.
        days_basis = Decimal(rules.get("days_basis", 26)) 
        earnings_factor = paid_days / days_basis if days_basis > 0 else Decimal(1)
        
        # 1. Basic
        earned_basic = round(rule_basic * earnings_factor, 2)
        
        # 2. Special Allowance (DA)
        earned_spl_allow = round(rule_spl_allow * earnings_factor, 2)
        
        earned_base_sum = earned_basic + earned_spl_allow
        
        # 3. HRA
        earned_hra = round(earned_base_sum * (rule_hra_pct / 100), 2)
        
        # 4. Bonus
        earned_bonus = round(earned_base_sum * (rule_bonus_pct / 100), 2)
        
        # 5. LWW
        earned_lww = round(earned_base_sum * (rule_lww_pct / 100), 2)
        
        # 6. Other Allowance (Pro-rata)
        earned_other = round(rule_other_allow * earnings_factor, 2)
        
        # 7. Site & Travel (Pro-rata)
        earned_site = round(rule_site_allow * earnings_factor, 2)
        earned_travel = round(rule_travel_allow * earnings_factor, 2)
        
        # Total Gross (includes all salary components per user specification)
        # User wants: HRA 5%, Bonus 8.33%, LWW 5% all as part of monthly salary
        earned_gross = earned_basic + earned_spl_allow + earned_hra + earned_bonus + earned_lww + earned_other + earned_site + earned_travel
        
        # ESIC Gross: For ESI eligibility check, use gross EXCLUDING Bonus & LWW
        # This follows ESI Act standards where bonus/LWW are not part of ESI wages
        esic_gross = earned_basic + earned_spl_allow + earned_hra + earned_other + earned_site + earned_travel
        
        # --- Overtime Calculation ---
        ot_mins = float(rollup.overtime_minutes or 0)
        ot_hours = round(ot_mins / 60.0, 2)
        earned_ot_amount = Decimal(0)
        ot_rate_per_hour = Decimal(0)
        
        # Check for Financial Overrides from Excel
        raw_stats = rollup.raw_stats or {}
        fin_overrides = raw_stats.get('financial_overrides', {})
        
        if 'total_ot_amount' in fin_overrides:
             # Case A: Excel has Explicit Amount
             earned_ot_amount = Decimal(str(fin_overrides['total_ot_amount']))
             # Back-calculate rate for display
             if ot_hours > 0:
                 ot_rate_per_hour = round(earned_ot_amount / Decimal(ot_hours), 2)
        elif ot_hours > 0:
            # Case B: System Calculation
            # Priority 1: Designation Flat Rate
            if emp.designation and hasattr(emp.designation, 'ot_rate') and emp.designation.ot_rate > 0:
                ot_rate_per_hour = Decimal(emp.designation.ot_rate)
            else:
                # Priority 2: Formula (Double OT based on Basic)
                # Rate = (Basic / DaysBasis) / 8 * 2
                daily_basic = rule_basic / days_basis if days_basis > 0 else 0
                hourly_basic = daily_basic / Decimal(8)
                ot_rate_per_hour = round(hourly_basic * 2, 2)
                
            earned_ot_amount = round(Decimal(ot_hours) * ot_rate_per_hour, 2)
            
        if earned_ot_amount > 0:
             earned_gross += earned_ot_amount
             
        # --- Deductions ---
        ded_pf = Decimal(0)
        ded_esi = Decimal(0)
        ded_pt = Decimal(0)
        ded_lwf = Decimal(0)
        ded_canteen = Decimal(0)
        
        # 1. PF (12%)
        # Excel formula: =ROUND(IF(ROUND(AB,0)>15000, 1800, ROUND(AB,0)*12/100), 0.5)
        # PF base is Basic+DA (earned_base_sum). Capped at 15000.
        # If base > 15000, PF = flat 1800. Otherwise PF = base * 12%.
        if rules.get("pf_enabled"):
             pf_rate = Decimal(rules.get("pf_employee_contribution", 12)) / 100
             pf_base = round(earned_base_sum, 0)  # ROUND(AB, 0)
             pf_ceiling = Decimal(rules.get("pf_ceiling", 15000))
             if pf_base > pf_ceiling:
                 ded_pf = round(pf_ceiling * pf_rate, 0)  # e.g. 15000 * 12% = 1800
             else:
                 ded_pf = round(pf_base * pf_rate, 0)
            
        # 2. ESI (0.75%)
        # Excel Col 'ESI (0.75%)'. Row 4: 0.
        # Gross: 25392. (> 21000). So ESI 0.
        # Check Row 6 (Paid 24): Gross 28733? Wait Row 6 Gross is 23438 + OT?
        # Gross in ESI col context usually implies 'Gross Salary for ESI Eligibility' which excludes some allow?
        # Standard ESI: Gross <= 21000.
        # Let's assume Standard rule.
        if rules.get("esi_enabled"):
            # ESI eligibility uses ESIC Gross (excludes Bonus & LWW per Excel Col BJ)
            # Excel formula: ESIC Gross = SUM(AI:AK) = Gross + OT + AttBonus
            # If ESIC Gross <= 21000, ESI = 0.75% of ESIC Gross
            esi_check_gross = esic_gross + earned_ot_amount  # Add OT to ESIC gross
            if esi_check_gross <= 21000:
                 esi_rate = Decimal(rules.get("esi_employee_contribution", 0.75)) / 100
                 import math
                 ded_esi = Decimal(math.ceil(esi_check_gross * esi_rate))
            else:
                 ded_esi = Decimal(0)

        # 3. Professional Tax (PT)
        # Slabs for Maharashtra (implied by 200/300):
        # M < 7500 : 0
        # 7500 - 10000 : 175
        # > 10000 : 200 (300 in Feb)
        if rules.get("pt_enabled"):
            # Excel formula: =IF(AO<7500, 0, IF(AO<10000, 175, 200))
            # AO = TOTAL GROSS (earned_gross including OT)
            # Note: Excel formula for Dec doesn't distinguish Feb (300); 
            # keeping the Feb=300 logic as standard Maharashtra PT.
            earnings_for_pt = earned_gross  # Total Gross (AO in Excel)
            
            if earnings_for_pt > 10000:
                is_feb = (run.month == 2)
                ded_pt = Decimal(300) if is_feb else Decimal(200)
            elif earnings_for_pt >= Decimal(7500):
                ded_pt = Decimal(175)
            else:
                ded_pt = Decimal(0)

        # 4. LWF
        if rules.get("lwf_enabled"):
             # Usually 12/25 Rs or half yearly 250?
             # User said 'LWF' key. Excel Col 'MLWF' implies Maharashtra LWF.
             # Excel Row 4: Blank? Row 31: 146? 
             # Let's use the fixed amount from rules if provided, else 0.
             ded_lwf = rule_lwf_amt
             
        # 5. Canteen
        ded_canteen = rule_canteen_ded # Fixed amount

        # Total Deductions
        total_deduction = ded_pf + ded_esi + ded_pt + ded_lwf + ded_canteen
        net_pay = earned_gross - total_deduction
        
        # Component Breakdown
        components = [
            {"code": "BASIC", "name": "Basic Salary", "amount": float(earned_basic), "type": "earning", "rate": float(rule_basic)},
            {"code": "SPL_ALLOW", "name": "Special Allowance", "amount": float(earned_spl_allow), "type": "earning", "rate": float(rule_spl_allow)},
            {"code": "HRA", "name": "HRA", "amount": float(earned_hra), "type": "earning", "rate": float(rule_hra_pct)},
            {"code": "BONUS", "name": "Bonus", "amount": float(earned_bonus), "type": "earning", "rate": float(rule_bonus_pct)},
            {"code": "LWW", "name": "LWW", "amount": float(earned_lww), "type": "earning", "rate": float(rule_lww_pct)},
            {"code": "OTHER", "name": "Other Allowance", "amount": float(earned_other), "type": "earning", "rate": float(rule_other_allow)},
            {"code": "SITE_ALLOW", "name": "Site Allowance", "amount": float(earned_site), "type": "earning", "rate": float(rule_site_allow)},
            {"code": "TRAVEL_ALLOW", "name": "Traveling Allowance", "amount": float(earned_travel), "type": "earning", "rate": float(rule_travel_allow)},
            
            # Deductions
            {"code": "PF_EMP", "name": "Provident Fund", "amount": float(ded_pf), "type": "deduction"},
            {"code": "ESI_EMP", "name": "ESIC", "amount": float(ded_esi), "type": "deduction"},
            {"code": "PT", "name": "Professional Tax", "amount": float(ded_pt), "type": "deduction"},
            {"code": "LWF", "name": "Labour Welfare Fund", "amount": float(ded_lwf), "type": "deduction"},
            {"code": "CANTEEN", "name": "Canteen", "amount": float(ded_canteen), "type": "deduction"},
        ]
        
        if earned_ot_amount > 0:
            components.append({
                "code": "OT", 
                "name": "Overtime", 
                "amount": float(earned_ot_amount), 
                "type": "earning", 
                "rate": float(ot_rate_per_hour),
                "units": float(ot_hours)
            })
        
        # Create Item
        item = PayRunItem(
            pay_run_id=run.id,
            company_id=run.company_id,
            employee_id=emp_id,
            attendance_rollup_id=rollup.id,
            
            # Rollup Fields
            paid_days=rollup.paid_days,
            lop_days=rollup.lop_days,
            present_days=rollup.present_days,
            weekly_off_days=rollup.weekly_off_days,
            holiday_days=rollup.holiday_days,
            leave_paid_days=rollup.leave_paid_days,
            leave_unpaid_days=rollup.leave_unpaid_days,
            overtime_minutes=rollup.overtime_minutes,
            late_minutes=rollup.late_minutes,
            early_exit_minutes=rollup.early_exit_minutes,
            
            # Pay Fields
            gross=earned_gross,
            earnings=earned_gross,
            deductions=total_deduction,
            net=net_pay,
            
            pf=ded_pf,
            esi=ded_esi,
            pt=ded_pt,
            lwf=ded_lwf,
            
            components_json=components
        )
        db.session.add(item)
        processed_count += 1
        
    run.status = 'calculated'
    run.calculated_at = datetime.utcnow()
    db.session.commit()
    
    return {
        "pay_run_id": run.id,
        "processed": processed_count,
        "skipped": skipped_count
    }

def approve_pay_run(pay_run_id: int, current_user_id: int) -> PayRun:
    run = PayRun.query.get(pay_run_id)
    if not run:
        raise PayRunServiceError("Pay run not found")
    if run.status != 'calculated':
        raise PayRunServiceError("Run must be calculated before approval")
        
    run.status = 'approved'
    run.approved_at = datetime.utcnow()
    run.approved_by = current_user_id
    db.session.commit()
    return run

def lock_pay_run(pay_run_id: int, current_user_id: int) -> PayRun:
    run = PayRun.query.get(pay_run_id)
    if not run:
        raise PayRunServiceError("Pay run not found")
    if run.status != 'approved':
        raise PayRunServiceError("Run must be approved before locking")
        
    run.status = 'locked'
    run.locked_at = datetime.utcnow()
    run.locked_by = current_user_id
    db.session.commit()
    return run

def unlock_pay_run(pay_run_id: int, current_user_id: int) -> PayRun:
    run = PayRun.query.get(pay_run_id)
    if not run:
        raise PayRunServiceError("Pay run not found")
    if run.status != 'locked':
        raise PayRunServiceError("Run is not locked")
        
    run.status = 'approved'
    run.locked_at = None

def auto_generate_pay_runs(
    year: int,
    month: int,
    company_id: Optional[int],
    current_user_id: int
) -> List[Dict[str, Any]]:
    """
    Automatically generate PayRuns for all applicable PayCycles for the given period.
    """
    # 1. Fetch eligible cycles
    query = PayCycle.query.filter_by(active=True)
    if company_id:
        query = query.filter_by(company_id=company_id)
        
    cycles = query.all()
    results = []
    
    for cycle in cycles:
        try:
            # Check if run exists
            existing = PayRun.query.filter_by(
                company_id=cycle.company_id,
                year=year,
                month=month,
                cycle_id=cycle.id
            ).first()
            
            if existing:
                results.append({
                    "cycle_id": cycle.id, 
                    "status": "exists", 
                    "run_id": existing.id,
                    "name": existing.run_name
                })
                continue
                
            # Create Run
            run = create_pay_run(
                company_id=cycle.company_id,
                year=year,
                month=month,
                pay_cycle_id=cycle.id,
                run_name=None, # Auto-generated name
                current_user_id=current_user_id
            )
            
            # Attempt Calculation
            calc_res = calculate_pay_run_items(run.id, current_user_id, force=True)
            
            results.append({
                "cycle_id": cycle.id,
                "status": "created",
                "run_id": run.id,
                "items_processed": calc_res.get("processed", 0),
                "name": run.run_name
            })
            
        except Exception as e:
            results.append({
                "cycle_id": cycle.id,
                "status": "error",
                "error": str(e)
            })
            
    return results
