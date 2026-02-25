import { Navigate, Outlet } from 'react-router-dom'
import { useSelector } from 'react-redux'

export default function AdminRoute() {
  const { user, access_token } = useSelector((s) => s.auth)
  if (!access_token) return <Navigate to='/login' replace />
  if (!user?.is_staff) return <Navigate to='/dashboard' replace />
  return <Outlet />
}
