import requests
import json

BASE_URL = "http://127.0.0.1:5000/api"
ADMIN_EMAIL = "admin@demo.local"
ADMIN_PASSWORD = "4445"

def verify_password_reset():
    print("Starting Password Reset Verification...")
    
    # 1. Login as Admin
    resp = requests.post(f"{BASE_URL}/v1/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    
    if resp.status_code != 200:
        print(f"Admin login failed: {resp.text}")
        return
        
    token = resp.json()['access']
    headers = {"Authorization": f"Bearer {token}"}
    print("Admin logged in.")
    
    # 2. List Users to pick one
    resp = requests.get(f"{BASE_URL}/users", headers=headers)
    if resp.status_code != 200:
        print(f"List users failed: {resp.status_code} {resp.text}")
        return
        
    try:
        json_data = resp.json()
        if isinstance(json_data, list):
            users = json_data
        elif isinstance(json_data, dict):
            users = json_data.get('data', [])
        else:
            users = []
    except Exception as e:
        print(f"Failed to parse users response: {e}")
        return

    if not users:
        print("No users found.")
        return
        
    target_user = users[-1] # Pick last user
    print(f"Target User: {target_user['email']} (ID: {target_user['id']})")
    
    # 3. Reset Password
    new_password = "NewPassword@123"
    resp = requests.put(f"{BASE_URL}/users/{target_user['id']}/password", headers=headers, json={
        "password": new_password
    })
    
    if resp.status_code == 200:
        print("Password reset successful.")
    else:
        print(f"Password reset failed: {resp.text}")
        return
        
    # 4. Verify Login with New Password
    print("Verifying login with new password...")
    resp = requests.post(f"{BASE_URL}/v1/auth/login", json={
        "email": target_user['email'],
        "password": new_password
    })
    
    if resp.status_code == 200:
        print("SUCCESS: Login with new password worked.")
    else:
        print(f"FAILURE: Login with new password failed: {resp.text}")

if __name__ == "__main__":
    verify_password_reset()
