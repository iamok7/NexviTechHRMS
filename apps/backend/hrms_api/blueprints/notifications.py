from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import select
from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.models.employee import Employee
from hrms_api.services.notification_service import (
    list_notifications_for_employee, 
    mark_notification_read, 
    mark_all_notifications_read
)

# Using a dedicated blueprint for notifications, but mounted under /api/v1/self/notifications 
# or just /api/v1/notifications? 
# User requested: /api/v1/self/notifications
# So let's make the url_prefix /api/v1/self/notifications

bp = Blueprint("notifications", __name__, url_prefix="/api/v1/self/notifications")

def get_current_employee_id():
    ident = get_jwt_identity()
    user = None
    if str(ident).isdigit():
        user = db.session.get(User, int(ident))
    else:
        user = db.session.execute(select(User).where(User.email == str(ident))).scalar_one_or_none()
        
    if not user:
        return None
        
    # Find employee linked to user (assuming email match or user_id link if we had it)
    # For now, relying on email match as per previous patterns
    emp = db.session.execute(select(Employee).where(Employee.email == user.email)).scalar_one_or_none()
    return emp.id if emp else None

@bp.get("")
@jwt_required()
def get_my_notifications():
    emp_id = get_current_employee_id()
    if not emp_id:
        return jsonify({"success": False, "error": "Employee profile not found"}), 404
        
    unread_only = request.args.get('unread_only', 'false').lower() == 'true'
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 20))
    
    result = list_notifications_for_employee(emp_id, unread_only, page, limit)
    return jsonify({"success": True, "data": result})

@bp.post("/<int:id>/read")
@jwt_required()
def mark_read(id):
    emp_id = get_current_employee_id()
    if not emp_id:
        return jsonify({"success": False, "error": "Employee profile not found"}), 404
        
    success = mark_notification_read(id, emp_id)
    if not success:
        return jsonify({"success": False, "error": "Notification not found or access denied"}), 404
        
    return jsonify({"success": True, "message": "Marked as read"})

@bp.post("/read-all")
@jwt_required()
def mark_all_read():
    emp_id = get_current_employee_id()
    if not emp_id:
        return jsonify({"success": False, "error": "Employee profile not found"}), 404
        
    mark_all_notifications_read(emp_id)
    return jsonify({"success": True, "message": "All notifications marked as read"})
