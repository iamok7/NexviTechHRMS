from datetime import datetime
from hrms_api.extensions import db
from sqlalchemy.dialects.postgresql import JSONB

# Ensure referenced models are loaded for Alembic
from hrms_api.models.master import Department, Company, Designation
from hrms_api.models.client import Client

class PayrollPolicyTemplate(db.Model):
    __tablename__ = "payroll_policy_templates"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text)
    
    # Store policy configuration (Basic %, PF %, etc.)
    rules = db.Column(JSONB, nullable=False, default={})
    
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class PayrollHierarchySetting(db.Model):
    __tablename__ = "payroll_hierarchy_settings"

    id = db.Column(db.Integer, primary_key=True)
    
    # Hierarchy Links (Nullable to allow general vs specific)
    # Follow the flow: Company -> Client -> Dept -> Designation
    company_id = db.Column(db.Integer, db.ForeignKey("companies.id"))
    client_id = db.Column(db.Integer, db.ForeignKey("clients.id"))
    department_id = db.Column(db.Integer, db.ForeignKey("departments.id"))
    designation_id = db.Column(db.Integer, db.ForeignKey("designations.id"))

    # The actual applied setting. Can be a copy of a template or custom.
    # We store the "source" template ID for reference, but copy the rules to allow deviation.
    source_template_id = db.Column(db.Integer, db.ForeignKey("payroll_policy_templates.id"), nullable=True)
    
    rules = db.Column(JSONB, nullable=False, default={})
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Constraints to ensure uniqueness for a specific hierarchy combination
    # We might want a unique index on (company_id, client_id, department_id)
    # where NULLs are treated as distinct or handled logic-side.
    # For simplicity, let's rely on logic to find the "best match" or just one row per combination.
