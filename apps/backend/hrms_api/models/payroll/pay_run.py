from datetime import datetime
from hrms_api.extensions import db
import sqlalchemy.dialects.postgresql


from .components import SalaryComponent 
from hrms_api.models.attendance_monthly_rollup import AttendanceMonthlyRollup 
class PayRun(db.Model):
    __tablename__ = "pay_runs"

    id = db.Column(db.Integer, primary_key=True)
    company_id = db.Column(db.Integer, db.ForeignKey("companies.id"), nullable=False)
    cycle_id = db.Column(db.Integer, db.ForeignKey("pay_cycles.id"))
    
    # New fields
    year = db.Column(db.Integer, nullable=True)
    month = db.Column(db.Integer, nullable=True)
    run_name = db.Column(db.String(255)) # e.g. "Jan 2025 Monthly"
    
    # Optional display name set by client for the cycle used in this run
    pay_cycle_name = db.Column(db.String(255))
    period_start = db.Column(db.Date, nullable=False)
    period_end = db.Column(db.Date, nullable=False)
    # Align statuses with API flow: draft -> calculated -> approved -> locked
    # Keep 'posted' to avoid breaking existing rows, though it is unused by routes.
    status = db.Column(
        db.Enum(
            "draft",
            "calculated",
            "approved",
            "locked",
            "posted",
            name="payrun_status_enum",
        ),
        default="draft",
    )
    retro_of_id = db.Column(db.Integer, db.ForeignKey("pay_runs.id"))

    notes = db.Column(db.Text)

    created_by = db.Column(db.Integer, db.ForeignKey("users.id"))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    calculated_at = db.Column(db.DateTime)
    approved_at = db.Column(db.DateTime)
    approved_by = db.Column(db.Integer, db.ForeignKey("users.id"))
    locked_at = db.Column(db.DateTime)
    locked_by = db.Column(db.Integer, db.ForeignKey("users.id"))

    company = db.relationship("Company", lazy="joined")
    cycle = db.relationship("PayCycle", lazy="joined")
    retro_of = db.relationship("PayRun", remote_side=[id], lazy="joined")
    
    __table_args__ = (
        db.UniqueConstraint("company_id", "year", "month", "cycle_id", name="uq_pay_run_period_cycle"),
    )


class PayRunItem(db.Model):
    __tablename__ = "pay_run_items"

    id = db.Column(db.Integer, primary_key=True)
    pay_run_id = db.Column(db.Integer, db.ForeignKey("pay_runs.id"), nullable=False, index=True)
    company_id = db.Column(db.Integer, db.ForeignKey("companies.id"), nullable=True) # Denormalized
    employee_id = db.Column(db.Integer, db.ForeignKey("employees.id"), nullable=False, index=True)
    attendance_rollup_id = db.Column(db.BigInteger, db.ForeignKey("attendance_monthly_rollups.id"), nullable=True)

    # Rollup snapshot
    paid_days = db.Column(db.Float, default=0.0)
    lop_days = db.Column(db.Float, default=0.0)
    present_days = db.Column(db.Float, default=0.0)
    weekly_off_days = db.Column(db.Float, default=0.0)
    holiday_days = db.Column(db.Float, default=0.0)
    leave_paid_days = db.Column(db.Float, default=0.0)
    leave_unpaid_days = db.Column(db.Float, default=0.0)
    overtime_minutes = db.Column(db.Integer, default=0)
    late_minutes = db.Column(db.Integer, default=0)
    early_exit_minutes = db.Column(db.Integer, default=0)

    gross = db.Column(db.Numeric(14, 2), default=0)
    earnings = db.Column(db.Numeric(14, 2), default=0)
    deductions = db.Column(db.Numeric(14, 2), default=0)
    net = db.Column(db.Numeric(14, 2), default=0)

    pt = db.Column(db.Numeric(14, 2), default=0)
    pf = db.Column(db.Numeric(14, 2), default=0)
    esi = db.Column(db.Numeric(14, 2), default=0)
    tds = db.Column(db.Numeric(14, 2), default=0)
    lwf = db.Column(db.Numeric(14, 2), default=0)

    remarks = db.Column(db.String(255))
    calc_meta = db.Column(db.JSON)  # summary of inputs used
    components_json = db.Column(db.dialects.postgresql.JSONB, nullable=True)

    pay_run = db.relationship("PayRun", lazy="joined")
    employee = db.relationship("Employee", lazy="joined")
    attendance_rollup = db.relationship("AttendanceMonthlyRollup")
    lines = db.relationship("PayRunItemLine", foreign_keys="PayRunItemLine.item_id", lazy="joined")


class PayRunItemLine(db.Model):
    __tablename__ = "pay_run_item_lines"

    id = db.Column(db.Integer, primary_key=True)
    item_id = db.Column(db.Integer, db.ForeignKey("pay_run_items.id"),
                        nullable=False, index=True)
    component_id = db.Column(db.Integer, db.ForeignKey("salary_components.id"),
                             nullable=False, index=True)

    amount = db.Column(db.Numeric(14, 2), nullable=False, default=0)
    is_statutory = db.Column(db.Boolean, default=False)
    calc_trace_json = db.Column(db.JSON)

    item = db.relationship("PayRunItem", lazy="joined")
    component = db.relationship(SalaryComponent, lazy="joined") 
