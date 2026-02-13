from flask import Blueprint, jsonify, request
from hrms_api.models.user import User
from hrms_api.extensions import db
from hrms_api.rbac import require_perm

bp = Blueprint("users", __name__, url_prefix="/api/v1/users")

@bp.get("")
@require_perm("user.manage")
def list_users():
    rows = User.query.order_by(User.id.asc()).all()
    return jsonify({
        "success": True,
        "data": [
            {"id": u.id, "email": u.email, "full_name": u.full_name, "status": u.status}
            for u in rows
        ]
    })

@bp.put("/<int:user_id>/password")
@require_perm("user.manage")
def reset_password(user_id):
    """
    Reset user password.
    """
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"success": False, "error": "User not found"}), 404
        
    data = request.get_json(silent=True) or {}
    password = data.get("password")
    
    if not password or len(password.strip()) < 6:
        return jsonify({"success": False, "error": "Password must be at least 6 characters"}), 422
        
    user.set_password(password.strip())
    db.session.commit()
    
    return jsonify({
        "success": True,
        "message": "Password updated successfully"
    })

@bp.put("/<int:user_id>")
@require_perm("user.manage")
def update_user(user_id):
    """
    Update user details (email, full_name, password).
    """
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"success": False, "error": "User not found"}), 404
        
    data = request.get_json(silent=True) or {}
    
    # Update Email
    if "email" in data:
        new_email = (data["email"] or "").strip().lower()
        if not new_email:
            return jsonify({"success": False, "error": "Email cannot be empty"}), 422
        # Check uniqueness if changed
        if new_email != user.email:
            existing = User.query.filter_by(email=new_email).first()
            if existing:
                return jsonify({"success": False, "error": "Email already in use"}), 422
            user.email = new_email
            
    # Update Name
    if "full_name" in data:
        user.full_name = (data["full_name"] or "").strip()
        
    # Update Password (Optional)
    if "password" in data and data["password"]:
        pwd = data["password"].strip()
        if len(pwd) < 6:
            return jsonify({"success": False, "error": "Password must be at least 6 characters"}), 422
        user.set_password(pwd)
        
    db.session.commit()
    
    return jsonify({
        "success": True,
        "message": "User updated successfully",
        "data": {"id": user.id, "email": user.email, "full_name": user.full_name}
    })
