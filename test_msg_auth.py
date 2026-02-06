
import requests
import json

BASE_URL = "http://localhost:5000"

# 1. Login first
print("Logging in...")
login_resp = requests.post(f"{BASE_URL}/api/v1/auth/login", json={"email": "admin@demo.local", "password": "Password@123"})
print(f"Login: {login_resp.status_code}")
if login_resp.status_code != 200:
    print(login_resp.text)
    exit()

data = login_resp.json().get("data", {})
token = data.get("access_token")
if not token:
    print("No token!", login_resp.text)
    exit()

# 2. Call messaging auth
print("Calling /api/v1/messaging/auth...")
auth_resp = requests.post(
    f"{BASE_URL}/api/v1/messaging/auth",
    headers={"Authorization": f"Bearer {token}"}
)
print(f"Status: {auth_resp.status_code}")
print(json.dumps(auth_resp.json(), indent=2))
