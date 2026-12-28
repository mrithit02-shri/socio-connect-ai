from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.ai_engine import (
    categorize_challenge,
    detect_duplicates,
    match_universities,
    recommend_priority,
)
from app.database import get_db
from app.models import Challenge, Project, University
from app.schemas import AIAnalyzeRequest
from app.security import get_current_user

router = APIRouter(prefix="/api/ai", tags=["AI Analysis Engine"])


@router.post("/analyze")
def analyze_challenge(
    payload: AIAnalyzeRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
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

    cat_result = categorize_challenge(payload.title, payload.description)
    chosen_category = payload.category.strip() or cat_result["suggested_category"]

    duplicates = detect_duplicates(
        payload.title,
        payload.description,
        existing_dicts,
        threshold=0.20,
        exclude_id=payload.exclude_challenge_id,
    )

    district_same = sum(
        1 for e in existing
        if (payload.exclude_challenge_id is None or e.id != payload.exclude_challenge_id)
        and e.district.lower() == payload.district.strip().lower()
        and e.category.lower() == chosen_category.lower()
    )

    prio_result = recommend_priority(
        payload.title,
        payload.description,
        affected_population=max(1, payload.affected_population),
        district_similar_count=district_same,
        duplicate_matches_count=len(duplicates),
    )

    unis = db.query(University).all()
    projects = db.query(Project).all()
    uni_dicts = []
    for u in unis:
        u_projs = [p for p in projects if p.university_id == u.id]
        uni_dicts.append({
            "id": u.id,
            "name": u.name,
            "code": u.code,
            "district": u.district,
            "city": u.city,
            "expertise_areas": u.expertise_areas or [],
            "active_labs": u.active_labs,
            "max_concurrent_projects": u.max_concurrent_projects,
            "category_project_count": sum(1 for p in u_projs if p.category.lower() == chosen_category.lower()),
            "active_project_count": sum(1 for p in u_projs if p.status.value != "completed"),
        })

    uni_matches = match_universities(
        payload.title,
        payload.description,
        chosen_category,
        payload.district.strip(),
        uni_dicts,
    )

    return {
        "engine": "Local NLP/TF-IDF Scoring Engine (real-time computation over live database)",
        "categorization": cat_result,
        "duplicates": duplicates,
        "priority": prio_result,
        "university_matches": uni_matches,
    }
