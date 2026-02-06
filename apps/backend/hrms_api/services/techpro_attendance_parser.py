"""
Techpro Attendance Format Parser (Simplified)

Parses the specific Excel format used by Techpro Enterprises.
Uses dates EXACTLY as they appear in the Excel - no projection.

Structure:
- Row 0: Company name
- Row 1: Title  
- Row 2: Headers (SrNo, EmpNo, Name, Gender, Joined On, Designation, ..., Dates)
- Row 3: Secondary header
- Row 4, 6, 8...: Employee Status rows (P, WO, AB, etc.)
- Row 5, 7, 9...: Overtime/Hours rows (numeric hours)
"""

import pandas as pd
from datetime import datetime, timedelta, date as date_type
from typing import List, Dict, Tuple, Optional
from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.attendance_punch import AttendancePunch
from flask import current_app


def parse_techpro_excel(file_path_or_buffer, target_month: Optional[str] = None) -> Dict:
    """
    Parse Techpro attendance Excel. Uses dates exactly as they appear in Excel.
    target_month parameter is now IGNORED - dates are taken directly from Excel.
    """
    try:
        df = pd.read_excel(file_path_or_buffer, sheet_name=0, header=None)
        current_app.logger.info(f"Excel loaded: {df.shape[0]} rows x {df.shape[1]} cols")
    except Exception as e:
        return {
            "success": False,
            "error": f"Failed to read Excel file: {str(e)}",
            "parsed_rows": [],
            "errors": []
        }
    
    # Find header row (row with 'SrNo' in column 0)
    header_row_idx = None
    for idx in range(min(10, len(df))):
        cell_val = df.iloc[idx, 0]
        if pd.notna(cell_val) and str(cell_val).strip() == 'SrNo':
            header_row_idx = idx
            break
    
    if header_row_idx is None:
        return {
            "success": False,
            "error": "Could not find header row with 'SrNo'",
            "parsed_rows": [],
            "errors": []
        }
    
    current_app.logger.info(f"Header row at index: {header_row_idx}")
    
    # Extract date columns - find ALL columns that have date values
    date_columns = {}
    ignored_headers = ['WO', 'DAYS', 'PH', 'PRESENT', 'CO', 'PAID LEAVES', 'SAT', 'NPD', 'SW', 'AB', 'TOTAL', 'OT']
    
    for col_idx in range(len(df.columns)):
        val = df.iloc[header_row_idx, col_idx]
        
        # Check various date types
        if pd.isna(val):
            continue
            
        # Explicitly ignore known summary headers
        val_str = str(val).strip().upper()
        if val_str in ignored_headers:
            continue
            
        extracted_date = None
        if isinstance(val, pd.Timestamp):
            extracted_date = val.date()
        elif isinstance(val, datetime):
            extracted_date = val.date()
        elif isinstance(val, date_type):
            extracted_date = val
            
        if extracted_date:
            date_columns[col_idx] = extracted_date
    
    if not date_columns:
        return {
            "success": False,
            "error": "No date columns found in header row",
            "parsed_rows": [],
            "errors": []
        }
    
    sorted_dates = sorted(date_columns.values())
    current_app.logger.info(f"Found {len(date_columns)} dates: {sorted_dates[0]} to {sorted_dates[-1]}")
    
    # Parse employee rows
    parsed_rows = []
    errors = []
    employees_found = set()
    employees_not_found = set()
    
    data_start_row = header_row_idx + 2
    current_app.logger.info(f"Data starts at row {data_start_row}")
    
    row_idx = data_start_row
    while row_idx < len(df):
        status_row = df.iloc[row_idx]
        
        # Check if this is an employee row (has employee number in col 1)
        # Some sheets have empty rows, skip them
        if row_idx + 1 >= len(df):
             break

        emp_no_raw = status_row.iloc[1]
        if pd.isna(emp_no_raw):
            row_idx += 1
            continue
            
        # Get OT row (next row)
        ot_row = df.iloc[row_idx + 1] if row_idx + 1 < len(df) else None
        
        # Convert employee number to string
        if isinstance(emp_no_raw, float):
            emp_no_str = str(int(emp_no_raw))
        else:
            emp_no_str = str(emp_no_raw).strip()
        
        if not emp_no_str: # Skip empty strings
             row_idx += 1
             continue

        emp_name = status_row.iloc[2] if pd.notna(status_row.iloc[2]) else ""
        
        # Look up employee
        employee = Employee.query.filter(Employee.code == emp_no_str).first()
        
        if not employee:
            employees_not_found.add(emp_no_str)
            errors.append({
                "row": row_idx + 1,
                "emp_no": emp_no_str,
                "emp_name": str(emp_name),
                "message": f"Employee {emp_no_str} not found in database"
            })
            row_idx += 2  # Skip both status and OT row
            continue
        
        employees_found.add(emp_no_str)
        
        # Process each date column
        for col_idx, the_date in date_columns.items():
            # Get status
            status_cell = status_row.iloc[col_idx]
            status = str(status_cell).strip().upper() if pd.notna(status_cell) else ""
            
            # Get OT hours
            ot_hours = 0.0
            if ot_row is not None:
                ot_cell = ot_row.iloc[col_idx]
                if pd.notna(ot_cell):
                    ot_str = str(ot_cell).strip()
                    # Skip non-numeric labels
                    if ot_str.upper() not in ['OT', 'DAY', 'NAN', '']:
                        try:
                            ot_hours = float(ot_str)
                            if ot_hours > 0:
                                current_app.logger.info(f"READ OT: Emp {emp_no_str} Date {the_date} [Excel Row {row_idx + 2}, Col {col_idx + 1}] Val={ot_hours} Status={status}")
                        except ValueError:
                            pass
            
            # CONSISTENCY FIX (WHITELIST):
            # Only allow OT for 'P' (Present) and 'AB' (Absent) as per user rules.
            # Force OT=0 for everything else (WO, Holidays, unknown).
            # Using print() for immediate console feedback.
            if ot_hours > 0:
                print(f"DEBUG EXCEL: Emp {emp_no_str} Date {the_date} Status='{status}' RawOT={ot_hours}")
                
                if status not in ['P', 'AB']:
                     print(f"-> SUPPRESSING OT (Status '{status}' is not P/AB)")
                     ot_hours = 0.0

            # Record if valid
            if status in ['P', 'WO', 'AB', 'PL', 'CL', 'SL'] or ot_hours > 0:
                parsed_rows.append({
                    "company_id": employee.company_id,
                    "employee_id": employee.id,
                    "employee_code": emp_no_str,
                    "employee_name": f"{employee.first_name} {employee.last_name or ''}".strip(),
                    "date": the_date,
                    "status": status,
                    "ot_hours": ot_hours
                })
        
        row_idx += 2  # Move to next employee (skip OT row)
    
    # Summary
    ot_count = sum(1 for r in parsed_rows if r['ot_hours'] > 0)
    current_app.logger.info(f"Parsed: {len(parsed_rows)} entries, {ot_count} with OT, {len(employees_found)} employees")
    
    dates = list(date_columns.values())
    if not dates:
        return {"success": False, "error": "No valid dates found"}

    return {
        "success": True,
        "parsed_rows": parsed_rows,
        "errors": errors,
        "date_range": {
            "from": min(dates).isoformat(),
            "to": max(dates).isoformat()
        },
        "employees_found": len(employees_found),
        "employees_not_found": len(employees_not_found),
        "total_dates": len(date_columns)
    }


def create_attendance_from_parsed(parsed_rows: List[Dict], created_by_id: int) -> Tuple[int, int, List[Dict]]:
    """
    Create AttendancePunch records from parsed rows.
    """
    if not parsed_rows:
        return 0, 0, []

    # 1. Deduplicate rows FIRST to ensure we work with the actual set to be inserted
    deduped_rows = {}
    for row in parsed_rows:
        key = (row["employee_id"], row["date"])
        deduped_rows[key] = row
    
    current_app.logger.info(f"Deduplicated {len(parsed_rows)} rows to {len(deduped_rows)} unique (emp, date) pairs")

    # 2. Identify Employees and ALL Months involved
    employees_to_clean = set()
    months_to_clean = set() # Set of (year, month)

    for row in deduped_rows.values():
        employees_to_clean.add(row["employee_id"])
        d = row["date"]
        if isinstance(d, datetime): d = d.date()
        months_to_clean.add((d.year, d.month))
    
    if not months_to_clean:
         return 0, 0, []

    # 3. Wipe Attendance for ALL involved months
    # We wipe the ENTIRE month for any month touched by the import to prevent ghost/partial data
    import calendar
    
    for year, month in months_to_clean:
        month_start = date_type(year, month, 1)
        last_day = calendar.monthrange(year, month)[1]
        month_end = date_type(year, month, last_day)
        
        db_month_start = datetime.combine(month_start, datetime.min.time())
        db_month_end = datetime.combine(month_end, datetime.max.time())
        
        current_app.logger.info(f"Wiping attendance for {len(employees_to_clean)} employees for {month_start.strftime('%B %Y')}")
        
        for emp_id in employees_to_clean:
             AttendancePunch.query.filter(
                AttendancePunch.employee_id == emp_id,
                AttendancePunch.ts >= db_month_start,
                AttendancePunch.ts <= db_month_end
            ).delete(synchronize_session=False)

    db.session.commit()
    
    # 4. Insert new records
    success_count = 0
    skip_count = 0
    employee_stats = {}
    
    for row in deduped_rows.values():
        emp_id = row["employee_id"]
        company_id = row["company_id"]
        the_date = row["date"]
        status = row.get("status", "")
        ot_hours = row.get("ot_hours", 0.0)
        
        # Ensure date is a date object
        if isinstance(the_date, datetime):
            the_date = the_date.date()
            
        # Track stats
        if emp_id not in employee_stats:
            employee_stats[emp_id] = {
                "employee_id": emp_id,
                "employee_code": row.get("employee_code"),
                "employee_name": row.get("employee_name"),
                "total_days": 0,
                "created": 0,
                "skipped": 0
            }
        employee_stats[emp_id]["total_days"] += 1
        
        # Calculate work hours
        base_hours = 9.0 if status in ['P', 'PL', 'CL', 'SL'] else 0.0
        
        # If OT exists but no base, still count the OT
        if ot_hours > 0 and base_hours == 0 and status not in ['AB']:
            base_hours = 9.0  # Assume worked if has OT
        
        total_hours = base_hours + ot_hours
        
        # Prepare metadata
        punch_meta = {
            "base_hours": base_hours,
            "ot_hours": ot_hours,
            "total_hours": total_hours,
            "status": status,
            "source": "techpro_excel"
        }
        
        # Rate override (caught by dedupe? yes, row has it if captured)
        # Note: Parser logic might need update to capture Rate/Bonus into row dict if not already
        
        # Handle 0-hour days (Markers)
        if total_hours <= 0:
            marker_ts = datetime.combine(the_date, datetime.strptime("09:00", "%H:%M").time())
            
            # Use 'add' directly, trust delete. NO QUERY HERE.
            db.session.add(AttendancePunch(
                company_id=company_id,
                employee_id=emp_id,
                ts=marker_ts,
                direction="in",
                method="excel",
                source_meta=punch_meta
            ))
            employee_stats[emp_id]["created"] += 1
            success_count += 1
            continue
        
        # Create timestamps
        start_ts = datetime.combine(the_date, datetime.strptime("09:00", "%H:%M").time())
        end_ts = start_ts + timedelta(hours=total_hours)
        
        # Cap end time
        max_end_ts = datetime.combine(the_date, datetime.strptime("23:59", "%H:%M").time())
        if end_ts > max_end_ts:
            end_ts = max_end_ts
        
        # Insert Punches directly. NO QUERY HERE.
        db.session.add(AttendancePunch(
            company_id=company_id,
            employee_id=emp_id,
            ts=start_ts,
            direction="in",
            method="excel",
            source_meta=punch_meta
        ))
        db.session.add(AttendancePunch(
            company_id=company_id,
            employee_id=emp_id,
            ts=end_ts,
            direction="out",
            method="excel",
            source_meta=punch_meta
        ))
        
        success_count += 1
        employee_stats[emp_id]["created"] += 1
        
        success_count += 1
        employee_stats[emp_id]["created"] += 1
    
    db.session.commit()
    current_app.logger.info(f"Created {success_count} punch pairs, skipped {skip_count}")
    
    return success_count, skip_count, list(employee_stats.values())
