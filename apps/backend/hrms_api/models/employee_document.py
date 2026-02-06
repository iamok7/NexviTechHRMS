from datetime import datetime
from hrms_api.extensions import db

class EmployeeDocument(db.Model):
    __tablename__ = "employee_documents"

    id = db.Column(db.Integer, primary_key=True)
    
    # Linked to Request initially
    request_id = db.Column(db.Integer, db.ForeignKey("onboarding_requests.id", ondelete="SET NULL"), nullable=True)
    
    # Linked to Employee upon approval
    employee_id = db.Column(db.Integer, db.ForeignKey("employees.id", ondelete="CASCADE"), nullable=True)
    
    file_url = db.Column(db.String(500), nullable=False)
    file_type = db.Column(db.String(50), nullable=True) # image/jpeg, application/pdf
    name = db.Column(db.String(255), nullable=True) # original filename
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    request = db.relationship("OnboardingRequest", backref=db.backref("documents", lazy=True))
    employee = db.relationship("Employee", backref=db.backref("documents", lazy=True))

    def to_dict(self):
        return {
            "id": self.id,
            "request_id": self.request_id,
            "employee_id": self.employee_id,
            "file_url": self.file_url,
            "file_type": self.file_type,
            "name": self.name,
            "created_at": self.created_at.isoformat()
        }
