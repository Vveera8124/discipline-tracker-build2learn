import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { getSession } from '../api/auth'
import { hasCompletedOnboarding } from '../api/habits'

function OnboardingGate({ children, requireComplete = true }) {
  const session = getSession()
  const [status, setStatus] = useState(session ? 'checking' : 'missing')

  useEffect(() => {
    if (!session) {
      return
    }

    let cancelled = false
    hasCompletedOnboarding().then((complete) => {
      if (cancelled) return
      setStatus(complete ? 'complete' : 'incomplete')
    })

    return () => {
      cancelled = true
    }
  }, [session])

  if (!session || status === 'missing') {
    return <Navigate to="/login" replace />
  }

  if (status === 'checking') {
    return (
      <div className="route-loading">
        <p>Loading…</p>
      </div>
    )
  }

  if (requireComplete && status === 'incomplete') {
    return <Navigate to="/onboarding" replace />
  }

  if (!requireComplete && status === 'complete') {
    return <Navigate to="/" replace />
  }

  return children
}

export default OnboardingGate
