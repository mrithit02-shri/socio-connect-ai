from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import (
    CollaborationStatus,
    Industry,
    IndustryCollaboration,
    Notification,
    Project,
    User,
    UserRole,
)
from app.schemas import CollaborationCreate, CollaborationReview, IndustryProfileUpdate
from app.security import get_current_user, require_roles

router = APIRouter(prefix="/api/industry", tags=["Industry"])


def _serialize_collab(c: IndustryCollaboration) -> dict:
    return {
        "id": c.id,
        "project_id": c.project_id,
        "project_code": c.project.code if c.project else "",
        "project_title": c.project.title if c.project else "",
        "project_status": c.project.status.value if c.project else "",
        "project_progress": c.project.progress_percent if c.project else 0,
        "university_name": c.project.university.name if c.project and c.project.university else "",
        "industry_id": c.industry_id,
        "industry_name": c.industry.name if c.industry else "",
        "industry_sector": c.industry.sector if c.industry else "",
        "support_types": c.support_types or [],
        "funding_amount_inr": c.funding_amount_inr,
        "proposal_message": c.proposal_message,
        "resources_offered": c.resources_offered or "",
        "status": c.status.value,
        "university_notes": c.university_notes or "",
        "created_at": c.created_at.isoformat() if c.created_at else None,
    }


@router.get("/profile")
def get_industry_profile(
    current_user: User = Depends(require_roles([UserRole.INDUSTRY])),
    db: Session = Depends(get_db),
):
    if not current_user.industry_id:
        raise HTTPException(status_code=404, detail="No industry profile linked to this account.")
    ind = db.query(Industry).filter(Industry.id == current_user.industry_id).first()
    if not ind:
        raise HTTPException(status_code=404, detail="Industry profile not found.")
    return {
        "id": ind.id,
        "name": ind.name,
        "sector": ind.sector,
        "headquarters": ind.headquarters,
        "website": ind.website,
        "contact_email": ind.contact_email,
        "description": ind.description,
        "focus_areas": ind.focus_areas or [],
        "support_capabilities": ind.support_capabilities or [],
        "csr_budget_inr": ind.csr_budget_inr,
        "verified": ind.verified,
        "is_sample": ind.is_sample,
    }


@router.patch("/profile")
def update_industry_profile(
    payload: IndustryProfileUpdate,
    current_user: User = Depends(require_roles([UserRole.INDUSTRY])),
    db: Session = Depends(get_db),
):
    ind = db.query(Industry).filter(Industry.id == current_user.industry_id).first()
    if not ind:
        raise HTTPException(status_code=404, detail="Industry profile not found.")
    for field in ["sector", "headquarters", "website", "contact_email", "description", "focus_areas", "support_capabilities", "csr_budget_inr"]:
        val = getattr(payload, field)
        if val is not None:
            setattr(ind, field, val)
    db.commit()
    db.refresh(ind)
    return {"message": "Organisation profile updated successfully.", "id": ind.id}


@router.get("/collaborations")
def list_collaborations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(IndustryCollaboration).options(
        joinedload(IndustryCollaboration.project).joinedload(Project.university),
        joinedload(IndustryCollaboration.industry),
    )
    if current_user.role == UserRole.INDUSTRY and current_user.industry_id:
        query = query.filter(IndustryCollaboration.industry_id == current_user.industry_id)
    rows = query.order_by(IndustryCollaboration.created_at.desc()).all()
    return [_serialize_collab(c) for c in rows]


@router.post("/collaborations", status_code=status.HTTP_201_CREATED)
def apply_collaboration(
    payload: CollaborationCreate,
    current_user: User = Depends(require_roles([UserRole.INDUSTRY])),
    db: Session = Depends(get_db),
):
    if not current_user.industry_id:
        raise HTTPException(status_code=400, detail="Industry profile missing.")
    proj = db.query(Project).filter(Project.id == payload.project_id).first()
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found.")

    collab = IndustryCollaboration(
        project_id=proj.id,
        industry_id=current_user.industry_id,
        submitted_by_id=current_user.id,
        support_types=payload.support_types,
        funding_amount_inr=payload.funding_amount_inr,
        proposal_message=payload.proposal_message.strip(),
        resources_offered=payload.resources_offered.strip(),
        status=CollaborationStatus.PENDING,
    )
    db.add(collab)

    univ_users = db.query(User).filter(
        User.role == UserRole.UNIVERSITY,
        User.university_id == proj.university_id,
    ).all()
    for u in univ_users:
        db.add(Notification(
            user_id=u.id,
            title=f"Industry Collaboration Offer: {proj.code}",
            message=f"{current_user.organization_name} offered {', '.join(payload.support_types)} support.",
            category="action",
            link="/university/teams",
        ))

    db.commit()
    db.refresh(collab)
    return _serialize_collab(collab)


@router.patch("/collaborations/{collab_id}/review")
def review_collaboration(
    collab_id: int,
    payload: CollaborationReview,
    current_user: User = Depends(require_roles([UserRole.UNIVERSITY])),
    db: Session = Depends(get_db),
):
    collab = db.query(IndustryCollaboration).filter(IndustryCollaboration.id == collab_id).first()
    if not collab:
        raise HTTPException(status_code=404, detail="Collaboration request not found.")
    if payload.status not in {"approved", "declined"}:
        raise HTTPException(status_code=400, detail="Invalid status.")

    collab.status = CollaborationStatus(payload.status)
    collab.university_notes = payload.university_notes.strip()

    db.add(Notification(
        user_id=collab.submitted_by_id,
        title=f"Collaboration {payload.status.title()}",
        message=f"Your support offer was {payload.status} by university management.",
        category="success" if payload.status == "approved" else "warning",
        link="/industry/collaborations",
    ))
    db.commit()
    db.refresh(collab)
    return _serialize_collab(collab)
