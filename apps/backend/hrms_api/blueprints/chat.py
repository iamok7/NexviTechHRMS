# Chat Blueprint - REST endpoints and WebSocket events
from __future__ import annotations
from datetime import datetime
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from flask_socketio import emit, join_room, leave_room

from hrms_api.extensions import db
from hrms_api.socket_ext import socketio
from hrms_api.models.user import User
from hrms_api.models.chat import Conversation, ConversationParticipant, Message

bp = Blueprint("chat", __name__, url_prefix="/api/v1/chat")

# Store online users (in-memory for simplicity)
online_users = {}


def _ok(data=None, status=200, **meta):
    payload = {"success": True, "data": data}
    if meta:
        payload["meta"] = meta
    return jsonify(payload), status


def _fail(msg, status=400):
    return jsonify({"success": False, "error": {"message": msg}}), status


# ============================================
# REST Endpoints (for initial data loading)
# ============================================

@bp.get("/users")
@jwt_required()
def get_chat_users():
    """Get list of users available to chat with."""
    current_user_id = get_jwt_identity()
    users = User.query.filter(User.id != current_user_id, User.status == "active").all()
    return _ok([{
        "id": u.id,
        "name": u.full_name or u.email,
        "email": u.email,
        "online": u.id in online_users
    } for u in users])


@bp.get("/conversations")
@jwt_required()
def get_conversations():
    """Get current user's conversations."""
    current_user_id = get_jwt_identity()
    
    # Find all conversations where user is a participant
    participant_records = ConversationParticipant.query.filter_by(user_id=current_user_id).all()
    conversation_ids = [p.conversation_id for p in participant_records]
    
    conversations = Conversation.query.filter(Conversation.id.in_(conversation_ids)).order_by(Conversation.updated_at.desc()).all()
    
    return _ok([c.to_dict(current_user_id=current_user_id) for c in conversations])


@bp.post("/conversations")
@jwt_required()
def create_conversation():
    """Start a new conversation with another user."""
    current_user_id = get_jwt_identity()
    data = request.get_json() or {}
    
    recipient_id = data.get("recipient_id")
    if not recipient_id:
        return _fail("recipient_id is required")
    
    # Check if conversation already exists between these two users
    # Find conversations where current user is a participant
    my_conversations = db.session.query(ConversationParticipant.conversation_id).filter(
        ConversationParticipant.user_id == current_user_id
    ).subquery()
    
    # Find if recipient is also in any of those conversations
    existing = ConversationParticipant.query.filter(
        ConversationParticipant.conversation_id.in_(my_conversations),
        ConversationParticipant.user_id == recipient_id
    ).first()
    
    if existing:
        conv = Conversation.query.get(existing.conversation_id)
        return _ok(conv.to_dict(current_user_id=current_user_id))
    
    # Create new conversation
    conversation = Conversation()
    db.session.add(conversation)
    db.session.flush()
    
    # Add participants
    db.session.add(ConversationParticipant(conversation_id=conversation.id, user_id=current_user_id))
    db.session.add(ConversationParticipant(conversation_id=conversation.id, user_id=recipient_id))
    db.session.commit()
    
    return _ok(conversation.to_dict(current_user_id=current_user_id), 201)


@bp.get("/conversations/<int:conversation_id>/messages")
@jwt_required()
def get_messages(conversation_id):
    """Get messages in a conversation."""
    current_user_id = get_jwt_identity()
    
    # Verify user is participant
    participant = ConversationParticipant.query.filter_by(
        conversation_id=conversation_id, user_id=current_user_id
    ).first()
    
    if not participant:
        return _fail("Not a participant in this conversation", 403)
    
    messages = Message.query.filter_by(conversation_id=conversation_id).order_by(Message.created_at.asc()).all()
    
    # Mark messages as read
    for msg in messages:
        if msg.sender_id != current_user_id and not msg.read_at:
            msg.read_at = datetime.utcnow()
    db.session.commit()
    
    return _ok([m.to_dict() for m in messages])


@bp.post("/conversations/<int:conversation_id>/messages")
@jwt_required()
def send_message_rest(conversation_id):
    """Send a message via REST."""
    current_user_id = get_jwt_identity()
    data = request.get_json() or {}
    content = data.get("content")
    
    if not content:
        return _fail("Content is required")
        
    # Verify participant
    participant = ConversationParticipant.query.filter_by(
        conversation_id=conversation_id, user_id=current_user_id
    ).first()
    
    if not participant:
        return _fail("Not a participant", 403)
        
    message = Message(
        conversation_id=conversation_id,
        sender_id=current_user_id,
        content=content
    )
    db.session.add(message)
    
    # Update conversation
    conv = Conversation.query.get(conversation_id)
    if conv:
        conv.updated_at = datetime.utcnow()
        
    db.session.commit()
    
    # Emit socket event for real-time updates
    message_data = message.to_dict()
    emit('new_message', message_data, namespace="/", room=f"conversation_{conversation_id}")
    
    return _ok(message_data, 201)


# ============================================
# WebSocket Events (for real-time messaging)
# ============================================

@socketio.on('connect')
def handle_connect():
    """Handle client connection."""
    # Note: JWT auth for sockets is complex; for now we'll use a simple approach
    # In production, you'd validate the token from the query string
    print(f"Client connected: {request.sid}")


@socketio.on('authenticate')
def handle_authenticate(data):
    """Authenticate user and join their rooms."""
    user_id = data.get('user_id')
    if user_id:
        online_users[user_id] = request.sid
        
        # Join a room for this user to receive direct messages
        join_room(f"user_{user_id}")
        
        # Join rooms for all their conversations
        participants = ConversationParticipant.query.filter_by(user_id=user_id).all()
        for p in participants:
            join_room(f"conversation_{p.conversation_id}")
        
        # Broadcast online status
        emit('user_online', {'user_id': user_id}, broadcast=True)
        print(f"User {user_id} authenticated")


@socketio.on('disconnect')
def handle_disconnect():
    """Handle client disconnection."""
    # Find and remove user from online list
    user_id_to_remove = None
    for uid, sid in online_users.items():
        if sid == request.sid:
            user_id_to_remove = uid
            break
    
    if user_id_to_remove:
        del online_users[user_id_to_remove]
        emit('user_offline', {'user_id': user_id_to_remove}, broadcast=True)
    
    print(f"Client disconnected: {request.sid}")


@socketio.on('send_message')
def handle_send_message(data):
    """Handle sending a message."""
    user_id = data.get('user_id')
    conversation_id = data.get('conversation_id')
    content = data.get('content')
    
    if not all([user_id, conversation_id, content]):
        emit('error', {'message': 'Missing required fields'})
        return
    
    # Create message in database
    message = Message(
        conversation_id=conversation_id,
        sender_id=user_id,
        content=content
    )
    db.session.add(message)
    
    # Update conversation timestamp
    conversation = Conversation.query.get(conversation_id)
    if conversation:
        conversation.updated_at = datetime.utcnow()
    
    db.session.commit()
    
    # Get sender info for response
    sender = User.query.get(user_id)
    
    message_data = {
        'id': message.id,
        'conversation_id': conversation_id,
        'sender_id': user_id,
        'sender_name': sender.full_name if sender else 'Unknown',
        'content': content,
        'created_at': message.created_at.isoformat()
    }
    
    # Broadcast to all participants in the conversation room
    emit('new_message', message_data, room=f"conversation_{conversation_id}")


@socketio.on('typing')
def handle_typing(data):
    """Handle typing indicator."""
    user_id = data.get('user_id')
    conversation_id = data.get('conversation_id')
    is_typing = data.get('is_typing', False)
    
    emit('typing', {
        'user_id': user_id,
        'conversation_id': conversation_id,
        'is_typing': is_typing
    }, room=f"conversation_{conversation_id}", include_self=False)


@socketio.on('join_conversation')
def handle_join_conversation(data):
    """Join a conversation room."""
    conversation_id = data.get('conversation_id')
    if conversation_id:
        join_room(f"conversation_{conversation_id}")


@socketio.on('mark_read')
def handle_mark_read(data):
    """Mark messages as read."""
    user_id = data.get('user_id')
    conversation_id = data.get('conversation_id')
    
    messages = Message.query.filter(
        Message.conversation_id == conversation_id,
        Message.sender_id != user_id,
        Message.read_at.is_(None)
    ).all()
    
    for msg in messages:
        msg.read_at = datetime.utcnow()
    
    db.session.commit()
    
    emit('messages_read', {
        'conversation_id': conversation_id,
        'reader_id': user_id
    }, room=f"conversation_{conversation_id}")
