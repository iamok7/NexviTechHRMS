import pandas as pd
import os
from datetime import date

def generate_dummy_data():
    os.makedirs("data/nexvitech", exist_ok=True)
    
    # 1. Attendance Excel
    # Columns: Emp Code, Name, Department, Designation, Location, Grade, Email, 1..31
    data = []
    for i in range(1, 6):
        row = {
            "Emp Code": f"NEX-{1000+i}",
            "Name": f"Employee {i}",
            "Department": "Engineering" if i % 2 == 0 else "Sales",
            "Designation": "Developer" if i % 2 == 0 else "Executive",
            "Location": "Pune HQ",
            "Grade": "G1",
            "Email": f"employee.{i}@nexvitech.in"
        }
        # Attendance for Aug 2025 (31 days)
        for d in range(1, 32):
            # Weekends (Aug 2025: 2,3, 9,10, 16,17, 23,24, 30,31 are Sat/Sun)
            # 2025-08-01 is Friday.
            # 2=Sat, 3=Sun
            dt = date(2025, 8, d)
            if dt.weekday() >= 5:
                row[d] = "WO"
            else:
                row[d] = "P" # Present
        data.append(row)
        
    df_att = pd.DataFrame(data)
    df_att.to_excel("data/nexvitech/11.XYZ Attendance Aug 2025.xlsx", index=False)
    print("Created Attendance Excel")

    # 2. Compliance Excel
    # Structure for PF, ESIC, PT
    # We'll use a simple format that the seeder will be expected to parse
    
    # PF Sheet
    pf_data = [{
        "Type": "PF",
        "Employee Rate": 0.12,
        "Employer Rate": 0.13,
        "Threshold": 15000,
        "Base": "BASIC_DA"
    }]
    df_pf = pd.DataFrame(pf_data)
    
    # ESIC Sheet
    esic_data = [{
        "Type": "ESIC",
        "Employee Rate": 0.0075,
        "Employer Rate": 0.0325,
        "Threshold": 21000,
        "Base": "GROSS"
    }]
    df_esic = pd.DataFrame(esic_data)
    
    # PT Sheet (MH Slabs)
    pt_data = [
        {"Min": 0, "Max": 7500, "Amount": 0},
        {"Min": 7501, "Max": 10000, "Amount": 175},
        {"Min": 10001, "Max": 999999, "Amount": 200, "Note": "2500 in Feb"} # Simplified
    ]
    df_pt = pd.DataFrame(pt_data)
    
    with pd.ExcelWriter("data/nexvitech/6.NEXVITECH COMPLIANCE WORKING SEPT-2025.xlsx") as writer:
        df_pf.to_excel(writer, sheet_name="PF", index=False)
        df_esic.to_excel(writer, sheet_name="ESIC", index=False)
        df_pt.to_excel(writer, sheet_name="PT", index=False)
        
    print("Created Compliance Excel")

if __name__ == "__main__":
    generate_dummy_data()
