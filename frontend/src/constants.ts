import type { UserRole } from './types'

export interface RoleConfig {
  role: UserRole
  title: string
  shortTitle: string
  subtitle: string
  description: string
  basePath: string
  loginPath: string
  allowRegister: boolean
  demoEmail: string
  demoPassword: string
  demoName: string
  accentBg: string
  accentText: string
  accentBorder: string
  badgeClass: string
  features: string[]
}

export const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  student: {
    role: 'student',
    title: 'Student Portal',
    shortTitle: 'Student',
    subtitle: 'Innovators & Research Teams',
    description: 'Browse verified societal projects, form multidisciplinary teams, collaborate via live chat, and submit proposals & final solutions.',
    basePath: '/student',
    loginPath: '/login/student',
    allowRegister: true,
    demoEmail: 'student@portal.gov.in',
    demoPassword: 'Password@123',
    demoName: 'Ananya Krishnan',
    accentBg: 'bg-teal-600',
    accentText: 'text-teal-700',
    accentBorder: 'border-teal-200',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    features: [
      'Browse & apply to societal projects',
      'Create, join & invite team members',
      'Live team chat & progress updates',
      'Submit proposals & final solutions',
    ],
  },
  citizen: {
    role: 'citizen',
    title: 'Public / Society Portal',
    shortTitle: 'Citizen',
    subtitle: 'Citizens & Community Groups',
    description: 'Report civic and societal challenges with photos, videos or documents, and transparently track government verification and solution progress.',
    basePath: '/citizen',
    loginPath: '/login/citizen',
    allowRegister: true,
    demoEmail: 'citizen@portal.gov.in',
    demoPassword: 'Password@123',
    demoName: 'Ramesh Venkat',
    accentBg: 'bg-sky-700',
    accentText: 'text-sky-800',
    accentBorder: 'border-sky-200',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    features: [
      'Submit societal challenges with evidence',
      'Real-time AI category & duplicate check',
      'Track verification & university progress',
      'Receive milestone notifications',
    ],
  },
  industry: {
    role: 'industry',
    title: 'Industry Portal',
    shortTitle: 'Industry',
    subtitle: 'CSR, Enterprises & Mentors',
    description: 'Discover high-impact university projects and contribute mentorship, CSR funding, laboratory equipment, or technical expertise.',
    basePath: '/industry',
    loginPath: '/login/industry',
    allowRegister: true,
    demoEmail: 'industry@portal.gov.in',
    demoPassword: 'Password@123',
    demoName: 'Vikramaditya Rao',
    accentBg: 'bg-indigo-800',
    accentText: 'text-indigo-800',
    accentBorder: 'border-indigo-200',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    features: [
      'Manage organisation & CSR profile',
      'Browse active university projects',
      'Offer mentorship, funding & equipment',
      'Track supported project outcomes',
    ],
  },
  university: {
    role: 'university',
    title: 'University Management',
    shortTitle: 'University',
    subtitle: 'Deans, Faculty & Innovation Cells',
    description: 'Review assigned challenges with AI match scoring, assign faculty mentors, approve student teams, and publish project opportunities.',
    basePath: '/university',
    loginPath: '/login/university',
    allowRegister: false,
    demoEmail: 'university@portal.gov.in',
    demoPassword: 'Password@123',
    demoName: 'Dr. Senthil Kumar',
    accentBg: 'bg-navy-800',
    accentText: 'text-navy-800',
    accentBorder: 'border-slate-300',
    badgeClass: 'bg-slate-100 text-navy-900 border-slate-300',
    features: [
      'Review & accept incoming challenges',
      'View AI-ranked university matches',
      'Assign faculty mentors & publish projects',
      'Approve teams, proposals & industry offers',
    ],
  },
  government: {
    role: 'government',
    title: 'Government Portal',
    shortTitle: 'Government',
    subtitle: 'State Mission & Verification Desk',
    description: 'Verify citizen challenges, route problems to matched universities, monitor district statistics, and evaluate statewide social impact.',
    basePath: '/government',
    loginPath: '/login/government',
    allowRegister: false,
    demoEmail: 'government@portal.gov.in',
    demoPassword: 'Password@123',
    demoName: 'IAS Rajeshwari Iyer',
    accentBg: 'bg-navy-950',
    accentText: 'text-navy-900',
    accentBorder: 'border-navy-700/30',
    badgeClass: 'bg-navy-900 text-white border-navy-900',
    features: [
      'Verify, reject or request challenge info',
      'District-wise statistics & live charts',
      'Monitor all universities & industries',
      'Social impact & milestone reporting',
    ],
  },
}

export const ROLE_ORDER: UserRole[] = ['citizen', 'government', 'university', 'student', 'industry']

export const CATEGORIES = [
  'Water & Sanitation',
  'Healthcare & Public Health',
  'Education & Skill Development',
  'Agriculture & Rural Livelihood',
  'Clean Energy & Environment',
  'Urban Mobility & Infrastructure',
  'Governance & Public Safety',
]

export const DISTRICTS = [
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Tiruchirappalli',
  'Salem',
  'Thanjavur',
  'Tirunelveli',
  'Erode',
  'Vellore',
  'Kanyakumari',
]

export const SUPPORT_TYPES = [
  { id: 'mentorship', label: 'Mentorship' },
  { id: 'funding', label: 'Funding / CSR Grant' },
  { id: 'equipment', label: 'Equipment / Hardware' },
  { id: 'technical_support', label: 'Technical Support' },
]

export function formatINR(amount: number): string {
  if (!amount) return '₹0'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}
