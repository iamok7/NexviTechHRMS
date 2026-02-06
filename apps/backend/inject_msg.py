import sys
import os
from datetime import datetime

# Set path to include apps/backend so "hrms_api" can be imported
# Current file: apps/backend/inject_msg.py
# Backend root: apps/backend
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.append(BASE_DIR)

try:
    from hrms_api import create_app
    from hrms_api.extensions import db
    from hrms_api.models.chat import Conversation, ConversationParticipant, Message
    from hrms_api.models.user import User
except ImportError as e:
    print(f"Error importing modules: {e}")
    print(f"Current sys.path: {sys.path}")
    sys.exit(1)

app = create_app()

def inject_message():
    with app.app_context():
        # 1. Find the supervisor user (Abhi)
        supervisor = User.query.filter(User.email.like('%abhi%')).first()
        if not supervisor:
            print("Supervisor 'abhi' not found! Trying to find ANY supervisor...")
            # Fallback: Find first user with supervisor role
            # This requires joining roles, simplified here to just picking ID 84 from logs if exists
            supervisor = User.query.get(84)
            if not supervisor:
                print("User ID 84 not found either.")
                return

        print(f"Target Supervisor: {supervisor.full_name} (ID: {supervisor.id})")

        # 2. Find sender (e.g. ID=1 or different from supervisor)
        sender = User.query.filter(User.id != supervisor.id).first()
        if not sender:
            print("No other user found to send message.")
            return
        
        print(f"Sender: {sender.full_name} (ID: {sender.id})")

        # 3. Find/Create conversation
        supervisor_convs = [p.conversation_id for p in ConversationParticipant.query.filter_by(user_id=supervisor.id).all()]
        sender_convs = [p.conversation_id for p in ConversationParticipant.query.filter_by(user_id=sender.id).all()]
        
        common = set(supervisor_convs).intersection(set(sender_convs))
        conv_id = None
        
        if common:
            conv_id = list(common)[0]
            print(f"Found existing conversation ID: {conv_id}")
        else:
            print("Creating NEW conversation")
            conv = Conversation()
            db.session.add(conv)
            db.session.flush()
            conv_id = conv.id
            db.session.add(ConversationParticipant(conversation_id=conv_id, user_id=supervisor.id))
            db.session.add(ConversationParticipant(conversation_id=conv_id, user_id=sender.id))
            db.session.commit()

        # 4. Insert Unread Message
        # Crucial: Ensure read_at is None
        msg = Message(
            conversation_id=conv_id,
            sender_id=sender.id,
            content=f"URGENT Test Notification {datetime.now().strftime('%H:%M:%S')}",
            read_at=None 
        )
        
        # Update conversation timestamp
        Conversation.query.get(conv_id).updated_at = datetime.utcnow()
        
        db.session.add(msg)
        db.session.commit()
        
        print(f"✅ SENT UNREAD MESSAGE to Conversation {conv_id}")
        print(f"Message ID: {msg.id}")
        print("Please check dashboard count now.")

if __name__ == "__main__":
    inject_message()
