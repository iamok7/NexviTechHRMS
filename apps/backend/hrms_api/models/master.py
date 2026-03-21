from datetime import datetime

from sqlalchemy.sql import func
from sqlalchemy.dialects.postgresql import JSONB

from hrms_api.extensions import db


class Company(db.Model):
    __tablename__ = "companies"

    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(50), unique=True, nullable=False)
    name = db.Column(db.String(255), nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    deleted_at = db.Column(db.DateTime(timezone=True))
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    
    # Pay Cycle Configuration (1-28)
    pay_cycle_start_day = db.Column(db.Integer, default=1, nullable=True)

    def soft_delete(self):
        self.is_active = False
        self.deleted_at = func.now()


class Location(db.Model):
    """
    A physical work location / site.

    New fields for geo-fence based attendance:

      geo_lat, geo_lon   -> center point of the location (optional)
      geo_radius_m       -> allowed radius in meters for selfie/face attendance
                             (default: 500)
    """

    __tablename__ = "locations"

    id = db.Column(db.Integer, primary_key=True)
    company_id = db.Column(
        db.Integer,
        db.ForeignKey("companies.id", ondelete="RESTRICT"),
        nullable=False,
    )
    client_id = db.Column(db.Integer, db.ForeignKey("clients.id", ondelete="CASCADE"), nullable=True)
    name = db.Column(db.String(120), nullable=False)

    # --- geofence config (used by selfie/face attendance) ---
    geo_lat = db.Column(db.Numeric(9, 6), nullable=True)
    geo_lon = db.Column(db.Numeric(9, 6), nullable=True)
    geo_radius_m = db.Column(db.Integer, nullable=False, default=500)

    is_active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        db.UniqueConstraint("company_id", "name", name="uq_location_company_name"),
    )

    company = db.relationship(
        "Company", backref=db.backref("locations", lazy="dynamic")
    )

    # small helper for later if we need it in views/services
    def geo_center(self):
        """Return (lat, lon, radius_m) or (None, None, None) if not configured."""
        if self.geo_lat is None or self.geo_lon is None:
            return None, None, None
        return float(self.geo_lat), float(self.geo_lon), int(self.geo_radius_m or 0)


# Department — per company
class Department(db.Model):
    __tablename__ = "departments"

    id = db.Column(db.Integer, primary_key=True)
    company_id = db.Column(
        db.Integer,
        db.ForeignKey("companies.id", ondelete="RESTRICT"),
        nullable=False,
    )
    client_id = db.Column(db.Integer, db.ForeignKey("clients.id", ondelete="CASCADE"), nullable=True)
    name = db.Column(db.String(120), nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    
    # Pay Cycle Override
    pay_cycle_start_day = db.Column(db.Integer, default=None, nullable=True)

    __table_args__ = (
        db.UniqueConstraint("company_id", "name", name="uq_department_company_name"),
    )

    company = db.relationship(
        "Company", backref=db.backref("departments", lazy="dynamic")
    )


# Designation — per department
class Designation(db.Model):
    __tablename__ = "designations"

    id = db.Column(db.Integer, primary_key=True)
    department_id = db.Column(
        db.Integer,
        db.ForeignKey("departments.id", ondelete="RESTRICT"),
        nullable=False,
    )
    client_id = db.Column(db.Integer, db.ForeignKey("clients.id", ondelete="CASCADE"), nullable=True)
    name = db.Column(db.String(120), nullable=False)
    ot_rate = db.Column(db.Float, default=0.0, nullable=True)
    # Per-designation PF/ESIC overrides (inherits from client settings when absent)
    # Keys: pf_enabled, pf_limit_enabled, pf_ceiling, esic_enabled, esic_deduction_base
    compliance_overrides = db.Column(JSONB, default=dict, server_default='{}', nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        db.UniqueConstraint("department_id", "name", name="uq_designation_dept_name"),
    )

    department = db.relationship(
        "Department", backref=db.backref("designations", lazy="dynamic")
    )


# Grade — global
class Grade(db.Model):
    __tablename__ = "grades"

    id = db.Column(db.Integer, primary_key=True)
    company_id = db.Column(
        db.Integer,
        db.ForeignKey("companies.id", ondelete="RESTRICT"),
        nullable=False,
    )
    client_id = db.Column(db.Integer, db.ForeignKey("clients.id", ondelete="CASCADE"), nullable=True)
    name = db.Column(db.String(60), nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        db.UniqueConstraint("company_id", "name", name="uq_grade_company_name"),
    )

    company = db.relationship(
        "Company", backref=db.backref("grades", lazy="dynamic")
    )


# Cost Center — global with unique code
class CostCenter(db.Model):
    __tablename__ = "cost_centers"

    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(32), unique=True, nullable=False)
    name = db.Column(db.String(120), nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
