import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import PrepChat from './components/PrepChat'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import ModulePage from './pages/ModulePage'
import ResumeCheck from './pages/ResumeCheck'
import Companies from './pages/Companies'
import Contribute from './pages/Contribute'
import Review from './pages/Review'

// Every logged-in page shares the top bar and the Prep chat bubble.
function AppShell() {
  return (
    <ProtectedRoute>
      <Navbar />
      <Outlet />
      <PrepChat />
    </ProtectedRoute>
  )
}

// Logged-in students who open /login go straight to their dashboard.
function PublicOnly({ children }) {
  const { user } = useAuth()
  return user ? <Navigate to="/" replace /> : children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
          <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
          <Route element={<AppShell />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/practice/:module" element={<ModulePage />} />
            <Route path="/companies" element={<Companies />} />
            <Route path="/resume" element={<ResumeCheck />} />
            <Route path="/contribute" element={
              <ProtectedRoute roles={['contributor', 'admin']}><Contribute /></ProtectedRoute>
            } />
            <Route path="/review" element={
              <ProtectedRoute roles={['admin']}><Review /></ProtectedRoute>
            } />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
