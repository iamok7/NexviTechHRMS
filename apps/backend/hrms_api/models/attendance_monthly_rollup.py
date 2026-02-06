from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Date, Float, Text, UniqueConstraint, Index
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from hrms_api.extensions import db

class AttendanceMonthlyRollup(db.Model):
    __tablename__ = 'attendance_monthly_rollups'

    id = Column(db.BigInteger, primary_key=True)
    company_id = Column(Integer, ForeignKey('companies.id'), nullable=False)
    employee_id = Column(Integer, ForeignKey('employees.id'), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)

    # Aggregated counts
    present_days = Column(Float, default=0.0)
    weekly_off_days = Column(Float, default=0.0)
    holiday_days = Column(Float, default=0.0)
    leave_paid_days = Column(Float, default=0.0)
    leave_unpaid_days = Column(Float, default=0.0)
    absent_days = Column(Float, default=0.0)
    lop_days = Column(Float, default=0.0)
    paid_days = Column(Float, default=0.0)

    # Time/metric columns (in minutes)
    total_work_minutes = Column(Integer, default=0)
    expected_work_minutes = Column(Integer, default=0)
    overtime_minutes = Column(Integer, default=0)
    late_minutes = Column(Integer, default=0)
    early_exit_minutes = Column(Integer, default=0)

    # Status & metadata
    status = Column(String(20), default='draft')  # 'draft' | 'locked'
    generated_at = Column(DateTime, default=datetime.utcnow)
    generated_by = Column(Integer, ForeignKey('users.id'), nullable=True)
    locked_at = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
    raw_stats = Column(JSONB, nullable=True)

    # Relationships
    company = relationship('Company', backref='monthly_rollups')
    employee = relationship('Employee', backref='monthly_rollups')
    generator = relationship('User', backref='generated_rollups')

    __table_args__ = (
        UniqueConstraint('company_id', 'employee_id', 'year', 'month', name='uq_rollup_emp_month'),
        Index('idx_rollup_company_period', 'company_id', 'year', 'month'),
        Index('idx_rollup_employee_period', 'employee_id', 'year', 'month'),
    )

    def __repr__(self):
        return f"<AttendanceMonthlyRollup {self.employee_id} {self.month}/{self.year} status={self.status}>"
