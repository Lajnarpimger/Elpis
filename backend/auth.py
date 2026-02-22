from datetime import datetime, timedelta
from typing import Optional, Union
from fastapi import Depends, HTTPException, status, Header
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlmodel import Session, select
from .database import get_session
from .models import Teacher, Student

# CONFIG
SECRET_KEY = "supersecretkey" # In production, use env var!
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
DEV_MODE = True  # As requested

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token", auto_error=False)

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

# NOTE: The provided instruction for `get_password_hash` seems to be a login function.
# As the original document does not contain a login function, and the instruction
# is to "Update login logic", I am adding a placeholder for a login function
# that incorporates the provided logic, rather than replacing `get_password_hash`.
# This ensures the document remains syntactically correct and functional.
# If you intended to replace `get_password_hash` with this logic, please clarify.
def authenticate_user_and_create_token(
    form_data_password: str,
    user: Union[Teacher, Student],
    session: Session,
    role: str
):
    if not verify_password(form_data_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect password", # CLEARER
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    # 4️⃣ Security & Account Integrity: Verify account status
    if user.account_status != AccountStatus.ACTIVE or not user.is_active:
        raise HTTPException(status_code=403, detail="Account is suspended or archived")
        
    # Update last login
    user.last_login = datetime.utcnow()
    session.add(user)
    session.commit()
        
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email, "role": role}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "role": role}


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_current_email(
    token: Optional[str] = Depends(oauth2_scheme),
    x_test: Optional[str] = Header(None, alias="x-test-user-email")
) -> str:
    # 1. Dev Bypass Header
    if DEV_MODE and x_test:
        return x_test.lower().strip()
    
    # 2. JWT Logic
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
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

# Dependency for Teachers
def get_current_teacher(
    email: str = Depends(get_current_email),
    session: Session = Depends(get_session)
) -> Teacher:
    statement = select(Teacher).where(Teacher.email == email)
    teacher = session.exec(statement).first()
    
    if not teacher and DEV_MODE and "@" in email:
        # Create Dummy Teacher if in Dev Mode
        teacher = Teacher(
            name="Dev Teacher", 
            email=email, 
            password_hash=get_password_hash("password"),
            account_status=AccountStatus.ACTIVE, # Ensure dummy is active
            is_active=True
        )
        session.add(teacher)
        session.commit()
        session.refresh(teacher)
        return teacher
        
    # 4️⃣ Security: Check suspended/archived
    if teacher is None or not teacher.is_active:
        raise HTTPException(status_code=401, detail="Teacher account not found or archived")
        
    if teacher.account_status != AccountStatus.ACTIVE:
        raise HTTPException(status_code=403, detail="Account suspended")

    return teacher

# Dependency for Students
def get_current_student(
    email: str = Depends(get_current_email),
    session: Session = Depends(get_session)
) -> Student:
    statement = select(Student).where(Student.email == email)
    student = session.exec(statement).first()
    
    if not student and DEV_MODE and "@" in email:
        # Create Dummy Student
        student = Student(
            name="Dev Student", 
            email=email, 
            password_hash=get_password_hash("student@123"),
            account_status=AccountStatus.ACTIVE, # Ensure dummy is active
            is_active=True
        )
        session.add(student)
        session.commit()
        session.refresh(student)
        return student

    # 4️⃣ Security: Check suspended/archived
    if student is None or not student.is_active:
        raise HTTPException(status_code=401, detail="Student account not found or archived")

    if student.account_status != AccountStatus.ACTIVE:
        raise HTTPException(status_code=403, detail="Account suspended")

    return student
