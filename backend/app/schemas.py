from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel, EmailStr, Field


# --- Auth ---
class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=4)
    role: Optional[str] = None


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str = Field(min_length=2, max_length=200)
    role: str  # student, citizen, industry (univ/gov accounts are institutional)
    phone: str = ""
    district: str = ""
    department: str = ""
    organization_name: str = ""
    designation: str = ""
    university_id: Optional[int] = None
    sector: str = ""
    bio: str = ""


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    phone: str = ""
    district: str = ""
    department: str = ""
    organization_name: str = ""
    designation: str = ""
    university_id: Optional[int] = None
    university_name: Optional[str] = None
    industry_id: Optional[int] = None
    industry_name: Optional[str] = None
    bio: str = ""
    is_sample: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Challenges ---
class ChallengeVerifyRequest(BaseModel):
    action: str  # approve, reject, request_info
    remarks: str = ""
    assigned_university_id: Optional[int] = None
    priority: Optional[str] = None


class ChallengeUniversityAction(BaseModel):
    action: str  # accept, reject
    remarks: str = ""


# --- Projects ---
class ProjectCreate(BaseModel):
    challenge_id: int
    title: str = Field(min_length=4, max_length=255)
    summary: str = Field(min_length=10)
    objectives: str = ""
    required_skills: List[str] = Field(default_factory=list)
    faculty_mentor_name: str = ""
    faculty_mentor_email: str = ""
    max_team_size: int = Field(default=5, ge=2, le=12)
    target_date: str = ""
    expected_impact: str = ""


class ProjectUpdate(BaseModel):
    status: Optional[str] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    faculty_mentor_name: Optional[str] = None
    faculty_mentor_email: Optional[str] = None
    beneficiaries_reached: Optional[int] = Field(default=None, ge=0)
    expected_impact: Optional[str] = None
    target_date: Optional[str] = None


class MilestoneUpdate(BaseModel):
    status: str  # pending, in_progress, completed


class MilestoneCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = ""
    due_date: str = ""


class ApplicationCreate(BaseModel):
    statement: str = Field(min_length=10)
    skills: str = ""
    team_id: Optional[int] = None


class SubmissionCreate(BaseModel):
    submission_type: str  # proposal, progress_update, final_solution
    title: str = Field(min_length=3, max_length=255)
    summary: str = Field(min_length=10)
    document_url: str = ""
    team_id: Optional[int] = None


class SubmissionReview(BaseModel):
    status: str  # reviewed, approved, revision_requested
    feedback: str = ""


# --- Teams ---
class TeamCreate(BaseModel):
    project_id: int
    name: str = Field(min_length=3, max_length=200)
    description: str = ""


class TeamJoinRequest(BaseModel):
    invite_code: str = Field(min_length=4, max_length=20)
    role_title: str = "Member"


class TeamInviteRequest(BaseModel):
    email: EmailStr


class TeamReviewRequest(BaseModel):
    status: str  # approved, revision_requested
    faculty_notes: str = ""


class TeamMessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=2000)
    message_type: str = "chat"


# --- Industry ---
class IndustryProfileUpdate(BaseModel):
    sector: Optional[str] = None
    headquarters: Optional[str] = None
    website: Optional[str] = None
    contact_email: Optional[str] = None
    description: Optional[str] = None
    focus_areas: Optional[List[str]] = None
    support_capabilities: Optional[List[str]] = None
    csr_budget_inr: Optional[int] = Field(default=None, ge=0)


class CollaborationCreate(BaseModel):
    project_id: int
    support_types: List[str] = Field(min_length=1)
    funding_amount_inr: int = Field(default=0, ge=0)
    proposal_message: str = Field(min_length=10)
    resources_offered: str = ""


class CollaborationReview(BaseModel):
    status: str  # approved, declined
    university_notes: str = ""


# --- AI ---
class AIAnalyzeRequest(BaseModel):
    title: str = ""
    description: str = ""
    category: str = ""
    district: str = ""
    affected_population: int = 500
    exclude_challenge_id: Optional[int] = None
