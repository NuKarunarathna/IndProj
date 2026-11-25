import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { getMe, getMyLatest, updateProfile, startSession } from '../api/gameApi'

const PERSONA_CONFIG = {
  'Security-Conscious Defender':              { color: '#2dd4bf', bg: 'rgba(45,212,191,0.06)',  border: 'rgba(45,212,191,0.25)',  icon: '🛡️', risk: 1, desc: 'Excellent awareness across all areas. You are the gold standard for cybersecurity.' },
  'Credential Security Risk':           { color: '#60a5fa', bg: 'rgba(96,165,250,0.06)',  border: 'rgba(96,165,250,0.25)',  icon: '🔑', risk: 2, desc: 'Password security is the primary area for improvement. Strengthen credential hygiene and account protection.' },
  'Phishing-Susceptible User':          { color: '#fb923c', bg: 'rgba(251,146,60,0.06)',  border: 'rgba(251,146,60,0.25)',  icon: '🎣', risk: 3, desc: 'Phishing awareness is the primary area for improvement. Practise recognising suspicious messages and deceptive requests.' },
  'File Security Risk': { color: '#f87171', bg: 'rgba(248,113,113,0.06)', border: 'rgba(248,113,113,0.25)', icon: '📁', risk: 4, desc: 'Secure file handling is the primary area for improvement. Focus on classification, permissions and safe sharing.' },
  'Foundational Security Learner':         { color: '#c084fc', bg: 'rgba(192,132,252,0.06)', border: 'rgba(192,132,252,0.25)', icon: '📚', risk: 5, desc: 'Multiple security areas need improvement. Begin with foundational password, phishing and file-handling training.' },
}

const RISK_LABELS = ['', 'Very Low', 'Low', 'Medium', 'High', 'Critical']

/* Theme tokens resolve to CSS variables, defined per theme in FONTS below */
const T = {
  bg:'var(--bg)', sidebar:'var(--sidebar)', card:'var(--card)', cardB:'var(--card-b)',
  border:'var(--border)', borderHi:'var(--border-hi)',
  text:'var(--text)', muted:'var(--muted)', faint:'var(--faint)',
  track:'var(--track)', soft:'var(--soft)', soft2:'var(--soft2)', marker:'var(--marker)',
  accent:'var(--accent)',
}

const FONTS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap');

  .rl-root[data-theme="dark"] {
    --bg:#070b16; --sidebar:#050810; --card:#0d1426; --card-a:#0f1730; --card-b:#0b1224;
    --border:#192340; --border-hi:#233156;
    --text:#e6ebf5; --muted:#6b7a99; --faint:#3d4b6b;
    --track:#14203d; --soft:#aab6d3; --soft2:#8795b3; --marker:#475a82;
    --input:#060a14; --topbar:rgba(5,8,16,0.85);
    --accent:#2dd4bf; --nav-hover:rgba(45,212,191,0.05);
    --nav-act-a:rgba(45,212,191,0.14); --nav-act-b:rgba(45,212,191,0.03);
    --page-glow:rgba(45,212,191,0.06); --card-shadow:none; --hover-shadow:rgba(0,0,0,0.45);
    --scroll:#192340;
  }
  .rl-root[data-theme="light"] {
    --bg:#f2f5fa; --sidebar:#ffffff; --card:#ffffff; --card-a:#ffffff; --card-b:#f7f9fd;
    --border:#e0e6f0; --border-hi:#c9d3e4;
    --text:#0f172a; --muted:#5b6b86; --faint:#94a3b8;
    --track:#e5ebf4; --soft:#334155; --soft2:#475569; --marker:#94a3b8;
    --input:#f2f5fa; --topbar:rgba(255,255,255,0.88);
    --accent:#0d9488; --nav-hover:rgba(13,148,136,0.07);
    --nav-act-a:rgba(13,148,136,0.14); --nav-act-b:rgba(13,148,136,0.03);
    --page-glow:rgba(45,212,191,0.10); --card-shadow:0 1px 3px rgba(15,23,42,0.06); --hover-shadow:rgba(15,23,42,0.14);
    --scroll:#c9d3e4;
  }

  * { box-sizing: border-box; }
  ::-webkit-scrollbar { width: 5px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--scroll, #192340); border-radius: 3px; }
  @keyframes fadeUp { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.45} }
  @keyframes glow { 0%,100%{box-shadow:0 0 0 0 rgba(45,212,191,0.35)} 50%{box-shadow:0 0 0 6px rgba(45,212,191,0)} }

  .rl-root { transition: background-color .25s ease, color .25s ease; }
  .rl-root .card, .rl-root .game-card, .rl-root .icon-btn, .rl-root .edit-input, .rl-root .nav-item { transition: background-color .25s ease, border-color .25s ease, color .25s ease, transform .2s, box-shadow .2s; }

  .nav-item { display:flex; align-items:center; gap:10px; padding:10px 18px; margin:1px 10px; border-radius:9px; cursor:pointer; border-left:2px solid transparent; font-size:12.5px; color:var(--muted); }
  .nav-item:hover { color:var(--text); background:var(--nav-hover); }
  .nav-item.active { color:var(--accent); background:linear-gradient(90deg, var(--nav-act-a), var(--nav-act-b)); border-left-color:var(--accent); font-weight:600; }

  .card { background:linear-gradient(180deg, var(--card-a) 0%, var(--card-b) 100%); border:0.5px solid var(--border); border-radius:16px; position:relative; overflow:hidden; box-shadow:var(--card-shadow); }
  .card-title { font-size:10px; color:var(--muted); letter-spacing:2px; font-family:'JetBrains Mono',monospace; text-transform:uppercase; }

  .game-card { background:linear-gradient(180deg, var(--card-a) 0%, var(--card-b) 100%); border:0.5px solid var(--border); border-radius:16px; overflow:hidden; cursor:pointer; position:relative; box-shadow:var(--card-shadow); }
  .game-card:hover { border-color:var(--accent); transform:translateY(-4px); box-shadow:0 14px 36px var(--hover-shadow); }

  .primary-btn { border:none; font-weight:700; border-radius:9px; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; transition:all 0.15s; font-size:11px; letter-spacing:0.3px; }
  .primary-btn:hover { opacity:0.88; transform:translateY(-1px); }
  .secondary-btn { background:transparent; border:0.5px solid var(--border-hi); color:var(--muted); border-radius:9px; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; font-size:11px; font-weight:600; transition:all 0.15s; }
  .secondary-btn:hover { border-color:var(--accent); color:var(--accent); }
  .edit-input { background:var(--input); border:0.5px solid var(--border); border-radius:9px; padding:9px 12px; color:var(--text); font-family:'Plus Jakarta Sans',sans-serif; font-size:13px; width:100%; outline:none; }
  .edit-input:focus { border-color:var(--accent); }
  .icon-btn { width:36px; height:36px; border-radius:10px; border:0.5px solid var(--border); background:var(--card); display:flex; align-items:center; justify-content:center; cursor:pointer; font-size:14px; position:relative; user-select:none; }
  .icon-btn:hover { border-color:var(--accent); }
`

/* ───────── Charts ───────── */

function DonutChart({ score }) {
  const r = 44, circ = 2 * Math.PI * r
  const filled = (score / 100) * circ
  const color = score >= 80 ? '#2dd4bf' : score >= 60 ? '#60a5fa' : score >= 40 ? '#fb923c' : '#f87171'
  return (
    <div style={{ position:'relative', width:116, height:116, flexShrink:0 }}>
      <svg width="116" height="116" viewBox="0 0 116 116" style={{ transform:'rotate(-90deg)' }}>
        <circle cx="58" cy="58" r={r} fill="none" strokeWidth="9" style={{ stroke:'var(--track)' }} />
        <circle cx="58" cy="58" r={r} fill="none" stroke={color} strokeWidth="9"
          strokeDasharray={`${filled} ${circ}`} strokeLinecap="round"
          style={{ transition:'stroke-dasharray 1.2s ease', filter:`drop-shadow(0 0 6px ${color}66)` }} />
      </svg>
      <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
        <div style={{ fontSize:24, fontWeight:700, color, fontFamily:"'JetBrains Mono',monospace" }}>{score}%</div>
        <div style={{ fontSize:8, color:T.faint, letterSpacing:2, fontFamily:"'JetBrains Mono',monospace" }}>SCORE</div>
      </div>
    </div>
  )
}

function ScoreBar({ label, value, color }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:9, marginBottom:10 }}>
      <div style={{ fontSize:10, color:T.muted, width:58, fontFamily:"'JetBrains Mono',monospace", flexShrink:0 }}>{label}</div>
      <div style={{ flex:1, height:6, background:T.track, borderRadius:3, position:'relative' }}>
        <div style={{ width:`${value||0}%`, height:'100%', background:`linear-gradient(90deg, ${color}99, ${color})`, borderRadius:3, transition:'width 1.2s ease' }} />
        {/* target marker at 70 */}
        <div style={{ position:'absolute', left:'70%', top:-3, width:1, height:12, background:T.marker }} />
      </div>
      <div style={{ fontSize:10, color:T.soft, width:24, textAlign:'right', fontFamily:"'JetBrains Mono',monospace" }}>{value??'—'}</div>
    </div>
  )
}

function RadarChart({ values }) {
  const cx = 130, cy = 100, R = 70
  const labels = ['Password', 'Phishing', 'Files']
  const angles = [-90, 30, 150].map(a => (a * Math.PI) / 180)
  const pt = (i, f) => [cx + R * f * Math.cos(angles[i]), cy + R * f * Math.sin(angles[i])]
  const poly = f => [0, 1, 2].map(i => pt(i, f).join(',')).join(' ')
  const data = values.map(v => Math.max(0, Math.min(100, v || 0)) / 100)
  const dataPoly = data.map((f, i) => pt(i, f).join(',')).join(' ')
  return (
    <svg viewBox="0 0 260 190" style={{ width:'100%', maxWidth:300, display:'block', margin:'0 auto' }}>
      {[0.25, 0.5, 0.75, 1].map(f => (
        <polygon key={f} points={poly(f)} fill="none" strokeWidth="1" style={{ stroke:'var(--border-hi)' }} />
      ))}
      {[0, 1, 2].map(i => {
        const [x, y] = pt(i, 1)
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} strokeWidth="1" style={{ stroke:'var(--border-hi)' }} />
      })}
      <polygon points={dataPoly} fill="rgba(45,212,191,0.2)" stroke="#2dd4bf" strokeWidth="2" strokeLinejoin="round"
        style={{ filter:'drop-shadow(0 0 8px rgba(45,212,191,0.35))' }} />
      {data.map((f, i) => {
        const [x, y] = pt(i, f)
        return <circle key={i} cx={x} cy={y} r="4" fill="#2dd4bf" strokeWidth="2" style={{ stroke:'var(--card-b)' }} />
      })}
      {labels.map((l, i) => {
        const [x, y] = pt(i, 1.3)
        return (
          <text key={l} x={x} y={y + 3} textAnchor="middle" fontSize="10" fontFamily="'JetBrains Mono',monospace" style={{ fill:'var(--muted)' }}>{l}</text>
        )
      })}
    </svg>
  )
}

function RiskGauge({ risk, color }) {
  const len = Math.PI * 50
  const filled = ((risk || 0) / 5) * len
  return (
    <svg viewBox="0 0 124 74" style={{ width:130, display:'block' }}>
      <path d="M 12 62 A 50 50 0 0 1 112 62" fill="none" strokeWidth="10" strokeLinecap="round" style={{ stroke:'var(--track)' }} />
      <path d="M 12 62 A 50 50 0 0 1 112 62" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={`${filled} ${len}`} style={{ transition:'stroke-dasharray 1.2s ease', filter:`drop-shadow(0 0 5px ${color}66)` }} />
      <text x="62" y="58" textAnchor="middle" fontSize="18" fontWeight="700" fill={color} fontFamily="'JetBrains Mono',monospace">{risk || '—'}</text>
      <text x="62" y="70" textAnchor="middle" fontSize="7" letterSpacing="2" fontFamily="'JetBrains Mono',monospace" style={{ fill:'var(--faint)' }}>OF 5</text>
    </svg>
  )
}

function MiniRing({ value, color, size = 48 }) {
  const r = size / 2 - 5, circ = 2 * Math.PI * r
  const filled = ((value || 0) / 100) * circ
  return (
    <div style={{ position:'relative', width:size, height:size, flexShrink:0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform:'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" strokeWidth="4" style={{ stroke:'var(--track)' }} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
          strokeDasharray={`${filled} ${circ}`} style={{ transition:'stroke-dasharray 1.2s ease' }} />
      </svg>
      <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, color: value!=null ? color : T.faint, fontFamily:"'JetBrains Mono',monospace" }}>
        {value!=null ? value : '—'}
      </div>
    </div>
  )
}

function StatCard({ label, value, sub, color, icon, delay = 0 }) {
  return (
    <div className="card" style={{ padding:'16px 18px', display:'flex', alignItems:'center', gap:14, animation:`fadeUp 0.5s ease ${delay}s both` }}>
      <div style={{ position:'absolute', top:0, left:0, right:0, height:2, background:`linear-gradient(90deg, ${color}, transparent)` }} />
      <div style={{ width:42, height:42, borderRadius:11, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, background:`${color}14`, border:`0.5px solid ${color}40`, flexShrink:0 }}>{icon}</div>
      <div style={{ minWidth:0 }}>
        <div className="card-title" style={{ marginBottom:4 }}>{label}</div>
        <div style={{ fontSize:19, fontWeight:700, color:T.text, lineHeight:1.15 }}>{value}</div>
        {sub && <div style={{ fontSize:10, color:T.muted, marginTop:2 }}>{sub}</div>}
      </div>
    </div>
  )
}

/* ───────── Page ───────── */

export default function Dashboard() {
  const { playerName, scores, persona, setSessionId, setPlayerName, logout, token } = useGameStore()
  const [user, setUser]         = useState(null)
  const [editing, setEditing]   = useState(false)
  const [editName, setEditName] = useState('')
  const [editDept, setEditDept] = useState('')
  const [saving, setSaving]     = useState(false)
  const [activeNav, setActiveNav] = useState('dashboard')
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('risklens-theme') === 'light' ? 'light' : 'dark' } catch { return 'dark' }
  })
  const navigate = useNavigate()

  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark'
      try { localStorage.setItem('risklens-theme', next) } catch {}
      return next
    })
  }

  const avg = Object.values(scores).filter(v => v !== null)
  const overallScore = avg.length ? Math.round(avg.reduce((a, b) => a + b, 0) / avg.length) : 0
  const pc = persona ? PERSONA_CONFIG[persona] : null

  const domains = [
    { label:'Password', value:scores.password,     color:'#2dd4bf' },
    { label:'Phishing', value:scores.phishing,     color:'#a78bfa' },
    { label:'Files',    value:scores.fileHandling, color:'#fb923c' },
  ]
  const completed = domains.filter(d => d.value != null)
  const weakest = completed.length ? completed.reduce((a, b) => (b.value < a.value ? b : a)) : null

  // The dashboard is for authenticated employees, not anonymous playtests or admins.
  // A failed profile request must not silently log someone out unless their token is invalid.
  useEffect(() => {
    let cancelled = false
    const state = useGameStore.getState()

    if (!state.token) {
      navigate('/', { replace: true })
      return
    }
    if (state.role === 'admin') {
      navigate('/admin', { replace: true })
      return
    }

    getMe()
      .then(res => {
        if (cancelled) return
        const profile = res.data
        if (!profile?.email) {
          setProfileError('Your profile has no email address. Please check your account.')
          return
        }
        if (profile.role === 'admin') {
          navigate('/admin', { replace: true })
          return
        }
        // Clear stale anonymous-playtest mode after a valid employee login.
        useGameStore.setState({ isPlaytest: false })
        setUser(profile)
        setEditName(profile.name || '')
        setEditDept(profile.department || '')
        setProfileError('')
        // Restore persisted results after login; SQLite is the source of truth.
        getMyLatest().then(({ data }) => {
          if (cancelled) return
          const latest = data?.session
          if (!latest) return
          useGameStore.setState({
            scores: {
              password: latest.password_score == null ? null : latest.password_score * 10,
              phishing: latest.phishing_score == null ? null : latest.phishing_score * 10,
              fileHandling: latest.file_score == null ? null : latest.file_score * 10,
            },
            persona: latest.persona || null,
          })
        }).catch(err => {
          if (!cancelled) console.error('Could not restore saved game results:', err)
        })
      })
      .catch(err => {
        if (cancelled) return
        console.error('Failed to load employee profile:', err.response?.data || err)
        if (err.response?.status === 401) {
          logout()
          navigate('/', { replace: true })
        } else {
          setProfileError(err.response?.data?.detail || 'Could not load your profile. Check the backend connection and refresh.')
        }
      })

    return () => { cancelled = true }
  }, [navigate, logout, token])

  const handleSave = async () => {
    setSaving(true)
    try {
      await updateProfile(editName, editDept)
      setUser(u => ({ ...u, name: editName, department: editDept }))
      setPlayerName(editName)
      setEditing(false)
    } catch (error) {
      console.error('Profile update failed:', error)
      setProfileError(error.response?.data?.detail || 'Could not save profile changes.')
    } finally {
      setSaving(false)
    }
  }

  const [startingGame, setStartingGame] = useState(false)
  const [profileError, setProfileError] = useState('')

  const handlePlay = async path => {
    if (startingGame) return
    const state = useGameStore.getState()

    if (!state.token) {
      alert('Please sign in with an employee account.')
      navigate('/')
      return
    }
    if (state.role === 'admin') {
      alert('Admin accounts cannot play employee assessments. Please use an employee account.')
      navigate('/admin')
      return
    }
    if (!user?.email) {
      alert(profileError || 'Your employee profile is loading. Please try again.')
      return
    }

    setStartingGame(true)
    try {
      // Reuse only a session explicitly associated with this employee on this browser.
      // This prevents a leftover anonymous/admin/other-employee session from being reused.
      const sessionOwnerKey = 'risklens-game-session-owner'
      const owner = localStorage.getItem(sessionOwnerKey)
      const email = user.email.trim().toLowerCase()
      const existingSession = state.sessionId
      if (existingSession && !String(existingSession).startsWith('anon_') && owner === email) {
        navigate(path)
        return
      }

      const response = await startSession(user.email)
      const newSessionId = response.data?.session_id
      if (!newSessionId) throw new Error('Session ID missing from server response')
      setSessionId(newSessionId)
      localStorage.setItem(sessionOwnerKey, email)
      navigate(path)
    } catch (error) {
      console.error('Unable to start game session:', error.response?.data || error)
      const detail = error.response?.data?.detail
      alert(typeof detail === 'string' ? detail : 'Could not start the game session. Check the backend console.')
    } finally {
      setStartingGame(false)
    }
  }

  const modules = [
    { title:'Phishing Simulation',   tag:'MODULE 01 · PHISHING', desc:'First-person office defense. Spot fake emails before the intruder reaches you.',              path:'/inbox',    score:scores.phishing,    color:'#a78bfa', glow:'rgba(167,139,250,0.08)', icon:'📧', nav:'phishing' },
    { title:'Password Strength Game', tag:'MODULE 02 · PASSWORD', desc:'Defend the vault from hackers by typing strong passwords. 3 waves of attacks.',              path:'/vault',    score:scores.password,    color:'#2dd4bf', glow:'rgba(45,212,191,0.08)',  icon:'🔐', nav:'password' },
    { title:'File Handling Game',     tag:'MODULE 03 · FILES',    desc:'Drag falling classified files into correct bins before they hit the ground.',                  path:'/evidence', score:scores.fileHandling, color:'#fb923c', glow:'rgba(251,146,60,0.08)', icon:'📁', nav:'files'   },
  ]

  const navSections = [
    { label:'MAIN', items:[
      { id:'dashboard', icon:'⬛', text:'Dashboard' },
      { id:'phishing',  icon:'📧', text:'Phishing Game' },
      { id:'password',  icon:'🔐', text:'Password Game' },
      { id:'files',     icon:'📁', text:'File Handling' },
    ]},
    { label:'RESULTS', items:[
      { id:'persona',  icon:'👤', text:'Persona Summary' },
    ]},
    { label:'TRAINING', items:[
      { id:'training', icon:'📚', text:'Improvement' },
    ]},
  ]

  return (
    <div className="rl-root" data-theme={theme}
      style={{ display:'flex', minHeight:'100vh', fontFamily:"'Plus Jakarta Sans',sans-serif", background:`radial-gradient(1200px 500px at 70% -10%, var(--page-glow), transparent), ${T.bg}`, color:T.text }}>
      <style>{FONTS}</style>

      {/* ── SIDEBAR ── */}
      <div style={{ width:222, minWidth:222, background:T.sidebar, borderRight:`0.5px solid ${T.border}`, display:'flex', flexDirection:'column', position:'sticky', top:0, height:'100vh', transition:'background-color .25s ease, border-color .25s ease' }}>
        <div style={{ padding:'20px 18px 16px', borderBottom:`0.5px solid ${T.border}` }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            {/* LOGO: save your file as public/risklens-logo.png */}
            <img
              src="/risklens-logo.png"
              alt="RiskLens logo"
              style={{ width:40, height:40, objectFit:'contain', flexShrink:0, display:'block' }}
              onError={e => { e.currentTarget.style.display = 'none' }}
            />
            <div style={{ fontSize:20, fontWeight:800, letterSpacing:3 }}>
              <span style={{ color:T.accent }}>RiskLens</span>
            </div>
          </div>
          <div style={{ fontSize:8, color:T.faint, letterSpacing:3, marginTop:6, fontFamily:"'JetBrains Mono',monospace" }}>SECURITY PLATFORM</div>
        </div>

        <nav style={{ flex:1, paddingTop:8, overflowY:'auto' }}>
          {navSections.map(sec => (
            <div key={sec.label}>
              <div style={{ fontSize:8, color:T.faint, letterSpacing:3, padding:'16px 20px 6px', fontFamily:"'JetBrains Mono',monospace" }}>{sec.label}</div>
              {sec.items.map(item => (
                <div key={item.id}
                  className={`nav-item ${activeNav===item.id?'active':''}`}
                  onClick={() => {
                    setActiveNav(item.id)
                    if (item.id==='persona')  navigate('/report')
                    if (item.id==='training') navigate('/training')
                    if (item.id==='phishing') handlePlay('/inbox')
                    if (item.id==='password') handlePlay('/vault')
                    if (item.id==='files')    handlePlay('/evidence')
                  }}>
                  <span style={{ fontSize:13 }}>{item.icon}</span>
                  {item.text}
                </div>
              ))}
            </div>
          ))}
        </nav>

        <div style={{ padding:'14px 18px', borderTop:`0.5px solid ${T.border}` }}>
          <button
            onClick={() => { localStorage.removeItem('risklens-game-session-owner'); logout(); navigate('/') }}
            style={{ width:'100%', padding:'10px', border:`0.5px solid ${T.border}`, background:'transparent', color:T.muted, borderRadius:9, cursor:'pointer', fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:12, display:'flex', alignItems:'center', justifyContent:'center', gap:8, transition:'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor='#f87171'; e.currentTarget.style.color='#f87171' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor=''; e.currentTarget.style.color='' }}>
            ⏻&nbsp; Logout
          </button>
        </div>
      </div>

      {/* ── MAIN ── */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflowY:'auto', minWidth:0 }}>

        {/* Topbar */}
        <div style={{ padding:'14px 28px', borderBottom:`0.5px solid ${T.border}`, display:'flex', justifyContent:'space-between', alignItems:'center', background:'var(--topbar)', backdropFilter:'blur(10px)', position:'sticky', top:0, zIndex:10 }}>
          <div>
            <div style={{ fontSize:9, color:T.faint, fontFamily:"'JetBrains Mono',monospace", letterSpacing:2 }}>EMPLOYEE DASHBOARD</div>
            <div style={{ fontSize:19, fontWeight:700, color:T.text, marginTop:2 }}>Welcome, {user?.name || playerName || '—'}</div>
            <div style={{ fontSize:9, background:'rgba(167,139,250,0.12)', color:'#a78bfa', border:'0.5px solid rgba(167,139,250,0.3)', padding:'2px 10px', borderRadius:20, marginTop:5, display:'inline-block', fontFamily:"'JetBrains Mono',monospace" }}>
              {user?.department || 'Employee'}
            </div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, background:T.card, border:`0.5px solid ${T.border}`, borderRadius:10, padding:'8px 14px' }}>
              <span style={{ color:T.faint, fontSize:13 }}>🔍</span>
              <input placeholder="Search here..." style={{ background:'transparent', border:'none', outline:'none', color:T.text, fontSize:12, width:150, fontFamily:"'Plus Jakarta Sans',sans-serif" }} />
            </div>

            {/* Theme toggle */}
            <div className="icon-btn" onClick={toggleTheme} role="button" tabIndex={0}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle light and dark theme"
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') toggleTheme() }}>
              {theme === 'dark' ? '☀️' : '🌙'}
            </div>

            <div className="icon-btn">🔔<span style={{ position:'absolute', top:6, right:6, width:7, height:7, borderRadius:'50%', background:'#f87171', border:`1.5px solid ${T.sidebar}` }} /></div>
            <div style={{ width:36, height:36, borderRadius:10, background:'linear-gradient(135deg,#2dd4bf,#a78bfa)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:13, color:'#030712', cursor:'pointer', animation:'glow 3s infinite' }}
              onClick={() => setEditing(!editing)}>
              {(user?.name||'U')[0].toUpperCase()}
            </div>
          </div>
        </div>

        {/* Content */}
        <div style={{ padding:'24px 28px', flex:1, maxWidth:1500, width:'100%', margin:'0 auto' }}>

          {profileError && (
            <div role="alert" style={{ padding:'12px 16px', marginBottom:16, border:'1px solid #f87171', borderRadius:10, color:'#f87171', background:'rgba(248,113,113,0.07)' }}>
              {profileError}
            </div>
          )}

          {/* Profile edit */}
          {editing && (
            <div className="card" style={{ padding:20, marginBottom:20, animation:'fadeUp 0.3s ease', display:'flex', gap:14, alignItems:'flex-end', flexWrap:'wrap' }}>
              <div style={{ flex:1, minWidth:170 }}>
                <div style={{ fontSize:9, color:T.muted, marginBottom:6, fontFamily:"'JetBrains Mono',monospace", letterSpacing:1 }}>DISPLAY NAME</div>
                <input className="edit-input" value={editName} onChange={e => setEditName(e.target.value)} />
              </div>
              <div style={{ flex:1, minWidth:170 }}>
                <div style={{ fontSize:9, color:T.muted, marginBottom:6, fontFamily:"'JetBrains Mono',monospace", letterSpacing:1 }}>DEPARTMENT</div>
                <input className="edit-input" value={editDept} onChange={e => setEditDept(e.target.value)} placeholder="e.g. Finance" />
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <button className="primary-btn" style={{ background:'#2dd4bf', color:'#030712', padding:'10px 22px' }} onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
                <button className="secondary-btn" style={{ padding:'10px 16px' }} onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </div>
          )}

          <div style={{ fontSize:9, color:T.faint, letterSpacing:3, fontFamily:"'JetBrains Mono',monospace", marginBottom:14 }}>OVERVIEW</div>

          {/* Quick stats */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(210px, 1fr))', gap:14, marginBottom:16 }}>
            <StatCard label="Cyber Hygiene" value={`${overallScore}%`} sub="Average across completed modules" color="#2dd4bf" icon="🛡️" delay={0} />
            <StatCard label="Modules" value={`${completed.length} / 3`} sub="Assessments completed" color="#a78bfa" icon="🎮" delay={0.05} />
            <StatCard label="Risk Level" value={pc ? RISK_LABELS[pc.risk] : '—'} sub={persona || 'Not assigned yet'} color={pc?.color || '#6b7a99'} icon={pc?.icon || '🔒'} delay={0.1} />
            <StatCard label="Focus Area" value={weakest ? weakest.label : '—'} sub={weakest ? `Lowest score · ${weakest.value}/100` : 'Complete a module to see'} color={weakest?.color || '#6b7a99'} icon="🎯" delay={0.15} />
          </div>

          {/* Score + Radar + Persona */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(310px, 1fr))', gap:14, marginBottom:16 }}>

            {/* Score */}
            <div className="card" style={{ padding:22, display:'flex', flexDirection:'column', animation:'fadeUp 0.4s ease' }}>
              <div className="card-title" style={{ marginBottom:16 }}>Score Breakdown</div>
              <div style={{ display:'flex', alignItems:'center', gap:20, flex:1 }}>
                <DonutChart score={overallScore} />
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:13, fontWeight:600, color:T.text, marginBottom:14 }}>Cyber Hygiene Score</div>
                  <ScoreBar label="Password"    value={scores.password}    color="#2dd4bf" />
                  <ScoreBar label="Phishing"    value={scores.phishing}    color="#a78bfa" />
                  <ScoreBar label="Files"       value={scores.fileHandling} color="#fb923c" />
                  <div style={{ fontSize:8, color:T.faint, fontFamily:"'JetBrains Mono',monospace", letterSpacing:1, marginTop:4 }}>| MARKER = TARGET (70)</div>
                  {avg.length === 0 && (
                    <div style={{ fontSize:10, color:T.muted, marginTop:8, fontFamily:"'JetBrains Mono',monospace", animation:'pulse 2s infinite' }}>
                      Complete all 3 modules to see your score
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Radar */}
            <div className="card" style={{ padding:22, animation:'fadeUp 0.45s ease' }}>
              <div className="card-title" style={{ marginBottom:8 }}>Skill Radar</div>
              <RadarChart values={[scores.password, scores.phishing, scores.fileHandling]} />
            </div>

            {/* Persona */}
            <div className="card" style={{ background: pc ? `linear-gradient(180deg, ${pc.color}12 0%, var(--card-b) 70%)` : undefined, borderColor: pc?.border || T.border, padding:22, display:'flex', flexDirection:'column', justifyContent:'space-between', animation:'fadeUp 0.5s ease' }}>
              <div>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, marginBottom:12 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <div style={{ width:48, height:48, borderRadius:13, display:'flex', alignItems:'center', justifyContent:'center', fontSize:23, background:pc?.bg||'rgba(100,116,139,0.1)', border:`0.5px solid ${pc?.border||T.border}`, flexShrink:0 }}>
                      {pc?.icon || '🔒'}
                    </div>
                    <div>
                      <div style={{ fontSize:9, color:T.muted, fontFamily:"'JetBrains Mono',monospace", marginBottom:2, letterSpacing:1 }}>YOUR PERSONA</div>
                      <div style={{ fontSize:16, fontWeight:700, color:pc?.color||T.muted }}>{persona||'Not assigned yet'}</div>
                      {pc && <div style={{ fontSize:9, color:T.muted, marginTop:1, fontFamily:"'JetBrains Mono',monospace" }}>RISK LEVEL · {RISK_LABELS[pc.risk]}</div>}
                    </div>
                  </div>
                  {pc && <RiskGauge risk={pc.risk} color={pc.color} />}
                </div>
                {pc && (
                  <>
                    <div style={{ display:'flex', gap:4, marginBottom:12 }}>
                      {[1,2,3,4,5].map(i => (
                        <div key={i} style={{ flex:1, height:5, borderRadius:3, background:i<=pc.risk ? pc.color : T.track, transition:'background 0.5s' }} />
                      ))}
                    </div>
                    <div style={{ fontSize:11.5, color:T.soft2, lineHeight:1.65, marginBottom:16 }}>{pc.desc}</div>
                  </>
                )}
                {!persona && (
                  <div style={{ fontSize:11.5, color:T.muted, lineHeight:1.65 }}>Complete all 3 game modules to unlock your cyber-risk persona and personalised training.</div>
                )}
              </div>
              <button
                onClick={() => persona && navigate('/report')}
                style={{ padding:'10px 0', background:pc?`${pc.color}1a`:'transparent', border:`0.5px solid ${pc?.border||T.border}`, color:pc?.color||T.muted, borderRadius:9, cursor:persona?'pointer':'default', fontSize:10, fontFamily:"'Plus Jakarta Sans',sans-serif", fontWeight:700, letterSpacing:1, transition:'all 0.15s', width:'100%' }}>
                {persona ? 'VIEW FULL PERSONA SUMMARY →' : 'COMPLETE MODULES TO UNLOCK'}
              </button>
            </div>
          </div>

          {/* Risk spectrum */}
          <div className="card" style={{ padding:'18px 22px', marginBottom:22, animation:'fadeUp 0.55s ease' }}>
            <div className="card-title" style={{ marginBottom:14 }}>Risk Spectrum</div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(5, 1fr)', gap:10 }}>
              {Object.entries(PERSONA_CONFIG).map(([name, cfg]) => {
                const active = name === persona
                return (
                  <div key={name} style={{ textAlign:'center' }}>
                    <div style={{ height:6, borderRadius:3, background: active ? cfg.color : T.track, opacity: active ? 1 : 0.9, boxShadow: active ? `0 0 12px ${cfg.color}88` : 'none', marginBottom:8, transition:'all 0.5s' }} />
                    <div style={{ fontSize:15, marginBottom:2, opacity: active ? 1 : 0.45 }}>{cfg.icon}</div>
                    <div style={{ fontSize:10, fontWeight: active ? 700 : 500, color: active ? cfg.color : T.faint, lineHeight:1.3 }}>{name}</div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Game modules */}
          <div style={{ fontSize:9, color:T.faint, letterSpacing:3, fontFamily:"'JetBrains Mono',monospace", marginBottom:14 }}>ASSESSMENT MODULES</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(270px, 1fr))', gap:14, marginBottom:20 }}>
            {modules.map((m, i) => (
              <div key={m.title} className="game-card" style={{ animationDelay:`${i*0.1}s`, animation:'fadeUp 0.5s ease both' }}>
                <div style={{ position:'absolute', top:0, left:0, right:0, height:2, background:`linear-gradient(90deg, ${m.color}, transparent)`, zIndex:2 }} />
                <div style={{ height:104, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 22px', background:m.glow, position:'relative' }}>
                  <div style={{ position:'absolute', inset:0, background:`radial-gradient(circle at 25% 50%, ${m.color}22, transparent 65%)` }} />
                  <div style={{ position:'relative', display:'flex', alignItems:'center', gap:14 }}>
                    <div style={{ width:54, height:54, borderRadius:14, display:'flex', alignItems:'center', justifyContent:'center', fontSize:28, background:`${m.color}14`, border:`0.5px solid ${m.color}40` }}>{m.icon}</div>
                    <div style={{ fontSize:8, color:m.score!=null?m.color:T.muted, fontFamily:"'JetBrains Mono',monospace", letterSpacing:2 }}>
                      {m.score!=null ? 'COMPLETED' : 'READY TO PLAY'}
                    </div>
                  </div>
                  <div style={{ position:'relative' }}><MiniRing value={m.score} color={m.color} size={54} /></div>
                </div>
                <div style={{ padding:18 }}>
                  <div style={{ fontSize:8, color:m.color, letterSpacing:2, fontFamily:"'JetBrains Mono',monospace", marginBottom:5 }}>{m.tag}</div>
                  <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:6 }}>{m.title}</div>
                  <div style={{ fontSize:10.5, color:T.muted, lineHeight:1.6, marginBottom:12 }}>{m.desc}</div>
                  <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:14 }}>
                    <div style={{ fontSize:9, color:T.muted, fontFamily:"'JetBrains Mono',monospace" }}>LAST SCORE:</div>
                    <div style={{ fontSize:14, fontWeight:700, color:m.score!=null?m.color:T.muted }}>
                      {m.score!=null ? `${m.score}/100` : '—'}
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:8 }}>
                    <button className="primary-btn" style={{ flex:1, background:m.color, color:'#030712', padding:'10px 0' }} onClick={() => handlePlay(m.path)}>
                      {m.score!=null ? 'Restart' : 'Start Assessment'}
                    </button>
                    <button className="secondary-btn" style={{ flex:1, padding:'10px 0' }} onClick={() => navigate('/training')}>
                      Training
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Training banner */}
          {persona && (
            <div className="card" style={{ background:'linear-gradient(90deg, rgba(167,139,250,0.16), var(--card-b) 60%)', borderColor:'rgba(167,139,250,0.3)', padding:'20px 24px', display:'flex', justifyContent:'space-between', alignItems:'center', animation:'fadeUp 0.6s ease', gap:16, flexWrap:'wrap' }}>
              <div>
                <div style={{ fontSize:8, color:'#a78bfa', letterSpacing:3, fontFamily:"'JetBrains Mono',monospace", marginBottom:4 }}>ADAPTIVE TRAINING</div>
                <div style={{ fontSize:15, fontWeight:700, color:T.text }}>Your personalised improvement activities are ready</div>
                <div style={{ fontSize:11.5, color:T.muted, marginTop:4 }}>Based on your {persona} persona — tailored to your exact weak spots</div>
              </div>
              <button className="primary-btn" style={{ background:'#a78bfa', color:'#030712', padding:'12px 24px', whiteSpace:'nowrap' }}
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