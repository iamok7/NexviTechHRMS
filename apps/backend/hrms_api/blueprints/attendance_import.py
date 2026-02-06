from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import select
from datetime import datetime, timedelta
from hrms_api.extensions import db
from hrms_api.models.attendance_import import AttendanceImportJob, AttendanceImportError
from hrms_api.services.attendance_import_service import process_import_sync
from hrms_api.services.techpro_attendance_parser import parse_techpro_excel, create_attendance_from_parsed
from hrms_api.common.auth import requires_roles, requires_perms
from hrms_api.rbac import require_perm
from hrms_api.models.attendance_punch import AttendancePunch


# Force Reload Trigger
bp = Blueprint("attendance_import", __name__, url_prefix="/api/v1/attendance/import")

@bp.post("/sheet")
@jwt_required()
@require_perm("attendance.import.sheet")
def upload_sheet():
    """
    Upload Excel/CSV for bulk attendance import.
    """
    if 'file' not in request.files:
        return jsonify({"success": False, "error": "No file part"}), 400
        
    file = request.files['file']
    if file.filename == '':
        return jsonify({"success": False, "error": "No selected file"}), 400
        
    company_id = request.form.get('company_id')
    mode = request.form.get('mode', 'replace')
    
    if not company_id:
        return jsonify({"success": False, "error": "company_id is required"}), 400
        
    # Create Job
    job = AttendanceImportJob(
        company_id=int(company_id),
        file_name=file.filename,
        mode=mode,
        status='pending',
        created_by_id=get_jwt_identity() # Assuming ID is in JWT identity
    )
    db.session.add(job)
    db.session.commit()
    
    # Process Synchronously (v1)
    try:
        process_import_sync(job.id, file)
    except Exception as e:
        current_app.logger.exception("Import job failed")
        db.session.rollback()
        
        # Update job status to failed in a new transaction
        try:
            job = db.session.get(AttendanceImportJob, job.id)
            if job:
                job.status = 'failed'
                job.message = str(e)[:255] # Truncate if necessary, though text is usually unlimited
                job.completed_at = datetime.utcnow()
                db.session.commit()
        except Exception as update_err:
            current_app.logger.error(f"Failed to update job status: {update_err}")
            
        return jsonify({
            "success": False,
            "error": {
                "message": "Attendance import failed",
                "detail": str(e)
            },
            "data": {
                "job_id": job.id,
                "status": "failed"
            }
        }), 500
        
    return jsonify({
        "success": True,
        "data": {
            "job_id": job.id,
            "status": job.status,
            "total_rows": job.total_rows,
            "success_count": job.success_count,
            "error_count": job.error_count,
            "message": job.message
        }
    }), 201

@bp.get("/jobs")
@require_perm("attendance.import.jobs.view")
def list_jobs():
    company_id = request.args.get('company_id')
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 20))
    
    q = select(AttendanceImportJob).order_by(AttendanceImportJob.created_at.desc())
    
    if company_id:
        q = q.where(AttendanceImportJob.company_id == int(company_id))
        
    pagination = db.paginate(q, page=page, per_page=limit)
    
    data = []
    for job in pagination.items:
        data.append({
            "id": job.id,
            "file_name": job.file_name,
            "mode": job.mode,
            "status": job.status,
            "total_rows": job.total_rows,
            "success_count": job.success_count,
            "error_count": job.error_count,
            "created_at": job.created_at.isoformat() if job.created_at else None,
            "completed_at": job.completed_at.isoformat() if job.completed_at else None
        })
        
    return jsonify({
        "success": True,
        "data": data,
        "meta": {
            "page": page,
            "limit": limit,
            "total": pagination.total,
            "pages": pagination.pages
        }
    })

@bp.get("/jobs/<int:job_id>")
@require_perm("attendance.import.jobs.view")
def get_job_details(job_id):
    job = db.session.get(AttendanceImportJob, job_id)
    if not job:
        return jsonify({"success": False, "error": "Job not found"}), 404
        
    errors = []
    if job.error_count > 0:
        # Fetch errors
        err_recs = db.session.scalars(
            select(AttendanceImportError).where(AttendanceImportError.job_id == job.id).limit(100)
        ).all()
        for e in err_recs:
            errors.append({
                "row": e.row_number,
                "emp_code": e.employee_code,
                "date": e.attendance_date.isoformat() if e.attendance_date else None,
                "message": e.error_message
            })
            
    return jsonify({
        "success": True,
        "data": {
            "id": job.id,
            "file_name": job.file_name,
            "mode": job.mode,
            "status": job.status,
            "total_rows": job.total_rows,
            "success_count": job.success_count,
            "error_count": job.error_count,
            "message": job.message,
            "created_at": job.created_at.isoformat() if job.created_at else None,
            "errors": errors
        }
    })


# --------------------------------------------------------------------------
# Techpro Format Import
# --------------------------------------------------------------------------

@bp.post("/techpro")
@jwt_required()
def upload_techpro_sheet():
    """
    Upload Techpro Attendance Format Excel for bulk attendance import.
    
    Required: multipart/form-data with 'file'
    Matches employees by EmpNo (code) across all companies.
    """
    if 'file' not in request.files:
        return jsonify({"success": False, "error": "No file part"}), 400
        
    file = request.files['file']
    if file.filename == '':
        return jsonify({"success": False, "error": "No selected file"}), 400
    
    current_app.logger.info(f"Techpro import: file={file.filename}")
    
    target_month_str = request.form.get("target_month") 
    
    try:
        # Parse the Techpro format Excel
        result = parse_techpro_excel(file, target_month=target_month_str)
        
        if not result["success"]:
            return jsonify({
                "success": False,
                "error": result.get("error", "Unknown parsing error"),
                "errors": result.get("errors", [])
            }), 400
        
        # Create attendance punches
        # NOTE: The cleanup/wipe logic is now handled inside create_attendance_from_parsed
        # which wipes the FULL MONTH to prevent ghost records outside the file's date range.
        user_id = get_jwt_identity()
        parsed_rows = result["parsed_rows"]
        
        success_count, skip_count, updated_employees = create_attendance_from_parsed(
            parsed_rows, 
            user_id
        )
        
        # --- NEW: Trigger Rollup Generation ---
        # The import covers a specific date range. We should regenerate rollups for the month(s) involved.
        # We can determine the month from the parsed data date_range.
        # Usually Techpro sheets are single month.
        
        rollup_summary = {"generated": 0, "errors": []}
        
        if parsed_rows:
            # Determine unique (company, year, month) combos from the parsed data
            # And the list of employees for each.
            from collections import defaultdict
            affected_months = defaultdict(set) # (company_id, year, month) -> {emp_ids}
            
            for row in parsed_rows:
                d = row['date']
                if isinstance(d, str):
                    d = datetime.fromisoformat(d).date()
                elif isinstance(d, datetime):
                    d = d.date()
                    
                key = (row['company_id'], d.year, d.month)
                affected_months[key].add(row['employee_id'])
            
            from hrms_api.services.attendance_monthly_rollup_service import generate_monthly_rollups
            
            for (cid, year, month), emp_ids in affected_months.items():
                current_app.logger.info(f"Auto-generating rollups for Comp {cid} {month}/{year} (Emps: {len(emp_ids)})")
                try:
                    res = generate_monthly_rollups(
                        company_id=cid,
                        year=year,
                        month=month,
                        employee_ids=list(emp_ids),
                        force=True, # Force overwrite to ensure Excel data is locked-in
                        current_user_id=user_id if isinstance(user_id, int) else None
                    )
                    rollup_summary["generated"] += res.get("processed_count", 0)
                    if res.get("errors"):
                        rollup_summary["errors"].extend(res["errors"])
                except Exception as e:
                    current_app.logger.exception(f"Failed to auto-generate rollup for {cid} {month}/{year}")
                    rollup_summary["errors"].append({"error": str(e)})

        return jsonify({
            "success": True,
            "data": {
                "file_name": file.filename,
                "date_range": result["date_range"],
                "employees_found": result["employees_found"],
                "employees_not_found": result["employees_not_found"],
                "total_dates": result["total_dates"],
                "attendance_created": success_count,
                "attendance_skipped": skip_count,
                "rollup_generation": rollup_summary,
                "parse_errors": result["errors"],
                "updated_employees": updated_employees
            }
        }), 201
        
    except Exception as e:
        current_app.logger.exception("Techpro import failed")
        db.session.rollback()
        return jsonify({
            "success": False,
            "error": f"Import failed: {str(e)}"
        }), 500
