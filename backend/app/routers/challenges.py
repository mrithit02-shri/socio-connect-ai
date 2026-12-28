import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.ai_engine import (
    categorize_challenge,
    detect_duplicates,
    match_universities,
    recommend_priority,
)
from app.config import UPLOAD_DIR
from app.database import get_db
from app.models import (
    Challenge,
    ChallengeAttachment,
    ChallengeStatus,
    Notification,
    PriorityLevel,
    Project,
    University,
    User,
    UserRole,
)
from app.schemas import ChallengeUniversityAction, ChallengeVerifyRequest
from app.security import get_current_user, require_roles

router = APIRouter(prefix="/api/challenges", tags=["Challenges"])

ALLOWED_EXTENSIONS = {
    ".jpg", ".jpeg", ".png", ".webp", ".gif",
    ".mp4", ".webm", ".mov",
    ".pdf", ".doc", ".docx", ".txt", ".csv", ".xlsx",
}


def _classify_file_type(filename: str) -> str:
    ext = Path(filename).suffix.lower()
    if ext in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        return "photo"
    if ext in {".mp4", ".webm", ".mov"}:
        return "video"
    return "document"


def _serialize_challenge(ch: Challenge) -> dict:
    return {
        "id": ch.id,
        "reference_code": ch.reference_code,
        "title": ch.title,
        "description": ch.description,
        "category": ch.category,
        "district": ch.district,
        "location": ch.location,
        "affected_population": ch.affected_population,
        "citizen_id": ch.citizen_id,
        "citizen_name": ch.citizen.full_name if ch.citizen else "",
        "status": ch.status.value,
        "priority": ch.priority.value,
        "ai_suggested_category": ch.ai_suggested_category,
        "ai_category_confidence": ch.ai_category_confidence,
        "ai_priority_score": ch.ai_priority_score,
        "ai_priority_level": ch.ai_priority_level,
        "ai_priority_reasons": ch.ai_priority_reasons or [],
        "ai_duplicate_matches": ch.ai_duplicate_matches or [],
        "ai_matched_universities": ch.ai_matched_universities or [],
        "gov_remarks": ch.gov_remarks or "",
        "gov_reviewer_name": ch.gov_reviewer.full_name if ch.gov_reviewer else None,
        "gov_reviewed_at": ch.gov_reviewed_at.isoformat() if ch.gov_reviewed_at else None,
        "assigned_university_id": ch.assigned_university_id,
        "assigned_university_name": ch.assigned_university.name if ch.assigned_university else None,
        "univ_remarks": ch.univ_remarks or "",
        "univ_reviewed_at": ch.univ_reviewed_at.isoformat() if ch.univ_reviewed_at else None,
        "has_project": ch.project is not None,
        "project_id": ch.project.id if ch.project else None,
        "project_code": ch.project.code if ch.project else None,
        "project_progress": ch.project.progress_percent if ch.project else None,
        "attachments": [
            {
                "id": a.id,
                "original_filename": a.original_filename,
                "file_type": a.file_type,
                "mime_type": a.mime_type,
                "file_size": a.file_size,
                "url": f"/uploads/{a.stored_filename}",
                "uploaded_at": a.uploaded_at.isoformat() if a.uploaded_at else None,
            }
            for a in (ch.attachments or [])
        ],
        "is_sample": ch.is_sample,
        "created_at": ch.created_at.isoformat() if ch.created_at else None,
        "updated_at": ch.updated_at.isoformat() if ch.updated_at else None,
    }


def _university_payloads(db: Session, category: str) -> list[dict]:
    unis = db.query(University).all()
    projects = db.query(Project).all()
    out = []
    for u in unis:
        u_projs = [p for p in projects if p.university_id == u.id]
        cat_count = sum(1 for p in u_projs if p.category.lower() == category.lower())
        active_count = sum(1 for p in u_projs if p.status.value != "completed")
        out.append({
            "id": u.id,
            "name": u.name,
            "code": u.code,
            "district": u.district,
            "city": u.city,
            "expertise_areas": u.expertise_areas or [],
            "active_labs": u.active_labs,
            "max_concurrent_projects": u.max_concurrent_projects,
            "category_project_count": cat_count,
            "active_project_count": active_count,
        })
    return out


@router.get("")
def list_challenges(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    category: Optional[str] = None,
    district: Optional[str] = None,
    mine: bool = False,
    assigned_to_me: bool = False,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Challenge).options(
        joinedload(Challenge.citizen),
        joinedload(Challenge.gov_reviewer),
        joinedload(Challenge.assigned_university),
        joinedload(Challenge.attachments),
        joinedload(Challenge.project),
    )

    if current_user.role == UserRole.CITIZEN or mine:
        if current_user.role == UserRole.CITIZEN:
            query = query.filter(Challenge.citizen_id == current_user.id)
        elif mine:
            query = query.filter(Challenge.citizen_id == current_user.id)

    if current_user.role == UserRole.UNIVERSITY and assigned_to_me and current_user.university_id:
        query = query.filter(Challenge.assigned_university_id == current_user.university_id)

    if status_filter:
        query = query.filter(Challenge.status == status_filter)
    if category:
        query = query.filter(Challenge.category == category)
    if district:
        query = query.filter(Challenge.district == district)

    rows = query.order_by(Challenge.created_at.desc()).all()
    if search:
        q = search.strip().lower()
        rows = [
            r for r in rows
            if q in r.title.lower()
            or q in r.description.lower()
            or q in r.reference_code.lower()
            or q in r.district.lower()
        ]
    return [_serialize_challenge(r) for r in rows]


@router.get("/{challenge_id}")
def get_challenge(
    challenge_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ch = (
        db.query(Challenge)
        .options(
            joinedload(Challenge.citizen),
            joinedload(Challenge.gov_reviewer),
            joinedload(Challenge.assigned_university),
            joinedload(Challenge.attachments),
            joinedload(Challenge.project),
        )
        .filter(Challenge.id == challenge_id)
        .first()
    )
    if not ch:
        raise HTTPException(status_code=404, detail="Challenge not found.")
    if current_user.role == UserRole.CITIZEN and ch.citizen_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only view your own submitted challenges.")
    return _serialize_challenge(ch)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_challenge(
    title: str = Form(...),
    description: str = Form(...),
    category: str = Form(...),
    district: str = Form(...),
    location: str = Form(...),
    affected_population: int = Form(500),
    files: List[UploadFile] = File(default=[]),
    current_user: User = Depends(require_roles([UserRole.CITIZEN])),
    db: Session = Depends(get_db),
):
    clean_title = title.strip()
    clean_desc = description.strip()
    if len(clean_title) < 8 or len(clean_desc) < 20:
        raise HTTPException(
            status_code=400,
            detail="Please provide a descriptive title (8+ chars) and problem description (20+ chars).",
        )

    existing = db.query(Challenge).all()
    existing_dicts = [
        {
            "id": e.id,
            "reference_code": e.reference_code,
            "title": e.title,
            "description": e.description,
            "district": e.district,
            "category": e.category,
            "status": e.status.value,
        }
        for e in existing
    ]

    cat_res = categorize_challenge(clean_title, clean_desc)
    final_category = category.strip() or cat_res["suggested_category"]
    dups = detect_duplicates(clean_title, clean_desc, existing_dicts, threshold=0.22)
    dist_same = sum(
        1 for e in existing
        if e.district.lower() == district.strip().lower()
        and e.category.lower() == final_category.lower()
    )
    prio_res = recommend_priority(
        clean_title,
        clean_desc,
        affected_population=max(1, affected_population),
        district_similar_count=dist_same,
        duplicate_matches_count=len(dups),
    )
    uni_matches = match_universities(
        clean_title,
        clean_desc,
        final_category,
        district.strip(),
        _university_payloads(db, final_category),
    )

    next_num = 1001 + len(existing)
    ref_code = f"SIC-2026-{next_num}"
    while db.query(Challenge).filter(Challenge.reference_code == ref_code).first():
        next_num += 1
        ref_code = f"SIC-2026-{next_num}"

    ch = Challenge(
        reference_code=ref_code,
        title=clean_title,
        description=clean_desc,
        category=final_category,
        district=district.strip(),
        location=location.strip(),
        affected_population=max(1, affected_population),
        citizen_id=current_user.id,
        status=ChallengeStatus.SUBMITTED,
        priority=PriorityLevel(prio_res["priority_level"]),
        ai_suggested_category=cat_res["suggested_category"],
        ai_category_confidence=cat_res["confidence"],
        ai_priority_score=prio_res["priority_score"],
        ai_priority_level=prio_res["priority_level"],
        ai_priority_reasons=prio_res["reasons"],
        ai_duplicate_matches=dups,
        ai_matched_universities=uni_matches,
        is_sample=False,
    )
    db.add(ch)
    db.flush()

    # Persist uploaded attachments safely
    for upload in files:
        if not upload or not upload.filename:
            continue
        ext = Path(upload.filename).suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            continue
        stored_name = f"{ch.reference_code}_{uuid.uuid4().hex[:10]}{ext}"
        dest = UPLOAD_DIR / stored_name
        data = await upload.read()
        if len(data) > 15 * 1024 * 1024:
            continue
        dest.write_bytes(data)
        db.add(ChallengeAttachment(
            challenge_id=ch.id,
            original_filename=upload.filename,
            stored_filename=stored_name,
            file_type=_classify_file_type(upload.filename),
            mime_type=upload.content_type or "application/octet-stream",
            file_size=len(data),
        ))

    # Notify government reviewers
    gov_users = db.query(User).filter(User.role == UserRole.GOVERNMENT).all()
    for g in gov_users:
        db.add(Notification(
            user_id=g.id,
            title=f"New Challenge: {ch.reference_code}",
            message=f"{current_user.full_name} submitted '{ch.title}' ({ch.district}). AI priority: {ch.ai_priority_level.upper()}.",
            category="action",
            link="/government/challenges",
        ))

    db.commit()
    db.refresh(ch)
    return _serialize_challenge(ch)


@router.post("/{challenge_id}/verify")
def verify_challenge(
    challenge_id: int,
    payload: ChallengeVerifyRequest,
    current_user: User = Depends(require_roles([UserRole.GOVERNMENT])),
    db: Session = Depends(get_db),
):
    ch = db.query(Challenge).filter(Challenge.id == challenge_id).first()
    if not ch:
        raise HTTPException(status_code=404, detail="Challenge not found.")

    action = payload.action.lower().strip()
    now = datetime.now(timezone.utc)

    if action == "approve":
        if payload.assigned_university_id:
            uni = db.query(University).filter(University.id == payload.assigned_university_id).first()
            if not uni:
                raise HTTPException(status_code=404, detail="Selected university not found.")
            ch.assigned_university_id = uni.id
            ch.status = ChallengeStatus.ASSIGNED_UNIV
            univ_users = db.query(User).filter(
                User.role == UserRole.UNIVERSITY,
                User.university_id == uni.id,
            ).all()
            for u in univ_users:
                db.add(Notification(
                    user_id=u.id,
                    title=f"New Assigned Challenge: {ch.reference_code}",
                    message=f"Government assigned '{ch.title}' to {uni.name} for review.",
                    category="action",
                    link="/university/challenges",
                ))
        else:
            ch.status = ChallengeStatus.VERIFIED
        notif_title = f"Challenge {ch.reference_code} Verified"
        notif_cat = "success"
        notif_msg = f"Your challenge '{ch.title}' was verified by Government review."
    elif action == "reject":
        ch.status = ChallengeStatus.REJECTED_GOV
        notif_title = f"Challenge {ch.reference_code} Not Approved"
        notif_cat = "warning"
        notif_msg = payload.remarks or "Your challenge could not be approved at this time."
    elif action == "request_info":
        ch.status = ChallengeStatus.INFO_REQUESTED
        notif_title = f"More Info Needed: {ch.reference_code}"
        notif_cat = "warning"
        notif_msg = payload.remarks or "Government reviewer requested additional details."
    else:
        raise HTTPException(status_code=400, detail="Invalid action. Use approve, reject, or request_info.")

    if payload.priority and payload.priority in {p.value for p in PriorityLevel}:
        ch.priority = PriorityLevel(payload.priority)

    ch.gov_reviewer_id = current_user.id
    ch.gov_remarks = payload.remarks.strip()
    ch.gov_reviewed_at = now

    db.add(Notification(
        user_id=ch.citizen_id,
        title=notif_title,
        message=notif_msg,
        category=notif_cat,
        link="/citizen/challenges",
    ))

    db.commit()
    db.refresh(ch)
    return _serialize_challenge(ch)


@router.post("/{challenge_id}/university-action")
def university_review_challenge(
    challenge_id: int,
    payload: ChallengeUniversityAction,
    current_user: User = Depends(require_roles([UserRole.UNIVERSITY])),
    db: Session = Depends(get_db),
):
    ch = db.query(Challenge).filter(Challenge.id == challenge_id).first()
    if not ch:
        raise HTTPException(status_code=404, detail="Challenge not found.")

    action = payload.action.lower().strip()
    now = datetime.now(timezone.utc)

    if action == "accept":
        ch.status = ChallengeStatus.ACCEPTED_UNIV
        if current_user.university_id:
            ch.assigned_university_id = current_user.university_id
        title = f"University Accepted: {ch.reference_code}"
        msg = f"{current_user.organization_name or 'University'} accepted your challenge '{ch.title}'."
        cat = "success"
    elif action == "reject":
        ch.status = ChallengeStatus.REJECTED_UNIV
        title = f"University Declined: {ch.reference_code}"
        msg = payload.remarks or "The university could not take up this challenge at this time."
        cat = "warning"
    else:
        raise HTTPException(status_code=400, detail="Invalid action. Use accept or reject.")

    ch.univ_reviewer_id = current_user.id
    ch.univ_remarks = payload.remarks.strip()
    ch.univ_reviewed_at = now

    db.add(Notification(
        user_id=ch.citizen_id,
        title=title,
        message=msg,
        category=cat,
        link="/citizen/challenges",
    ))
    gov_users = db.query(User).filter(User.role == UserRole.GOVERNMENT).all()
    for g in gov_users:
        db.add(Notification(
            user_id=g.id,
            title=f"{ch.reference_code} — University {action.title()}ed",
            message=f"{current_user.organization_name or current_user.full_name} {action}ed '{ch.title}'.",
            category="info",
            link="/government/challenges",
        ))

    db.commit()
    db.refresh(ch)
    return _serialize_challenge(ch)
