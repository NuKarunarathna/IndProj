import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { submitPassword } from '../api/gameApi'

// ── Password strength evaluator ───────────────────────────────────────────────
const COMMON = ['password','qwerty','letmein','123456','abc123','admin','welcome',
                'monkey','dragon','master','hello','summer','winter','football','iloveyou']

function evalPwd(pwd) {
  if (!pwd) return { score:0, label:'Empty', color:'#374151', pct:0, criteria:{} }
  const c = {
    'Min 8 chars':    pwd.length >= 8,
    'Min 12 chars':   pwd.length >= 12,
    'Uppercase A-Z':  /[A-Z]/.test(pwd),
    'Lowercase a-z':  /[a-z]/.test(pwd),
    'Number 0-9':     /[0-9]/.test(pwd),
    'Symbol !@#…':    /[!@#$%^&*()\-_+=?<>]/.test(pwd),
    'Not a common word': !COMMON.some(w => pwd.toLowerCase().includes(w)),
  }
  const score = Object.values(c).filter(Boolean).length
  const pct   = Math.round((score / 7) * 100)
  const label = score <= 1 ? 'Very Weak' : score <= 3 ? 'Weak' : score <= 4 ? 'Fair' : score <= 6 ? 'Strong' : 'Very Strong'
  const color = score <= 1 ? '#ef4444' : score <= 3 ? '#f97316' : score <= 4 ? '#eab308' : '#4ade80'
  return { score, label, color, pct, criteria: c }
}

// ── Game data ────────────────────────────────────────────────────────────────

// Phase 1 — Judge only (5 rounds)
const PHASE1 = [
  [{ pwd:'qwerty',        s:0, tip:'Common keyboard pattern — instantly cracked' },
   { pwd:'MyDog2024!',    s:4, tip:'Has capital, number and symbol — decent' },
   { pwd:'mX#9kL!2vP@q',  s:7, tip:'Random mixed characters — very strong' }],

  [{ pwd:'123456',        s:0, tip:'Pure number sequence — always tried first' },
   { pwd:'Fluffy99!',     s:4, tip:'Pet name + number + symbol — moderate' },
   { pwd:'Tr0ub4d0r&3Kx', s:6, tip:'Long, mixed, no real pattern' }],

  [{ pwd:'abc',           s:0, tip:'Too short and too simple' },
   { pwd:'Summer@2024',   s:4, tip:'Season + year — very predictable' },
   { pwd:'j7#Lm2!pQ9vX',  s:7, tip:'No recognisable pattern at all' }],

  [{ pwd:'pass',          s:0, tip:'Extremely common, 4 characters only' },
   { pwd:'Hello@123',     s:4, tip:'Hello is a dictionary word' },
   { pwd:'K#9mXv!L@2nP',  s:7, tip:'Fully random — ideal password' }],

  [{ pwd:'letmein',       s:0, tip:'Classic weak password — in every wordlist' },
   { pwd:'Dragon7!@',     s:4, tip:'Dragon is one of the most guessed words' },
   { pwd:'cX#9!Lm2vP@q',  s:7, tip:'Long, complex, no words' }],
]

// Phase 2 — Build only (5 rounds)
const PHASE2 = [
  { weak:'hello',      scenario:'your work email login',     target:5 },
  { weak:'123456',     scenario:'your online banking app',   target:5 },
  { weak:'mypassword', scenario:'company VPN access',        target:5 },
  { weak:'company1',   scenario:'HR system login',           target:5 },
  { weak:'summer',     scenario:'cloud storage account',     target:5 },
]

// Phase 3 — Combined: judge then build (5 rounds)
const PHASE3 = [
  { judge:[
      { pwd:'P@ssword1',    s:3, tip:'Common substitution pattern' },
      { pwd:'P@55w0rd!1',   s:5, tip:'Better but still predictable base' },
      { pwd:'P@55w#rd!1Kx', s:7, tip:'Extended — length and symbols added' },
    ],
    build:{ weak:'P@ssword1', scenario:'admin panel access', target:6 },
  },
  { judge:[
      { pwd:'Welcome1!',    s:3, tip:'"Welcome" is extremely common' },
      { pwd:'W3lc0me!23',   s:5, tip:'Substitutions help but base is guessable' },
      { pwd:'W3lc#m3!23Kx', s:7, tip:'Longer with added complexity' },
    ],
    build:{ weak:'Welcome1', scenario:'server SSH access', target:6 },
  },
  { judge:[
      { pwd:'Football7',    s:2, tip:'Sport word, no symbols' },
      { pwd:'F00tb@ll7!',   s:5, tip:'Better — symbols and substitutions' },
      { pwd:'F00t#@ll7!mKx',s:7, tip:'Random suffix makes it strong' },
    ],
    build:{ weak:'Football7', scenario:'financial database', target:6 },
  },
  { judge:[
      { pwd:'Qwerty123!',   s:3, tip:'Keyboard pattern — first thing hackers try' },
      { pwd:'Qw3rty!23#',   s:5, tip:'Substitutions on keyboard pattern' },
      { pwd:'Qw3rt!y23#Kx', s:7, tip:'Breaking pattern with extra characters' },
    ],
    build:{ weak:'Qwerty123', scenario:'cloud backup system', target:6 },
  },
  { judge:[
      { pwd:'iloveyou1',    s:2, tip:'One of the most common passwords globally' },
      { pwd:'!L0v3Y0u#1',   s:5, tip:'Heavy substitution but meaning is guessable' },
      { pwd:'!L0v3#Y0u@1Kx',s:7, tip:'Length and complexity make it viable' },
    ],
    build:{ weak:'iloveyou', scenario:'CEO email account', target:6 },
  },
]

const STORIES = {
  1:{ title:'Judge the Passwords',   text:'<strong>Alert, Agent.</strong> Weak passwords are the number one entry point for hackers. Click the three passwords <strong>in order from weakest to strongest</strong> before the intruder reaches the vault.' },
  2:{ title:'Build Strong Passwords',text:'<strong>Step up, Agent.</strong> Now you must <strong>create passwords</strong> strong enough to hold the firewall. Type a password that meets enough security criteria — then submit to push the hacker back.' },
  3:{ title:'Judge and Build',       text:'<strong>Final test, Agent.</strong> First rank the passwords from weakest to strongest, then <strong>build one that beats them all</strong>. Both skills are required at this level.' },
}

const HINTS = {
  1:'Look for: length, uppercase letters, numbers, symbols, and avoid common words or patterns.',
  2:'Strong password needs: 8+ chars, uppercase, lowercase, a number, a symbol, and avoid common words.',
  3:'Rank first, then build. Use everything you learned in phases 1 and 2.',
}

const BADGES = [
  { id:'judge',    icon:'⚖️', label:'JUDGE',     desc:'All rankings correct', color:'#60a5fa' },
  { id:'builder',  icon:'🔨', label:'BUILDER',   desc:'All passwords strong', color:'#4ade80' },
  { id:'ironwall', icon:'🧱', label:'IRON WALL', desc:'No lives lost',        color:'#fb923c' },
]

// ── Component ────────────────────────────────────────────────────────────────
export default function PlaytestVaultRoom() {
  const canvasRef  = useRef(null)
  const inputRef   = useRef(null)
  const animRef    = useRef(null)
  const stateRef   = useRef({
    tick:0, hackerX:0, vaultX:0,
    lives:3, score:0, combo:0, maxCombo:0,
    particles:[], redFlash:0, greenFlash:0, screenShake:0,
    judgeCorrect:0, buildCorrect:0, startTime:Date.now(),
    gameOver:false, won:false,
  })

  const [showInstructions, setShowInstructions] = useState(true)
  const [gameStarted,      setGameStarted]      = useState(false)

  // Game progression
  const [phase,      setPhase]      = useState(1)       // 1|2|3
  const [roundIdx,   setRoundIdx]   = useState(0)       // 0-4 within phase
  const [task,       setTask]       = useState(0)       // 0-14 total
  const [subMode,    setSubMode]    = useState('judge') // 'judge'|'build'|'feedback'
  const [status,     setStatus]     = useState('playing')
  const [badges,     setBadges]     = useState([])

  // Judge state
  const [selected,   setSelected]   = useState([])      // indices clicked so far
  const [judgeDone,  setJudgeDone]  = useState(false)
  const [judgeOk,    setJudgeOk]    = useState(null)    // true|false|null

  // Build state
  const [buildTyped, setBuildTyped] = useState('')
  const [pwStrength, setPwStrength] = useState(evalPwd(''))

  // UI mirrors
  const [lives,  setLives]  = useState(3)
  const [score,  setScore]  = useState(0)
  const [uiPhase,setUiPhase]= useState(1)

  const { updateScore, updateBehavior, sessionId } = useGameStore()
  const navigate = useNavigate()

  // ── Derived data ─────────────────────────────────────────────────────────
  const currentJudgeSet = phase === 1 ? PHASE1[roundIdx]
                        : phase === 3 ? PHASE3[roundIdx].judge
                        : null

  // shuffle once per round so order isn't always the same
  const [shuffled, setShuffled] = useState([])
  useEffect(() => {
    if (currentJudgeSet) {
      const idx = [0,1,2].sort(() => Math.random()-0.5)
      setShuffled(idx)
    }
  }, [phase, roundIdx])

  const currentBuild = phase === 2 ? PHASE2[roundIdx]
                     : phase === 3 ? PHASE3[roundIdx].build
                     : null

  const phaseColor = phase === 3 ? '#ef4444' : phase === 2 ? '#a855f7' : '#7c3aed'

  // ── Canvas loop ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!gameStarted) return
    const canvas = canvasRef.current
    const ctx    = canvas.getContext('2d')
    const W      = canvas.width  = canvas.offsetWidth
    const H      = canvas.height = canvas.offsetHeight
    const s      = stateRef.current
    s.vaultX  = W - 130
    s.hackerX = W * 0.14

    const addP = (x,y,color,n=10) => {
      for(let i=0;i<n;i++) s.particles.push({
        x, y, vx:(Math.random()-0.5)*8, vy:(Math.random()-0.5)*8-3,
        life:1, color, size:2+Math.random()*5,
      })
    }
    stateRef.current._addP = addP

    const drawBG = () => {
      ctx.fillStyle='#070910'; ctx.fillRect(0,0,W,H)
      ctx.strokeStyle='#0e1018'; ctx.lineWidth=1
      for(let y=0;y<H*0.72;y+=34){ ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke() }
      for(let x=0;x<W;x+=68){ ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H*0.72);ctx.stroke() }
      ctx.fillStyle='#090b14'; ctx.fillRect(0,H*0.72,W,H*0.28)
      ctx.strokeStyle='#151c28'; ctx.lineWidth=1.5
      ctx.beginPath();ctx.moveTo(0,H*0.72);ctx.lineTo(W,H*0.72);ctx.stroke()
      ctx.strokeStyle='#0f1420'; ctx.lineWidth=0.8
      for(let x=0;x<W;x+=48){ ctx.beginPath();ctx.moveTo(x,H*0.72);ctx.lineTo(x,H);ctx.stroke() }
      for(let y=H*0.72;y<H;y+=24){ ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke() }
      const vp={x:W/2,y:H*0.35}
      ctx.strokeStyle='#0d1020'; ctx.lineWidth=0.5
      for(let x=0;x<W;x+=90){ ctx.beginPath();ctx.moveTo(x,H);ctx.lineTo(vp.x,vp.y);ctx.stroke() }
      for(let lx=W*0.2;lx<W;lx+=W*0.22){
        const on=Math.sin(s.tick/28+lx)>-0.3
        ctx.fillStyle=on?'#fffbe622':'#ffffff04'
        ctx.beginPath();ctx.ellipse(lx,0,28,7,0,0,Math.PI*2);ctx.fill()
      }
      if(s.lives<3&&Math.sin(s.tick/14)>0){
        ctx.fillStyle='rgba(239,68,68,0.07)';ctx.fillRect(0,0,W,H)
        ctx.fillStyle='#ef4444'
        ;[18,W-18].forEach(lx=>{ctx.beginPath();ctx.arc(lx,14,7,0,Math.PI*2);ctx.fill()})
      }
      if(s.redFlash>0){ ctx.fillStyle=`rgba(239,68,68,${s.redFlash*0.35})`;ctx.fillRect(0,0,W,H);s.redFlash-=0.05 }
      if(s.greenFlash>0){ ctx.fillStyle=`rgba(74,222,128,${s.greenFlash*0.2})`;ctx.fillRect(0,0,W,H);s.greenFlash-=0.05 }
    }

    const drawHacker = (x,y) => {
      const sz=54; const gc='#7c3aed'
      ctx.save()
      ctx.fillStyle='rgba(124,58,237,0.1)';ctx.beginPath();ctx.ellipse(x,y+3,sz*0.4,sz*0.07,0,0,Math.PI*2);ctx.fill()
      ctx.fillStyle='#0a0a18';ctx.strokeStyle=gc;ctx.lineWidth=1.5
      ctx.shadowBlur=12;ctx.shadowColor=gc
      ctx.beginPath();ctx.roundRect(x-sz*0.3,y-sz*1.55,sz*0.6,sz*0.82,5);ctx.fill();ctx.stroke()
      ctx.beginPath();ctx.arc(x,y-sz*1.82,sz*0.28,0,Math.PI*2);ctx.fill();ctx.stroke()
      ctx.shadowBlur=0
      ctx.fillStyle='#020210';ctx.beginPath();ctx.ellipse(x,y-sz*1.79,sz*0.14,sz*0.09,0,0,Math.PI*2);ctx.fill()
      const eg=0.5+0.5*Math.sin(s.tick/16)
      ctx.fillStyle=`rgba(124,58,237,${eg})`;ctx.shadowBlur=8;ctx.shadowColor=gc
      ctx.beginPath();ctx.arc(x-sz*0.09,y-sz*1.85,sz*0.05,0,Math.PI*2);ctx.arc(x+sz*0.09,y-sz*1.85,sz*0.05,0,Math.PI*2);ctx.fill()
      ctx.shadowBlur=0
      const sw=Math.sin(s.tick/14)*sz*0.17
      ctx.strokeStyle='#0a0a18';ctx.lineWidth=sz*0.1;ctx.lineCap='round'
      ctx.beginPath()
      ctx.moveTo(x-sz*0.3,y-sz*1.12);ctx.lineTo(x-sz*0.52,y-sz*0.82+sw)
      ctx.moveTo(x+sz*0.3,y-sz*1.12);ctx.lineTo(x+sz*0.52,y-sz*0.82-sw)
      ctx.moveTo(x-sz*0.14,y-sz*0.73);ctx.lineTo(x-sz*0.16-sw*0.5,y-sz*0.33)
      ctx.moveTo(x+sz*0.14,y-sz*0.73);ctx.lineTo(x+sz*0.16+sw*0.5,y-sz*0.33)
      ctx.stroke()
      ctx.fillStyle=gc;ctx.font='bold 8px monospace';ctx.textAlign='center'
      ctx.fillText(`PHASE ${s.phase||1}`,x,y-sz*2.06)
      ctx.textAlign='left';ctx.restore()
    }

    const drawVault = (x,y) => {
      const cr=s.lives<3; const gc=cr?'#ef4444':'#4ade80'
      ctx.save()
      ctx.shadowBlur=cr?0:18;ctx.shadowColor=gc
      ctx.fillStyle=cr?'#180505':'#091628';ctx.strokeStyle=gc;ctx.lineWidth=2.5
      ctx.beginPath();ctx.roundRect(x-56,y-90,112,122,8);ctx.fill();ctx.stroke()
      ctx.shadowBlur=0
      ctx.fillStyle=gc;ctx.font='bold 8px monospace';ctx.textAlign='center'
      ctx.fillText('CLASSIFIED',x,y-76)
      const rot=s.tick/38
      ctx.strokeStyle=gc;ctx.lineWidth=3
      ctx.beginPath();ctx.arc(x,y-30,31,0,Math.PI*2);ctx.stroke()
      for(let i=0;i<8;i++){
        const a=rot+i*Math.PI/4
        ctx.beginPath();ctx.moveTo(x+9*Math.cos(a),y-30+9*Math.sin(a));ctx.lineTo(x+31*Math.cos(a),y-30+31*Math.sin(a));ctx.stroke()
      }
      ctx.fillStyle=gc;ctx.beginPath();ctx.arc(x,y-30,9,0,Math.PI*2);ctx.fill()
      ;[-44,44].forEach(dx=>{ctx.fillStyle='#374151';ctx.beginPath();ctx.arc(x+dx,y-30,5,0,Math.PI*2);ctx.fill()})
      ctx.textAlign='left';ctx.restore()
    }

    const drawBreachBar = () => {
      const gap=s.vaultX-s.hackerX-88
      const pct=Math.max(0,Math.min(1,1-gap/(W-240)))
      const by=H-22
      ctx.fillStyle='#0d1117';ctx.beginPath();ctx.roundRect(14,by,W-28,8,4);ctx.fill()
      const bc=pct<0.4?'#4ade80':pct<0.7?'#eab308':'#ef4444'
      ctx.fillStyle=bc;ctx.shadowBlur=6;ctx.shadowColor=bc
      ctx.beginPath();ctx.roundRect(14,by,(W-28)*pct,8,4);ctx.fill();ctx.shadowBlur=0
      ctx.fillStyle='#4b5563';ctx.font='8px monospace'
      ctx.fillText('BREACH LEVEL',14,by-3)
    }

    const loop = () => {
      ctx.save();ctx.clearRect(0,0,W,H);drawBG();s.tick++
      if(s.screenShake>0){ ctx.translate((Math.random()-0.5)*s.screenShake,(Math.random()-0.5)*s.screenShake);s.screenShake-=0.5 }
      s.particles=s.particles.filter(p=>p.life>0)
      s.particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=0.1;p.life-=0.03;ctx.globalAlpha=p.life;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1})
      drawVault(s.vaultX,H*0.72)
      drawHacker(s.hackerX,H*0.72)
      drawBreachBar()
      ctx.restore()
      animRef.current=requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(animRef.current)
  }, [gameStarted])

  // ── Answer handlers ───────────────────────────────────────────────────────
  const pushBack  = () => { stateRef.current.hackerX = Math.max(stateRef.current.vaultX * 0.14, stateRef.current.hackerX - 70); stateRef.current.greenFlash = 0.6 }
  const pushFwd   = () => { stateRef.current.hackerX = Math.min(stateRef.current.vaultX - 100, stateRef.current.hackerX + 70); stateRef.current.redFlash = 1; stateRef.current.screenShake = 6 }

  const advanceRound = useCallback((success) => {
    const s = stateRef.current
    const nextTask = task + 1

    if (success) {
      const pts = 15 * phase * Math.max(1, Math.floor((s.combo+1)/3))
      s.score += pts; s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo)
      pushBack()
      stateRef.current._addP(s.vaultX - 80, canvasRef.current?.height * 0.72 || 300, '#4ade80', 12)
      setScore(s.score)
    } else {
      s.combo = 0
      const newLives = Math.max(0, s.lives - 1)
      s.lives = newLives
      pushFwd()
      stateRef.current._addP(s.hackerX, canvasRef.current?.height * 0.72 || 300, '#ef4444', 12)
      setLives(newLives)
      if (newLives <= 0) { endGame(false); return }
    }

    if (nextTask >= 15) { endGame(true); return }

    // Phase transition
    const newPhase = nextTask < 5 ? 1 : nextTask < 10 ? 2 : 3
    const newRound = nextTask % 5
    stateRef.current.phase = newPhase

    setTask(nextTask)
    setPhase(newPhase)
    setRoundIdx(newRound)
    setUiPhase(newPhase)
    setSelected([])
    setJudgeDone(false)
    setJudgeOk(null)
    setBuildTyped('')
    setPwStrength(evalPwd(''))

    // Set initial subMode for next phase
    if (newPhase === 1) setSubMode('judge')
    else if (newPhase === 2) setSubMode('build')
    else setSubMode('judge') // phase 3 starts with judge
  }, [task, phase])

  const endGame = (won) => {
    const s = stateRef.current
    cancelAnimationFrame(animRef.current)
    const earned = []
    if (s.judgeCorrect >= 10) earned.push('judge')
    if (s.buildCorrect >= 5)  earned.push('builder')
    if (s.lives === 3)        earned.push('ironwall')
    s.badges = earned
    setBadges(earned)
    setStatus(won ? 'won' : 'lost')
  }

  // Judge: player clicks a password card
  const handleJudgeClick = useCallback((displayIdx) => {
    if (judgeDone) return
    if (selected.includes(displayIdx)) return

    const newSelected = [...selected, displayIdx]
    setSelected(newSelected)

    if (newSelected.length === 3) {
      // Check if the order matches sorted by strength
      const set = currentJudgeSet
      const correct = newSelected.every((dispIdx, rank) => {
        // shuffled[dispIdx] is the original index in the set
        const origIdx = shuffled[dispIdx]
        // rank 0 should be weakest, rank 2 strongest
        const sortedByStrength = [0,1,2].sort((a,b) => set[a].s - set[b].s)
        return sortedByStrength[rank] === origIdx
      })

      setJudgeDone(true)
      setJudgeOk(correct)

      if (correct) stateRef.current.judgeCorrect++

      // Phase 3: after judging, move to build
      if (phase === 3 && correct) {
        setTimeout(() => {
          setSubMode('build')
          setSelected([])
          setJudgeDone(false)
          setJudgeOk(null)
          inputRef.current?.focus()
        }, 1200)
      } else {
        setTimeout(() => advanceRound(correct), 1200)
      }
    }
  }, [selected, judgeDone, currentJudgeSet, shuffled, phase, advanceRound])

  // Build: type a password
  const handleBuildChange = (e) => {
    const val = e.target.value
    setBuildTyped(val)
    setPwStrength(evalPwd(val))
  }

  const handleBuildSubmit = useCallback(() => {
    const strength = evalPwd(buildTyped)
    const target   = currentBuild?.target || 5
    const success  = strength.score >= target

    if (success) stateRef.current.buildCorrect++

    if (phase === 3) {
      // Combined: after build, advance round
      advanceRound(success)
    } else {
      advanceRound(success)
    }
  }, [buildTyped, currentBuild, phase, advanceRound])

  // Finish and navigate to evidence board
  const handleFinish = async () => {
    const s = stateRef.current
    const totalCorrect = s.judgeCorrect + s.buildCorrect;
    const finalScore = Math.min(
    100,
    Math.round((totalCorrect / 15) * 100)
    );
    const timeTaken  = (Date.now() - s.startTime) / 1000
    updateScore('password', finalScore)
    updateBehavior({ passwordScore: finalScore, avgResponseTime: timeTaken })
    try { await submitPassword(sessionId, finalScore, timeTaken) } catch(e) {}
    navigate('/playtest-evidence')
  }

  const taskPct = (task / 15) * 100

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100vh', background:'#070910', fontFamily:"'Inter',sans-serif", overflow:'hidden' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing:border-box }
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-thumb{background:#1e2535;border-radius:2px}
        @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        @keyframes slideUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        .pwd-card { background:#111827; border:1px solid #1e2535; border-radius:12px; padding:14px 16px; cursor:pointer; transition:all 0.15s; }
        .pwd-card:hover { border-color:#7c3aed; background:#1a1040; }
        .pwd-card.selected { border-color:#7c3aed; background:#1a1040; }
        .pwd-card.correct  { border-color:#4ade80; background:#0f2117; }
        .pwd-card.wrong    { border-color:#ef4444; background:#2d0a0a; }
        .build-input:focus { outline:none; border-color:#7c3aed; box-shadow:0 0 0 3px rgba(124,58,237,0.2) }
        .submit-btn:hover { opacity:0.85 }
      `}</style>

      {/* ── INSTRUCTIONS ─────────────────────────────────────────────────── */}
      {showInstructions && (
        <div style={{ position:'fixed', inset:0, background:'rgba(7,9,16,0.97)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', animation:'fadeUp 0.4s ease' }}>
          <div style={{ maxWidth:540, width:'90%', background:'#0d1017', border:'1px solid #2a3347', borderRadius:20, padding:36, textAlign:'center' }}>

            <div style={{ width:64, height:64, borderRadius:16, background:'rgba(124,58,237,0.15)', border:'1px solid rgba(124,58,237,0.3)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:30, margin:'0 auto 20px' }}>🔐</div>
            <div style={{ fontFamily:"'Press Start 2P',monospace", fontSize:11, color:'#7c3aed', letterSpacing:2, marginBottom:6 }}>VAULT ROOM</div>
            <div style={{ fontSize:20, fontWeight:800, color:'#f1f5f9', marginBottom:6 }}>Password Security Training</div>
            <div style={{ fontSize:12, color:'#64748b', marginBottom:24, lineHeight:1.6 }}>
              Can you tell a weak password from a strong one? Can you build one that would stop a hacker? Three phases will test both skills.
            </div>

            {/* Phase breakdown */}
            <div style={{ display:'flex', gap:10, marginBottom:24 }}>
              {[
                { phase:'Phase 1', icon:'⚖️', label:'Judge',    color:'#7c3aed', desc:'Rank 3 passwords from weakest to strongest' },
                { phase:'Phase 2', icon:'🔨', label:'Build',    color:'#a855f7', desc:'Create a strong password that passes all criteria' },
                { phase:'Phase 3', icon:'⚡', label:'Both',     color:'#ef4444', desc:'Judge first, then build one that beats them all' },
              ].map((p,i) => (
                <div key={i} style={{ flex:1, background:`${p.color}18`, border:`1px solid ${p.color}44`, borderRadius:12, padding:'14px 12px', textAlign:'center' }}>
                  <div style={{ fontSize:22, marginBottom:6 }}>{p.icon}</div>
                  <div style={{ fontSize:10, fontWeight:700, color:p.color, marginBottom:4 }}>{p.phase}</div>
                  <div style={{ fontSize:9, color:'#4b5563', fontWeight:600, marginBottom:4 }}>{p.label}</div>
                  <div style={{ fontSize:9, color:'#374151', lineHeight:1.4 }}>{p.desc}</div>
                </div>
              ))}
            </div>

            {/* Rules */}
            <div style={{ textAlign:'left', marginBottom:24 }}>
              {[
                { icon:'✅', text:'Judge: click passwords in order weakest → strongest' },
                { icon:'⌨️', text:'Build: type a strong password, then click Submit' },
                { icon:'📊', text:'Real-time strength meter shows exactly what is missing' },
                { icon:'💀', text:'Wrong answers push the hacker closer to the vault' },
              ].map((r,i) => (
                <div key={i} style={{ display:'flex', alignItems:'flex-start', gap:10, marginBottom:10 }}>
                  <span style={{ fontSize:14, flexShrink:0, marginTop:1 }}>{r.icon}</span>
                  <div style={{ fontSize:12, color:'#94a3b8', lineHeight:1.5 }}>{r.text}</div>
                </div>
              ))}
            </div>

            <button
              onClick={() => { setShowInstructions(false); setGameStarted(true) }}
              style={{ width:'100%', padding:'14px', background:'#7c3aed', color:'#fff', border:'none', borderRadius:12, fontWeight:700, cursor:'pointer', fontSize:14, fontFamily:"'Inter',sans-serif", letterSpacing:0.5 }}
              onMouseEnter={e => e.currentTarget.style.background='#6d28d9'}
              onMouseLeave={e => e.currentTarget.style.background='#7c3aed'}
            >
              OK — Start the Game →
            </button>
          </div>
        </div>
      )}

      {/* ── TOP NAV ──────────────────────────────────────────────────────── */}
      <div style={{ height:50, background:'#0d1017', borderBottom:'1px solid #1e2535', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 20px', flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:14 }}>
          <div style={{ fontFamily:"'Press Start 2P',monospace", fontSize:10, color:'#7c3aed', flexShrink:0 }}>CIPHER CITY</div>
          <div style={{ width:1, height:20, background:'#1e2535', flexShrink:0 }} />
          <div style={{ fontSize:11, color:'#64748b', flexShrink:0 }}>Vault Room <span style={{ color:'#a78bfa', fontWeight:600 }}> — Phase {uiPhase}/3</span></div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <div style={{ background:'#1e2535', border:'1px solid #2a3347', borderRadius:99, padding:'4px 12px', fontSize:11, color:'#a78bfa', fontWeight:700 }}>⚡ {score} XP</div>
          <div style={{ display:'flex', gap:4 }}>
            {[0,1,2].map(i => (
              <div key={i} style={{ width:20, height:20, background:i<lives?'#ef4444':'#1e2535', borderRadius:5, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, opacity:i<lives?1:0.3 }}>♥</div>
            ))}
          </div>
        </div>
      </div>

      {/* ── MAIN SPLIT ───────────────────────────────────────────────────── */}
      <div style={{ display:'flex', flex:1, overflow:'hidden' }}>

        {/* LEFT PANEL */}
        <div style={{ width:320, minWidth:320, background:'#0d1017', borderRight:'1px solid #1e2535', display:'flex', flexDirection:'column', overflow:'hidden' }}>
          <div style={{ padding:'20px 22px 16px', borderBottom:'1px solid #1e2535' }}>
            <div style={{ display:'inline-flex', alignItems:'center', gap:6, background:'#1a1040', border:'1px solid #4c1d95', borderRadius:99, padding:'4px 12px', fontSize:10, color:'#a78bfa', fontWeight:700, marginBottom:12, letterSpacing:1 }}>
              🔐 TASK {task} OF 15
            </div>
            <div style={{ fontSize:17, fontWeight:800, color:'#f1f5f9', marginBottom:6, lineHeight:1.3 }}>{STORIES[phase].title}</div>
            <div style={{ fontSize:12, color:'#64748b', lineHeight:1.5 }}>
              {phase === 1 ? 'Click the three passwords from weakest to strongest.' : phase === 2 ? 'Type a strong enough password and submit it.' : 'Judge the passwords, then build one that beats them all.'}
            </div>
          </div>

          <div style={{ flex:1, overflowY:'auto', padding:'18px 22px' }}>
            <div style={{ background:'#111827', border:'1px solid #1e2535', borderLeft:`3px solid ${phaseColor}`, borderRadius:10, padding:'14px 16px', marginBottom:16 }}>
              <div style={{ fontSize:9, color:phaseColor, fontWeight:700, letterSpacing:2, marginBottom:6 }}>MISSION BRIEFING</div>
              <div style={{ fontSize:12, color:'#94a3b8', lineHeight:1.7 }} dangerouslySetInnerHTML={{__html:STORIES[phase].text}} />
            </div>

            {/* What makes a password strong */}
            <div style={{ marginBottom:14 }}>
              <div style={{ fontSize:11, color:'#f1f5f9', fontWeight:700, marginBottom:10 }}>🔑 Strong password criteria</div>
              {['At least 8 characters (12+ even better)','Mix of uppercase and lowercase letters','Include at least one number (0-9)','Include at least one symbol (!@#$%)','Avoid common words or patterns'].map((t,i) => (
                <div key={i} style={{ display:'flex', alignItems:'flex-start', gap:10, marginBottom:7 }}>
                  <div style={{ width:18, height:18, borderRadius:'50%', background:phaseColor, display:'flex', alignItems:'center', justifyContent:'center', fontSize:8, fontWeight:700, color:'#fff', flexShrink:0, marginTop:1 }}>{i+1}</div>
                  <div style={{ fontSize:11, color:'#94a3b8', lineHeight:1.5 }}>{t}</div>
                </div>
              ))}
            </div>

            <div style={{ background:'#0f2117', border:'1px solid #166534', borderRadius:10, padding:'12px 14px' }}>
              <div style={{ fontSize:9, color:'#22c55e', fontWeight:700, letterSpacing:2, marginBottom:5 }}>💡 HINT</div>
              <div style={{ fontSize:12, color:'#4ade80', lineHeight:1.5 }}>{HINTS[phase]}</div>
            </div>
          </div>

          {/* 15 task dots */}
          <div style={{ padding:'14px 22px', borderTop:'1px solid #1e2535' }}>
            <div style={{ display:'flex', justifyContent:'space-between', fontSize:10, color:'#64748b', marginBottom:6 }}>
              <span>Task Progress</span>
              <span style={{ color:'#a78bfa', fontWeight:700 }}>{task}/15</span>
            </div>
            {[0,1,2].map(ph => {
              const c = ph===0?'#7c3aed':ph===1?'#a855f7':'#ef4444'
              const label = ph===0?'Phase 1 — Judge':ph===1?'Phase 2 — Build':'Phase 3 — Both'
              return (
                <div key={ph} style={{ marginBottom:7 }}>
                  <div style={{ fontSize:8, color:c, letterSpacing:2, marginBottom:4 }}>{label}{task>=(ph+1)*5?' ✓':''}</div>
                  <div style={{ display:'flex', gap:5 }}>
                    {[...Array(5)].map((_,i) => {
                      const idx=ph*5+i; const done=idx<task; const cur=idx===task
                      return (
                        <div key={i} style={{ width:14, height:14, borderRadius:'50%', background:done?c:cur?`${c}55`:'#1e2535', border:cur?`1px solid ${c}`:'1px solid transparent', boxShadow:cur?`0 0 6px ${c}`:'none', transition:'all 0.3s', display:'flex', alignItems:'center', justifyContent:'center', fontSize:7, color:'#fff', fontWeight:700 }}>
                          {done?'✓':''}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* RIGHT — CANVAS + GAME OVERLAY */}
        <div style={{ flex:1, position:'relative', overflow:'hidden', background:'#070910' }}>
          <canvas ref={canvasRef} style={{ width:'100%', height:'100%', display:'block' }} />

          {/* ── JUDGE OVERLAY ── */}
          {status==='playing' && (subMode==='judge' || (phase===3 && subMode==='judge')) && currentJudgeSet && (
            <div style={{ position:'absolute', bottom:36, left:'50%', transform:'translateX(-50%)', width:480, animation:'slideUp 0.3s ease' }}>
              <div style={{ background:'rgba(13,16,23,0.97)', border:'1px solid #2a3347', borderRadius:14, padding:18, backdropFilter:'blur(10px)' }}>
                <div style={{ fontSize:9, color:'#4b5563', letterSpacing:2, marginBottom:12, textAlign:'center', fontWeight:600 }}>
                  CLICK FROM WEAKEST → STRONGEST
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                  {shuffled.map((origIdx, displayIdx) => {
                    const item       = currentJudgeSet[origIdx]
                    const selOrder   = selected.indexOf(displayIdx)
                    const isSelected = selOrder !== -1
                    let cardClass    = 'pwd-card'
                    let rankLabel    = null

                    if (judgeDone) {
                      // After submission — show correct/wrong per card
                      const sortedByStrength = [0,1,2].sort((a,b) => currentJudgeSet[a].s - currentJudgeSet[b].s)
                      const expectedRank     = sortedByStrength.indexOf(origIdx)
                      const playerRank       = selected.indexOf(displayIdx)
                      const correct          = playerRank === expectedRank
                      cardClass += correct ? ' correct' : ' wrong'
                      rankLabel = correct ? '✓' : '✗'
                    } else if (isSelected) {
                      cardClass += ' selected'
                      rankLabel = selOrder + 1
                    }

                    return (
                      <div key={displayIdx} className={cardClass}
                        onClick={() => !judgeDone && handleJudgeClick(displayIdx)}
                        style={{ position:'relative' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                          {rankLabel !== null && (
                            <div style={{ width:24, height:24, borderRadius:'50%', background: judgeDone ? (cardClass.includes('correct')?'#4ade80':'#ef4444') : phaseColor, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'#fff', flexShrink:0 }}>
                              {rankLabel}
                            </div>
                          )}
                          {rankLabel === null && (
                            <div style={{ width:24, height:24, borderRadius:'50%', background:'#1e2535', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, color:'#4b5563', flexShrink:0 }}>?</div>
                          )}
                          <div style={{ flex:1 }}>
                            <div style={{ fontSize:13, fontFamily:'monospace', color:'#f1f5f9', fontWeight:600, marginBottom:3 }}>{item.pwd}</div>
                            {judgeDone && <div style={{ fontSize:10, color:'#64748b' }}>{item.tip}</div>}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                {!judgeDone && (
                  <div style={{ fontSize:10, color:'#374151', textAlign:'center', marginTop:10 }}>
                    Selected {selected.length}/3
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── BUILD OVERLAY ── */}
          {status==='playing' && (subMode==='build' || (phase===2)) && currentBuild && (
            <div style={{ position:'absolute', bottom:36, left:'50%', transform:'translateX(-50%)', width:460, animation:'slideUp 0.3s ease' }}>
              <div style={{ background:'rgba(13,16,23,0.97)', border:'1px solid #2a3347', borderRadius:14, padding:18, backdropFilter:'blur(10px)' }}>
                <div style={{ fontSize:9, color:'#4b5563', letterSpacing:2, marginBottom:4, textAlign:'center' }}>CREATE A STRONG PASSWORD FOR</div>
                <div style={{ fontSize:11, color:'#a78bfa', fontWeight:700, textAlign:'center', marginBottom:12 }}>{currentBuild.scenario}</div>

                {/* Strength bar */}
                <div style={{ marginBottom:12 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:10, marginBottom:4 }}>
                    <span style={{ color:'#64748b' }}>Strength</span>
                    <span style={{ color:pwStrength.color, fontWeight:700 }}>{pwStrength.label}</span>
                  </div>
                  <div style={{ height:6, background:'#1e2535', borderRadius:99, overflow:'hidden' }}>
                    <div style={{ width:`${pwStrength.pct}%`, height:'100%', background:pwStrength.color, borderRadius:99, transition:'width 0.2s', boxShadow:`0 0 6px ${pwStrength.color}` }} />
                  </div>
                </div>

                {/* Criteria */}
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:4, marginBottom:12 }}>
                  {Object.entries(pwStrength.criteria).map(([key,ok]) => (
                    <div key={key} style={{ display:'flex', alignItems:'center', gap:6, fontSize:10 }}>
                      <span style={{ color:ok?'#4ade80':'#374151', fontWeight:700 }}>{ok?'✓':'○'}</span>
                      <span style={{ color:ok?'#4ade80':'#4b5563' }}>{key}</span>
                    </div>
                  ))}
                </div>

                {/* Input */}
                <input
                  ref={inputRef}
                  type="text"
                  value={buildTyped}
                  onChange={handleBuildChange}
                  placeholder="Type your password here..."
                  className="build-input"
                  style={{ width:'100%', background:'#070910', border:`2px solid ${pwStrength.score >= (currentBuild.target||5) ? '#4ade80' : '#1e2535'}`, borderRadius:10, padding:'10px 14px', color:'#f1f5f9', fontSize:14, fontFamily:'monospace', marginBottom:10, transition:'border-color 0.2s' }}
                />

                <button
                  onClick={handleBuildSubmit}
                  disabled={buildTyped.length < 4}
                  className="submit-btn"
                  style={{ width:'100%', padding:'11px', background: pwStrength.score >= (currentBuild.target||5) ? '#4ade80' : '#1e2535', color: pwStrength.score >= (currentBuild.target||5) ? '#030712' : '#4b5563', border:'none', borderRadius:10, fontWeight:700, cursor: buildTyped.length >= 4 ? 'pointer' : 'not-allowed', fontSize:13, fontFamily:"'Inter',sans-serif", transition:'all 0.2s' }}>
                  {pwStrength.score >= (currentBuild.target||5) ? '✓ Submit Strong Password →' : `Build stronger (${pwStrength.score}/${currentBuild.target} criteria met)`}
                </button>
              </div>
            </div>
          )}

          {/* ── GAME OVER ── */}
          {status !== 'playing' && (
            <div style={{ position:'absolute', inset:0, background:'rgba(7,9,16,0.94)', display:'flex', alignItems:'center', justifyContent:'center', animation:'fadeUp 0.4s ease' }}>
              <div style={{ textAlign:'center', maxWidth:440, padding:32 }}>
                <div style={{ fontSize:52, marginBottom:10 }}>{status==='won'?'🔐':'💥'}</div>
                <div style={{ fontFamily:"'Press Start 2P',monospace", fontSize:13, color:status==='won'?'#4ade80':'#ef4444', marginBottom:6, letterSpacing:2 }}>
                  {status==='won'?'VAULT SECURED':'VAULT BREACHED'}
                </div>
                <div style={{ color:'#4b5563', fontSize:11, marginBottom:24 }}>FINAL SCORE: <span style={{color:'#94a3b8'}}>{score} XP</span></div>
                {badges.length > 0 && (
                  <div style={{ marginBottom:24 }}>
                    <div style={{ fontSize:9, color:'#374151', letterSpacing:3, marginBottom:12 }}>BADGES EARNED</div>
                    <div style={{ display:'flex', gap:10, justifyContent:'center', flexWrap:'wrap' }}>
                      {badges.map(bid => {
                        const b = BADGES.find(x => x.id===bid)
                        return (
                          <div key={bid} style={{ background:`${b.color}18`, border:`1px solid ${b.color}44`, borderRadius:12, padding:'12px 16px', textAlign:'center', minWidth:110 }}>
                            <div style={{fontSize:26}}>{b.icon}</div>
                            <div style={{fontSize:10,color:b.color,fontWeight:700,marginTop:6,letterSpacing:1}}>{b.label}</div>
                            <div style={{fontSize:9,color:'#4b5563',marginTop:3}}>{b.desc}</div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
                <button onClick={handleFinish} style={{ background:status==='won'?'#7c3aed':'#ef4444', color:'#fff', border:'none', padding:'13px 32px', borderRadius:10, fontWeight:700, cursor:'pointer', fontSize:13, fontFamily:"'Inter',sans-serif", letterSpacing:0.5 }}>
                  {status==='won'?'Next: File Handling →':'Continue →'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}