import sys
import os
sys.path.append(os.getcwd())

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.attendance_punch import AttendancePunch
from datetime import datetime

app = create_app()
with app.app_context():
    eid = 279
    y, m = 2026, 2
    from datetime import datetime
    import calendar
    last_day = calendar.monthrange(y, m)[1]
    start_ts = datetime(y, m, 1, 0, 0, 0)
    end_ts = datetime(y, m, last_day, 23, 59, 59)
    
    print(f"Checking for employee {eid} between {start_ts} and {end_ts}")
    
    punches = AttendancePunch.query.filter(
        AttendancePunch.employee_id == eid,
        AttendancePunch.ts >= start_ts,
        AttendancePunch.ts <= end_ts
    ).all()
    
    print(f"Found {len(punches)} total punches.")
    total_ot = 0.0
    for p in punches:
        ot = 0
        if p.source_meta and 'ot_hours' in p.source_meta:
            ot = p.source_meta.get('ot_hours')
            total_ot += float(ot)
        print(f"Punch ID: {p.id}, TS: {p.ts}, Note: {p.note}, OT: {ot}, SourceMeta: {p.source_meta}")
        
    print(f"Total calculated OT: {total_ot}")
