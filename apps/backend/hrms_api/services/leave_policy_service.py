from datetime import date, datetime
from sqlalchemy import select, and_
from hrms_api.extensions import db
from hrms_api.models.leave import LeavePolicy, EmployeeLeaveBalance, LeaveType, LeaveRequest
from hrms_api.models.employee import Employee

def get_effective_leave_policy(company_id: int, leave_type_id: int, year: int, grade_id: int = None) -> LeavePolicy | None:
    """
    Resolve policy:
    1. Specific grade policy
    2. Company-wide default (grade_id is NULL)
    """
    # 1. Try specific grade
    if grade_id:
        policy = db.session.scalar(
            select(LeavePolicy).where(
                LeavePolicy.company_id == company_id,
                LeavePolicy.leave_type_id == leave_type_id,
                LeavePolicy.year == year,
                LeavePolicy.grade_id == grade_id,
                LeavePolicy.is_active.is_(True)
            )
        )
        if policy:
            return policy

    # 2. Fallback to default (grade_id is NULL)
    policy = db.session.scalar(
        select(LeavePolicy).where(
            LeavePolicy.company_id == company_id,
            LeavePolicy.leave_type_id == leave_type_id,
            LeavePolicy.year == year,
            LeavePolicy.grade_id.is_(None),
            LeavePolicy.is_active.is_(True)
        )
    )
    return policy

def ensure_balances_for_employee_year(company_id: int, employee_id: int, year: int):
    """
    Initialize balances for an employee for a given year based on policies.
    """
    employee = db.session.get(Employee, employee_id)
    if not employee or employee.company_id != company_id:
        return

    # Get all active leave types for company
    leave_types = db.session.scalars(
        select(LeaveType).where(
            LeaveType.company_id == company_id,
            LeaveType.is_active.is_(True)
        )
    ).all()

    for lt in leave_types:
        policy = get_effective_leave_policy(company_id, lt.id, year, employee.grade_id)
        if not policy:
            continue

        # Check if balance exists
        balance = db.session.scalar(
            select(EmployeeLeaveBalance).where(
                EmployeeLeaveBalance.employee_id == employee_id,
                EmployeeLeaveBalance.leave_type_id == lt.id,
                EmployeeLeaveBalance.year == year
            )
        )

        if not balance:
            # Create new balance
            opening = 0
            accrued = 0
            
            if policy.accrual_pattern == "annual_fixed":
                opening = policy.entitlement_per_year
            elif policy.accrual_pattern == "monthly":
                # Simple logic: if creating mid-year, maybe prorate?
                # For v1, let's just set 0 and let a separate monthly accrual job handle it, 
                # OR set full if that's the requirement. 
                # The prompt said: "monthly (for the first run... you can accrue entitlement_per_year * months_elapsed / 12)"
                # Let's do simple pro-rata based on current month if it's the current year
                today = date.today()
                if today.year == year:
                    months_elapsed = today.month
                    accrued = round((float(policy.entitlement_per_year) / 12) * months_elapsed, 2)
                elif today.year > year:
                    accrued = policy.entitlement_per_year
            
            balance = EmployeeLeaveBalance(
                employee_id=employee_id,
                leave_type_id=lt.id,
                year=year,
                opening_balance=opening,
                accrued=accrued,
                used=0,
                adjusted=0
            )
            db.session.add(balance)
        else:
            # Optional: Re-sync entitlements if untouched?
            # For now, we leave existing balances alone to avoid overwriting manual adjustments
            pass

    db.session.commit()

def ensure_balances_for_company_year(company_id: int, year: int):
    employees = db.session.scalars(
        select(Employee).where(
            Employee.company_id == company_id,
            Employee.status == 'active'
        )
    ).all()
    for emp in employees:
        ensure_balances_for_employee_year(company_id, emp.id, year)

def apply_leave_request_to_balance(leave_request: LeaveRequest, direction: str = "apply"):
    """
    Update balance when a request is approved (apply) or cancelled/rejected after approval (revert).
    """
    year = leave_request.start_date.year
    balance = db.session.scalar(
        select(EmployeeLeaveBalance).where(
            EmployeeLeaveBalance.employee_id == leave_request.employee_id,
            EmployeeLeaveBalance.leave_type_id == leave_request.leave_type_id,
            EmployeeLeaveBalance.year == year
        )
    )

    if not balance:
        # Should ideally create it, but for now raise error or return
        # Let's try to ensure it exists
        ensure_balances_for_employee_year(leave_request.company_id, leave_request.employee_id, year)
        balance = db.session.scalar(
            select(EmployeeLeaveBalance).where(
                EmployeeLeaveBalance.employee_id == leave_request.employee_id,
                EmployeeLeaveBalance.leave_type_id == leave_request.leave_type_id,
                EmployeeLeaveBalance.year == year
            )
        )
        if not balance:
            raise ValueError("No leave balance found for this leave type and year.")

    days = float(leave_request.total_days)

    if direction == "apply":
        # Check negative balance
        policy = get_effective_leave_policy(
            leave_request.company_id, 
            leave_request.leave_type_id, 
            year, 
            leave_request.employee.grade_id
        )
        
        # If no policy found, assume default strict behavior (no negative)
        allow_negative = policy.allow_negative if policy else False
        max_negative = float(policy.max_negative_balance) if policy and policy.max_negative_balance else 0.0

        projected_balance = balance.available - days
        
        if projected_balance < 0:
            if not allow_negative:
                raise ValueError("Insufficient leave balance.")
            if max_negative and projected_balance < -abs(max_negative):
                 raise ValueError(f"Leave balance limit exceeded. Max negative allowed: {max_negative}")

        balance.used = float(balance.used) + days

    elif direction == "revert":
        balance.used = max(0.0, float(balance.used) - days)

    db.session.add(balance)
    # Commit should be handled by caller (usually the approval/rejection route)
