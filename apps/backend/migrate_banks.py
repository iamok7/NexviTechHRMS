from hrms_api.extensions import db
from hrms_api.models.employee import Employee
from hrms_api.models.employee_bank import EmployeeBankAccount
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def migrate_bank_details():
    try:
        # Fetch all employees with bank details but possibly no linked bank account
        employees = Employee.query.filter(
            Employee.bank_account_no.isnot(None), 
            Employee.bank_account_no != ''
        ).all()
        
        migrated_count = 0
        skipped_count = 0
        
        for emp in employees:
            # Check if a primary account already exists
            existing_account = EmployeeBankAccount.query.filter_by(
                employee_id=emp.id,
                account_number=emp.bank_account_no
            ).first()
            
            if not existing_account:
                # Create new bank account record
                # Note: bank_name might be missing on old records, defaulting to "Unknown" or from employee if present
                bank_name = getattr(emp, 'bank_name', None) or "Unknown Bank"
                
                new_account = EmployeeBankAccount(
                    employee_id=emp.id,
                    bank_name=bank_name,
                    ifsc=emp.ifsc_code or "DB-MIGRATION",
                    account_number=emp.bank_account_no,
                    is_primary=True
                )
                db.session.add(new_account)
                migrated_count += 1
            else:
                skipped_count += 1
        
        db.session.commit()
        logger.info(f"Migration completed. Migrated: {migrated_count}, Skipped: {skipped_count}")
        print(f"Migration completed. Migrated: {migrated_count}, Skipped: {skipped_count}")
        
    except Exception as e:
        db.session.rollback()
        logger.error(f"Migration failed: {str(e)}")
        print(f"Migration failed: {str(e)}")

if __name__ == "__main__":
    from hrms_api.wsgi import app
    with app.app_context():
        print("Starting migration...")
        migrate_bank_details()
        print("Migration finished.")
