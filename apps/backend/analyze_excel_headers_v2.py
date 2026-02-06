import pandas as pd
import sys

# Path to the excel file
file_path = r"C:\Users\omkar\Desktop\HRMS\apps\11.XYZ PAYMENT SHEET AUG- 25 FINAL.xlsx"

try:
    # Read the first few rows to inspect headers
    df = pd.read_excel(file_path, header=None, nrows=10)
    
    print("--- RAW HEADERS PREVIEW (First 10 rows) ---")
    print(df.to_string())
    print("\n--- DETAILED ANALYSIS ---")
    
    # Attempt to intelligently find the header row
    # Usually headers are rows with many non-null string values
    header_row_idx = 0
    max_non_null = 0
    
    for i in range(10):
        non_null = df.iloc[i].count()
        if non_null > max_non_null:
            max_non_null = non_null
            header_row_idx = i
            
    print(f"Likely header row index: {header_row_idx}")
    
    # Reload with correct header
    df_headers = pd.read_excel(file_path, header=header_row_idx, nrows=0)
    print("\nCorrected Column Headers:")
    for col in df_headers.columns:
        print(f"- {col}")

except Exception as e:
    print(f"Error reading file: {e}")
