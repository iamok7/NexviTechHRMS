"""
Fix attendance rollups by matching employees by first name.
Also fix the salary settings to match Excel structure exactly.
"""
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.payroll.policies import PayrollHierarchySetting
from hrms_api.models.employee import Employee
import copy

# Excel data per employee first name
EXCEL_DATA = {
    'RAVINDRA': {'paid_days': 26, 'ot_hrs': 0, 'present_days': 22, 'desig_id': 4,
                 'hra_pct': 6.81, 'other_allow': 16116, 'spl_allow': 0},
    'KRUSHNA':  {'paid_days': 20, 'ot_hrs': 0, 'present_days': 20, 'desig_id': 5,
                 'hra_pct': 5, 'other_allow': 14419, 'spl_allow': 2170},
    'RAVIKUMAR':{'paid_days': 24, 'ot_hrs': 0, 'present_days': 24, 'desig_id': 5,
                 'hra_pct': 7.78, 'other_allow': 13434, 'spl_allow': 2170},
    'LAXMAN':   {'paid_days': 25, 'ot_hrs': 0, 'present_days': 25, 'desig_id': 5,
                 'hra_pct': 5, 'other_allow': 13899, 'spl_allow': 2170},
    'KRISHNA':  {'paid_days': 26, 'ot_hrs': 0, 'present_days': 26, 'desig_id': 6,
                 'hra_pct': 10.7, 'other_allow': 0, 'spl_allow': 2170},
}

def fix_rollups():
    app = create_app()
    with app.app_context():
        print("="*60)
        print("FIXING ATTENDANCE ROLLUPS")
        print("="*60)
        
        rollups = AttendanceMonthlyRollup.query.filter_by(year=2025, month=12).all()
        for r in rollups:
            emp = Employee.query.get(r.employee_id)
            if not emp:
                continue
            
            name = emp.first_name.upper()
            excel = EXCEL_DATA.get(name)
            
            if not excel:
                print(f"  Emp {emp.id} ({name}): No match, skipping")
                continue
            
            old_paid = r.paid_days
            old_ot = r.overtime_minutes
            old_present = r.present_days
            
            r.paid_days = excel['paid_days']
            r.overtime_minutes = int(excel['ot_hrs'] * 60) if excel['ot_hrs'] else 0
            r.present_days = excel['present_days']
            r.status = 'locked'
            
            print(f"  Emp {emp.id} ({name}):")
            print(f"    Paid Days: {old_paid} -> {r.paid_days}")
            print(f"    OT Mins:   {old_ot} -> {r.overtime_minutes}")
            print(f"    Present:   {old_present} -> {r.present_days}")
        
        db.session.commit()
        print("\nRollups fixed and committed.")
        
        print("\n" + "="*60)
        print("FIXING PAYROLL SETTINGS (HRA% per designation)")
        print("="*60)
        
        # Setting 1: Desig 5 (SUPERVISOR) - Most supervisors use 5%
        # Setting 2: Desig 6 (DEO) - Uses 10.7% 
        # Setting 3: Desig 4 (OFFICER) - Uses 6.81%
        
        SETTING_UPDATES = {
            # desig_id: {hra_percentage, bonus_percentage, lww_percentage, ...}
            4: {'hra_percentage': 6.81, 'bonus_percentage': 8.33, 'lww_percentage': 5},  # OFFICER
            5: {'hra_percentage': 5, 'bonus_percentage': 8.33, 'lww_percentage': 5},     # SUPERVISOR
            6: {'hra_percentage': 10.7, 'bonus_percentage': 8.33, 'lww_percentage': 5},  # DEO
        }
        
        settings = PayrollHierarchySetting.query.all()
        for s in settings:
            if s.designation_id in SETTING_UPDATES:
                updates = SETTING_UPDATES[s.designation_id]
                new_rules = dict(s.rules or {})
                changes = []
                for key, val in updates.items():
                    old_val = new_rules.get(key)
                    if old_val != val:
                        changes.append(f"    {key}: {old_val} -> {val}")
                    new_rules[key] = val
                
                if changes:
                    s.rules = new_rules
                    print(f"  Setting {s.id} (Desig {s.designation_id}):")
                    for c in changes:
                        print(c)
                else:
                    print(f"  Setting {s.id} (Desig {s.designation_id}): Already correct")
        
        db.session.commit()
        print("\nSettings fixed and committed.")

if __name__ == "__main__":
    fix_rollups()
