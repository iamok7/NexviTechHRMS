import os
import uuid
import logging
from datetime import datetime
from typing import Optional, Dict, Any
from werkzeug.utils import secure_filename
from flask import current_app

from hrms_api.extensions import db
from hrms_api.models.face_profile import EmployeeFaceProfile
from hrms_api.models.face_log import FaceAttendanceLog
from hrms_api.models.attendance_punch import AttendancePunch
from hrms_api.models.face_models import AttendanceDevice
from hrms_api.models.employee import Employee
from hrms_api.models.master import Location
from hrms_api.services.face_engine import FaceEngine
from hrms_api.services.geofence import GeofenceService

class FaceAttendanceService:
    
    UPLOAD_FOLDER = "static/uploads/faces"
    SIMILARITY_THRESHOLD = 0.85  # Stricter threshold for Facenet512 (was 0.75)
    logger = logging.getLogger(__name__)

    @staticmethod
    def _save_image(file_storage, prefix="punch") -> str:
        base_dir = os.path.join(current_app.root_path, FaceAttendanceService.UPLOAD_FOLDER)
        os.makedirs(base_dir, exist_ok=True)
        
        ext = os.path.splitext(file_storage.filename)[1] or ".jpg"
        filename = f"{prefix}_{uuid.uuid4().hex}{ext}"
        path = os.path.join(base_dir, filename)
        file_storage.save(path)
        return f"{FaceAttendanceService.UPLOAD_FOLDER}/{filename}"

    @staticmethod
    def process_face_punch(
        company_id: int,
        image_file: Any,
        device_code: Optional[str] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        captured_at: Optional[datetime] = None,
        current_user_id: Optional[int] = None,
        employee_id: Optional[int] = None # Added for 1:1 verification
    ) -> Dict[str, Any]:
        
        # 1. Resolve Device & Location
        device = None
        location_id = None
        device_id_int = None
        
        if device_code:
            device = AttendanceDevice.query.filter_by(company_id=company_id, code=device_code, is_active=True).first()
            if device:
                location_id = device.location_id
                device_id_int = device.id
        
        # 2. Save Image
        rel_path = FaceAttendanceService._save_image(image_file, prefix=f"cmp{company_id}")
        abs_path = os.path.join(current_app.root_path, rel_path)
        
        # 3. Face Recognition (Match)
        embedding = FaceEngine.get_embedding(abs_path)
        
        # Init Log ONLY if we have an employee_id (1:1 mode)
        # Otherwise wait until we find a match (1:N mode)
        log = None
        if employee_id:
            log = FaceAttendanceLog(
                employee_id=employee_id,
                attendance_device_id=device_id_int,
                device_code=device_code,
                req_lat=latitude,
                req_lng=longitude,
                created_at=datetime.utcnow(),
                location_status="UNKNOWN",
                face_status="UNKNOWN",
                result="PENDING"
            )

        if not embedding:
            if log:
                log.face_status = "NO_FACE"
                log.result = "REJECTED"
                log.error_message = "Face detection failed"
                db.session.add(log)
                db.session.commit()
            FaceAttendanceService.logger.warning(f"Face detection failed for punch in company {company_id}")
            return {
                "success": True, 
                "verified": False,
                "result_code": "NO_FACE_DETECTED",
                "error": "Face detection failed. Ensure your face is clearly visible within the frame."
            }

        print(f"🔵 DEBUG: Got embedding from uploaded image, length = {len(embedding) if embedding else 'NONE'}")
        print(f"🔵 DEBUG: Uploaded embedding sample (first 5): {embedding[:5] if embedding else 'NONE'}")
        
        # Match logic
        query = EmployeeFaceProfile.query.join(Employee).filter(
            Employee.company_id == company_id,
            EmployeeFaceProfile.is_active == True
        )
        
        # 🔒 SECURITY FIX: If employee_id is provided, ONLY match against that employee
        if employee_id:
            query = query.filter(EmployeeFaceProfile.employee_id == employee_id)
            FaceAttendanceService.logger.info(f"Performing 1:1 face verification for employee {employee_id}")
        else:
            FaceAttendanceService.logger.info(f"Performing 1:N face identification in company {company_id}")

        profiles = query.all()
        
        if not profiles:
            if log:
                log.face_status = "MISMATCH"
                log.result = "REJECTED"
                log.error_message = "No enrolled face records found"
                db.session.add(log)
                db.session.commit()
            return {"success": False, "error": "No enrolled face records found for this verify attempt."}

        print(f"🔵 DEBUG: Found {len(profiles)} enrolled profile(s) for comparison")
        
        # Vectorized Matching
        candidate_embs = [p.embedding for p in profiles]
        
        # DEBUG: Check stored embeddings
        for i, p in enumerate(profiles):
            stored_emb = p.embedding
            print(f"🔵 DEBUG: Stored profile {p.id} embedding sample (first 5): {stored_emb[:5] if stored_emb else 'NONE'}")
            print(f"🔵 DEBUG: Stored profile {p.id} embedding length: {len(stored_emb) if stored_emb else 'NONE'}")
        
        sims = FaceEngine.compute_batch_similarity(embedding, candidate_embs)
        
        print(f"🔵 DEBUG: Similarity scores: {sims}")
        
        best_sim = -1.0
        best_idx = -1
        
        if sims:
            best_sim = max(sims)
            best_idx = sims.index(best_sim)
        
        FaceAttendanceService.logger.info(f"🔍 Face Match Result: Best Score = {best_sim:.4f}, Threshold = {FaceAttendanceService.SIMILARITY_THRESHOLD}, Pass = {best_sim >= FaceAttendanceService.SIMILARITY_THRESHOLD}")
        print(f"🔍 DEBUG FACE: Best Score = {best_sim:.4f}, Threshold = {FaceAttendanceService.SIMILARITY_THRESHOLD}, Pass = {best_sim >= FaceAttendanceService.SIMILARITY_THRESHOLD}")
        
        if best_sim < FaceAttendanceService.SIMILARITY_THRESHOLD or best_idx == -1:
             FaceAttendanceService.logger.warning(f"Face mismatch. Best score: {best_sim:.4f} (Threshold: {FaceAttendanceService.SIMILARITY_THRESHOLD})")
             if log:
                 log.face_similarity = best_sim
                 log.face_status = "MISMATCH"
                 log.result = "REJECTED"
                 log.error_message = f"Face mismatch (Score: {best_sim:.2f})"
                 db.session.add(log)
                 db.session.commit()
             return {
                 "success": True, 
                 "verified": False,
                 "result_code": "FACE_MISMATCH",
                 "error": "Face does not match the registered profile.", 
                 "score": best_sim
             }
             
        best_profile = profiles[best_idx]
        matched_emp = best_profile.employee
        
        # If we didn't have a log (1:N mode), create it now
        if not log:
            log = FaceAttendanceLog(
                employee_id=matched_emp.id,
                attendance_device_id=device_id_int,
                device_code=device_code,
                req_lat=latitude,
                req_lng=longitude,
                created_at=datetime.utcnow(),
                location_status="UNKNOWN",
                face_status="UNKNOWN",
                result="PENDING"
            )

        log.employee_id = matched_emp.id
        log.face_similarity = best_sim
        log.face_status = "MATCH"
        db.session.add(log) # Add log to session
        
        # 4. Geofence Verification
        # Priority: Device Location > Employee Location
        target_loc = None
        if location_id:
            target_loc = Location.query.get(location_id)
        elif matched_emp.location_id:
            target_loc = matched_emp.location
            
        is_inside = True
        dist = 0
        
        if target_loc and target_loc.geo_lat and target_loc.geo_lon and latitude and longitude:
             site_lat = float(target_loc.geo_lat)
             site_lon = float(target_loc.geo_lon)
             radius = target_loc.geo_radius_m or 200
             is_inside, dist = GeofenceService.check_geofence(latitude, longitude, site_lat, site_lon, radius)
             log.distance_m = dist
             log.location_status = "INSIDE_GEOFENCE" if is_inside else "OUTSIDE_GEOFENCE"
        elif not target_loc:
             log.location_status = "NO_LOCATION_ASSIGNED"
             # Policy: Allow or Reject? Let's Allow but warn? Or Reject?
             # Spec says "mark note... or reject".
             # Let's reject if strict.
             # For now, let's assume valid if no location assigned (remote).
             is_inside = True
        else:
             log.location_status = "NO_GPS_DATA"
             # If device is KIOSK, maybe GPS not needed?
             if device and device.device_type == 'KIOSK':
                 is_inside = True
             else:
                 is_inside = False # Require GPS for mobile
        
        if not is_inside:
            # TEMPORARY: Allow punch even if outside geofence as per user request
            # We still record the status as OUTSIDE_GEOFENCE above
            pass
            # log.result = "REJECTED"
            # log.error_message = f"Geofence/GPS validation failed ({dist:.0f}m)"
            # db.session.commit()
            # return {"success": False, "error": log.error_message}

        # 5. Create Punch
        ts = captured_at or datetime.utcnow()
        
        # Determine direction?
        # Simple logic: Toggle based on last punch?
        # Or just default to 'in' if first, 'out' if last was 'in'?
        last_punch = AttendancePunch.query.filter_by(
            employee_id=matched_emp.id
        ).filter(
            db.func.date(AttendancePunch.ts) == ts.date()
        ).order_by(AttendancePunch.ts.desc()).first()
        
        direction = 'in'
        if last_punch and last_punch.direction == 'in':
            direction = 'out'
            
        punch = AttendancePunch(
            company_id=company_id,
            employee_id=matched_emp.id,
            ts=ts,
            direction=direction,
            method="face",
            device_id=device_code, # Store code in string column
            lat=latitude,
            lon=longitude,
            location_id=target_loc.id if target_loc else None,
            photo_url=rel_path,
            face_score=best_sim,
            note="Face Attendance"
        )
        db.session.add(punch)
        db.session.flush()
        
        log.punch_id = punch.id
        log.result = "MARKED"
        log.punch_type = direction.upper()
        
        db.session.commit()
        
        # Trigger daily recompute (sync for now to ensure instant update)
        try:
            from hrms_api.services.attendance_engine import recompute_daily
            recompute_daily(matched_emp.id, ts.date())
        except Exception as e:
            FaceAttendanceService.logger.error(f"Failed to recompute daily attendance: {e}")
        
        return {
            "success": True,
            "employee_id": matched_emp.id,
            "employee_name": f"{matched_emp.first_name} {matched_emp.last_name}",
            "punch_id": punch.id,
            "direction": direction,
            "score": best_sim
        }

    @staticmethod
    def verify_face_match(image_file) -> dict:
        # Re-using existing logic or calling generic one?
        # Let's keep the existing one but maybe update it to use new models if needed.
        # The existing one in previous file was fine.
        # I'll just copy it here or keep it if I didn't overwrite it?
        # I am overwriting the file. So I need to include it.
        
        base_dir = os.path.join(current_app.root_path, FaceAttendanceService.UPLOAD_FOLDER, "temp")
        os.makedirs(base_dir, exist_ok=True)
        ext = os.path.splitext(image_file.filename)[1] or ".jpg"
        filename = f"verify_{uuid.uuid4().hex}{ext}"
        abs_path = os.path.join(base_dir, filename)
        image_file.save(abs_path)
        
        try:
            embedding = FaceEngine.get_embedding(abs_path)
            if not embedding:
                return {"success": False, "error": "Face detection failed"}
                
            profiles = EmployeeFaceProfile.query.filter_by(is_active=True).all()
            
            best_sim = -1.0
            best_profile = None
            
            for p in profiles:
                sim = FaceEngine.compute_similarity(embedding, p.embedding)
                if sim > best_sim:
                    best_sim = sim
                    best_profile = p
            
            if best_sim >= FaceAttendanceService.SIMILARITY_THRESHOLD:
                emp = best_profile.employee
                return {
                    "success": True,
                    "match_found": True,
                    "employee": {
                        "id": emp.id,
                        "name": f"{emp.first_name} {emp.last_name}",
                        "email": emp.email,
                        "code": emp.code
                    },
                    "similarity": best_sim,
                    "profile_id": best_profile.id
                }
            else:
                return {
                    "success": True,
                    "match_found": False,
                    "best_similarity": best_sim
                }
        finally:
            if os.path.exists(abs_path):
                os.remove(abs_path)
