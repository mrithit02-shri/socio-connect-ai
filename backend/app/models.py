import enum
from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class UserRole(str, enum.Enum):
    STUDENT = "student"
    CITIZEN = "citizen"
    INDUSTRY = "industry"
    UNIVERSITY = "university"
    GOVERNMENT = "government"


class ChallengeStatus(str, enum.Enum):
    SUBMITTED = "submitted"
    INFO_REQUESTED = "info_requested"
    VERIFIED = "verified"
    REJECTED_GOV = "rejected_gov"
    ASSIGNED_UNIV = "assigned_univ"
    ACCEPTED_UNIV = "accepted_univ"
    REJECTED_UNIV = "rejected_univ"
    PROJECT_ACTIVE = "project_active"
    COMPLETED = "completed"


class PriorityLevel(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class ProjectStatus(str, enum.Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    PROTOTYPE = "prototype"
    UNDER_REVIEW = "under_review"
    COMPLETED = "completed"


class TeamStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REVISION_REQUESTED = "revision_requested"


class CollaborationStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    DECLINED = "declined"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(200), nullable=False)
    role = Column(Enum(UserRole), nullable=False, index=True)
    phone = Column(String(50), default="")
    district = Column(String(120), default="")
    department = Column(String(150), default="")
    organization_name = Column(String(200), default="")
    designation = Column(String(150), default="")
    university_id = Column(Integer, ForeignKey("universities.id"), nullable=True)
    industry_id = Column(Integer, ForeignKey("industries.id"), nullable=True)
    bio = Column(Text, default="")
    is_active = Column(Boolean, default=True, nullable=False)
    is_sample = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    university = relationship("University", back_populates="members")
    industry = relationship("Industry", back_populates="members")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")


class University(Base):
    __tablename__ = "universities"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)
    code = Column(String(40), unique=True, nullable=False)
    district = Column(String(120), nullable=False, index=True)
    city = Column(String(120), nullable=False)
    accreditation = Column(String(120), default="NAAC A+")
    expertise_areas = Column(JSON, default=list)  # list[str]
    faculty_count = Column(Integer, default=0)
    active_labs = Column(Integer, default=0)
    max_concurrent_projects = Column(Integer, default=12)
    contact_email = Column(String(255), default="")
    website = Column(String(255), default="")
    is_sample = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    members = relationship("User", back_populates="university")
    projects = relationship("Project", back_populates="university")


class Industry(Base):
    __tablename__ = "industries"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)
    sector = Column(String(150), nullable=False)
    headquarters = Column(String(150), nullable=False)
    website = Column(String(255), default="")
    contact_email = Column(String(255), default="")
    description = Column(Text, default="")
    focus_areas = Column(JSON, default=list)  # list[str]
    support_capabilities = Column(JSON, default=list)  # mentorship, funding, equipment, technical_support
    csr_budget_inr = Column(Integer, default=0)
    verified = Column(Boolean, default=True, nullable=False)
    is_sample = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    members = relationship("User", back_populates="industry")
    collaborations = relationship("IndustryCollaboration", back_populates="industry")


class Challenge(Base):
    __tablename__ = "challenges"

    id = Column(Integer, primary_key=True, index=True)
    reference_code = Column(String(40), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(120), nullable=False, index=True)
    district = Column(String(120), nullable=False, index=True)
    location = Column(String(255), nullable=False)
    affected_population = Column(Integer, default=500)
    citizen_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    status = Column(Enum(ChallengeStatus), default=ChallengeStatus.SUBMITTED, nullable=False, index=True)
    priority = Column(Enum(PriorityLevel), default=PriorityLevel.MEDIUM, nullable=False)

    # Genuine NLP / TF-IDF computed metadata
    ai_suggested_category = Column(String(120), default="")
    ai_category_confidence = Column(Float, default=0.0)
    ai_priority_score = Column(Float, default=0.0)
    ai_priority_level = Column(String(40), default="medium")
    ai_priority_reasons = Column(JSON, default=list)
    ai_duplicate_matches = Column(JSON, default=list)
    ai_matched_universities = Column(JSON, default=list)

    # Government review
    gov_reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    gov_remarks = Column(Text, default="")
    gov_reviewed_at = Column(DateTime(timezone=True), nullable=True)

    # University assignment & review
    assigned_university_id = Column(Integer, ForeignKey("universities.id"), nullable=True)
    univ_reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    univ_remarks = Column(Text, default="")
    univ_reviewed_at = Column(DateTime(timezone=True), nullable=True)

    is_sample = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    citizen = relationship("User", foreign_keys=[citizen_id])
    gov_reviewer = relationship("User", foreign_keys=[gov_reviewer_id])
    univ_reviewer = relationship("User", foreign_keys=[univ_reviewer_id])
    assigned_university = relationship("University", foreign_keys=[assigned_university_id])
    attachments = relationship("ChallengeAttachment", back_populates="challenge", cascade="all, delete-orphan")
    project = relationship("Project", back_populates="challenge", uselist=False)


class ChallengeAttachment(Base):
    __tablename__ = "challenge_attachments"

    id = Column(Integer, primary_key=True, index=True)
    challenge_id = Column(Integer, ForeignKey("challenges.id", ondelete="CASCADE"), nullable=False, index=True)
    original_filename = Column(String(255), nullable=False)
    stored_filename = Column(String(255), nullable=False)
    file_type = Column(String(40), nullable=False)  # photo, video, document
    mime_type = Column(String(120), default="application/octet-stream")
    file_size = Column(Integer, default=0)
    uploaded_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    challenge = relationship("Challenge", back_populates="attachments")


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(40), unique=True, index=True, nullable=False)
    challenge_id = Column(Integer, ForeignKey("challenges.id"), unique=True, nullable=False)
    university_id = Column(Integer, ForeignKey("universities.id"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    summary = Column(Text, nullable=False)
    objectives = Column(Text, default="")
    category = Column(String(120), nullable=False, index=True)
    district = Column(String(120), nullable=False, index=True)
    required_skills = Column(JSON, default=list)
    faculty_mentor_name = Column(String(200), default="")
    faculty_mentor_email = Column(String(255), default="")
    max_team_size = Column(Integer, default=5)
    status = Column(Enum(ProjectStatus), default=ProjectStatus.OPEN, nullable=False, index=True)
    progress_percent = Column(Integer, default=15, nullable=False)
    target_date = Column(String(40), default="")
    expected_impact = Column(Text, default="")
    beneficiaries_reached = Column(Integer, default=0)
    is_sample = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    challenge = relationship("Challenge", back_populates="project")
    university = relationship("University", back_populates="projects")
    milestones = relationship("ProjectMilestone", back_populates="project", cascade="all, delete-orphan")
    teams = relationship("Team", back_populates="project", cascade="all, delete-orphan")
    applications = relationship("ProjectApplication", back_populates="project", cascade="all, delete-orphan")
    collaborations = relationship("IndustryCollaboration", back_populates="project", cascade="all, delete-orphan")
    submissions = relationship("ProjectSubmission", back_populates="project", cascade="all, delete-orphan")


class ProjectMilestone(Base):
    __tablename__ = "project_milestones"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, default="")
    due_date = Column(String(40), default="")
    status = Column(String(40), default="pending")  # pending, in_progress, completed
    order_index = Column(Integer, default=0)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    project = relationship("Project", back_populates="milestones")


class Team(Base):
    __tablename__ = "teams"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    leader_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    invite_code = Column(String(20), unique=True, index=True, nullable=False)
    description = Column(Text, default="")
    status = Column(Enum(TeamStatus), default=TeamStatus.PENDING, nullable=False)
    faculty_notes = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    project = relationship("Project", back_populates="teams")
    leader = relationship("User", foreign_keys=[leader_id])
    members = relationship("TeamMember", back_populates="team", cascade="all, delete-orphan")
    messages = relationship("TeamMessage", back_populates="team", cascade="all, delete-orphan")
    submissions = relationship("ProjectSubmission", back_populates="team")


class TeamMember(Base):
    __tablename__ = "team_members"
    __table_args__ = (UniqueConstraint("team_id", "user_id", name="uq_team_user"),)

    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(Integer, ForeignKey("teams.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    role_title = Column(String(100), default="Member")
    joined_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    team = relationship("Team", back_populates="members")
    user = relationship("User")


class TeamMessage(Base):
    __tablename__ = "team_messages"

    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(Integer, ForeignKey("teams.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    content = Column(Text, nullable=False)
    message_type = Column(String(30), default="chat")  # chat, update, system
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    team = relationship("Team", back_populates="messages")
    sender = relationship("User")


class ProjectApplication(Base):
    __tablename__ = "project_applications"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    team_id = Column(Integer, ForeignKey("teams.id"), nullable=True)
    statement = Column(Text, nullable=False)
    skills = Column(String(300), default="")
    status = Column(String(40), default="pending", nullable=False)  # pending, accepted, rejected
    reviewer_notes = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    project = relationship("Project", back_populates="applications")
    student = relationship("User")
    team = relationship("Team")


class ProjectSubmission(Base):
    __tablename__ = "project_submissions"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    team_id = Column(Integer, ForeignKey("teams.id"), nullable=True)
    submitted_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    submission_type = Column(String(40), nullable=False)  # proposal, progress_update, final_solution
    title = Column(String(255), nullable=False)
    summary = Column(Text, nullable=False)
    document_url = Column(String(500), default="")
    stored_filename = Column(String(255), default="")
    status = Column(String(40), default="submitted")  # submitted, reviewed, approved, revision_requested
    feedback = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    project = relationship("Project", back_populates="submissions")
    team = relationship("Team", back_populates="submissions")
    submitted_by = relationship("User")


class IndustryCollaboration(Base):
    __tablename__ = "industry_collaborations"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    industry_id = Column(Integer, ForeignKey("industries.id"), nullable=False, index=True)
    submitted_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    support_types = Column(JSON, default=list)  # mentorship, funding, equipment, technical_support
    funding_amount_inr = Column(Integer, default=0)
    proposal_message = Column(Text, nullable=False)
    resources_offered = Column(Text, default="")
    status = Column(Enum(CollaborationStatus), default=CollaborationStatus.PENDING, nullable=False)
    university_notes = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    project = relationship("Project", back_populates="collaborations")
    industry = relationship("Industry", back_populates="collaborations")
    submitted_by = relationship("User")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    category = Column(String(50), default="info")  # info, success, warning, action
    link = Column(String(255), default="")
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="notifications")
