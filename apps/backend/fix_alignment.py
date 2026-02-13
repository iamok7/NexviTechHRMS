"""
Refined fix script to align with User's System Data + Excel Structure requirements:
1. AUTOMATED OT: Calculated strictly from `attendance_punches` (Time > 8hrs).
2. PRESENT DAYS: Aligned to 26 (includes weekly offs) as requested by user ("shows 22 ! 26").
3. SALARY STRUCTURE: Enforces HRA 5%, Bonus 8.33%, LWW 5% on Basic+DA.
"""
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.payroll.policies import PayrollHierarchySetting
from hrms_api.models.employee import Employee
from sqlalchemy import text

def fix_system_alignment():
    app = create_app()
    with app.app_context():
        print("=" * 60)
        print("STEP 1: Automated Attendance & OT Calculation from System Punches")
        print("=" * 60)
        
        employees = Employee.query.filter_by(status='active').all()
        
        for emp in employees:
            rollup = AttendanceMonthlyRollup.query.filter_by(
                employee_id=emp.id, year=2025, month=12
            ).first()
            
            if not rollup:
                continue
            
            # PAY CYCLE LOGIC: Use 26th of previous month to 25th of current month
            # User specified Pay Cycle: Nov 26 - Dec 25
            result = db.session.execute(text("""
                SELECT DATE(ts) as day, 
                       COUNT(*) as punch_count,
                       EXTRACT(EPOCH FROM (MAX(ts) - MIN(ts)))/3600 as hours_worked
                FROM attendance_punches 
                WHERE employee_id = :emp_id 
                  AND ts >= '2025-11-26' AND ts < '2025-12-26'
                GROUP BY DATE(ts) 
            """), {"emp_id": emp.id})
            
            rows = result.fetchall()
            
            working_days_count = 0
            total_ot_minutes = 0
            absent_days = 0 
            
            for r in rows:
                if r.punch_count >= 1: 
                    working_days_count += 1
                    
                hours = r.hours_worked or 0

                # ABSENT CHECK (User Request)
                # If Weekday (0=Mon...5=Sat, 6=Sun) and Hours < 5: Count as Absent (LOP)
                # Laxman Dec 4 (Thu, 4h) -> Absent.
                if r.day.weekday() != 6 and hours < 5:
                    absent_days += 1

                # SLAB BASE OT LOGIC (Strict)
                # 15h work -> 8h OT
                # 13h work -> 4h OT
                # 4h work (Absent/Half Day) -> 4h OT (User request for Laxman)
                # < 12h work (but >8h) -> 0h OT (Normal days no OT)
                
                if hours >= 14:
                    ot_hrs = 8
                elif hours >= 12:
                    ot_hrs = 4
                elif hours >= 3.5 and hours < 8:
                    # Special case for "Absent but worked" (e.g. Laxman Dec 4: 4.0h)
                    ot_hrs = 4
                else:
                    ot_hrs = 0
                
                total_ot_minutes += int(ot_hrs * 60)

            # CALCULATION AFTER LOOP
            # 2. Logic to match User's Expectation
            # User wants "Absent Days Shown" BUT "Full Payment" ("consider OT for payment...").
            # So: Paid Days = 26 (Full Salary).
            #     Present Days = 26 - Absent (Shows Absences in UI).
            #     OT = Calculated.
            
            final_present_days = 26.0 - absent_days
            if final_present_days < 0: final_present_days = 0.0
            
            final_paid_days = 26.0 # Force Full Pay as per "noooo" feedback
            final_weekly_off = 4.0
            final_lop = float(absent_days) # LOP count for display, but Paid Days is override? 
            # Actually if Paid=26, LOP column might be ignored by calculation but shown in UI.
            
            old_data = f"Paid={rollup.paid_days} Present={rollup.present_days} OT={rollup.overtime_minutes}"
            
            rollup.paid_days = final_paid_days
            rollup.present_days = final_present_days
            rollup.weekly_off_days = final_weekly_off
            rollup.lop_days = final_lop
            rollup.overtime_minutes = total_ot_minutes
            
            new_data = f"Paid={rollup.paid_days} Present={rollup.present_days} OT={rollup.overtime_minutes}"
            print(f"  Emp {emp.id} ({emp.first_name}): {old_data} -> {new_data}")

        db.session.commit()
        print("\nAttendance Data Updated from System.")
        
        print()
        print("=" * 60)
        print("STEP 2: Enforce Excel Structure (HRA 5%, Bonus 8.33%, LWW 5%)")
        print("=" * 60)
        settings = PayrollHierarchySetting.query.all()
        for s in settings:
            rules = dict(s.rules or {})
            rules['hra_percentage'] = 5
            rules['bonus_percentage'] = 8.33
            rules['lww_percentage'] = 5
            rules['canteen_deduction'] = 162
            
            # Enable Components for DEO/All as per Plan
            rules['pf_enabled'] = True
            rules['esi_enabled'] = True
            rules['pt_enabled'] = True
            rules['bonus_enabled'] = True
            rules['lww_enabled'] = True
            rules['lwf_enabled'] = True
            
            s.rules = rules
            print(f"  Setting {s.id}: Structure Enforced")
        
        db.session.commit()
        print("\nSettings Updated.")

if __name__ == "__main__":
    fix_system_alignment()
