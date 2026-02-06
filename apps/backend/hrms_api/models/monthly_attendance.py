from datetime import datetime
from hrms_api.extensions import db

class MonthlyAttendance(db.Model):
    __tablename__ = "monthly_attendance"

    id = db.Column(db.Integer, primary_key=True)
    
    employee_id = db.Column(db.Integer, db.ForeignKey("employees.id", ondelete="CASCADE"), nullable=False)
    
    month = db.Column(db.Integer, nullable=False) # 1-12
    year  = db.Column(db.Integer, nullable=False) # e.g. 2025
    
    # Summary Columns (Float to allow half days if needed)
    present_days     = db.Column(db.Float, default=0.0)
    absent_days      = db.Column(db.Float, default=0.0)
    weekly_off_days  = db.Column(db.Float, default=0.0)
    holiday_days     = db.Column(db.Float, default=0.0)
    leave_days       = db.Column(db.Float, default=0.0)
    
    lop_days         = db.Column(db.Float, default=0.0) # Loss of Pay
    paid_days        = db.Column(db.Float, default=0.0) # Calculated or Manual
    
    ot_hours         = db.Column(db.Float, default=0.0) # Overtime hours
    
    # Audit
    is_finalized     = db.Column(db.Boolean, default=False)
    created_at       = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at       = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    employee = db.relationship("Employee", backref=db.backref("monthly_attendance", lazy="dynamic"))

    __table_args__ = (
        db.UniqueConstraint("employee_id", "month", "year", name="uq_monthly_attendance_employee_period"),
        db.Index("ix_ma_period", "year", "month"),
    )
