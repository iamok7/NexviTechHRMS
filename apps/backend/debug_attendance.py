from hrms_api.wsgi import app
from hrms_api.extensions import db
from hrms_api.models.attendance_punch import AttendancePunch
from hrms_api.models.employee import Employee
from datetime import datetime, date

with app.app_context():
    print("--- Debugging Attendance Punches ---")
    company_id = 2
    today = date(2026, 1, 19)
    
    # 1. Count All Punches
    all_punches = AttendancePunch.query.count()
    print(f"Total Punches in DB: {all_punches}")
    
    # 2. Punches for Company 2
    comp_punches = db.session.query(AttendancePunch).join(Employee).filter(Employee.company_id == company_id).count()
    print(f"Total Punches for Company 2: {comp_punches}")
    
    # 3. Punches for Today
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    
    todays_punches = db.session.query(AttendancePunch).join(Employee)\
        .filter(Employee.company_id == company_id)\
        .filter(AttendancePunch.ts >= today_start)\
        .filter(AttendancePunch.ts <= today_end)\
        .all()
        
    print(f"Punches for Today ({today}): {len(todays_punches)}")
    
    if len(todays_punches) == 0:
        # Show last 5 punches to see dates
        last_5 = db.session.query(AttendancePunch.ts).join(Employee).filter(Employee.company_id == company_id).order_by(AttendancePunch.ts.desc()).limit(5).all()
        print("Last 5 Punches:")
        for p in last_5:
            print(f" - {p[0]}")
    else:
        # Show first 5 punches
        print("Sample Punches Today:")
        for p in todays_punches[:5]:
             print(f" - Emp: {p.employee_id}, Time: {p.ts}, Method: {p.method}")
