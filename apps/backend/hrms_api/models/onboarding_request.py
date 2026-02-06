from datetime import datetime
from hrms_api.extensions import db

class OnboardingRequest(db.Model):
    __tablename__ = "onboarding_requests"

    id = db.Column(db.Integer, primary_key=True)
    
    # Requester (Supervisor)
    requester_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    
    # Candidate Details
    first_name = db.Column(db.String(80), nullable=False)
    last_name = db.Column(db.String(80), nullable=True)
    email = db.Column(db.String(120), nullable=False) # Allow duplicates? Probably not for active requests.
    phone = db.Column(db.String(20), nullable=True)
    
    # Target Position
    department_id = db.Column(db.Integer, db.ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    designation_id = db.Column(db.Integer, db.ForeignKey("designations.id", ondelete="SET NULL"), nullable=True)
    
    # Status
    status = db.Column(db.String(20), default="pending", nullable=False) # pending, approved, rejected
    rejection_reason = db.Column(db.Text, nullable=True)
    
    # Audit
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    requester = db.relationship("User", foreign_keys=[requester_id])
    department = db.relationship("Department")
    designation = db.relationship("Designation")

    def to_dict(self):
        return {
            "id": self.id,
            "requester_name": self.requester.full_name if self.requester else "Unknown",
            "first_name": self.first_name,
            "last_name": self.last_name,
            "email": self.email,
            "phone": self.phone,
            
            # IDs for form pre-filling
            "department_id": self.department_id,
            "designation_id": self.designation_id,
            
            # Helper: Try to resolve company_id from department or requester to pre-fill context
            "company_id": (self.department.company_id if self.department and hasattr(self.department, 'company_id') else 
                          (self.requester.company_ids[0] if self.requester and hasattr(self.requester, 'company_ids') and self.requester.company_ids else None)),

            "department": self.department.name if self.department else None,
            "designation": self.designation.name if self.designation else None,
            "status": self.status,
            "rejection_reason": self.rejection_reason,
            "documents": [d.to_dict() for d in self.documents] if self.documents else [],
            "created_at": self.created_at.isoformat()
        }
