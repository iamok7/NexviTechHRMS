from hrms_api.wsgi import app
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.models.payroll.cycle import PayCycle
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.employee import Employee
from hrms_api.extensions import db

def debug_data():
    ctx = app.app_context()
    ctx.push()
    
    print("--- DEBUG DATA STATE ---")
    
    # Check Cycle
    cycle = PayCycle.query.first() # Using first as simulation did
    if not cycle:
        print("No Cycle found!")
        return
        
    print(f"CYCLE: ID={cycle.id}, Name={cycle.name}")
    print(f" - Scope: Dept={cycle.department_id}, Client={cycle.client_id}, Desig={cycle.designation_id}")
    
    # Check Emp 120
    emp = Employee.query.get(120)
    if emp:
        print(f"EMPLOYEE 120: Dept={emp.department_id}, Client={emp.client_id}, Desig={emp.designation_id}")
    else:
        print("Employee 120 Not Found")
        
    # Check Rollup
    rollup = AttendanceMonthlyRollup.query.filter_by(employee_id=120, month=12, year=2025).first()
    if rollup:
        print(f"ROLLUP: ID={rollup.id}, Status={rollup.status}, Company={rollup.company_id}")
    else:
        print("ROLLUP: Not Found for Dec 2025")
        
    # Check Query Match
    print("--- MATCH CHECK ---")
    match_dept = (cycle.department_id is None) or (cycle.department_id == emp.department_id)
    match_client = (cycle.client_id is None) or (cycle.client_id == emp.client_id)
    match_desig = (cycle.designation_id is None) or (cycle.designation_id == emp.designation_id)
    match_status = (rollup and rollup.status == 'locked')
    
    print(f"Match Dept: {match_dept}")
    print(f"Match Client: {match_client}")
    print(f"Match Desig: {match_desig}")
    print(f"Match Status: {match_status}")
    
    if match_dept and match_client and match_desig and match_status:
        print("SHOULD PROCESS: YES")
    else:
        print("SHOULD PROCESS: NO")

if __name__ == "__main__":
    debug_data()
