interface BrandLogoProps {
  dark?: boolean
  compact?: boolean
}

export function BrandLogo({ dark = false, compact = false }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg shadow-sm ${
          dark
            ? 'bg-gradient-to-br from-teal-400 to-teal-600 text-navy-950'
            : 'bg-gradient-to-br from-navy-900 to-teal-600 text-white'
        }`}
      >
        <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M14 3L24 8.5V19.5L14 25L4 19.5V8.5L14 3Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="14" r="3.4" fill="currentColor" />
          <path
            d="M14 7.5V10.6M14 17.4V20.5M8.5 10.8L11.1 12.3M16.9 15.7L19.5 17.2M19.5 10.8L16.9 12.3M11.1 15.7L8.5 17.2"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className={`font-display text-sm font-bold tracking-tight ${dark ? 'text-white' : 'text-navy-950'}`}>
            Societal Innovation
          </div>
          <div className={`text-[11px] font-medium tracking-wide uppercase ${dark ? 'text-teal-300' : 'text-teal-700'}`}>
            Collaboration Portal
          </div>
        </div>
      )}
    </div>
  )
}
