interface StatusBadgeProps {
  value: string
  className?: string
}

const STYLE_MAP: Record<string, string> = {
  // Challenge statuses
  submitted: 'bg-sky-50 text-sky-800 border-sky-200',
  info_requested: 'bg-amber-50 text-amber-800 border-amber-200',
  verified: 'bg-teal-50 text-teal-800 border-teal-200',
  rejected_gov: 'bg-rose-50 text-rose-800 border-rose-200',
  assigned_univ: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  accepted_univ: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  rejected_univ: 'bg-rose-50 text-rose-800 border-rose-200',
  project_active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  completed: 'bg-navy-900 text-white border-navy-900',

  // Project statuses
  open: 'bg-teal-50 text-teal-800 border-teal-200',
  in_progress: 'bg-sky-50 text-sky-800 border-sky-200',
  prototype: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  under_review: 'bg-amber-50 text-amber-800 border-amber-200',

  // Priority
  low: 'bg-slate-100 text-slate-700 border-slate-200',
  medium: 'bg-sky-50 text-sky-800 border-sky-200',
  high: 'bg-amber-50 text-amber-800 border-amber-300',
  critical: 'bg-rose-50 text-rose-800 border-rose-300',

  // Teams & Collabs & Applications
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  accepted: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  reviewed: 'bg-sky-50 text-sky-800 border-sky-200',
  revision_requested: 'bg-orange-50 text-orange-800 border-orange-200',
  declined: 'bg-rose-50 text-rose-800 border-rose-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
}

const LABEL_MAP: Record<string, string> = {
  submitted: 'Submitted',
  info_requested: 'Info Requested',
  verified: 'Gov Verified',
  rejected_gov: 'Rejected (Gov)',
  assigned_univ: 'Assigned to University',
  accepted_univ: 'Accepted by University',
  rejected_univ: 'Declined (Univ)',
  project_active: 'Project Active',
  completed: 'Completed',
  in_progress: 'In Progress',
  under_review: 'Under Review',
  revision_requested: 'Revision Requested',
}

export function StatusBadge({ value, className = '' }: StatusBadgeProps) {
  const key = (value || '').toLowerCase()
  const style = STYLE_MAP[key] || 'bg-slate-100 text-slate-700 border-slate-200'
  const label = LABEL_MAP[key] || key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style} ${className}`}
    >
      {label}
    </span>
  )
}
