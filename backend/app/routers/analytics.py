from collections import Counter
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db, get_db_dialect
from app.models import (
    Challenge,
    Industry,
    IndustryCollaboration,
    Project,
    Team,
    University,
    User,
    UserRole,
)
from app.security import get_current_user

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/overview")
def platform_overview(db: Session = Depends(get_db)):
    """Public landing metrics computed live from the database."""
    challenges = db.query(Challenge).all()
    projects = db.query(Project).all()
    unis = db.query(University).all()
    industries = db.query(Industry).all()
    students = db.query(User).filter(User.role == UserRole.STUDENT).count()
    collabs = db.query(IndustryCollaboration).all()

    approved_funding = sum(c.funding_amount_inr for c in collabs if c.status.value == "approved")
    beneficiaries = sum(p.beneficiaries_reached for p in projects)

    return {
        "total_challenges": len(challenges),
        "active_projects": len(projects),
        "partner_universities": len(unis),
        "industry_partners": len(industries),
        "registered_students": students,
        "approved_funding_inr": approved_funding,
        "beneficiaries_reached": beneficiaries,
        "database_dialect": get_db_dialect(),
        "data_label": "Sample Demonstration Data",
    }


@router.get("/government")
def government_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    challenges = db.query(Challenge).all()
    projects = db.query(Project).all()
    unis = db.query(University).all()
    industries = db.query(Industry).all()
    teams = db.query(Team).all()
    collabs = db.query(IndustryCollaboration).all()

    district_counter = Counter(c.district for c in challenges)
    category_counter = Counter(c.category for c in challenges)
    status_counter = Counter(c.status.value for c in challenges)
    priority_counter = Counter(c.priority.value for c in challenges)

    district_stats = []
    for dist, count in sorted(district_counter.items(), key=lambda x: x[1], reverse=True):
        dist_challenges = [c for c in challenges if c.district == dist]
        dist_projects = [p for p in projects if p.district == dist]
        district_stats.append({
            "district": dist,
            "challenges": count,
            "verified": sum(1 for c in dist_challenges if c.status.value not in {"submitted", "rejected_gov", "info_requested"}),
            "active_projects": len(dist_projects),
            "affected_population": sum(c.affected_population for c in dist_challenges),
            "avg_progress": round(sum(p.progress_percent for p in dist_projects) / len(dist_projects), 1) if dist_projects else 0,
        })

    university_monitoring = []
    for u in unis:
        u_projs = [p for p in projects if p.university_id == u.id]
        u_teams = [t for t in teams if any(p.id == t.project_id for p in u_projs)]
        u_funding = sum(
            c.funding_amount_inr for c in collabs
            if c.status.value == "approved" and any(p.id == c.project_id for p in u_projs)
        )
        university_monitoring.append({
            "id": u.id,
            "name": u.name,
            "code": u.code,
            "district": u.district,
            "accreditation": u.accreditation,
            "expertise_areas": u.expertise_areas or [],
            "active_labs": u.active_labs,
            "active_projects": len(u_projs),
            "team_count": len(u_teams),
            "avg_progress": round(sum(p.progress_percent for p in u_projs) / len(u_projs), 1) if u_projs else 0,
            "funding_inr": u_funding,
            "max_capacity": u.max_concurrent_projects,
        })

    industry_monitoring = []
    for ind in industries:
        i_collabs = [c for c in collabs if c.industry_id == ind.id]
        industry_monitoring.append({
            "id": ind.id,
            "name": ind.name,
            "sector": ind.sector,
            "headquarters": ind.headquarters,
            "focus_areas": ind.focus_areas or [],
            "support_capabilities": ind.support_capabilities or [],
            "csr_budget_inr": ind.csr_budget_inr,
            "active_collaborations": sum(1 for c in i_collabs if c.status.value == "approved"),
            "pending_offers": sum(1 for c in i_collabs if c.status.value == "pending"),
            "committed_funding_inr": sum(c.funding_amount_inr for c in i_collabs if c.status.value == "approved"),
        })

    avg_progress = round(sum(p.progress_percent for p in projects) / len(projects), 1) if projects else 0
    total_beneficiaries = sum(p.beneficiaries_reached for p in projects)
    total_affected = sum(c.affected_population for c in challenges)
    total_funding = sum(c.funding_amount_inr for c in collabs if c.status.value == "approved")

    return {
        "kpis": {
            "total_challenges": len(challenges),
            "pending_verification": sum(1 for c in challenges if c.status.value == "submitted"),
            "verified_challenges": sum(1 for c in challenges if c.status.value not in {"submitted", "rejected_gov", "info_requested"}),
            "active_projects": len(projects),
            "avg_progress": avg_progress,
            "total_funding_inr": total_funding,
            "beneficiaries_reached": total_beneficiaries,
            "target_population": total_affected,
            "universities_count": len(unis),
            "industries_count": len(industries),
        },
        "by_district": district_stats,
        "by_category": [{"name": k, "value": v} for k, v in category_counter.most_common()],
        "by_status": [{"name": k.replace("_", " ").title(), "value": v} for k, v in status_counter.items()],
        "by_priority": [{"name": k.title(), "value": v} for k, v in priority_counter.items()],
        "universities": university_monitoring,
        "industries": industry_monitoring,
        "impact_summary": [
            {"stage": "Submitted", "count": len(challenges)},
            {"stage": "Verified", "count": sum(1 for c in challenges if c.status.value not in {"submitted", "rejected_gov", "info_requested"})},
            {"stage": "Assigned", "count": sum(1 for c in challenges if c.assigned_university_id is not None)},
            {"stage": "Active Projects", "count": len(projects)},
            {"stage": "Industry Backed", "count": len({c.project_id for c in collabs if c.status.value == "approved"})},
        ],
    }
