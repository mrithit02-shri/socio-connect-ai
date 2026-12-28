from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import (
    Challenge,
    ChallengeStatus,
    IndustryCollaboration,
    Notification,
    Project,
    ProjectApplication,
    ProjectMilestone,
    ProjectStatus,
    ProjectSubmission,
    Team,
    TeamMember,
    User,
    UserRole,
)
from app.schemas import (
    ApplicationCreate,
    MilestoneCreate,
    MilestoneUpdate,
    ProjectCreate,
    ProjectUpdate,
    SubmissionCreate,
    SubmissionReview,
)
from app.security import get_current_user, require_roles

router = APIRouter(prefix="/api/projects", tags=["Projects"])


def _serialize_project(p: Project, include_details: bool = False) -> dict:
    data = {
        "id": p.id,
        "code": p.code,
        "challenge_id": p.challenge_id,
        "challenge_ref": p.challenge.reference_code if p.challenge else "",
        "challenge_title": p.challenge.title if p.challenge else "",
        "university_id": p.university_id,
        "university_name": p.university.name if p.university else "",
        "title": p.title,
        "summary": p.summary,
        "objectives": p.objectives or "",
        "category": p.category,
        "district": p.district,
        "required_skills": p.required_skills or [],
        "faculty_mentor_name": p.faculty_mentor_name or "",
        "faculty_mentor_email": p.faculty_mentor_email or "",
        "max_team_size": p.max_team_size,
        "status": p.status.value,
        "progress_percent": p.progress_percent,
        "target_date": p.target_date or "",
        "expected_impact": p.expected_impact or "",
        "beneficiaries_reached": p.beneficiaries_reached,
        "team_count": len(p.teams or []),
        "application_count": len(p.applications or []),
        "collaboration_count": len(p.collaborations or []),
        "submission_count": len(p.submissions or []),
        "total_funding_inr": sum(
            c.funding_amount_inr for c in (p.collaborations or [])
            if c.status.value == "approved"
        ),
        "is_sample": p.is_sample,
        "created_at": p.created_at.isoformat() if p.created_at else None,
        "updated_at": p.updated_at.isoformat() if p.updated_at else None,
        "milestones": [
            {
                "id": m.id,
                "title": m.title,
                "description": m.description,
                "due_date": m.due_date,
                "status": m.status,
                "order_index": m.order_index,
                "completed_at": m.completed_at.isoformat() if m.completed_at else None,
            }
            for m in sorted(p.milestones or [], key=lambda x: (x.order_index, x.id))
        ],
    }
    if include_details:
        data["collaborations"] = [
            {
                "id": c.id,
                "industry_name": c.industry.name if c.industry else "",
                "support_types": c.support_types or [],
                "funding_amount_inr": c.funding_amount_inr,
                "status": c.status.value,
                "resources_offered": c.resources_offered,
            }
            for c in (p.collaborations or [])
        ]
        data["teams"] = [
            {
                "id": t.id,
                "name": t.name,
                "status": t.status.value,
                "member_count": len(t.members or []),
                "leader_name": t.leader.full_name if t.leader else "",
            }
            for t in (p.teams or [])
        ]
        data["submissions"] = [
            {
                "id": s.id,
                "submission_type": s.submission_type,
                "title": s.title,
                "summary": s.summary,
                "document_url": s.document_url,
                "status": s.status,
                "feedback": s.feedback,
                "submitted_by_name": s.submitted_by.full_name if s.submitted_by else "",
                "created_at": s.created_at.isoformat() if s.created_at else None,
            }
            for s in sorted(p.submissions or [], key=lambda x: x.created_at, reverse=True)
        ]
    return data


@router.get("")
def list_projects(
    category: Optional[str] = None,
    district: Optional[str] = None,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Project).options(
        joinedload(Project.challenge),
        joinedload(Project.university),
        joinedload(Project.milestones),
        joinedload(Project.teams),
        joinedload(Project.applications),
        joinedload(Project.collaborations),
        joinedload(Project.submissions),
    )
    if category:
        query = query.filter(Project.category == category)
    if district:
        query = query.filter(Project.district == district)
    if status_filter:
        query = query.filter(Project.status == status_filter)

    rows = query.order_by(Project.created_at.desc()).all()
    if search:
        q = search.strip().lower()
        rows = [
            r for r in rows
            if q in r.title.lower()
            or q in r.summary.lower()
            or q in r.district.lower()
            or q in r.code.lower()
        ]
    return [_serialize_project(r) for r in rows]


@router.get("/my-applications")
def my_applications(
    current_user: User = Depends(require_roles([UserRole.STUDENT])),
    db: Session = Depends(get_db),
):
    apps = (
        db.query(ProjectApplication)
        .options(joinedload(ProjectApplication.project).joinedload(Project.university))
        .filter(ProjectApplication.student_id == current_user.id)
        .order_by(ProjectApplication.created_at.desc())
        .all()
    )
    return [
        {
            "id": a.id,
            "project_id": a.project_id,
            "project_code": a.project.code if a.project else "",
            "project_title": a.project.title if a.project else "",
            "university_name": a.project.university.name if a.project and a.project.university else "",
            "team_id": a.team_id,
            "statement": a.statement,
            "skills": a.skills,
            "status": a.status,
            "reviewer_notes": a.reviewer_notes,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a in apps
    ]


@router.get("/{project_id}")
def get_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    p = (
        db.query(Project)
        .options(
            joinedload(Project.challenge),
            joinedload(Project.university),
            joinedload(Project.milestones),
            joinedload(Project.teams).joinedload(Team.members),
            joinedload(Project.teams).joinedload(Team.leader),
            joinedload(Project.applications),
            joinedload(Project.collaborations).joinedload(IndustryCollaboration.industry),
            joinedload(Project.submissions).joinedload(ProjectSubmission.submitted_by),
        )
        .filter(Project.id == project_id)
        .first()
    )
    if not p:
        raise HTTPException(status_code=404, detail="Project not found.")
    return _serialize_project(p, include_details=True)


@router.post("", status_code=status.HTTP_201_CREATED)
def publish_project(
    payload: ProjectCreate,
    current_user: User = Depends(require_roles([UserRole.UNIVERSITY])),
    db: Session = Depends(get_db),
):
    ch = db.query(Challenge).filter(Challenge.id == payload.challenge_id).first()
    if not ch:
        raise HTTPException(status_code=404, detail="Challenge not found.")
    if ch.project is not None:
        raise HTTPException(status_code=409, detail="A project already exists for this challenge.")
    if not current_user.university_id:
        raise HTTPException(status_code=400, detail="Your account is not linked to a university.")

    count = db.query(Project).count() + 1
    code = f"PRJ-2026-{count:02d}"
    while db.query(Project).filter(Project.code == code).first():
        count += 1
        code = f"PRJ-2026-{count:02d}"

    proj = Project(
        code=code,
        challenge_id=ch.id,
        university_id=current_user.university_id,
        title=payload.title.strip(),
        summary=payload.summary.strip(),
        objectives=payload.objectives.strip(),
        category=ch.category,
        district=ch.district,
        required_skills=payload.required_skills,
        faculty_mentor_name=payload.faculty_mentor_name.strip(),
        faculty_mentor_email=payload.faculty_mentor_email.strip(),
        max_team_size=payload.max_team_size,
        status=ProjectStatus.OPEN,
        progress_percent=10,
        target_date=payload.target_date,
        expected_impact=payload.expected_impact.strip(),
        is_sample=False,
    )
    db.add(proj)
    db.flush()

    ch.status = ChallengeStatus.PROJECT_ACTIVE
    ch.assigned_university_id = current_user.university_id

    default_milestones = [
        ("Discovery & Field Assessment", "Baseline data collection and stakeholder interviews.", 1),
        ("System Design & Architecture", "Technical blueprint, BOM, and safety review.", 2),
        ("Prototype Development", "Working build and lab validation.", 3),
        ("Field Pilot & Impact Report", "Community trial and outcome documentation.", 4),
    ]
    for title, desc, idx in default_milestones:
        db.add(ProjectMilestone(
            project_id=proj.id,
            title=title,
            description=desc,
            status="in_progress" if idx == 1 else "pending",
            order_index=idx,
        ))

    db.add(Notification(
        user_id=ch.citizen_id,
        title=f"Project Launched for {ch.reference_code}",
        message=f"'{proj.title}' is now published and open for student innovation teams.",
        category="success",
        link="/citizen/challenges",
    ))

    db.commit()
    db.refresh(proj)
    return _serialize_project(proj)


@router.patch("/{project_id}")
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    current_user: User = Depends(require_roles([UserRole.UNIVERSITY, UserRole.GOVERNMENT])),
    db: Session = Depends(get_db),
):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found.")

    if payload.status and payload.status in {s.value for s in ProjectStatus}:
        p.status = ProjectStatus(payload.status)
        if p.status == ProjectStatus.COMPLETED and p.challenge:
            p.challenge.status = ChallengeStatus.COMPLETED
            p.progress_percent = 100
    if payload.progress_percent is not None:
        p.progress_percent = payload.progress_percent
    if payload.faculty_mentor_name is not None:
        p.faculty_mentor_name = payload.faculty_mentor_name.strip()
    if payload.faculty_mentor_email is not None:
        p.faculty_mentor_email = payload.faculty_mentor_email.strip()
    if payload.beneficiaries_reached is not None:
        p.beneficiaries_reached = payload.beneficiaries_reached
    if payload.expected_impact is not None:
        p.expected_impact = payload.expected_impact.strip()
    if payload.target_date is not None:
        p.target_date = payload.target_date

    db.commit()
    db.refresh(p)
    return _serialize_project(p)


@router.post("/{project_id}/milestones", status_code=status.HTTP_201_CREATED)
def add_milestone(
    project_id: int,
    payload: MilestoneCreate,
    current_user: User = Depends(require_roles([UserRole.UNIVERSITY])),
    db: Session = Depends(get_db),
):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found.")
    m = ProjectMilestone(
        project_id=p.id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        due_date=payload.due_date,
        status="pending",
        order_index=len(p.milestones) + 1,
    )
    db.add(m)
    db.commit()
    db.refresh(p)
    return _serialize_project(p)


@router.patch("/{project_id}/milestones/{milestone_id}")
def update_milestone(
    project_id: int,
    milestone_id: int,
    payload: MilestoneUpdate,
    current_user: User = Depends(require_roles([UserRole.UNIVERSITY, UserRole.STUDENT])),
    db: Session = Depends(get_db),
):
    m = db.query(ProjectMilestone).filter(
        ProjectMilestone.id == milestone_id,
        ProjectMilestone.project_id == project_id,
    ).first()
    if not m:
        raise HTTPException(status_code=404, detail="Milestone not found.")
    if payload.status not in {"pending", "in_progress", "completed"}:
        raise HTTPException(status_code=400, detail="Invalid milestone status.")

    m.status = payload.status
    m.completed_at = datetime.now(timezone.utc) if payload.status == "completed" else None
    db.flush()

    p = db.query(Project).options(joinedload(Project.milestones)).filter(Project.id == project_id).first()
    if p and p.milestones:
        total = len(p.milestones)
        done = sum(1 for item in p.milestones if item.status == "completed")
        prog = sum(0.4 for item in p.milestones if item.status == "in_progress")
        p.progress_percent = min(100, round(((done + prog) / total) * 100))

    db.commit()
    db.refresh(p)
    return _serialize_project(p)


@router.post("/{project_id}/apply", status_code=status.HTTP_201_CREATED)
def apply_to_project(
    project_id: int,
    payload: ApplicationCreate,
    current_user: User = Depends(require_roles([UserRole.STUDENT])),
    db: Session = Depends(get_db),
):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found.")

    existing = db.query(ProjectApplication).filter(
        ProjectApplication.project_id == project_id,
        ProjectApplication.student_id == current_user.id,
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="You have already applied to this project.")

    app_rec = ProjectApplication(
        project_id=project_id,
        student_id=current_user.id,
        team_id=payload.team_id,
        statement=payload.statement.strip(),
        skills=payload.skills.strip(),
        status="pending",
    )
    db.add(app_rec)

    univ_users = db.query(User).filter(
        User.role == UserRole.UNIVERSITY,
        User.university_id == p.university_id,
    ).all()
    for u in univ_users:
        db.add(Notification(
            user_id=u.id,
            title=f"New Student Application: {p.code}",
            message=f"{current_user.full_name} applied to '{p.title}'.",
            category="action",
            link="/university/teams",
        ))

    db.commit()
    return {"id": app_rec.id, "status": app_rec.status, "message": "Application submitted successfully."}


@router.post("/{project_id}/submissions", status_code=status.HTTP_201_CREATED)
def create_submission(
    project_id: int,
    payload: SubmissionCreate,
    current_user: User = Depends(require_roles([UserRole.STUDENT])),
    db: Session = Depends(get_db),
):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found.")
    if payload.submission_type not in {"proposal", "progress_update", "final_solution"}:
        raise HTTPException(status_code=400, detail="Invalid submission type.")

    team_id = payload.team_id
    if not team_id:
        mem = (
            db.query(TeamMember)
            .join(Team, Team.id == TeamMember.team_id)
            .filter(Team.project_id == project_id, TeamMember.user_id == current_user.id)
            .first()
        )
        if mem:
            team_id = mem.team_id

    sub = ProjectSubmission(
        project_id=project_id,
        team_id=team_id,
        submitted_by_id=current_user.id,
        submission_type=payload.submission_type,
        title=payload.title.strip(),
        summary=payload.summary.strip(),
        document_url=payload.document_url.strip(),
        status="submitted",
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return {
        "id": sub.id,
        "title": sub.title,
        "submission_type": sub.submission_type,
        "status": sub.status,
        "created_at": sub.created_at.isoformat(),
    }


@router.patch("/submissions/{submission_id}/review")
def review_submission(
    submission_id: int,
    payload: SubmissionReview,
    current_user: User = Depends(require_roles([UserRole.UNIVERSITY])),
    db: Session = Depends(get_db),
):
    sub = db.query(ProjectSubmission).filter(ProjectSubmission.id == submission_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found.")
    if payload.status not in {"reviewed", "approved", "revision_requested"}:
        raise HTTPException(status_code=400, detail="Invalid status.")
    sub.status = payload.status
    sub.feedback = payload.feedback.strip()
    db.add(Notification(
        user_id=sub.submitted_by_id,
        title=f"Submission {payload.status.replace('_', ' ').title()}",
        message=f"Feedback on '{sub.title}': {sub.feedback or 'Updated by faculty reviewer.'}",
        category="info",
        link="/student/submissions",
    ))
    db.commit()
    return {"id": sub.id, "status": sub.status, "feedback": sub.feedback}
