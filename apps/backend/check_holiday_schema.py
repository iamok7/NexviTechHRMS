from hrms_api.extensions import db
from hrms_api.wsgi import app
from sqlalchemy import inspect

with app.app_context():
    inspector = inspect(db.engine)
    columns = inspector.get_columns('holidays')
    with open('schema_output.txt', 'w') as f:
        f.write("Columns in 'holidays' table:\n")
        for column in columns:
            f.write(f"- {column['name']}: {column['type']}\n")
    print("Done writing to schema_output.txt")
