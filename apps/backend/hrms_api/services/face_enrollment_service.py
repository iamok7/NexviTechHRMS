import os
import uuid
from typing import List, Dict, Any
from werkzeug.utils import secure_filename
from flask import current_app

from hrms_api.extensions import db
from hrms_api.models.face_profile import EmployeeFaceProfile
from hrms_api.models.employee import Employee
from hrms_api.services.face_engine import FaceEngine

class FaceEnrollmentService:
    
    UPLOAD_FOLDER = "static/uploads/faces"
    
    @staticmethod
    def _save_image(file_storage, employee_id) -> str:
        # Ensure directory exists
        base_dir = os.path.join(current_app.root_path, FaceEnrollmentService.UPLOAD_FOLDER)
        os.makedirs(base_dir, exist_ok=True)
        
        ext = os.path.splitext(file_storage.filename)[1]
        if not ext:
            ext = ".jpg" # Default
        filename = f"{employee_id}_{uuid.uuid4().hex}{ext}"
        path = os.path.join(base_dir, filename)
        file_storage.save(path)
        
        # Return relative path for DB
        return f"{FaceEnrollmentService.UPLOAD_FOLDER}/{filename}"

    @staticmethod
    def enroll_faces_for_employee(
        company_id: int,
        employee_id: int,
        images: List[Any], # List of FileStorage
        provider: str = 'internal',
        current_user_id: int = None,
        label: str = None
    ) -> Dict[str, Any]:
        
        # 1. Validate Employee
        emp = Employee.query.get(employee_id)
        if not emp or emp.company_id != company_id:
            return {"success": False, "error": "Employee not found or access denied"}
            
        # 2. Process Images and Create Profiles
        created_profiles = []
        
        for img in images:
            if not img: continue
            
            # Save locally
            rel_path = FaceEnrollmentService._save_image(img, employee_id)
            abs_path = os.path.join(current_app.root_path, rel_path)
            
            embedding = None
            if provider == 'internal':
                embedding = FaceEngine.get_embedding(abs_path)
                if not embedding:
                    # If embedding fails, we should probably remove the uploaded file to avoid clutter
                    try:
                        os.remove(abs_path)
                    except:
                        pass
                    continue # Skip invalid faces
            
            # Create Profile
            profile = EmployeeFaceProfile(
                employee_id=employee_id,
                image_url=rel_path,
                images=[rel_path],
                embedding=embedding if embedding else [],
                provider=provider,
                label=label,
                is_active=True,
                meta={}
            )
            db.session.add(profile)
            created_profiles.append(profile)
            
        if not created_profiles:
             return {"success": False, "error": "No valid faces detected in uploaded images"}
            

             
        db.session.commit()
        
        return {
            "success": True,
            "enrolled_count": len(created_profiles),
            "profiles": [{"id": p.id, "url": p.image_url} for p in created_profiles]
        }

    @staticmethod
    def get_enrollments(company_id: int, employee_id: int) -> List[Dict]:
        profiles = EmployeeFaceProfile.query.filter_by(employee_id=employee_id, is_active=True).all()
        return [{
            "id": p.id,
            "image_url": p.image_url,
            "provider": p.provider,
            "created_at": p.created_at.isoformat()
        } for p in profiles]
