import urllib.request
import json

url = "http://127.0.0.1:5000/api/v1/master/designations"
data = {"name": "ManualDesigUrlLib", "client_id": 1, "department_id": 8, "is_active": True}
headers = {"Content-Type": "application/json"}

req = urllib.request.Request(url, data=json.dumps(data).encode('utf-8'), headers=headers)
try:
    with urllib.request.urlopen(req) as response:
        print(response.getcode())
        print(response.read().decode('utf-8'))
except Exception as e:
    print(e)
