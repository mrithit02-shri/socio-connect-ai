import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  IndianRupee,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { apiRequest } from '../../api/client'
import { Modal } from '../../components/Modal'
import { PortalLayout, type NavItem } from '../../components/PortalLayout'
import { ProgressBar } from '../../components/ProgressBar'
import { StatCard } from '../../components/StatCard'
import { StatusBadge } from '../../components/StatusBadge'
import { formatINR } from '../../constants'
import type { Challenge, GovernmentAnalytics, UniversityOption } from '../../types'

const CHART_COLORS = ['#0b213f', '#0d8a84', '#183f73', '#14a69e', '#3b82f6', '#0f766e', '#64748b']

export function GovernmentDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [analytics, setAnalytics] = useState<GovernmentAnalytics | null>(null)
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [universities, setUniversities] = useState<UniversityOption[]>([])
  const [selected, setSelected] = useState<Challenge | null>(null)
  const [remarks, setRemarks] = useState('')
  const [assignUniId, setAssignUniId] = useState<string>('')
  const [priorityOverride, setPriorityOverride] = useState<string>('')
  const [toast, setToast] = useState('')

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(''), 4000)
  }

  const loadData = useCallback(async () => {
    try {
      const [aData, cData, uData] = await Promise.all([
        apiRequest<GovernmentAnalytics>('/api/analytics/government'),
        apiRequest<Challenge[]>('/api/challenges'),
        fetch('/api/auth/universities-list').then((r) => (r.ok ? r.json() : [])),
      ])
      setAnalytics(aData)
      setChallenges(cData)
      setUniversities(uData)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const openReview = (ch: Challenge) => {
    setSelected(ch)
    setRemarks(ch.gov_remarks || '')
    setPriorityOverride(ch.priority)
    const recommended = ch.ai_matched_universities[0]?.university_id
    setAssignUniId(
      ch.assigned_university_id
        ? String(ch.assigned_university_id)
        : recommended
        ? String(recommended)
        : '',
    )
  }

  const submitVerification = async (action: 'approve' | 'reject' | 'request_info') => {
    if (!selected) return
    try {
      await apiRequest(`/api/challenges/${selected.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          remarks,
          priority: priorityOverride || undefined,
          assigned_university_id: action === 'approve' && assignUniId ? Number(assignUniId) : null,
        }),
      })
      setSelected(null)
      await loadData()
      showToast(`Challenge ${selected.reference_code} updated (${action.replace('_', ' ')}).`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification update failed.')
    }
  }

  const pendingCount = challenges.filter((c) => c.status === 'submitted').length

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
    { id: 'challenges', label: 'Verify Challenges', icon: ClipboardCheck, badge: pendingCount },
    { id: 'districts', label: 'District Statistics', icon: BarChart3 },
    { id: 'universities', label: 'Universities', icon: Building2 },
    { id: 'industries', label: 'Industries', icon: Factory },
    { id: 'impact', label: 'Social Impact', icon: ShieldCheck },
  ]

  return (
    <PortalLayout
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      pageTitle="Government Mission Portal"
      pageSubtitle="Statewide challenge verification, university allocation & social impact monitoring"
    >
      {toast && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {toast}
        </div>
      )}

      {activeTab === 'overview' && analytics && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Challenges"
              value={analytics.kpis.total_challenges}
              hint={`${analytics.kpis.pending_verification} awaiting verification`}
              icon={ClipboardCheck}
              tone="navy"
            />
            <StatCard
              label="Active Projects"
              value={analytics.kpis.active_projects}
              hint={`Avg progress: ${analytics.kpis.avg_progress}%`}
              icon={CheckCircle2}
              tone="teal"
            />
            <StatCard
              label="Approved CSR Funding"
              value={formatINR(analytics.kpis.total_funding_inr)}
              hint={`${analytics.kpis.industries_count} partner industries`}
              icon={IndianRupee}
              tone="emerald"
            />
            <StatCard
              label="Beneficiaries Reached"
              value={analytics.kpis.beneficiaries_reached.toLocaleString('en-IN')}
              hint={`Target: ${analytics.kpis.target_population.toLocaleString('en-IN')}`}
              icon={Users}
              tone="sky"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* District Bar Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
              <h2 className="font-display text-base font-bold text-navy-950 mb-4">District-Wise Challenge Volume</h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.by_district}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="district" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="challenges" name="Challenges" fill="#0b213f" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="verified" name="Verified" fill="#0d8a84" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Pie Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <h2 className="font-display text-base font-bold text-navy-950 mb-4">Challenges by Sector</h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.by_category}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {analytics.by_category.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'challenges' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-950">Citizen Challenge Verification Queue</h2>
            <span className="text-xs font-semibold text-slate-500">{pendingCount} pending review</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ref &amp; Title</th>
                  <th className="px-4 py-3 font-semibold">District</th>
                  <th className="px-4 py-3 font-semibold">AI Priority</th>
                  <th className="px-4 py-3 font-semibold">Duplicate Flag</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {challenges.map((ch) => (
                  <tr key={ch.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="text-xs font-bold text-teal-700">{ch.reference_code}</p>
                      <p className="font-semibold text-navy-950">{ch.title}</p>
                      <p className="text-[11px] text-slate-500">{ch.category} · by {ch.citizen_name}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{ch.district}</td>
                    <td className="px-4 py-3">
                      <StatusBadge value={ch.priority} />
                      <p className="text-[10px] text-slate-500 mt-0.5">Score: {ch.ai_priority_score}/100</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {ch.ai_duplicate_matches.length > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 font-semibold text-amber-800">
                          <AlertTriangle className="h-3 w-3" />
                          {ch.ai_duplicate_matches[0].similarity_percent}% similar
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-medium">Unique</span>
                      )}
                    </td>
                    <td className="px-4 py-3"><StatusBadge value={ch.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openReview(ch)}
                        className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-navy-800 cursor-pointer"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'districts' && analytics && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-bold text-navy-950">District-Wise Innovation Statistics</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">District</th>
                  <th className="px-4 py-3 font-semibold">Challenges</th>
                  <th className="px-4 py-3 font-semibold">Verified</th>
                  <th className="px-4 py-3 font-semibold">Active Projects</th>
                  <th className="px-4 py-3 font-semibold">Affected Population</th>
                  <th className="px-4 py-3 font-semibold">Avg Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.by_district.map((d) => (
                  <tr key={d.district}>
                    <td className="px-4 py-3 font-bold text-navy-950">{d.district}</td>
                    <td className="px-4 py-3">{d.challenges}</td>
                    <td className="px-4 py-3 text-teal-700 font-semibold">{d.verified}</td>
                    <td className="px-4 py-3">{d.active_projects}</td>
                    <td className="px-4 py-3">{d.affected_population.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 w-40"><ProgressBar value={d.avg_progress} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'universities' && analytics && (
        <div className="grid gap-5 md:grid-cols-2">
          {analytics.universities.map((u) => (
            <div key={u.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-navy-950">{u.name}</h3>
                  <p className="text-xs text-slate-500">{u.district} · {u.accreditation} · {u.active_labs} Labs</p>
                </div>
                <span className="rounded bg-navy-900 px-2 py-0.5 text-[11px] font-bold text-white">{u.code}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {u.expertise_areas.map((ex) => (
                  <span key={ex} className="rounded-full bg-teal-50 border border-teal-200 px-2 py-0.5 text-[11px] text-teal-800">
                    {ex}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                <div>Projects: <strong>{u.active_projects}/{u.max_capacity}</strong></div>
                <div>Teams: <strong>{u.team_count}</strong></div>
                <div>Funding: <strong className="text-emerald-700">{formatINR(u.funding_inr)}</strong></div>
              </div>
              <ProgressBar value={u.avg_progress} label="Average Project Progress" />
            </div>
          ))}
        </div>
      )}

      {activeTab === 'industries' && analytics && (
        <div className="grid gap-5 md:grid-cols-3">
          {analytics.industries.map((ind) => (
            <div key={ind.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div>
                <h3 className="font-display text-base font-bold text-navy-950">{ind.name}</h3>
                <p className="text-xs font-medium text-indigo-700">{ind.sector}</p>
                <p className="text-xs text-slate-500">HQ: {ind.headquarters}</p>
              </div>
              <div className="space-y-1 text-xs border-t border-slate-100 pt-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">CSR Budget</span>
                  <span className="font-bold text-navy-950">{formatINR(ind.csr_budget_inr)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Committed</span>
                  <span className="font-bold text-emerald-700">{formatINR(ind.committed_funding_inr)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Active Collabs</span>
                  <span className="font-bold text-navy-950">{ind.active_collaborations}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'impact' && analytics && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-950">Social Impact Funnel &amp; Outcome Report</h2>
            <p className="text-xs text-slate-500">Live aggregation across all citizen submissions, university projects, and industry partnerships.</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.impact_summary}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Records" fill="#0d8a84" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Government Verification Modal */}
      <Modal
        open={selected !== null}
        title={selected ? `Verify ${selected.reference_code}` : ''}
        subtitle={selected?.title}
        onClose={() => setSelected(null)}
        wide
      >
        {selected && (
          <div className="space-y-4">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs text-slate-700 leading-relaxed">
              {selected.description}
            </div>

            {selected.ai_priority_reasons.length > 0 && (
              <div className="rounded-lg border border-teal-200 bg-teal-50/60 p-3 text-xs">
                <p className="font-bold text-teal-900">
                  AI Priority Reasoning (Score: {selected.ai_priority_score}/100 — {selected.ai_priority_level.toUpperCase()})
                </p>
                <ul className="mt-1 space-y-0.5 text-teal-800">
                  {selected.ai_priority_reasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
            )}

            {selected.ai_duplicate_matches.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs">
                <p className="font-bold text-amber-900">Potential Duplicate Reports Detected (TF-IDF)</p>
                <ul className="mt-1 space-y-1 text-amber-800">
                  {selected.ai_duplicate_matches.map((d) => (
                    <li key={d.challenge_id}>
                      • <strong>{d.reference_code}</strong>: {d.title} ({d.similarity_percent}% match)
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Assign Matched University</label>
                <select
                  value={assignUniId}
                  onChange={(e) => setAssignUniId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Verify without assigning yet</option>
                  {universities.map((u) => {
                    const match = selected.ai_matched_universities.find((m) => m.university_id === u.id)
                    return (
                      <option key={u.id} value={u.id}>
                        {u.name} {match ? `(Match: ${match.match_score} pts)` : ''}
                      </option>
                    )
                  })}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Priority Level</label>
                <select
                  value={priorityOverride}
                  onChange={(e) => setPriorityOverride(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Official Verification Remarks</label>
              <textarea
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Provide verification notes, assignment directive, or requested information..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => submitVerification('approve')}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                Approve &amp; Verify
              </button>
              <button
                type="button"
                onClick={() => submitVerification('request_info')}
                className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
              >
                Request More Info
              </button>
              <button
                type="button"
                onClick={() => submitVerification('reject')}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
              >
                Reject Challenge
              </button>
            </div>
          </div>
        )}
      </Modal>
    </PortalLayout>
  )
}
