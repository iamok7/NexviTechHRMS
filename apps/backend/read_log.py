import sys
try:
    with open('verify_output.txt', 'r', encoding='utf-16') as f:
        content = f.read()
except:
    with open('verify_output.txt', 'r', encoding='utf-8') as f:
        content = f.read()

for line in content.splitlines():
    if "DEBUG" in line:
        print(line)
