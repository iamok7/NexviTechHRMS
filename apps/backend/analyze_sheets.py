import pandas as pd
import os

files = [
    r"C:\Users\omkar\Desktop\HRMS\apps\6.NEXVITECH COMPLIANCE WORKING SEPT-2025.xlsx",
    r"C:\Users\omkar\Desktop\HRMS\apps\21_ATTENDANCE_MONTHLY_20251126_123246.xlsx"
]

with open("analysis_results.txt", "w", encoding="utf-8") as outfile:
    for f in files:
        outfile.write(f"\n{'='*50}\n")
        outfile.write(f"ANALYZING: {os.path.basename(f)}\n")
        outfile.write(f"{'='*50}\n")
        
        if not os.path.exists(f):
            outfile.write(f"ERROR: File not found at {f}\n")
            continue
            
        try:
            xls = pd.ExcelFile(f)
            outfile.write(f"Sheet Names: {xls.sheet_names}\n")
            
            for sheet in xls.sheet_names:
                outfile.write(f"\n--- SHEET: {sheet} ---\n")
                df = pd.read_excel(xls, sheet_name=sheet, nrows=5)
                outfile.write("Columns:\n")
                for col in df.columns:
                    outfile.write(f"  - {col}\n")
                outfile.write("\nSample Data (First 2 rows):\n")
                outfile.write(df.head(2).to_string())
                outfile.write("\n")
                
        except Exception as e:
            outfile.write(f"ERROR reading file: {e}\n")
