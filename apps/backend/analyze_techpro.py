import pandas as pd

df = pd.read_excel(r'C:\Users\omkar\Desktop\HRMS\apps\Techpro Attendance Format.xlsx', sheet_name=0, header=None)

print("=== SHEET STRUCTURE ANALYSIS ===")
print(f"Shape: {df.shape}")
print()

# Print first 10 rows with indices
print("=== FIRST 10 ROWS ===")
for row_idx in range(min(10, len(df))):
    print(f"Row {row_idx}:")
    for col_idx in range(min(10, len(df.columns))):
        val = df.iloc[row_idx, col_idx]
        print(f"  Col {col_idx}: {repr(val)}")
    print()

# Find header row (row with SrNo)
print("=== LOOKING FOR HEADER ROW ===")
for row_idx in range(min(10, len(df))):
    if df.iloc[row_idx, 0] == 'SrNo':
        print(f"Header row found at index: {row_idx}")
        print("Header values (first 30 cols):")
        for col_idx in range(min(30, len(df.columns))):
            val = df.iloc[row_idx, col_idx]
            print(f"  Col {col_idx}: {repr(val)}")
        break

# Find date columns
print("\n=== DATE COLUMNS ===")
for row_idx in range(min(5, len(df))):
    row = df.iloc[row_idx]
    date_cols = []
    for col_idx, val in enumerate(row):
        if pd.notna(val) and isinstance(val, pd.Timestamp):
            date_cols.append((col_idx, val.strftime('%Y-%m-%d')))
    if date_cols:
        print(f"Row {row_idx} has dates in columns: {date_cols[:10]}...")
        break
