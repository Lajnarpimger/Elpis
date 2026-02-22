import os
from typing import Optional
from fastapi import Depends, HTTPException, status, Header
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlmodel import Session, select
from .database import get_session
from .models import Teacher, Student, UserRole, AccountStatus
from .auth_utils import SECRET_KEY, ALGORITHM

# 2️⃣ Security: Explicit token URL
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token", auto_error=False)

DEV_MODE = os.getenv("DEV_MODE", "true").lower() == "true"

def get_current_email(
    token: Optional[str] = Depends(oauth2_scheme),
    x_test: Optional[str] = Header(None, alias="x-test-user-email")
) -> str:
    # 1. Dev Bypass Header (No DB sync, just return string)
    if DEV_MODE and x_test:
        return x_test.lower().strip()
    
    # 2. JWT Logic
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        return email.lower().strip()
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

def get_current_teacher(
    email: str = Depends(get_current_email),
    session: Session = Depends(get_session)
) -> Teacher:
    teacher = session.exec(select(Teacher).where(Teacher.email == email)).first()
    
    # 1️⃣ Security: Check existence and status
    if not teacher or not teacher.is_active:
        raise HTTPException(status_code=401, detail="Teacher account not found or archived")
        
    if teacher.account_status != AccountStatus.ACTIVE:
        raise HTTPException(status_code=403, detail="Teacher account is suspended")

    return teacher

def get_current_student(
    email: str = Depends(get_current_email),
    session: Session = Depends(get_session)
) -> Student:
    student = session.exec(select(Student).where(Student.email == email)).first()
    
    # 1️⃣ Security: Check existence and status
    if not student or not student.is_active:
        raise HTTPException(status_code=401, detail="Student account not found or archived")

    if student.account_status != AccountStatus.ACTIVE:
        raise HTTPException(status_code=403, detail="Student account is suspended")

    return student
