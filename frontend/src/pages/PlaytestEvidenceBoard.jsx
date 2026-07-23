import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { submitFiles } from '../api/gameApi'

const FILES = {
  1: [
    { name:'Q4_Financial_Report.xlsx', sens:'CONFIDENTIAL', sensColor:'#fb923c', sensBg:'#431407', recip:'External contractor', correct:'shred', icon:'📊' },
    { name:'Team_Meeting_Notes.docx',  sens:'INTERNAL',     sensColor:'#60a5fa', sensBg:'#1e3a5f', recip:'New team member',     correct:'share', icon:'📄' },
    { name:'Office_Party_Invite.pdf',  sens:'PUBLIC',       sensColor:'#4ade80', sensBg:'#052e16', recip:'All staff',           correct:'share', icon:'📕' },
    { name:'Customer_Data_2024.csv',   sens:'RESTRICTED',   sensColor:'#f87171', sensBg:'#450a0a', recip:'Marketing team',      correct:'lock',  icon:'📋' },
    { name:'Server_Access_Keys.txt',   sens:'TOP SECRET',   sensColor:'#c084fc', sensBg:'#2e1065', recip:'IT intern',           correct:'shred', icon:'🔑' },
  ],
  2: [
    { name:'HR_Performance_Review.xlsx', sens:'CONFIDENTIAL', sensColor:'#fb923c', sensBg:'#431407', recip:'Department head',   correct:'lock',  icon:'📊' },
    { name:'Product_Roadmap.pptx',       sens:'CONFIDENTIAL', sensColor:'#fb923c', sensBg:'#431407', recip:'Investor meeting',  correct:'lock',  icon:'📑' },
    { name:'Company_Newsletter.pdf',     sens:'PUBLIC',       sensColor:'#4ade80', sensBg:'#052e16', recip:'All staff',         correct:'share', icon:'📰' },
    { name:'Database_Backup.sql',        sens:'RESTRICTED',   sensColor:'#f87171', sensBg:'#450a0a', recip:'Cloud storage',     correct:'lock',  icon:'💾' },
    { name:'Api_Secret_Keys.env',        sens:'TOP SECRET',   sensColor:'#c084fc', sensBg:'#2e1065', recip:'Frontend dev',      correct:'shred', icon:'⚙️' },
  ],
  3: [
    { name:'Merger_Documents.pdf',       sens:'TOP SECRET',   sensColor:'#c084fc', sensBg:'#2e1065', recip:'Legal team',        correct:'lock',  icon:'📜' },
    { name:'Employee_Salaries.xlsx',     sens:'RESTRICTED',   sensColor:'#f87171', sensBg:'#450a0a', recip:'Team manager',      correct:'lock',  icon:'📊' },
    { name:'Public_Press_Release.pdf',   sens:'PUBLIC',       sensColor:'#4ade80', sensBg:'#052e16', recip:'Media contacts',    correct:'share', icon:'📰' },
    { name:'Encryption_Master_Key.txt',  sens:'TOP SECRET',   sensColor:'#c084fc', sensBg:'#2e1065', recip:'Backup server',     correct:'shred', icon:'🔐' },
    { name:'Internal_Audit_Report.docx', sens:'CONFIDENTIAL', sensColor:'#fb923c', sensBg:'#431407', recip:'Board of directors',correct:'lock',  icon:'📄' },
  ],
}

const STORIES = {
  1: { title:'Classify the Files', text:'<strong>Agent, incoming files detected.</strong> Sensitive documents are flooding the evidence board. You must quickly decide what to do with each one — <strong>Share, Lock, or Shred</strong>. Wrong decisions cause data breaches and alert the threat actor.' },
  2: { title:'Restricted Data Alert', text:'<strong>Threat level elevated.</strong> More sensitive files are incoming — confidential HR records, product roadmaps, and API keys. The consequences of a wrong decision grow more serious. <strong>Think before you act.</strong>' },
  3: { title:'Maximum Classification', text:'<strong>Final wave — expert level.</strong> Top Secret merger documents, encryption keys, and salary records are incoming. A single wrong classification could cause a catastrophic data breach. <strong>Zero mistakes allowed.</strong>' },
}



const HINTS = {
  1: 'PUBLIC = Share. INTERNAL = Share with team. CONFIDENTIAL = Lock. RESTRICTED = Lock. TOP SECRET = Shred.',
  2: 'API keys and database backups should always be locked or shredded — never shared externally.',
  3: 'At this level, when in doubt — Lock it. Shredding is irreversible. Sharing is the highest risk.',
}

const BINS = [
  { id:'share', label:'SHARE',  icon:'📤', color:'#4ade80', border:'#166534', bg:'#0f3027', desc:'Safe to distribute' },
  { id:'lock',  label:'LOCK',   icon:'🔒', color:'#60a5fa', border:'#1e3a5f', bg:'#0c1a35', desc:'Keep secured'      },
  { id:'shred', label:'SHRED',  icon:'🗑️', color:'#f87171', border:'#991b1b', bg:'#2d0a0a', desc:'Destroy it'        },
]

const BADGES = [
  { id:'flawless', icon:'💎', label:'FLAWLESS',  desc:'Zero wrong bins',     color:'#a78bfa' },
  { id:'streak',   icon:'⚡', label:'SPEED RUN', desc:'10+ combo streak',    color:'#eab308' },
  { id:'careful',  icon:'🧠', label:'ANALYST',   desc:'No lives lost',       color:'#4ade80' },
]

export default function PlaytestEvidenceBoard() {
  const canvasRef = useRef(null)
  const stateRef  = useRef({
    tick:0, phase:1, task:0, totalTasks:15,
    lives:3, score:0, combo:0, maxCombo:0,
    particles:[], redFlash:0, greenFlash:0,
    correct:0, wrong:0,
    startTime:Date.now(), badges:[],
    fileIdx:0, fallingY:-80, fallingSpeed:1.2,
    currentFile:null, gameOver:false, won:false,
  })
  const animRef = useRef(null)

  // ── NEW: instructions + gameStarted state ─────────────────────────────────
  const [showInstructions, setShowInstructions] = useState(true)
  const [gameStarted,      setGameStarted]      = useState(false)
  const [showCompleteMessage, setShowCompleteMessage] = useState(false)

  const [ui, setUi] = useState({
    task:0, lives:3, score:0, phase:1, combo:0,
    status:'playing', badges:[],
    story:STORIES[1], hint:HINTS[1],
    currentFile: FILES[1][0],
  })
  const { updateScore, updateBehavior, sessionId } = useGameStore()
  const navigate = useNavigate()

  // ── Canvas loop — only starts after instructions dismissed ────────────────
  useEffect(() => {
    if (!gameStarted) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const W = canvas.width = canvas.offsetWidth
    const H = canvas.height = canvas.offsetHeight
    const s = stateRef.current

    const getPool = (phase) => FILES[phase]
    s.currentFile = getPool(1)[0]

    const addP = (x,y,color,n=10) => {
      for(let i=0;i<n;i++) s.particles.push({x,y,vx:(Math.random()-0.5)*8,vy:(Math.random()-0.5)*8-3,life:1,color,size:2+Math.random()*5})
    }

    const endGame = (won) => {
      s.gameOver=true;s.won=won
      const earned=[]
      if(s.wrong===0)earned.push('flawless')
      if(s.maxCombo>=10)earned.push('streak')
      if(s.lives===3)earned.push('careful')
      s.badges=earned
      setUi(u=>({...u,status:won?'won':'lost',badges:earned}))
      cancelAnimationFrame(animRef.current)
    }

    stateRef.current._end=endGame
    stateRef.current._addP=addP

    const drawBG = () => {
      ctx.fillStyle='#070910';ctx.fillRect(0,0,W,H)
      ctx.strokeStyle='#0e1018';ctx.lineWidth=1
      for(let y=0;y<H;y+=34){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
      for(let x=0;x<W;x+=68){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
      for(let lx=W*0.2;lx<W;lx+=W*0.22){
        const on=Math.sin(s.tick/28+lx)>-0.3
        ctx.fillStyle=on?'#fffbe618':'#ffffff03'
        ctx.beginPath();ctx.ellipse(lx,0,26,6,0,0,Math.PI*2);ctx.fill()
      }
      if(s.redFlash>0){ctx.fillStyle=`rgba(239,68,68,${s.redFlash*0.35})`;ctx.fillRect(0,0,W,H);s.redFlash-=0.05}
      if(s.greenFlash>0){ctx.fillStyle=`rgba(74,222,128,${s.greenFlash*0.2})`;ctx.fillRect(0,0,W,H);s.greenFlash-=0.05}
    }

    const drawFallingFile = () => {
      if(!s.currentFile) return
      const f=s.currentFile
      const x=W/2
      s.fallingY+=s.fallingSpeed
      if(s.fallingY>H*0.6) s.fallingY=H*0.6
      const y=s.fallingY
      ctx.save()
      ctx.shadowBlur=20;ctx.shadowColor=f.sensColor
      ctx.fillStyle='rgba(30,37,53,0.92)'
      ctx.strokeStyle=f.sensColor;ctx.lineWidth=1.5
      ctx.beginPath();ctx.roundRect(x-70,y-45,140,90,10);ctx.fill();ctx.stroke()
      ctx.shadowBlur=0
      ctx.font='32px serif';ctx.textAlign='center'
      ctx.fillText(f.icon,x,y-10)
      ctx.font='bold 11px monospace';ctx.fillStyle='#e2e8f0'
      const short=f.name.length>18?f.name.slice(0,16)+'…':f.name
      ctx.fillText(short,x,y+14)
      ctx.fillStyle=f.sensBg;ctx.beginPath();ctx.roundRect(x-40,y+20,80,16,8);ctx.fill()
      ctx.fillStyle=f.sensColor;ctx.font='bold 8px monospace'
      ctx.fillText(f.sens,x,y+31)
      ctx.textAlign='left';ctx.restore()
      ctx.fillStyle=`${f.sensColor}66`
      ctx.beginPath();ctx.moveTo(x,y+46);ctx.lineTo(x-10,y+56);ctx.lineTo(x+10,y+56);ctx.closePath();ctx.fill()
    }

    const drawProgressBar = () => {
      const pct=s.task/s.totalTasks
      const by=H-22
      ctx.fillStyle='#0d1117';ctx.beginPath();ctx.roundRect(14,by,W-28,8,4);ctx.fill()
      ctx.fillStyle='#a78bfa';ctx.shadowBlur=6;ctx.shadowColor='#7c3aed'
      ctx.beginPath();ctx.roundRect(14,by,(W-28)*pct,8,4);ctx.fill();ctx.shadowBlur=0
      ctx.fillStyle='#4b5563';ctx.font='8px monospace'
      ctx.fillText('FILES CLASSIFIED',14,by-3)
    }

    const loop = () => {
      ctx.clearRect(0,0,W,H);drawBG();s.tick++
      if(!s.gameOver){
        drawFallingFile()
        drawProgressBar()
      }
      s.particles=s.particles.filter(p=>p.life>0)
      s.particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=0.12;p.life-=0.03;ctx.globalAlpha=p.life;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1})
      animRef.current=requestAnimationFrame(loop)
    }
    loop()
    return ()=>cancelAnimationFrame(animRef.current)
  },[gameStarted])

  const handleBin = useCallback((bin) => {
    const s = stateRef.current
    if(s.gameOver||!s.currentFile) return
    const f = s.currentFile
    const correct = bin===f.correct
    if(correct){
      s.correct++;s.combo++;s.maxCombo=Math.max(s.maxCombo,s.combo)
      const pts=10*s.phase*Math.max(1,Math.floor(s.combo/4))
      s.score+=pts;s.greenFlash=0.6
      stateRef.current._addP(canvasRef.current.width/2,canvasRef.current.height*0.5,'#4ade80',12)
    } else {
      s.wrong++;s.combo=0;s.lives=Math.max(0,s.lives-1);s.redFlash=1
      stateRef.current._addP(canvasRef.current.width/2,canvasRef.current.height*0.5,'#ef4444',12)
      if(s.lives<=0){stateRef.current._end(false);return}
    }
    s.task++;s.fallingY=-80
    const np=s.task<5?1:s.task<10?2:3
    if(np!==s.phase){s.phase=np;s.fallingSpeed+=0.4;setUi(u=>({...u,phase:np,story:STORIES[np],hint:HINTS[np]}))}
    if(s.task>=s.totalTasks){stateRef.current._end(true);return}
    const pool=FILES[s.phase]
    s.fileIdx=(s.fileIdx+1)%pool.length
    s.currentFile=pool[s.fileIdx]
    setUi(u=>({...u,task:s.task,lives:s.lives,score:s.score,combo:s.combo,currentFile:s.currentFile,phase:s.phase}))
  },[])

  const handleFinish = async () => {
     console.log("FINISH BUTTON CLICKED");
  const s = stateRef.current

  const finalScore = Math.min(
    100,
    Math.round((s.correct / Math.max(1, s.correct + s.wrong)) * 100)
  )

  updateScore('fileHandling', finalScore)

  updateBehavior({
    fileCorrect: s.correct,
    fileWrong: s.wrong
  })


  try {
    await submitFiles(
      sessionId,
      finalScore,
      s.correct,
      s.wrong
    )
  } catch(e) {
    console.log(e)
  }


  // show thank you message
  setShowCompleteMessage(true)
}

  const phaseColor=ui.phase===3?'#ef4444':ui.phase===2?'#a855f7':'#7c3aed'
  const taskPct=(ui.task/15)*100
  const f=ui.currentFile||FILES[1][0]

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100vh',background:'#070910',fontFamily:"'Inter',sans-serif",overflow:'hidden'}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Inter:wght@400;500;600;700;800&display=swap');*{box-sizing:border-box}::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#1e2535;border-radius:2px}@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}.bin-btn:hover{transform:translateY(-3px)!important;}`}</style>

      {/* ── INSTRUCTIONS SCREEN ───────────────────────────────────────────── */}
      {showInstructions && (
        <div style={{position:'fixed',inset:0,background:'rgba(7,9,16,0.97)',zIndex:100,display:'flex',alignItems:'center',justifyContent:'center',animation:'fadeUp 0.4s ease'}}>
          <div style={{maxWidth:520,width:'90%',background:'#0d1017',border:'1px solid #2a3347',borderRadius:20,padding:36,textAlign:'center'}}>

            {/* Icon */}
            <div style={{width:64,height:64,borderRadius:16,background:'rgba(124,58,237,0.15)',border:'1px solid rgba(124,58,237,0.3)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:30,margin:'0 auto 20px'}}>📁</div>

            <div style={{fontFamily:"'Press Start 2P',monospace",fontSize:11,color:'#7c3aed',letterSpacing:2,marginBottom:6}}>EVIDENCE BOARD</div>
            <div style={{fontSize:20,fontWeight:800,color:'#f1f5f9',marginBottom:6}}>Data Classification Training</div>
            <div style={{fontSize:12,color:'#64748b',marginBottom:24,lineHeight:1.6}}>
              Sensitive files are falling from the sky. You must classify each one correctly — Share it, Lock it, or Shred it — before it causes a data breach.
            </div>

            {/* 3 phase breakdown */}
            <div style={{display:'flex',gap:10,marginBottom:24}}>
              {[
                {phase:'Phase 1',icon:'📁',color:'#7c3aed',desc:'Basic files — clear classification labels'},
                {phase:'Phase 2',icon:'🔒',color:'#a855f7',desc:'Confidential data — think carefully before acting'},
                {phase:'Phase 3',icon:'☠️',color:'#ef4444',desc:'Top Secret level — one wrong move is catastrophic'},
              ].map((p,i) => (
                <div key={i} style={{flex:1,background:`${p.color}18`,border:`1px solid ${p.color}44`,borderRadius:12,padding:'14px 10px',textAlign:'center'}}>
                  <div style={{fontSize:22,marginBottom:6}}>{p.icon}</div>
                  <div style={{fontSize:9,fontWeight:700,color:p.color,marginBottom:4}}>{p.phase}</div>
                  <div style={{fontSize:9,color:'#374151',lineHeight:1.4}}>{p.desc}</div>
                </div>
              ))}
            </div>

            {/* Bin rules */}
            <div style={{textAlign:'left',marginBottom:24}}>
              <div style={{fontSize:11,color:'#f1f5f9',fontWeight:700,marginBottom:12}}>The 3 bins — memorise these:</div>
              {[
                {icon:'📤',label:'SHARE',color:'#4ade80',rule:'PUBLIC and INTERNAL files going to appropriate recipients'},
                {icon:'🔒',label:'LOCK', color:'#60a5fa',rule:'CONFIDENTIAL and RESTRICTED files — keep them secured'},
                {icon:'🗑️',label:'SHRED',color:'#f87171',rule:'TOP SECRET files that must never be distributed'},
              ].map((b,i) => (
                <div key={i} style={{display:'flex',alignItems:'flex-start',gap:12,marginBottom:10}}>
                  <div style={{width:34,height:34,borderRadius:10,background:`${b.color}18`,border:`1px solid ${b.color}44`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:16,flexShrink:0}}>{b.icon}</div>
                  <div>
                    <div style={{fontSize:12,fontWeight:700,color:b.color,marginBottom:2}}>{b.label}</div>
                    <div style={{fontSize:11,color:'#64748b',lineHeight:1.4}}>{b.rule}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* How to play steps */}
            <div style={{textAlign:'left',marginBottom:24}}>
              {[
                'A file card falls from the top — read the sensitivity label carefully',
                'Click the correct bin button at the bottom — SHARE, LOCK, or SHRED',
                'Correct classification earns XP and builds your combo multiplier',
                'Wrong classification costs a life — lose all 3 and the game ends',
              ].map((t,i) => (
                <div key={i} style={{display:'flex',alignItems:'flex-start',gap:10,marginBottom:8}}>
                  <div style={{width:20,height:20,borderRadius:'50%',background:'#7c3aed',display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,fontWeight:700,color:'#fff',flexShrink:0,marginTop:1}}>{i+1}</div>
                  <div style={{fontSize:12,color:'#94a3b8',lineHeight:1.5}}>{t}</div>
                </div>
              ))}
            </div>

            <button
              onClick={() => { setShowInstructions(false); setGameStarted(true) }}
              style={{width:'100%',padding:'14px',background:'#7c3aed',color:'#fff',border:'none',borderRadius:12,fontWeight:700,cursor:'pointer',fontSize:14,fontFamily:"'Inter',sans-serif",letterSpacing:0.5}}
              onMouseEnter={e => e.currentTarget.style.background='#6d28d9'}
              onMouseLeave={e => e.currentTarget.style.background='#7c3aed'}
            >
              OK — Start the Game →
            </button>
          </div>
        </div>
      )}

      {/* ── TOP NAV ──────────────────────────────────────────────────────── */}
      <div style={{height:50,background:'#0d1017',borderBottom:'1px solid #1e2535',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 20px',flexShrink:0}}>
        <div style={{display:'flex',alignItems:'center',gap:14}}>
          <div style={{fontFamily:"'Press Start 2P',monospace",fontSize:10,color:'#7c3aed',flexShrink:0}}>CIPHER CITY</div>
          <div style={{width:1,height:20,background:'#1e2535',flexShrink:0}}/>
          <div style={{fontSize:11,color:'#64748b',flexShrink:0}}>Evidence Board <span style={{color:'#a78bfa',fontWeight:600}}> — Phase {ui.phase}/3</span></div>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          {ui.combo>1&&<div style={{background:'#eab30822',border:'1px solid #eab308',borderRadius:99,padding:'4px 10px',fontSize:10,color:'#eab308',fontWeight:700}}>🔥 x{ui.combo} COMBO</div>}
          <div style={{background:'#1e2535',border:'1px solid #2a3347',borderRadius:99,padding:'4px 12px',fontSize:11,color:'#a78bfa',fontWeight:700}}>⚡ {ui.score} XP</div>
          <div style={{display:'flex',gap:4}}>
            {[0,1,2].map(i=>(
              <div key={i} style={{width:20,height:20,background:i<ui.lives?'#ef4444':'#1e2535',borderRadius:5,display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,opacity:i<ui.lives?1:0.3}}>♥</div>
            ))}
          </div>
        </div>
      </div>

      {/* ── MAIN SPLIT ───────────────────────────────────────────────────── */}
      <div style={{display:'flex',flex:1,overflow:'hidden'}}>

        {/* LEFT PANEL */}
        <div style={{width:320,minWidth:320,background:'#0d1017',borderRight:'1px solid #1e2535',display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{padding:'20px 22px 16px',borderBottom:'1px solid #1e2535'}}>
            <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'#1a1040',border:'1px solid #4c1d95',borderRadius:99,padding:'4px 12px',fontSize:10,color:'#a78bfa',fontWeight:700,marginBottom:12,letterSpacing:1}}>
              📁 TASK {ui.task} OF 15
            </div>
            <div style={{fontSize:17,fontWeight:800,color:'#f1f5f9',marginBottom:6,lineHeight:1.3}}>{ui.story.title}</div>
            <div style={{fontSize:12,color:'#64748b',lineHeight:1.5}}>Classify each incoming file into the correct bin before it causes a breach.</div>
          </div>

          <div style={{flex:1,overflowY:'auto',padding:'18px 22px'}}>
            <div style={{background:'#111827',border:'1px solid #1e2535',borderLeft:`3px solid ${phaseColor}`,borderRadius:10,padding:'14px 16px',marginBottom:16}}>
              <div style={{fontSize:9,color:phaseColor,fontWeight:700,letterSpacing:2,marginBottom:6}}>MISSION BRIEFING</div>
              <div style={{fontSize:12,color:'#94a3b8',lineHeight:1.7}} dangerouslySetInnerHTML={{__html:ui.story.text}}/>
            </div>

            {/* Current file info */}
            <div style={{background:'#0a0c14',border:`1px solid ${f.sensColor}44`,borderRadius:10,padding:'14px 16px',marginBottom:14}}>
              <div style={{fontSize:9,color:f.sensColor,fontWeight:700,letterSpacing:2,marginBottom:8}}>CURRENT FILE</div>
              <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:8}}>
                <div style={{width:38,height:38,borderRadius:8,background:'#1e2535',display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,flexShrink:0}}>{f.icon}</div>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:'#f1f5f9',marginBottom:3}}>{f.name}</div>
                  <span style={{fontSize:9,fontWeight:700,padding:'2px 8px',borderRadius:99,background:f.sensBg,color:f.sensColor,letterSpacing:1}}>{f.sens}</span>
                </div>
              </div>
              <div style={{fontSize:11,color:'#64748b'}}>Recipient: <span style={{color:'#94a3b8'}}>{f.recip}</span></div>
            </div>

            {/* Bin guide */}
            <div style={{marginBottom:14}}>
              <div style={{fontSize:11,color:'#f1f5f9',fontWeight:700,marginBottom:10}}>📋 Bin guide</div>
              {[
                ['📤','SHARE','For Public and Internal files going to appropriate recipients'],
                ['🔒','LOCK','For Confidential and Restricted files — keep them secured'],
                ['🗑️','SHRED','For Top Secret files that must never be distributed'],
              ].map(([icon,label,desc],i)=>(
                <div key={i} style={{display:'flex',alignItems:'flex-start',gap:10,marginBottom:8}}>
                  <div style={{width:28,height:28,borderRadius:8,background:BINS[i].bg,border:`1px solid ${BINS[i].border}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:14,flexShrink:0}}>{icon}</div>
                  <div>
                    <div style={{fontSize:11,fontWeight:700,color:BINS[i].color,marginBottom:1}}>{label}</div>
                    <div style={{fontSize:11,color:'#64748b',lineHeight:1.4}}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{background:'#0f2117',border:'1px solid #166534',borderRadius:10,padding:'12px 14px'}}>
              <div style={{fontSize:9,color:'#22c55e',fontWeight:700,letterSpacing:2,marginBottom:5}}>💡 HINT</div>
              <div style={{fontSize:12,color:'#4ade80',lineHeight:1.5}}>{ui.hint}</div>
            </div>
          </div>

          {/* ── 15 task dots fixed ── */}
          <div style={{padding:'14px 22px',borderTop:'1px solid #1e2535'}}>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:10,color:'#64748b',marginBottom:6}}>
              <span>Task Progress</span>
              <span style={{color:'#a78bfa',fontWeight:700}}>{ui.task}/15</span>
            </div>
            {[0,1,2].map(ph => {
              const c = ph===0?'#7c3aed':ph===1?'#a855f7':'#ef4444'
              const labels = ['Phase 1','Phase 2','Phase 3']
              return (
                <div key={ph} style={{marginBottom:6}}>
                  <div style={{fontSize:8,color:c,letterSpacing:2,marginBottom:4}}>
                    {labels[ph]}{ui.task>=(ph+1)*5?' ✓':''}
                  </div>
                  <div style={{display:'flex',gap:5}}>
                    {[...Array(5)].map((_,i) => {
                      const idx=ph*5+i; const done=idx<ui.task; const cur=idx===ui.task
                      return (
                        <div key={i} style={{width:14,height:14,borderRadius:'50%',background:done?c:cur?`${c}55`:'#1e2535',border:cur?`1px solid ${c}`:'1px solid transparent',boxShadow:cur?`0 0 6px ${c}`:'none',transition:'all 0.3s',display:'flex',alignItems:'center',justifyContent:'center',fontSize:7,color:'#fff',fontWeight:700}}>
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

        {/* RIGHT GAME */}
        <div style={{flex:1,position:'relative',overflow:'hidden',background:'#070910',display:'flex',flexDirection:'column'}}>
          <canvas ref={canvasRef} style={{flex:1,width:'100%',display:'block'}}/>

          {/* Bin buttons */}
          {ui.status==='playing'&&(
            <div style={{padding:'16px 24px',background:'rgba(13,16,23,0.95)',borderTop:'1px solid #1e2535',display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12}}>
              {BINS.map(bin=>(
                <button key={bin.id} onClick={()=>handleBin(bin.id)} className="bin-btn"
                  style={{padding:'14px 0',borderRadius:12,border:`1.5px solid ${bin.border}`,background:bin.bg,color:bin.color,cursor:'pointer',fontSize:13,fontWeight:700,fontFamily:"'Inter',sans-serif",letterSpacing:0.5,transition:'all 0.2s',display:'flex',flexDirection:'column',alignItems:'center',gap:4}}>
                  <span style={{fontSize:22}}>{bin.icon}</span>
                  <span>{bin.label}</span>
                  <span style={{fontSize:10,color:`${bin.color}88`,fontWeight:400}}>{bin.desc}</span>
                </button>
              ))}
            </div>
          )}

          {/* Game over */}
          {ui.status!=='playing'&&(
            <div style={{position:'absolute',inset:0,background:'rgba(7,9,16,0.94)',display:'flex',alignItems:'center',justifyContent:'center',animation:'fadeUp 0.4s ease'}}>
              <div style={{textAlign:'center',maxWidth:440,padding:32}}>
                <div style={{fontSize:52,marginBottom:10}}>{ui.status==='won'?'🗄️':'💥'}</div>
                <div style={{fontFamily:"'Press Start 2P',monospace",fontSize:13,color:ui.status==='won'?'#4ade80':'#ef4444',marginBottom:6,letterSpacing:2}}>{ui.status==='won'?'FILES SECURED':'DATA BREACH!'}</div>
                <div style={{color:'#4b5563',fontSize:11,marginBottom:24}}>CORRECT: <span style={{color:'#4ade80'}}>{stateRef.current.correct}</span> &nbsp;·&nbsp; WRONG: <span style={{color:'#ef4444'}}>{stateRef.current.wrong}</span> &nbsp;·&nbsp; SCORE: <span style={{color:'#94a3b8'}}>{ui.score} XP</span></div>
                {ui.badges.length>0&&(
                  <div style={{marginBottom:24}}>
                    <div style={{fontSize:9,color:'#374151',letterSpacing:3,marginBottom:12}}>BADGES EARNED</div>
                    <div style={{display:'flex',gap:10,justifyContent:'center',flexWrap:'wrap'}}>
                      {ui.badges.map(bid=>{const b=BADGES.find(x=>x.id===bid);return(<div key={bid} style={{background:`${b.color}18`,border:`1px solid ${b.color}44`,borderRadius:12,padding:'12px 16px',textAlign:'center',minWidth:110}}><div style={{fontSize:26}}>{b.icon}</div><div style={{fontSize:10,color:b.color,fontWeight:700,marginTop:6,letterSpacing:1}}>{b.label}</div><div style={{fontSize:9,color:'#4b5563',marginTop:3}}>{b.desc}</div></div>)})}
                    </div>
                  </div>
                )}
                <button onClick={handleFinish} style={{background:ui.status==='won'?'#7c3aed':'#ef4444',color:'#fff',border:'none',padding:'13px 32px',borderRadius:10,fontWeight:700,cursor:'pointer',fontSize:13,fontFamily:"'Inter',sans-serif",letterSpacing:0.5}}>
                  {ui.status==='won'?'See Report Card →':'Continue →'}
                </button>
              </div>
            </div>
          )}
        </div>
        {showCompleteMessage && (
  <div style={{
    position:'fixed',
    inset:0,
    background:'rgba(7,9,16,0.95)',
    display:'flex',
    justifyContent:'center',
    alignItems:'center',
    zIndex:200
  }}>

    <div style={{
      width:420,
      background:'#0d1017',
      border:'1px solid #2a3347',
      borderRadius:20,
      padding:35,
      textAlign:'center'
    }}>

      <div style={{
        fontSize:50,
        marginBottom:15
      }}>
        🎉
      </div>


      <h2 style={{
        color:'#f8fafc',
        marginBottom:10
      }}>
        Thank You For Participating!
      </h2>


      <p style={{
        color:'#94a3b8',
        fontSize:14,
        lineHeight:1.6
      }}>
        Your playtest results have been recorded successfully.
        <br/>
        Your contribution helps improve Cipher City.
      </p>


      <button
        onClick={()=>{
          navigate('/playtest-login')
        }}
        style={{
          marginTop:25,
          width:'100%',
          padding:14,
          background:'#7c3aed',
          color:'#fff',
          border:'none',
          borderRadius:12,
          fontWeight:700,
          cursor:'pointer'
        }}
      >
        Exit Playtest →
      </button>


    </div>

  </div>
)}
      </div>
    </div>
  )
}