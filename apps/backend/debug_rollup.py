from hrms_api.wsgi import app
from hrms_api.models.attendance_punch import AttendancePunch
from hrms_api.models.employee import Employee
from datetime import date, datetime, timedelta

def test_logic():
    ctx = app.app_context()
    ctx.push()
    
    emp_id = 120
    year = 2025
    month = 12
    
    month_start = date(year, month, 1)
    month_end = date(year + 1, 1, 1) - timedelta(days=1)
    
    month_start_dt = datetime.combine(month_start, datetime.min.time())
    month_end_dt = datetime.combine(month_end, datetime.max.time())
    
    print(f"Querying punches for Employee {emp_id} from {month_start_dt} to {month_end_dt}")
    
    all_punches = AttendancePunch.query.filter(
        AttendancePunch.employee_id == emp_id,
        AttendancePunch.ts >= month_start_dt,
        AttendancePunch.ts <= month_end_dt
    ).all()
    
    print(f"Found {len(all_punches)} total punches.")
    
    punches_by_date = {}
    for p in all_punches:
        d = p.ts.date()
        if d not in punches_by_date:
            punches_by_date[d] = []
        punches_by_date[d].append(p)
        if p.source_meta:
             print(f"Found Meta on {d}: {p.source_meta}")
             
    # Simulating the loop for Dec 25
    target_date = date(2025, 12, 25)
    day_punches = punches_by_date.get(target_date, [])
    excel_punch = next((p for p in day_punches if p.source_meta is not None), None)
    
    if excel_punch:
        print(f"Logic would pick Excel Punch for {target_date}")
        meta = excel_punch.source_meta
        excel_ot = float(meta.get('ot_hours', 0) or 0)
        print(f"OT Hours: {excel_ot} -> OT Mins: {int(excel_ot * 60)}")
    else:
        print(f"Logic would NOT pick Excel Punch for {target_date}")

if __name__ == "__main__":
    test_logic()
