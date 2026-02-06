from flask import Blueprint, request, jsonify
from hrms_api.extensions import db
from hrms_api.models.payroll.policies import PayrollPolicyTemplate, PayrollHierarchySetting
from hrms_api.common.auth import requires_perms, require_auth

bp = Blueprint("payroll_settings", __name__, url_prefix="/api/v1/payroll")

def _ok(data=None, status=200):
    return jsonify({"success": True, "data": data}), status

def _fail(msg, status=400):
    return jsonify({"success": False, "error": {"message": msg}}), status

# --- Templates ---

@bp.route("/templates", methods=["OPTIONS"])
def options_templates():
    return jsonify({"success": True}), 200

@bp.get("/templates")
@require_auth()
def list_templates():
    # Only active templates
    items = PayrollPolicyTemplate.query.filter_by(is_active=True).all()
    return _ok([{
        "id": x.id,
        "name": x.name,
        "description": x.description,
        "rules": x.rules,
        "created_at": x.created_at.isoformat()
    } for x in items])

@bp.post("/templates")
@require_auth()
@requires_perms("payroll.settings.manage")
def create_template():
    d = request.get_json(silent=True) or {}
    if not d.get("name"):
        return _fail("Name is required", 422)
    
    t = PayrollPolicyTemplate(
        name=d["name"],
        description=d.get("description"),
        rules=d.get("rules", {}),
        is_active=True
    )
    db.session.add(t)
    db.session.commit()
    return _ok({"id": t.id}, 201)

# --- Settings (Hierarchy) ---

@bp.route("/settings", methods=["OPTIONS"])
def options_settings():
    return jsonify({"success": True}), 200

@bp.get("/settings")
@require_auth()
def get_settings():
    # Get settings for valid hierarchy combination
    # Query must provide company_id, client_id, department_id, designation_id
    cid = request.args.get("company_id")
    clid = request.args.get("client_id")
    did = request.args.get("department_id")
    desid = request.args.get("designation_id")
    
    if not cid:
        return _fail("company_id is required", 422)
    
    from sqlalchemy import or_
    
    # Enable Best Match Inheritance
    query = PayrollHierarchySetting.query.filter(PayrollHierarchySetting.company_id == int(cid))
    
    # 1. Filter candidates that match specifically OR are generic (NULL)
    if clid:
        query = query.filter(or_(PayrollHierarchySetting.client_id == int(clid), PayrollHierarchySetting.client_id == None))
    else:
        query = query.filter(PayrollHierarchySetting.client_id == None)

    if did:
        query = query.filter(or_(PayrollHierarchySetting.department_id == int(did), PayrollHierarchySetting.department_id == None))
    else:
        query = query.filter(PayrollHierarchySetting.department_id == None)

    if desid:
        query = query.filter(or_(PayrollHierarchySetting.designation_id == int(desid), PayrollHierarchySetting.designation_id == None))
    else:
        query = query.filter(PayrollHierarchySetting.designation_id == None)

    candidates = query.all()
    
    if not candidates:
        return _ok(None)
        
    # 2. Score them to find best match
    best_setting = None
    best_score = -1
    
    target_clid = int(clid) if clid else None
    target_did = int(did) if did else None
    target_desid = int(desid) if desid else None
    
    for s in candidates:
        score = 0
        # Designation match (Highest priority if we are looking for desig)
        if target_desid and s.designation_id == target_desid:
            score += 4
        # Dept match
        if target_did and s.department_id == target_did:
            score += 2
        # Client match
        if target_clid and s.client_id == target_clid:
            score += 1
            
        if score > best_score:
            best_score = score
            best_setting = s
            
    setting = best_setting
    
    if not setting:
        return _ok(None)

    return _ok({
        "id": setting.id,
        "rules": setting.rules,
        "source_template_id": setting.source_template_id,
        "inherited": True if best_score < 7 else False # Just a hint
    })

@bp.post("/settings")
@require_auth()
@requires_perms("payroll.settings.manage")
def save_settings():
    d = request.get_json(silent=True) or {}
    cid = d.get("company_id")
    clid = d.get("client_id")
    did = d.get("department_id")
    desid = d.get("designation_id")
    rules = d.get("rules", {})
    tpl_id = d.get("source_template_id")
    
    if not cid:
         return _fail("company_id is required", 422)

    # Find existing or creating new
    query = PayrollHierarchySetting.query.filter(PayrollHierarchySetting.company_id == int(cid))
    
    if clid:
        query = query.filter(PayrollHierarchySetting.client_id == int(clid))
    else:
        query = query.filter(PayrollHierarchySetting.client_id == None)

    if did:
        query = query.filter(PayrollHierarchySetting.department_id == int(did))
    else:
        query = query.filter(PayrollHierarchySetting.department_id == None)

    if desid:
        query = query.filter(PayrollHierarchySetting.designation_id == int(desid))
    else:
        query = query.filter(PayrollHierarchySetting.designation_id == None)

    setting = query.first()
    if not setting:
        setting = PayrollHierarchySetting(
            company_id=cid,
            client_id=clid,
            department_id=did,
            designation_id=desid
        )
        db.session.add(setting)
    
    setting.rules = rules
    setting.source_template_id = tpl_id
    db.session.commit()
    return _ok({"id": setting.id}, 200)
