
import pandas as pd
import os

files = [
    r"C:\Users\omkar\Desktop\HRMS\apps\21_ATTENDANCE_MONTHLY_20251126_123246.xlsx",
    r"C:\Users\omkar\Desktop\HRMS\apps\23_PAYROLL_COMPLIANCE_MONTHLY_20251129_062438.xlsx"
]

for f in files:
    print(f"--- Analyzing {os.path.basename(f)} ---")
    try:
        df = pd.read_excel(f, nrows=0) # Read only header
        print("Columns:")
        for col in df.columns:
            print(f"  - {col}")
    except Exception as e:
        print(f"Error reading {f}: {e}")
    print("\n" + "="*50 + "\n")
