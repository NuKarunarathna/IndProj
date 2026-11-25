import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import {
  getAllEmployees,
  assignTraining,
  exportDataset,
  playtestStatus,
  getTrainingEvaluation
} from '../api/gameApi'

const PERSONAS = {
  'Security-Conscious Defender':              { color:'#2dd4bf', risk:1 },
  'Credential Security Risk':           { color:'#60a5fa', risk:2 },
  'Phishing-Susceptible User':          { color:'#fb923c', risk:3 },
  'File Security Risk': { color:'#f87171', risk:4 },
  'Foundational Security Learner':         { color:'#c084fc', risk:5 },
}

const trainingOptions = [
  'Password Security 101',
  'Phishing Awareness',
  'Data Handling Best Practices',
  'Full Security Bootcamp',
  'Advanced Threat Awareness',
]

const T = {
  bg:'#070b16', sidebar:'#050810', card:'#0d1426',
  border:'#192340', borderHi:'#233156',
  text:'#e6ebf5', muted:'#6b7a99', faint:'#3d4b6b',
}

const scoreColor = v =>
  v == null ? T.faint :
  v >= 80 ? '#2dd4bf' :
  v >= 60 ? '#60a5fa' :
  v >= 40 ? '#fb923c' : '#f87171'

const COLS = '2.1fr 0.9fr 0.9fr 0.9fr 1.1fr 1.7fr 2fr'

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap');
  * { box-sizing: border-box; }
  ::-webkit-scrollbar { width: 5px; }
  ::-webkit-scrollbar-thumb { background: #192340; border-radius: 3px; }
  @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
  .a-card { background:linear-gradient(180deg,#0f1730 0%,#0b1224 100%); border:0.5px solid #192340; border-radius:16px; position:relative; overflow:hidden; }
  .a-title { font-size:10px; color:#6b7a99; letter-spacing:2px; font-family:'JetBrains Mono',monospace; text-transform:uppercase; }
  .a-row { transition:border-color .15s, background .15s; }
  .a-row:hover { border-color:#233156 !important; background:#0f1730 !important; }
  .a-input, .a-select { background:#060a14; border:0.5px solid #192340; border-radius:10px; color:#e6ebf5; font-family:'Plus Jakarta Sans',sans-serif; font-size:12.5px; outline:none; transition:border-color .15s; }
  .a-input:focus, .a-select:focus { border-color:#2dd4bf; }
  .a-btn { border:none; font-weight:700; border-radius:9px; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; transition:all .15s; font-size:12px; }
  .a-btn:hover { opacity:.88; transform:translateY(-1px); }
`

/* ───────── Charts ───────── */

function PersonaDonut({ counts, total }) {
  const r = 46, circ = 2 * Math.PI * r
  let acc = 0
  return (
    <div style={{ position:'relative', width:130, height:130, flexShrink:0 }}>
      <svg width="130" height="130" viewBox="0 0 130 130" style={{ transform:'rotate(-90deg)' }}>
        <circle cx="65" cy="65" r={r} fill="none" stroke="#14203d" strokeWidth="14" />
        {total > 0 && Object.entries(counts).map(([name, n]) => {
          if (!n) return null
          const len = (n / total) * circ
          const el = (
            <circle key={name} cx="65" cy="65" r={r} fill="none" stroke={PERSONAS[name]?.color || '#475569'}
              strokeWidth="14" strokeDasharray={`${Math.max(len - 2, 0)} ${circ - Math.max(len - 2, 0)}`}
              strokeDashoffset={-acc} />
          )
          acc += len
          return el
        })}
      </svg>
      <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
        <div style={{ fontSize:24, fontWeight:700, fontFamily:"'JetBrains Mono',monospace" }}>{total}</div>
        <div style={{ fontSize:8, color:T.faint, letterSpacing:2, fontFamily:"'JetBrains Mono',monospace" }}>PROFILED</div>
      </div>
    </div>
  )
}

function Histogram({ buckets }) {
  const max = Math.max(1, ...buckets.map(b => b.n))
  return (
    <div style={{ display:'flex', alignItems:'flex-end', gap:10, height:130, paddingTop:8 }}>
      {buckets.map(b => (
        <div key={b.label} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:6, height:'100%', justifyContent:'flex-end' }}>
          <div style={{ fontSize:11, fontWeight:700, color:b.n ? b.color : T.faint, fontFamily:"'JetBrains Mono',monospace" }}>{b.n}</div>
          <div style={{ width:'100%', height:`${(b.n / max) * 80}%`, minHeight:3, background:`linear-gradient(180deg, ${b.color}, ${b.color}55)`, borderRadius:'5px 5px 2px 2px', transition:'height 1s ease' }} />
          <div style={{ fontSize:9, color:T.muted, fontFamily:"'JetBrains Mono',monospace" }}>{b.label}</div>
        </div>
      ))}
    </div>
  )
}

function HBar({ label, value, max, color, right }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:11 }}>
      <div style={{ fontSize:11, color:'#aab6d3', width:92, flexShrink:0, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{label}</div>
      <div style={{ flex:1, height:7, background:'#14203d', borderRadius:4 }}>
        <div style={{ width:`${max ? Math.min(100, (value / max) * 100) : 0}%`, height:'100%', background:`linear-gradient(90deg, ${color}88, ${color})`, borderRadius:4, transition:'width 1s ease' }} />
      </div>
      <div style={{ fontSize:10, color:'#aab6d3', width:46, textAlign:'right', fontFamily:"'JetBrains Mono',monospace" }}>{right}</div>
    </div>
  )
}

function StatCard({ label, value, sub, color, icon, delay = 0 }) {
  return (
    <div className="a-card" style={{ padding:'16px 18px', display:'flex', alignItems:'center', gap:14, animation:`fadeUp .5s ease ${delay}s both` }}>
      <div style={{ position:'absolute', top:0, left:0, right:0, height:2, background:`linear-gradient(90deg, ${color}, transparent)` }} />
      <div style={{ width:42, height:42, borderRadius:11, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, background:`${color}14`, border:`0.5px solid ${color}40`, flexShrink:0 }}>{icon}</div>
      <div style={{ minWidth:0 }}>
        <div className="a-title" style={{ marginBottom:4 }}>{label}</div>
        <div style={{ fontSize:22, fontWeight:700, lineHeight:1.1 }}>{value}</div>
        {sub && <div style={{ fontSize:10, color:T.muted, marginTop:3 }}>{sub}</div>}
      </div>
    </div>
  )
}

/* ───────── Page ───────── */

export default function AdminDashboard() {
  const { token, role, logout } = useGameStore()
  const [playtestCount, setPlaytestCount] = useState(null)
  const [employees, setEmployees] = useState([])
  const [evaluation, setEvaluation] = useState(null)
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [personaFilter, setPersonaFilter] = useState('all')
  const [sortBy, setSortBy]       = useState('name')
  const navigate = useNavigate()

  useEffect(() => {
    getAllEmployees()
      .then(res => setEmployees(res.data))
      .catch(err => console.error('EMPLOYEE ERROR:', err))
      .finally(() => setLoading(false))

    playtestStatus()
      .then(res => setPlaytestCount(res.data))
      .catch(err => console.error(err))

    getTrainingEvaluation()
     .then(res => setEvaluation(res.data))
     .catch(err => console.error('EVALUATION ERROR:', err))  
  }, [])

  const handleAssign = async (sessionId, module) => {
    await assignTraining(sessionId, module)
    setEmployees(prev => prev.map(e =>
      e.session_id === sessionId ? { ...e, training_assigned: module } : e
    ))
  }

  const handleExport = async () => {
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
  }

  const completed = employees.filter(e => e.score !== null)
  const avgScore  = completed.length
    ? Math.round(completed.reduce((a, b) => a + (b.score || 0), 0) / completed.length)
    : null

  const stats = useMemo(() => {
    const counts = Object.fromEntries(Object.keys(PERSONAS).map(k => [k, 0]))
    employees.forEach(e => { if (e.persona && counts[e.persona] !== undefined) counts[e.persona]++ })
    const profiled = Object.values(counts).reduce((a, b) => a + b, 0)
    const highRisk = (counts['File Security Risk'] || 0) + (counts['Foundational Security Learner'] || 0)
    const assigned = employees.filter(e => e.training_assigned).length

    const buckets = [
      { label:'0-19',   min:0,  max:19,  color:'#f87171' },
      { label:'20-39',  min:20, max:39,  color:'#f87171' },
      { label:'40-59',  min:40, max:59,  color:'#fb923c' },
      { label:'60-79',  min:60, max:79,  color:'#60a5fa' },
      { label:'80-100', min:80, max:100, color:'#2dd4bf' },
    ].map(b => ({ ...b, n: completed.filter(e => e.score >= b.min && e.score <= b.max).length }))

    const domAvg = key => {
      const vals = employees.map(e => e[key]).filter(v => v != null)
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
    }
    const domains = [
      { label:'Password', value:domAvg('password_score'), color:'#60a5fa' },
      { label:'Phishing', value:domAvg('phishing_score'), color:'#a78bfa' },
      { label:'Files',    value:domAvg('file_score'),     color:'#fb923c' },
    ]
    const known = domains.filter(d => d.value != null)
    const weakest = known.length ? known.reduce((a, b) => (b.value < a.value ? b : a)) : null

    const deptMap = {}
    completed.forEach(e => {
      const d = e.department || 'No dept.'
      deptMap[d] = deptMap[d] || { sum:0, n:0 }
      deptMap[d].sum += e.score || 0
      deptMap[d].n++
    })
    const depts = Object.entries(deptMap)
      .map(([name, v]) => ({ name, avg: Math.round(v.sum / v.n), n: v.n }))
      .sort((a, b) => a.avg - b.avg)
      .slice(0, 6)

    return { counts, profiled, highRisk, assigned, buckets, domains, weakest, depts }
  }, [employees])

  const filtered = useMemo(() => {
    let list = employees.filter(e =>
      (e.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (e.department || '').toLowerCase().includes(search.toLowerCase())
    )
    if (personaFilter !== 'all') list = list.filter(e => e.persona === personaFilter)
    const byScore = dir => (a, b) => {
      if (a.score == null && b.score == null) return 0
      if (a.score == null) return 1
      if (b.score == null) return -1
      return dir * (a.score - b.score)
    }
    if (sortBy === 'high') list = [...list].sort(byScore(-1))
    else if (sortBy === 'low') list = [...list].sort(byScore(1))
    else list = [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
    return list
  }, [employees, search, personaFilter, sortBy])

  const pct = playtestCount ? Math.min(100, Number(playtestCount.progress_pct) || 0) : 0

  return (
    <div style={{ minHeight:'100vh', fontFamily:"'Plus Jakarta Sans',sans-serif", color:T.text, padding:'0 0 40px',
      background:`radial-gradient(1200px 500px at 70% -10%, rgba(45,212,191,0.06), transparent), ${T.bg}` }}>
      <style>{CSS}</style>

      {/* Top bar */}
      <div style={{ padding:'14px 32px', borderBottom:`0.5px solid ${T.border}`, display:'flex', justifyContent:'space-between', alignItems:'center', background:'rgba(5,8,16,0.85)', backdropFilter:'blur(10px)', position:'sticky', top:0, zIndex:10 }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <img src="/risklens-logo.png" alt="RiskLens logo"
            style={{ width:38, height:38, objectFit:'contain', flexShrink:0, display:'block' }}
            onError={e => { e.currentTarget.style.display = 'none' }} />
          <div>
            <div style={{ fontSize:18, fontWeight:800, letterSpacing:3, color:'#2dd4bf' }}>RiskLens</div>
            <div style={{ fontSize:8, color:T.faint, letterSpacing:3, marginTop:2, fontFamily:"'JetBrains Mono',monospace" }}>SECURITY TEAM DASHBOARD</div>
          </div>
        </div>
        <button
          onClick={() => { logout(); navigate('/') }}
          style={{ padding:'9px 18px', border:`0.5px solid ${T.border}`, background:'transparent', color:T.muted, borderRadius:9, cursor:'pointer', fontFamily:"'Plus Jakarta Sans',sans-serif", fontSize:12, display:'flex', alignItems:'center', gap:8, transition:'all .2s' }}
          onMouseEnter={e => { e.currentTarget.style.borderColor='#f87171'; e.currentTarget.style.color='#f87171' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor=T.border; e.currentTarget.style.color=T.muted }}>
          ⏻&nbsp; Logout
        </button>
      </div>

      <div style={{ maxWidth:1400, margin:'0 auto', padding:'26px 32px 0' }}>

        <div style={{ fontSize:9, color:T.faint, letterSpacing:3, fontFamily:"'JetBrains Mono',monospace", marginBottom:14 }}>ORGANISATION OVERVIEW</div>

        {/* Stat cards */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(210px, 1fr))', gap:14, marginBottom:16 }}>
          <StatCard label="Total employees"      value={employees.length}  sub="Registered accounts"        color="#2dd4bf" icon="👥" delay={0} />
          <StatCard label="Completed assessment" value={completed.length}  sub={employees.length ? `${Math.round((completed.length / employees.length) * 100)}% completion` : 'No data yet'} color="#a78bfa" icon="✅" delay={0.05} />
          <StatCard label="Avg security score"   value={avgScore ?? '—'}   sub="Across completed sessions"  color={scoreColor(avgScore)} icon="🛡️" delay={0.1} />
          <StatCard label="High-risk employees"  value={stats.highRisk}    sub="Social Eng. Victim + Foundational Security Learner" color="#f87171" icon="⚠️" delay={0.15} />
          <StatCard label="Training assigned"    value={`${stats.assigned} / ${employees.length}`} sub="Employees with an assignment" color="#fb923c" icon="📚" delay={0.2} />
        </div>

        {/* Charts */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(330px, 1fr))', gap:14, marginBottom:16 }}>

          <div className="a-card" style={{ padding:22, animation:'fadeUp .45s ease' }}>
            <div className="a-title" style={{ marginBottom:16 }}>Persona distribution</div>
            <div style={{ display:'flex', alignItems:'center', gap:22 }}>
              <PersonaDonut counts={stats.counts} total={stats.profiled} />
              <div style={{ flex:1 }}>
                {Object.entries(PERSONAS).map(([name, cfg]) => (
                  <div key={name} style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                    <span style={{ width:9, height:9, borderRadius:3, background:cfg.color, flexShrink:0 }} />
                    <span style={{ fontSize:11, color:'#aab6d3', flex:1 }}>{name}</span>
                    <span style={{ fontSize:11, fontWeight:700, fontFamily:"'JetBrains Mono',monospace", color:stats.counts[name] ? cfg.color : T.faint }}>{stats.counts[name]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="a-card" style={{ padding:22, animation:'fadeUp .5s ease' }}>
            <div className="a-title" style={{ marginBottom:6 }}>Score distribution</div>
            <Histogram buckets={stats.buckets} />
          </div>

          <div className="a-card" style={{ padding:22, animation:'fadeUp .55s ease' }}>
            <div className="a-title" style={{ marginBottom:16 }}>Average by domain</div>
            {stats.domains.map(d => (
              <HBar key={d.label} label={d.label} value={d.value || 0} max={5} color={d.color}
                right={d.value != null ? `${d.value.toFixed(1)}/5` : '—'} />
            ))}
            <div style={{ fontSize:10.5, color:T.muted, marginTop:14, lineHeight:1.6, paddingTop:12, borderTop:`0.5px solid ${T.border}` }}>
              {stats.weakest
                ? <>Weakest area across the organisation: <span style={{ color:stats.weakest.color, fontWeight:700 }}>{stats.weakest.label}</span></>
                : 'Waiting for completed assessments.'}
            </div>
          </div>
        </div>

        {/* Dept + Playtest */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(330px, 1fr))', gap:14, marginBottom:24 }}>

          <div className="a-card" style={{ padding:22, animation:'fadeUp .6s ease' }}>
            <div className="a-title" style={{ marginBottom:16 }}>Lowest-scoring departments</div>
            {stats.depts.length === 0
              ? <div style={{ fontSize:11, color:T.muted }}>No completed assessments yet.</div>
              : stats.depts.map(d => (
                <HBar key={d.name} label={d.name} value={d.avg} max={100} color={scoreColor(d.avg)} right={`${d.avg} · n${d.n}`} />
              ))}
          </div>

          <div className="a-card" style={{ padding:22, animation:'fadeUp .65s ease', display:'flex', flexDirection:'column', justifyContent:'space-between', gap:16 }}>
            <div>
              <div className="a-title" style={{ marginBottom:12 }}>Playtest dataset</div>
              <div style={{ fontSize:13, fontWeight:600 }}>
                {playtestCount
                  ? `${playtestCount.completed_sessions} of 100 sessions collected (${playtestCount.progress_pct}%)`
                  : 'Loading...'}
              </div>
              <div style={{ height:8, background:'#14203d', borderRadius:4, marginTop:12, overflow:'hidden' }}>
                <div style={{ width:`${pct}%`, height:'100%', background:'linear-gradient(90deg,#2dd4bf88,#2dd4bf)', borderRadius:4, transition:'width 1.2s ease' }} />
              </div>
            </div>
            <button className="a-btn" onClick={handleExport}
              style={{ padding:'11px 18px', background:'#2dd4bf', color:'#030712' }}>
              Export Dataset CSV
            </button>
          </div>
        </div>


{/* Results & Evaluation */}
<div className="a-card" style={{ padding: 24, marginBottom: 24 }}>
  <div className="a-title" style={{ marginBottom: 8 }}>
    RESULTS & EVALUATION
  </div>

  <h2 style={{ fontSize: 21, fontWeight: 800, marginBottom: 8 }}>
    Training Performance Analysis
  </h2>

  <p style={{ color: '#94a3b8', fontSize: 12, marginBottom: 22 }}>
    Comparison of initial game performance and post-training
    knowledge assessment. Both scores are presented as percentages.
  </p>

  {!evaluation || evaluation.total_completed === 0 ? (
    <p style={{ color: '#94a3b8' }}>
      No post-training assessments have been submitted yet.
    </p>
  ) : (
    <>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: 12,
        marginBottom: 28
      }}>
        {[
          ['Participants', evaluation.total_completed, '#2dd4bf'],
          ['Initial game average', `${evaluation.average_before}%`, '#60a5fa'],
          ['Post-training average', `${evaluation.average_after}%`, '#a78bfa'],
          ['Average difference', `${evaluation.average_difference > 0 ? '+' : ''}${evaluation.average_difference} pp`,
            evaluation.average_difference >= 0 ? '#2dd4bf' : '#f87171']
        ].map(([label, value, color]) => (
          <div key={label} style={{
            padding: 17,
            background: '#0b1220',
            border: '1px solid #26344b',
            borderRadius: 12
          }}>
            <div style={{ color: '#94a3b8', fontSize: 11 }}>{label}</div>
            <div style={{ color, fontSize: 25, fontWeight: 800, marginTop: 8 }}>
              {value}
            </div>
          </div>
        ))}
      </div>

      <h3 style={{ marginBottom: 18, fontSize: 15 }}>
        Performance by Security Area
      </h3>

      {[
        ['Password Security', 'password'],
        ['Phishing Awareness', 'phishing'],
        ['Secure File Handling', 'files']
      ].map(([label, key]) => {
        const d = evaluation.domains[key]

        return (
          <div key={key} style={{ marginBottom: 23 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
              {label}
            </div>

            {[
              ['Initial Game', d.before, '#60a5fa'],
              ['Post-Training', d.after, '#2dd4bf']
            ].map(([name, score, color]) => (
              <div key={name} style={{ marginBottom: 8 }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 11,
                  color: '#94a3b8',
                  marginBottom: 5
                }}>
                  <span>{name}</span>
                  <span>{score}%</span>
                </div>
                <div style={{
                  height: 12,
                  background: '#19243a',
                  borderRadius: 6,
                  overflow: 'hidden'
                }}>
                  <div style={{
                    width: `${Math.min(100, Math.max(0, score))}%`,
                    height: '100%',
                    background: color,
                    borderRadius: 6
                  }} />
                </div>
              </div>
            ))}
          </div>
        )
      })}

      <h3 style={{ fontSize: 15, marginTop: 28, marginBottom: 12 }}>
        Individual Participant Results
      </h3>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ color: '#94a3b8', textAlign: 'left' }}>
              {['Participant', 'Persona', 'Initial', 'Post', 'Difference'].map(h => (
                <th key={h} style={{ padding: 10, borderBottom: '1px solid #26344b' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {evaluation.participants.map(p => (
              <tr key={p.session_id}>
                <td style={{ padding: 10 }}>{p.player_name}</td>
                <td style={{ padding: 10 }}>{p.persona}</td>
                <td style={{ padding: 10 }}>{p.before_overall}%</td>
                <td style={{ padding: 10 }}>{p.after_overall}%</td>
                <td style={{
                  padding: 10,
                  color: p.difference >= 0 ? '#2dd4bf' : '#f87171'
                }}>
                  {p.difference > 0 ? '+' : ''}{p.difference} pp
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p style={{ color: '#64748b', fontSize: 11, marginTop: 18 }}>
        Note: Percentage-point differences are descriptive comparisons
        between different assessment formats. They do not establish
        causal training effectiveness.
      </p>
    </>
  )}
</div>


        {/* Employee table */}
        <div style={{ fontSize:9, color:T.faint, letterSpacing:3, fontFamily:"'JetBrains Mono',monospace", marginBottom:14 }}>EMPLOYEES</div>

        <div style={{ display:'flex', gap:10, marginBottom:14, flexWrap:'wrap' }}>
          <div style={{ position:'relative', flex:'1 1 280px' }}>
            <span style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:T.faint, fontSize:13 }}>🔍</span>
            <input className="a-input" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name or department..." style={{ width:'100%', padding:'11px 14px 11px 38px' }} />
          </div>
          <select className="a-select" value={personaFilter} onChange={e => setPersonaFilter(e.target.value)} style={{ padding:'11px 14px', cursor:'pointer' }}>
            <option value="all">All personas</option>
            {Object.keys(PERSONAS).map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <select className="a-select" value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ padding:'11px 14px', cursor:'pointer' }}>
            <option value="name">Sort: Name</option>
            <option value="high">Sort: Score high → low</option>
            <option value="low">Sort: Score low → high</option>
          </select>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:COLS, gap:12, padding:'0 18px', marginBottom:8, fontSize:9.5, color:T.faint, letterSpacing:2, textTransform:'uppercase', fontFamily:"'JetBrains Mono',monospace" }}>
          <span>Employee</span>
          <span style={{ textAlign:'center' }}>Password</span>
          <span style={{ textAlign:'center' }}>Phishing</span>
          <span style={{ textAlign:'center' }}>Files</span>
          <span style={{ textAlign:'center' }}>Overall</span>
          <span>Persona</span>
          <span>Training</span>
        </div>

        {loading ? (
          <div style={{ textAlign:'center', padding:'70px 0', color:T.muted, fontSize:13 }}>Loading employees...</div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign:'center', padding:'70px 0', color:T.muted, fontSize:13 }}>No employees found.</div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {filtered.map(emp => {
              const pcol = PERSONAS[emp.persona]?.color || '#6b7a99'
              return (
                <div key={emp.id} className="a-row"
                  style={{ display:'grid', gridTemplateColumns:COLS, gap:12, alignItems:'center', background:T.card, border:`0.5px solid ${T.border}`, borderRadius:14, padding:'14px 18px' }}>

                  <div style={{ display:'flex', alignItems:'center', gap:12, minWidth:0 }}>
                    <div style={{ width:38, height:38, borderRadius:11, display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:700, flexShrink:0, background:`${pcol}1f`, color:pcol, border:`0.5px solid ${pcol}55` }}>
                      {(emp.name || '?')[0].toUpperCase()}
                    </div>
                    <div style={{ minWidth:0 }}>
                      <div style={{ fontSize:13, fontWeight:600, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{emp.name}</div>
                      <div style={{ fontSize:10.5, color:T.muted, marginTop:2 }}>{emp.department || 'No dept.'}</div>
                    </div>
                  </div>

                  {[['password_score', '#60a5fa'], ['phishing_score', '#a78bfa'], ['file_score', '#fb923c']].map(([key, c]) => (
                    <div key={key} style={{ textAlign:'center' }}>
                      <div style={{ fontSize:14, fontWeight:700, color:emp[key] != null ? c : T.faint, fontFamily:"'JetBrains Mono',monospace" }}>{emp[key] ?? '—'}</div>
                      <div style={{ fontSize:9, color:T.faint, marginTop:1 }}>/ 5</div>
                    </div>
                  ))}

                  <div style={{ textAlign:'center' }}>
                    <div style={{ fontSize:16, fontWeight:700, color:scoreColor(emp.score), fontFamily:"'JetBrains Mono',monospace" }}>{emp.score ?? '—'}</div>
                    <div style={{ height:3, background:'#14203d', borderRadius:2, marginTop:5 }}>
                      <div style={{ width:`${emp.score || 0}%`, height:'100%', background:scoreColor(emp.score), borderRadius:2 }} />
                    </div>
                  </div>

                  <div>
                    <span style={{ fontSize:10.5, fontWeight:600, padding:'4px 11px', borderRadius:20, border:`0.5px solid ${pcol}55`, background:`${pcol}14`, color:pcol, whiteSpace:'nowrap' }}>
                      {emp.persona ?? 'No persona yet'}
                    </span>
                  </div>

                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <select className="a-select"
                      onChange={e => e.target.value && handleAssign(emp.session_id, e.target.value)}
                      value={emp.training_assigned || ''}
                      style={{ flex:1, padding:'9px 10px', fontSize:11.5, cursor:'pointer', minWidth:0 }}>
                      <option value="" disabled>Assign training...</option>
                      {trainingOptions.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    {emp.training_assigned && (
                      <div style={{ width:24, height:24, borderRadius:'50%', background:'rgba(45,212,191,0.12)', border:'0.5px solid rgba(45,212,191,0.4)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#2dd4bf" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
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