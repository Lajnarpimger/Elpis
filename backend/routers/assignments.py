from fastapi import APIRouter, Depends, HTTPException, Body
from sqlmodel import Session, select
from typing import List
from datetime import datetime
from ..database import get_session
from ..models import Assignment, AssignmentRecipient, Teacher, Student, Guideroom, UserRole, SubmissionType
from ..dependencies import get_current_teacher, get_current_student, get_current_email
from ..schemas import AssignmentRead, AssignmentRecipientRead, AssignmentCreate, SubmissionPayload, GradingPayload
from .notifications import create_notification

router = APIRouter(prefix="/assignments", tags=["assignments"])

@router.post("/create", response_model=AssignmentRead)
def create_assignment(
    payload: AssignmentCreate,
    current_teacher: Teacher = Depends(get_current_teacher),
    session: Session = Depends(get_session)
):
    # 5️⃣ Authorization: Only room owner can create assignments
    room = session.get(Guideroom, payload.guideroom_id)
    if not room or room.teacher_id != current_teacher.id or room.is_archived:
        print(f"[assignments] DENIED create: Teacher {current_teacher.email} not owner of room {payload.guideroom_id} or room archived.")
        raise HTTPException(status_code=403, detail="Unauthorized or room archived")

    assignment = Assignment(
        title=payload.title,
        description=payload.description,
        due_date=payload.due_date,
        submission_type=payload.submission_type,
        guideroom_id=payload.guideroom_id
    )
    session.add(assignment)
    session.flush() # Get ID without commit yet

    # 2️⃣ Assignment Recipient Validation
    enrolled_ids = {e.student_id for e in room.enrollments if e.is_active}
    targets = payload.recipient_ids if payload.recipient_ids else enrolled_ids
    print(f"[assignments] Creating assignment '{payload.title}' in room {payload.guideroom_id}. Enrolled: {enrolled_ids}, Targets: {set(targets)}")
    
    for sid in targets:
        if sid not in enrolled_ids:
            continue # Skip unenrolled
            
        recipient = AssignmentRecipient(assignment_id=assignment.id, student_id=sid)
        session.add(recipient)
        
        # 3️⃣ Transaction Discipline: Notify atomically
        create_notification(session, sid, UserRole.STUDENT, f"New Task: {assignment.title}")
    
    session.commit()
    session.refresh(assignment)
    print(f"[assignments] Assignment created: id={assignment.id}, title='{assignment.title}'")
    return assignment

@router.get("/my")
def get_my_assignments(
    email: str = Depends(get_current_email),
    session: Session = Depends(get_session)
):
    print(f"[assignments] GET /my called by: {email}")
    # Check if teacher
    teacher = session.exec(select(Teacher).where(Teacher.email == email)).first()
    if teacher:
        # Return all assignments from teacher's rooms with guideroom info
        assignments = session.exec(
            select(Assignment)
            .join(Guideroom)
            .where(Guideroom.teacher_id == teacher.id)
            .where(Assignment.is_archived == False)
        ).all()
        
        # Manually attach guideroom info
        result = []
        for assignment in assignments:
            assignment_dict = assignment.dict()
            assignment_dict['guideroom'] = {'name': assignment.guideroom.name}
            result.append(assignment_dict)
        print(f"[assignments] Teacher {email} — {len(result)} assignment(s) returned.")
        return result
    
    # Check if student
    student = session.exec(select(Student).where(Student.email == email)).first()
    if student:
        recipients = session.exec(
            select(AssignmentRecipient)
            .join(Assignment)
            .where(AssignmentRecipient.student_id == student.id)
            .where(Assignment.is_archived == False)
        ).all()

        # Manually attach the nested assignment object — SQLModel does NOT
        # auto-serialize relationships, so we build the dicts explicitly.
        result = []
        for r in recipients:
            a = r.assignment  # Access while session is open to trigger lazy load
            recipient_dict = {
                "assignment_id": r.assignment_id,
                "student_id": r.student_id,
                "is_completed": r.is_completed,
                "submission_text": r.submission_text,
                "submitted_at": r.submitted_at.isoformat() if r.submitted_at else None,
                "teacher_feedback": r.teacher_feedback,
                "grade": r.grade,
                "graded_at": r.graded_at.isoformat() if r.graded_at else None,
                "assignment": {
                    "id": a.id,
                    "title": a.title,
                    "description": a.description,
                    "due_date": a.due_date.isoformat() if a.due_date else None,
                    "submission_type": a.submission_type,
                    "guideroom_id": a.guideroom_id,
                    "created_at": a.created_at.isoformat() if a.created_at else None,
                } if a else None,
            }
            result.append(recipient_dict)

        print(f"[assignments] Student {email} — {len(result)} task(s) returned (with nested assignment).")
        return result
    
    print(f"[assignments] GET /my — user not found for email: {email}")
    raise HTTPException(status_code=404, detail="User not found")

@router.patch("/{assignment_id}/complete")
def submit_assignment(
    assignment_id: int,
    payload: SubmissionPayload,
    current_student: Student = Depends(get_current_student),
    session: Session = Depends(get_session)
):
    print(f"[assignments] SUBMIT: Student {current_student.email} → assignment {assignment_id}")
    recipient = session.get(AssignmentRecipient, (assignment_id, current_student.id))
    if not recipient:
        print(f"[assignments] SUBMIT DENIED: assignment {assignment_id} not assigned to student {current_student.id}")
        raise HTTPException(status_code=404, detail="Task not assigned to you.")
        
    if recipient.assignment.submission_type == SubmissionType.PHYSICAL:
        print(f"[assignments] SUBMIT DENIED: assignment {assignment_id} is PHYSICAL type.")
        raise HTTPException(
            status_code=400, 
            detail="Physical tasks must be handed in person."
        )

    recipient.is_completed = True
    recipient.submission_text = payload.submission_text
    recipient.submitted_at = datetime.utcnow()
    
    session.add(recipient)
    
    # Notify Teacher
    room = recipient.assignment.guideroom
    create_notification(
        session, 
        room.teacher_id, 
        UserRole.TEACHER, 
        f"{current_student.name} submitted: {recipient.assignment.title}"
    )
    
    session.commit()
    print(f"[assignments] SUBMIT SUCCESS: Student {current_student.email} submitted assignment {assignment_id}")
    return {"message": "Success"}

@router.get("/{assignment_id}/submissions", response_model=List[AssignmentRecipientRead])
def get_assignment_submissions(
    assignment_id: int,
    current_teacher: Teacher = Depends(get_current_teacher),
    session: Session = Depends(get_session)
):
    assignment = session.get(Assignment, assignment_id)
    if not assignment or assignment.guideroom.teacher_id != current_teacher.id:
        print(f"[assignments] DENIED submissions: Teacher {current_teacher.email} not owner of assignment {assignment_id}")
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    print(f"[assignments] Fetching submissions for assignment {assignment_id}: {len(assignment.recipients)} recipient(s)")
    return assignment.recipients

@router.patch("/{assignment_id}/grade/{student_id}")
def grade_submission(
    assignment_id: int,
    student_id: int,
    payload: GradingPayload,
    current_teacher: Teacher = Depends(get_current_teacher),
    session: Session = Depends(get_session)
):
    print(f"[assignments] GRADE: Teacher {current_teacher.email} grading assignment {assignment_id} for student {student_id}")
    recipient = session.get(AssignmentRecipient, (assignment_id, student_id))
    if not recipient or recipient.assignment.guideroom.teacher_id != current_teacher.id:
        print(f"[assignments] GRADE DENIED: Unauthorized or recipient not found.")
        raise HTTPException(status_code=403, detail="Unauthorized or submission not found")
        
    recipient.grade = payload.grade
    recipient.teacher_feedback = payload.teacher_feedback
    recipient.graded_at = datetime.utcnow()
    
    session.add(recipient)
    
    # Notify Student
    create_notification(
        session, 
        student_id, 
        UserRole.STUDENT, 
        f"Grade released for {recipient.assignment.title}: {payload.grade}"
    )
    
    session.commit()
    print(f"[assignments] GRADE SUCCESS: assignment {assignment_id}, student {student_id} → '{payload.grade}'")
    return {"message": "Grade saved"}

