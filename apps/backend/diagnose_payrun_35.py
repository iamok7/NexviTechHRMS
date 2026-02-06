
import sys
import os

# Adjust path to ensure imports work
sys.path.append('c:\\Users\\omkar\\Desktop\\HRMS\\apps\\backend')

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.payroll.pay_run import PayRun
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup
from hrms_api.models.employee import Employee
from hrms_api.models.payroll.cycle import PayCycle
from hrms_api.services.attendance_monthly_rollup_service import generate_monthly_rollups

app = create_app()
ctx = app.app_context()
ctx.push()

RUN_ID = 35

print(f"--- Diagnosing Pay Run {RUN_ID} ---")
run = PayRun.query.get(RUN_ID)
if not run:
    print(f"Pay Run {RUN_ID} not found!")
    sys.exit(1)

print(f"Run Details: Year={run.year}, Month={run.month}, Company={run.company_id}")
print(f"Cycle ID: {run.cycle_id}")

cycle = PayCycle.query.get(run.cycle_id)
if cycle:
    print(f"Cycle Scope -> Company: {cycle.company_id}, Client: {cycle.client_id}, Dept: {cycle.department_id}, Desig: {cycle.designation_id}")
else:
    print("Cycle not found!")

# 1. Check Eligible Employees
print("\n--- Checking Eligible Employees for Scope ---")
emp_query = Employee.query.filter_by(company_id=run.company_id)
if cycle and cycle.client_id:
    emp_query = emp_query.filter_by(client_id=cycle.client_id)
if cycle and cycle.department_id:
    emp_query = emp_query.filter_by(department_id=cycle.department_id)
if cycle and cycle.designation_id:
    emp_query = emp_query.filter_by(designation_id=cycle.designation_id)

eligible_emps = emp_query.count()
print(f"Total Eligible Employees in DB matching Scope: {eligible_emps}")
if eligible_emps == 0:
    print("CRITICAL: No employees match the Pay Cycle Scope!")

# 2. Check Existing Rollups
print("\n--- Checking Existing Attendance Rollups ---")
rollup_query = AttendanceMonthlyRollup.query.filter_by(
    company_id=run.company_id,
    year=run.year,
    month=run.month
)
total_rollups = rollup_query.count()
print(f"Total Rollups for {run.year}-{run.month}: {total_rollups}")

# Check Scoped Rollups
# We replicate the join from pay_run_service
scoped_rollup_query = rollup_query.join(Employee)
if cycle and cycle.client_id:
    scoped_rollup_query = scoped_rollup_query.filter(Employee.client_id == cycle.client_id)
    
scoped_count = scoped_rollup_query.count()
print(f"Rollups matching Cycle Scope: {scoped_count}")

# 3. Attempt Manual Generation
if scoped_count == 0:
    print("\n--- Attempting Manual Generation ---")
    try:
        result = generate_monthly_rollups(
            company_id=run.company_id,
            year=run.year,
            month=run.month,
            current_user_id=1,
            force=True
        )
        print("Generation Result:", result)
        
        # Check counts again
        new_total = rollup_query.count()
        new_scoped = scoped_rollup_query.count()
        print(f"After Generation -> Total: {new_total}, Scoped: {new_scoped}")
        
    except Exception as e:
        print(f"Generation Failed: {e}")
        import traceback
        traceback.print_exc()

