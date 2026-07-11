import { Navigate, Route, Routes } from 'react-router-dom'
import { getSession } from './api/auth'
import { hasCompletedOnboarding } from './api/habits'
import AuthPage from './pages/AuthPage'
import HomePage from './pages/HomePage'
import OnboardingPage from './pages/OnboardingPage'

function ProtectedRoute({ children, requireOnboarding = true }) {
  const session = getSession()
  if (!session) {
    return <Navigate to="/login" replace />
  }

  const onboardingDone = hasCompletedOnboarding(session.user.id)
  if (requireOnboarding && !onboardingDone) {
    return <Navigate to="/onboarding" replace />
  }

  return children
}

function OnboardingRoute({ children }) {
  const session = getSession()
  if (!session) {
    return <Navigate to="/login" replace />
  }

  if (hasCompletedOnboarding(session.user.id)) {
    return <Navigate to="/" replace />
  }

  return children
}

function PublicRoute({ children }) {
  const session = getSession()
  if (session) {
    const destination = hasCompletedOnboarding(session.user.id)
      ? '/'
      : '/onboarding'
    return <Navigate to={destination} replace />
  }
  return children
}

function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <AuthPage />
          </PublicRoute>
        }
      />
      <Route
        path="/onboarding"
        element={
          <OnboardingRoute>
            <OnboardingPage />
          </OnboardingRoute>
        }
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <HomePage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
