from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from ..database import get_session
from ..models import Teacher

router = APIRouter(
    prefix="/teachers",
    tags=["teachers"],
)

@router.post("/", response_model=Teacher)
def create_teacher(teacher: Teacher, session: Session = Depends(get_session)):
    db_teacher = session.get(Teacher, teacher.id)
    if db_teacher:
        raise HTTPException(status_code=400, detail="Teacher with this ID already exists")
    session.add(teacher)
    session.commit()
    session.refresh(teacher)
    return teacher

@router.get("/", response_model=list[Teacher])
def read_teachers(session: Session = Depends(get_session)):
    teachers = session.exec(select(Teacher)).all()
    return teachers

@router.get("/{id}", response_model=Teacher)
def read_teacher(id: int, session: Session = Depends(get_session)):
    teacher = session.get(Teacher, id)
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return teacher

@router.delete("/{id}")
def delete_teacher(id: int, session: Session = Depends(get_session)):
    teacher = session.get(Teacher, id)
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    session.delete(teacher)
    session.commit()
    return {"ok": True}
