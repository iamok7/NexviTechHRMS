from datetime import datetime
from hrms_api.extensions import db

class Client(db.Model):
    """
    Represents a Client / Work Site (e.g., Hyundai, Sany) where employees are deployed.
    Distinct from the 'Company' (Employer) which runs the payroll.
    """
    __tablename__ = "clients"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    code = db.Column(db.String(50), unique=True, nullable=True)
    address = db.Column(db.String(500), nullable=True)
    
    # Contact Person at Client Site
    contact_person = db.Column(db.String(100), nullable=True)
    contact_email = db.Column(db.String(100), nullable=True)
    contact_phone = db.Column(db.String(20), nullable=True)

    is_active = db.Column(db.Boolean, default=True, nullable=False)
    
    # Pay Cycle Override
    pay_cycle_start_day = db.Column(db.Integer, default=None, nullable=True)
    
    # [Phase 2] Link to Parent Company (Agency)
    company_id = db.Column(db.Integer, db.ForeignKey("companies.id"), nullable=True) # nullable for now to support global clients if needed
    company = db.relationship("Company", backref="clients")

    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "code": self.code,
            "address": self.address,
            "contact_person": self.contact_person,
            "contact_email": self.contact_email,
            "contact_phone": self.contact_phone,
            "company_id": self.company_id,
            "company_name": self.company.name if self.company else None,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

