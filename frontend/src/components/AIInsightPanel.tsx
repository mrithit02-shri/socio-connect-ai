import { AlertTriangle, Building2, CheckCircle2, Cpu, Gauge, Sparkles } from 'lucide-react'
import type { AIAnalyzeResponse } from '../types'
import { StatusBadge } from './StatusBadge'

interface AIInsightPanelProps {
  analysis: AIAnalyzeResponse
  onSelectCategory?: (category: string) => void
}

export function AIInsightPanel({ analysis, onSelectCategory }: AIInsightPanelProps) {
  return (
    <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-navy-950 font-semibold text-sm">
          <Cpu className="h-4 w-4 text-teal-700" />
          <span>Live NLP Analysis Results</span>
        </div>
        <span className="rounded-full bg-white border border-teal-200 px-2.5 py-0.5 text-[11px] font-medium text-teal-800">
          Real-time TF-IDF &amp; Scoring Engine
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {/* Category */}
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            Suggested Category
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-navy-950">{analysis.categorization.suggested_category}</span>
            <span className="rounded bg-teal-100 px-1.5 py-0.5 text-xs font-semibold text-teal-800">
              {Math.round(analysis.categorization.confidence * 100)}% conf.
            </span>
          </div>
          {analysis.categorization.matched_keywords.length > 0 && (
            <p className="mt-1 text-[11px] text-slate-500">
              Keywords: {analysis.categorization.matched_keywords.slice(0, 5).join(', ')}
            </p>
          )}
          {onSelectCategory && (
            <button
              type="button"
              onClick={() => onSelectCategory(analysis.categorization.suggested_category)}
              className="mt-2 text-xs font-semibold text-teal-700 hover:text-teal-900 underline cursor-pointer"
            >
              Apply suggested category
            </button>
          )}
        </div>

        {/* Priority */}
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase">
            <Gauge className="h-3.5 w-3.5 text-navy-800" />
            Priority Recommendation
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <StatusBadge value={analysis.priority.priority_level} />
            <span className="text-xs font-bold text-navy-900">Score: {analysis.priority.priority_score}/100</span>
          </div>
          <ul className="mt-1.5 space-y-0.5 text-[11px] text-slate-600">
            {analysis.priority.reasons.slice(0, 2).map((r, idx) => (
              <li key={idx}>• {r}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Duplicate Detection */}
      <div className="rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase">
          {analysis.duplicates.length > 0 ? (
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          )}
          Duplicate Detection (TF-IDF Cosine Similarity)
        </div>
        {analysis.duplicates.length === 0 ? (
          <p className="mt-1 text-xs text-emerald-700 font-medium">
            No similar existing challenges exceeded the similarity threshold.
          </p>
        ) : (
          <div className="mt-2 space-y-1.5">
            {analysis.duplicates.map((d) => (
              <div
                key={d.challenge_id}
                className="flex items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-navy-950">{d.reference_code}</span>{' '}
                  <span className="text-slate-700 truncate">{d.title}</span>
                  <span className="ml-1.5 text-slate-500">({d.district})</span>
                </div>
                <span className="shrink-0 rounded bg-amber-200/80 px-1.5 py-0.5 font-bold text-amber-900">
                  {d.similarity_percent}% match
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* University Matches */}
      {analysis.university_matches.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase mb-2">
            <Building2 className="h-3.5 w-3.5 text-navy-800" />
            Top Matched Universities
          </div>
          <div className="space-y-1.5">
            {analysis.university_matches.slice(0, 3).map((u) => (
              <div
                key={u.university_id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-navy-950">{u.name}</span>
                  <span className="ml-1.5 text-slate-500">({u.district})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-600">
                    Expertise: {u.expertise_match_percent}%
                  </span>
                  <span className="rounded bg-navy-900 px-1.5 py-0.5 font-semibold text-white">
                    {u.match_score} pts
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
