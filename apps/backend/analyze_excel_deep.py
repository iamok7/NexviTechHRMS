"""
Analyze the Techpro Excel sheet to extract all salary calculation formulas.
"""
import openpyxl
import json

wb = openpyxl.load_workbook('/opt/NexviTechHRMS/Techpro Attendance Sample Salary Sheet.xlsx', data_only=False)
print(f"Sheet names: {wb.sheetnames}")

for sname in wb.sheetnames:
    ws = wb[sname]
    print(f"\n{'='*60}")
    print(f"Sheet: {sname}")
    print(f"Dimensions: {ws.dimensions}")
    print(f"Max Row: {ws.max_row}, Max Col: {ws.max_column}")
    
    # Print header row(s)
    print(f"\n--- Headers ---")
    for row_idx in range(1, min(4, ws.max_row + 1)):
        row_data = []
        for col_idx in range(1, ws.max_column + 1):
            cell = ws.cell(row=row_idx, column=col_idx)
            val = cell.value
            if val is not None:
                row_data.append(f"Col{col_idx}: {val}")
        if row_data:
            print(f"Row {row_idx}: {', '.join(row_data)}")
    
    # Print data rows (first 5)
    print(f"\n--- Data Rows ---")
    for row_idx in range(4, min(10, ws.max_row + 1)):
        row_data = []
        for col_idx in range(1, ws.max_column + 1):
            cell = ws.cell(row=row_idx, column=col_idx)
            val = cell.value
            if val is not None:
                row_data.append(f"Col{col_idx}: {val}")
        if row_data:
            print(f"Row {row_idx}: {', '.join(row_data)}")

    # Find formulas
    print(f"\n--- Formulas (first data row) ---")
    for row_idx in range(4, min(6, ws.max_row + 1)):
        for col_idx in range(1, ws.max_column + 1):
            cell = ws.cell(row=row_idx, column=col_idx)
            if cell.value and isinstance(cell.value, str) and cell.value.startswith('='):
                header_cell = ws.cell(row=3, column=col_idx)
                header = header_cell.value or ws.cell(row=2, column=col_idx).value or f"Col{col_idx}"
                print(f"  [{header}] Row {row_idx}, Col {col_idx}: {cell.value}")

# Also load with data_only=True to get computed values
wb_data = openpyxl.load_workbook('/opt/NexviTechHRMS/Techpro Attendance Sample Salary Sheet.xlsx', data_only=True)
for sname in wb_data.sheetnames:
    ws = wb_data[sname]
    print(f"\n{'='*60}")
    print(f"Sheet (VALUES): {sname}")
    
    # Print first 3 data rows with values
    for row_idx in range(4, min(7, ws.max_row + 1)):
        row_data = []
        for col_idx in range(1, ws.max_column + 1):
            cell = ws.cell(row=row_idx, column=col_idx)
            val = cell.value
            if val is not None:
                header = ws.cell(row=3, column=col_idx).value or ws.cell(row=2, column=col_idx).value or f"Col{col_idx}"
                row_data.append(f"{header}={val}")
        if row_data:
            print(f"Row {row_idx}: {', '.join(row_data)}")
