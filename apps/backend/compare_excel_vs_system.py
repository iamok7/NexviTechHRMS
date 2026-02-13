"""
Deep comparison: Extract EVERY column value from Excel for all employees
and compare against what our pay_run_service calculates.
"""
import openpyxl
import json

# Load with formulas
wb = openpyxl.load_workbook('/opt/NexviTechHRMS/Techpro Attendance Sample Salary Sheet.xlsx', data_only=False)
# Load with values
wb_v = openpyxl.load_workbook('/opt/NexviTechHRMS/Techpro Attendance Sample Salary Sheet.xlsx', data_only=True)

ws = wb[wb.sheetnames[0]]
ws_v = wb_v[wb_v.sheetnames[0]]

# First, print the complete header mapping
print("="*80)
print("COMPLETE HEADER MAPPING")
print("="*80)

# Headers are in rows 2 and 3 (merged header groups + individual column names)
headers = {}
for col_idx in range(1, ws.max_column + 1):
    r2 = ws.cell(row=2, column=col_idx).value
    r3 = ws.cell(row=3, column=col_idx).value
    r4 = ws.cell(row=4, column=col_idx).value
    r5 = ws.cell(row=5, column=col_idx).value
    header = r5 or r4 or r3 or r2
    if header:
        headers[col_idx] = str(header).strip()
        
for col_idx, name in sorted(headers.items()):
    print(f"  Col {col_idx:2d} ({openpyxl.utils.get_column_letter(col_idx):>3s}): {name}")

# Now extract all data rows with VALUES
print("\n" + "="*80)
print("ALL EMPLOYEE DATA (VALUES)")
print("="*80)

for row_idx in range(6, ws_v.max_row + 1):
    # Check if row has data
    emp_code = ws_v.cell(row=row_idx, column=2).value
    if not emp_code:
        continue
    
    name = ws_v.cell(row=row_idx, column=3).value
    print(f"\n--- Row {row_idx}: {emp_code} - {name} ---")
    
    # Master Data
    basic = ws_v.cell(row=row_idx, column=8).value
    spl_allow = ws_v.cell(row=row_idx, column=9).value
    basic_da = ws_v.cell(row=row_idx, column=10).value
    hra_master = ws_v.cell(row=row_idx, column=11).value
    washing = ws_v.cell(row=row_idx, column=12).value
    perf_incentive = ws_v.cell(row=row_idx, column=13).value
    other_allow = ws_v.cell(row=row_idx, column=14).value
    other_incentive = ws_v.cell(row=row_idx, column=15).value
    lww = ws_v.cell(row=row_idx, column=16).value
    att_bonus = ws_v.cell(row=row_idx, column=17).value
    gross_master = ws_v.cell(row=row_idx, column=18).value
    ot_rate = ws_v.cell(row=row_idx, column=19).value
    per_day_rate = ws_v.cell(row=row_idx, column=20).value
    total_gross_21 = ws_v.cell(row=row_idx, column=21).value
    designation = ws_v.cell(row=row_idx, column=22).value
    working_days = ws_v.cell(row=row_idx, column=23).value
    paid_days = ws_v.cell(row=row_idx, column=24).value
    ot_hrs = ws_v.cell(row=row_idx, column=25).value
    
    print(f"  MASTER: Basic={basic}, DA/SplAllow={spl_allow}, Basic+DA={basic_da}")
    print(f"  MASTER: HRA={hra_master}, Washing={washing}, PerfIncentive={perf_incentive}")
    print(f"  MASTER: OtherAllow={other_allow}, OtherIncentive={other_incentive}, LWW={lww}")
    print(f"  MASTER: AttBonus={att_bonus}, Gross={gross_master}")
    print(f"  MASTER: OT Rate={ot_rate}, Designation={designation}")
    print(f"  ATTENDANCE: WorkingDays={working_days}, PaidDays={paid_days}, OT Hrs={ot_hrs}")
    
    # HRA formula
    hra_formula = ws.cell(row=row_idx, column=11).value
    print(f"  HRA formula: {hra_formula}")
    
    # Earning Part (Pro-rata)
    e_basic = ws_v.cell(row=row_idx, column=26).value
    e_spl = ws_v.cell(row=row_idx, column=27).value
    e_basic_spl = ws_v.cell(row=row_idx, column=28).value
    e_hra = ws_v.cell(row=row_idx, column=29).value
    e_washing = ws_v.cell(row=row_idx, column=30).value
    e_perf = ws_v.cell(row=row_idx, column=31).value
    e_other = ws_v.cell(row=row_idx, column=32).value
    e_other_inc = ws_v.cell(row=row_idx, column=33).value
    e_lww = ws_v.cell(row=row_idx, column=34).value
    e_gross = ws_v.cell(row=row_idx, column=35).value
    e_ot_amt = ws_v.cell(row=row_idx, column=36).value
    e_att_bonus = ws_v.cell(row=row_idx, column=37).value
    e_total_gross = ws_v.cell(row=row_idx, column=41).value
    
    print(f"\n  EARNED: Basic={e_basic}, Spl={e_spl}, Basic+Spl={e_basic_spl}")
    print(f"  EARNED: HRA={e_hra}, Washing={e_washing}, PerfInc={e_perf}")
    print(f"  EARNED: OtherAllow={e_other}, OtherInc={e_other_inc}, LWW={e_lww}")
    print(f"  EARNED: Gross(excl OT)={e_gross}, OT Amt={e_ot_amt}, AttBonus={e_att_bonus}")
    print(f"  EARNED: TOTAL GROSS={e_total_gross}")
    
    # Deductions
    d_pf = ws_v.cell(row=row_idx, column=42).value
    d_esi = ws_v.cell(row=row_idx, column=43).value
    d_pt = ws_v.cell(row=row_idx, column=44).value
    d_mlwf = ws_v.cell(row=row_idx, column=45).value
    d_canteen = ws_v.cell(row=row_idx, column=46).value
    d_uniform = ws_v.cell(row=row_idx, column=47).value
    d_shoes = ws_v.cell(row=row_idx, column=48).value
    d_debit = ws_v.cell(row=row_idx, column=49).value
    d_advance = ws_v.cell(row=row_idx, column=50).value
    d_total = ws_v.cell(row=row_idx, column=51).value
    net = ws_v.cell(row=row_idx, column=52).value
    
    print(f"\n  DEDUCTIONS: PF={d_pf}, ESI={d_esi}, PT={d_pt}, MLWF={d_mlwf}")
    print(f"  DEDUCTIONS: Canteen={d_canteen}, Uniform={d_uniform}, Shoes={d_shoes}")
    print(f"  DEDUCTIONS: Debit={d_debit}, Advance={d_advance}")
    print(f"  DEDUCTIONS: TOTAL={d_total}")
    print(f"  NET SALARY: {net}")

print("\n\nDone.")
