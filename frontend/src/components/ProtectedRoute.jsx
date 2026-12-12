import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Spinner from './Spinner'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <Spinner label="Checking your session" />
      </main>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return children || <Outlet />
}
