from flask import Blueprint, request, jsonify
from hrms_api.extensions import db
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.services.attendance_monthly_rollup_service import generate_monthly_rollups
from hrms_api.rbac import require_perm
from flask_jwt_extended import get_jwt_identity
from datetime import datetime
from hrms_api.models.attendance_punch import AttendancePunch

attendance_monthly_rollups_bp = Blueprint('attendance_monthly_rollups', __name__, url_prefix='/api/v1/attendance/monthly-rollups')

@attendance_monthly_rollups_bp.route('/generate', methods=['POST'])
@require_perm('attendance.rollup.generate')
def generate():
    data = request.get_json()
    company_id = data.get('company_id')
    year = data.get('year')
    month = data.get('month')
    employee_ids = data.get('employee_ids')
    force = data.get('force', False)
    
    if not all([company_id, year, month]):
        return jsonify({"success": False, "error": "Missing required fields"}), 400
        
    current_user_id = get_jwt_identity()
    
    try:
        result = generate_monthly_rollups(
            company_id=company_id,
            year=year,
            month=month,
            employee_ids=employee_ids,
            force=force,
            current_user_id=current_user_id
        )
        return jsonify({"success": True, "data": result})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@attendance_monthly_rollups_bp.route('', methods=['GET'])
@require_perm('attendance.rollup.view')
def list_rollups():
    company_id = request.args.get('company_id')
    year = request.args.get('year')
    month = request.args.get('month')
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 50))
    
    if not all([company_id, year, month]):
        return jsonify({"success": False, "error": "Missing required fields"}), 400
        
    query = AttendanceMonthlyRollup.query.filter_by(
        company_id=company_id,
        year=year,
        month=month
    )
    
    # Optional filters
    status = request.args.get('status')
    if status:
        query = query.filter(AttendanceMonthlyRollup.status == status)
        
    # Search by employee name/code (requires join)
    search = request.args.get('search')
    if search:
        from hrms_api.models.employee import Employee
        query = query.join(Employee).filter(
            db.or_(
                Employee.first_name.ilike(f"%{search}%"),
                Employee.last_name.ilike(f"%{search}%"),
                Employee.code.ilike(f"%{search}%")
            )
        )
        
    pagination = query.paginate(page=page, per_page=limit, error_out=False)
    
    data = []
    for r in pagination.items:
        data.append({
            "id": r.id,
            "employee_id": r.employee_id,
            "employee_code": r.employee.code if r.employee else None,
            "employee_name": f"{r.employee.first_name} {r.employee.last_name}" if r.employee else None,
            "present_days": r.present_days,
            "weekly_off_days": r.weekly_off_days,
            "holiday_days": r.holiday_days,
            "leave_paid_days": r.leave_paid_days,
            "leave_unpaid_days": r.leave_unpaid_days,
            "absent_days": r.absent_days,
            "lop_days": r.lop_days,
            "paid_days": r.paid_days,
            "status": r.status,
            "total_work_minutes": r.total_work_minutes
        })
        
    return jsonify({
        "success": True,
        "data": data,
        "meta": {
            "page": page,
            "size": limit,
            "total": pagination.total
        }
    })

@attendance_monthly_rollups_bp.route('/<int:id>', methods=['GET'])
@require_perm('attendance.rollup.view')
def get_rollup(id):
    rollup = AttendanceMonthlyRollup.query.get_or_404(id)
    return jsonify({
        "success": True,
        "data": {
            "id": rollup.id,
            "employee_id": rollup.employee_id,
            "year": rollup.year,
            "month": rollup.month,
            "present_days": rollup.present_days,
            "weekly_off_days": rollup.weekly_off_days,
            "holiday_days": rollup.holiday_days,
            "leave_paid_days": rollup.leave_paid_days,
            "leave_unpaid_days": rollup.leave_unpaid_days,
            "absent_days": rollup.absent_days,
            "lop_days": rollup.lop_days,
            "paid_days": rollup.paid_days,
            "status": rollup.status,
            "raw_stats": rollup.raw_stats,
            "generated_at": rollup.generated_at.isoformat() if rollup.generated_at else None,
            "locked_at": rollup.locked_at.isoformat() if rollup.locked_at else None
        }
    })

@attendance_monthly_rollups_bp.route('/by-employee', methods=['GET'])
@require_perm('attendance.rollup.view')
def get_rollup_by_employee():
    from hrms_api.models.attendance_punch import AttendancePunch
    from sqlalchemy import func, extract
    from hrms_api.services.pay_cycle_service import get_pay_cycle_start_day, get_cycle_dates
    from hrms_api.models.employee import Employee
    
    employee_id = request.args.get('employee_id')
    year = request.args.get('year')
    month = request.args.get('month')
    
    if not all([employee_id, year, month]):
        return jsonify({"success": False, "error": "Missing required fields"}), 400
    
    print(f"DEBUG: Fetching rollup for emp={employee_id}, year={year}, month={month}", flush=True)
    
    # Get the rollup record
    rollup = AttendanceMonthlyRollup.query.filter_by(
        employee_id=employee_id,
        year=year,
        month=month
    ).first()
    
    # Calculate dates for both cases (Existing or Dynamic)
    # We want to show what the cycle constraints ARE for this month/year
    # Even if we have a locked rollup, showing the cycle dates is helpful context
    calc_start = None
    calc_end = None
    try:
        emp_obj = Employee.query.get(employee_id)
        if emp_obj:
            s_day = get_pay_cycle_start_day(emp_obj.company_id, getattr(emp_obj, 'client_id', None), getattr(emp_obj, 'department_id', None))
            s_d, e_d = get_cycle_dates(int(year), int(month), s_day)
            calc_start = s_d.isoformat()
            calc_end = e_d.isoformat()
    except Exception:
        pass

    if rollup:
        return jsonify({
            "success": True,
            "data": {
                "id": rollup.id,
                "status": rollup.status,
                "paid_days": rollup.paid_days,
                "present_days": rollup.present_days,
                "weekly_off_days": rollup.weekly_off_days,
                "holiday_days": rollup.holiday_days,
                "leave_paid_days": rollup.leave_paid_days,
                "leave_unpaid_days": rollup.leave_unpaid_days,
                "absent_days": rollup.absent_days,
                "lop_days": rollup.lop_days,
                "overtime_minutes": rollup.overtime_minutes or 0,
                "total_work_minutes": rollup.total_work_minutes or 0,
                "raw_stats": rollup.raw_stats,
                "period_start": calc_start,
                "period_end": calc_end
            }
        })
        
    # --- FALLBACK: DYNAMIC CALCULATION (Pending Rollup) ---
    ot_minutes_total = 0
    try:
        y = int(year)
        m = int(month)
        
        # 1. Determine Correct Date Range (Pay Cycle)
        # We already calc_start/calc_end above, reuse them
        if calc_start and calc_end:
            start_ts = datetime.fromisoformat(calc_start).replace(hour=0, minute=0, second=0)
            end_ts = datetime.fromisoformat(calc_end).replace(hour=23, minute=59, second=59)
            
            ot_punches = AttendancePunch.query.filter(
                AttendancePunch.employee_id == int(employee_id),
                AttendancePunch.ts >= start_ts,
                AttendancePunch.ts <= end_ts
            ).all()
            
            # 2. Daily Deduplication
            # Map Date -> OT Hours (Taking Max or First found for that day)
            # Excel punch logic in service uses 'next' (first found). Let's use logic of summing unique days.
            daily_ot_map = {}
            for p in ot_punches:
                if p.source_meta and 'ot_hours' in p.source_meta:
                    d_str = p.ts.date().isoformat()
                    ot_val = float(p.source_meta.get('ot_hours', 0))
                    # Avoid summing duplicates for same day (In/Out both might have same metadata)
                    # We assume OT is per day.
                    if d_str not in daily_ot_map:
                         daily_ot_map[d_str] = ot_val
                    else:
                         # If multiple punches have OT, do we sum them? 
                         # Service takes the *first* it finds. To match service, we should probably take max or first.
                         # Taking max is safer than first if order varies.
                         daily_ot_map[d_str] = max(daily_ot_map[d_str], ot_val)
            
            total_ot_hours = sum(daily_ot_map.values())
            ot_minutes_total = int(total_ot_hours * 60)
            
    except Exception as e:
        print(f"DEBUG: Rollup dynamic OT calc failed: {e}", flush=True)
        ot_minutes_total = 0

    # Calculate strings for response even if rollup exists (to show current config vs stored)
    # Re-calculate to give context on what the period IS
    emp_obj = Employee.query.get(employee_id)
    r_start_str = None
    r_end_str = None
    if emp_obj:
        s_day = get_pay_cycle_start_day(emp_obj.company_id, getattr(emp_obj, 'client_id', None), getattr(emp_obj, 'department_id', None))
        s_date, e_date = get_cycle_dates(int(year), int(month), s_day)
        r_start_str = s_date.isoformat()
        r_end_str = e_date.isoformat()

    return jsonify({
        "success": True,
        "data": {
            "id": None,
            "status": "pending",
            "paid_days": 0,
            "present_days": 0,
            "weekly_off_days": 0,
            "holiday_days": 0,
            "leave_paid_days": 0,
            "leave_unpaid_days": 0,
            "absent_days": 0,
            "lop_days": 0,
            "overtime_minutes": ot_minutes_total,
            "raw_stats": None,
            "period_start": r_start_str,
            "period_end": r_end_str
        }
    })

@attendance_monthly_rollups_bp.route('/lock', methods=['POST'])
@require_perm('attendance.rollup.lock')
def lock_rollups():
    data = request.get_json()
    company_id = data.get('company_id')
    year = data.get('year')
    month = data.get('month')
    employee_ids = data.get('employee_ids')
    
    if not all([company_id, year, month]):
        return jsonify({"success": False, "error": "Missing required fields"}), 400
        
    query = AttendanceMonthlyRollup.query.filter_by(
        company_id=company_id,
        year=year,
        month=month
    )
    
    if employee_ids:
        query = query.filter(AttendanceMonthlyRollup.employee_id.in_(employee_ids))
        
    count = query.update({
        AttendanceMonthlyRollup.status: 'locked',
        AttendanceMonthlyRollup.locked_at: datetime.utcnow()
    }, synchronize_session=False)
    
    db.session.commit()
    
    return jsonify({"success": True, "message": f"Locked {count} rollups"})

@attendance_monthly_rollups_bp.route('/unlock', methods=['POST'])
@require_perm('attendance.rollup.lock')
def unlock_rollups():
    data = request.get_json()
    company_id = data.get('company_id')
    year = data.get('year')
    month = data.get('month')
    employee_ids = data.get('employee_ids')
    
    if not all([company_id, year, month]):
        return jsonify({"success": False, "error": "Missing required fields"}), 400
        
    query = AttendanceMonthlyRollup.query.filter_by(
        company_id=company_id,
        year=year,
        month=month
    )
    
    if employee_ids:
        query = query.filter(AttendanceMonthlyRollup.employee_id.in_(employee_ids))
        
    count = query.update({
        AttendanceMonthlyRollup.status: 'draft',
        AttendanceMonthlyRollup.locked_at: None
    }, synchronize_session=False)
    
    db.session.commit()
    
    return jsonify({"success": True, "message": f"Unlocked {count} rollups"})
