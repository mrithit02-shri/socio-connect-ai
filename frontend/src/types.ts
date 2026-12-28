export type UserRole = 'student' | 'citizen' | 'industry' | 'university' | 'government'

export interface User {
  id: number
  email: string
  full_name: string
  role: UserRole
  phone: string
  district: string
  department: string
  organization_name: string
  designation: string
  university_id: number | null
  university_name: string | null
  industry_id: number | null
  industry_name: string | null
  bio: string
  is_sample: boolean
  created_at: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
  user: User
}

export interface ChallengeAttachment {
  id: number
  original_filename: string
  file_type: 'photo' | 'video' | 'document'
  mime_type: string
  file_size: number
  url: string
  uploaded_at: string | null
}

export interface DuplicateMatch {
  challenge_id: number
  reference_code: string
  title: string
  district: string
  category: string
  status: string
  similarity_score: number
  similarity_percent: number
}

export interface UniversityMatch {
  university_id: number
  name: string
  code: string
  district: string
  city: string
  match_score: number
  expertise_match_percent: number
  same_district: boolean
  matched_expertise: string[]
  available_capacity: number
  active_labs: number
  breakdown: {
    expertise: number
    proximity: number
    track_record: number
    capacity: number
  }
}

export interface Challenge {
  id: number
  reference_code: string
  title: string
  description: string
  category: string
  district: string
  location: string
  affected_population: number
  citizen_id: number
  citizen_name: string
  status: string
  priority: string
  ai_suggested_category: string
  ai_category_confidence: number
  ai_priority_score: number
  ai_priority_level: string
  ai_priority_reasons: string[]
  ai_duplicate_matches: DuplicateMatch[]
  ai_matched_universities: UniversityMatch[]
  gov_remarks: string
  gov_reviewer_name: string | null
  gov_reviewed_at: string | null
  assigned_university_id: number | null
  assigned_university_name: string | null
  univ_remarks: string
  univ_reviewed_at: string | null
  has_project: boolean
  project_id: number | null
  project_code: string | null
  project_progress: number | null
  attachments: ChallengeAttachment[]
  is_sample: boolean
  created_at: string
  updated_at: string
}

export interface ProjectMilestone {
  id: number
  title: string
  description: string
  due_date: string
  status: 'pending' | 'in_progress' | 'completed'
  order_index: number
  completed_at: string | null
}

export interface Project {
  id: number
  code: string
  challenge_id: number
  challenge_ref: string
  challenge_title: string
  university_id: number
  university_name: string
  title: string
  summary: string
  objectives: string
  category: string
  district: string
  required_skills: string[]
  faculty_mentor_name: string
  faculty_mentor_email: string
  max_team_size: number
  status: string
  progress_percent: number
  target_date: string
  expected_impact: string
  beneficiaries_reached: number
  team_count: number
  application_count: number
  collaboration_count: number
  submission_count: number
  total_funding_inr: number
  is_sample: boolean
  created_at: string
  milestones: ProjectMilestone[]
  collaborations?: {
    id: number
    industry_name: string
    support_types: string[]
    funding_amount_inr: number
    status: string
    resources_offered: string
  }[]
  teams?: {
    id: number
    name: string
    status: string
    member_count: number
    leader_name: string
  }[]
  submissions?: {
    id: number
    submission_type: string
    title: string
    summary: string
    document_url: string
    status: string
    feedback: string
    submitted_by_name: string
    created_at: string
  }[]
}

export interface TeamMember {
  id: number
  user_id: number
  full_name: string
  email: string
  role_title: string
  department: string
}

export interface TeamMessage {
  id: number
  sender_id: number
  sender_name: string
  sender_role: string
  content: string
  message_type: 'chat' | 'update' | 'system'
  created_at: string
}

export interface Team {
  id: number
  name: string
  project_id: number
  project_code: string
  project_title: string
  leader_id: number
  leader_name: string
  invite_code: string
  description: string
  status: string
  faculty_notes: string
  created_at: string
  members: TeamMember[]
  messages: TeamMessage[]
}

export interface ProjectApplication {
  id: number
  project_id: number
  project_code: string
  project_title: string
  university_name: string
  team_id: number | null
  statement: string
  skills: string
  status: string
  reviewer_notes: string
  created_at: string
}

export interface IndustryProfile {
  id: number
  name: string
  sector: string
  headquarters: string
  website: string
  contact_email: string
  description: string
  focus_areas: string[]
  support_capabilities: string[]
  csr_budget_inr: number
  verified: boolean
  is_sample: boolean
}

export interface IndustryCollaboration {
  id: number
  project_id: number
  project_code: string
  project_title: string
  project_status: string
  project_progress: number
  university_name: string
  industry_id: number
  industry_name: string
  industry_sector: string
  support_types: string[]
  funding_amount_inr: number
  proposal_message: string
  resources_offered: string
  status: string
  university_notes: string
  created_at: string
}

export interface NotificationItem {
  id: number
  title: string
  message: string
  category: 'info' | 'success' | 'warning' | 'action'
  link: string
  is_read: boolean
  created_at: string
}

export interface AIAnalyzeResponse {
  engine: string
  categorization: {
    suggested_category: string
    confidence: number
    matched_keywords: string[]
    alternatives: { category: string; score: number }[]
    method: string
  }
  duplicates: DuplicateMatch[]
  priority: {
    priority_score: number
    priority_level: string
    reasons: string[]
    method: string
  }
  university_matches: UniversityMatch[]
}

export interface UniversityOption {
  id: number
  name: string
  code: string
  district: string
  city: string
  accreditation: string
  expertise_areas: string[]
  faculty_count: number
  active_labs: number
}

export interface GovernmentAnalytics {
  kpis: {
    total_challenges: number
    pending_verification: number
    verified_challenges: number
    active_projects: number
    avg_progress: number
    total_funding_inr: number
    beneficiaries_reached: number
    target_population: number
    universities_count: number
    industries_count: number
  }
  by_district: {
    district: string
    challenges: number
    verified: number
    active_projects: number
    affected_population: number
    avg_progress: number
  }[]
  by_category: { name: string; value: number }[]
  by_status: { name: string; value: number }[]
  by_priority: { name: string; value: number }[]
  universities: {
    id: number
    name: string
    code: string
    district: string
    accreditation: string
    expertise_areas: string[]
    active_labs: number
    active_projects: number
    team_count: number
    avg_progress: number
    funding_inr: number
    max_capacity: number
  }[]
  industries: {
    id: number
    name: string
    sector: string
    headquarters: string
    focus_areas: string[]
    support_capabilities: string[]
    csr_budget_inr: number
    active_collaborations: number
    pending_offers: number
    committed_funding_inr: number
  }[]
  impact_summary: { stage: string; count: number }[]
}
