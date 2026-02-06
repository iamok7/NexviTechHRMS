import os
import re
import json
import uuid

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BLUEPRINTS_DIR = os.path.join(BASE_DIR, 'hrms_api', 'blueprints')
OUTPUT_DIR = os.path.join(BASE_DIR, 'All_in_one')

if not os.path.exists(OUTPUT_DIR):
    os.makedirs(OUTPUT_DIR)

CATEGORIES = {
    "Employees Creation": ["employees.py", "users.py", "auth.py", "auth_v1.py", "security_admin.py", "employee_extras.py"],
    "Payroll": ["pay_policies.py", "pay_profiles.py", "pay_adjustments.py", "pay_cycles.py", "payroll_payslips.py"],
    "Pay Run": ["pay_runs.py"],
    "Compliances": ["pay_compliance.py"],
    "Face Attendance": ["attendance_face.py"],
    "Punches": ["attendance_punches.py", "attendance_self_punch.py", "attendance_missed_punch.py", "attendance_punch_import.py"],
    "Companies": ["master_companies.py", "master_locations.py", "master_departments.py", "master_designations.py", "master_grades.py", "master_cost_centers.py"],
}

ALL_FILES = [f for f in os.listdir(BLUEPRINTS_DIR) if f.endswith('.py') and f != '__init__.py']
CATEGORIES["Everything"] = ALL_FILES

def get_default_value(field_name):
    field_name = field_name.lower()
    if "email" in field_name: return "user@example.com"
    if "password" in field_name: return "password123"
    if "date" in field_name or field_name in ["doj", "dol", "period_start", "period_end", "from", "to", "ts"]: return "2025-01-01"
    if "id" in field_name and field_name != "device_id": return 1
    if "code" in field_name: return "CODE001"
    if "phone" in field_name: return "9876543210"
    if "name" in field_name: return "John Doe"
    if "amount" in field_name or "gross" in field_name or "net" in field_name: return 1000.00
    if "status" in field_name: return "active"
    if "type" in field_name: return "fulltime"
    if "active" in field_name: return True
    if "direction" in field_name: return "in"
    if "method" in field_name: return "manual"
    return "string"

def parse_body_fields(func_body):
    fields = {}
    
    # 1. Identify the variable holding the json data
    # Matches: d = request.get_json(...) or data = request.get_json(...)
    json_var_match = re.search(r'(\w+)\s*=\s*request\.get_json', func_body)
    if not json_var_match:
        json_var_match = re.search(r'(\w+)\s*=\s*request\.json', func_body)
    
    if json_var_match:
        var_name = json_var_match.group(1)
        
        found_fields = set()
        
        # Regex for .get("key") or .get('key')
        get_matches = re.findall(rf'{var_name}\.get\s*\(\s*["\']([^"\']+)["\']', func_body)
        found_fields.update(get_matches)
        
        # Regex for ["key"] or ['key']
        item_matches = re.findall(rf'{var_name}\s*\[\s*["\']([^"\']+)["\']\s*\]', func_body)
        found_fields.update(item_matches)
        
        for f in found_fields:
            fields[f] = get_default_value(f)
            
    return fields

def check_file_upload(func_body):
    # Check if request.files is used
    if "request.files" in func_body:
        return True
    return False

def get_postman_scripts(endpoint_name, url_path):
    scripts = []
    
    # Login script to capture token
    if "login" in endpoint_name.lower() or "/auth/login" in url_path:
        scripts.append({
            "listen": "test",
            "script": {
                "exec": [
                    "var jsonData = pm.response.json();",
                    "if (jsonData.success && jsonData.access) {",
                    "    pm.environment.set(\"token\", jsonData.access);",
                    "    console.log(\"Token captured and set to environment variable 'token'\");",
                    "}"
                ],
                "type": "text/javascript"
            }
        })
        
    return scripts

def parse_blueprint(file_path):
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    prefix_match = re.search(r'bp\s*=\s*Blueprint\s*\(\s*["\']\w+["\']\s*,\s*__name__\s*,\s*url_prefix\s*=\s*["\']([^"\']+)["\']', content)
    url_prefix = prefix_match.group(1) if prefix_match else ""

    endpoints = []
    lines = content.split('\n')
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        
        route_match = re.match(r'@bp\.(route|get|post|put|delete|patch)\s*\(\s*["\']([^"\']*)["\']', line)
        if route_match:
            method = route_match.group(1).upper()
            path = route_match.group(2)
            if method == 'ROUTE':
                methods_match = re.search(r'methods\s*=\s*\[(.*?)\]', line)
                if methods_match:
                    ms = methods_match.group(1).replace("'", "").replace('"', "").split(',')
                    method = ms[0].strip().upper()
                else:
                    method = 'GET'
            
            func_name = "Unknown"
            description = ""
            func_body_lines = []
            
            j = i + 1
            # Find def
            while j < len(lines):
                if lines[j].strip().startswith('def '):
                    func_match = re.match(r'def\s+(\w+)\s*\(', lines[j].strip())
                    if func_match:
                        func_name = func_match.group(1)
                    
                    # Capture function body (indented lines)
                    k = j + 1
                    while k < len(lines):
                        stripped = lines[k].strip()
                        if stripped and not lines[k].startswith(' ') and not lines[k].startswith('\t'):
                             if stripped.startswith('@') or stripped.startswith('def '):
                                 break
                        func_body_lines.append(lines[k])
                        k += 1
                    break
                j += 1
            
            func_body = "\n".join(func_body_lines)
            
            if func_body_lines:
                first_line = func_body_lines[0].strip()
                if first_line.startswith('"""') or first_line.startswith("'''"):
                     description = first_line.strip('"""').strip("'''")
            
            full_path = url_prefix + path
            full_path = full_path.replace('//', '/')
            
            body = {}
            has_file_upload = False
            
            if method in ['POST', 'PUT', 'PATCH']:
                has_file_upload = check_file_upload(func_body)
                if not has_file_upload:
                    body = parse_body_fields(func_body)
            
            scripts = get_postman_scripts(func_name, full_path)

            endpoints.append({
                "name": func_name.replace('_', ' ').title(),
                "method": method,
                "url": "{{base_url}}" + full_path,
                "description": description,
                "body": body,
                "has_file_upload": has_file_upload,
                "event": scripts
            })
            i = j 
        i += 1
        
    return endpoints

def main():
    print(f"Generating collections in {OUTPUT_DIR}...")
    
    file_endpoints = {}
    for f in ALL_FILES:
        path = os.path.join(BLUEPRINTS_DIR, f)
        if os.path.exists(path):
            file_endpoints[f] = parse_blueprint(path)
        else:
            print(f"Warning: File {f} not found.")

    for category, files in CATEGORIES.items():
        print(f"Processing category: {category}")
        category_items = []
        
        processed_files = set()
        
        for f in files:
            if f in processed_files: continue
            processed_files.add(f)
            
            if f in file_endpoints:
                folder_name = f.replace('.py', '').replace('_', ' ').title()
                folder_items = file_endpoints[f]
                
                if folder_items:
                    folder = {
                        "name": folder_name,
                        "item": []
                    }
                    
                    for item in folder_items:
                        request_item = {
                            "name": item['name'],
                            "event": item['event'],
                            "request": {
                                "method": item['method'],
                                "header": [
                                    {
                                        "key": "Authorization",
                                        "value": "Bearer {{token}}",
                                        "type": "text"
                                    }
                                ],
                                "url": {
                                    "raw": item['url'],
                                    "host": ["{{base_url}}"],
                                    "path": [p for p in item['url'].replace("{{base_url}}", "").split('/') if p]
                                },
                                "description": item['description']
                            },
                            "response": []
                        }
                        
                        if item['has_file_upload']:
                             request_item['request']['body'] = {
                                "mode": "formdata",
                                "formdata": [
                                    {
                                        "key": "file",
                                        "type": "file",
                                        "src": []
                                    }
                                ]
                            }
                             # Remove Content-Type header for file upload as Postman handles it
                        elif item['method'] in ['POST', 'PUT', 'PATCH']:
                            request_item['request']['header'].append({
                                "key": "Content-Type",
                                "value": "application/json",
                                "type": "text"
                            })
                            request_item['request']['body'] = {
                                "mode": "raw",
                                "raw": json.dumps(item['body'], indent=4)
                            }
                        else:
                             request_item['request']['header'].append({
                                "key": "Content-Type",
                                "value": "application/json",
                                "type": "text"
                            })
                        
                        folder['item'].append(request_item)
                    
                    category_items.append(folder)
        
        collection = {
            "info": {
                "_postman_id": str(uuid.uuid4()),
                "name": f"HRMS - {category}",
                "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
            },
            "item": category_items,
            "variable": [
                {
                    "key": "base_url",
                    "value": "http://localhost:5000",
                    "type": "string"
                },
                {
                    "key": "token",
                    "value": "",
                    "type": "string"
                }
            ]
        }
        
        filename = f"{category.replace(' ', '_')}.json"
        with open(os.path.join(OUTPUT_DIR, filename), 'w', encoding='utf-8') as f:
            json.dump(collection, f, indent=4)
            
    print("Done!")

if __name__ == "__main__":
    main()
