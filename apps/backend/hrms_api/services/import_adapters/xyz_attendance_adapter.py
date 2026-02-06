import re
import logging
from datetime import date
from typing import List, Dict, Any, Optional

log = logging.getLogger(__name__)

def _parse_month_year_from_filename(filename: str) -> Optional[date]:
    """
    Extracts month and year from filename like "11.XYZ Attendance Aug 2025.xlsx".
    Returns a date object representing the first day of the month (e.g., 2025-08-01).
    """
    # Regex to find Month Year (e.g., Aug 2025, August 2025, 08-2025)
    # Simple approach: Look for 3-letter month and 4-digit year
    match = re.search(r'(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s?[-_]?\s?(\d{4})', filename, re.IGNORECASE)
    if match:
        month_str = match.group(1).lower()
        year_str = match.group(2)
        
        months = {
            'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'may': 5, 'jun': 6,
            'jul': 7, 'aug': 8, 'sep': 9, 'oct': 10, 'nov': 11, 'dec': 12
        }
        
        try:
            month = months[month_str[:3]]
            year = int(year_str)
            return date(year, month, 1)
        except Exception:
            pass
            
    return None

def parse_xyz_sheet(file_stream, file_name: str) -> List[Dict[str, Any]]:
    """
    Parses XYZ Attendance Excel sheet.
    Expected Columns:
    - Emp Code
    - Present Days
    - Absent Days
    - Paid Days
    - LOP Days
    - OT Hours (optional)
    
    Returns a list of dicts with keys mapped to internal model fields.
    """
    rows = []
    
    try:
        import openpyxl
        file_stream.seek(0)
        wb = openpyxl.load_workbook(file_stream, data_only=True)
        ws = wb.active
        
        # Detect Month/Year from filename
        period_date = _parse_month_year_from_filename(file_name)
        
        # If not in filename, maybe look at cell values? (Not implemented for now as per plan)
        if not period_date:
            # Fallback: current month? Or error?
            # User said "11.XYZ Attendance Aug 2025.xlsx", so filename is primary.
            # If we can't find it, we might default to current month or raise error.
            # Let's raise error to be safe.
            raise ValueError("Could not detect Month/Year from filename (e.g. 'Aug 2025').")

        # Map headers
        # We expect specific headers. Let's find their indices.
        header_map = {}
        required_headers = ['emp code', 'present days', 'absent days', 'paid days', 'lop days']
        
        # Read header row (assuming row 1)
        # Some sheets might have metadata in first few rows. 
        # We scan first 5 rows to find a row that contains "Emp Code"
        header_row_idx = -1
        for i, row in enumerate(ws.iter_rows(min_row=1, max_row=5, values_only=True), 1):
            row_lower = [str(c).strip().lower() for c in row if c]
            if 'emp code' in row_lower:
                header_row_idx = i
                # Build map
                for col_idx, cell_val in enumerate(row, 1):
                    if not cell_val: continue
                    val_lower = str(cell_val).strip().lower()
                    header_map[val_lower] = col_idx
                break
        
        if header_row_idx == -1:
            raise ValueError("Could not find header row containing 'Emp Code'")

        # Check required
        missing = [h for h in required_headers if h not in header_map]
        if missing:
            raise ValueError(f"Missing required columns: {', '.join(missing)}")

        # Iterate data rows
        for row in ws.iter_rows(min_row=header_row_idx + 1, values_only=True):
            # Helper to get value by header name
            def get_val(h_name):
                idx = header_map.get(h_name)
                if idx and idx <= len(row):
                    return row[idx-1]
                return None

            emp_code = get_val('emp code')
            if not emp_code:
                continue # Skip empty rows

            # Extract values
            try:
                present = float(get_val('present days') or 0)
                absent = float(get_val('absent days') or 0)
                paid = float(get_val('paid days') or 0)
                lop = float(get_val('lop days') or 0)
                
                # Optional OT
                ot_hours = 0.0
                if 'ot hours' in header_map:
                    ot_hours = float(get_val('ot hours') or 0)
                
                rows.append({
                    'employee_code': str(emp_code).strip(),
                    'year': period_date.year,
                    'month': period_date.month,
                    'present_days': present,
                    'absent_days': absent,
                    'paid_days': paid,
                    'lop_days': lop,
                    'overtime_minutes': int(ot_hours * 60),
                    'source': 'xyz_import'
                })
            except ValueError as e:
                log.warning(f"Skipping row for {emp_code}: Invalid number format - {e}")
                continue

    except Exception as e:
        raise ValueError(f"Failed to parse XYZ Excel: {str(e)}")

    return rows
