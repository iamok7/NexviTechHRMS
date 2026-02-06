import sys
import os
from flask import Flask

# Add path to find hrms_api
sys.path.append(os.getcwd())

from hrms_api import create_app
from hrms_api.extensions import db
from hrms_api.models.master import Company, Department, Designation, Grade
from hrms_api.models.client import Client

def verify():
    app = create_app()
    with app.app_context():
        print("Verifying Models...")
        
        # Test Company
        comp = Company.query.first()
        if not comp:
            print("Creating test company...")
            comp = Company(name="Test Comp", code="TEST001")
            db.session.add(comp)
            db.session.commit()
        print(f"Company: {comp.id} - {comp.name}")

        # Test Grade (New Schema)
        print("Testing Grade...")
        grade = Grade.query.filter_by(company_id=comp.id, name="Test Grade").first()
        if not grade:
            grade = Grade(company_id=comp.id, name="Test Grade")
            db.session.add(grade)
            db.session.commit()
        print(f"Grade: {grade.id} - {grade.name} (Company ID: {grade.company_id})")

        # Test Department
        print("Testing Department...")
        dept = Department.query.filter_by(company_id=comp.id, name="Test Dept").first()
        if not dept:
            dept = Department(company_id=comp.id, name="Test Dept")
            db.session.add(dept)
            db.session.commit()
        print(f"Department: {dept.id} - {dept.name}")

        # Test Designation (New Logic)
        print("Testing Designation...")
        desig = Designation.query.filter_by(department_id=dept.id, name="Test Desig").first()
        if not desig:
            desig = Designation(department_id=dept.id, name="Test Desig")
            db.session.add(desig)
            db.session.commit()
        
        # Verify Relationship traversal
        # Designation -> Department -> Company
        print(f"Designation: {desig.id} - {desig.name}")
        print(f"  -> Department: {desig.department.name}")
        print(f"  -> Company: {desig.department.company.name}")
        
        assert desig.department.company.id == comp.id
        print("Designation traversal verified!")

        print("\nVerification Successful!")

if __name__ == "__main__":
    try:
        verify()
    except Exception as e:
        print(f"\nVerification Failed: {e}")
        import traceback
        traceback.print_exc()
