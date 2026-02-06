# Rocket.Chat Integration - Messaging Blueprint
# Auto-provisions HRMS users in Rocket.Chat and generates auth tokens.

from __future__ import annotations

import os
import requests
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from hrms_api.extensions import db
from hrms_api.models.user import User
from hrms_api.models.employee import Employee

bp = Blueprint("messaging", __name__, url_prefix="/api/v1/messaging")

# --- Config ---
RC_URL = os.getenv("RC_URL", "http://localhost:8888")
RC_ADMIN_USER = os.getenv("RC_ADMIN_USER", "admin")
RC_ADMIN_PASS = os.getenv("RC_ADMIN_PASS", "AdminPass@1234")

# Cache admin token at module level for efficiency
_admin_auth = {"userId": None, "authToken": None}


def _ok(data=None, status=200, **meta):
    payload = {"success": True, "data": data}
    if meta:
        payload["meta"] = meta
    return jsonify(payload), status


def _fail(msg, status=400):
    return jsonify({"success": False, "error": {"message": msg}}), status


def _get_admin_auth():
    """Authenticate as admin against Rocket.Chat, caching the token."""
    global _admin_auth
    if _admin_auth["authToken"]:
        return _admin_auth
    
    try:
        resp = requests.post(
            f"{RC_URL}/api/v1/login",
            json={"user": RC_ADMIN_USER, "password": RC_ADMIN_PASS},
            timeout=10
        )
        if resp.status_code == 200 and resp.json().get("status") == "success":
            data = resp.json().get("data", {})
            _admin_auth["userId"] = data.get("userId")
            _admin_auth["authToken"] = data.get("authToken")
            return _admin_auth
    except requests.exceptions.RequestException:
        pass
    return None


def _rc_headers():
    """Return headers with admin auth for Rocket.Chat API calls."""
    auth = _get_admin_auth()
    if not auth:
        return None
    return {
        "X-Auth-Token": auth["authToken"],
        "X-User-Id": auth["userId"],
        "Content-Type": "application/json"
    }


def _find_rc_user(email: str):
    """Search for a user in Rocket.Chat by email."""
    headers = _rc_headers()
    if not headers:
        return None
    try:
        resp = requests.get(
            f"{RC_URL}/api/v1/users.info",
            params={"username": email.split("@")[0]}, # Try username first
            headers=headers,
            timeout=10
        )
        if resp.status_code == 200 and resp.json().get("success"):
            return resp.json().get("user")
        
        # Fallback: search by email
        resp = requests.get(
            f"{RC_URL}/api/v1/users.list",
            params={"query": f'{{"emails.address": "{email}"}}'},
            headers=headers,
            timeout=10
        )
        if resp.status_code == 200:
            users = resp.json().get("users", [])
            if users:
                return users[0]
    except requests.exceptions.RequestException:
        pass
    return None


def _create_rc_user(username: str, email: str, name: str, password: str = "TempPass@123"):
    """Create a new user in Rocket.Chat."""
    headers = _rc_headers()
    if not headers:
        return None
    try:
        resp = requests.post(
            f"{RC_URL}/api/v1/users.create",
            json={
                "username": username,
                "email": email,
                "name": name,
                "password": password,
                "verified": True,
                "requirePasswordChange": False
            },
            headers=headers,
            timeout=10
        )
        if resp.status_code == 200 and resp.json().get("success"):
            return resp.json().get("user")
    except requests.exceptions.RequestException:
        pass
    return None


def _generate_rc_token(rc_user_id: str, retries: int = 3):
    """Generate an auth token for a Rocket.Chat user (requires special permission)."""
    headers = _rc_headers()
    if not headers:
        return None
    
    for attempt in range(retries):
        try:
            resp = requests.post(
                f"{RC_URL}/api/v1/users.createToken",
                json={"userId": rc_user_id},
                headers=headers,
                timeout=10
            )
            if resp.status_code == 200 and resp.json().get("success"):
                return resp.json().get("data", {})
        except requests.exceptions.RequestException:
            pass
    return None


# --- Routes ---

@bp.get("/health")
def messaging_health():
    """Check if Rocket.Chat is reachable."""
    try:
        resp = requests.get(f"{RC_URL}/api/v1/info", timeout=5)
        if resp.status_code == 200:
            return _ok({"status": "online", "rcUrl": RC_URL})
    except requests.exceptions.RequestException:
        pass
    return _fail("Rocket.Chat server is offline", 503)


@bp.get("/debug")
def messaging_debug():
    """Debug endpoint to check what headers/cookies are being received."""
    from flask import request
    auth_header = request.headers.get("Authorization", "MISSING")
    cookies = dict(request.cookies)
    return _ok({
        "authorization_header": auth_header[:50] + "..." if len(auth_header) > 50 else auth_header,
        "cookies": list(cookies.keys()),
        "has_access_token": "access_token" in cookies
    })



@bp.post("/auth")
@jwt_required()
def get_messaging_auth():
    """
    Auto-provision user in Rocket.Chat (if needed) and return auth token.
    This is the main endpoint called by the frontend Messaging page.
    """
    user_id = get_jwt_identity()
    
    # Get HRMS user info
    user = User.query.get(user_id)
    if not user:
        return _fail("User not found", 404)
    
    # Get linked employee for more details (optional but nice)
    employee = Employee.query.filter_by(user_id=user_id).first()
    
    email = user.email
    username = email.split("@")[0].replace(".", "_").replace("-", "_").lower()
    name = user.full_name or (f"{employee.first_name} {employee.last_name}" if employee else username)
    
    # 1. Check if user exists in Rocket.Chat
    rc_user = _find_rc_user(email)
    
    # 2. If not, create them
    if not rc_user:
        rc_user = _create_rc_user(username, email, name)
        if not rc_user:
            return _fail("Failed to provision chat user. Is Rocket.Chat running?", 503)
    
    # 3. Generate token for this user
    # Use direct Mongo injection because API often fails with permissions
    from .token_utils import generate_rc_token_mongo
    
    # We pass the raw user ID
    auth_token = generate_rc_token_mongo(rc_user.get("_id"))
    
    if not auth_token:
        # Fallback to API if injection failed, though API is likely broken too
        token_data = _generate_rc_token(rc_user.get("_id"))
        if token_data:
            auth_token = token_data.get("authToken")
    
    if not auth_token:
        return _fail("Failed to generate chat auth token", 500)
    
    return _ok({
        "rocketChatUrl": RC_URL,
        "userId": rc_user.get("_id"), # Return the ID directly
        "authToken": auth_token,
        "userName": rc_user.get("username"),
        "displayName": rc_user.get("name")
    })
