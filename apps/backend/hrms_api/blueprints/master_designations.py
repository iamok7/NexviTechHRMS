# hrms_api/blueprints/master_designations.py
from __future__ import annotations

from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from sqlalchemy import or_, asc, desc

from hrms_api.extensions import db
from hrms_api.models.master import Designation, Department
from hrms_api.models.client import Client
from hrms_api.common.auth import requires_perms  # RBAC

bp = Blueprint("master_designations", __name__, url_prefix="/api/v1/master/designations")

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
def _row(x: Designation):
    return {
        "id": x.id,
        "department_id": x.department_id,
        "department_name": x.department.name if x.department else None,
        "company_id": x.department.company_id if x.department else None, # derived
        "client_id": x.client_id,
        "name": x.name,
        "is_active": x.is_active,
        "created_at": x.created_at.isoformat() if x.created_at else None,
        "updated_at": x.updated_at.isoformat() if getattr(x, "updated_at", None) else None,
        "ot_rate": x.ot_rate or 0.0,
        "compliance_overrides": x.compliance_overrides or {},
    }


# ---------- routes ----------
@bp.get("")
@jwt_required()
@requires_perms("master.designations.read")
def list_designations():
    try:
        # join department to filter by company if needed
        qry = Designation.query.join(Department, Designation.department_id == Department.id)

        # filter by company via department
        company_id = request.args.get("company_id")
        if company_id:
            try:
                cid = int(company_id)
                qry = qry.filter(Department.company_id == cid)
            except ValueError:
                return _fail("company_id must be integer", 422)

        # filter by client directly or via department?
        # Since we added client_id to Designation, filter directly.
        client_id = request.args.get("client_id")
        if client_id:
            try:
                clid = int(client_id)
                qry = qry.filter(Designation.client_id == clid)
            except ValueError:
                return _fail("client_id must be integer", 422)

        department_id = request.args.get("department_id")
        if department_id:
            try:
                qry = qry.filter(Designation.department_id == int(department_id))
            except ValueError:
                return _fail("department_id must be integer", 422)

        is_active = request.args.get("is_active")
        if is_active is not None:
            v = (is_active or "").lower()
            if v in ("true", "1", "yes"):
                qry = qry.filter(Designation.is_active.is_(True))
            elif v in ("false", "0", "no"):
                qry = qry.filter(Designation.is_active.is_(False))
            else:
                return _fail("is_active must be true/false", 422)

        s = _q_text()
        if s:
            like = f"%{s}%"
            qry = qry.filter(or_(Designation.name.ilike(like), Department.name.ilike(like)))

        allowed = {
            "id": Designation.id,
            "name": Designation.name,
            "department_id": Designation.department_id,
            "client_id": Designation.client_id,
            "created_at": Designation.created_at,
            "is_active": Designation.is_active,
        }
        sorts = _sort_params(allowed)
        for col, asc_order in sorts:
            qry = qry.order_by(asc(col) if asc_order else desc(col))
        if not sorts:
            qry = qry.order_by(asc(Designation.name))

        page, size = _page_size()
        total = qry.count()
        items = qry.offset((page - 1) * size).limit(size).all()
        return _ok([_row(i) for i in items], page=page, size=size, total=total)
    except Exception as e:
        import traceback
        # traceback.print_exc()
        return _fail(f"Internal Server Error: {str(e)}", 500)


@bp.get("/<int:des_id>")
@jwt_required()
@requires_perms("master.designations.read")
def get_designation(des_id: int):
    x = Designation.query.get(des_id)
    if not x:
        return _fail("Designation not found", 404)
    return _ok(_row(x))


@bp.post("")
@jwt_required()
@requires_perms("master.designations.create")
def create_designation():
    data = request.get_json(silent=True, force=True) or {}
    name = (data.get("name") or "").strip()
    department_id = data.get("department_id")
    # Robust check for client_id
    client_id = data.get("client_id")
    if client_id is None:
        client_id = data.get("clientId")

    is_active = data.get("is_active", True)
    
    if client_id:
        try:
             client_id = int(client_id)
        except:
             return _fail("client_id must be integer", 422)

    if not name or not department_id:
        return _fail("department_id and name are required", 422)

    dept = Department.query.get(department_id)
    if not dept:
        return _fail("department_id not found", 404)
        
    if client_id:
        client = Client.query.get(client_id)
        if not client:
             return _fail("client_id not found", 404)
        # Check consistency? Dept might assume company.
        if dept.company_id != client.company_id:
             return _fail("Department company does not match Client company", 422)

    # uniqueness: (dept_id, name)
    filters = [
        Designation.department_id == dept.id,
        db.func.lower(Designation.name) == name.lower()
    ]
    
    dup = Designation.query.filter(*filters).first()
    if dup:
        return _fail("Designation with same name already exists in this department", 409)

    ot_rate = data.get("ot_rate", 0.0)
    try:
        ot_rate = float(ot_rate)
    except:
        ot_rate = 0.0

    obj = Designation(department_id=dept.id, client_id=client_id, name=name, is_active=bool(is_active), ot_rate=ot_rate)
    db.session.add(obj)
    db.session.commit()
    return _ok(_row(obj), 201)


@bp.put("/<int:des_id>")
@jwt_required()
@requires_perms("master.designations.update")
def update_designation(des_id: int):
    obj = Designation.query.get(des_id)
    if not obj:
        return _fail("Designation not found", 404)

    data = request.get_json(silent=True, force=True) or {}

    new_name = obj.name
    new_department_id = obj.department_id
    new_client_id = obj.client_id
    new_is_active = obj.is_active

    if "name" in data:
        candidate = (data.get("name") or "").strip()
        if not candidate:
            return _fail("name cannot be empty", 422)
        new_name = candidate

    if "department_id" in data:
        did = data.get("department_id")
        dept = Department.query.get(did)
        if not dept:
            return _fail("department_id not found", 404)
        new_department_id = dept.id
        
    if "client_id" in data:
        new_client_id = data.get("client_id")
        if new_client_id:
             cl = Client.query.get(new_client_id)
             if not cl: return _fail("client_id not found", 404)

    if "is_active" in data:
        new_is_active = bool(data.get("is_active"))
        
    if "ot_rate" in data:
        try:
            obj.ot_rate = float(data.get("ot_rate"))
        except:
             pass # ignore bad format

    if "compliance_overrides" in data:
        obj.compliance_overrides = data.get("compliance_overrides") or {}

    dup = Designation.query.filter(
        Designation.id != obj.id,
        Designation.department_id == new_department_id,
        db.func.lower(Designation.name) == new_name.lower(),
    ).first()
    if dup:
        return _fail("Designation with same name already exists in this department", 409)

    obj.department_id = new_department_id
    obj.client_id = new_client_id
    obj.name = new_name
    obj.is_active = new_is_active
    db.session.commit()
    return _ok(_row(obj))


@bp.delete("/<int:des_id>")
@jwt_required()
@requires_perms("master.designations.delete")
def delete_designation(des_id: int):
    obj = Designation.query.get(des_id)
    if not obj:
        return _fail("Designation not found", 404)
    obj.is_active = False
    db.session.commit()
    return _ok({"id": des_id, "is_active": False})
