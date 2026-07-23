import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { getAllEmployees, assignTraining } from '../api/gameApi'
import { exportDataset, playtestStatus } from '../api/gameApi'

const personaBadge = {
  'Vault Master':              'bg-emerald-950 text-emerald-400 border-emerald-800',
  'Careless Clicker':          'bg-red-950 text-red-400 border-red-800',
  'Social Engineering Victim': 'bg-orange-950 text-orange-400 border-orange-800',
  'Cautious Novice':           'bg-sky-950 text-sky-400 border-sky-800',
  'Negligent Insider':         'bg-violet-950 text-violet-400 border-violet-800',
}

const avatarColor = {
  'Vault Master':              'bg-emerald-900 text-emerald-300',
  'Careless Clicker':          'bg-red-900 text-red-300',
  'Social Engineering Victim': 'bg-orange-900 text-orange-300',
  'Cautious Novice':           'bg-sky-900 text-sky-300',
  'Negligent Insider':         'bg-violet-900 text-violet-300',
}

const scoreColor = v =>
  v === null ? 'text-gray-600' :
  v >= 80    ? 'text-emerald-400' :
  v >= 60    ? 'text-sky-400' :
  v >= 40    ? 'text-orange-400' : 'text-red-400'

const trainingOptions = [
  'Password Security 101',
  'Phishing Awareness',
  'Data Handling Best Practices',
  'Full Security Bootcamp',
  'Advanced Threat Awareness',
]



export default function AdminDashboard() {
  const { token, role, logout } = useGameStore()
  console.log("ADMIN TOKEN:", token)
  console.log("ADMIN ROLE:", role)
  const [playtestCount, setPlaytestCount] = useState(null)
  const [employees, setEmployees] = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const navigate = useNavigate()

useEffect(() => {

  console.log("TOKEN:", token)
  console.log("ROLE:", role)

getAllEmployees()
  .then(res => {
    console.log("EMPLOYEE DATA:", res.data)
    setEmployees(res.data)
  })
  .catch(err => {
    console.error("EMPLOYEE ERROR:", err)
  })

  playtestStatus()
    .then(res => {
      setPlaytestCount(res.data)
    })
    .catch(err => {
      console.error(err)
    })
    .finally(() => {
      setLoading(false)
    })

}, [])

  const handleAssign = async (sessionId, module) => {
    await assignTraining(sessionId, module)
    setEmployees(prev => prev.map(e =>
      e.session_id === sessionId ? { ...e, training_assigned: module } : e
    ))
  }

  const completed = employees.filter(e => e.score !== null)
  const avgScore  = completed.length
    ? Math.round(completed.reduce((a, b) => a + (b.score || 0), 0) / completed.length)
    : null

  const filtered = employees.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    (e.department || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gray-950 text-white px-6 py-8"
         style={{ fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif" }}>
      <div className="max-w-6xl mx-auto">

        {/* ── Header ── */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-violet-950 border border-violet-800 flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-widest text-violet-400 uppercase">Cipher City</h1>
              <p className="text-xs text-gray-500 mt-0.5">Security team dashboard</p>
            </div>
          </div>
          <button
            onClick={() => { logout(); navigate('/') }}
            className="flex items-center gap-2 text-xs text-gray-400 hover:text-white border border-gray-800 hover:border-gray-600 px-4 py-2 rounded-lg transition-colors">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Logout
          </button>
        </div>

        {/* ── Stats ── */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Total employees',      value: employees.length },
            { label: 'Completed assessment', value: completed.length },
            { label: 'Avg security score',   value: avgScore ?? '—' },
          ].map(s => (
            <div key={s.label} className="bg-gray-900 border border-gray-800 rounded-xl p-5 text-center">
              <div className="text-2xl font-semibold text-white">{s.value}</div>
              <div className="text-xs text-gray-500 mt-1 tracking-wide">{s.label}</div>
            </div>
          ))}
        </div>

        {/* ── Search ── */}
        <div className="relative mb-6">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or department..."
            className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-600 transition-colors"
          />
        </div>

        {/* ── Table header ── */}
        <div className="grid gap-3 px-4 mb-2 text-xs text-gray-600 uppercase tracking-widest"
             style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1.5fr 1.8fr' }}>
          <span>Employee</span>
          <span className="text-center">Password</span>
          <span className="text-center">Phishing</span>
          <span className="text-center">Files</span>
          <span className="text-center">Overall</span>
          <span>Persona</span>
          <span>Training</span>
        </div>

        <div style={{
  background:'#0f1628', border:'0.5px solid #1a2744',
  borderRadius:12, padding:'14px 20px',
  display:'flex', alignItems:'center', justifyContent:'space-between',
  marginBottom:16,
}}>
  <div>
    <div style={{ fontSize:11, fontWeight:600, color:'#e2e8f0' }}>
      Playtest Dataset
    </div>
    <div style={{ fontSize:11, color:'#475569', marginTop:2 }}>
      {playtestCount
        ? `${playtestCount.completed_sessions} of 100 sessions collected (${playtestCount.progress_pct}%)`
        : 'Loading...'}
    </div>
  </div>
  <button
    onClick={async () => {
      try {
        const res = await exportDataset()
        const url  = window.URL.createObjectURL(new Blob([res.data]))
        const link = document.createElement('a')
        link.href  = url
        link.setAttribute('download', 'cipher_city_playtest_dataset.csv')
        document.body.appendChild(link)
        link.click()
        link.remove()
      } catch (e) {
        alert('No completed playtest sessions yet.')
      }
    }}
    style={{
      padding:'9px 18px', background:'#7c3aed', color:'#fff',
      border:'none', borderRadius:8, fontWeight:700,
      cursor:'pointer', fontSize:12,
      fontFamily:"'Plus Jakarta Sans', sans-serif",
    }}
  >
    Export Dataset CSV
  </button>
</div>

        {/* ── Employee rows ── */}
        {loading ? (
          <div className="text-center py-20 text-gray-600 text-sm">Loading employees...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-gray-600 text-sm">No employees found.</div>
        ) : (
          <div className="space-y-2">
            {filtered.map(emp => {
              const ac = avatarColor[emp.persona] || 'bg-gray-800 text-gray-400'
              const bc = personaBadge[emp.persona] || 'bg-gray-900 text-gray-500 border-gray-700'
              return (
                <div key={emp.id}
                     className="grid gap-3 bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-2xl px-4 py-4 items-center transition-colors"
                     style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1.5fr 1.8fr' }}>

                  {/* Avatar + name */}
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 ${ac}`}>
                      {emp.name[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white leading-tight">{emp.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{emp.department || 'No dept.'}</p>
                    </div>
                  </div>

                  {/* Scores */}
                  <div className="text-center">
                    <div className="text-sm font-medium text-sky-400">{emp.password_score ?? '—'}</div>
                    <div className="text-xs text-gray-700">/ 5</div>
                  </div>
                  <div className="text-center">
                    <div className="text-sm font-medium text-violet-400">{emp.phishing_score ?? '—'}</div>
                    <div className="text-xs text-gray-700">/ 5</div>
                  </div>
                  <div className="text-center">
                    <div className="text-sm font-medium text-orange-400">{emp.file_score ?? '—'}</div>
                    <div className="text-xs text-gray-700">/ 5</div>
                  </div>
                  <div className="text-center">
                    <div className={`text-base font-semibold ${scoreColor(emp.score)}`}>
                      {emp.score ?? '—'}
                    </div>
                  </div>

                  {/* Persona badge */}
                  <div>
                    <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${bc}`}>
                      {emp.persona ?? 'No persona yet'}
                    </span>
                  </div>

                  {/* Assign training */}
                  <div className="flex items-center gap-2">
                    <select
                      onChange={e => e.target.value && handleAssign(emp.session_id, e.target.value)}
                      value={emp.training_assigned || ''}
                      className="flex-1 bg-gray-800 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-violet-600 transition-colors cursor-pointer">
                      <option value="" disabled>Assign training...</option>
                      {trainingOptions.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    {emp.training_assigned && (
                      <div className="w-6 h-6 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center flex-shrink-0">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}