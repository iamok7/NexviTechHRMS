from datetime import datetime
from hrms_api.extensions import db
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import ForeignKey
from typing import Optional

class Task(db.Model):
    __tablename__ = "tasks"
    
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    company_id: Mapped[int] = mapped_column(db.Integer, index=True, nullable=False)
    
    title: Mapped[str] = mapped_column(db.String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(db.Text, nullable=True)
    
    # Status: 'To Do', 'In Progress', 'On Hold', 'Done'
    status: Mapped[str] = mapped_column(db.String(50), default="To Do", nullable=False)
    
    # Priority: 'Low', 'Medium', 'High'
    priority: Mapped[str] = mapped_column(db.String(50), default="Medium", nullable=False)
    
    # Assignee (Employee) - The person responsible for the task
    assignee_id: Mapped[Optional[int]] = mapped_column(ForeignKey("employees.id", ondelete="SET NULL"), nullable=True)
    
    # Reporter/Creator (User) - The person who created the task
    created_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    
    due_date: Mapped[Optional[datetime]] = mapped_column(db.DateTime, nullable=True)
    
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    assignee = relationship("Employee", foreign_keys=[assignee_id], backref="assigned_tasks")
    creator = relationship("User", foreign_keys=[created_by_id])
    comments = relationship("TaskComment", back_populates="task", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "company_id": self.company_id,
            "title": self.title,
            "description": self.description,
            "status": self.status,
            "priority": self.priority,
            "assignee_id": self.assignee_id,
            "assignee_name": f"{self.assignee.first_name} {self.assignee.last_name}" if self.assignee else None,
            "created_by_id": self.created_by_id,
            "creator_name": (self.creator.full_name or self.creator.email) if self.creator else None,
            "due_date": self.due_date.isoformat() if self.due_date else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

class TaskComment(db.Model):
    __tablename__ = "task_comments"
    
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    task_id: Mapped[int] = mapped_column(ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    
    content: Mapped[str] = mapped_column(db.Text, nullable=False)
    image_path: Mapped[Optional[str]] = mapped_column(db.String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    
    task = relationship("Task", back_populates="comments")
    user = relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "task_id": self.task_id,
            "user_id": self.user_id,
            "user_name": self.user.email if self.user else "Unknown",
            "content": self.content,
            "image_path": self.image_path,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
