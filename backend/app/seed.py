"""
Seed script for realistic, clearly-labeled sample data.
All demo credentials use simple documented passwords for evaluation.
"""

from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.ai_engine import (
    categorize_challenge,
    detect_duplicates,
    match_universities,
    recommend_priority,
)
from app.models import (
    Challenge,
    ChallengeStatus,
    CollaborationStatus,
    Industry,
    IndustryCollaboration,
    Notification,
    PriorityLevel,
    Project,
    ProjectApplication,
    ProjectMilestone,
    ProjectStatus,
    ProjectSubmission,
    Team,
    TeamMember,
    TeamMessage,
    TeamStatus,
    University,
    User,
    UserRole,
)
from app.security import hash_password

DEMO_PASSWORD = "Password@123"


def run_seed(db: Session) -> None:
    if db.query(User).first() is not None:
        return

    now = datetime.now(timezone.utc)
    pw_hash = hash_password(DEMO_PASSWORD)

    # 1. Universities
    universities = [
        University(
            name="Anna State Institute of Technology",
            code="ASIT-CHN",
            district="Chennai",
            city="Chennai",
            accreditation="NAAC A++",
            expertise_areas=[
                "Water & Sanitation", "Clean Energy & Environment",
                "Urban Mobility & Infrastructure", "IoT Sensors", "Hydrology",
            ],
            faculty_count=340,
            active_labs=28,
            max_concurrent_projects=14,
            contact_email="innovation@asit.edu.in",
            website="https://asit.example.edu.in",
            is_sample=True,
        ),
        University(
            name="Coimbatore Engineering & Civic University",
            code="CECU-CBE",
            district="Coimbatore",
            city="Coimbatore",
            accreditation="NAAC A+",
            expertise_areas=[
                "Agriculture & Rural Livelihood", "Clean Energy & Environment",
                "Embedded Systems", "Solar Microgrids", "Precision Irrigation",
            ],
            faculty_count=260,
            active_labs=22,
            max_concurrent_projects=12,
            contact_email="research@cecu.edu.in",
            website="https://cecu.example.edu.in",
            is_sample=True,
        ),
        University(
            name="Madurai Institute of Health & Public Systems",
            code="MIHPS-MDU",
            district="Madurai",
            city="Madurai",
            accreditation="NAAC A+",
            expertise_areas=[
                "Healthcare & Public Health", "Governance & Public Safety",
                "Telemedicine", "Epidemiology", "Community Outreach",
            ],
            faculty_count=195,
            active_labs=16,
            max_concurrent_projects=10,
            contact_email="dean.rd@mihps.edu.in",
            website="https://mihps.example.edu.in",
            is_sample=True,
        ),
        University(
            name="Trichy Digital Learning & Governance College",
            code="TDLGC-TRY",
            district="Tiruchirappalli",
            city="Tiruchirappalli",
            accreditation="NAAC A",
            expertise_areas=[
                "Education & Skill Development", "Governance & Public Safety",
                "Water & Sanitation", "Data Analytics", "Assistive Technology",
            ],
            faculty_count=170,
            active_labs=14,
            max_concurrent_projects=10,
            contact_email="projects@tdlgc.edu.in",
            website="https://tdlgc.example.edu.in",
            is_sample=True,
        ),
    ]
    db.add_all(universities)
    db.flush()

    # 2. Industries
    industries = [
        Industry(
            name="AquaGrid Civic Technologies Pvt. Ltd.",
            sector="Water Tech & Smart Infrastructure",
            headquarters="Chennai",
            website="https://aquagrid.example.com",
            contact_email="csr@aquagrid.example.com",
            description="Develops municipal water quality telemetry, acoustic leak detection, and low-cost rural filtration units.",
            focus_areas=["Water & Sanitation", "Urban Mobility & Infrastructure"],
            support_capabilities=["mentorship", "funding", "equipment", "technical_support"],
            csr_budget_inr=4500000,
            verified=True,
            is_sample=True,
        ),
        Industry(
            name="SunLeaf Agri-Energy Solutions",
            sector="Renewable Energy & AgriTech",
            headquarters="Coimbatore",
            website="https://sunleaf.example.com",
            contact_email="partners@sunleaf.example.com",
            description="Builds solar-powered cold storage, smart drip irrigation controllers, and village microgrids.",
            focus_areas=["Agriculture & Rural Livelihood", "Clean Energy & Environment"],
            support_capabilities=["mentorship", "funding", "equipment"],
            csr_budget_inr=3800000,
            verified=True,
            is_sample=True,
        ),
        Industry(
            name="MedBridge Digital Foundation",
            sector="Healthcare & Civic AI",
            headquarters="Bengaluru",
            website="https://medbridge.example.com",
            contact_email="impact@medbridge.example.com",
            description="Supports primary health center digitization, diagnostic kits, and vernacular health apps for rural districts.",
            focus_areas=["Healthcare & Public Health", "Education & Skill Development"],
            support_capabilities=["mentorship", "technical_support", "funding"],
            csr_budget_inr=5200000,
            verified=True,
            is_sample=True,
        ),
    ]
    db.add_all(industries)
    db.flush()

    # 3. Users across all 5 roles
    student_1 = User(
        email="student@portal.gov.in",
        password_hash=pw_hash,
        full_name="Ananya Krishnan",
        role=UserRole.STUDENT,
        phone="+91-98400-11223",
        district="Chennai",
        department="Computer Science & Engineering",
        organization_name=universities[0].name,
        designation="Final Year B.E. Student",
        university_id=universities[0].id,
        bio="Passionate about IoT water telemetry, civic data platforms, and accessible web tools.",
        is_sample=True,
    )
    student_2 = User(
        email="karthik.student@portal.gov.in",
        password_hash=pw_hash,
        full_name="Karthik Subramanian",
        role=UserRole.STUDENT,
        phone="+91-98400-44556",
        district="Coimbatore",
        department="Electrical & Electronics Engineering",
        organization_name=universities[1].name,
        designation="M.Tech Renewable Energy Scholar",
        university_id=universities[1].id,
        bio="Focused on solar microgrids and smart agricultural automation.",
        is_sample=True,
    )
    student_3 = User(
        email="meera.student@portal.gov.in",
        password_hash=pw_hash,
        full_name="Meera Narayanan",
        role=UserRole.STUDENT,
        phone="+91-98400-77889",
        district="Chennai",
        department="Civil & Environmental Engineering",
        organization_name=universities[0].name,
        designation="B.Tech Student",
        university_id=universities[0].id,
        bio="Working on urban drainage modeling and water purification systems.",
        is_sample=True,
    )
    citizen_1 = User(
        email="citizen@portal.gov.in",
        password_hash=pw_hash,
        full_name="Ramesh Venkat",
        role=UserRole.CITIZEN,
        phone="+91-94440-10021",
        district="Chennai",
        organization_name="Adyar Residents Welfare Association",
        designation="Community Representative",
        bio="Long-time resident advocating for flood resilience and clean drinking water in South Chennai.",
        is_sample=True,
    )
    citizen_2 = User(
        email="lakshmi.citizen@portal.gov.in",
        password_hash=pw_hash,
        full_name="Lakshmi Devi",
        role=UserRole.CITIZEN,
        phone="+91-94440-20032",
        district="Madurai",
        organization_name="Melur Rural Women's Collective",
        designation="Self-Help Group Coordinator",
        bio="Raising rural healthcare, drinking water, and agricultural infrastructure concerns.",
        is_sample=True,
    )
    industry_1 = User(
        email="industry@portal.gov.in",
        password_hash=pw_hash,
        full_name="Vikramaditya Rao",
        role=UserRole.INDUSTRY,
        phone="+91-98450-33445",
        district="Chennai",
        organization_name=industries[0].name,
        designation="Head of Civic Innovation & CSR",
        industry_id=industries[0].id,
        bio="Leading industry-academia partnerships in smart water infrastructure.",
        is_sample=True,
    )
    industry_2 = User(
        email="priya.industry@portal.gov.in",
        password_hash=pw_hash,
        full_name="Priya Sundar",
        role=UserRole.INDUSTRY,
        phone="+91-98450-55667",
        district="Coimbatore",
        organization_name=industries[1].name,
        designation="Director of Agri-Energy Programs",
        industry_id=industries[1].id,
        bio="Funding and mentoring student-led rural clean energy prototypes.",
        is_sample=True,
    )
    univ_1 = User(
        email="university@portal.gov.in",
        password_hash=pw_hash,
        full_name="Dr. Senthil Kumar",
        role=UserRole.UNIVERSITY,
        phone="+91-94430-66778",
        district="Chennai",
        department="Office of Innovation & Industry Collaboration",
        organization_name=universities[0].name,
        designation="Dean - Societal Innovation",
        university_id=universities[0].id,
        bio="Coordinating multidisciplinary student teams with verified civic challenges.",
        is_sample=True,
    )
    univ_2 = User(
        email="cecu.university@portal.gov.in",
        password_hash=pw_hash,
        full_name="Dr. Kavitha Rajan",
        role=UserRole.UNIVERSITY,
        phone="+91-94430-88990",
        district="Coimbatore",
        department="Centre for Rural Technology",
        organization_name=universities[1].name,
        designation="Associate Dean - Research",
        university_id=universities[1].id,
        bio="Overseeing agricultural and solar innovation labs.",
        is_sample=True,
    )
    gov_1 = User(
        email="government@portal.gov.in",
        password_hash=pw_hash,
        full_name="IAS Rajeshwari Iyer",
        role=UserRole.GOVERNMENT,
        phone="+91-44-2567-8900",
        district="Chennai",
        department="State Innovation & Public Transformation Mission",
        organization_name="Government of Tamil Nadu (Sample)",
        designation="Additional Secretary & Mission Director",
        bio="Overseeing verification, university allocation, and district-level social impact monitoring.",
        is_sample=True,
    )

    db.add_all([
        student_1, student_2, student_3,
        citizen_1, citizen_2,
        industry_1, industry_2,
        univ_1, univ_2,
        gov_1,
    ])
    db.flush()

    # 4. Challenges (run real AI engine on each!)
    raw_challenges = [
        {
            "ref": "SIC-2026-1001",
            "title": "Drinking water pipeline contamination in Ward 42 after monsoon flooding",
            "description": "Residents in Ward 42 near Adyar canal report turbid, foul-smelling drinking water from municipal borewells and distribution pipelines after heavy rainfall. Sewage seepage into damaged joints poses severe public health risks including waterborne illness for over 8,500 households.",
            "category": "Water & Sanitation",
            "district": "Chennai",
            "location": "Ward 42, Adyar East, Chennai",
            "affected": 8500,
            "citizen": citizen_1,
            "status": ChallengeStatus.PROJECT_ACTIVE,
            "priority": PriorityLevel.CRITICAL,
            "univ": universities[0],
            "gov_remarks": "Verified via municipal water board sampling report. Assigned to ASIT Chennai for rapid sensor-based monitoring and filtration prototyping.",
            "univ_remarks": "Accepted by Environmental Engineering & IoT departments. Faculty mentor assigned.",
            "days_ago": 34,
        },
        {
            "ref": "SIC-2026-1002",
            "title": "Solar-powered cold storage shortage causing post-harvest tomato losses",
            "description": "Smallholder farmers in Pollachi and Kinathukadavu clusters lose nearly 28% of perishable vegetables due to lack of affordable village-level cold storage and erratic rural power supply during harvest peaks.",
            "category": "Agriculture & Rural Livelihood",
            "district": "Coimbatore",
            "location": "Kinathukadavu Block, Coimbatore",
            "affected": 3200,
            "citizen": citizen_2,
            "status": ChallengeStatus.PROJECT_ACTIVE,
            "priority": PriorityLevel.HIGH,
            "univ": universities[1],
            "gov_remarks": "Confirmed by district horticulture officer. Strong alignment with rural livelihood mission.",
            "univ_remarks": "Accepted under Centre for Rural Technology. Student team initiated thermal design.",
            "days_ago": 28,
        },
        {
            "ref": "SIC-2026-1003",
            "title": "Rural PHC maternal checkup delays and missing digital health records",
            "description": "Expectant mothers traveling to Melur primary health centers face long waiting queues and paper record losses across referrals. A lightweight vernacular telemedicine triage and appointment tracking workflow is urgently needed.",
            "category": "Healthcare & Public Health",
            "district": "Madurai",
            "location": "Melur Block PHC, Madurai",
            "affected": 5400,
            "citizen": citizen_2,
            "status": ChallengeStatus.ACCEPTED_UNIV,
            "priority": PriorityLevel.HIGH,
            "univ": universities[2],
            "gov_remarks": "Endorsed by district health office. Prioritized for rural maternal health KPI.",
            "univ_remarks": "Accepted by Public Systems Lab. Preparing project charter.",
            "days_ago": 19,
        },
        {
            "ref": "SIC-2026-1004",
            "title": "Unlit pedestrian crossings and frequent traffic accidents near school zones",
            "description": "Three government higher secondary schools along the Trichy–Srirangam arterial road lack functioning streetlights, zebra crossings, and speed warnings, leading to evening pedestrian accidents involving students.",
            "category": "Urban Mobility & Infrastructure",
            "district": "Tiruchirappalli",
            "location": "Srirangam Main Road, Tiruchirappalli",
            "affected": 4200,
            "citizen": citizen_1,
            "status": ChallengeStatus.ASSIGNED_UNIV,
            "priority": PriorityLevel.HIGH,
            "univ": universities[3],
            "gov_remarks": "Traffic police safety audit confirms 6 incidents in 12 months. Assigned for university review.",
            "univ_remarks": "",
            "days_ago": 12,
        },
        {
            "ref": "SIC-2026-1005",
            "title": "Plastic waste burning and illegal dumping near Pallikaranai wetland edge",
            "description": "Toxic smoke from unsegregated garbage burning along residential margins degrades air quality for elderly residents and children. Need low-cost waste segregation bins and community monitoring dashboard.",
            "category": "Clean Energy & Environment",
            "district": "Chennai",
            "location": "Pallikaranai Phase II, Chennai",
            "affected": 6800,
            "citizen": citizen_1,
            "status": ChallengeStatus.VERIFIED,
            "priority": PriorityLevel.HIGH,
            "univ": None,
            "gov_remarks": "Site photos validated by zonal officer. Ready for university allocation.",
            "univ_remarks": "",
            "days_ago": 8,
        },
        {
            "ref": "SIC-2026-1006",
            "title": "Digital classroom connectivity and lab equipment gaps in rural schools",
            "description": "Students in 12 panchayat union middle schools lack offline-capable science learning kits and computer lab training, widening the learning gap before secondary board exams.",
            "category": "Education & Skill Development",
            "district": "Salem",
            "location": "Attur Educational Block, Salem",
            "affected": 2900,
            "citizen": citizen_2,
            "status": ChallengeStatus.SUBMITTED,
            "priority": PriorityLevel.MEDIUM,
            "univ": None,
            "gov_remarks": "",
            "univ_remarks": "",
            "days_ago": 4,
        },
        {
            "ref": "SIC-2026-1007",
            "title": "Sewage overflow and foul drinking water in Ward 41 street pipelines",
            "description": "Frequent sewage leakage near Ward 41 pipeline junction causes contamination of household drinking water taps after rain, putting local residents and children at health risk.",
            "category": "Water & Sanitation",
            "district": "Chennai",
            "location": "Ward 41, Adyar West, Chennai",
            "affected": 3100,
            "citizen": citizen_1,
            "status": ChallengeStatus.SUBMITTED,
            "priority": PriorityLevel.HIGH,
            "univ": None,
            "gov_remarks": "",
            "univ_remarks": "",
            "days_ago": 2,
        },
        {
            "ref": "SIC-2026-1008",
            "title": "Lack of early cyclone warning sirens in coastal fisherfolk hamlets",
            "description": "During heavy coastal storms, elderly residents and small boat operators miss mobile SMS alerts. Community-level solar-powered siren beacons with Tamil voice announcements are requested.",
            "category": "Governance & Public Safety",
            "district": "Thanjavur",
            "location": "Pattukkottai Coastal Belt, Thanjavur",
            "affected": 7600,
            "citizen": citizen_2,
            "status": ChallengeStatus.INFO_REQUESTED,
            "priority": PriorityLevel.CRITICAL,
            "univ": None,
            "gov_remarks": "Please upload GPS coordinates of the 4 priority hamlets and contact details of the local panchayat secretary.",
            "univ_remarks": "",
            "days_ago": 6,
        },
    ]

    uni_dicts = [
        {
            "id": u.id,
            "name": u.name,
            "code": u.code,
            "district": u.district,
            "city": u.city,
            "expertise_areas": u.expertise_areas,
            "active_labs": u.active_labs,
            "max_concurrent_projects": u.max_concurrent_projects,
            "category_project_count": 1 if u.id in (universities[0].id, universities[1].id) else 0,
            "active_project_count": 1 if u.id in (universities[0].id, universities[1].id) else 0,
        }
        for u in universities
    ]

    created_challenges: list[Challenge] = []
    prior_dicts: list[dict] = []

    for item in raw_challenges:
        cat_res = categorize_challenge(item["title"], item["description"])
        dups = detect_duplicates(item["title"], item["description"], prior_dicts, threshold=0.22)
        dist_same = sum(
            1 for p in prior_dicts
            if p["district"].lower() == item["district"].lower()
            and p["category"].lower() == item["category"].lower()
        )
        prio_res = recommend_priority(
            item["title"],
            item["description"],
            affected_population=item["affected"],
            district_similar_count=dist_same,
            duplicate_matches_count=len(dups),
        )
        uni_matches = match_universities(
            item["title"], item["description"], item["category"], item["district"], uni_dicts
        )
        ts = now - timedelta(days=item["days_ago"])

        ch = Challenge(
            reference_code=item["ref"],
            title=item["title"],
            description=item["description"],
            category=item["category"],
            district=item["district"],
            location=item["location"],
            affected_population=item["affected"],
            citizen_id=item["citizen"].id,
            status=item["status"],
            priority=item["priority"],
            ai_suggested_category=cat_res["suggested_category"],
            ai_category_confidence=cat_res["confidence"],
            ai_priority_score=prio_res["priority_score"],
            ai_priority_level=prio_res["priority_level"],
            ai_priority_reasons=prio_res["reasons"],
            ai_duplicate_matches=dups,
            ai_matched_universities=uni_matches,
            gov_reviewer_id=gov_1.id if item["gov_remarks"] else None,
            gov_remarks=item["gov_remarks"],
            gov_reviewed_at=ts + timedelta(days=1) if item["gov_remarks"] else None,
            assigned_university_id=item["univ"].id if item["univ"] else None,
            univ_reviewer_id=univ_1.id if item["univ"] and item["univ_remarks"] else None,
            univ_remarks=item["univ_remarks"],
            univ_reviewed_at=ts + timedelta(days=3) if item["univ_remarks"] else None,
            is_sample=True,
            created_at=ts,
            updated_at=ts + timedelta(days=1),
        )
        db.add(ch)
        db.flush()
        created_challenges.append(ch)
        prior_dicts.append({
            "id": ch.id,
            "reference_code": ch.reference_code,
            "title": ch.title,
            "description": ch.description,
            "district": ch.district,
            "category": ch.category,
            "status": ch.status.value,
        })

    # 5. Projects
    proj_1 = Project(
        code="PRJ-2026-01",
        challenge_id=created_challenges[0].id,
        university_id=universities[0].id,
        title="Smart Inline Water Quality & Leak Alert Network (Ward 42)",
        summary="Deploy low-cost turbidity, pH, and pressure sensor nodes across Ward 42 water junctions paired with a real-time municipal contamination dashboard and SMS warning system.",
        objectives="1. Map high-risk sewage seepage junctions.\n2. Build ESP32 + LoRaWAN sensor prototype under ₹4,500 per node.\n3. Pilot across 6 public taps and validate with municipal water lab.",
        category=created_challenges[0].category,
        district=created_challenges[0].district,
        required_skills=["IoT", "Embedded C", "React", "FastAPI", "Environmental Engineering"],
        faculty_mentor_name="Prof. Arunachalam M.",
        faculty_mentor_email="arunachalam@asit.edu.in",
        max_team_size=5,
        status=ProjectStatus.PROTOTYPE,
        progress_percent=65,
        target_date="2027-03-15",
        expected_impact="Continuous monitoring for 8,500 households with <15 min anomaly detection.",
        beneficiaries_reached=1800,
        is_sample=True,
        created_at=now - timedelta(days=25),
    )
    proj_2 = Project(
        code="PRJ-2026-02",
        challenge_id=created_challenges[1].id,
        university_id=universities[1].id,
        title="Phase-Change Solar Micro Cold Storage for Smallholder Farmers",
        summary="Modular 2-tonne solar-thermal cold room using phase-change material (PCM) thermal batteries to preserve tomatoes and greens without diesel backup.",
        objectives="1. Thermal load simulation for Pollachi ambient conditions.\n2. Assemble 500 kg pilot unit at campus agri-lab.\n3. Conduct 30-day shelf-life field trial with farmer cooperative.",
        category=created_challenges[1].category,
        district=created_challenges[1].district,
        required_skills=["Thermal Engineering", "Solar PV", "Arduino", "CAD", "Field Economics"],
        faculty_mentor_name="Dr. Balasubramanian R.",
        faculty_mentor_email="bala.r@cecu.edu.in",
        max_team_size=5,
        status=ProjectStatus.IN_PROGRESS,
        progress_percent=42,
        target_date="2027-04-20",
        expected_impact="Reduce post-harvest spoilage from 28% to under 8% for 450 farm families.",
        beneficiaries_reached=650,
        is_sample=True,
        created_at=now - timedelta(days=20),
    )
    proj_3 = Project(
        code="PRJ-2026-03",
        challenge_id=created_challenges[2].id,
        university_id=universities[2].id,
        title="Tamil Voice-Assisted Maternal Triage & Queue Tracker",
        summary="Accessible mobile-first web portal enabling ASHAs and PHC nurses to schedule prenatal visits, track risk flags, and sync summaries offline.",
        objectives="1. Workflow shadowing at Melur PHC.\n2. Build offline-first PWA with Tamil voice prompts.\n3. Conduct usability test with 30 expectant mothers.",
        category=created_challenges[2].category,
        district=created_challenges[2].district,
        required_skills=["TypeScript", "UI/UX Accessibility", "Healthcare Informatics", "Python"],
        faculty_mentor_name="Dr. Gayathri V.",
        faculty_mentor_email="gayathri.v@mihps.edu.in",
        max_team_size=4,
        status=ProjectStatus.OPEN,
        progress_percent=18,
        target_date="2027-05-30",
        expected_impact="Cut average PHC wait time by 40% and prevent missed high-risk referrals.",
        beneficiaries_reached=0,
        is_sample=True,
        created_at=now - timedelta(days=10),
    )
    db.add_all([proj_1, proj_2, proj_3])
    db.flush()

    # 6. Milestones
    milestones = [
        ProjectMilestone(project_id=proj_1.id, title="Field Water Sampling & Junction Mapping", description="Collected baseline turbidity/pH readings across 18 street junctions.", due_date="2026-12-10", status="completed", order_index=1, completed_at=now - timedelta(days=16)),
        ProjectMilestone(project_id=proj_1.id, title="Sensor Node Hardware Prototype", description="Assembled IP65 enclosure with turbidity, TDS, and pressure probes.", due_date="2026-12-26", status="completed", order_index=2, completed_at=now - timedelta(days=3)),
        ProjectMilestone(project_id=proj_1.id, title="Live Telemetry Dashboard & Alert Rules", description="Streaming ingestion API with threshold SMS alerts.", due_date="2027-01-20", status="in_progress", order_index=3),
        ProjectMilestone(project_id=proj_1.id, title="Municipal Pilot & Impact Audit", description="30-day deployment across 6 public distribution taps.", due_date="2027-03-10", status="pending", order_index=4),

        ProjectMilestone(project_id=proj_2.id, title="Thermal & Crop Load Modeling", description="Completed simulation for 40°C peak ambient load.", due_date="2026-12-15", status="completed", order_index=1, completed_at=now - timedelta(days=10)),
        ProjectMilestone(project_id=proj_2.id, title="PCM Battery & Solar Array Procurement", description="Sourcing food-grade insulated panels and LiFePO4 buffer.", due_date="2027-01-18", status="in_progress", order_index=2),
        ProjectMilestone(project_id=proj_2.id, title="Campus Prototype Assembly", description="Build and benchmark 500 kg test chamber.", due_date="2027-02-28", status="pending", order_index=3),
        ProjectMilestone(project_id=proj_2.id, title="Farmer Cooperative Field Trial", description="30-day tomato storage comparison report.", due_date="2027-04-15", status="pending", order_index=4),

        ProjectMilestone(project_id=proj_3.id, title="PHC Stakeholder Discovery", description="Interview nurses, ASHAs, and doctors at Melur block.", due_date="2027-01-15", status="in_progress", order_index=1),
        ProjectMilestone(project_id=proj_3.id, title="Accessible Prototype & Tamil Prompts", description="Build low-bandwidth appointment & referral flow.", due_date="2027-03-05", status="pending", order_index=2),
        ProjectMilestone(project_id=proj_3.id, title="Clinic Usability Pilot", description="Validate with 30 patients and finalize report.", due_date="2027-05-15", status="pending", order_index=3),
    ]
    db.add_all(milestones)

    # 7. Teams, Members, Messages
    team_1 = Team(
        name="HydroSense Innovators",
        project_id=proj_1.id,
        leader_id=student_1.id,
        invite_code="HYDR26",
        description="Multidisciplinary team building the Ward 42 smart water quality monitoring pilot.",
        status=TeamStatus.APPROVED,
        faculty_notes="Approved. Strong balance of IoT firmware, backend, and civil hydrology skills.",
        created_at=now - timedelta(days=22),
    )
    team_2 = Team(
        name="SolarCool Collective",
        project_id=proj_2.id,
        leader_id=student_2.id,
        invite_code="SOLR26",
        description="Renewable energy scholars focused on affordable cold chain tech for rural farmers.",
        status=TeamStatus.PENDING,
        faculty_notes="Awaiting updated bill of materials for solar controller.",
        created_at=now - timedelta(days=15),
    )
    db.add_all([team_1, team_2])
    db.flush()

    db.add_all([
        TeamMember(team_id=team_1.id, user_id=student_1.id, role_title="Team Lead & Full-Stack"),
        TeamMember(team_id=team_1.id, user_id=student_3.id, role_title="Hydrology & Sensor Calibration"),
        TeamMember(team_id=team_2.id, user_id=student_2.id, role_title="Team Lead & Solar Systems"),
    ])

    db.add_all([
        TeamMessage(team_id=team_1.id, sender_id=student_1.id, content="Baseline turbidity dataset from Adyar East is uploaded. Let's review node placement tonight.", message_type="update", created_at=now - timedelta(days=5)),
        TeamMessage(team_id=team_1.id, sender_id=student_3.id, content="Great! Junctions 4, 7, and 12 show the sharpest pressure drop right after rainfall.", message_type="chat", created_at=now - timedelta(days=4)),
        TeamMessage(team_id=team_1.id, sender_id=student_1.id, content="AquaGrid mentor offered 4 calibrated optical turbidity probes for the pilot. Syncing delivery tomorrow.", message_type="update", created_at=now - timedelta(days=1)),
        TeamMessage(team_id=team_2.id, sender_id=student_2.id, content="Uploaded thermal insulation comparison sheet for Pollachi 40°C summer load.", message_type="update", created_at=now - timedelta(days=2)),
    ])

    # 8. Applications & Submissions
    db.add_all([
        ProjectApplication(
            project_id=proj_1.id,
            student_id=student_1.id,
            team_id=team_1.id,
            statement="Our team has built two campus IoT monitoring pilots and can rapidly deploy the LoRaWAN alert pipeline for Ward 42.",
            skills="React, TypeScript, FastAPI, ESP32, LoRaWAN",
            status="accepted",
            reviewer_notes="Strong proposal and prior prototype experience.",
        ),
        ProjectApplication(
            project_id=proj_3.id,
            student_id=student_3.id,
            team_id=None,
            statement="Interested in contributing accessibility testing and community field surveys for Melur PHC.",
            skills="Field Surveys, Data Analysis, Documentation",
            status="pending",
            reviewer_notes="",
        ),
    ])

    db.add_all([
        ProjectSubmission(
            project_id=proj_1.id,
            team_id=team_1.id,
            submitted_by_id=student_1.id,
            submission_type="proposal",
            title="Ward 42 Inline Sensor Architecture & Budget Proposal",
            summary="Detailed architecture covering 6 inline nodes, solar trickle charging, LoRaWAN gateway, FastAPI ingestion backend, and SMS escalation alerts.",
            document_url="https://example.edu.in/proposals/wards42-architecture.pdf",
            status="approved",
            feedback="Excellent BOM optimization. Proceed to pilot fabrication.",
            created_at=now - timedelta(days=12),
        ),
        ProjectSubmission(
            project_id=proj_1.id,
            team_id=team_1.id,
            submitted_by_id=student_3.id,
            submission_type="progress_update",
            title="Calibration Bench Test Results — Rev 1.2",
            summary="Verified turbidity probe variance within ±3.2% across 50 samples compared against municipal lab spectrometer.",
            document_url="https://example.edu.in/reports/calibration-rev12.pdf",
            status="reviewed",
            feedback="Share temperature compensation curve in the next sprint.",
            created_at=now - timedelta(days=2),
        ),
    ])

    # 9. Industry Collaborations
    db.add_all([
        IndustryCollaboration(
            project_id=proj_1.id,
            industry_id=industries[0].id,
            submitted_by_id=industry_1.id,
            support_types=["mentorship", "equipment", "funding"],
            funding_amount_inr=350000,
            proposal_message="AquaGrid will supply 6 industrial-grade turbidity & TDS probes, weekly firmware mentorship, and pilot fabrication seed funding.",
            resources_offered="6x Optical Turbidity Sensors, 2x LoRaWAN Gateways, 4 hrs/week senior engineer mentorship.",
            status=CollaborationStatus.APPROVED,
            university_notes="MoU signed under campus CSR innovation charter.",
            created_at=now - timedelta(days=14),
        ),
        IndustryCollaboration(
            project_id=proj_2.id,
            industry_id=industries[1].id,
            submitted_by_id=industry_2.id,
            support_types=["funding", "equipment", "mentorship"],
            funding_amount_inr=500000,
            proposal_message="We can sponsor the insulated PCM chamber panels and solar micro-inverter along with field commissioning support in Pollachi.",
            resources_offered="3 kW solar array, PCM thermal pack, logistics support to Pollachi cooperative.",
            status=CollaborationStatus.PENDING,
            university_notes="",
            created_at=now - timedelta(days=5),
        ),
    ])

    # 10. Notifications
    db.add_all([
        Notification(
            user_id=student_1.id,
            title="Team Approved by Faculty",
            message="HydroSense Innovators has been officially approved for Project PRJ-2026-01.",
            category="success",
            link="/student/teams",
            is_read=False,
        ),
        Notification(
            user_id=student_1.id,
            title="Industry Support Approved",
            message="AquaGrid Civic Technologies committed ₹3,50,000 + sensor hardware to your project.",
            category="info",
            link="/student/projects",
            is_read=False,
        ),
        Notification(
            user_id=citizen_1.id,
            title="Challenge Progress Update: 65%",
            message="Your challenge SIC-2026-1001 has reached Prototype stage at Anna State Institute of Technology.",
            category="success",
            link="/citizen/challenges",
            is_read=False,
        ),
        Notification(
            user_id=citizen_2.id,
            title="Additional Information Requested",
            message="Government reviewer requested GPS coordinates for SIC-2026-1008 (Coastal Warning Sirens).",
            category="warning",
            link="/citizen/challenges",
            is_read=False,
        ),
        Notification(
            user_id=gov_1.id,
            title="2 New Citizen Challenges Pending Verification",
            message="SIC-2026-1006 (Salem) and SIC-2026-1007 (Chennai — potential duplicate detected) require review.",
            category="action",
            link="/government/challenges",
            is_read=False,
        ),
        Notification(
            user_id=univ_1.id,
            title="New Collaboration Offer Pending",
            message="Review pending industry collaboration and student proposals in the university workspace.",
            category="action",
            link="/university/teams",
            is_read=False,
        ),
        Notification(
            user_id=industry_1.id,
            title="Collaboration Approved",
            message="Your support proposal for Smart Inline Water Quality Network (PRJ-2026-01) is active.",
            category="success",
            link="/industry/collaborations",
            is_read=False,
        ),
    ])

    db.commit()
