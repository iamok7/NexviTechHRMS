"""
Debug punch API
"""
import sys
sys.path.insert(0, '.')

from hrms_api.extensions import db
from hrms_api.wsgi import app
from hrms_api.models.user import User
from flask_jwt_extended import create_access_token

with app.app_context():
    # Login as admin (user 1? or 14?)
    # Let's use user 14 (suhas) or user 1 (admin)
    # The dashboard is likely viewed by admin.
    # Let's find an admin user.
    admin = User.query.filter(User.email.like('%admin%')).first()
    if not admin:
        # fallback to suhas
        admin = User.query.get(14)
    
    print(f"Using user: {admin.email} (ID: {admin.id})")
    
    token = create_access_token(identity=str(admin.id))
    headers = {"Authorization": f"Bearer {token}"}
    
    with app.test_client() as client:
        # Mimic the frontend call
        # /api/v1/attendance/punches?from=2026-01-19&to=2026-01-19&size=500
        url = "/api/v1/attendance/punches?from=2026-01-19&to=2026-01-19&size=500"
        print(f"Requesting: {url}")
        
        resp = client.get(url, headers=headers)
        print(f"Status: {resp.status_code}")
        if resp.status_code == 200:
            data = resp.json
            output_punches = data.get("data", [])
            print(f"Total punches returned: {len(output_punches)}")
            
            if output_punches:
                print(f"First punch TS: {output_punches[0]['ts']}")
                print(f"Last punch TS: {output_punches[-1]['ts']}")
            
            # Look for punch for employee 227
            found = False
            for p in output_punches:
                if p['employee_id'] == 227:
                    print(f"Found punch for 227: {p}")
                    found = True
            
            if not found:
                print("Punch for employee 227 NOT FOUND in response.")
        else:
            print(f"Error: {resp.data}")
