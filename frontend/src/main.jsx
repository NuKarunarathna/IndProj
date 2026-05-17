import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import Home          from './pages/Home'
import Dashboard     from './pages/Dashboard'
import AdminDashboard from './pages/AdminDashboard'
import VaultRoom     from './pages/VaultRoom'
import InboxTrap     from './pages/InboxTrap'
import EvidenceBoard from './pages/EvidenceBoard'
import ReportCard    from './pages/ReportCard'
import Training from './pages/Training'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/"         element={<Home />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/admin"    element={<AdminDashboard />} />
        <Route path="/vault"    element={<VaultRoom />} />
        <Route path="/inbox"    element={<InboxTrap />} />
        <Route path="/evidence" element={<EvidenceBoard />} />
        <Route path="/report"   element={<ReportCard />} />
        <Route path="/training" element={<Training />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
)