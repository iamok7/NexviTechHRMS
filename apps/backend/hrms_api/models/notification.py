from datetime import datetime
from hrms_api.extensions import db
from sqlalchemy.dialects.postgresql import JSONB

class Notification(db.Model):
    __tablename__ = 'notifications'

    id = db.Column(db.Integer, primary_key=True)
    employee_id = db.Column(db.Integer, db.ForeignKey('employees.id'), nullable=False, index=True)
    
    title = db.Column(db.String(255), nullable=False)
    body = db.Column(db.Text, nullable=False)
    
    type = db.Column(db.String(50), default='info') # info, warning, success, error
    category = db.Column(db.String(50), nullable=True) # leave, payslip, attendance, system
    
    data_json = db.Column(JSONB, nullable=True)
    
    is_read = db.Column(db.Boolean, default=False, index=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    read_at = db.Column(db.DateTime, nullable=True)

    employee = db.relationship('Employee', backref=db.backref('notifications', lazy='dynamic'))

    def __repr__(self):
        return f"<Notification {self.id} emp={self.employee_id} title='{self.title}'>"
