import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { getMe, updateProfile, startSession } from '../api/gameApi'

const PERSONA_CONFIG = {
  'Vault Master':              { color: '#2dd4bf', bg: 'rgba(45,212,191,0.06)',  border: 'rgba(45,212,191,0.25)',  icon: '🛡️', risk: 1, desc: 'Excellent awareness across all areas. You are the gold standard for cybersecurity.' },
  'Cautious Novice':           { color: '#60a5fa', bg: 'rgba(96,165,250,0.06)',  border: 'rgba(96,165,250,0.25)',  icon: '📘', risk: 2, desc: 'Good instincts but some gaps remain. With practice you will become a security champion.' },
  'Careless Clicker':          { color: '#fb923c', bg: 'rgba(251,146,60,0.06)',  border: 'rgba(251,146,60,0.25)',  icon: '⚠️', risk: 3, desc: 'High risk from weak passwords and missed phishing. Training is strongly recommended.' },
  'Social Engineering Victim': { color: '#f87171', bg: 'rgba(248,113,113,0.06)', border: 'rgba(248,113,113,0.25)', icon: '🎣', risk: 4, desc: 'Good password habits but vulnerable to social engineering. Stay alert to suspicious requests.' },
  'Negligent Insider':         { color: '#c084fc', bg: 'rgba(192,132,252,0.06)', border: 'rgba(192,132,252,0.25)', icon: '⛔', risk: 5, desc: 'Your biggest risk is data mishandling. Be careful about what you share and with whom.' },
}

const RISK_LABELS = ['', 'Very Low', 'Low', 'Medium', 'High', 'Critical']

const FONTS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
  * { box-sizing: border-box; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #1a2744; border-radius: 2px; }
  @keyframes fadeUp { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.45} }
  .nav-item { display:flex; align-items:center; gap:10px; padding:9px 18px; cursor:pointer; border-left:2px solid transparent; transition:all 0.15s; font-size:12px; color:#475569; }
  .nav-item:hover { color:#e2e8f0; background:rgba(45,212,191,0.04); border-left-color:#2dd4bf; }
  .nav-item.active { color:#2dd4bf; background:rgba(45,212,191,0.07); border-left-color:#2dd4bf; font-weight:600; }
  .game-card { background:#0f1628; border:0.5px solid #1a2744; border-radius:14px; overflow:hidden; transition:all 0.2s; cursor:pointer; }
  .game-card:hover { border-color:rgba(45,212,191,0.3); transform:translateY(-3px); box-shadow:0 10px 30px rgba(0,0,0,0.4); }
  .primary-btn { border:none; font-weight:600; border-radius:8px; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; transition:all 0.15s; font-size:11px; }
  .primary-btn:hover { opacity:0.85; transform:scale(0.98); }
  .secondary-btn { background:transparent; border:0.5px solid #1a2744; color:#475569; border-radius:8px; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; font-size:11px; transition:all 0.15s; }
  .secondary-btn:hover { border-color:#2dd4bf; color:#2dd4bf; }
  .edit-input { background:#070b14; border:0.5px solid #1a2744; border-radius:8px; padding:8px 12px; color:#e2e8f0; font-family:'Plus Jakarta Sans',sans-serif; font-size:13px; width:100%; outline:none; transition:border-color 0.15s; }
  .edit-input:focus { border-color:#2dd4bf; }
  .icon-btn { width:34px; height:34px; border-radius:9px; border:0.5px solid #1a2744; background:#0f1628; display:flex; align-items:center; justify-content:center; cursor:pointer; font-size:14px; position:relative; transition:border-color 0.15s; }
  .icon-btn:hover { border-color:#2dd4bf; }
`

function DonutChart({ score }) {
  const r = 34, circ = 2 * Math.PI * r
  const filled = (score / 100) * circ
  const color = score >= 80 ? '#2dd4bf' : score >= 60 ? '#60a5fa' : score >= 40 ? '#fb923c' : '#f87171'
  return (
    <div style={{ position:'relative', width:90, height:90, flexShrink:0 }}>
      <svg width="90" height="90" viewBox="0 0 90 90" style={{ transform:'rotate(-90deg)' }}>
        <circle cx="45" cy="45" r={r} fill="none" stroke="#1a2744" strokeWidth="8" />
        <circle cx="45" cy="45" r={r} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={`${filled} ${circ}`} strokeLinecap="round"
          style={{ transition:'stroke-dasharray 1.2s ease' }} />
      </svg>
      <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
        <div style={{ fontSize:18, fontWeight:700, color, fontFamily:"'JetBrains Mono',monospace" }}>{score}%</div>
        <div style={{ fontSize:7, color:'#334155', letterSpacing:2, fontFamily:"'JetBrains Mono',monospace" }}>SCORE</div>
      </div>
    </div>
  )
}

function ScoreBar({ label, value, color }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:7 }}>
      <div style={{ fontSize:9, color:'#475569', width:52, fontFamily:"'JetBrains Mono',monospace", flexShrink:0 }}>{label}</div>
      <div style={{ flex:1, height:4, background:'#1a2744', borderRadius:2, overflow:'hidden' }}>
        <div style={{ width:`${value||0}%`, height:'100%', background:color, borderRadius:2, transition:'width 1.2s ease' }} />
      </div>
      <div style={{ fontSize:9, color:'#94a3b8', width:22, textAlign:'right', fontFamily:"'JetBrains Mono',monospace" }}>{value??'—'}</div>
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
  const [activeNav, setActiveNav] = useState('dashboard')
  const navigate = useNavigate()

  const avg = Object.values(scores).filter(v => v !== null)
  const overallScore = avg.length ? Math.round(avg.reduce((a, b) => a + b, 0) / avg.length) : 0
  const pc = persona ? PERSONA_CONFIG[persona] : null

  useEffect(() => {
    if (!token && !useGameStore.getState().isPlaytest) {
      navigate('/')
      return
    }
    getMe().then(res => {
      setUser(res.data)
      setEditName(res.data.name)
      setEditDept(res.data.department || '')
    }).catch(() => { logout(); navigate('/') })
  }, [])

  const handleSave = async () => {
    setSaving(true)
    await updateProfile(editName, editDept)
    setUser(u => ({ ...u, name: editName, department: editDept }))
    setPlayerName(editName)
    setSaving(false)
    setEditing(false)
  }

  const handlePlay = async path => {
    const res = await startSession(user?.email || playerName)
    setSessionId(res.data.session_id)
    navigate(path)
  }

  const modules = [
    { title:'Phishing Simulation',   tag:'MODULE 01 · PHISHING', desc:'First-person office defense. Spot fake emails before the intruder reaches you.',              path:'/inbox',    score:scores.phishing,    color:'#a78bfa', glow:'rgba(167,139,250,0.08)', icon:'📧', nav:'phishing' },
    { title:'Password Strength Game', tag:'MODULE 02 · PASSWORD', desc:'Defend the vault from hackers by typing strong passwords. 3 waves of attacks.',              path:'/vault',    score:scores.password,    color:'#2dd4bf', glow:'rgba(45,212,191,0.08)',  icon:'🔐', nav:'password' },
    { title:'File Handling Game',     tag:'MODULE 03 · FILES',    desc:'Drag falling classified files into correct bins before they hit the ground.',                  path:'/evidence', score:scores.fileHandling, color:'#fb923c', glow:'rgba(251,146,60,0.08)', icon:'📁', nav:'files'   },
  ]

  const T = { bg:'#080c18', sidebar:'#060a14', card:'#0f1628', border:'#1a2744', text:'#e2e8f0', muted:'#475569', faint:'#334155' }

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
    <div style={{ display:'flex', minHeight:'100vh', fontFamily:"'Plus Jakarta Sans',sans-serif", background:T.bg, color:T.text }}>
      <style>{FONTS}</style>

      {/* ── SIDEBAR ── */}
      <div style={{ width:210, minWidth:210, background:T.sidebar, borderRight:`0.5px solid ${T.border}`, display:'flex', flexDirection:'column', position:'sticky', top:0, height:'100vh' }}>
        <div style={{ padding:'20px 18px 16px', borderBottom:`0.5px solid ${T.border}` }}>
          <div style={{ fontSize:20, fontWeight:800, letterSpacing:3 }}>
            <span style={{ color:'#2dd4bf' }}>CIPHER</span><br />
            <span style={{ color:'#a78bfa' }}>CITY</span>
          </div>
          <div style={{ fontSize:8, color:T.faint, letterSpacing:3, marginTop:3, fontFamily:"'JetBrains Mono',monospace" }}>SECURITY PLATFORM</div>
        </div>

        <nav style={{ flex:1, paddingTop:8, overflowY:'auto' }}>
          {navSections.map(sec => (
            <div key={sec.label}>
              <div style={{ fontSize:8, color:T.faint, letterSpacing:3, padding:'14px 18px 5px', fontFamily:"'JetBrains Mono',monospace" }}>{sec.label}</div>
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
            onClick={() => { logout(); navigate('/') }}
            style={{ width:'100%', padding:'9px', border:`0.5px solid ${T.border}`, background:'transparent', color:T.muted, borderRadius:8, cursor:'pointer', fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:12, display:'flex', alignItems:'center', justifyContent:'center', gap:8, transition:'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor='#f87171'; e.currentTarget.style.color='#f87171' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor=T.border; e.currentTarget.style.color=T.muted }}>
            ⏻&nbsp; Logout
          </button>
        </div>
      </div>

      {/* ── MAIN ── */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflowY:'auto' }}>

        {/* Topbar */}
        <div style={{ padding:'14px 24px', borderBottom:`0.5px solid ${T.border}`, display:'flex', justifyContent:'space-between', alignItems:'center', background:T.sidebar, position:'sticky', top:0, zIndex:10 }}>
          <div>
            <div style={{ fontSize:9, color:T.faint, fontFamily:"'JetBrains Mono',monospace", letterSpacing:2 }}>EMPLOYEE DASHBOARD</div>
            <div style={{ fontSize:17, fontWeight:700, color:T.text, marginTop:2 }}>Welcome, {user?.name || playerName || '—'}</div>
            <div style={{ fontSize:9, background:'rgba(167,139,250,0.12)', color:'#a78bfa', border:'0.5px solid rgba(167,139,250,0.3)', padding:'2px 10px', borderRadius:20, marginTop:4, display:'inline-block', fontFamily:"'JetBrains Mono',monospace" }}>
              {user?.department || 'Employee'}
            </div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <div style={{ display:'flex', alignItems:'center', gap:7, background:T.card, border:`0.5px solid ${T.border}`, borderRadius:9, padding:'7px 12px' }}>
              <span style={{ color:T.faint, fontSize:13 }}>🔍</span>
              <input placeholder="Search here..." style={{ background:'transparent', border:'none', outline:'none', color:T.text, fontSize:12, width:130, fontFamily:"'Plus Jakarta Sans',sans-serif" }} />
            </div>
            <div className="icon-btn">🔔<span style={{ position:'absolute', top:5, right:5, width:7, height:7, borderRadius:'50%', background:'#f87171', border:`1.5px solid ${T.sidebar}` }} /></div>
            <div style={{ width:34, height:34, borderRadius:9, background:'linear-gradient(135deg,#2dd4bf,#a78bfa)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:13, color:'#030712', cursor:'pointer' }}
              onClick={() => setEditing(!editing)}>
              {(user?.name||'U')[0].toUpperCase()}
            </div>
          </div>
        </div>

        {/* Content */}
        <div style={{ padding:'20px 24px', flex:1 }}>

          {/* Profile edit */}
          {editing && (
            <div style={{ background:T.card, border:`0.5px solid ${T.border}`, borderRadius:14, padding:18, marginBottom:18, animation:'fadeUp 0.3s ease', display:'flex', gap:12, alignItems:'flex-end', flexWrap:'wrap' }}>
              <div style={{ flex:1, minWidth:170 }}>
                <div style={{ fontSize:9, color:T.muted, marginBottom:5, fontFamily:"'JetBrains Mono',monospace", letterSpacing:1 }}>DISPLAY NAME</div>
                <input className="edit-input" value={editName} onChange={e => setEditName(e.target.value)} />
              </div>
              <div style={{ flex:1, minWidth:170 }}>
                <div style={{ fontSize:9, color:T.muted, marginBottom:5, fontFamily:"'JetBrains Mono',monospace", letterSpacing:1 }}>DEPARTMENT</div>
                <input className="edit-input" value={editDept} onChange={e => setEditDept(e.target.value)} placeholder="e.g. Finance" />
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <button className="primary-btn" style={{ background:'#2dd4bf', color:'#030712', padding:'9px 20px' }} onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
                <button className="secondary-btn" style={{ padding:'9px 16px' }} onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </div>
          )}

          <div style={{ fontSize:8, color:T.faint, letterSpacing:3, fontFamily:"'JetBrains Mono',monospace", marginBottom:14 }}>OVERVIEW</div>

          {/* Score + Persona */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:20 }}>

            {/* Score */}
            <div style={{ background:T.card, border:`0.5px solid ${T.border}`, borderRadius:14, padding:20, display:'flex', alignItems:'center', gap:16, animation:'fadeUp 0.4s ease' }}>
              <DonutChart score={overallScore} />
              <div style={{ flex:1 }}>
                <div style={{ fontSize:12, fontWeight:600, color:T.text, marginBottom:12 }}>Cyber Hygiene Score</div>
                <ScoreBar label="Password"    value={scores.password}    color="#2dd4bf" />
                <ScoreBar label="Phishing"    value={scores.phishing}    color="#a78bfa" />
                <ScoreBar label="Files"       value={scores.fileHandling} color="#fb923c" />
                {avg.length === 0 && (
                  <div style={{ fontSize:10, color:T.muted, marginTop:6, fontFamily:"'JetBrains Mono',monospace", animation:'pulse 2s infinite' }}>
                    Complete all 3 modules to see your score
                  </div>
                )}
              </div>
            </div>

            {/* Persona */}
            <div style={{ background: pc ? pc.bg : T.card, border:`0.5px solid ${pc?.border || T.border}`, borderRadius:14, padding:20, display:'flex', flexDirection:'column', justifyContent:'space-between', animation:'fadeUp 0.5s ease' }}>
              <div>
                <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:10 }}>
                  <div style={{ width:46, height:46, borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, background:pc?.bg||'rgba(100,116,139,0.1)', border:`0.5px solid ${pc?.border||T.border}` }}>
                    {pc?.icon || '🔒'}
                  </div>
                  <div>
                    <div style={{ fontSize:9, color:T.muted, fontFamily:"'JetBrains Mono',monospace", marginBottom:2, letterSpacing:1 }}>YOUR PERSONA</div>
                    <div style={{ fontSize:15, fontWeight:700, color:pc?.color||T.muted }}>{persona||'Not assigned yet'}</div>
                    {pc && <div style={{ fontSize:9, color:T.muted, marginTop:1, fontFamily:"'JetBrains Mono',monospace" }}>RISK LEVEL · {RISK_LABELS[pc.risk]}</div>}
                  </div>
                </div>
                {pc && (
                  <>
                    <div style={{ display:'flex', gap:4, marginBottom:10 }}>
                      {[1,2,3,4,5].map(i => (
                        <div key={i} style={{ flex:1, height:5, borderRadius:3, background:i<=pc.risk ? pc.color : T.border, transition:'background 0.5s' }} />
                      ))}
                    </div>
                    <div style={{ fontSize:11, color:T.muted, lineHeight:1.65, marginBottom:14 }}>{pc.desc}</div>
                  </>
                )}
                {!persona && (
                  <div style={{ fontSize:11, color:T.muted, lineHeight:1.65 }}>Complete all 3 game modules to unlock your cyber-risk persona and personalised training.</div>
                )}
              </div>
              <button
                onClick={() => persona && navigate('/report')}
                style={{ padding:'9px 0', background:pc?`${pc.color}1a`:'transparent', border:`0.5px solid ${pc?.border||T.border}`, color:pc?.color||T.muted, borderRadius:8, cursor:persona?'pointer':'default', fontSize:10, fontFamily:"'Plus Jakarta Sans',sans-serif", fontWeight:600, letterSpacing:1, transition:'all 0.15s', width:'100%' }}>
                {persona ? 'VIEW FULL PERSONA SUMMARY →' : 'COMPLETE MODULES TO UNLOCK'}
              </button>
            </div>
          </div>

          {/* Game modules */}
          <div style={{ fontSize:8, color:T.faint, letterSpacing:3, fontFamily:"'JetBrains Mono',monospace", marginBottom:14 }}>ASSESSMENT MODULES</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12, marginBottom:16 }}>
            {modules.map((m, i) => (
              <div key={m.title} className="game-card" style={{ animationDelay:`${i*0.1}s`, animation:'fadeUp 0.5s ease both' }}>
                <div style={{ height:90, display:'flex', alignItems:'center', justifyContent:'center', background:m.glow, position:'relative' }}>
                  <div style={{ position:'absolute', inset:0, background:`radial-gradient(circle at center, ${m.color}1a, transparent)` }} />
                  <div style={{ position:'relative', textAlign:'center' }}>
                    <div style={{ fontSize:30 }}>{m.icon}</div>
                    <div style={{ fontSize:8, color:m.score!=null?m.color:T.muted, fontFamily:"'JetBrains Mono',monospace", marginTop:4, letterSpacing:2 }}>
                      {m.score!=null ? 'COMPLETED' : 'READY TO PLAY'}
                    </div>
                  </div>
                </div>
                <div style={{ padding:14 }}>
                  <div style={{ fontSize:8, color:m.color, letterSpacing:2, fontFamily:"'JetBrains Mono',monospace", marginBottom:4 }}>{m.tag}</div>
                  <div style={{ fontSize:13, fontWeight:700, color:T.text, marginBottom:5 }}>{m.title}</div>
                  <div style={{ fontSize:10, color:T.muted, lineHeight:1.55, marginBottom:10 }}>{m.desc}</div>
                  <div style={{ display:'flex', alignItems:'center', gap:5, marginBottom:12 }}>
                    <div style={{ fontSize:9, color:T.muted, fontFamily:"'JetBrains Mono',monospace" }}>LAST SCORE:</div>
                    <div style={{ fontSize:13, fontWeight:700, color:m.score!=null?m.color:T.muted }}>
                      {m.score!=null ? `${m.score}/100` : '—'}
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:7 }}>
                    <button className="primary-btn" style={{ flex:1, background:m.color, color:'#030712', padding:'8px 0' }} onClick={() => handlePlay(m.path)}>
                      {m.score!=null ? 'Restart' : 'Start Assessment'}
                    </button>
                    <button className="secondary-btn" style={{ flex:1, padding:'8px 0' }} onClick={() => navigate('/training')}>
                      Training
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Training banner */}
          {persona && (
            <div style={{ background:T.card, border:`0.5px solid ${T.border}`, borderRadius:14, padding:'16px 20px', display:'flex', justifyContent:'space-between', alignItems:'center', animation:'fadeUp 0.6s ease', gap:16 }}>
              <div>
                <div style={{ fontSize:8, color:'#a78bfa', letterSpacing:3, fontFamily:"'JetBrains Mono',monospace", marginBottom:3 }}>ADAPTIVE TRAINING</div>
                <div style={{ fontSize:14, fontWeight:700, color:T.text }}>Your personalised improvement activities are ready</div>
                <div style={{ fontSize:11, color:T.muted, marginTop:3 }}>Based on your {persona} persona — tailored to your exact weak spots</div>
              </div>
              <button className="primary-btn" style={{ background:'#a78bfa', color:'#030712', padding:'11px 22px', whiteSpace:'nowrap' }}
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
