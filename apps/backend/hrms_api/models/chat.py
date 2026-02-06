# Chat Models - Conversation and Message
from __future__ import annotations
from datetime import datetime
from hrms_api.extensions import db


class Conversation(db.Model):
    """A conversation between two or more users."""
    __tablename__ = "conversations"
    
    id = db.Column(db.Integer, primary_key=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    participants = db.relationship("ConversationParticipant", back_populates="conversation", cascade="all, delete-orphan")
    messages = db.relationship("Message", back_populates="conversation", cascade="all, delete-orphan", order_by="Message.created_at")
    
    def to_dict(self, current_user_id=None):
        """Convert to dictionary for API response."""
        # Ensure current_user_id is int for proper comparison
        if current_user_id is not None:
            current_user_id = int(current_user_id)
        
        other_participants = []
        for p in self.participants:
            if p.user_id != current_user_id and p.user:
                other_participants.append({
                    "id": p.user.id,
                    "name": p.user.full_name or p.user.email,
                    "email": p.user.email
                })
        
        last_message = self.messages[-1] if self.messages else None
        unread_count = sum(1 for m in self.messages if m.sender_id != current_user_id and not m.read_at)
        
        return {
            "id": self.id,
            "participants": other_participants,
            "last_message": last_message.to_dict() if last_message else None,
            "unread_count": unread_count,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }



class ConversationParticipant(db.Model):
    """Junction table for conversation participants."""
    __tablename__ = "conversation_participants"
    
    id = db.Column(db.Integer, primary_key=True)
    conversation_id = db.Column(db.Integer, db.ForeignKey("conversations.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    joined_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    conversation = db.relationship("Conversation", back_populates="participants")
    user = db.relationship("User")
    
    __table_args__ = (
        db.UniqueConstraint("conversation_id", "user_id", name="uq_conversation_user"),
    )


class Message(db.Model):
    """A single message in a conversation."""
    __tablename__ = "messages"
    
    id = db.Column(db.Integer, primary_key=True)
    conversation_id = db.Column(db.Integer, db.ForeignKey("conversations.id"), nullable=False)
    sender_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    read_at = db.Column(db.DateTime, nullable=True)
    
    # Relationships
    conversation = db.relationship("Conversation", back_populates="messages")
    sender = db.relationship("User")
    
    def to_dict(self):
        """Convert to dictionary for API response."""
        return {
            "id": self.id,
            "conversation_id": self.conversation_id,
            "sender_id": self.sender_id,
            "sender_name": self.sender.full_name if self.sender else "Unknown",
            "content": self.content,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "read_at": self.read_at.isoformat() if self.read_at else None
        }
