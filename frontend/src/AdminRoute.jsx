
import { Navigate } from 'react-router-dom'

export default function AdminRoute({ children }) {
  let token = null
  let role = null

  try {
    const stored = JSON.parse(
      localStorage.getItem('cipher-auth-storage') || '{}'
    )

    // Read authentication information
    // from the persisted application state
    const auth = stored.state || {}

    token = auth.token
    role = auth.role

  } catch (error) {
    console.error('Unable to read authentication state')
  }

  if (!token) {
    return <Navigate to="/" replace />
  }

  if (role !== 'admin') {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
