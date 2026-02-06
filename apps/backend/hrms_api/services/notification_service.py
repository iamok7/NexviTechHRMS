from datetime import datetime
from sqlalchemy import desc
from hrms_api.extensions import db
from hrms_api.models.notification import Notification

def create_notification(employee_id: int, title: str, body: str, *, category: str = None, type: str = "info", data: dict = None):
    """
    Creates a new in-app notification for an employee.
    """
    notif = Notification(
        employee_id=employee_id,
        title=title,
        body=body,
        category=category,
        type=type,
        data_json=data,
        is_read=False
    )
    db.session.add(notif)
    db.session.commit()
    return notif

def list_notifications_for_employee(employee_id: int, unread_only: bool = False, page: int = 1, limit: int = 20):
    """
    Returns paginated notifications for an employee.
    """
    q = Notification.query.filter_by(employee_id=employee_id)
    
    if unread_only:
        q = q.filter_by(is_read=False)
        
    # Sort by newest first
    q = q.order_by(desc(Notification.created_at))
    
    pagination = db.paginate(q, page=page, per_page=limit, error_out=False)
    
    return {
        "items": [{
            "id": n.id,
            "title": n.title,
            "body": n.body,
            "type": n.type,
            "category": n.category,
            "data": n.data_json,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat() if n.created_at else None,
            "read_at": n.read_at.isoformat() if n.read_at else None
        } for n in pagination.items],
        "meta": {
            "page": page,
            "limit": limit,
            "total": pagination.total,
            "pages": pagination.pages,
            "has_next": pagination.has_next
        }
    }

def mark_notification_read(notification_id: int, employee_id: int):
    """
    Marks a single notification as read if it belongs to the employee.
    """
    notif = Notification.query.filter_by(id=notification_id, employee_id=employee_id).first()
    if not notif:
        return False # Not found or not owned
        
    if not notif.is_read:
        notif.is_read = True
        notif.read_at = datetime.utcnow()
        db.session.commit()
        
    return True

def mark_all_notifications_read(employee_id: int):
    """
    Marks all unread notifications for an employee as read.
    """
    # Bulk update
    now = datetime.utcnow()
    Notification.query.filter_by(employee_id=employee_id, is_read=False).update({
        Notification.is_read: True,
        Notification.read_at: now
    })
    db.session.commit()
    return True
