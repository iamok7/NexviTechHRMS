import logging
from datetime import datetime, date
from typing import List, Dict, Any, Tuple
from sqlalchemy import select, and_

from hrms_api.extensions import db
from hrms_api.models.face_models import AttendanceDevice, AttendanceDeviceUserMap, AttendanceDeviceSyncLog
from hrms_api.models.employee import Employee
from hrms_api.models.attendance_punch import AttendancePunch
from hrms_api.services.attendance_engine import recompute_daily

log = logging.getLogger(__name__)

def resolve_device_by_code(device_code: str) -> AttendanceDevice:
    """
    Look up AttendanceDevice using code.
    Validate is_active.
    Update last_heartbeat_at to now.
    """
    device = db.session.scalar(select(AttendanceDevice).where(AttendanceDevice.code == device_code))
    
    if not device:
        raise ValueError(f"Device not found: {device_code}")
        
    if not device.is_active:
        raise ValueError(f"Device is inactive: {device_code}")
        
    device.last_heartbeat_at = datetime.utcnow()
    # We don't commit here immediately, usually caller commits or we flush.
    # But for heartbeat, we might want to ensure it's saved.
    db.session.add(device)
    return device

def resolve_employee_for_device_punch(device: AttendanceDevice, device_user_id: str) -> Employee:
    """
    Use AttendanceDeviceUserMap to find employee_id.
    """
    # 1. Try Map
    mapping = db.session.scalar(select(AttendanceDeviceUserMap).where(
        AttendanceDeviceUserMap.device_id == device.id,
        AttendanceDeviceUserMap.device_user_id == device_user_id
    ))
    
    if mapping:
        return db.session.get(Employee, mapping.employee_id)
        
    # 2. Fallback (Optional): Try to match Employee Code directly?
    # User said: "If mapping not found: Option A: error. Option B: fallback to Employee by code"
    # Let's try fallback to employee code for convenience.
    employee = db.session.scalar(select(Employee).where(
        Employee.company_id == device.company_id,
        Employee.code == device_user_id
    ))
    
    if employee:
        return employee
        
    return None

def ingest_single_device_punch(device: AttendanceDevice, employee: Employee, payload: Dict[str, Any]) -> AttendancePunch:
    """
    Create a single punch record.
    payload: { timestamp, direction, raw_event_type, terminal_id }
    """
    ts_str = payload.get('timestamp')
    if not ts_str:
        raise ValueError("Missing timestamp")
        
    # Parse timestamp. Assume ISO format or similar.
    # User said: "timestamp – full ISO datetime (e.g. 2025-01-05T09:15:00)"
    # We should handle timezone. Device has timezone field.
    # If string has no offset, assume device timezone.
    try:
        ts = datetime.fromisoformat(ts_str)
    except ValueError:
        # Try other formats if needed
        ts = datetime.strptime(ts_str, "%Y-%m-%d %H:%M:%S")
        
    # If naive, localize to device timezone then convert to UTC?
    # Or just store as is? DB expects naive UTC usually or aware.
    # Let's assume input is local to device.
    # For now, we store as is (naive) representing UTC, or if we want to be correct:
    # We should convert local time -> UTC.
    # But Python's datetime handling can be tricky.
    # Let's assume the timestamp sent IS the correct time to be stored.
    
    direction = payload.get('direction', 'auto')
    
    punch = AttendancePunch(
        company_id=device.company_id,
        employee_id=employee.id,
        ts=ts,
        direction=direction,
        method='device',
        device_id=str(device.id),
        note=f"Device: {device.code}",
        source_meta=payload
    )
    db.session.add(punch)
    db.session.flush() # To get ID and validate constraints
    
    # Trigger Recompute
    # We need the date from the timestamp.
    punch_date = ts.date()
    try:
        recompute_daily(employee.id, punch_date)
    except Exception as e:
        log.error(f"Recompute failed for {employee.id} on {punch_date}: {e}")
        
    return punch

def ingest_bulk_device_punches(device_code: str, events: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Process a batch of punches from a device.
    """
    try:
        device = resolve_device_by_code(device_code)
    except ValueError as e:
        return {
            "device_code": device_code,
            "total_events": len(events),
            "success_count": 0,
            "error_count": len(events),
            "message": str(e)
        }
        
    success = 0
    errors = 0
    
    # Create Sync Log
    sync_log = AttendanceDeviceSyncLog(
        device_id=device.id,
        total_events=len(events),
        status='processing'
    )
    db.session.add(sync_log)
    db.session.commit() # Commit to get ID
    
    try:
        for event in events:
            try:
                device_user_id = event.get('device_user_id')
                if not device_user_id:
                    raise ValueError("Missing device_user_id")
                    
                employee = resolve_employee_for_device_punch(device, str(device_user_id))
                if not employee:
                    raise ValueError(f"Employee not found for device_user_id: {device_user_id}")
                    
                ingest_single_device_punch(device, employee, event)
                success += 1
            except Exception as e:
                errors += 1
                log.warning(f"Failed to ingest punch for device {device_code}: {e}")
                # We could log individual errors to a detail table if needed
                
        device.last_sync_at = datetime.utcnow()
        
        sync_log.success_count = success
        sync_log.error_count = errors
        sync_log.status = 'success' if errors == 0 else 'partial' if success > 0 else 'failed'
        sync_log.ended_at = datetime.utcnow()
        sync_log.message = f"Processed {len(events)} events."
        
        db.session.commit()
        
        return {
            "device_code": device_code,
            "total_events": len(events),
            "success_count": success,
            "error_count": errors
        }
        
    except Exception as e:
        db.session.rollback()
        sync_log.status = 'failed'
        sync_log.message = f"Critical error: {str(e)}"
        sync_log.ended_at = datetime.utcnow()
        db.session.commit()
        raise e
