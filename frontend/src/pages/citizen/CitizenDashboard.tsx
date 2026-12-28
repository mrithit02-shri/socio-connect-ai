import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  Cpu,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  MapPin,
  PlusCircle,
  Upload,
} from 'lucide-react'
import { apiRequest } from '../../api/client'
import { AIInsightPanel } from '../../components/AIInsightPanel'
import { Modal } from '../../components/Modal'
import { PortalLayout, type NavItem } from '../../components/PortalLayout'
import { ProgressBar } from '../../components/ProgressBar'
import { StatCard } from '../../components/StatCard'
import { StatusBadge } from '../../components/StatusBadge'
import { CATEGORIES, DISTRICTS, formatDate } from '../../constants'
import type { AIAnalyzeResponse, Challenge, NotificationItem } from '../../types'

const LIFECYCLE_STAGES = [
  { key: 'submitted', label: 'Submitted' },
  { key: 'verified', label: 'Gov Verified' },
  { key: 'assigned_univ', label: 'Univ Assigned' },
  { key: 'accepted_univ', label: 'Univ Accepted' },
  { key: 'project_active', label: 'Project Active' },
  { key: 'completed', label: 'Completed' },
]

function stageIndex(status: string): number {
  const map: Record<string, number> = {
    submitted: 0,
    info_requested: 0,
    rejected_gov: 0,
    verified: 1,
    assigned_univ: 2,
    accepted_univ: 3,
    rejected_univ: 2,
    project_active: 4,
    completed: 5,
  }
  return map[status] ?? 0
}

export function CitizenDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [selected, setSelected] = useState<Challenge | null>(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState('')

  // Submit form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [district, setDistrict] = useState(DISTRICTS[0])
  const [location, setLocation] = useState('')
  const [affectedPop, setAffectedPop] = useState(1000)
  const [files, setFiles] = useState<File[]>([])
  const [aiResult, setAiResult] = useState<AIAnalyzeResponse | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(''), 4000)
  }

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [chData, nData] = await Promise.all([
        apiRequest<Challenge[]>('/api/challenges?mine=true'),
        apiRequest<{ unread_count: number; items: NotificationItem[] }>('/api/notifications'),
      ])
      setChallenges(chData)
      setNotifications(nData.items)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const runAiCheck = async () => {
    if (title.trim().length < 5 || description.trim().length < 15) {
      setFormError('Enter a brief title and description first to run live NLP analysis.')
      return
    }
    setFormError('')
    setAnalyzing(true)
    try {
      const res = await apiRequest<AIAnalyzeResponse>('/api/ai/analyze', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          district,
          affected_population: Number(affectedPop) || 500,
        }),
      })
      setAiResult(res)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'AI analysis failed.')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleSubmitChallenge = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('title', title.trim())
      fd.append('description', description.trim())
      fd.append('category', category)
      fd.append('district', district)
      fd.append('location', location.trim())
      fd.append('affected_population', String(Number(affectedPop) || 500))
      files.forEach((f) => fd.append('files', f))

      const created = await apiRequest<Challenge>('/api/challenges', {
        method: 'POST',
        body: fd,
      })
      setTitle('')
      setDescription('')
      setLocation('')
      setFiles([])
      setAiResult(null)
      await loadData()
      setActiveTab('challenges')
      setSelected(created)
      showToast(`Challenge ${created.reference_code} submitted and analyzed successfully.`)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not submit challenge.')
    } finally {
      setSubmitting(false)
    }
  }

  const markRead = async (id: number) => {
    await apiRequest(`/api/notifications/${id}/read`, { method: 'POST' })
    await loadData()
  }

  const infoCount = challenges.filter((c) => c.status === 'info_requested').length
  const activeCount = challenges.filter((c) => ['project_active', 'completed'].includes(c.status)).length
  const verifiedCount = challenges.filter(
    (c) => !['submitted', 'rejected_gov', 'info_requested'].includes(c.status),
  ).length

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'submit', label: 'Submit Challenge', icon: PlusCircle },
    { id: 'challenges', label: 'My Challenges', icon: ClipboardList, badge: challenges.length },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: notifications.filter((n) => !n.is_read).length,
    },
  ]

  return (
    <PortalLayout
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      pageTitle="Public / Society Portal"
      pageSubtitle="Report civic challenges and track verified resolution progress"
      headerActions={
        <button
          type="button"
          onClick={() => setActiveTab('submit')}
          className="hidden items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-sky-800 sm:inline-flex cursor-pointer"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          Report Challenge
        </button>
      }
    >
      {toast && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {toast}
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Submitted Challenges" value={challenges.length} icon={ClipboardList} tone="sky" />
            <StatCard label="Gov Verified" value={verifiedCount} icon={CheckCircle2} tone="teal" />
            <StatCard label="Active Projects" value={activeCount} icon={Clock} tone="emerald" />
            <StatCard label="Action / Info Needed" value={infoCount} icon={AlertTriangle} tone="amber" />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold text-navy-950">Recent Challenge Tracking</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('challenges')}
                  className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
              {loading ? (
                <p className="text-sm text-slate-500">Loading your challenges...</p>
              ) : challenges.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
                  <p className="text-sm text-slate-600">You have not submitted any challenges yet.</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('submit')}
                    className="mt-3 rounded-lg bg-sky-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Submit Your First Challenge
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {challenges.slice(0, 4).map((ch) => (
                    <div
                      key={ch.id}
                      onClick={() => setSelected(ch)}
                      className="cursor-pointer rounded-xl border border-slate-200 p-4 transition hover:border-teal-400 hover:bg-slate-50"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-teal-700">{ch.reference_code}</span>
                          <h3 className="text-sm font-bold text-navy-950">{ch.title}</h3>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                            <MapPin className="h-3.5 w-3.5" />
                            {ch.location} ({ch.district})
                          </p>
                        </div>
                        <StatusBadge value={ch.status} />
                      </div>
                      {ch.project_progress !== null && (
                        <div className="mt-3">
                          <ProgressBar value={ch.project_progress} label="Solution Progress" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4 lg:col-span-4">
              <div className="rounded-xl bg-gradient-to-br from-sky-800 to-navy-900 p-5 text-white">
                <h3 className="font-display text-base font-bold">Have a Community Problem?</h3>
                <p className="mt-2 text-xs leading-relaxed text-sky-100">
                  Submit a detailed report with photos, videos, or documents. Our real-time NLP
                  engine checks for duplicates and routes it to the right department.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('submit')}
                  className="mt-4 w-full rounded-lg bg-white px-4 py-2 text-xs font-bold text-navy-950 transition hover:bg-sky-50 cursor-pointer"
                >
                  Submit New Challenge
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="font-display text-sm font-bold text-navy-950 mb-3">Latest Updates</h3>
                <div className="space-y-2.5">
                  {notifications.slice(0, 3).map((n) => (
                    <div key={n.id} className="rounded-lg bg-slate-50 p-3 text-xs">
                      <p className="font-semibold text-navy-950">{n.title}</p>
                      <p className="mt-0.5 text-slate-600">{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'submit' && (
        <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="font-display text-xl font-bold text-navy-950">Submit a Societal Challenge</h2>
            <p className="mt-1 text-xs text-slate-500">
              Provide accurate location details and attach photo, video, or document evidence for faster government verification.
            </p>
          </div>

          {formError && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmitChallenge} className="mt-5 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Challenge Title *</label>
              <input
                type="text"
                required
                minLength={8}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Drinking water pipeline contamination in Ward 18"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Detailed Problem Description *</label>
              <textarea
                required
                minLength={20}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what is happening, how often it occurs, safety or health risks, and what outcome is needed..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Problem Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">District *</label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
                >
                  {DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Affected Residents</label>
                <input
                  type="number"
                  min={1}
                  value={affectedPop}
                  onChange={(e) => setAffectedPop(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Exact Location / Ward / Landmark *</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Ward 18, Near Government School Bus Stop"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Upload Photos, Videos or Documents (Optional, up to 15 MB each)
              </label>
              <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 transition hover:border-teal-500 hover:bg-teal-50/40">
                <Upload className="h-6 w-6 text-slate-500" />
                <span className="mt-1.5 text-xs font-semibold text-navy-900">
                  Click to attach images, videos, PDFs or docs
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*,.pdf,.doc,.docx,.txt,.csv,.xlsx"
                  className="hidden"
                  onChange={(e) => setFiles(Array.from(e.target.files || []))}
                />
              </label>
              {files.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {files.map((f, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <ImageIcon className="h-3 w-3" />
                      {f.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Live AI Pre-Check */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="text-xs font-bold text-navy-950">Run Live AI Pre-Submission Check</p>
                <p className="text-[11px] text-slate-500">
                  Checks category confidence, duplicate reports, priority score, and matching universities.
                </p>
              </div>
              <button
                type="button"
                onClick={runAiCheck}
                disabled={analyzing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600 bg-white px-3.5 py-2 text-xs font-bold text-teal-700 transition hover:bg-teal-50 cursor-pointer disabled:opacity-60"
              >
                <Cpu className="h-4 w-4" />
                {analyzing ? 'Analyzing...' : 'Analyze with NLP Engine'}
              </button>
            </div>

            {aiResult && (
              <AIInsightPanel
                analysis={aiResult}
                onSelectCategory={(cat) => setCategory(cat)}
              />
            )}

            <div className="flex justify-end gap-3 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-sky-700 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Societal Challenge'}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'challenges' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-950">My Submitted Challenges</h2>
            <span className="text-xs font-medium text-slate-500">{challenges.length} records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Reference</th>
                  <th className="px-4 py-3 font-semibold">Challenge</th>
                  <th className="px-4 py-3 font-semibold">Category &amp; District</th>
                  <th className="px-4 py-3 font-semibold">Priority</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Progress</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {challenges.map((ch) => (
                  <tr key={ch.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs font-bold text-teal-700 whitespace-nowrap">{ch.reference_code}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy-950">{ch.title}</p>
                      <p className="text-xs text-slate-500">{formatDate(ch.created_at)}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-slate-800">{ch.category}</p>
                      <p className="text-slate-500">{ch.district}</p>
                    </td>
                    <td className="px-4 py-3"><StatusBadge value={ch.priority} /></td>
                    <td className="px-4 py-3"><StatusBadge value={ch.status} /></td>
                    <td className="px-4 py-3 w-36">
                      {ch.project_progress !== null ? (
                        <ProgressBar value={ch.project_progress} label="" />
                      ) : (
                        <span className="text-xs text-slate-400">Pending launch</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(ch)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-100 cursor-pointer"
                      >
                        Track
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-bold text-navy-950">Notifications &amp; Verification Updates</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className={`flex items-start justify-between gap-4 p-4 ${n.is_read ? '' : 'bg-teal-50/50'}`}>
                  <div>
                    <p className="text-sm font-bold text-navy-950">{n.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{formatDate(n.created_at)}</p>
                  </div>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="shrink-0 rounded-lg border border-teal-200 bg-white px-2.5 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50 cursor-pointer"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Challenge Detail & Tracking Modal */}
      <Modal
        open={selected !== null}
        title={selected ? `${selected.reference_code} — Challenge Status` : ''}
        subtitle={selected?.title}
        onClose={() => setSelected(null)}
        wide
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={selected.status} />
              <StatusBadge value={selected.priority} />
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                {selected.category}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                {selected.district}
              </span>
            </div>

            {/* Lifecycle stepper */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase text-slate-500 mb-3">Project Lifecycle Tracking</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                {LIFECYCLE_STAGES.map((st, idx) => {
                  const currentIdx = stageIndex(selected.status)
                  const done = idx <= currentIdx
                  return (
                    <div
                      key={st.key}
                      className={`rounded-lg border px-2 py-2 text-center text-[11px] font-semibold ${
                        done
                          ? 'border-teal-500 bg-teal-600 text-white'
                          : 'border-slate-200 bg-white text-slate-400'
                      }`}
                    >
                      {st.label}
                    </div>
                  )
                })}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500">Description</h4>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">{selected.description}</p>
            </div>

            {selected.gov_remarks && (
              <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
                <p className="text-xs font-bold text-sky-900">Government Verification Remarks</p>
                <p className="mt-1 text-xs text-sky-800">{selected.gov_remarks}</p>
              </div>
            )}

            {selected.assigned_university_name && (
              <div className="rounded-xl border border-teal-200 bg-teal-50 p-4">
                <p className="text-xs font-bold text-teal-900">Assigned University: {selected.assigned_university_name}</p>
                {selected.univ_remarks && <p className="mt-1 text-xs text-teal-800">{selected.univ_remarks}</p>}
                {selected.project_progress !== null && (
                  <div className="mt-3">
                    <ProgressBar value={selected.project_progress} label={`Project ${selected.project_code || ''} Progress`} size="md" />
                  </div>
                )}
              </div>
            )}

            {selected.attachments.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Uploaded Evidence</h4>
                <div className="flex flex-wrap gap-2">
                  {selected.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-100"
                    >
                      <FileText className="h-3.5 w-3.5 text-teal-600" />
                      {att.original_filename}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </PortalLayout>
  )
}
