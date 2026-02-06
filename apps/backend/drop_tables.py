from hrms_api import create_app
from hrms_api.extensions import db
from sqlalchemy import text, inspect

app = create_app()
with app.app_context():
    with db.engine.connect() as conn:
        conn.execute(text("DROP INDEX IF EXISTS ix_attendance_import_errors_job_id"))
        conn.execute(text("DROP INDEX IF EXISTS ix_attendance_import_jobs_company_id"))
        conn.execute(text("DROP TABLE IF EXISTS attendance_import_errors CASCADE"))
        conn.execute(text("DROP TABLE IF EXISTS attendance_import_jobs CASCADE"))
        conn.commit()
    
    insp = inspect(db.engine)
    if insp.has_table("attendance_import_jobs"):
        print("ERROR: attendance_import_jobs still exists!")
    else:
        print("attendance_import_jobs dropped.")
