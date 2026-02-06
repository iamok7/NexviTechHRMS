import sys
from hrms_api import create_app

# Force stdout to utf-8 just in case
sys.stdout.reconfigure(encoding='utf-8')

app = create_app()
with open("routes_dump.txt", "w") as f:
    for rule in app.url_map.iter_rules():
        if "import" in str(rule) or "template" in str(rule):
            f.write(f"{rule}\n")
print("Routes dumped to routes_dump.txt")
