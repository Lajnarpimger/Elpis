from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from ..database import get_session
from ..models import Student

router = APIRouter(
    prefix="/students",
    tags=["students"],
)

@router.post("/", response_model=Student)
def create_student(student: Student, session: Session = Depends(get_session)):
    db_student = session.get(Student, student.roll_number)
    if db_student:
        raise HTTPException(status_code=400, detail="Student with this Roll Number already exists")
    session.add(student)
    session.commit()
    session.refresh(student)
    return student

@router.get("/", response_model=list[Student])
def read_students(session: Session = Depends(get_session)):
    students = session.exec(select(Student)).all()
    return students

@router.get("/{roll_number}", response_model=Student)
def read_student(roll_number: int, session: Session = Depends(get_session)):
    student = session.get(Student, roll_number)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.delete("/{roll_number}")
def delete_student(roll_number: int, session: Session = Depends(get_session)):
    student = session.get(Student, roll_number)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    session.delete(student)
    session.commit()
    return {"ok": True}
