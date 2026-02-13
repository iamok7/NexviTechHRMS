"""
Comprehensive fix script:
1. Recalculate attendance rollups from actual punch data (present_days, OT)
2. Fix PayrollHierarchySettings: flat 5% HRA, canteen=162
3. Restore correct salary structure
"""
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.payroll.policies import PayrollHierarchySetting
from hrms_api.models.employee import Employee
from sqlalchemy import text
import copy

def fix_all():
    app = create_app()
    with app.app_context():
        print("=" * 60)
        print("STEP 1: Recalculate Rollups from Punch Data")
        print("=" * 60)
        
        employees = Employee.query.filter_by(status='active').all()
        
        for emp in employees:
            rollup = AttendanceMonthlyRollup.query.filter_by(
                employee_id=emp.id, year=2025, month=12
            ).first()
            
            if not rollup:
                print(f"  Emp {emp.id} ({emp.first_name}): No rollup found, skipping")
                continue
            
            # Get actual punch data
            result = db.session.execute(text("""
                SELECT DATE(ts) as day, 
                       COUNT(*) as punch_count,
                       MIN(ts) as first_punch, 
                       MAX(ts) as last_punch,
                       EXTRACT(EPOCH FROM (MAX(ts) - MIN(ts)))/3600 as hours_worked
                FROM attendance_punches 
                WHERE employee_id = :emp_id 
                  AND ts >= '2025-12-01' AND ts < '2026-01-01'
                GROUP BY DATE(ts) 
                ORDER BY day
            """), {"emp_id": emp.id})
            
            days = result.fetchall()
            
            if not days:
                print(f"  Emp {emp.id} ({emp.first_name}): No punches found, skipping")
                continue
            
            # Calculate from punches
            working_days = 0  # Days with 2+ punches (actual work)
            weekly_off_days = 0  # Days with 1 punch (weekly off with single punch)
            total_ot_minutes = 0
            standard_hours = 8  # Standard shift hours
            
            for day_row in days:
                punch_count = day_row[1]
                hours_worked = day_row[4] or 0
                
                if punch_count >= 2:
                    working_days += 1
                    if hours_worked > standard_hours:
                        ot = hours_worked - standard_hours
                        total_ot_minutes += int(ot * 60)
                else:
                    # Single punch = likely weekly off or half day
                    weekly_off_days += 1
            
            # Total days = 26 working days in month, 4 weekly offs = 30 days
            total_calendar_days = 30
            total_working_days = 26  # Fixed for this pay cycle
            
            # Paid days = working_days + weekly_off_days (WO is paid)
            # Actually in India payroll: Paid = Present + WeeklyOff + PaidLeave
            # WeeklyOff is paid if the employee was present in the surrounding days
            paid_days = working_days + weekly_off_days
            lop_days = total_calendar_days - paid_days
            
            old = f"present={rollup.present_days}, paid={rollup.paid_days}, wo={rollup.weekly_off_days}, ot={rollup.overtime_minutes}"
            
            rollup.present_days = working_days
            rollup.paid_days = paid_days
            rollup.weekly_off_days = weekly_off_days
            rollup.overtime_minutes = total_ot_minutes
            rollup.lop_days = total_calendar_days - paid_days
            
            new = f"present={rollup.present_days}, paid={rollup.paid_days}, wo={rollup.weekly_off_days}, ot={rollup.overtime_minutes}"
            print(f"  Emp {emp.id} ({emp.first_name}): BEFORE: {old}")
            print(f"  {'':>25} AFTER:  {new}")
            print(f"                            ({len(days)} punch days, {total_ot_minutes/60:.1f}h OT)")
        
        db.session.commit()
        print("\nRollups recalculated and committed.")
        
        print()
        print("=" * 60)
        print("STEP 2: Fix PayrollHierarchySettings")
        print("=" * 60)
        print("  Target: HRA=5%, Bonus=8.33%, LWW=5%, Canteen=162")
        
        settings = PayrollHierarchySetting.query.all()
        for s in settings:
            new_rules = dict(s.rules or {})
            new_rules['hra_percentage'] = 5
            new_rules['bonus_percentage'] = 8.33
            new_rules['lww_percentage'] = 5
            new_rules['canteen_deduction'] = 162
            s.rules = new_rules
            print(f"  Setting {s.id} (Desig {s.designation_id}): UPDATED")
        
        db.session.commit()
        print("\nSettings committed.")

if __name__ == "__main__":
    fix_all()
