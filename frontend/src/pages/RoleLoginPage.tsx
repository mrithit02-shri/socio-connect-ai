import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Factory,
  GraduationCap,
  KeyRound,
  Landmark,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { DISTRICTS, ROLE_CONFIGS, ROLE_ORDER } from '../constants'
import { useAuth } from '../context/AuthContext'
import type { UniversityOption, UserRole } from '../types'

const ROLE_ICONS: Record<UserRole, typeof Users> = {
  student: GraduationCap,
  citizen: Users,
  industry: Factory,
  university: Building2,
  government: Landmark,
}

export function RoleLoginPage() {
  const { role: roleParam } = useParams<{ role: string }>()
  const role: UserRole =
    roleParam && roleParam in ROLE_CONFIGS ? (roleParam as UserRole) : 'student'
  const cfg = ROLE_CONFIGS[role]
  const Icon = ROLE_ICONS[role]

  const { user, login, register } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [district, setDistrict] = useState('Chennai')
  const [organizationName, setOrganizationName] = useState('')
  const [department, setDepartment] = useState('')
  const [sector, setSector] = useState('')
  const [universityId, setUniversityId] = useState<string>('')
  const [universities, setUniversities] = useState<UniversityOption[]>([])
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setMode('login')
    setError('')
    setEmail('')
    setPassword('')
  }, [role])

  useEffect(() => {
    if (user && user.role === role) {
      navigate(cfg.basePath, { replace: true })
    }
  }, [user, role, cfg.basePath, navigate])

  useEffect(() => {
    if (role === 'student') {
      fetch('/api/auth/universities-list')
        .then((r) => (r.ok ? r.json() : []))
        .then((data) => setUniversities(data))
        .catch(() => {})
    }
  }, [role])

  const fillDemoCredentials = () => {
    setMode('login')
    setEmail(cfg.demoEmail)
    setPassword(cfg.demoPassword)
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (mode === 'login') {
        const loggedUser = await login(email.trim(), password, role)
        navigate(ROLE_CONFIGS[loggedUser.role].basePath, { replace: true })
      } else {
        const loggedUser = await register({
          email: email.trim(),
          password,
          full_name: fullName.trim(),
          role,
          phone: phone.trim(),
          district,
          organization_name: organizationName.trim(),
          department: department.trim(),
          sector: sector.trim(),
          university_id: universityId ? Number(universityId) : null,
        })
        navigate(ROLE_CONFIGS[loggedUser.role].basePath, { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="focus:outline-none">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Role Selection
          </Link>
        </div>
      </header>

      {/* Role switcher strip */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-2.5 sm:px-6">
          {ROLE_ORDER.map((rKey) => {
            const rCfg = ROLE_CONFIGS[rKey]
            const active = rKey === role
            return (
              <Link
                key={rKey}
                to={rCfg.loginPath}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? `${rCfg.accentBg} text-white shadow-xs`
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {rCfg.title}
              </Link>
            )
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-10 sm:px-6">
        <div className="grid w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl lg:grid-cols-12">
          {/* Left Panel */}
          <div className={`relative flex flex-col justify-between p-8 text-white lg:col-span-5 ${cfg.accentBg}`}>
            <div className="gov-grid-pattern pointer-events-none absolute inset-0 opacity-60" />
            <div className="relative">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
                <Icon className="h-6 w-6 text-white" />
              </div>
              <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-white/75">
                {cfg.subtitle}
              </p>
              <h1 className="mt-1.5 font-display text-2xl font-extrabold">{cfg.title}</h1>
              <p className="mt-3 text-sm leading-relaxed text-white/85">{cfg.description}</p>

              <ul className="mt-6 space-y-2 text-xs text-white/90">
                {cfg.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-200" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Demo Account Card */}
            <div className="relative mt-8 rounded-xl border border-white/20 bg-black/20 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-200">
                <KeyRound className="h-3.5 w-3.5" />
                Sample Demo Account ({cfg.shortTitle})
              </div>
              <p className="mt-1.5 text-xs text-white/90">
                <span className="font-semibold">Email:</span> {cfg.demoEmail}
              </p>
              <p className="text-xs text-white/90">
                <span className="font-semibold">Password:</span> {cfg.demoPassword}
              </p>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="mt-3 w-full rounded-lg bg-white/20 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/30 cursor-pointer"
              >
                Autofill Sample Credentials
              </button>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-8 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-950">
                  {mode === 'login' ? `Sign in to ${cfg.title}` : `Register ${cfg.shortTitle} Account`}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {cfg.allowRegister
                    ? 'Use your email and password or autofill the sample account.'
                    : 'Institutional access is provisioned for verified officials only.'}
                </p>
              </div>
              {cfg.allowRegister && (
                <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login')
                      setError('')
                    }}
                    className={`rounded-md px-3 py-1.5 transition cursor-pointer ${
                      mode === 'login' ? 'bg-white text-navy-950 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register')
                      setError('')
                    }}
                    className={`rounded-md px-3 py-1.5 transition cursor-pointer ${
                      mode === 'register' ? 'bg-white text-navy-950 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    Register
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'register' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Phone</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91-XXXXXXXXXX"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={cfg.demoEmail}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Password *</label>
                <input
                  type="password"
                  required
                  minLength={mode === 'register' ? 6 : 4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              {mode === 'register' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">District *</label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    >
                      {DISTRICTS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  {role === 'student' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">University</label>
                      <select
                        value={universityId}
                        onChange={(e) => setUniversityId(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                      >
                        <option value="">Select university (optional)</option>
                        {universities.map((u) => (
                          <option key={u.id} value={u.id}>{u.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {role === 'student' && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700">Department / Branch</label>
                      <input
                        type="text"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g., Computer Science & Engineering"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                      />
                    </div>
                  )}

                  {role === 'industry' && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Organisation Name *</label>
                        <input
                          type="text"
                          required
                          value={organizationName}
                          onChange={(e) => setOrganizationName(e.target.value)}
                          placeholder="Company or Foundation"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700">Industry Sector</label>
                        <input
                          type="text"
                          value={sector}
                          onChange={(e) => setSector(e.target.value)}
                          placeholder="e.g., CleanTech, HealthTech, Smart Infrastructure"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`mt-2 w-full rounded-lg px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-92 disabled:opacity-60 cursor-pointer ${cfg.accentBg}`}
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? `Sign in to ${cfg.title}`
                  : 'Create Account & Continue'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  )
}
