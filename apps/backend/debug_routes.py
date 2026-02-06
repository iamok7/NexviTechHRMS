from hrms_api import create_app

app = create_app()
found = False
for rule in app.url_map.iter_rules():
    if "import" in str(rule):
        print(f"FOUND: {rule}")
        found = True

if not found:
    print("NOT FOUND: 'import' in routes")
