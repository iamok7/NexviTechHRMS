from datetime import datetime
from hrms_api.extensions import db

class Holiday(db.Model):
    __tablename__ = "holidays"
    id = db.Column(db.Integer, primary_key=True)
    company_id  = db.Column(db.Integer, db.ForeignKey("companies.id", ondelete="RESTRICT"), nullable=False, index=True)
    client_id   = db.Column(db.Integer, db.ForeignKey("clients.id", ondelete="CASCADE"), nullable=True, index=True)
    location_id = db.Column(db.Integer, db.ForeignKey("locations.id", ondelete="SET NULL"), nullable=True, index=True)
    date        = db.Column(db.Date, nullable=False)
    name        = db.Column(db.String(120), nullable=False)
    description = db.Column(db.Text, nullable=True)
    is_optional = db.Column(db.Boolean, nullable=False, default=False)
    is_recurring = db.Column(db.Boolean, default=False)
    is_active = db.Column(db.Boolean, default=True)
    created_at  = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    
    # Relationships
    company = db.relationship("Company")
    client = db.relationship("Client")
    location = db.relationship("Location")
    __table_args__ = (
        db.UniqueConstraint("company_id", "location_id", "date", name="uq_holiday_company_location_date"),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "company_id": self.company_id,
            "client_id": self.client_id,
            "location_id": self.location_id,
            "company_name": self.company.name if self.company else None,
            "client_name": self.client.name if self.client else None,
            "location_name": self.location.name if self.location else None,
            "date": self.date.isoformat() if self.date else None,
            "name": self.name,
            "description": self.description,
            "is_recurring": self.is_recurring,
            "is_active": self.is_active,
            "is_optional": self.is_optional
        }

class WeeklyOffRule(db.Model):
    __tablename__ = "weekly_off_rules"
    id = db.Column(db.Integer, primary_key=True)
    company_id  = db.Column(db.Integer, db.ForeignKey("companies.id", ondelete="RESTRICT"), nullable=False, index=True)
    client_id   = db.Column(db.Integer, db.ForeignKey("clients.id", ondelete="CASCADE"), nullable=True, index=True)
    location_id = db.Column(db.Integer, db.ForeignKey("locations.id", ondelete="SET NULL"), nullable=True, index=True)
    department_id = db.Column(db.Integer, db.ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True)
    designation_id = db.Column(db.Integer, db.ForeignKey("designations.id", ondelete="SET NULL"), nullable=True, index=True)
    weekday     = db.Column(db.SmallInteger, nullable=False)  # 0=Mon .. 6=Sun
    is_alternate = db.Column(db.Boolean, nullable=False, default=False)  # true => use week_numbers
    week_numbers = db.Column(db.String(20), nullable=True)              # e.g. "2,4"
    is_active   = db.Column(db.Boolean, nullable=False, default=True)
    created_at   = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    
    # Relationships
    company = db.relationship("Company")
    client = db.relationship("Client")
    location = db.relationship("Location")
    department = db.relationship("Department")
    designation = db.relationship("Designation")
    
    __table_args__ = (
        db.UniqueConstraint("company_id", "client_id", "department_id", "designation_id", "weekday", "is_alternate", "week_numbers", name="uq_weekoff_rule_v2"),
    )
    
    def to_dict(self):
        return {
            "id": self.id,
            "company_id": self.company_id,
            "client_id": self.client_id,
            "location_id": self.location_id,
            "department_id": self.department_id,
            "designation_id": self.designation_id,
            "weekday": self.weekday,
            "weekday_name": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][self.weekday] if self.weekday is not None else None,
            "is_alternate": self.is_alternate,
            "week_numbers": self.week_numbers,
            "is_active": self.is_active,
            "company_name": self.company.name if self.company else None,
            "client_name": self.client.name if self.client else None,
            "department_name": self.department.name if self.department else None,
            "designation_name": self.designation.name if self.designation else None,
        }

class Shift(db.Model):
    __tablename__ = "shifts"
    id = db.Column(db.Integer, primary_key=True)
    company_id   = db.Column(db.Integer, db.ForeignKey("companies.id", ondelete="RESTRICT"), nullable=False, index=True)
    client_id    = db.Column(db.Integer, db.ForeignKey("clients.id", ondelete="CASCADE"), nullable=True, index=True)
    code         = db.Column(db.String(20), nullable=False)
    name         = db.Column(db.String(60), nullable=False)
    start_time   = db.Column(db.Time, nullable=False)
    end_time     = db.Column(db.Time, nullable=False)
    break_minutes = db.Column(db.Integer, nullable=False, default=0)
    grace_minutes = db.Column(db.Integer, nullable=False, default=0)
    is_night     = db.Column(db.Boolean, nullable=False, default=False)
    created_at   = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    __table_args__ = (
        db.UniqueConstraint("company_id", "code", name="uq_shift_company_code"),
    )
