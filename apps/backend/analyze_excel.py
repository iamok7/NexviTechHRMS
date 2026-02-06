
import pandas as pd
import sys

try:
    file_path = r'C:\Users\omkar\Desktop\HRMS\apps\6.NEXVITECH COMPLIANCE WORKING SEPT-2025.xlsx'
    
    pd.set_option('display.max_columns', None)
    pd.set_option('display.width', 1000)
    pd.set_option('display.max_colwidth', None)
    
    # Read rows 5 to 7
    df = pd.read_excel(file_path, header=None, skiprows=5, nrows=3)
    
    print("--- POTENTIAL HEADERS (5,6,7) ---")
    for idx, row in df.iterrows():
        print(f"Row {idx+5}: {row.tolist()}")
        
except Exception as e:
    print(f"Error: {e}")
