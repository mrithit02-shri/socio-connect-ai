import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ROLE_CONFIGS } from '../constants'
import type { UserRole } from '../types'

interface ProtectedRouteProps {
  allowedRole: UserRole
  children: React.ReactNode
}

export function ProtectedRoute({ allowedRole, children }: ProtectedRouteProps) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-navy-900 border-t-teal-500" />
          <p className="text-sm font-medium text-slate-600">Verifying session...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to={ROLE_CONFIGS[allowedRole].loginPath} state={{ from: location.pathname }} replace />
  }

  if (user.role !== allowedRole) {
    return <Navigate to={ROLE_CONFIGS[user.role].basePath} replace />
  }

  return <>{children}</>
}
