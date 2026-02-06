from datetime import datetime
from sqlalchemy.dialects.postgresql import JSONB
from hrms_api.extensions import db

class Payslip(db.Model):
    __tablename__ = 'payslips'

    id = db.Column(db.Integer, primary_key=True)
    
    # Links
    pay_run_id = db.Column(db.Integer, db.ForeignKey('pay_runs.id'), nullable=False, index=True)
    pay_run_item_id = db.Column(db.Integer, db.ForeignKey('pay_run_items.id'), nullable=False)
    company_id = db.Column(db.Integer, db.ForeignKey('companies.id'), nullable=False)
    employee_id = db.Column(db.Integer, db.ForeignKey('employees.id'), nullable=False)
    
    # Period (Denormalized for easy querying)
    year = db.Column(db.Integer, nullable=False)
    month = db.Column(db.Integer, nullable=False)
    
    # Employee Snapshot
    employee_code = db.Column(db.String(50), nullable=False)
    employee_name = db.Column(db.String(150), nullable=False)
    department_name = db.Column(db.String(100), nullable=True)
    designation_name = db.Column(db.String(100), nullable=True)
    location_name = db.Column(db.String(100), nullable=True)
    
    # Financials
    gross_earnings = db.Column(db.Numeric(12, 2), default=0)
    total_deductions = db.Column(db.Numeric(12, 2), default=0)
    net_pay = db.Column(db.Numeric(12, 2), default=0)
    
    # Base Details
    ctc = db.Column(db.Numeric(12, 2), nullable=True)
    paid_days = db.Column(db.Float, default=0)
    lop_days = db.Column(db.Float, default=0)
    
    # Breakdowns
    earnings_json = db.Column(JSONB, default=list) # List of {code, name, amount}
    deductions_json = db.Column(JSONB, default=list) # List of {code, name, amount}
    
    # Compliance Summary
    pf_employee_contrib = db.Column(db.Numeric(10, 2), default=0)
    pf_employer_contrib = db.Column(db.Numeric(10, 2), default=0)
    esic_employee_contrib = db.Column(db.Numeric(10, 2), default=0)
    esic_employer_contrib = db.Column(db.Numeric(10, 2), default=0)
    pt_tax = db.Column(db.Numeric(10, 2), default=0)
    
    # Meta
    status = db.Column(db.String(20), default='draft') # draft, final
    generated_at = db.Column(db.DateTime, default=datetime.utcnow)
    generated_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    
    # Document
    document_url = db.Column(db.String(255), nullable=True)
    document_format = db.Column(db.String(10), nullable=True)
    
    __table_args__ = (
        db.UniqueConstraint('pay_run_id', 'pay_run_item_id', name='uq_payslip_item'),
        db.Index('ix_payslip_period', 'company_id', 'employee_id', 'year', 'month'),
    )

    pay_run = db.relationship("PayRun", backref="payslips")
    employee = db.relationship("Employee", backref="payslips")
