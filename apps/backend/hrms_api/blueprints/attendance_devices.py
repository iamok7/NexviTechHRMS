from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import select

from hrms_api.extensions import db
from hrms_api.models.face_models import AttendanceDevice, AttendanceDeviceUserMap
from hrms_api.services.attendance_device_service import ingest_bulk_device_punches
from hrms_api.common.auth import requires_roles
from hrms_api.rbac import require_perm

bp = Blueprint("attendance_devices", __name__, url_prefix="/api/v1/attendance/devices")

@bp.post("")
@jwt_required()
@require_perm("attendance.device.manage")
def create_device():
    data = request.get_json()
    
    # Basic validation
    required = ['company_id', 'name', 'code']
    for f in required:
        if f not in data:
            return jsonify({"success": False, "error": f"Missing field: {f}"}), 400
            
    # Check duplicate code
    existing = db.session.scalar(select(AttendanceDevice).where(
        AttendanceDevice.company_id == data['company_id'],
        AttendanceDevice.code == data['code']
    ))
    if existing:
        return jsonify({"success": False, "error": "Device code already exists for this company"}), 400
        
    device = AttendanceDevice(
        company_id=data['company_id'],
        name=data['name'],
        code=data['code'],
        device_type=data.get('device_type', 'biometric'),
        timezone=data.get('timezone', 'Asia/Kolkata'),
        is_active=data.get('is_active', True),
        location_lat=data.get('location_lat'),
        location_lng=data.get('location_lng'),
        radius_meters=data.get('radius_meters', 100)
    )
    db.session.add(device)
    db.session.commit()
    
    return jsonify({"success": True, "data": {"id": device.id, "code": device.code}}), 201

@bp.get("")
@require_perm("attendance.device.manage")
def list_devices():
    company_id = request.args.get('company_id')
    device_type = request.args.get('device_type')
    
    q = select(AttendanceDevice)
    if company_id:
        q = q.where(AttendanceDevice.company_id == int(company_id))
    if device_type:
        q = q.where(AttendanceDevice.device_type == device_type)
        
    devices = db.session.scalars(q).all()
    
    data = []
    for d in devices:
        data.append({
            "id": d.id,
            "name": d.name,
            "code": d.code,
            "device_type": d.device_type,
            "timezone": d.timezone,
            "is_active": d.is_active,
            "last_sync_at": d.last_sync_at.isoformat() if d.last_sync_at else None,
            "last_heartbeat_at": d.last_heartbeat_at.isoformat() if d.last_heartbeat_at else None
        })
        
    return jsonify({"success": True, "data": data})

@bp.post("/<int:device_id>/users")
@jwt_required()
@require_perm("attendance.device.manage")
def map_device_user(device_id):
    data = request.get_json()
    device_user_id = data.get('device_user_id')
    employee_id = data.get('employee_id')
    
    if not device_user_id or not employee_id:
        return jsonify({"success": False, "error": "Missing device_user_id or employee_id"}), 400
        
    # Check if exists
    mapping = db.session.scalar(select(AttendanceDeviceUserMap).where(
        AttendanceDeviceUserMap.device_id == device_id,
        AttendanceDeviceUserMap.device_user_id == device_user_id
    ))
    
    if mapping:
        mapping.employee_id = employee_id # Update
    else:
        mapping = AttendanceDeviceUserMap(
            device_id=device_id,
            device_user_id=device_user_id,
            employee_id=employee_id
        )
        db.session.add(mapping)
        
    db.session.commit()
    return jsonify({"success": True, "message": "Mapping saved"})

@bp.post("/<string:device_code>/punches/bulk")
# No @jwt_required() by default for devices? Or use X-Device-Token?
# User said: "Header: optional X-Device-Token if you want extra security."
# For v1, let's keep it open or maybe require a shared secret if we had one.
# But since user didn't specify auth mechanism for device, I'll leave it open or maybe check for a static token if I want.
# Actually, the user prompt implies no token stored in device, so maybe open but obscure URL?
# Or maybe I should add @jwt_required() but allow a special token?
# For now, I will NOT require JWT for this specific endpoint to allow simple scripts.
def push_bulk_punches(device_code):
    data = request.get_json()
    events = data.get('events', [])
    
    if not events:
        return jsonify({"success": False, "error": "No events provided"}), 400
        
    try:
        result = ingest_bulk_device_punches(device_code, events)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
