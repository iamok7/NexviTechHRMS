from datetime import datetime
from hrms_api.extensions import db
from sqlalchemy.dialects.postgresql import JSONB

class FaceAttendanceLog(db.Model):
    __tablename__ = "face_attendance_logs"

    id = db.Column(db.Integer, primary_key=True)
    employee_id = db.Column(db.Integer, db.ForeignKey("employees.id", ondelete="CASCADE"), nullable=False, index=True)
    punch_id = db.Column(db.Integer, db.ForeignKey("attendance_punches.id", ondelete="SET NULL"), nullable=True)
    
    # device_id can be string (legacy) or int (new AttendanceDevice)
    # For now, we'll keep it as string to support both, or migrate. 
    # But spec says FK. Let's add device_id_int as FK or just change type if possible.
    # Since we are in dev, let's change it to Integer FK but nullable.
    # Actually, let's keep device_id as String for flexibility with "code" but add attendance_device_id FK.
    attendance_device_id = db.Column(db.Integer, db.ForeignKey("attendance_devices.id"), nullable=True)
    device_code = db.Column(db.String(50), nullable=True) # The code sent by client
    
    req_lat = db.Column(db.Numeric(9, 6), nullable=True)
    req_lng = db.Column(db.Numeric(9, 6), nullable=True)
    distance_m = db.Column(db.Float, nullable=True)
    
    location_status = db.Column(db.String(50), nullable=False) # INSIDE_GEOFENCE, OUTSIDE_GEOFENCE, NO_GEOFENCE
    face_status = db.Column(db.String(50), nullable=False) # MATCH, MISMATCH, NO_FACE, MULTIPLE_FACES, ENGINE_ERROR
    face_similarity = db.Column(db.Float, nullable=True)
    
    recognition_result = db.Column(JSONB, nullable=True) # Full result from provider
    
    result = db.Column(db.String(50), nullable=False) # MARKED, REJECTED
    punch_type = db.Column(db.String(10), nullable=True) # IN, OUT, AUTO
    
    error_code = db.Column(db.String(100), nullable=True)
    error_message = db.Column(db.Text, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    employee = db.relationship("Employee")
    punch = db.relationship("AttendancePunch")
