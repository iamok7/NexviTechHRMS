from datetime import datetime
from hrms_api.extensions import db
from sqlalchemy.dialects.postgresql import JSONB

class AttendanceImportJob(db.Model):
    __tablename__ = "attendance_import_jobs"

    id = db.Column(db.Integer, primary_key=True)
    company_id = db.Column(db.Integer, db.ForeignKey("companies.id"), nullable=False, index=True)
    
    file_name = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=True) # if stored
    
    total_rows = db.Column(db.Integer, default=0)
    success_count = db.Column(db.Integer, default=0)
    error_count = db.Column(db.Integer, default=0)
    
    mode = db.Column(db.String(20), default="replace") # replace | append
    status = db.Column(db.String(50), default="pending") # pending | processing | completed | failed
    message = db.Column(db.Text, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at = db.Column(db.DateTime, nullable=True)
    created_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)

    # Relationships
    company = db.relationship("Company")
    created_by = db.relationship("User")
    errors = db.relationship("AttendanceImportError", backref="job", cascade="all, delete-orphan")

class AttendanceImportError(db.Model):
    __tablename__ = "attendance_import_errors"

    id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(db.Integer, db.ForeignKey("attendance_import_jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    
    row_number = db.Column(db.Integer, nullable=True)
    employee_code = db.Column(db.String(50), nullable=True)
    attendance_date = db.Column(db.Date, nullable=True)
    error_message = db.Column(db.Text, nullable=False)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
