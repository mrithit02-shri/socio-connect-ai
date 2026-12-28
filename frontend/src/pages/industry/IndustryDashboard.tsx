import { useCallback, useEffect, useState } from 'react'
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Handshake,
  IndianRupee,
  LayoutDashboard,
  Search,
} from 'lucide-react'
import { apiRequest } from '../../api/client'
import { Modal } from '../../components/Modal'
import { PortalLayout, type NavItem } from '../../components/PortalLayout'
import { ProgressBar } from '../../components/ProgressBar'
import { StatCard } from '../../components/StatCard'
import { StatusBadge } from '../../components/StatusBadge'
import { SUPPORT_TYPES, formatDate, formatINR } from '../../constants'
import type { IndustryCollaboration, IndustryProfile, Project } from '../../types'

export function IndustryDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [profile, setProfile] = useState<IndustryProfile | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [collabs, setCollabs] = useState<IndustryCollaboration[]>([])
  const [search, setSearch] = useState('')
  const [toast, setToast] = useState('')

  // Collaborate Modal
  const [offerProject, setOfferProject] = useState<Project | null>(null)
  const [supportTypes, setSupportTypes] = useState<string[]>(['mentorship'])
  const [fundingAmount, setFundingAmount] = useState(100000)
  const [proposalMessage, setProposalMessage] = useState('')
  const [resourcesOffered, setResourcesOffered] = useState('')

  // Profile edit
  const [editSector, setEditSector] = useState('')
  const [editHq, setEditHq] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [editBudget, setEditBudget] = useState(0)

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(''), 4000)
  }

  const loadData = useCallback(async () => {
    try {
      const [prof, pData, cData] = await Promise.all([
        apiRequest<IndustryProfile>('/api/industry/profile'),
        apiRequest<Project[]>('/api/projects'),
        apiRequest<IndustryCollaboration[]>('/api/industry/collaborations'),
      ])
      setProfile(prof)
      setEditSector(prof.sector)
      setEditHq(prof.headquarters)
      setEditDesc(prof.description)
      setEditBudget(prof.csr_budget_inr)
      setProjects(pData)
      setCollabs(cData)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const toggleSupport = (id: string) => {
    setSupportTypes((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const handleOfferCollaboration = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!offerProject || supportTypes.length === 0) return
    try {
      await apiRequest('/api/industry/collaborations', {
        method: 'POST',
        body: JSON.stringify({
          project_id: offerProject.id,
          support_types: supportTypes,
          funding_amount_inr: supportTypes.includes('funding') ? Number(fundingAmount) : 0,
          proposal_message: proposalMessage,
          resources_offered: resourcesOffered,
        }),
      })
      setOfferProject(null)
      setProposalMessage('')
      setResourcesOffered('')
      await loadData()
      showToast('Collaboration proposal sent to university management.')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit proposal.')
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await apiRequest('/api/industry/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          sector: editSector,
          headquarters: editHq,
          description: editDesc,
          csr_budget_inr: Number(editBudget) || 0,
        }),
      })
      await loadData()
      showToast('Organisation profile updated successfully.')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.')
    }
  }

  const approvedCollabs = collabs.filter((c) => c.status === 'approved')
  const totalCommitted = approvedCollabs.reduce((s, c) => s + c.funding_amount_inr, 0)

  const filteredProjects = projects.filter((p) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.university_name.toLowerCase().includes(q)
    )
  })

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Browse Projects', icon: Briefcase, badge: projects.length },
    { id: 'collaborations', label: 'Supported Projects', icon: Handshake, badge: collabs.length },
    { id: 'profile', label: 'Organisation Profile', icon: Building2 },
  ]

  return (
    <PortalLayout
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      pageTitle="Industry Collaboration Portal"
      pageSubtitle={profile?.name || 'Partner with universities on verified societal innovation'}
    >
      {toast && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {toast}
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="CSR Budget Pool" value={formatINR(profile?.csr_budget_inr || 0)} icon={IndianRupee} tone="navy" />
            <StatCard label="Committed Funding" value={formatINR(totalCommitted)} icon={CheckCircle2} tone="emerald" />
            <StatCard label="Active Partnerships" value={approvedCollabs.length} icon={Handshake} tone="teal" />
            <StatCard label="University Projects" value={projects.length} icon={Briefcase} tone="sky" />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
              <h2 className="font-display text-base font-bold text-navy-950 mb-4">Your Supported Projects</h2>
              {collabs.length === 0 ? (
                <p className="text-xs text-slate-500">Browse university projects to initiate a collaboration.</p>
              ) : (
                <div className="space-y-3">
                  {collabs.map((c) => (
                    <div key={c.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-indigo-700">{c.project_code}</span>
                          <h3 className="text-sm font-bold text-navy-950">{c.project_title}</h3>
                          <p className="text-xs text-slate-500">{c.university_name}</p>
                        </div>
                        <StatusBadge value={c.status} />
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {c.support_types.map((st) => (
                          <span key={st} className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-medium text-indigo-800 capitalize">
                            {st.replace('_', ' ')}
                          </span>
                        ))}
                        {c.funding_amount_inr > 0 && (
                          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                            {formatINR(c.funding_amount_inr)}
                          </span>
                        )}
                      </div>
                      <div className="mt-3">
                        <ProgressBar value={c.project_progress} label="Project Milestone Progress" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <h2 className="font-display text-base font-bold text-navy-950 mb-3">Organisation Snapshot</h2>
              {profile && (
                <div className="space-y-3 text-xs">
                  <div className="rounded-lg bg-indigo-50/70 border border-indigo-100 p-3.5">
                    <p className="text-sm font-bold text-navy-950">{profile.name}</p>
                    <p className="text-indigo-700 font-medium">{profile.sector}</p>
                    <p className="mt-2 text-slate-600 leading-relaxed">{profile.description}</p>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Headquarters</span>
                    <span className="font-semibold text-navy-950">{profile.headquarters}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Contact Email</span>
                    <span className="font-semibold text-navy-950">{profile.contact_email}</span>
                  </div>
                  <div>
                    <p className="text-slate-500 mb-1.5">Support Capabilities</p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.support_capabilities.map((cap) => (
                        <span key={cap} className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700 capitalize">
                          {cap.replace('_', ' ')}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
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
              placeholder="Search university projects..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {filteredProjects.map((p) => (
              <div key={p.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-indigo-700">{p.code}</span>
                    <h3 className="font-display text-base font-bold text-navy-950">{p.title}</h3>
                    <p className="text-xs text-slate-500">{p.university_name} · {p.district}</p>
                  </div>
                  <StatusBadge value={p.status} />
                </div>
                <p className="mt-2.5 flex-1 text-xs leading-relaxed text-slate-600">{p.summary}</p>
                <div className="mt-3">
                  <ProgressBar value={p.progress_percent} label="Execution Progress" />
                </div>
                <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                  <span className="text-slate-500">
                    Current Funding: <strong className="text-emerald-700">{formatINR(p.total_funding_inr)}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOfferProject(p)}
                    className="rounded-lg bg-indigo-800 px-3.5 py-2 font-bold text-white hover:bg-indigo-900 cursor-pointer"
                  >
                    Offer Collaboration
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'collaborations' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-bold text-navy-950">Collaboration &amp; Sponsorship Tracker</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Project</th>
                  <th className="px-4 py-3 font-semibold">University</th>
                  <th className="px-4 py-3 font-semibold">Support Offered</th>
                  <th className="px-4 py-3 font-semibold">Funding</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {collabs.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3">
                      <p className="text-xs font-bold text-indigo-700">{c.project_code}</p>
                      <p className="font-semibold text-navy-950">{c.project_title}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{c.university_name}</td>
                    <td className="px-4 py-3 text-xs text-slate-700 capitalize">
                      {c.support_types.map((s) => s.replace('_', ' ')).join(', ')}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-emerald-700">{formatINR(c.funding_amount_inr)}</td>
                    <td className="px-4 py-3"><StatusBadge value={c.status} /></td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(c.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-navy-950">Organisation Profile</h2>
          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Organisation Name</label>
              <input
                type="text"
                disabled
                value={profile?.name || ''}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Sector</label>
                <input
                  type="text"
                  value={editSector}
                  onChange={(e) => setEditSector(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Headquarters</label>
                <input
                  type="text"
                  value={editHq}
                  onChange={(e) => setEditHq(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Annual CSR / Innovation Budget (INR)</label>
              <input
                type="number"
                min={0}
                value={editBudget}
                onChange={(e) => setEditBudget(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Organisation Description</label>
              <textarea
                rows={4}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-indigo-800 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-900 cursor-pointer"
            >
              Save Profile Changes
            </button>
          </form>
        </div>
      )}

      {/* Offer Collaboration Modal */}
      <Modal
        open={offerProject !== null}
        title={`Collaborate on ${offerProject?.code || ''}`}
        subtitle={offerProject?.title}
        onClose={() => setOfferProject(null)}
      >
        <form onSubmit={handleOfferCollaboration} className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">Support Types Offered *</p>
            <div className="grid grid-cols-2 gap-2">
              {SUPPORT_TYPES.map((st) => {
                const active = supportTypes.includes(st.id)
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => toggleSupport(st.id)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold text-left transition cursor-pointer ${
                      active
                        ? 'border-indigo-700 bg-indigo-50 text-indigo-900'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {st.label}
                  </button>
                )
              })}
            </div>
          </div>

          {supportTypes.includes('funding') && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">Funding Commitment (INR)</label>
              <input
                type="number"
                min={0}
                value={fundingAmount}
                onChange={(e) => setFundingAmount(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">Equipment / Resources Offered</label>
            <input
              type="text"
              value={resourcesOffered}
              onChange={(e) => setResourcesOffered(e.target.value)}
              placeholder="e.g., Sensor kits, cloud credits, 3 hrs/week mentor time"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Collaboration Proposal *</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={proposalMessage}
              onChange={(e) => setProposalMessage(e.target.value)}
              placeholder="Describe how your organisation will support the student team and faculty..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={supportTypes.length === 0}
            className="w-full rounded-lg bg-indigo-800 py-2.5 text-sm font-bold text-white hover:bg-indigo-900 disabled:opacity-50 cursor-pointer"
          >
            Submit Collaboration Offer
          </button>
        </form>
      </Modal>
    </PortalLayout>
  )
}
