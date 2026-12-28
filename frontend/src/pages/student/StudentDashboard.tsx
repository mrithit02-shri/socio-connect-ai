import { useCallback, useEffect, useState } from 'react'
import {
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Search,
  Send,
  UserPlus,
  Users,
} from 'lucide-react'
import { apiRequest } from '../../api/client'
import { Modal } from '../../components/Modal'
import { PortalLayout, type NavItem } from '../../components/PortalLayout'
import { ProgressBar } from '../../components/ProgressBar'
import { StatCard } from '../../components/StatCard'
import { StatusBadge } from '../../components/StatusBadge'
import { formatDate, formatINR } from '../../constants'
import type { Project, ProjectApplication, Team } from '../../types'

export function StudentDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [projects, setProjects] = useState<Project[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [applications, setApplications] = useState<ProjectApplication[]>([])
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [toast, setToast] = useState('')

  // Modals / forms
  const [applyModal, setApplyModal] = useState<Project | null>(null)
  const [applyStatement, setApplyStatement] = useState('')
  const [applySkills, setApplySkills] = useState('')

  const [createTeamOpen, setCreateTeamOpen] = useState(false)
  const [teamName, setTeamName] = useState('')
  const [teamProjectId, setTeamProjectId] = useState('')
  const [teamDesc, setTeamDesc] = useState('')

  const [joinCode, setJoinCode] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [chatText, setChatText] = useState('')
  const [chatType, setChatType] = useState<'chat' | 'update'>('chat')

  // Submission form
  const [subProjectId, setSubProjectId] = useState('')
  const [subType, setSubType] = useState<'proposal' | 'progress_update' | 'final_solution'>('proposal')
  const [subTitle, setSubTitle] = useState('')
  const [subSummary, setSubSummary] = useState('')
  const [subUrl, setSubUrl] = useState('')

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(''), 4000)
  }

  const loadData = useCallback(async () => {
    try {
      const [pData, tData, aData] = await Promise.all([
        apiRequest<Project[]>('/api/projects'),
        apiRequest<Team[]>('/api/teams?mine=true'),
        apiRequest<ProjectApplication[]>('/api/projects/my-applications'),
      ])
      setProjects(pData)
      setTeams(tData)
      setApplications(aData)
      if (tData.length > 0 && !selectedTeamId) setSelectedTeamId(tData[0].id)
      if (pData.length > 0 && !teamProjectId) setTeamProjectId(String(pData[0].id))
      if (pData.length > 0 && !subProjectId) setSubProjectId(String(pData[0].id))
    } catch {
      // ignore
    }
  }, [selectedTeamId, teamProjectId, subProjectId])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const openProjectDetail = async (id: number) => {
    const full = await apiRequest<Project>(`/api/projects/${id}`)
    setSelectedProject(full)
  }

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!applyModal) return
    try {
      await apiRequest(`/api/projects/${applyModal.id}/apply`, {
        method: 'POST',
        body: JSON.stringify({
          statement: applyStatement,
          skills: applySkills,
          team_id: teams.find((t) => t.project_id === applyModal.id)?.id || null,
        }),
      })
      setApplyModal(null)
      setApplyStatement('')
      setApplySkills('')
      await loadData()
      showToast('Application submitted to university faculty.')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not apply.')
    }
  }

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const created = await apiRequest<Team>('/api/teams', {
        method: 'POST',
        body: JSON.stringify({
          project_id: Number(teamProjectId),
          name: teamName,
          description: teamDesc,
        }),
      })
      setCreateTeamOpen(false)
      setTeamName('')
      setTeamDesc('')
      await loadData()
      setSelectedTeamId(created.id)
      showToast(`Team '${created.name}' created! Invite code: ${created.invite_code}`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create team.')
    }
  }

  const handleJoinTeam = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const joined = await apiRequest<Team>('/api/teams/join', {
        method: 'POST',
        body: JSON.stringify({ invite_code: joinCode }),
      })
      setJoinCode('')
      await loadData()
      setSelectedTeamId(joined.id)
      showToast(`Joined team '${joined.name}'.`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid invite code.')
    }
  }

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTeamId) return
    try {
      const res = await apiRequest<{ message: string }>(`/api/teams/${selectedTeamId}/invite`, {
        method: 'POST',
        body: JSON.stringify({ email: inviteEmail }),
      })
      setInviteEmail('')
      showToast(res.message)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not send invite.')
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTeamId || !chatText.trim()) return
    try {
      await apiRequest(`/api/teams/${selectedTeamId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: chatText.trim(), message_type: chatType }),
      })
      setChatText('')
      await loadData()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send message.')
    }
  }

  const handleSubmission = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await apiRequest(`/api/projects/${subProjectId}/submissions`, {
        method: 'POST',
        body: JSON.stringify({
          submission_type: subType,
          title: subTitle,
          summary: subSummary,
          document_url: subUrl,
        }),
      })
      setSubTitle('')
      setSubSummary('')
      setSubUrl('')
      await loadData()
      showToast('Proposal / solution submitted successfully.')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Submission failed.')
    }
  }

  const toggleMilestone = async (projectId: number, milestoneId: number, current: string) => {
    const next = current === 'completed' ? 'in_progress' : 'completed'
    try {
      const updated = await apiRequest<Project>(`/api/projects/${projectId}/milestones/${milestoneId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      })
      setSelectedProject(updated)
      await loadData()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update milestone.')
    }
  }

  const activeTeam = teams.find((t) => t.id === selectedTeamId) || teams[0] || null
  const filteredProjects = projects.filter((p) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.district.toLowerCase().includes(q)
    )
  })

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Available Projects', icon: Briefcase, badge: projects.length },
    { id: 'teams', label: 'My Teams & Invites', icon: Users, badge: teams.length },
    { id: 'chat', label: 'Team Chat & Updates', icon: MessageSquare },
    { id: 'applications', label: 'My Applications', icon: ClipboardCheck, badge: applications.length },
    { id: 'submissions', label: 'Proposals & Solutions', icon: FileUp },
  ]

  return (
    <PortalLayout
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      pageTitle="Student Innovation Portal"
      pageSubtitle="Collaborate in teams to solve verified real-world societal challenges"
      headerActions={
        <button
          type="button"
          onClick={() => setCreateTeamOpen(true)}
          className="hidden items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 sm:inline-flex cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Create Team
        </button>
      }
    >
      {toast && (
        <div className="mb-4 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-medium text-teal-900">
          {toast}
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Available Projects" value={projects.length} icon={Briefcase} tone="teal" />
            <StatCard label="My Teams" value={teams.length} icon={Users} tone="navy" />
            <StatCard label="Applications Sent" value={applications.length} icon={ClipboardCheck} tone="sky" />
            <StatCard
              label="Approved Teams"
              value={teams.filter((t) => t.status === 'approved').length}
              icon={CheckCircle2}
              tone="emerald"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold text-navy-950">Open Societal Projects</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('projects')}
                  className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
                >
                  Browse all
                </button>
              </div>
              <div className="space-y-3">
                {projects.slice(0, 3).map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-4 hover:border-teal-300 transition">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-teal-700">{p.code}</span>
                        <h3 className="text-sm font-bold text-navy-950">{p.title}</h3>
                        <p className="text-xs text-slate-500">{p.university_name} · {p.district}</p>
                      </div>
                      <StatusBadge value={p.status} />
                    </div>
                    <div className="mt-3">
                      <ProgressBar value={p.progress_percent} label="Project Progress" />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openProjectDetail(p.id)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => setApplyModal(p)}
                        className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
                      >
                        Apply Now
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <h2 className="font-display text-base font-bold text-navy-950 mb-3">Active Team Snapshot</h2>
              {activeTeam ? (
                <div className="space-y-4">
                  <div className="rounded-lg bg-slate-50 p-3.5 border border-slate-200">
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-sm text-navy-950">{activeTeam.name}</p>
                      <StatusBadge value={activeTeam.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{activeTeam.project_title}</p>
                    <p className="mt-2 text-xs text-slate-500">
                      Invite Code: <span className="rounded bg-navy-900 px-1.5 py-0.5 font-mono font-bold text-white">{activeTeam.invite_code}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500 mb-2">Recent Team Messages</p>
                    <div className="space-y-2">
                      {activeTeam.messages.slice(-3).map((m) => (
                        <div key={m.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs">
                          <span className="font-semibold text-navy-950">{m.sender_name}: </span>
                          <span className="text-slate-600">{m.content}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('chat')}
                    className="w-full rounded-lg bg-navy-900 py-2 text-xs font-bold text-white hover:bg-navy-800 cursor-pointer"
                  >
                    Open Team Chat
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Join or create a team to start collaborating.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'projects' && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects by title, category, or district..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {filteredProjects.map((p) => (
              <div key={p.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-teal-700">{p.code}</span>
                    <h3 className="mt-0.5 font-display text-base font-bold text-navy-950">{p.title}</h3>
                    <p className="text-xs text-slate-500">{p.university_name}</p>
                  </div>
                  <StatusBadge value={p.status} />
                </div>
                <p className="mt-2.5 flex-1 text-xs leading-relaxed text-slate-600">{p.summary}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.required_skills.map((sk) => (
                    <span key={sk} className="rounded-full bg-teal-50 border border-teal-200 px-2 py-0.5 text-[11px] font-medium text-teal-800">
                      {sk}
                    </span>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  <div>District: <strong className="text-navy-900">{p.district}</strong></div>
                  <div>Funding: <strong className="text-emerald-700">{formatINR(p.total_funding_inr)}</strong></div>
                  <div>Mentor: <strong className="text-navy-900">{p.faculty_mentor_name || 'TBA'}</strong></div>
                  <div>Max Team: <strong className="text-navy-900">{p.max_team_size} members</strong></div>
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => openProjectDetail(p.id)}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-navy-950 hover:bg-slate-50 cursor-pointer"
                  >
                    Details &amp; Milestones
                  </button>
                  <button
                    type="button"
                    onClick={() => setApplyModal(p)}
                    className="flex-1 rounded-lg bg-teal-600 px-3 py-2 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
                  >
                    Apply to Project
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'teams' && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-display text-sm font-bold text-navy-950">Join Existing Team via Invite Code</h3>
              <form onSubmit={handleJoinTeam} className="mt-3 flex gap-2">
                <input
                  type="text"
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Enter 6-char code (e.g. HYDR26)"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800 cursor-pointer"
                >
                  Join Team
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-sm font-bold text-navy-950">Start a New Student Team</h3>
                <p className="mt-1 text-xs text-slate-500">Create a team for any published societal project and invite classmates.</p>
              </div>
              <button
                type="button"
                onClick={() => setCreateTeamOpen(true)}
                className="shrink-0 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
              >
                + Create Team
              </button>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {teams.map((t) => (
              <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-navy-950">{t.name}</h3>
                    <p className="text-xs text-teal-700 font-semibold">{t.project_code} — {t.project_title}</p>
                  </div>
                  <StatusBadge value={t.status} />
                </div>
                <p className="text-xs text-slate-600">{t.description}</p>
                <div className="rounded-lg bg-slate-50 p-3 flex items-center justify-between text-xs border border-slate-200">
                  <span className="text-slate-600">Team Invite Code</span>
                  <span className="font-mono font-bold text-navy-950">{t.invite_code}</span>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase text-slate-500 mb-2">Members ({t.members.length})</p>
                  <ul className="space-y-1.5">
                    {t.members.map((m) => (
                      <li key={m.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs">
                        <div>
                          <p className="font-semibold text-navy-950">{m.full_name}</p>
                          <p className="text-slate-500">{m.email}</p>
                        </div>
                        <span className="rounded bg-teal-50 px-2 py-0.5 font-medium text-teal-800">{m.role_title}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <form
                  onSubmit={(e) => {
                    setSelectedTeamId(t.id)
                    void handleInvite(e)
                  }}
                  className="flex gap-2 pt-2 border-t border-slate-100"
                >
                  <input
                    type="email"
                    required
                    value={selectedTeamId === t.id ? inviteEmail : ''}
                    onFocus={() => setSelectedTeamId(t.id)}
                    onChange={(e) => {
                      setSelectedTeamId(t.id)
                      setInviteEmail(e.target.value)
                    }}
                    placeholder="Invite classmate by email"
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Invite
                  </button>
                </form>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'chat' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4 space-y-2">
            <h3 className="text-xs font-bold uppercase text-slate-500 mb-2">Your Teams</h3>
            {teams.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTeamId(t.id)}
                className={`w-full rounded-lg p-3 text-left transition cursor-pointer ${
                  activeTeam?.id === t.id ? 'bg-teal-600 text-white' : 'bg-slate-50 text-navy-950 hover:bg-slate-100'
                }`}
              >
                <p className="text-sm font-bold">{t.name}</p>
                <p className={`text-xs ${activeTeam?.id === t.id ? 'text-teal-100' : 'text-slate-500'}`}>
                  {t.messages.length} messages · {t.project_code}
                </p>
              </button>
            ))}
          </div>

          <div className="flex flex-col rounded-xl border border-slate-200 bg-white lg:col-span-8 h-[520px]">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h3 className="font-display text-sm font-bold text-navy-950">
                {activeTeam ? `${activeTeam.name} — Chat & Updates` : 'Select a team'}
              </h3>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {activeTeam?.messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl border p-3 text-xs ${
                    m.message_type === 'update'
                      ? 'border-teal-200 bg-teal-50/70'
                      : m.message_type === 'system'
                      ? 'border-slate-200 bg-slate-100 text-slate-600'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-navy-950">
                      {m.sender_name}
                      {m.message_type === 'update' && (
                        <span className="ml-2 rounded bg-teal-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          UPDATE
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-slate-400">{formatDate(m.created_at)}</span>
                  </div>
                  <p className="mt-1 text-slate-700">{m.content}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendMessage} className="border-t border-slate-200 p-3 flex flex-wrap gap-2">
              <select
                value={chatType}
                onChange={(e) => setChatType(e.target.value as 'chat' | 'update')}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold"
              >
                <option value="chat">Chat</option>
                <option value="update">Project Update</option>
              </select>
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Write a message or progress update..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'applications' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-bold text-navy-950">My Project Applications</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Project</th>
                  <th className="px-4 py-3 font-semibold">University</th>
                  <th className="px-4 py-3 font-semibold">Skills</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Applied</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3">
                      <p className="text-xs font-bold text-teal-700">{a.project_code}</p>
                      <p className="font-semibold text-navy-950">{a.project_title}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{a.university_name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{a.skills}</td>
                    <td className="px-4 py-3"><StatusBadge value={a.status} /></td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(a.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'submissions' && (
        <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-navy-950">Submit Proposal or Final Solution</h2>
          <p className="mt-1 text-xs text-slate-500">Upload project proposals, sprint updates, or final deliverables for faculty review.</p>
          <form onSubmit={handleSubmission} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Project *</label>
                <select
                  value={subProjectId}
                  onChange={(e) => setSubProjectId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.code} — {p.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Submission Type *</label>
                <select
                  value={subType}
                  onChange={(e) => setSubType(e.target.value as 'proposal' | 'progress_update' | 'final_solution')}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="proposal">Project Proposal</option>
                  <option value="progress_update">Progress Update</option>
                  <option value="final_solution">Final Solution</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Title *</label>
              <input
                type="text"
                required
                value={subTitle}
                onChange={(e) => setSubTitle(e.target.value)}
                placeholder="e.g., Final Sensor Calibration & Pilot Report"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Executive Summary *</label>
              <textarea
                required
                rows={4}
                value={subSummary}
                onChange={(e) => setSubSummary(e.target.value)}
                placeholder="Summarize technical approach, outcomes, test data, and deployment plan..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Document / Repository URL</label>
              <input
                type="url"
                value={subUrl}
                onChange={(e) => setSubUrl(e.target.value)}
                placeholder="https://github.com/... or Google Drive report link"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-teal-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-700 cursor-pointer"
            >
              Submit Deliverable
            </button>
          </form>
        </div>
      )}

      {/* Project Detail Modal */}
      <Modal
        open={selectedProject !== null}
        title={selectedProject ? `${selectedProject.code} — ${selectedProject.title}` : ''}
        subtitle={selectedProject?.university_name}
        onClose={() => setSelectedProject(null)}
        wide
      >
        {selectedProject && (
          <div className="space-y-5">
            <p className="text-sm text-slate-700 leading-relaxed">{selectedProject.summary}</p>
            <ProgressBar value={selectedProject.progress_percent} label="Overall Completion" size="md" />
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Milestones (click to toggle status)</h4>
              <div className="space-y-2">
                {selectedProject.milestones.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-navy-950">{m.title}</p>
                      <p className="text-slate-500">{m.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleMilestone(selectedProject.id, m.id, m.status)}
                      className="cursor-pointer"
                    >
                      <StatusBadge value={m.status} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Apply Modal */}
      <Modal
        open={applyModal !== null}
        title={`Apply to ${applyModal?.code || ''}`}
        subtitle={applyModal?.title}
        onClose={() => setApplyModal(null)}
      >
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Your Skills</label>
            <input
              type="text"
              value={applySkills}
              onChange={(e) => setApplySkills(e.target.value)}
              placeholder="e.g., React, Python, IoT, Field Research"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Statement of Interest *</label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={applyStatement}
              onChange={(e) => setApplyStatement(e.target.value)}
              placeholder="Why would you like to contribute to this societal project?"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700 cursor-pointer"
          >
            Submit Application
          </button>
        </form>
      </Modal>

      {/* Create Team Modal */}
      <Modal open={createTeamOpen} title="Create a New Innovation Team" onClose={() => setCreateTeamOpen(false)}>
        <form onSubmit={handleCreateTeam} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Select Project *</label>
            <select
              value={teamProjectId}
              onChange={(e) => setTeamProjectId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.code} — {p.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Team Name *</label>
            <input
              type="text"
              required
              minLength={3}
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="e.g., AquaPulse Innovators"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Team Focus / Description</label>
            <textarea
              rows={3}
              value={teamDesc}
              onChange={(e) => setTeamDesc(e.target.value)}
              placeholder="Briefly describe your team's strengths..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700 cursor-pointer"
          >
            Create Team &amp; Generate Invite Code
          </button>
        </form>
      </Modal>
    </PortalLayout>
  )
}
