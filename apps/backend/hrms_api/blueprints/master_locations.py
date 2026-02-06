# hrms_api/blueprints/master_locations.py
from __future__ import annotations

from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from sqlalchemy import or_, asc, desc

from hrms_api.extensions import db
from hrms_api.models.master import Location, Company
from hrms_api.models.client import Client
from hrms_api.common.auth import requires_perms  # RBAC

bp = Blueprint("master_locations", __name__, url_prefix="/api/v1/master/locations")

# ---------- uniform envelopes ----------
def _ok(data=None, status=200, **meta):
    from flask import jsonify
    payload = {"success": True, "data": data}
    if meta:
        payload["meta"] = meta
    return jsonify(payload), status

def _fail(message, status=400, code=None, detail=None):
    from flask import jsonify
    err = {"message": message}
    if code: err["code"] = code
    if detail: err["detail"] = detail
    return jsonify({"success": False, "error": err}), status


# ---------- paging/sorting/search helpers ----------
DEFAULT_PAGE, DEFAULT_SIZE, MAX_SIZE = 1, 20, 100

def _page_size():
    try:
        page = max(int(request.args.get("page", DEFAULT_PAGE)), 1)
    except Exception:
        page = DEFAULT_PAGE
    try:
        size = int(request.args.get("size", DEFAULT_SIZE))
        size = max(1, min(size, MAX_SIZE))
    except Exception:
        size = DEFAULT_SIZE
    return page, size

def _sort_params(allowed: dict[str, object]):
    raw = (request.args.get("sort") or "").strip()
    out = []
    if not raw:
        return out
    for part in [p.strip() for p in raw.split(",") if p.strip()]:
        asc_order = True
        key = part
        if part.startswith("-"):
            asc_order = False
            key = part[1:]
        col = allowed.get(key)
        if col is not None:
            out.append((col, asc_order))
    return out

def _q_text():
    q = (request.args.get("q") or "").strip()
    return q or None


# ---------- row shape ----------
def _row(x: Location):
    return {
        "id": x.id,
        "company_id": x.company_id,
        "company_name": x.company.name if x.company else None,
        "client_id": x.client_id,
        "name": x.name,
        # add any known optional fields here if present in your model (e.g., address)
        "is_active": x.is_active,
        "created_at": x.created_at.isoformat() if x.created_at else None,
        "updated_at": x.updated_at.isoformat() if getattr(x, "updated_at", None) else None,
    }


# ---------- routes ----------
@bp.get("")
@jwt_required()
@requires_perms("master.locations.read")
def list_locations():
    qry = Location.query.join(Company, Location.company_id == Company.id)

    # filters
    company_id = request.args.get("company_id")
    if company_id:
        try:
            qry = qry.filter(Location.company_id == int(company_id))
        except ValueError:
            return _fail("company_id must be integer", 422)

    client_id = request.args.get("client_id")
    if client_id:
        try:
            qry = qry.filter(Location.client_id == int(client_id))
        except ValueError:
            return _fail("client_id must be integer", 422)

    is_active = request.args.get("is_active")
    if is_active is not None:
        v = (is_active or "").lower()
        if v in ("true", "1", "yes"):
            qry = qry.filter(Location.is_active.is_(True))
        elif v in ("false", "0", "no"):
            qry = qry.filter(Location.is_active.is_(False))
        else:
            return _fail("is_active must be true/false", 422)

    # text search on location/company name
    s = _q_text()
    if s:
        like = f"%{s}%"
        qry = qry.filter(or_(Location.name.ilike(like), Company.name.ilike(like)))

    # sorting
    allowed = {
        "id": Location.id,
        "name": Location.name,
        "company_id": Location.company_id,
        "client_id": Location.client_id,
        "created_at": Location.created_at,
        "updated_at": getattr(Location, "updated_at", Location.created_at),
        "is_active": Location.is_active,
    }
    sorts = _sort_params(allowed)
    for col, asc_order in sorts:
        qry = qry.order_by(asc(col) if asc_order else desc(col))
    if not sorts:
        qry = qry.order_by(asc(Location.name))  # default

    # paging
    page, size = _page_size()
    total = qry.count()
    items = qry.offset((page - 1) * size).limit(size).all()
    return _ok([_row(i) for i in items], page=page, size=size, total=total)


@bp.get("/<int:loc_id>")
@jwt_required()
@requires_perms("master.locations.read")
def get_location(loc_id: int):
    x = Location.query.get(loc_id)
    if not x:
        return _fail("Location not found", 404)
    return _ok(_row(x))


@bp.post("")
@jwt_required()
@requires_perms("master.locations.create")
def create_location():
    data = request.get_json(silent=True, force=True) or {}
    name = (data.get("name") or "").strip()
    company_id = data.get("company_id")
    client_id = data.get("client_id")
    if client_id is None:
        client_id = data.get("clientId")
    is_active = data.get("is_active", True)
    
    if client_id:
        try:
             client_id = int(client_id)
        except:
             return _fail("client_id must be integer", 422)

    if not name or not company_id:
        return _fail("company_id and name are required", 422)

    comp = Company.query.get(company_id)
    if not comp:
        return _fail("company_id not found", 404)
        
    if client_id:
        client = Client.query.get(client_id)
        if not client:
             return _fail("client_id not found", 404)
        if client.company_id != int(company_id):
             return _fail("Client does not belong to this company", 422)

    # unique within company AND client if present (case-insensitive)
    # Note: If DB constraint blocks us, this query helps fails fast.
    filters = [
        Location.company_id == comp.id,
        db.func.lower(Location.name) == name.lower()
    ]
    
    # If client_id is provided, we check uniqueness for that client scope specifically?
    # Or just globally in company?
    # If DB has (company_id, name) unique, we can't have "Main" in Client A and Client B.
    # We will filter by client_id if present to check duplication THERE, but DB constraint is the hard limit.
    # For now, we replicate existing logic.
    if client_id:
         filters.append(Location.client_id == client_id)
    
    dup = Location.query.filter(*filters).first()
    if dup:
        return _fail("Location with same name already exists", 409)

    obj = Location(company_id=comp.id, client_id=client_id, name=name, is_active=bool(is_active))
    db.session.add(obj)
    db.session.commit()
    return _ok(_row(obj), 201)


@bp.put("/<int:loc_id>")
@jwt_required()
@requires_perms("master.locations.update")
def update_location(loc_id: int):
    obj = Location.query.get(loc_id)
    if not obj:
        return _fail("Location not found", 404)

    data = request.get_json(silent=True, force=True) or {}

    new_name = obj.name
    new_company_id = obj.company_id
    new_client_id = obj.client_id
    new_is_active = obj.is_active

    if "name" in data:
        candidate = (data.get("name") or "").strip()
        if not candidate:
            return _fail("name cannot be empty", 422)
        new_name = candidate

    if "company_id" in data:
        cid = data.get("company_id")
        comp = Company.query.get(cid)
        if not comp:
            return _fail("company_id not found", 404)
        new_company_id = comp.id
        
    if "client_id" in data:
        new_client_id = data.get("client_id")
        if new_client_id:
             cl = Client.query.get(new_client_id)
             if not cl: return _fail("client_id not found", 404)
             if cl.company_id != new_company_id: return _fail("Client mismatch", 422)

    if "is_active" in data:
        new_is_active = bool(data.get("is_active"))

    # uniqueness re-check within company/(client)
    filters = [
        Location.id != obj.id,
        Location.company_id == new_company_id,
        db.func.lower(Location.name) == new_name.lower(),
    ]
    if new_client_id is not None:
         filters.append(Location.client_id == new_client_id)
         
    dup = Location.query.filter(*filters).first()
    if dup:
        return _fail("Location with same name already exists", 409)

    obj.company_id = new_company_id
    obj.client_id = new_client_id
    obj.name = new_name
    obj.is_active = new_is_active
    db.session.commit()
    return _ok(_row(obj))


@bp.delete("/<int:loc_id>")
@jwt_required()
@requires_perms("master.locations.delete")
def delete_location(loc_id: int):
    obj = Location.query.get(loc_id)
    if not obj:
        return _fail("Location not found", 404)
    # Soft delete: mark inactive
    obj.is_active = False
    db.session.commit()
    return _ok({"id": loc_id, "is_active": False})
