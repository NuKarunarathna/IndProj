window.addEventListener('beforeunload', () => { debugger })

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import Home                  from './pages/Home'
import Dashboard             from './pages/Dashboard'
import AdminDashboard        from './pages/AdminDashboard'
import VaultRoom             from './pages/VaultRoom'
import InboxTrap             from './pages/InboxTrap'
import EvidenceBoard         from './pages/EvidenceBoard'
import ReportCard            from './pages/ReportCard'
import Training              from './pages/Training'
import PlaytestLogin         from './pages/PlaytestLogin'
import PersonaSelect         from './pages/PersonaSelect'
import PlaytestVaultRoom     from './pages/PlaytestVaultRoom'
import PlaytestInboxTrap     from './pages/PlaytestInboxTrap'
import PlaytestEvidenceBoard from './pages/PlaytestEvidenceBoard'


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/"                  element={<Home />} />
        <Route path="/dashboard"         element={<Dashboard />} />
        <Route path="/admin"             element={<AdminDashboard />} />
        <Route path="/vault"             element={<VaultRoom />} />
        <Route path="/inbox"             element={<InboxTrap />} />
        <Route path="/evidence"          element={<EvidenceBoard />} />
        <Route path="/report"            element={<ReportCard />} />
        <Route path="/training"          element={<Training />} />
        <Route path="/playtest-login"    element={<PlaytestLogin />} />
        <Route path="/persona-select"    element={<PersonaSelect />} />
        <Route path="/playtest-vault"    element={<PlaytestVaultRoom />} />
        <Route path="/playtest-inbox"    element={<PlaytestInboxTrap />} />
        <Route path="/playtest-evidence" element={<PlaytestEvidenceBoard />} /> {/* ← this was missing */}
       
      </Routes>
    </BrowserRouter>
  </StrictMode>
)