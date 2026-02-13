"""
Side-by-side comparison of Excel values vs System calculation for ALL employees.
Identifies exact mismatches.
"""
import json
import openpyxl
from decimal import Decimal

# Load Excel values
wb_v = openpyxl.load_workbook('/opt/NexviTechHRMS/Techpro Attendance Sample Salary Sheet.xlsx', data_only=True)
ws = wb_v[wb_v.sheetnames[0]]

# Load system data
from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.payroll.pay_run import PayRun, PayRunItem
from hrms_api.models.employee import Employee

app = create_app()
with app.app_context():
    run = PayRun.query.filter_by(company_id=3).first()
    if not run:
        print("No pay run found!")
        exit()
    
    items = PayRunItem.query.filter_by(pay_run_id=run.id).all()
    
    # Build system data by employee name
    sys_data = {}
    for item in items:
        emp = Employee.query.get(item.employee_id)
        if emp:
            name = f"{emp.first_name} {emp.last_name}".strip().upper()
            comps = item.components_json
            if isinstance(comps, str):
                comps = json.loads(comps)
            comp_map = {c['code']: c for c in comps}
            sys_data[name] = {
                'item': item,
                'comps': comp_map,
                'emp': emp
            }
    
    print(f"System employees: {list(sys_data.keys())}")
    
    # Excel data
    excel_employees = []
    for row_idx in range(6, ws.max_row + 1):
        emp_code = ws.cell(row=row_idx, column=2).value
        if not emp_code:
            continue
        name = str(ws.cell(row=row_idx, column=3).value).strip().upper()
        excel_employees.append({
            'name': name,
            'code': emp_code,
            'row': row_idx,
            'basic': ws.cell(row=row_idx, column=8).value,
            'spl_allow': ws.cell(row=row_idx, column=9).value,
            'basic_da': ws.cell(row=row_idx, column=10).value,
            'hra_master': ws.cell(row=row_idx, column=11).value,
            'washing': ws.cell(row=row_idx, column=12).value or 0,
            'perf_incentive': ws.cell(row=row_idx, column=13).value or 0,
            'other_allow': ws.cell(row=row_idx, column=14).value or 0,
            'other_incentive': ws.cell(row=row_idx, column=15).value or 0,
            'lww': ws.cell(row=row_idx, column=16).value or 0,
            'att_bonus': ws.cell(row=row_idx, column=17).value or 0,
            'gross_master': ws.cell(row=row_idx, column=18).value,
            'ot_rate': ws.cell(row=row_idx, column=19).value,
            'designation': ws.cell(row=row_idx, column=22).value,
            'working_days': ws.cell(row=row_idx, column=23).value,
            'paid_days': ws.cell(row=row_idx, column=24).value,
            'ot_hrs': ws.cell(row=row_idx, column=25).value or 0,
            # Earned
            'e_basic': ws.cell(row=row_idx, column=26).value,
            'e_spl': ws.cell(row=row_idx, column=27).value,
            'e_basic_spl': ws.cell(row=row_idx, column=28).value,
            'e_hra': ws.cell(row=row_idx, column=29).value,
            'e_washing': ws.cell(row=row_idx, column=30).value or 0,
            'e_perf': ws.cell(row=row_idx, column=31).value or 0,
            'e_other': ws.cell(row=row_idx, column=32).value or 0,
            'e_other_inc': ws.cell(row=row_idx, column=33).value or 0,
            'e_lww': ws.cell(row=row_idx, column=34).value or 0,
            'e_gross': ws.cell(row=row_idx, column=35).value or 0,
            'e_ot_amt': ws.cell(row=row_idx, column=36).value or 0,
            'e_att_bonus': ws.cell(row=row_idx, column=37).value or 0,
            'e_total_gross': ws.cell(row=row_idx, column=41).value,
            # Deductions
            'd_pf': ws.cell(row=row_idx, column=42).value or 0,
            'd_esi': ws.cell(row=row_idx, column=43).value or 0,
            'd_pt': ws.cell(row=row_idx, column=44).value or 0,
            'd_canteen': ws.cell(row=row_idx, column=46).value or 0,
            'd_total': ws.cell(row=row_idx, column=51).value or 0,
            'net': ws.cell(row=row_idx, column=52).value,
        })
    
    print(f"Excel employees: {[e['name'] for e in excel_employees]}")
    
    # Match by name substring
    print("\n" + "="*80)
    print("SIDE-BY-SIDE COMPARISON")
    print("="*80)
    
    for ex in excel_employees:
        # Try to match system employee by first name
        first_name = ex['name'].split()[0]
        matched = None
        for sname, sdata in sys_data.items():
            if first_name in sname:
                matched = (sname, sdata)
                break
        
        print(f"\n{'='*60}")
        print(f"EXCEL: {ex['name']} ({ex['code']}) - {ex['designation']}")
        
        if not matched:
            print(f"  *** NO SYSTEM MATCH FOUND ***")
            continue
        
        sname, sdata = matched
        item = sdata['item']
        comps = sdata['comps']
        emp = sdata['emp']
        
        print(f"SYSTEM: {sname} (Emp ID: {emp.id})")
        print()
        
        # Attendance
        print(f"  ATTENDANCE:")
        print(f"    Working Days:  Excel={ex['working_days']}  System=26(fixed)")
        print(f"    Paid Days:     Excel={ex['paid_days']}  System={item.paid_days}")
        pd_match = "✓" if float(ex['paid_days'] or 0) == float(item.paid_days or 0) else "✗ MISMATCH"
        print(f"    Paid Days Match: {pd_match}")
        print(f"    OT Hours:      Excel={ex['ot_hrs']}  System={item.overtime_minutes}")
        
        # Components
        def compare(label, excel_val, sys_code):
            ev = round(float(excel_val or 0), 2)
            sv = round(float(comps.get(sys_code, {}).get('amount', 0)), 2)
            match = "✓" if abs(ev - sv) < 1.0 else f"✗ DIFF={round(sv-ev, 2)}"
            print(f"    {label:25s}: Excel={ev:>12.2f}  System={sv:>12.2f}  {match}")
        
        print(f"\n  EARNINGS:")
        compare("Basic", ex['e_basic'], "BASIC")
        compare("Special Allowance", ex['e_spl'], "SPL_ALLOW")
        compare("HRA", ex['e_hra'], "HRA")
        compare("Other Allowance", float(ex['e_washing'] or 0) + float(ex['e_perf'] or 0) + float(ex['e_other'] or 0) + float(ex['e_other_inc'] or 0), "OTHER")
        compare("LWW", ex['e_lww'], "LWW")
        compare("OT Amount", ex['e_ot_amt'], "OT")
        compare("Bonus (CTC)", 0, "BONUS")  # Bonus is in CTC section in Excel, not monthly
        
        # Gross
        eg = round(float(ex['e_total_gross'] or 0), 2)
        sg = round(float(item.gross or 0), 2)
        match = "✓" if abs(eg - sg) < 1.0 else f"✗ DIFF={round(sg-eg, 2)}"
        print(f"    {'TOTAL GROSS':25s}: Excel={eg:>12.2f}  System={sg:>12.2f}  {match}")
        
        # Deductions
        print(f"\n  DEDUCTIONS:")
        compare("PF (12%)", ex['d_pf'], "")
        sp = round(float(item.pf or 0), 2)
        ep = round(float(ex['d_pf'] or 0), 2)
        match = "✓" if abs(ep - sp) < 1.0 else f"✗ DIFF={round(sp-ep, 2)}"
        print(f"    {'PF':25s}: Excel={ep:>12.2f}  System={sp:>12.2f}  {match}")
        
        se = round(float(item.esi or 0), 2)
        ee = round(float(ex['d_esi'] or 0), 2)
        match = "✓" if abs(ee - se) < 1.0 else f"✗ DIFF={round(se-ee, 2)}"
        print(f"    {'ESI':25s}: Excel={ee:>12.2f}  System={se:>12.2f}  {match}")
        
        spt = round(float(item.pt or 0), 2)
        ept = round(float(ex['d_pt'] or 0), 2)
        match = "✓" if abs(ept - spt) < 1.0 else f"✗ DIFF={round(spt-ept, 2)}"
        print(f"    {'PT':25s}: Excel={ept:>12.2f}  System={spt:>12.2f}  {match}")
        
        # Net
        en = round(float(ex['net'] or 0), 2)
        sn = round(float(item.net or 0), 2)
        match = "✓" if abs(en - sn) < 1.0 else f"✗ DIFF={round(sn-en, 2)}"
        print(f"\n    {'NET SALARY':25s}: Excel={en:>12.2f}  System={sn:>12.2f}  {match}")

print("\n\nDone.")
