from typing import Optional, List
from enum import Enum
from sqlmodel import Field, SQLModel, Relationship, Index
from datetime import datetime

# --- Enums ---
class SubmissionType(str, Enum):
    """Defines how a student completes a task."""
    PHYSICAL = "PHYSICAL" # Completed offline/in-person
    ONLINE = "ONLINE"   # Completed within the platform

class UserRole(str, Enum):
    """System-level roles for permissions."""
    TEACHER = "TEACHER"
    STUDENT = "STUDENT"

class AccountStatus(str, Enum):
    ACTIVE = "ACTIVE"
    SUSPENDED = "SUSPENDED"
    PENDING = "PENDING"

# --- Shared Base (Optional, for common fields) ---

class Notification(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    # 3️⃣ Notification Model Safety: Polymorphic user reference
    target_id: int = Field(index=True)
    target_role: UserRole = Field(index=True)
    
    message: str
    created_at: datetime = Field(default_factory=datetime.utcnow, index=True)
    read_at: Optional[datetime] = None
    
    # Historical Integrity
    is_deleted: bool = Field(default=False, index=True)

# --- Models ---

class Teacher(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    email: str = Field(unique=True, index=True)
    password_hash: str
    
    # 4️⃣ Security & Account Integrity
    account_status: AccountStatus = Field(default=AccountStatus.ACTIVE)
    password_updated_at: datetime = Field(default_factory=datetime.utcnow)
    last_login: Optional[datetime] = None
    
    phone_number: Optional[str] = None
    address: Optional[str] = None
    subject: Optional[str] = None
    
    # 5️⃣ Soft Deletion & Historical Integrity
    is_active: bool = Field(default=True, index=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    guiderooms: List["Guideroom"] = Relationship(back_populates="teacher")

class Student(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    email: str = Field(unique=True, index=True)
    password_hash: str
    
    # 4️⃣ Security & Account Integrity
    account_status: AccountStatus = Field(default=AccountStatus.ACTIVE)
    password_updated_at: datetime = Field(default_factory=datetime.utcnow)
    last_login: Optional[datetime] = None
    
    phone_number: Optional[str] = None
    address: Optional[str] = None

    # 5️⃣ Soft Deletion & Historical Integrity
    is_active: bool = Field(default=True, index=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    enrollments: List["Enrollment"] = Relationship(back_populates="student")
    assignments_received: List["AssignmentRecipient"] = Relationship(back_populates="student")

class Guideroom(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    description: Optional[str] = None
    
    # 1️⃣ Teacher–Guideroom Integrity: Direct FK to Owner
    teacher_id: int = Field(foreign_key="teacher.id", index=True)
    
    # 5️⃣ Soft Deletion
    is_archived: bool = Field(default=False, index=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    teacher: Teacher = Relationship(back_populates="guiderooms")
    enrollments: List["Enrollment"] = Relationship(back_populates="guideroom")
    assignments: List["Assignment"] = Relationship(back_populates="guideroom")

class Enrollment(SQLModel, table=True):
    """Link table for Student <-> Guideroom"""
    guideroom_id: int = Field(foreign_key="guideroom.id", primary_key=True)
    student_id: int = Field(foreign_key="student.id", primary_key=True)
    
    joined_at: datetime = Field(default_factory=datetime.utcnow)
    
    # 5️⃣ Historical Integrity: Don't hard-delete student enrollment records
    is_active: bool = Field(default=True, index=True)

    # Relationships
    guideroom: Guideroom = Relationship(back_populates="enrollments")
    student: Student = Relationship(back_populates="enrollments")

class Assignment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    description: Optional[str] = None
    due_date: datetime
    submission_type: SubmissionType
    
    # 1️⃣ Integrity: Single source of truth. Teacher is inferred through Guideroom.
    # We removed created_by_teacher_id to ensure a task cannot drift from its room's owner.
    guideroom_id: int = Field(foreign_key="guideroom.id", index=True)
    
    # 5️⃣ Soft Deletion & Historical Integrity
    is_archived: bool = Field(default=False, index=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    guideroom: Guideroom = Relationship(back_populates="assignments")
    recipients: List["AssignmentRecipient"] = Relationship(back_populates="assignment")

class AssignmentRecipient(SQLModel, table=True):
    """Stores the status of an assignment for a specific student"""
    assignment_id: int = Field(foreign_key="assignment.id", primary_key=True)
    student_id: int = Field(foreign_key="student.id", primary_key=True)
    
    # 2️⃣ Validation: Application layer must verify student is enrolled in assignment.guideroom
    
    is_completed: bool = Field(default=False, index=True)
    submission_text: Optional[str] = None
    file_path: Optional[str] = None
    submitted_at: Optional[datetime] = None
    
    # Auditing & Feedback
    teacher_feedback: Optional[str] = None
    graded_at: Optional[datetime] = None
    grade: Optional[str] = None

    # Relationships
    assignment: Assignment = Relationship(back_populates="recipients")
    student: Student = Relationship(back_populates="assignments_received")
