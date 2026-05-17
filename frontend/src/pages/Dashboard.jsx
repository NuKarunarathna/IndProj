import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { getMe, updateProfile, startSession } from '../api/gameApi'

const PERSONA_CONFIG = {
  'Vault Master':              { color: '#4ade80', bg: 'rgba(74,222,128,0.1)',  border: 'rgba(74,222,128,0.25)',  icon: '🛡️', risk: 1 },
  'Cautious Novice':           { color: '#60a5fa', bg: 'rgba(96,165,250,0.1)',  border: 'rgba(96,165,250,0.25)',  icon: '📘', risk: 2 },
  'Careless Clicker':          { color: '#fb923c', bg: 'rgba(251,146,60,0.1)',  border: 'rgba(251,146,60,0.25)',  icon: '⚠️', risk: 3 },
  'Social Engineering Victim': { color: '#f87171', bg: 'rgba(248,113,113,0.1)', border: 'rgba(248,113,113,0.25)', icon: '🎣', risk: 4 },
  'Negligent Insider':         { color: '#c084fc', bg: 'rgba(192,132,252,0.1)', border: 'rgba(192,132,252,0.25)', icon: '⛔', risk: 5 },
}

const RISK_LABELS = ['', 'Very Low', 'Low', 'Medium', 'High', 'Critical']

function DonutChart({ score }) {
  const r = 42
  const circ = 2 * Math.PI * r
  const filled = (score / 100) * circ
  const color = score >= 80 ? '#4ade80' : score >= 60 ? '#2dd4bf' : score >= 40 ? '#fb923c' : '#f87171'

  return (
    <div style={{ position: 'relative', width: 110, height: 110, flexShrink: 0 }}>
      <svg width="110" height="110" viewBox="0 0 110 110" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="55" cy="55" r={r} fill="none" stroke="#1a2744" strokeWidth="10" />
        <circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={`${filled} ${circ}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 1.2s ease', filter: `drop-shadow(0 0 6px ${color}88)` }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontSize: 22, fontWeight: 800, color, fontFamily: "'Space Mono', monospace" }}>{score}%</div>
        <div style={{ fontSize: 8, color: '#64748b', letterSpacing: 2, fontFamily: "'Space Mono', monospace" }}>SCORE</div>
      </div>
    </div>
  )
}

function ScoreBar({ label, value, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
      <div style={{ fontSize: 10, color: '#64748b', width: 60, fontFamily: "'Space Mono', monospace", flexShrink: 0 }}>{label}</div>
      <div style={{ flex: 1, height: 5, background: '#1a2744', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ width: `${value || 0}%`, height: '100%', background: color, borderRadius: 3, transition: 'width 1.2s ease', boxShadow: `0 0 6px ${color}88` }} />
      </div>
      <div style={{ fontSize: 10, color: '#94a3b8', width: 28, textAlign: 'right', fontFamily: "'Space Mono', monospace" }}>{value ?? '—'}</div>
    </div>
  )
}

export default function Dashboard() {
  const { playerName, scores, persona, setSessionId, setPlayerName, logout, token } = useGameStore()
  const [user, setUser]         = useState(null)
  const [editing, setEditing]   = useState(false)
  const [editName, setEditName] = useState('')
  const [editDept, setEditDept] = useState('')
  const [saving, setSaving]     = useState(false)
  const [darkMode, setDarkMode] = useState(true)
  const [activeNav, setActiveNav] = useState('dashboard')
  const navigate = useNavigate()

  const avg = Object.values(scores).filter(v => v !== null)
  const overallScore = avg.length ? Math.round(avg.reduce((a, b) => a + b, 0) / avg.length) : 0
  const pc = persona ? PERSONA_CONFIG[persona] : null

  useEffect(() => {
    if (!token) { navigate('/'); return }
    getMe().then(res => {
      setUser(res.data)
      setEditName(res.data.name)
      setEditDept(res.data.department || '')
    }).catch(() => { logout(); navigate('/') })
  }, [])

  const handleSave = async () => {
    setSaving(true)
    const { updateProfile } = await import('../api/gameApi')
    await updateProfile(editName, editDept)
    setUser(u => ({ ...u, name: editName, department: editDept }))
    setPlayerName(editName)
    setSaving(false)
    setEditing(false)
  }

  const handlePlay = async (path) => {
    const res = await startSession(user?.email || playerName)
    setSessionId(res.data.session_id)
    navigate(path)
  }

  const modules = [
    {
      title: 'Phishing Simulation',
      tag: 'MODULE 01 · PHISHING',
      desc: 'First-person office defense. Spot fake emails before the intruder reaches you.',
      path: '/inbox',
      score: scores.phishing,
      color: '#a78bfa',
      glow: 'rgba(167,139,250,0.15)',
      icon: '📧',
      nav: 'phishing',
    },
    {
      title: 'Password Strength Game',
      tag: 'MODULE 02 · PASSWORD',
      desc: 'Defend the vault from hackers by typing strong passwords. 3 waves of attacks.',
      path: '/vault',
      score: scores.password,
      color: '#2dd4bf',
      glow: 'rgba(45,212,191,0.15)',
      icon: '🔐',
      nav: 'password',
    },
    {
      title: 'File Handling Game',
      tag: 'MODULE 03 · FILES',
      desc: 'Drag falling classified files into correct bins before they hit the ground.',
      path: '/evidence',
      score: scores.fileHandling,
      color: '#fb923c',
      glow: 'rgba(251,146,60,0.15)',
      icon: '📁',
      nav: 'files',
    },
  ]

  // Theme vars
  const T = darkMode ? {
    bg: '#0a0e1a', sidebar: '#070b14', card: '#0f1628',
    border: '#1a2744', text: '#e2e8f0', muted: '#64748b',
    input: '#0f1628', inputBorder: '#1a2744',
  } : {
    bg: '#f0f4ff', sidebar: '#e8edf8', card: '#ffffff',
    border: '#d1daf0', text: '#1e293b', muted: '#64748b',
    input: '#f8faff', inputBorder: '#c8d5f0',
  }

  const s = (obj) => ({ ...obj })

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Syne', sans-serif", background: T.bg, color: T.text, transition: 'all 0.3s' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: #1a2744; border-radius: 2px; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        .nav-item { display:flex; align-items:center; gap:10px; padding:10px 20px; cursor:pointer; border-left:2px solid transparent; transition:all 0.2s; font-size:13px; color:${T.muted}; }
        .nav-item:hover { color:${T.text}; background:rgba(45,212,191,0.05); border-left-color:#2dd4bf; }
        .nav-item.active { color:#2dd4bf; background:rgba(45,212,191,0.08); border-left-color:#2dd4bf; font-weight:600; }
        .game-card { background:${T.card}; border:1px solid ${T.border}; border-radius:16px; overflow:hidden; transition:all 0.3s; cursor:pointer; animation:fadeUp 0.5s ease both; }
        .game-card:hover { border-color:#2dd4bf44; transform:translateY(-4px); box-shadow:0 12px 40px rgba(0,0,0,0.3); }
        .icon-btn { width:36px; height:36px; border-radius:10px; border:1px solid ${T.border}; background:${T.card}; display:flex; align-items:center; justify-content:center; cursor:pointer; font-size:15px; position:relative; transition:all 0.2s; }
        .icon-btn:hover { border-color:#2dd4bf; }
        .theme-btn { flex:1; padding:7px 0; border:1px solid ${T.border}; background:transparent; color:${T.muted}; border-radius:6px; cursor:pointer; font-size:10px; font-family:'Space Mono',monospace; transition:all 0.2s; }
        .theme-btn.active { background:#2dd4bf; color:#030712; border-color:#2dd4bf; font-weight:700; }
        .primary-btn { border:none; font-weight:700; border-radius:8px; cursor:pointer; font-family:'Syne',sans-serif; transition:all 0.2s; font-size:11px; letter-spacing:0.5px; }
        .primary-btn:hover { opacity:0.85; transform:scale(0.98); }
        .secondary-btn { background:transparent; border:1px solid ${T.border}; color:${T.muted}; border-radius:8px; cursor:pointer; font-family:'Syne',sans-serif; font-size:11px; transition:all 0.2s; }
        .secondary-btn:hover { border-color:#2dd4bf; color:#2dd4bf; }
        .edit-input { background:${T.input}; border:1px solid ${T.inputBorder}; border-radius:8px; padding:7px 12px; color:${T.text}; font-family:'Syne',sans-serif; font-size:13px; width:100%; outline:none; transition:border-color 0.2s; }
        .edit-input:focus { border-color:#2dd4bf; }
      `}</style>

      {/* ── SIDEBAR ── */}
      <div style={{ width: 220, minWidth: 220, background: T.sidebar, borderRight: `1px solid ${T.border}`, display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh', transition: 'all 0.3s' }}>
        {/* Logo */}
        <div style={{ padding: '24px 20px 20px', borderBottom: `1px solid ${T.border}` }}>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#2dd4bf', letterSpacing: 3 }}>CIPHER</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#a78bfa', letterSpacing: 3 }}>CITY</div>
          <div style={{ fontSize: 8, color: T.muted, letterSpacing: 3, marginTop: 2, fontFamily: "'Space Mono', monospace" }}>SECURITY PLATFORM</div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '16px 0', overflowY: 'auto' }}>
          {[
            { label: 'MAIN', items: [
              { id: 'dashboard', icon: '⬛', text: 'Dashboard' },
              { id: 'phishing',  icon: '📧', text: 'Phishing Game' },
              { id: 'password',  icon: '🔐', text: 'Password Game' },
              { id: 'files',     icon: '📁', text: 'File Handling' },
            ]},
            { label: 'RESULTS', items: [
              { id: 'persona',   icon: '👤', text: 'Persona Summary' },
            ]},
            { label: 'TRAINING', items: [
              { id: 'training',  icon: '📚', text: 'Improvement Activities' },
            ]},
          ].map(section => (
            <div key={section.label}>
              <div style={{ fontSize: 9, color: T.muted, letterSpacing: 3, padding: '14px 20px 6px', fontFamily: "'Space Mono', monospace" }}>{section.label}</div>
              {section.items.map(item => (
                <div key={item.id}
                  className={`nav-item ${activeNav === item.id ? 'active' : ''}`}
                  onClick={() => {
                    setActiveNav(item.id)
                    if (item.id === 'persona') navigate('/report')
                    if (item.id === 'training') navigate('/training')
                    if (item.id === 'phishing') handlePlay('/inbox')
                    if (item.id === 'password') handlePlay('/vault')
                    if (item.id === 'files') handlePlay('/evidence')
                  }}>
                  <span style={{ fontSize: 14 }}>{item.icon}</span>
                  {item.text}
                </div>
              ))}
            </div>
          ))}
        </nav>

        {/* Bottom */}
        <div style={{ padding: '16px 20px', borderTop: `1px solid ${T.border}` }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            <button className={`theme-btn ${darkMode ? 'active' : ''}`} onClick={() => setDarkMode(true)}>Dark</button>
            <button className={`theme-btn ${!darkMode ? 'active' : ''}`} onClick={() => setDarkMode(false)}>Light</button>
          </div>
          <button onClick={() => { logout(); navigate('/') }}
            style={{ width: '100%', padding: '9px', border: `1px solid ${T.border}`, background: 'transparent', color: T.muted, borderRadius: 8, cursor: 'pointer', fontFamily: "'Syne', sans-serif", fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.2s' }}
            onMouseEnter={e => { e.target.style.borderColor = '#f87171'; e.target.style.color = '#f87171' }}
            onMouseLeave={e => { e.target.style.borderColor = T.border; e.target.style.color = T.muted }}>
            ⏻ &nbsp;Logout
          </button>
        </div>
      </div>

      {/* ── MAIN ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>

        {/* Topbar */}
        <div style={{ padding: '16px 28px', borderBottom: `1px solid ${T.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: T.sidebar, position: 'sticky', top: 0, zIndex: 10, transition: 'all 0.3s' }}>
          <div>
            <div style={{ fontSize: 10, color: T.muted, fontFamily: "'Space Mono', monospace", letterSpacing: 2 }}>EMPLOYEE DASHBOARD</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: T.text, marginTop: 2 }}>
              Welcome, {user?.name || playerName || '—'}
            </div>
            <div style={{ fontSize: 10, background: 'rgba(167,139,250,0.15)', color: '#a78bfa', border: '1px solid rgba(167,139,250,0.3)', padding: '2px 10px', borderRadius: 20, marginTop: 4, display: 'inline-block', fontFamily: "'Space Mono', monospace" }}>
              {user?.department || 'Employee'}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: T.card, border: `1px solid ${T.border}`, borderRadius: 10, padding: '8px 14px' }}>
              <span style={{ color: T.muted, fontSize: 13 }}>🔍</span>
              <input placeholder="Search here..." style={{ background: 'transparent', border: 'none', outline: 'none', color: T.text, fontSize: 13, width: 150, fontFamily: "'Syne', sans-serif" }} />
            </div>
            <div className="icon-btn">✉️<span style={{ position: 'absolute', top: 6, right: 6, width: 7, height: 7, borderRadius: '50%', background: '#f87171', border: `1px solid ${T.sidebar}` }} /></div>
            <div className="icon-btn">🔔<span style={{ position: 'absolute', top: 6, right: 6, width: 7, height: 7, borderRadius: '50%', background: '#f87171', border: `1px solid ${T.sidebar}` }} /></div>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#2dd4bf,#a78bfa)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, color: '#030712', cursor: 'pointer' }}
              onClick={() => setEditing(!editing)}>
              {(user?.name || 'U')[0].toUpperCase()}
            </div>
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: '24px 28px', flex: 1 }}>

          {/* Profile edit panel */}
          {editing && (
            <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 16, padding: 20, marginBottom: 20, animation: 'fadeUp 0.3s ease', display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ fontSize: 10, color: T.muted, marginBottom: 5, fontFamily: "'Space Mono', monospace", letterSpacing: 1 }}>DISPLAY NAME</div>
                <input className="edit-input" value={editName} onChange={e => setEditName(e.target.value)} />
              </div>
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ fontSize: 10, color: T.muted, marginBottom: 5, fontFamily: "'Space Mono', monospace", letterSpacing: 1 }}>DEPARTMENT</div>
                <input className="edit-input" value={editDept} onChange={e => setEditDept(e.target.value)} placeholder="e.g. Finance" />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="primary-btn" style={{ background: '#2dd4bf', color: '#030712', padding: '9px 20px' }} onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
                <button className="secondary-btn" style={{ padding: '9px 16px' }} onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </div>
          )}

          {/* OVERVIEW label */}
          <div style={{ fontSize: 9, color: T.muted, letterSpacing: 3, fontFamily: "'Space Mono', monospace", marginBottom: 14 }}>OVERVIEW</div>

          {/* Top row — Score + Persona */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>

            {/* Cyber Hygiene Score */}
            <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 16, padding: 24, display: 'flex', alignItems: 'center', gap: 20, animation: 'fadeUp 0.4s ease both' }}>
              <DonutChart score={overallScore} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: T.text, marginBottom: 12, letterSpacing: 0.5 }}>Cyber Hygiene Score</div>
                <ScoreBar label="Password" value={scores.password} color="#2dd4bf" />
                <ScoreBar label="Phishing" value={scores.phishing} color="#a78bfa" />
                <ScoreBar label="Files" value={scores.fileHandling} color="#fb923c" />
                {avg.length === 0 && (
                  <div style={{ fontSize: 11, color: T.muted, marginTop: 4, fontFamily: "'Space Mono', monospace", animation: 'pulse 2s infinite' }}>
                    Play all 3 modules to see your score
                  </div>
                )}
              </div>
            </div>

            {/* Persona Card */}
            <div style={{ background: T.card, border: `1px solid ${pc?.border || T.border}`, borderRadius: 16, padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', animation: 'fadeUp 0.5s ease both', background: pc ? pc.bg : T.card }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                  <div style={{ width: 52, height: 52, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, background: pc?.bg || 'rgba(100,116,139,0.1)', border: `1px solid ${pc?.border || T.border}` }}>
                    {pc?.icon || '🔒'}
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: T.muted, fontFamily: "'Space Mono', monospace", marginBottom: 3 }}>YOUR PERSONA</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: pc?.color || T.muted }}>
                      {persona || 'Not assigned yet'}
                    </div>
                    {pc && (
                      <div style={{ fontSize: 10, color: T.muted, marginTop: 2, fontFamily: "'Space Mono', monospace" }}>
                        RISK LEVEL · {RISK_LABELS[pc.risk]}
                      </div>
                    )}
                  </div>
                </div>
                {pc && (
                  <>
                    <div style={{ display: 'flex', gap: 5, marginBottom: 14 }}>
                      {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: i <= pc.risk ? pc.color : T.border, transition: 'background 0.5s', boxShadow: i <= pc.risk ? `0 0 6px ${pc.color}88` : 'none' }} />
                      ))}
                    </div>
                    <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.6, marginBottom: 16 }}>
                      {persona === 'Vault Master' && 'Excellent awareness across all areas. You are the gold standard for cybersecurity.'}
                      {persona === 'Cautious Novice' && 'Good instincts but some gaps. With practice you will be a security champion.'}
                      {persona === 'Careless Clicker' && 'High risk from weak passwords and missed phishing. Training strongly recommended.'}
                      {persona === 'Social Engineering Victim' && 'Good password habits but vulnerable to social engineering. Stay alert!'}
                      {persona === 'Negligent Insider' && 'Your biggest risk is data mishandling. Be careful about what you share and with whom.'}
                    </div>
                  </>
                )}
                {!persona && (
                  <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.6 }}>
                    Complete all 3 game modules to unlock your cyber-risk persona and personalised training.
                  </div>
                )}
              </div>
              <button
                onClick={() => persona ? navigate('/report') : null}
                style={{ padding: '9px 0', background: pc ? `${pc.color}1a` : 'transparent', border: `1px solid ${pc?.border || T.border}`, color: pc?.color || T.muted, borderRadius: 8, cursor: persona ? 'pointer' : 'default', fontSize: 11, fontFamily: "'Syne', sans-serif", fontWeight: 600, letterSpacing: 1, transition: 'all 0.2s' }}>
                {persona ? 'VIEW FULL PERSONA SUMMARY →' : 'COMPLETE MODULES TO UNLOCK'}
              </button>
            </div>
          </div>

          {/* Game Cards */}
          <div style={{ fontSize: 9, color: T.muted, letterSpacing: 3, fontFamily: "'Space Mono', monospace", marginBottom: 14 }}>ASSESSMENT MODULES</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
            {modules.map((m, i) => (
              <div key={m.title} className="game-card" style={{ animationDelay: `${i * 0.1}s` }}>
                {/* Preview area */}
                <div style={{ height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', background: m.glow, position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at center, ${m.color}22, transparent)` }} />
                  <div style={{ position: 'relative', textAlign: 'center' }}>
                    <div style={{ fontSize: 38 }}>{m.icon}</div>
                    <div style={{ fontSize: 9, color: m.color, fontFamily: "'Space Mono', monospace", marginTop: 4, letterSpacing: 2 }}>
                      {m.score !== null && m.score !== undefined ? 'COMPLETED' : 'READY TO PLAY'}
                    </div>
                  </div>
                </div>
                {/* Info */}
                <div style={{ padding: 16 }}>
                  <div style={{ fontSize: 9, color: m.color, letterSpacing: 2, fontFamily: "'Space Mono', monospace", marginBottom: 5 }}>{m.tag}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: T.text, marginBottom: 6 }}>{m.title}</div>
                  <div style={{ fontSize: 11, color: T.muted, lineHeight: 1.55, marginBottom: 12 }}>{m.desc}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
                    <div style={{ fontSize: 10, color: T.muted, fontFamily: "'Space Mono', monospace" }}>LAST SCORE:</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: m.score !== null && m.score !== undefined ? m.color : T.muted }}>
                      {m.score !== null && m.score !== undefined ? `${m.score}/100` : '—'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="primary-btn" style={{ flex: 1, background: m.color, color: '#030712', padding: '8px 0' }}
                      onClick={() => handlePlay(m.path)}>
                      Start Assessment
                    </button>
                    <button className="secondary-btn" style={{ flex: 1, padding: '8px 0' }}
                      onClick={() => navigate('/training')}>
                      Improvement
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Training banner */}
          {persona && (
            <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 16, padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', animation: 'fadeUp 0.6s ease both' }}>
              <div>
                <div style={{ fontSize: 9, color: '#a78bfa', letterSpacing: 3, fontFamily: "'Space Mono', monospace", marginBottom: 4 }}>ADAPTIVE TRAINING</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: T.text }}>Your personalised improvement activities are ready</div>
                <div style={{ fontSize: 12, color: T.muted, marginTop: 3 }}>Based on your {persona} persona — tailored to your exact weak spots</div>
              </div>
              <button className="primary-btn" style={{ background: '#a78bfa', color: '#030712', padding: '11px 24px', whiteSpace: 'nowrap' }}
                onClick={() => navigate('/training')}>
                Start Training →
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}