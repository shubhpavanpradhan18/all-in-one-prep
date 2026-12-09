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
import MockTests from './pages/MockTests'
import MockExam from './pages/MockExam'
import MockReport from './pages/MockReport'
import Interviews from './pages/Interviews'
import InterviewRoom from './pages/InterviewRoom'
import InterviewReport from './pages/InterviewReport'
import DesignCases from './pages/DesignCases'
import DesignCase from './pages/DesignCase'
import Placement from './pages/Placement'
import PlacementStudent from './pages/PlacementStudent'
import People from './pages/People'
import Profile from './pages/Profile'
import Communication, { CommunicationReview } from './pages/Communication'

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
            <Route path="/practice/system_design/cases" element={<DesignCases />} />
            <Route path="/practice/system_design/cases/:slug" element={<DesignCase />} />
            <Route path="/practice/:module" element={<ModulePage />} />
            <Route path="/companies" element={<Companies />} />
            <Route path="/mock" element={<MockTests />} />
            <Route path="/mock/report/:id" element={<MockReport />} />
            <Route path="/interview" element={<Interviews />} />
            <Route path="/interview/report/:id" element={<InterviewReport />} />
            <Route path="/resume" element={<ResumeCheck />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/communication" element={<Communication />} />
            <Route path="/communication/review/:id" element={<CommunicationReview />} />
            <Route path="/placement" element={<ProtectedRoute roles={['placement_officer', 'admin']}><Placement /></ProtectedRoute>} />
            <Route path="/placement/students/:id" element={<ProtectedRoute roles={['placement_officer', 'admin']}><PlacementStudent /></ProtectedRoute>} />
            <Route path="/admin/people" element={<ProtectedRoute roles={['admin']}><People /></ProtectedRoute>} />
            <Route path="/contribute" element={
              <ProtectedRoute roles={['contributor', 'admin']}><Contribute /></ProtectedRoute>
            } />
            <Route path="/review" element={
              <ProtectedRoute roles={['admin']}><Review /></ProtectedRoute>
            } />
          </Route>
          {/* The exam screen has no menus and no Prep: focus mode, as in a test hall. */}
          <Route path="/mock/attempt/:id" element={<ProtectedRoute><MockExam /></ProtectedRoute>} />
          <Route path="/interview/:id" element={<ProtectedRoute><InterviewRoom /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
