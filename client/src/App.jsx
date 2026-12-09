import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import PrepChat from './components/PrepChat'
import ErrorBoundary from './components/ErrorBoundary'
import ServerWake from './components/ServerWake'
import PageTitle from './components/PageTitle'
import NotFound from './pages/NotFound'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'

// Pages load on first visit, so the first screen downloads less.
const ModulePage = lazy(() => import('./pages/ModulePage'))
const ResumeCheck = lazy(() => import('./pages/ResumeCheck'))
const Companies = lazy(() => import('./pages/Companies'))
const Contribute = lazy(() => import('./pages/Contribute'))
const Review = lazy(() => import('./pages/Review'))
const MockTests = lazy(() => import('./pages/MockTests'))
const MockExam = lazy(() => import('./pages/MockExam'))
const MockReport = lazy(() => import('./pages/MockReport'))
const Interviews = lazy(() => import('./pages/Interviews'))
const InterviewRoom = lazy(() => import('./pages/InterviewRoom'))
const InterviewReport = lazy(() => import('./pages/InterviewReport'))
const DesignCases = lazy(() => import('./pages/DesignCases'))
const DesignCase = lazy(() => import('./pages/DesignCase'))
const Placement = lazy(() => import('./pages/Placement'))
const PlacementStudent = lazy(() => import('./pages/PlacementStudent'))
const People = lazy(() => import('./pages/People'))
const Profile = lazy(() => import('./pages/Profile'))
const Communication = lazy(() => import('./pages/Communication'))
const CommunicationReview = lazy(() => import('./pages/Communication').then((m) => ({ default: m.CommunicationReview })))

const Loading = () => <div className="page"><div className="skeleton-list" aria-busy="true"><div className="skeleton-card"><span /><span /><span /></div></div></div>

// Every logged-in page shares the top bar and the Prep chat bubble.
function AppShell() {
  return (
    <ProtectedRoute>
      <Navbar />
      <ErrorBoundary><Suspense fallback={<Loading />}><Outlet /></Suspense></ErrorBoundary>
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
        <PageTitle />
        <ServerWake />
        <ErrorBoundary>
        <Suspense fallback={<Loading />}>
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
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        </ErrorBoundary>
      </BrowserRouter>
    </AuthProvider>
  )
}
