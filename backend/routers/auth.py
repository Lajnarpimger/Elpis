from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Form
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session, select
from ..database import get_session
from ..models import Teacher, Student, UserRole, AccountStatus
from ..auth_utils import get_password_hash, verify_password, create_access_token
from ..schemas import Token, TeacherRead, StudentRead, UserRegister

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/register/teacher", response_model=TeacherRead)
def register_teacher(user: UserRegister, session: Session = Depends(get_session)):
    email = user.email.lower().strip()
    print(f"[auth] Attempting to register TEACHER: {email}")
    if session.exec(select(Teacher).where(Teacher.email == email)).first():
        print(f"[auth] TEACHER registration failed: {email} already exists.")
        raise HTTPException(status_code=400, detail="That email is already registered.")
    
    if not user.subject:
        raise HTTPException(status_code=400, detail="Please provide a teaching subject.")

    try:
        db_user = Teacher(
            name=user.name,
            email=email,
            password_hash=get_password_hash(user.password),
            phone_number=user.phone_number,
            address=user.address,
            subject=user.subject,
            account_status=AccountStatus.ACTIVE # Explicit
        )
        session.add(db_user)
        session.commit()
        session.refresh(db_user)
        print(f"[auth] TEACHER registered successfully: {email} (id={db_user.id})")
        return db_user
    except Exception as e:
        session.rollback()
        print(f"[auth] TEACHER registration DB error: {e}")
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@router.post("/register/student", response_model=StudentRead)
def register_student(user: UserRegister, session: Session = Depends(get_session)):
    email = user.email.lower().strip()
    print(f"[auth] Attempting to register STUDENT: {email}")
    if session.exec(select(Student).where(Student.email == email)).first():
        print(f"[auth] STUDENT registration failed: {email} already exists.")
        raise HTTPException(status_code=400, detail="That email is already registered.")
    
    try:
        db_user = Student(
            name=user.name,
            email=email,
            password_hash=get_password_hash(user.password),
            phone_number=user.phone_number,
            address=user.address,
            account_status=AccountStatus.ACTIVE # Explicit
        )
        session.add(db_user)
        session.commit()
        session.refresh(db_user)
        print(f"[auth] STUDENT registered successfully: {email} (id={db_user.id})")
        return db_user
    except Exception as e:
        session.rollback()
        print(f"[auth] STUDENT registration DB error: {e}")
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@router.post("/token", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(), 
    role: UserRole = Form(...), # 1️⃣ Enforce explicit role selection
    session: Session = Depends(get_session)
):
    email = form_data.username.lower().strip()
    print(f"[auth] LOGIN attempt: {email} as role={role.value}")
    
    # Select table based on explicit role
    model = Teacher if role == UserRole.TEACHER else Student
    user = session.exec(select(model).where(model.email == email)).first()
        
    if not user or not verify_password(form_data.password, user.password_hash):
        print(f"[auth] LOGIN FAILED: Wrong email or password for {email} ({role.value})")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # 4️⃣ Security: Check status
    if user.account_status != AccountStatus.ACTIVE or not user.is_active:
        print(f"[auth] LOGIN DENIED: Account restricted for {email}")
        raise HTTPException(status_code=403, detail="Account is restricted or archived")

    # Update metadata
    user.last_login = datetime.utcnow()
    session.add(user)
    session.commit() # Atomic boundary

    access_token = create_access_token(data={"sub": user.email, "role": role.value})
    print(f"[auth] LOGIN SUCCESS: {email} ({role.value}) — token issued")
    return {"access_token": access_token, "token_type": "bearer", "role": role}

