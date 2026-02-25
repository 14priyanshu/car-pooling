/**
 * ProtectedRoute — redirects to /login if user has no access token.
 * After login, restores the originally requested path via `state.from`.
 */
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'

export default function ProtectedRoute() {
  const { access_token } = useSelector((s) => s.auth)
  const location = useLocation()

  if (!access_token) {
    return <Navigate to='/login' state={{ from: location }} replace />
  }
  return <Outlet />
}
