import random
from datetime import datetime, date, timedelta, time
from hrms_api import create_app, db
from hrms_api.models.master import Company
from hrms_api.models.employee import Employee
from hrms_api.models.attendance_punch import AttendancePunch

app = create_app()

def fill_attendance():
    with app.app_context():
        # 1. Find Company
        company_name_part = "NexviTech"
        company = Company.query.filter(Company.name.ilike(f"%{company_name_part}%")).first()
        
        if not company:
            print(f"Company containing '{company_name_part}' not found.")
            return

        print(f"Target Company: {company.name} (ID: {company.id})")

        # 2. Get Employees
        employees = Employee.query.filter_by(company_id=company.id, status='active').all()
        print(f"Found {len(employees)} active employees.")

        # 3. Define Date Range (Jan 1, 2026 to Today Jan 28, 2026)
        start_date = date(2026, 1, 1)
        # Use fixed end date or today? User context says Jan 28.
        end_date = date(2026, 1, 28) 

        delta = end_date - start_date
        
        total_punches = 0
        
        for i in range(delta.days + 1):
            current_day = start_date + timedelta(days=i)
            
            # Simple Logic: Skip Sundays
            if current_day.weekday() == 6: # Sunday
                continue

            print(f"Processing Date: {current_day}")

            for emp in employees:
                # Randomly Present (80% chance)
                if random.random() < 0.8:
                    # IN Time: 09:00 +/- 30 mins
                    in_hour = 9
                    in_min = random.randint(0, 59)
                    if random.random() > 0.5: # 8:xx or 9:xx
                         in_hour = 8 if random.random() > 0.5 else 9
                    
                    in_time = datetime.combine(current_day, time(in_hour, in_min))
                    
                    # OUT Time: 18:00 +/- 60 mins
                    out_hour = 17 + random.randint(0, 2) # 17, 18, 19
                    out_min = random.randint(0, 59)
                    out_time = datetime.combine(current_day, time(out_hour, out_min))
                    
                    # Create Punches
                    punch_in = AttendancePunch(
                        company_id=company.id,
                        employee_id=emp.id,
                        ts=in_time,
                        direction='in',
                        method='machine',
                        device_id='DUMMY-GEN',
                    )
                    
                    punch_out = AttendancePunch(
                        company_id=company.id,
                        employee_id=emp.id,
                        ts=out_time,
                        direction='out',
                        method='machine',
                        device_id='DUMMY-GEN',
                    )
                    
                    db.session.add(punch_in)
                    db.session.add(punch_out)
                    total_punches += 2
        
        db.session.commit()
        print(f"Successfully inserted {total_punches} punches.")

if __name__ == "__main__":
    fill_attendance()
