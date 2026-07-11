import { Navigate, Route, Routes } from 'react-router-dom'
import { getSession } from './api/auth'
import OnboardingGate from './components/OnboardingGate'
import AuthPage from './pages/AuthPage'
import HomePage from './pages/HomePage'
import OnboardingPage from './pages/OnboardingPage'

function PublicRoute({ children }) {
  const session = getSession()
  if (session) {
    return <Navigate to="/" replace />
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
          <OnboardingGate requireComplete={false}>
            <OnboardingPage />
          </OnboardingGate>
        }
      />
      <Route
        path="/"
        element={
          <OnboardingGate requireComplete>
            <HomePage />
          </OnboardingGate>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
