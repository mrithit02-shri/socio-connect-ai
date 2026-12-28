import { useCallback, useEffect, useState } from 'react'
import {
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardList,
  Handshake,
  LayoutDashboard,
  Plus,
  Users,
} from 'lucide-react'
import { apiRequest } from '../../api/client'
import { Modal } from '../../components/Modal'
import { PortalLayout, type NavItem } from '../../components/PortalLayout'
import { ProgressBar } from '../../components/ProgressBar'
import { StatCard } from '../../components/StatCard'
import { StatusBadge } from '../../components/StatusBadge'
import { formatINR } from '../../constants'
import type { Challenge, IndustryCollaboration, Project, Team } from '../../types'

export function UniversityDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [collabs, setCollabs] = useState<IndustryCollaboration[]>([])
  const [toast, setToast] = useState('')

  // Modals
  const [publishCh, setPublishCh] = useState<Challenge | null>(null)
  const [pTitle, setPTitle] = useState('')
  const [pSummary, setPSummary] = useState('')
  const [pObjectives, setPObjectives] = useState('')
  const [pSkills, setPSkills] = useState('Python, React, Field Research')
  const [pMentor, setPMentor] = useState('')
  const [pMentorEmail, setPMentorEmail] = useState('')
  const [pTargetDate, setPTargetDate] = useState('2027-06-30')

  const [mentorProject, setMentorProject] = useState<Project | null>(null)
  const [editMentorName, setEditMentorName] = useState('')
  const [editMentorEmail, setEditMentorEmail] = useState('')
  const [editProgress, setEditProgress] = useState(0)

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(''), 4000)
  }

  const loadData = useCallback(async () => {
    try {
      const [cData, pData, tData, colData] = await Promise.all([
        apiRequest<Challenge[]>('/api/challenges'),
        apiRequest<Project[]>('/api/projects'),
        apiRequest<Team[]>('/api/teams'),
        apiRequest<IndustryCollaboration[]>('/api/industry/collaborations'),
      ])
      setChallenges(cData)
      setProjects(pData)
      setTeams(tData)
      setCollabs(colData)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleChallengeDecision = async (chId: number, action: 'accept' | 'reject') => {
    try {
      await apiRequest(`/api/challenges/${chId}/university-action`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          remarks:
            action === 'accept'
              ? 'Accepted by university innovation cell for faculty mentoring and student allocation.'
              : 'Outside current laboratory capacity for this cycle.',
        }),
      })
      await loadData()
      showToast(`Challenge ${action}ed successfully.`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.')
    }
  }

  const openPublishModal = (ch: Challenge) => {
    setPublishCh(ch)
    setPTitle(ch.title)
    setPSummary(ch.description)
    setPObjectives('1. Field assessment & data gathering.\n2. Prototype design.\n3. Pilot validation.')
    setPMentor('')
    setPMentorEmail('')
  }

  const handlePublishProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!publishCh) return
    try {
      await apiRequest('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          challenge_id: publishCh.id,
          title: pTitle,
          summary: pSummary,
          objectives: pObjectives,
          required_skills: pSkills.split(',').map((s) => s.trim()).filter(Boolean),
          faculty_mentor_name: pMentor,
          faculty_mentor_email: pMentorEmail,
          target_date: pTargetDate,
        }),
      })
      setPublishCh(null)
      await loadData()
      setActiveTab('projects')
      showToast('Project published and opened for student innovation teams.')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not publish project.')
    }
  }

  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mentorProject) return
    try {
      await apiRequest(`/api/projects/${mentorProject.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          faculty_mentor_name: editMentorName,
          faculty_mentor_email: editMentorEmail,
          progress_percent: Number(editProgress),
        }),
      })
      setMentorProject(null)
      await loadData()
      showToast('Faculty mentor & project progress updated.')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.')
    }
  }

  const handleTeamReview = async (teamId: number, status: 'approved' | 'revision_requested') => {
    try {
      await apiRequest(`/api/teams/${teamId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          faculty_notes:
            status === 'approved'
              ? 'Team roster approved by university innovation dean.'
              : 'Please add a member with relevant domain expertise and resubmit.',
        }),
      })
      await loadData()
      showToast(`Team marked as ${status.replace('_', ' ')}.`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Review failed.')
    }
  }

  const handleCollabReview = async (collabId: number, status: 'approved' | 'declined') => {
    try {
      await apiRequest(`/api/industry/collaborations/${collabId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          university_notes:
            status === 'approved'
              ? 'Collaboration approved under campus innovation partnership guidelines.'
              : 'Thank you for your offer; not aligned with current milestone needs.',
        }),
      })
      await loadData()
      showToast(`Industry offer ${status}.`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Review failed.')
    }
  }

  const incomingChallenges = challenges.filter((c) =>
    ['assigned_univ', 'verified', 'accepted_univ'].includes(c.status),
  )

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'challenges', label: 'Incoming Challenges', icon: ClipboardList, badge: incomingChallenges.length },
    { id: 'projects', label: 'Published Projects', icon: Briefcase, badge: projects.length },
    { id: 'teams', label: 'Student Teams', icon: Users, badge: teams.filter((t) => t.status === 'pending').length },
    { id: 'industry', label: 'Industry Offers', icon: Handshake, badge: collabs.filter((c) => c.status === 'pending').length },
  ]

  return (
    <PortalLayout
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      pageTitle="University Management Portal"
      pageSubtitle="Accept matched challenges, assign faculty mentors, approve teams & publish projects"
    >
      {toast && (
        <div className="mb-4 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-medium text-teal-900">
          {toast}
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Incoming Challenges" value={incomingChallenges.length} icon={ClipboardList} tone="navy" />
            <StatCard label="Published Projects" value={projects.length} icon={Briefcase} tone="teal" />
            <StatCard label="Pending Teams" value={teams.filter((t) => t.status === 'pending').length} icon={Users} tone="amber" />
            <StatCard label="Industry Offers" value={collabs.length} icon={Handshake} tone="emerald" />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
              <h2 className="font-display text-base font-bold text-navy-950 mb-3">
                Challenges Ready for Action (with AI Match Score)
              </h2>
              <div className="space-y-3">
                {incomingChallenges.slice(0, 4).map((ch) => (
                  <div key={ch.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-teal-700">{ch.reference_code}</span>
                        <h3 className="text-sm font-bold text-navy-950">{ch.title}</h3>
                        <p className="text-xs text-slate-500">{ch.category} · {ch.district}</p>
                      </div>
                      <StatusBadge value={ch.status} />
                    </div>
                    {ch.ai_matched_universities[0] && (
                      <p className="mt-2 text-xs text-slate-600">
                        Top AI Match:{' '}
                        <strong className="text-navy-950">{ch.ai_matched_universities[0].name}</strong>{' '}
                        <span className="rounded bg-navy-900 px-1.5 py-0.5 text-[11px] font-bold text-white">
                          {ch.ai_matched_universities[0].match_score} pts
                        </span>
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {ch.status !== 'accepted_univ' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleChallengeDecision(ch.id, 'accept')}
                            className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
                          >
                            Accept Challenge
                          </button>
                          <button
                            type="button"
                            onClick={() => handleChallengeDecision(ch.id, 'reject')}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {ch.status === 'accepted_univ' && !ch.has_project && (
                        <button
                          type="button"
                          onClick={() => openPublishModal(ch)}
                          className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-navy-800 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Publish as Project
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <h2 className="font-display text-base font-bold text-navy-950 mb-3">Active Projects Monitor</h2>
              <div className="space-y-3">
                {projects.map((p) => (
                  <div key={p.id} className="rounded-lg border border-slate-200 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-teal-700">{p.code}</p>
                        <p className="text-sm font-bold text-navy-950">{p.title}</p>
                        <p className="text-xs text-slate-500">Mentor: {p.faculty_mentor_name || 'Unassigned'}</p>
                      </div>
                      <StatusBadge value={p.status} />
                    </div>
                    <div className="mt-2.5">
                      <ProgressBar value={p.progress_percent} label="Progress" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'challenges' && (
        <div className="space-y-4">
          {challenges.map((ch) => (
            <div key={ch.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-teal-700">{ch.reference_code}</span>
                    <StatusBadge value={ch.priority} />
                    <StatusBadge value={ch.status} />
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-navy-950">{ch.title}</h3>
                  <p className="text-xs text-slate-500">{ch.category} · {ch.district} · Affected: {ch.affected_population.toLocaleString('en-IN')}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['assigned_univ', 'verified'].includes(ch.status) && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleChallengeDecision(ch.id, 'accept')}
                        className="rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChallengeDecision(ch.id, 'reject')}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 cursor-pointer"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {ch.status === 'accepted_univ' && !ch.has_project && (
                    <button
                      type="button"
                      onClick={() => openPublishModal(ch)}
                      className="rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Publish Project Opportunity
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-600">{ch.description}</p>
              {ch.ai_matched_universities.length > 0 && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] font-bold uppercase text-slate-500 mb-2">
                    <Building2 className="inline h-3.5 w-3.5 mr-1 text-teal-600" />
                    AI-Recommended University Matches (Expertise + Proximity + Capacity)
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {ch.ai_matched_universities.slice(0, 3).map((m) => (
                      <div key={m.university_id} className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-navy-950 truncate">{m.name}</span>
                          <span className="shrink-0 rounded bg-navy-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {m.match_score}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Expertise: {m.expertise_match_percent}% · {m.district}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'projects' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-bold text-navy-950">Published University Projects</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Project</th>
                  <th className="px-4 py-3 font-semibold">Faculty Mentor</th>
                  <th className="px-4 py-3 font-semibold">Teams / Apps</th>
                  <th className="px-4 py-3 font-semibold">Funding</th>
                  <th className="px-4 py-3 font-semibold">Progress</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <p className="text-xs font-bold text-teal-700">{p.code}</p>
                      <p className="font-semibold text-navy-950">{p.title}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-navy-900">{p.faculty_mentor_name || 'Unassigned'}</p>
                      <p className="text-slate-500">{p.faculty_mentor_email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{p.team_count} teams · {p.application_count} apps</td>
                    <td className="px-4 py-3 text-xs font-bold text-emerald-700">{formatINR(p.total_funding_inr)}</td>
                    <td className="px-4 py-3 w-36"><ProgressBar value={p.progress_percent} /></td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setMentorProject(p)
                          setEditMentorName(p.faculty_mentor_name)
                          setEditMentorEmail(p.faculty_mentor_email)
                          setEditProgress(p.progress_percent)
                        }}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-950 hover:bg-slate-50 cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'teams' && (
        <div className="grid gap-4 md:grid-cols-2">
          {teams.map((t) => (
            <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-navy-950">{t.name}</h3>
                  <p className="text-xs font-semibold text-teal-700">{t.project_code} — {t.project_title}</p>
                  <p className="text-xs text-slate-500">Lead: {t.leader_name} · {t.members.length} members</p>
                </div>
                <StatusBadge value={t.status} />
              </div>
              <p className="text-xs text-slate-600">{t.description}</p>
              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleTeamReview(t.id, 'approved')}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approve Team
                </button>
                <button
                  type="button"
                  onClick={() => handleTeamReview(t.id, 'revision_requested')}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 cursor-pointer"
                >
                  Request Revision
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'industry' && (
        <div className="space-y-4">
          {collabs.map((c) => (
            <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-indigo-700">{c.project_code}</span>
                  <StatusBadge value={c.status} />
                </div>
                <h3 className="text-base font-bold text-navy-950">{c.industry_name}</h3>
                <p className="text-xs text-slate-500">For project: {c.project_title}</p>
                <p className="text-xs text-slate-700">{c.proposal_message}</p>
                <p className="text-xs font-semibold text-emerald-700">
                  Support: {c.support_types.map((s) => s.replace('_', ' ')).join(', ')} · {formatINR(c.funding_amount_inr)}
                </p>
              </div>
              {c.status === 'pending' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCollabReview(c.id, 'approved')}
                    className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Approve Offer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCollabReview(c.id, 'declined')}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Publish Project Modal */}
      <Modal
        open={publishCh !== null}
        title="Publish Project Opportunity"
        subtitle={publishCh ? `From Challenge ${publishCh.reference_code}` : ''}
        onClose={() => setPublishCh(null)}
        wide
      >
        <form onSubmit={handlePublishProject} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Project Title *</label>
            <input
              type="text"
              required
              value={pTitle}
              onChange={(e) => setPTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Summary *</label>
            <textarea
              required
              rows={3}
              value={pSummary}
              onChange={(e) => setPSummary(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Objectives</label>
            <textarea
              rows={3}
              value={pObjectives}
              onChange={(e) => setPObjectives(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Faculty Mentor Name *</label>
              <input
                type="text"
                required
                value={pMentor}
                onChange={(e) => setPMentor(e.target.value)}
                placeholder="Dr. / Prof. Name"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Faculty Mentor Email</label>
              <input
                type="email"
                value={pMentorEmail}
                onChange={(e) => setPMentorEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Required Skills (comma-separated)</label>
              <input
                type="text"
                value={pSkills}
                onChange={(e) => setPSkills(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Target Completion Date</label>
              <input
                type="date"
                value={pTargetDate}
                onChange={(e) => setPTargetDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-navy-900 py-2.5 text-sm font-bold text-white hover:bg-navy-800 cursor-pointer"
          >
            Publish Project for Students &amp; Industry
          </button>
        </form>
      </Modal>

      {/* Manage Faculty Mentor & Progress Modal */}
      <Modal
        open={mentorProject !== null}
        title={`Manage ${mentorProject?.code || ''}`}
        subtitle={mentorProject?.title}
        onClose={() => setMentorProject(null)}
      >
        <form onSubmit={handleUpdateProject} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Faculty Mentor Name</label>
            <input
              type="text"
              value={editMentorName}
              onChange={(e) => setEditMentorName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Faculty Mentor Email</label>
            <input
              type="email"
              value={editMentorEmail}
              onChange={(e) => setEditMentorEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Progress Percentage ({editProgress}%)
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={editProgress}
              onChange={(e) => setEditProgress(Number(e.target.value))}
              className="mt-2 w-full accent-teal-600"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700 cursor-pointer"
          >
            Save Updates
          </button>
        </form>
      </Modal>
    </PortalLayout>
  )
}
