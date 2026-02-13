#!/usr/bin/env python3
"""Link employees to their user accounts by matching email addresses."""

from hrms_api import create_app
from hrms_api.models.employee import Employee
from hrms_api.models.user import User
from hrms_api.extensions import db

app = create_app()
with app.app_context():
    # Find employees without user_id
    emps = Employee.query.filter(Employee.user_id == None).all()
    print(f'Employees without user_id: {len(emps)}')
    
    # Try to link by email
    linked = 0
    for e in emps:
        if e.email:
            user = User.query.filter_by(email=e.email).first()
            if user:
                e.user_id = user.id
                linked += 1
                print(f'Linked {e.first_name} ({e.email}) -> user {user.id}')
    
    if linked > 0:
        db.session.commit()
        print(f'Successfully linked {linked} employees to their users')
    else:
        print('No linkable employees found by email. Checking all employees...')
        all_emps = Employee.query.limit(10).all()
        for e in all_emps:
            print(f'  ID={e.id}: {e.first_name} - email={e.email}, user_id={e.user_id}')
        
        # Also show users
        print('\nAll users:')
        all_users = User.query.all()
        for u in all_users:
            print(f'  ID={u.id}: {u.email}')
