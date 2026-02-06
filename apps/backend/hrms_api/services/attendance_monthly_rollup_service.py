from datetime import date, datetime, timedelta
from typing import List, Optional, Dict, Any
from sqlalchemy import and_, or_
from hrms_api.extensions import db
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.employee import Employee
from hrms_api.models.attendance import Holiday, WeeklyOffRule
from hrms_api.models.attendance_punch import AttendancePunch
from hrms_api.models.leave import LeaveRequest, LeaveType
from hrms_api.services.attendance_engine import recompute_daily

class GenerateResult:
    def __init__(self, company_id, year, month):
        self.company_id = company_id
        self.year = year
        self.month = month
        self.processed_count = 0
        self.skipped_locked = []
        self.errors = []

    def to_dict(self):
        return {
            "company_id": self.company_id,
            "year": self.year,
            "month": self.month,
            "processed_count": self.processed_count,
            "skipped_locked": self.skipped_locked,
            "errors": self.errors
        }

from hrms_api.services.pay_cycle_service import get_pay_cycle_start_day, get_cycle_dates

def generate_monthly_rollups(
    company_id: int,
    year: int,
    month: int,
    employee_ids: Optional[List[int]] = None,
    force: bool = False,
    current_user_id: Optional[int] = None,
) -> Dict[str, Any]:
    
    result = GenerateResult(company_id, year, month)
    
    # 1. Resolve employee set
    query = Employee.query.filter_by(company_id=company_id)
    
    # Calculate global month bounds (using Company context for optimization)
    # Individual employees might have overrides, but this gives a good baseline for active status
    start_day = get_pay_cycle_start_day(company_id)
    month_start, month_end = get_cycle_dates(year, month, start_day)

    if employee_ids:
        query = query.filter(Employee.id.in_(employee_ids))
    else:
        # Filter active employees in that month
        # doj <= month_end AND (dol is null OR dol >= month_start)
        query = query.filter(
            Employee.doj <= month_end,
            or_(
                Employee.dol == None,
                Employee.dol >= month_start
            )
        )
    
    employees = query.all()
    
    for emp in employees:
        try:
            # Check existing locked row
            existing = AttendanceMonthlyRollup.query.filter_by(
                company_id=company_id,
                employee_id=emp.id,
                year=year,
                month=month
            ).first()
            
            if existing and existing.status == 'locked':
                if not force:
                    result.skipped_locked.append(emp.id)
                    continue
                else:
                    # Strict policy: do not overwrite locked rows
                    result.errors.append({"employee_id": emp.id, "error": "Rollup is locked. Cannot overwrite."})
                    continue

            # Compute rollup
            rollup_data = compute_employee_monthly_rollup(emp, company_id, year, month)
            
            if not existing:
                existing = AttendanceMonthlyRollup(
                    company_id=company_id,
                    employee_id=emp.id,
                    year=year,
                    month=month
                )
                db.session.add(existing)
            
            # Update fields
            existing.present_days = rollup_data['present_days']
            existing.weekly_off_days = rollup_data['weekly_off_days']
            existing.holiday_days = rollup_data['holiday_days']
            existing.leave_paid_days = rollup_data['leave_paid_days']
            existing.leave_unpaid_days = rollup_data['leave_unpaid_days']
            existing.absent_days = rollup_data['absent_days']
            existing.lop_days = rollup_data['lop_days']
            existing.paid_days = rollup_data['paid_days']
            
            existing.total_work_minutes = rollup_data['total_work_minutes']
            existing.expected_work_minutes = rollup_data['expected_work_minutes']
            existing.overtime_minutes = rollup_data['overtime_minutes']
            existing.late_minutes = rollup_data['late_minutes']
            existing.early_exit_minutes = rollup_data['early_exit_minutes']
            
            existing.early_exit_minutes = rollup_data['early_exit_minutes']
            
            # Merge financial overrides into raw_stats for storage
            final_raw_stats = rollup_data['raw_stats']
            if rollup_data.get('financial_overrides'):
                 final_raw_stats['financial_overrides'] = rollup_data['financial_overrides']
            
            existing.raw_stats = final_raw_stats
            existing.generated_at = datetime.utcnow()
            existing.generated_by = current_user_id
            
            # Auto-lock if data source is Excel (Single Source of Truth)
            if rollup_data.get('source_type') == 'excel':
                existing.status = 'locked'
                # Append note if not present
                if not existing.notes or "Excel" not in existing.notes:
                     existing.notes = (existing.notes or "") + " [Source: Excel Import]"
            else:
                 # Only set to draft if not already locked? 
                 # Logic above says if locked & not force, we skipped.
                 # If we are here, we are creating or overwriting.
                 # So defaulting to 'draft' for system calc is correct.
                 existing.status = 'draft'
            
            result.processed_count += 1
            
        except Exception as e:
            result.errors.append({"employee_id": emp.id, "error": str(e)})
            
    db.session.commit()
    return result.to_dict()

def compute_employee_monthly_rollup(
    employee: Employee,
    company_id: int,
    year: int,
    month: int,
) -> Dict[str, Any]:
    
    # Resolve exact cycle dates for this employee
    start_day = get_pay_cycle_start_day(company_id, employee.client_id, getattr(employee, 'department_id', None))
    month_start, month_end = get_cycle_dates(year, month, start_day)
        
    # Fetch Holidays
    holidays = Holiday.query.filter(
        Holiday.company_id == company_id,
        Holiday.date >= month_start,
        Holiday.date <= month_end
    ).all()
    # Filter by location if applicable (if holiday has location_id, it must match employee's location)
    # If holiday location_id is NULL, it applies to all.
    emp_loc_id = employee.location_id
    holiday_dates = set()
    for h in holidays:
        if h.location_id is None or h.location_id == emp_loc_id:
            holiday_dates.add(h.date)

    # Fetch Weekly Off Rules
    # Assuming simple rule: if row exists for weekday, it's a weekly off.
    # Handling alternate weeks is complex, for now implementing simple weekday check.
    wo_rules = WeeklyOffRule.query.filter(
        WeeklyOffRule.company_id == company_id,
        or_(WeeklyOffRule.location_id == None, WeeklyOffRule.location_id == emp_loc_id)
    ).all()
    
    # Map weekday -> rule
    # If multiple rules apply, take the most specific one (with location_id) or just union them?
    # For simplicity, let's assume any matching rule makes it a WO.
    wo_weekdays = set()
    for r in wo_rules:
        wo_weekdays.add(r.weekday)

    # Fetch Approved Leaves
    leaves = LeaveRequest.query.filter(
        LeaveRequest.employee_id == employee.id,
        LeaveRequest.status == 'approved',
        LeaveRequest.start_date <= month_end,
        LeaveRequest.end_date >= month_start
    ).all()
    
    # Map date -> leave_type (paid/unpaid)
    leave_map = {} # date -> {'is_paid': bool, 'is_half_day': bool}
    for l in leaves:
        # Iterate days in leave range that fall within this month
        l_start = max(l.start_date, month_start)
        l_end = min(l.end_date, month_end)
        curr = l_start
        while curr <= l_end:
            leave_map[curr] = {
                'is_paid': l.leave_type.is_paid if l.leave_type else False,
                'is_half_day': l.is_half_day
            }
            curr += timedelta(days=1)
            
    # --- NEW: Fetch All Punches for Month ---
    # This enables us to check for Excel 'source_meta' efficiently
    month_start_dt = datetime.combine(month_start, datetime.min.time())
    month_end_dt = datetime.combine(month_end, datetime.max.time())
    
    all_punches = AttendancePunch.query.filter(
        AttendancePunch.employee_id == employee.id,
        AttendancePunch.ts >= month_start_dt,
        AttendancePunch.ts <= month_end_dt
    ).all()
    
    # Group by date
    punches_by_date = {}
    for p in all_punches:
        d = p.ts.date()
        if d not in punches_by_date:
            punches_by_date[d] = []
        punches_by_date[d].append(p)

    # Initialize counters
    stats = {
        'present_days': 0.0,
        'weekly_off_days': 0.0,
        'holiday_days': 0.0,
        'leave_paid_days': 0.0,
        'leave_unpaid_days': 0.0,
        'absent_days': 0.0,
        'lop_days': 0.0,
        'paid_days': 0.0,
        'total_work_minutes': 0,
        'expected_work_minutes': 0,
        'overtime_minutes': 0,
        'late_minutes': 0,
        'early_exit_minutes': 0,
        'raw_stats': {},
        'financial_overrides': {}, # New: For Bonus/Rate from Excel
        'source_type': 'system'    # 'system' or 'excel'
    }
    
    excel_days_count = 0
    
    current_date = month_start
    while current_date <= month_end:
        day_status = "Absent"
        work_mins = 0
        ot_mins = 0
        
        # Check if employee is active on this date
        is_active = True
        if employee.doj and current_date < employee.doj:
            is_active = False
        if employee.dol and current_date > employee.dol:
            is_active = False
            
        if not is_active:
            stats['raw_stats'][current_date.isoformat()] = {"status": "NotActive"}
            current_date += timedelta(days=1)
            continue
            
        # --- EXCEL DATA STRATEGY ---
        # If we have excel-based punches (source_meta), we Priority Use them.
        day_punches = punches_by_date.get(current_date, [])
        excel_punch = next((p for p in day_punches if p.source_meta is not None or p.method == 'excel'), None)
        
        if excel_punch:
            # === USE EXCEL DATA ===
            excel_days_count += 1
            meta = excel_punch.source_meta or {}
            
            # 1. Capture Financial Overrides (Preparing for Parser V2)
            if 'rate' in meta:
                if 'rates' not in stats['financial_overrides']: stats['financial_overrides']['rates'] = []
                stats['financial_overrides']['rates'].append({'date': current_date.isoformat(), 'rate': meta['rate']})
            
            excel_status = meta.get('status', 'AB')
            excel_status = meta.get('status', 'AB')
            excel_ot = float(meta.get('ot_hours', 0) or 0)
            excel_total_hrs = float(meta.get('total_hours', 0) or 0)
            
            # Map Excel Status to Rollup Counters
            if excel_status == 'P':
                stats['present_days'] += 1.0
                day_status = "Present"
            elif excel_status == 'WO':
                stats['weekly_off_days'] += 1.0
                day_status = "WeeklyOff"
            elif excel_status in ['PH', 'Holiday', 'HO']:
                stats['holiday_days'] += 1.0
                day_status = "Holiday"
            elif excel_status == 'AB':
                stats['absent_days'] += 1.0
                day_status = "Absent"
            elif excel_status in ['PL', 'CL', 'SL', 'EL']:
                stats['leave_paid_days'] += 1.0
                day_status = "PaidLeave"
            elif excel_status == 'LOP':
                stats['leave_unpaid_days'] += 1.0
                day_status = "UnpaidLeave"
            else:
                # Fallback for unknown
                stats['absent_days'] += 1.0
                day_status = "Absent"
                
            # Overtime & Work Mins from Excel
            work_mins = int(excel_total_hrs * 60)
            ot_mins = int(excel_ot * 60)
            
            # Calculate OT Amount if Rate is present
            if 'rate' in meta:
                 rate = float(meta['rate'])
                 daily_ot_amt = rate * excel_ot
                 stats['financial_overrides']['total_ot_amount'] = stats['financial_overrides'].get('total_ot_amount', 0.0) + daily_ot_amt
            
            stats['total_work_minutes'] += work_mins
            stats['overtime_minutes'] += ot_mins
            
            # Record explicit OT
            # NOTE: We do NOT re-calculate Expected Work Mins or subtract 9 hours.
            # We trust the Excel OT column directly.
            
        else:
            # === USE STANDARD LOGIC (Bio-metric/Manual) ===
            
            # 1. Check Leave
            is_leave = False
            leave_info = leave_map.get(current_date)
            if leave_info:
                is_leave = True
                if leave_info['is_paid']:
                    stats['leave_paid_days'] += 0.5 if leave_info['is_half_day'] else 1.0
                    day_status = "PaidLeave"
                else:
                    stats['leave_unpaid_days'] += 0.5 if leave_info['is_half_day'] else 1.0
                    day_status = "UnpaidLeave"

            # 2. Check Holiday
            is_holiday = False
            if current_date in holiday_dates:
                is_holiday = True
                if not is_leave: 
                    stats['holiday_days'] += 1.0
                    day_status = "Holiday"

            # 3. Check Weekly Off
            is_wo = False
            if current_date.weekday() in wo_weekdays:
                is_wo = True
                if not is_leave and not is_holiday:
                    stats['weekly_off_days'] += 1.0
                    day_status = "WeeklyOff"

            # 4. Check Presence (Recompute)
            daily_data = recompute_daily(employee.id, current_date)
            work_mins = daily_data.get('work_mins', 0)
            stats['total_work_minutes'] += work_mins
            
            if work_mins > 0:
                if is_leave:
                    if leave_info['is_half_day']:
                        stats['present_days'] += 0.5
                    else:
                        stats['present_days'] += 1.0
                        if leave_info['is_paid']: stats['leave_paid_days'] -= 1.0
                        else: stats['leave_unpaid_days'] -= 1.0
                        day_status = "Present"
                elif is_holiday:
                    stats['present_days'] += 1.0
                elif is_wo:
                    stats['present_days'] += 1.0
                else:
                    stats['present_days'] += 1.0
                    day_status = "Present"
            else:
                if not is_leave and not is_holiday and not is_wo:
                    stats['absent_days'] += 1.0
                    day_status = "Absent"

            # 5. Overtime Calculation (Standard)
            std_mins = 540 # 9 hours
            if is_wo or is_holiday: std_mins = 0
            elif is_leave: std_mins = 270 if leave_info.get('is_half_day') else 0
            
            stats['expected_work_minutes'] += std_mins
            
            if work_mins > std_mins:
                stats['overtime_minutes'] += (work_mins - std_mins)

        # End If Excel/Standard check

        stats['raw_stats'][current_date.isoformat()] = {
            "status": day_status,
            "work_mins": work_mins,
            "ot_mins": ot_mins,
            "source": "excel" if excel_punch else "computed"
        }
        
        current_date += timedelta(days=1)
        
    # Final calculations
    stats['lop_days'] = stats['absent_days'] + stats['leave_unpaid_days']
    
    # Calculate Paid Days:
    # Logic: Total Active Days - LOP Days
    total_active_days = 0
    curr = month_start
    while curr <= month_end:
        if (not employee.doj or curr >= employee.doj) and (not employee.dol or curr <= employee.dol):
            total_active_days += 1
        curr += timedelta(days=1)
        
    stats['paid_days'] = max(0, total_active_days - stats['lop_days'])
    
    # Determine Source Type
    # If more than 0 days are from Excel, mark as 'excel' (Hybrid/Excel)
    if excel_days_count > 0:
        stats['source_type'] = 'excel'
    
    return stats
