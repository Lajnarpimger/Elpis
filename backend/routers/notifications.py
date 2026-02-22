from fastapi import APIRouter, Depends
from sqlmodel import Session, select
from typing import List
from ..database import get_session
from ..models import Notification, Teacher, Student, UserRole
from ..dependencies import get_current_email
from ..schemas import NotificationRead

router = APIRouter(prefix="/notifications", tags=["notifications"])

@router.get("/", response_model=List[NotificationRead])
def get_my_notifications(
    email: str = Depends(get_current_email),
    session: Session = Depends(get_session)
):
    # Determine ID and Role
    user = session.exec(select(Teacher).where(Teacher.email == email)).first()
    role = UserRole.TEACHER
    if not user:
        user = session.exec(select(Student).where(Student.email == email)).first()
        role = UserRole.STUDENT
        
    if not user:
        return []
        
    return session.exec(
        select(Notification)
        .where(Notification.target_id == user.id)
        .where(Notification.target_role == role)
        .where(Notification.is_deleted == False)
        .order_by(Notification.created_at.desc())
    ).all()

def create_notification(session: Session, target_id: int, target_role: UserRole, message: str):
    # Logic is purely DB addition, usually called internally by other routers
    # No session.commit() here as per Transaction Discipline mandate
    n = Notification(target_id=target_id, target_role=target_role, message=message)
    session.add(n)
