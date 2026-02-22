from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from typing import List
from ..database import get_session
from ..models import Guideroom, Teacher, Student, Enrollment, UserRole
from ..dependencies import get_current_teacher, get_current_student, get_current_email
from ..schemas import GuideroomRead, StudentRead, GuideroomCreate, EnrollmentRequest, AssignmentRead
from .notifications import create_notification

router = APIRouter(prefix="/guiderooms", tags=["guiderooms"])

@router.post("/", response_model=GuideroomRead)
def create_guideroom(
    payload: GuideroomCreate,
    current_teacher: Teacher = Depends(get_current_teacher),
    session: Session = Depends(get_session)
):
    room = Guideroom(
        name=payload.name, 
        description=payload.description, 
        teacher_id=current_teacher.id
    )
    session.add(room)
    session.commit() # Atomic
    session.refresh(room)
    return room

@router.post("/enroll")
def enroll_student(
    payload: EnrollmentRequest, 
    current_teacher: Teacher = Depends(get_current_teacher),
    session: Session = Depends(get_session)
):
    # 5️⃣ Authorization: Only room owner can enroll
    room = session.get(Guideroom, payload.room_id)
    if not room or room.teacher_id != current_teacher.id or room.is_archived:
        raise HTTPException(status_code=403, detail="Unauthorized or room archived")
        
    email = payload.student_email.lower().strip()
    student = session.exec(select(Student).where(Student.email == email)).first()
    
    if not student:
        raise HTTPException(status_code=404, detail="Student account must exist first")

    # Check already enrolled (even if archived, we reactive)
    enrollment = session.get(Enrollment, (payload.room_id, student.id))
    if enrollment:
        enrollment.is_active = True
    else:
        enrollment = Enrollment(guideroom_id=payload.room_id, student_id=student.id)
    
    session.add(enrollment)
    
    # 3️⃣ Transaction Discipline: Notify atomically
    create_notification(session, student.id, UserRole.STUDENT, f"Enrolled in {room.name}")
    
    session.commit()
    return {"message": "Student enrolled"}

@router.get("/my", response_model=List[GuideroomRead])
def list_my_rooms(
    email: str = Depends(get_current_email),
    session: Session = Depends(get_session)
):
    # 6️⃣ API Design: Check roles explicitly
    teacher = session.exec(select(Teacher).where(Teacher.email == email)).first()
    if teacher:
        return [r for r in teacher.guiderooms if not r.is_archived]
    
    student = session.exec(select(Student).where(Student.email == email)).first()
    if student:
        return session.exec(
            select(Guideroom)
            .join(Enrollment)
            .where(Enrollment.student_id == student.id)
            .where(Enrollment.is_active == True)
            .where(Guideroom.is_archived == False)
        ).all()
    
    return []

@router.get("/{room_id}", response_model=GuideroomRead)
def get_guideroom(
    room_id: int,
    email: str = Depends(get_current_email),
    session: Session = Depends(get_session)
):
    room = session.get(Guideroom, room_id)
    if not room or room.is_archived:
        raise HTTPException(status_code=404, detail="Room not found")
    
    # Check if user is teacher (owner) or enrolled student
    teacher = session.exec(select(Teacher).where(Teacher.email == email)).first()
    if teacher and room.teacher_id == teacher.id:
        return room
    
    student = session.exec(select(Student).where(Student.email == email)).first()
    if student:
        enrollment = session.get(Enrollment, (room_id, student.id))
        if enrollment and enrollment.is_active:
            return room
    
    raise HTTPException(status_code=403, detail="Unauthorized")

@router.get("/{room_id}/students", response_model=List[StudentRead])
def get_guideroom_students(
    room_id: int,
    current_teacher: Teacher = Depends(get_current_teacher),
    session: Session = Depends(get_session)
):
    room = session.get(Guideroom, room_id)
    if not room or room.teacher_id != current_teacher.id:
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    return [e.student for e in room.enrollments if e.is_active]

@router.get("/{room_id}/assignments")
def get_room_assignments(
    room_id: int,
    email: str = Depends(get_current_email),
    session: Session = Depends(get_session)
):
    from ..models import Assignment
    room = session.get(Guideroom, room_id)
    if not room or room.is_archived:
        print(f"[guiderooms] Room {room_id} not found or archived.")
        raise HTTPException(status_code=404, detail="Room not found")

    # Check if requester is the teacher owner
    teacher = session.exec(select(Teacher).where(Teacher.email == email)).first()
    if teacher:
        if room.teacher_id != teacher.id:
            print(f"[guiderooms] Teacher {email} is NOT the owner of room {room_id}. Denied.")
            raise HTTPException(status_code=403, detail="Unauthorized")
        active_assignments = [a for a in room.assignments if not a.is_archived]
        print(f"[guiderooms] Teacher {email} fetching room {room_id} assignments: {len(active_assignments)} found.")
        return active_assignments

    # Check if requester is an enrolled student
    student = session.exec(select(Student).where(Student.email == email)).first()
    if student:
        enrollment = session.get(Enrollment, (room_id, student.id))
        if not enrollment or not enrollment.is_active:
            print(f"[guiderooms] Student {email} is not enrolled in room {room_id}. Denied.")
            raise HTTPException(status_code=403, detail="You are not enrolled in this room")
        # Return only assignments assigned to this student (non-archived)
        from ..models import AssignmentRecipient
        student_assignments = session.exec(
            select(Assignment)
            .join(AssignmentRecipient, Assignment.id == AssignmentRecipient.assignment_id)
            .where(AssignmentRecipient.student_id == student.id)
            .where(Assignment.guideroom_id == room_id)
            .where(Assignment.is_archived == False)
        ).all()
        print(f"[guiderooms] Student {email} fetching room {room_id} assignments: {len(student_assignments)} found.")
        return student_assignments

    print(f"[guiderooms] User {email} not found as teacher or student.")
    raise HTTPException(status_code=403, detail="Unauthorized")

@router.delete("/{room_id}/students/{student_id}")
def remove_student(
    room_id: int,
    student_id: int,
    current_teacher: Teacher = Depends(get_current_teacher),
    session: Session = Depends(get_session)
):
    room = session.get(Guideroom, room_id)
    if not room or room.teacher_id != current_teacher.id:
        raise HTTPException(status_code=403, detail="Unauthorized")

    enrollment = session.get(Enrollment, (room_id, student_id))
    if not enrollment:
        raise HTTPException(status_code=404, detail="Not enrolled")

    # 4️⃣ Schema Alignment: Soft delete
    enrollment.is_active = False
    session.add(enrollment)
    session.commit()
    return {"message": "Student archived"}

@router.delete("/{room_id}/assignments/{assignment_id}")
def delete_assignment(
    room_id: int,
    assignment_id: int,
    current_teacher: Teacher = Depends(get_current_teacher),
    session: Session = Depends(get_session)
):
    from ..models import Assignment
    
    room = session.get(Guideroom, room_id)
    if not room or room.teacher_id != current_teacher.id:
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    assignment = session.get(Assignment, assignment_id)
    if not assignment or assignment.guideroom_id != room_id:
        raise HTTPException(status_code=404, detail="Assignment not found")
    
    # Soft delete
    assignment.is_archived = True
    session.add(assignment)
    session.commit()
    return {"message": "Assignment archived"}

