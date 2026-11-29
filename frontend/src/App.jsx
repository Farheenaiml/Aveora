import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import Onboarding from './pages/Onboarding'
import Discover from './pages/Discover'
import Verify from './pages/Verify'
import Graph from './pages/Graph'
import Gap from './pages/Gap'
import Simulator from './pages/Simulator'
import Roadmap from './pages/Roadmap'
import Dashboard from './pages/Dashboard'
import Report from './pages/Report'
import Projects from './pages/Projects'
import Interview from './pages/Interview'
import JobMatch from './pages/JobMatch'

const Guard = ({ children }) => (localStorage.getItem('ct_token') ? children : <Navigate to="/auth" replace />)

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/app" element={<Guard><Layout /></Guard>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="onboarding" element={<Onboarding />} />
        <Route path="discover" element={<Discover />} />
        <Route path="verify" element={<Verify />} />
        <Route path="graph" element={<Graph />} />
        <Route path="gap" element={<Gap />} />
        <Route path="simulator" element={<Simulator />} />
        <Route path="roadmap" element={<Roadmap />} />
        <Route path="projects" element={<Projects />} />
        <Route path="interview" element={<Interview />} />
        <Route path="jobmatch" element={<JobMatch />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="report" element={<Report />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
