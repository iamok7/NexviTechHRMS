from datetime import datetime
from sqlalchemy.dialects.postgresql import JSONB
from hrms_api.extensions import db

class AttendanceDevice(db.Model):
    __tablename__ = 'attendance_devices'

    id = db.Column(db.Integer, primary_key=True)
    company_id = db.Column(db.Integer, db.ForeignKey('companies.id'), nullable=False, index=True)
    
    name = db.Column(db.String(100), nullable=False)
    code = db.Column(db.String(50), nullable=False) # Unique per company
    device_type = db.Column(db.String(20), default='MOBILE') # MOBILE, KIOSK, WEB
    
    location_id = db.Column(db.Integer, db.ForeignKey('locations.id'), nullable=True)
    
    is_active = db.Column(db.Boolean, default=True)
    
    # New fields for legacy/sync
    timezone = db.Column(db.String(50), default="Asia/Kolkata")
    last_sync_at = db.Column(db.DateTime, nullable=True)
    last_heartbeat_at = db.Column(db.DateTime, nullable=True)
    
    # Geo-fencing (optional but good to have standard)
    location_lat = db.Column(db.Float, nullable=True)
    location_lng = db.Column(db.Float, nullable=True)
    radius_meters = db.Column(db.Integer, default=100)
    
    meta = db.Column(JSONB, default=dict)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint('company_id', 'code', name='uq_device_company_code'),
    )

class AttendanceDeviceUserMap(db.Model):
    __tablename__ = "attendance_device_user_map"

    id = db.Column(db.Integer, primary_key=True)
    device_id = db.Column(db.Integer, db.ForeignKey("attendance_devices.id"), nullable=False, index=True)
    device_user_id = db.Column(db.String(100), nullable=False)
    employee_id = db.Column(db.Integer, db.ForeignKey("employees.id"), nullable=False, index=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint("device_id", "device_user_id", name="uq_device_user"),
    )

class AttendanceDeviceSyncLog(db.Model):
    __tablename__ = "attendance_device_sync_log"

    id = db.Column(db.Integer, primary_key=True)
    device_id = db.Column(db.Integer, db.ForeignKey("attendance_devices.id"), nullable=False, index=True)
    
    started_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    ended_at = db.Column(db.DateTime, nullable=True)
    
    status = db.Column(db.String(20), default="processing")  # processing / success / partial / failed
    message = db.Column(db.Text, nullable=True)
    
    total_events = db.Column(db.Integer, default=0)
    success_count = db.Column(db.Integer, default=0)
    error_count = db.Column(db.Integer, default=0)
