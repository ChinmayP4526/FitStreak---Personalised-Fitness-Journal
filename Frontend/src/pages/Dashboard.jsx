import { Navigate, useNavigate } from 'react-router-dom'
import { getToken, clearToken } from '../api.js'

export default function Dashboard() {
  const navigate = useNavigate()
  if (!getToken()) return <Navigate to="/" replace />

  return (
    <div style={{ textAlign: 'center', padding: 80 }}>
      <h1>Dashboard coming soon 🐰</h1>
      <button onClick={() => { clearToken(); navigate('/') }}>Sign out</button>
    </div>
  )
}
