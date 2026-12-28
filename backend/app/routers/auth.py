from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Industry, University, User, UserRole
from app.schemas import AuthResponse, LoginRequest, RegisterRequest, UserOut
from app.security import create_access_token, get_current_user, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def serialize_user(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role.value,
        phone=user.phone or "",
        district=user.district or "",
        department=user.department or "",
        organization_name=user.organization_name or "",
        designation=user.designation or "",
        university_id=user.university_id,
        university_name=user.university.name if user.university else None,
        industry_id=user.industry_id,
        industry_name=user.industry.name if user.industry else None,
        bio=user.bio or "",
        is_sample=user.is_sample,
        created_at=user.created_at,
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated.",
        )
    if payload.role and user.role.value != payload.role.lower():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This account belongs to the '{user.role.value}' portal. Please sign in through the correct role portal.",
        )
    token = create_access_token(user)
    return AuthResponse(access_token=token, user=serialize_user(user))


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    role_str = payload.role.lower().strip()
    if role_str not in {UserRole.STUDENT.value, UserRole.CITIZEN.value, UserRole.INDUSTRY.value}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Self-registration is available for Student, Citizen, and Industry accounts. University and Government accounts are institutionally provisioned.",
        )
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    role_enum = UserRole(role_str)
    university_id = payload.university_id
    industry_id = None
    org_name = payload.organization_name.strip()

    if role_enum == UserRole.STUDENT and university_id:
        uni = db.query(University).filter(University.id == university_id).first()
        if uni:
            org_name = org_name or uni.name
        else:
            university_id = None

    if role_enum == UserRole.INDUSTRY:
        ind_name = org_name or f"{payload.full_name.strip()} Enterprises"
        existing_ind = db.query(Industry).filter(Industry.name == ind_name).first()
        if existing_ind:
            industry_id = existing_ind.id
        else:
            new_ind = Industry(
                name=ind_name,
                sector=payload.sector.strip() or "Technology & Social Impact",
                headquarters=payload.district.strip() or "Chennai",
                contact_email=email,
                description=payload.bio.strip() or "Registered industry partner collaborating on societal innovation projects.",
                focus_areas=["Clean Energy & Environment", "Education & Skill Development"],
                support_capabilities=["mentorship", "technical_support"],
                csr_budget_inr=0,
                verified=True,
                is_sample=False,
            )
            db.add(new_ind)
            db.flush()
            industry_id = new_ind.id
        org_name = ind_name

    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        role=role_enum,
        phone=payload.phone.strip(),
        district=payload.district.strip() or "Chennai",
        department=payload.department.strip(),
        organization_name=org_name,
        designation=payload.designation.strip() or role_str.title(),
        university_id=university_id,
        industry_id=industry_id,
        bio=payload.bio.strip(),
        is_sample=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user)
    return AuthResponse(access_token=token, user=serialize_user(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return serialize_user(current_user)


@router.get("/demo-accounts")
def demo_accounts():
    """Public list of clearly labeled sample evaluation accounts."""
    return {
        "note": "Sample evaluation accounts only. Change credentials before production deployment.",
        "password": "Password@123",
        "accounts": [
            {"role": "student", "label": "Student Portal", "email": "student@portal.gov.in", "name": "Ananya Krishnan"},
            {"role": "citizen", "label": "Public / Society Portal", "email": "citizen@portal.gov.in", "name": "Ramesh Venkat"},
            {"role": "industry", "label": "Industry Portal", "email": "industry@portal.gov.in", "name": "Vikramaditya Rao"},
            {"role": "university", "label": "University Management", "email": "university@portal.gov.in", "name": "Dr. Senthil Kumar"},
            {"role": "government", "label": "Government Portal", "email": "government@portal.gov.in", "name": "IAS Rajeshwari Iyer"},
        ],
    }


@router.get("/universities-list")
def list_universities_public(db: Session = Depends(get_db)):
    unis = db.query(University).order_by(University.name.asc()).all()
    return [
        {
            "id": u.id,
            "name": u.name,
            "code": u.code,
            "district": u.district,
            "city": u.city,
            "accreditation": u.accreditation,
            "expertise_areas": u.expertise_areas or [],
            "faculty_count": u.faculty_count,
            "active_labs": u.active_labs,
        }
        for u in unis
    ]
