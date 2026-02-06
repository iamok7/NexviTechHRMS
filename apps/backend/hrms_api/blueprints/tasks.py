import os
from flask import Blueprint, request, jsonify, send_from_directory, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import or_
from datetime import datetime
from werkzeug.utils import secure_filename

from hrms_api.extensions import db
from hrms_api.models.task import Task, TaskComment
from hrms_api.models.employee import Employee
from hrms_api.models.user import User
from hrms_api.models.security import Role, UserRole

bp = Blueprint("tasks", __name__, url_prefix="/api/v1/tasks")

UPLOAD_FOLDER = 'uploads/tasks'

def _fail(msg, code=400):
    return jsonify({"success": False, "error": {"message": msg}}), code

def _ok(data, **meta):
    res = {"success": True, "data": data}
    if meta:
        res["meta"] = meta
    return jsonify(res), 200

def _get_current_user():
    uid = get_jwt_identity()
    if not uid: return None
    return User.query.get(uid)

def _get_active_role_code(user):
    if not user: return "employee"
    if hasattr(user, "active_role") and user.active_role:
        return user.active_role.code
    
    if not user.user_roles:
        return "employee"
    
    roles = {ur.role.code for ur in user.user_roles if ur.role}
    if "admin" in roles: return "admin"
    if "hr" in roles: return "hr"
    if "manager" in roles: return "manager"
    if "supervisor" in roles: return "supervisor"
    return "employee"

@bp.get("")
@jwt_required()
def list_tasks():
    user = _get_current_user()
    if not user: return _fail("User not found", 401)

    role = _get_active_role_code(user)
    user_id = user.id
    
    # Try to resolve employee context
    emp = Employee.query.filter_by(email=user.email).first()
    emp_id = emp.id if emp else None
    
    q = Task.query

    company_id = request.args.get("company_id")
    if company_id:
        q = q.filter(Task.company_id == company_id)
    
    # Role Filtering
    if role in ("admin", "manager"):
        pass # See all
    elif role == "hr":
         # HR sees all usually, unless restricted. Keeping full visibility for now.
         pass
    elif role == "supervisor":
        # Supervisor sees tasks they created OR tasks assigned to them
        if emp_id:
            q = q.filter(or_(Task.created_by_id == user_id, Task.assignee_id == emp_id))
        else:
            q = q.filter(Task.created_by_id == user_id)
    else:
        # Employee sees only assigned tasks
        if emp_id:
            q = q.filter(Task.assignee_id == emp_id)
        else:
            return _ok([]) 

    tasks = q.order_by(Task.updated_at.desc()).all()
    return _ok([t.to_dict() for t in tasks])

@bp.post("")
@jwt_required()
def create_task():
    try:
        user = _get_current_user()
        if not user: return _fail("User not found", 401)

        data = request.json
        if not data.get("title"):
            return _fail("Title is required")
        
        role = _get_active_role_code(user)
        
        # Restriction: Employees cannot create tasks
        if role == "employee":
            return _fail("You do not have permission to create tasks", 403)

        due_date = None
        if data.get("due_date"):
            try:
                due_date = datetime.fromisoformat(data["due_date"].replace("Z", "+00:00"))
            except:
                 pass
        
        cid = data.get("company_id", 1)

        t = Task(
            company_id=cid,
            title=data["title"],
            description=data.get("description"),
            status=data.get("status", "To Do"),
            priority=data.get("priority", "Medium"),
            assignee_id=data.get("assignee_id"),
            created_by_id=user.id,
            due_date=due_date
        )
        
        db.session.add(t)
        db.session.commit()
        return _ok(t.to_dict())
    except Exception as e:
        db.session.rollback()
        import traceback
        traceback.print_exc()
        return _fail(f"Error: {str(e)}", 500)

@bp.patch("/<int:task_id>/status")
@jwt_required()
def update_status(task_id):
    t = Task.query.get_or_404(task_id)
    data = request.json
    new_status = data.get("status")
    
    # Allow assignee checking if needed. For now allow anyone who can see it (checked implicitly by UI logic, but safer to enforce)
    # If using list_tasks filtering, we assume if they can access ID they can update status? 
    # Logic: Assignee CAN update status. 
    
    if new_status:
        t.status = new_status
        db.session.commit()
    return _ok(t.to_dict())

@bp.put("/<int:task_id>")
@jwt_required()
def update_task(task_id):
    user = _get_current_user()
    if not user: return _fail("User not found", 401)
    
    # Check permission
    role = _get_active_role_code(user)
    t = Task.query.get_or_404(task_id)
    
    # Allow update if High Authority OR if User is the Creator
    if role not in ("admin", "manager", "hr") and t.created_by_id != user.id:
         # Supervisors can update tasks they created (handled by created_by_id check above)
         # But if supervisor didn't create it, they shouldn't update it unless they are higher up?
         # Existing logic said "supervisor" could update ANY task. 
         # Let's keep "supervisor" broad permission if that was intended, OR restrict.
         # The original code allowed: admin, manager, hr, supervisor.
         # So we keep that, AND add `or t.created_by_id == user.id`.
         
         # Re-evaluating original code: 
         # if role not in ("admin", "manager", "hr", "supervisor"): fail
         
         # New Logic: 
         # IF (role is admin/manager/hr/supervisor) OR (user is creator) -> OK
         # ELSE -> FAIL
         
        if role not in ("admin", "manager", "hr", "supervisor"):
             return _fail("You do not have permission to update task details", 403)
    data = request.json
    
    if "title" in data: t.title = data["title"]
    if "description" in data: t.description = data["description"]
    if "priority" in data: t.priority = data["priority"]
    if "assignee_id" in data: t.assignee_id = data["assignee_id"]
    if "due_date" in data:
         try:
            t.due_date = datetime.fromisoformat(data["due_date"].replace("Z", "+00:00"))
         except:
            pass
    
    db.session.commit()
    return _ok(t.to_dict())

@bp.delete("/<int:task_id>")
@jwt_required()
def delete_task(task_id):
    user = _get_current_user()
    if not user: return _fail("User not found", 401)

    role = _get_active_role_code(user)
    t = Task.query.get_or_404(task_id)
    
    # Allow delete if High Authority OR if User is the Creator
    # Logic: (Role in Privileged) OR (created_by_id == user.id)
    can_delete = (role in ("admin", "manager", "hr", "supervisor")) or (t.created_by_id == user.id)
    
    if not can_delete:
        return _fail("You do not have permission to delete tasks", 403)
    db.session.delete(t)
    db.session.commit()
    return _ok({"deleted": True})

@bp.get("/<int:task_id>/comments")
@jwt_required()
def get_comments(task_id):
    comments = TaskComment.query.filter_by(task_id=task_id).order_by(TaskComment.created_at.asc()).all()
    # Need to fetch user names
    res = []
    for c in comments:
        cd = c.to_dict()
        # Enrich with user name
        u = User.query.get(c.user_id)
        if u:
            cd['user_name'] = u.full_name or u.email
        else:
            cd['user_name'] = 'Unknown'
            
        if cd.get('image_path'):
            # Convert path to Full URL
            # stored as 'uploads/tasks/filename'
            cd['image_url'] = f"/api/v1/tasks/files/{os.path.basename(cd['image_path'])}"
        
        res.append(cd)
    return _ok(res)

@bp.post("/<int:task_id>/comments")
@jwt_required()
def add_comment(task_id):
    user = _get_current_user()
    if not user: return _fail("User not found", 401)

    # Check for multipart
    content = request.json.get("content") if request.is_json else request.form.get("content")
    image = request.files.get("image")
    
    if not content and not image:
        return _fail("Content or Image required")
        
    image_path = None
    if image and image.filename:
        filename = secure_filename(f"{task_id}_{int(datetime.now().timestamp())}_{image.filename}")
        # Build path relative to app root or defined folder
        # root is .../apps/backend
        # We want .../apps/backend/uploads/tasks
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) # hrms_api/blueprints/tasks.py -> .../backend
        upload_dir = os.path.join(base_dir, UPLOAD_FOLDER)
        os.makedirs(upload_dir, exist_ok=True)
        
        save_path = os.path.join(upload_dir, filename)
        image.save(save_path)
        image_path = os.path.join(UPLOAD_FOLDER, filename) # Store relative path

    c = TaskComment(
        task_id=task_id,
        user_id=user.id,
        content=content or "",
        image_path=image_path
    )
    db.session.add(c)
    db.session.commit()
    
    cd = c.to_dict()
    # Enrich return
    u = User.query.get(user.id)
    cd['user_name'] = u.full_name or u.email
    if cd.get('image_path'):
         cd['image_url'] = f"/api/v1/tasks/files/{os.path.basename(cd['image_path'])}"
         
    return _ok(cd)

@bp.route('/files/<path:filename>')
def get_task_file(filename):
    # serve from uploads/tasks
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    upload_dir = os.path.join(base_dir, UPLOAD_FOLDER)
    return send_from_directory(upload_dir, filename)
