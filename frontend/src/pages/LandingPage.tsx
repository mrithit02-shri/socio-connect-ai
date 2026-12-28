import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Cpu,
  Factory,
  FileSearch,
  Gauge,
  GraduationCap,
  Landmark,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { ROLE_CONFIGS, ROLE_ORDER, formatINR } from '../constants'
import type { UserRole } from '../types'

interface OverviewStats {
  total_challenges: number
  active_projects: number
  partner_universities: number
  industry_partners: number
  registered_students: number
  approved_funding_inr: number
  beneficiaries_reached: number
  database_dialect: string
  data_label: string
}

const ROLE_ICONS: Record<UserRole, typeof Users> = {
  student: GraduationCap,
  citizen: Users,
  industry: Factory,
  university: Building2,
  government: Landmark,
}

const LIFECYCLE_STEPS = [
  { step: '01', title: 'Citizen Reports', desc: 'Public submits societal challenges with photo, video, or document evidence.' },
  { step: '02', title: 'AI Pre-Analysis', desc: 'TF-IDF duplicate check, category suggestion, priority score & university match.' },
  { step: '03', title: 'Gov Verification', desc: 'Mission reviewers verify, request info, and assign to matched universities.' },
  { step: '04', title: 'University Launch', desc: 'Deans accept challenges, assign faculty mentors, and publish projects.' },
  { step: '05', title: 'Student & Industry', desc: 'Student teams collaborate and build solutions backed by industry CSR support.' },
  { step: '06', title: 'Impact Tracking', desc: 'District dashboards monitor milestones, funding, and beneficiaries reached.' },
]

export function LandingPage() {
  const [stats, setStats] = useState<OverviewStats | null>(null)

  useEffect(() => {
    fetch('/api/analytics/overview')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setStats(data)
      })
      .catch(() => {})
  }, [])

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="focus:outline-none">
            <BrandLogo />
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#portals" className="hover:text-navy-900 transition">Choose Your Login</a>
            <a href="#lifecycle" className="hover:text-navy-900 transition">How It Works</a>
            <a href="#capabilities" className="hover:text-navy-900 transition">AI &amp; Shared Platform</a>
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 sm:inline-flex">
              Sample Demonstration Data
            </span>
            <a
              href="#portals"
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-navy-800"
            >
              Portal Login
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-teal-700 text-white">
        <div className="gov-grid-pattern pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-semibold text-teal-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                Unified Five-Role Governance &amp; Innovation Platform
              </div>
              <h1 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                Turning Civic Challenges Into Measurable Societal Innovation
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                One integrated portal connecting <strong className="text-white">Citizens</strong>,{' '}
                <strong className="text-white">Government Reviewers</strong>,{' '}
                <strong className="text-white">Universities</strong>,{' '}
                <strong className="text-white">Student Innovators</strong>, and{' '}
                <strong className="text-white">Industry Partners</strong> through a single shared
                backend, real-time NLP analysis, and transparent lifecycle tracking.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#portals"
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-6 py-3 text-sm font-bold text-navy-950 shadow-lg shadow-navy-950/30 transition hover:bg-teal-400"
                >
                  Choose Your Login Portal
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#lifecycle"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  Explore Shared Workflow
                </a>
              </div>
            </div>

            {/* Live Platform Snapshot */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-navy-950/60 p-6 shadow-2xl backdrop-blur-sm">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-300">
                    Live Platform Snapshot
                  </span>
                  <span className="rounded-full bg-teal-500/20 px-2 py-0.5 text-[10px] font-semibold text-teal-200">
                    {stats?.database_dialect ? `${stats.database_dialect.toUpperCase()} Connected` : 'Syncing...'}
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-4">
                  {[
                    { label: 'Challenges Reported', value: stats?.total_challenges ?? '—' },
                    { label: 'Active Projects', value: stats?.active_projects ?? '—' },
                    { label: 'Partner Universities', value: stats?.partner_universities ?? '—' },
                    { label: 'Industry Partners', value: stats?.industry_partners ?? '—' },
                    { label: 'CSR Funding Approved', value: stats ? formatINR(stats.approved_funding_inr) : '—' },
                    { label: 'Beneficiaries Reached', value: stats ? stats.beneficiaries_reached.toLocaleString('en-IN') : '—' },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                      <p className="font-display text-2xl font-bold text-white">{item.value}</p>
                      <p className="mt-0.5 text-xs text-slate-300">{item.label}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-[11px] text-slate-400">
                  Values are queried live from the shared backend database (seeded with clearly labeled sample records).
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Choose Your Login — Five Role Cards */}
      <section id="portals" className="bg-slate-50 py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-semibold text-teal-800">
              Role-Based Access Control
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">
              Choose Your Login
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Select your dedicated portal below. Each role receives its own authenticated session,
              protected routes, custom sidebar, and tailored dashboard experience.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-5">
            {ROLE_ORDER.map((roleKey) => {
              const cfg = ROLE_CONFIGS[roleKey]
              const Icon = ROLE_ICONS[roleKey]
              return (
                <div
                  key={roleKey}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition duration-200 hover:-translate-y-1 hover:border-teal-400 hover:shadow-lg"
                >
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-sm ${cfg.accentBg}`}>
                    <Icon className="h-5.5 w-5.5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-navy-950">
                    {cfg.title}
                  </h3>
                  <p className="text-xs font-medium text-teal-700">{cfg.subtitle}</p>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    {cfg.description}
                  </p>
                  <ul className="mt-4 flex-1 space-y-1.5 text-xs text-slate-600">
                    {cfg.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <Link
                      to={cfg.loginPath}
                      className={`flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-bold text-white transition hover:opacity-92 ${cfg.accentBg}`}
                    >
                      Enter {cfg.shortTitle} Portal
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                    <p className="mt-2 text-center text-[10px] text-slate-400">
                      {cfg.allowRegister ? 'Login & Registration' : 'Institutional Login Only'}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Shared Lifecycle */}
      <section id="lifecycle" className="bg-white py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-navy-950">
              End-to-End Shared Innovation Lifecycle
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Every action in one portal updates the shared database and triggers real-time status
              changes and notifications for the other stakeholders.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {LIFECYCLE_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 transition hover:border-teal-300 hover:bg-white"
              >
                <span className="font-display text-xs font-extrabold tracking-widest text-teal-700">
                  STEP {item.step}
                </span>
                <h3 className="mt-1.5 font-display text-base font-bold text-navy-950">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI & Shared Platform Capabilities */}
      <section id="capabilities" className="bg-navy-950 py-18 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-semibold text-teal-200">
                <Cpu className="h-3.5 w-3.5" />
                Transparent Local NLP Engine
              </span>
              <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight">
                Real Computational Intelligence — Zero Fake Scores
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                All categorization, duplicate detection, priority recommendations, and university
                matches are computed dynamically on the Python FastAPI backend using scikit-learn
                TF-IDF vectorization, cosine similarity, and multi-factor scoring over live
                database records.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  icon: Cpu,
                  title: 'Challenge Categorization',
                  desc: 'Weighted domain lexicon matching classifies incoming reports with explicit confidence scores and matched keywords.',
                },
                {
                  icon: FileSearch,
                  title: 'Duplicate Detection',
                  desc: 'Compares every new report against existing database entries using n-gram TF-IDF cosine similarity.',
                },
                {
                  icon: Gauge,
                  title: 'Priority Recommendation',
                  desc: 'Combines severity terms, urgency markers, affected population, and district recurrence with transparent reasoning.',
                },
                {
                  icon: Building2,
                  title: 'University Expertise Matching',
                  desc: 'Ranks institutions by expertise overlap, district proximity, past project record, and active lab capacity.',
                },
              ].map((card) => {
                const Icon = card.icon
                return (
                  <div key={card.title} className="rounded-xl border border-white/10 bg-white/5 p-5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500/20 text-teal-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold">{card.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{card.desc}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <BrandLogo />
          <p className="text-center text-xs text-slate-500">
            Integrated Demonstration Platform · React + TypeScript · FastAPI · PostgreSQL-Ready SQLAlchemy ORM
          </p>
        </div>
      </footer>
    </div>
  )
}
