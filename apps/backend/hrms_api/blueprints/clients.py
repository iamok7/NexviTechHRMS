from flask import Blueprint, request, jsonify
from hrms_api.extensions import db
from hrms_api.models.client import Client
from hrms_api.models.master import Company
from flask_jwt_extended import jwt_required
from hrms_api.common.auth import requires_perms


bp = Blueprint("clients", __name__, url_prefix="/api/v1/clients")

@bp.get("")
@jwt_required()
@requires_perms("clients.read")
def list_clients():
    page = request.args.get("page", 1, type=int)
    limit = request.args.get("limit", 20, type=int)
    
    query = Client.query.filter_by(is_active=True)
    
    company_id = request.args.get("company_id", type=int) or request.args.get("companyId", type=int)
    if company_id:
        query = query.filter(Client.company_id == company_id)

    if request.args.get("search"):
        s = f"%{request.args.get('search')}%"
        query = query.filter(Client.name.ilike(s) | Client.code.ilike(s))


    pagination = query.order_by(Client.name).paginate(page=page, per_page=limit, error_out=False)
    
    return jsonify({
        "success": True,
        "data": [c.to_dict() for c in pagination.items],
        "meta": {
            "page": page,
            "limit": limit,
            "total": pagination.total,
            "pages": pagination.pages
        }
    })

@bp.post("")
@jwt_required()
@requires_perms("clients.create")
def create_client():
    data = request.json
    if not data.get("name"):
        return jsonify({"success": False, "error": {"message": "Client Name is required"}}), 400
        
    existing = Client.query.filter_by(code=data.get("code")).first() if data.get("code") else None
    if existing:
        return jsonify({"success": False, "error": {"message": "Client code must be unique"}}), 400
        
    client = Client(
        name=data["name"],
        code=data.get("code"),
        address=data.get("address"),
        company_id=data.get("company_id"),
        contact_person=data.get("contact_person"),
        contact_email=data.get("contact_email"),
        contact_phone=data.get("contact_phone")
    )

    
    db.session.add(client)
    db.session.commit()
    
    return jsonify({"success": True, "data": client.to_dict()}), 201

@bp.get("/<int:client_id>")
@jwt_required()
@requires_perms("clients.read")
def get_client(client_id):
    client = Client.query.get_or_404(client_id)
    return jsonify({"success": True, "data": client.to_dict()})

@bp.put("/<int:client_id>")
@jwt_required()
@requires_perms("clients.update")
def update_client(client_id):
    client = Client.query.get_or_404(client_id)
    data = request.json
    
    if "name" in data: client.name = data["name"]
    if "code" in data: client.code = data["code"]
    if "address" in data: client.address = data["address"]
    if "contact_person" in data: client.contact_person = data["contact_person"]
    if "contact_email" in data: client.contact_email = data["contact_email"]
    if "contact_phone" in data: client.contact_phone = data["contact_phone"]
    
    db.session.commit()
    return jsonify({"success": True, "data": client.to_dict()})

@bp.delete("/<int:client_id>")
@jwt_required()
@requires_perms("clients.delete")
def delete_client(client_id):
    client = Client.query.get_or_404(client_id)
    # Soft delete
    client.is_active = False
    db.session.commit()
    return jsonify({"success": True, "message": "Client deleted successfully"})
