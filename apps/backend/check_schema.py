"""
Check database schema for missing columns
"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from hrms_api import create_app
from hrms_api.extensions import db
from sqlalchemy import inspect

app = create_app()
with app.app_context():
    insp = inspect(db.engine)
    cols = insp.get_columns('employees')
    print('Columns in employees table:')
    for c in cols:
        print(f'- {c["name"]} ({c["type"]})')
