from datetime import datetime
from sqlalchemy.dialects.postgresql import JSONB
from hrms_api.extensions import db

# ----------------------------------------------------------------------
# Configuration Models
# ----------------------------------------------------------------------

class PfConfig(db.Model):
    __tablename__ = 'pf_configs'

    id = db.Column(db.Integer, primary_key=True)
    company_id = db.Column(db.Integer, db.ForeignKey('companies.id'), nullable=False, index=True)
    is_enabled = db.Column(db.Boolean, default=True)
    
    employee_rate = db.Column(db.Numeric(5, 2), default=12.00)
    employer_rate_epf = db.Column(db.Numeric(5, 2), default=3.67)
    employer_rate_eps = db.Column(db.Numeric(5, 2), default=8.33)
    
    wage_ceiling = db.Column(db.Numeric(10, 2), default=15000.00)
    rounding_rule = db.Column(db.String(20), default='nearest')  # nearest, floor, ceil
    
    # List of component codes that constitute PF Wages, e.g. ["BASIC", "DA"]
    base_wage_components = db.Column(JSONB, default=list)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class EsicConfig(db.Model):
    __tablename__ = 'esic_configs'

    id = db.Column(db.Integer, primary_key=True)
    company_id = db.Column(db.Integer, db.ForeignKey('companies.id'), nullable=False, index=True)
    is_enabled = db.Column(db.Boolean, default=True)
    
    employee_rate = db.Column(db.Numeric(5, 2), default=0.75)
    employer_rate = db.Column(db.Numeric(5, 2), default=3.25)
    
    wage_ceiling = db.Column(db.Numeric(10, 2), default=21000.00)
    rounding_rule = db.Column(db.String(20), default='next_rupee') # usually rounded to next higher rupee
    
    base_wage_components = db.Column(JSONB, default=list) # usually GROSS, but configurable
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class PtConfig(db.Model):
    __tablename__ = 'pt_configs'

    id = db.Column(db.Integer, primary_key=True)
    company_id = db.Column(db.Integer, db.ForeignKey('companies.id'), nullable=False, index=True)
    is_enabled = db.Column(db.Boolean, default=True)
    
    state_code = db.Column(db.String(10), nullable=False) # e.g. MH, KA
    
    # JSON structure: [{"min": 0, "max": 7500, "amount": 0}, ...]
    slabs_json = db.Column(JSONB, default=list)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# ----------------------------------------------------------------------
# Contribution Snapshots (Per Pay Run)
# ----------------------------------------------------------------------

class PfContribution(db.Model):
    __tablename__ = 'pf_contributions'

    id = db.Column(db.Integer, primary_key=True)
    pay_run_id = db.Column(db.Integer, db.ForeignKey('pay_runs.id'), nullable=False, index=True)
    pay_run_item_id = db.Column(db.Integer, db.ForeignKey('pay_run_items.id'), nullable=False)
    company_id = db.Column(db.Integer, db.ForeignKey('companies.id'), nullable=False)
    employee_id = db.Column(db.Integer, db.ForeignKey('employees.id'), nullable=False)
    
    pf_number = db.Column(db.String(50))
    uan = db.Column(db.String(50))
    
    wage_base = db.Column(db.Numeric(12, 2), default=0.00)
    employee_contrib = db.Column(db.Numeric(12, 2), default=0.00)
    employer_contrib_epf = db.Column(db.Numeric(12, 2), default=0.00)
    employer_contrib_eps = db.Column(db.Numeric(12, 2), default=0.00)
    
    ncp_days = db.Column(db.Numeric(4, 1), default=0.0)
    
    status = db.Column(db.String(20), default='draft') # draft, locked
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    __table_args__ = (
        db.Index('ix_pf_contrib_run_emp', 'pay_run_id', 'employee_id', unique=True),
    )

class EsicContribution(db.Model):
    __tablename__ = 'esic_contributions'

    id = db.Column(db.Integer, primary_key=True)
    pay_run_id = db.Column(db.Integer, db.ForeignKey('pay_runs.id'), nullable=False, index=True)
    pay_run_item_id = db.Column(db.Integer, db.ForeignKey('pay_run_items.id'), nullable=False)
    company_id = db.Column(db.Integer, db.ForeignKey('companies.id'), nullable=False)
    employee_id = db.Column(db.Integer, db.ForeignKey('employees.id'), nullable=False)
    
    esic_number = db.Column(db.String(50))
    
    wage_base = db.Column(db.Numeric(12, 2), default=0.00)
    employee_contrib = db.Column(db.Numeric(12, 2), default=0.00)
    employer_contrib = db.Column(db.Numeric(12, 2), default=0.00)
    
    status = db.Column(db.String(20), default='draft')
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        db.Index('ix_esic_contrib_run_emp', 'pay_run_id', 'employee_id', unique=True),
    )

class PtContribution(db.Model):
    __tablename__ = 'pt_contributions'

    id = db.Column(db.Integer, primary_key=True)
    pay_run_id = db.Column(db.Integer, db.ForeignKey('pay_runs.id'), nullable=False, index=True)
    pay_run_item_id = db.Column(db.Integer, db.ForeignKey('pay_run_items.id'), nullable=False)
    company_id = db.Column(db.Integer, db.ForeignKey('companies.id'), nullable=False)
    employee_id = db.Column(db.Integer, db.ForeignKey('employees.id'), nullable=False)
    
    state_code = db.Column(db.String(10))
    
    wage_base = db.Column(db.Numeric(12, 2), default=0.00)
    tax_amount = db.Column(db.Numeric(12, 2), default=0.00)
    
    status = db.Column(db.String(20), default='draft')
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        db.Index('ix_pt_contrib_run_emp', 'pay_run_id', 'employee_id', unique=True),
    )
