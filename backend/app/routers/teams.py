import random
import string
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import (
    Notification,
    Project,
    Team,
    TeamMember,
    TeamMessage,
    TeamStatus,
    User,
    UserRole,
)
from app.schemas import (
    TeamCreate,
    TeamInviteRequest,
    TeamJoinRequest,
    TeamMessageCreate,
    TeamReviewRequest,
)
from app.security import get_current_user, require_roles

router = APIRouter(prefix="/api/teams", tags=["Teams"])


def _generate_invite_code(db: Session) -> str:
    while True:
        code = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
        if not db.query(Team).filter(Team.invite_code == code).first():
            return code


def _serialize_team(t: Team) -> dict:
    return {
        "id": t.id,
        "name": t.name,
        "project_id": t.project_id,
        "project_code": t.project.code if t.project else "",
        "project_title": t.project.title if t.project else "",
        "leader_id": t.leader_id,
        "leader_name": t.leader.full_name if t.leader else "",
        "invite_code": t.invite_code,
        "description": t.description or "",
        "status": t.status.value,
        "faculty_notes": t.faculty_notes or "",
        "created_at": t.created_at.isoformat() if t.created_at else None,
        "members": [
            {
                "id": m.id,
                "user_id": m.user_id,
                "full_name": m.user.full_name if m.user else "",
                "email": m.user.email if m.user else "",
                "role_title": m.role_title,
                "department": m.user.department if m.user else "",
            }
            for m in (t.members or [])
        ],
        "messages": [
            {
                "id": msg.id,
                "sender_id": msg.sender_id,
                "sender_name": msg.sender.full_name if msg.sender else "",
                "sender_role": msg.sender.role.value if msg.sender else "",
                "content": msg.content,
                "message_type": msg.message_type,
                "created_at": msg.created_at.isoformat() if msg.created_at else None,
            }
            for msg in sorted(t.messages or [], key=lambda x: x.created_at)
        ],
    }


@router.get("")
def list_teams(
    mine: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Team).options(
        joinedload(Team.project),
        joinedload(Team.leader),
        joinedload(Team.members).joinedload(TeamMember.user),
        joinedload(Team.messages).joinedload(TeamMessage.sender),
    )
    if mine or current_user.role == UserRole.STUDENT:
        member_team_ids = [
            row[0] for row in db.query(TeamMember.team_id)
            .filter(TeamMember.user_id == current_user.id)
            .all()
        ]
        if mine:
            query = query.filter(Team.id.in_(member_team_ids))
    teams = query.order_by(Team.created_at.desc()).all()
    return [_serialize_team(t) for t in teams]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_team(
    payload: TeamCreate,
    current_user: User = Depends(require_roles([UserRole.STUDENT])),
    db: Session = Depends(get_db),
):
    proj = db.query(Project).filter(Project.id == payload.project_id).first()
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found.")

    team = Team(
        name=payload.name.strip(),
        project_id=proj.id,
        leader_id=current_user.id,
        invite_code=_generate_invite_code(db),
        description=payload.description.strip(),
        status=TeamStatus.PENDING,
    )
    db.add(team)
    db.flush()

    db.add(TeamMember(
        team_id=team.id,
        user_id=current_user.id,
        role_title="Team Lead",
    ))
    db.add(TeamMessage(
        team_id=team.id,
        sender_id=current_user.id,
        content=f"Team '{team.name}' created for {proj.code}. Share invite code {team.invite_code} with classmates.",
        message_type="system",
    ))
    db.commit()
    db.refresh(team)
    return _serialize_team(team)


@router.post("/join")
def join_team(
    payload: TeamJoinRequest,
    current_user: User = Depends(require_roles([UserRole.STUDENT])),
    db: Session = Depends(get_db),
):
    code = payload.invite_code.strip().upper()
    team = db.query(Team).options(joinedload(Team.members), joinedload(Team.project)).filter(Team.invite_code == code).first()
    if not team:
        raise HTTPException(status_code=404, detail="No team found with that invite code.")

    already = any(m.user_id == current_user.id for m in team.members)
    if already:
        raise HTTPException(status_code=409, detail="You are already a member of this team.")
    if team.project and len(team.members) >= team.project.max_team_size:
        raise HTTPException(status_code=400, detail="This team has reached its maximum size.")

    db.add(TeamMember(
        team_id=team.id,
        user_id=current_user.id,
        role_title=payload.role_title.strip() or "Member",
    ))
    db.add(TeamMessage(
        team_id=team.id,
        sender_id=current_user.id,
        content=f"{current_user.full_name} joined the team.",
        message_type="system",
    ))
    db.commit()
    db.refresh(team)
    return _serialize_team(team)


@router.post("/{team_id}/invite")
def invite_member(
    team_id: int,
    payload: TeamInviteRequest,
    current_user: User = Depends(require_roles([UserRole.STUDENT])),
    db: Session = Depends(get_db),
):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found.")

    invitee = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if invitee:
        db.add(Notification(
            user_id=invitee.id,
            title=f"Team Invitation: {team.name}",
            message=f"{current_user.full_name} invited you to join '{team.name}'. Use invite code: {team.invite_code}",
            category="action",
            link="/student/teams",
        ))
        db.commit()
        return {"message": f"Invitation sent to {invitee.full_name} with code {team.invite_code}.", "invite_code": team.invite_code}

    return {"message": f"No registered user found for {payload.email}. Share invite code {team.invite_code} so they can register and join.", "invite_code": team.invite_code}


@router.post("/{team_id}/messages", status_code=status.HTTP_201_CREATED)
def post_team_message(
    team_id: int,
    payload: TeamMessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found.")

    msg = TeamMessage(
        team_id=team.id,
        sender_id=current_user.id,
        content=payload.content.strip(),
        message_type=payload.message_type if payload.message_type in {"chat", "update"} else "chat",
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return {
        "id": msg.id,
        "sender_id": msg.sender_id,
        "sender_name": current_user.full_name,
        "sender_role": current_user.role.value,
        "content": msg.content,
        "message_type": msg.message_type,
        "created_at": msg.created_at.isoformat(),
    }


@router.patch("/{team_id}/review")
def review_team(
    team_id: int,
    payload: TeamReviewRequest,
    current_user: User = Depends(require_roles([UserRole.UNIVERSITY])),
    db: Session = Depends(get_db),
):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found.")
    if payload.status not in {"approved", "revision_requested"}:
        raise HTTPException(status_code=400, detail="Invalid review status.")

    team.status = TeamStatus(payload.status)
    team.faculty_notes = payload.faculty_notes.strip()
    db.add(Notification(
        user_id=team.leader_id,
        title=f"Team Status: {payload.status.replace('_', ' ').title()}",
        message=f"Team '{team.name}' review note: {team.faculty_notes or 'Updated by university faculty.'}",
        category="success" if payload.status == "approved" else "warning",
        link="/student/teams",
    ))
    db.commit()
    return {"id": team.id, "status": team.status.value, "faculty_notes": team.faculty_notes}
