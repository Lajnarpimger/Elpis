from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, EmailStr
from .models import UserRole, AccountStatus, SubmissionType

# --- Auth ---
class Token(BaseModel):
    access_token: str
    token_type: str
    role: UserRole

class UserRegister(BaseModel):
    name: str
    email: str
    password: str
    phone_number: Optional[str] = None
    address: Optional[str] = None
    subject: Optional[str] = None # For Teachers

# --- Users ---
class UserRead(BaseModel):
    id: int
    name: str
    email: str
    phone_number: Optional[str]
    address: Optional[str]
    created_at: datetime
    account_status: AccountStatus

class TeacherRead(UserRead):
    subject: Optional[str]

class StudentRead(UserRead):
    pass

# Lightweight nested model (avoids circular schema imports)
class StudentInRecipient(BaseModel):
    id: int
    name: str
    email: str

    class Config:
        from_attributes = True

# --- Guiderooms ---
class GuideroomRead(BaseModel):
    id: int
    name: str
    description: Optional[str]
    teacher_id: int
    created_at: datetime
    is_archived: bool

class GuideroomCreate(BaseModel):
    name: str
    description: Optional[str] = None

class EnrollmentRequest(BaseModel):
    student_email: str
    room_id: int

# --- Assignments ---
class AssignmentCreate(BaseModel):
    title: str
    description: Optional[str] = None
    due_date: datetime
    submission_type: SubmissionType
    guideroom_id: int
    recipient_ids: List[int] = []

class AssignmentRead(BaseModel):
    id: int
    title: str
    description: Optional[str]
    due_date: datetime
    submission_type: SubmissionType
    guideroom_id: int
    created_at: datetime

class AssignmentRecipientRead(BaseModel):
    assignment_id: int
    student_id: int
    is_completed: bool
    submission_text: Optional[str]
    submitted_at: Optional[datetime]
    teacher_feedback: Optional[str]
    grade: Optional[str]
    graded_at: Optional[datetime]
    assignment: Optional[AssignmentRead]  # Nested assignment details
    student: Optional[StudentInRecipient]  # Nested student info for GradingHub

    class Config:
        from_attributes = True

class SubmissionPayload(BaseModel):
    submission_text: str

class GradingPayload(BaseModel):
    grade: str
    teacher_feedback: Optional[str] = None

# --- Notifications ---
class NotificationRead(BaseModel):
    id: int
    message: str
    created_at: datetime
    read_at: Optional[datetime]
