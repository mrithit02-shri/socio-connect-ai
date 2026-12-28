import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import { CitizenDashboard } from './pages/citizen/CitizenDashboard'
import { GovernmentDashboard } from './pages/government/GovernmentDashboard'
import { IndustryDashboard } from './pages/industry/IndustryDashboard'
import { LandingPage } from './pages/LandingPage'
import { RoleLoginPage } from './pages/RoleLoginPage'
import { StudentDashboard } from './pages/student/StudentDashboard'
import { UniversityDashboard } from './pages/university/UniversityDashboard'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login/:role" element={<RoleLoginPage />} />

          <Route
            path="/student/*"
            element={
              <ProtectedRoute allowedRole="student">
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/citizen/*"
            element={
              <ProtectedRoute allowedRole="citizen">
                <CitizenDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/industry/*"
            element={
              <ProtectedRoute allowedRole="industry">
                <IndustryDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/university/*"
            element={
              <ProtectedRoute allowedRole="university">
                <UniversityDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/government/*"
            element={
              <ProtectedRoute allowedRole="government">
                <GovernmentDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
