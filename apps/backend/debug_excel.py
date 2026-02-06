import pandas as pd
try:
    df = pd.read_excel(r"C:\Users\omkar\Desktop\HRMS\apps\employee_import_template_filled_20.xlsx")
    print("Columns found in Excel:")
    for col in df.columns:
        print(f"'{col}'")
except Exception as e:
    print(f"Error reading excel: {e}")
