"""
Seed Attendance Punches for All Employees
==========================================
This script generates IN/OUT punch records for all active employees
for a specified date range, making everyone show as "Present" in calendars.

Usage:
    python seed_attendance.py

Modify YEAR, MONTH, or DATE_RANGE below to seed different periods.
"""

import os
import sys
from datetime import datetime, date, time, timedelta
import random

# Add parent to path for imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Set Flask app context
os.environ.setdefault("FLASK_APP", "hrms_api.wsgi:app")

from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.attendance_punch import AttendancePunch


def seed_attendance_for_month(year: int, month: int, skip_sundays: bool = True):
    """
    Seed attendance punches for all active employees for a given month.
    
    Args:
        year: Year (e.g., 2025)
        month: Month (1-12)
        skip_sundays: If True, skip Sundays (weekly off)
    """
    from calendar import monthrange
    
    # Get all employees (no is_active filter - model may not have it)
    employees = Employee.query.all()
    
    if not employees:
        print("No active employees found!")
        return
    
    print(f"Found {len(employees)} active employees")
    
    # Get month range
    _, last_day = monthrange(year, month)
    start_date = date(year, month, 1)
    end_date = date(year, month, last_day)
    
    print(f"Seeding attendance from {start_date} to {end_date}")
    
    # Track stats
    created_count = 0
    skipped_count = 0
    
    current = start_date
    while current <= end_date:
        # Skip Sundays if configured
        if skip_sundays and current.weekday() == 6:  # 6 = Sunday
            current += timedelta(days=1)
            continue
        
        for emp in employees:
            # Check if punches already exist for this employee on this day
            existing = AttendancePunch.query.filter(
                AttendancePunch.employee_id == emp.id,
                db.func.date(AttendancePunch.ts) == current
            ).first()
            
            if existing:
                skipped_count += 1
                continue
            
            # Generate IN punch (between 8:30 AM and 9:30 AM with some variance)
            in_hour = 9
            in_minute = random.randint(0, 15)
            in_time = datetime.combine(current, time(in_hour, in_minute, 0))
            
            # Generate OUT punch (between 5:30 PM and 6:30 PM with some variance)
            out_hour = 18
            out_minute = random.randint(0, 30)
            out_time = datetime.combine(current, time(out_hour, out_minute, 0))
            
            # Create IN punch
            punch_in = AttendancePunch(
                company_id=emp.company_id,
                employee_id=emp.id,
                ts=in_time,
                direction="in",
                method="excel",
                note="Seeded for demo"
            )
            db.session.add(punch_in)
            
            # Create OUT punch
            punch_out = AttendancePunch(
                company_id=emp.company_id,
                employee_id=emp.id,
                ts=out_time,
                direction="out",
                method="excel",
                note="Seeded for demo"
            )
            db.session.add(punch_out)
            
            created_count += 2
        
        current += timedelta(days=1)
        
        # Commit in batches
        if created_count % 500 == 0 and created_count > 0:
            db.session.commit()
            print(f"  Committed {created_count} punches...")
    
    # Final commit
    db.session.commit()
    
    print(f"\n✅ Done!")
    print(f"   Created: {created_count} punch records")
    print(f"   Skipped: {skipped_count} (already existed)")


def seed_attendance_range(start_date: date, end_date: date, skip_sundays: bool = True):
    """
    Seed attendance for a custom date range (can span multiple months).
    """
    employees = Employee.query.all()
    
    if not employees:
        print("No active employees found!")
        return
    
    print(f"Found {len(employees)} active employees")
    print(f"Seeding attendance from {start_date} to {end_date}")
    
    created_count = 0
    
    current = start_date
    while current <= end_date:
        if skip_sundays and current.weekday() == 6:
            current += timedelta(days=1)
            continue
        
        for emp in employees:
            existing = AttendancePunch.query.filter(
                AttendancePunch.employee_id == emp.id,
                db.func.date(AttendancePunch.ts) == current
            ).first()
            
            if existing:
                continue
            
            in_time = datetime.combine(current, time(9, random.randint(0, 15), 0))
            out_time = datetime.combine(current, time(18, random.randint(0, 30), 0))
            
            db.session.add(AttendancePunch(
                company_id=emp.company_id, employee_id=emp.id, ts=in_time,
                direction="in", method="excel"
            ))
            db.session.add(AttendancePunch(
                company_id=emp.company_id, employee_id=emp.id, ts=out_time,
                direction="out", method="excel"
            ))
            created_count += 2
        
        current += timedelta(days=1)
        
        if created_count % 500 == 0 and created_count > 0:
            db.session.commit()
            print(f"  Committed {created_count} punches...")
    
    db.session.commit()
    print(f"\n✅ Created {created_count} punch records")


if __name__ == "__main__":
    from hrms_api.wsgi import app
    
    with app.app_context():
        # ============================================
        # CONFIGURE WHAT TO SEED HERE:
        # ============================================
        
        # Option 1: Seed a single month
        YEAR = 2026
        MONTH = 1  # January
        
        print("=" * 50)
        print("ATTENDANCE PUNCH SEEDER")
        print("=" * 50)
        
        seed_attendance_for_month(YEAR, MONTH)
        
        # Option 2: Seed a custom range (uncomment to use)
        # seed_attendance_range(
        #     start_date=date(2025, 11, 26),  # Nov 26
        #     end_date=date(2025, 12, 25),    # Dec 25
        #     skip_sundays=True
        # )
