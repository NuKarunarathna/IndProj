import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { submitPhishing } from '../api/gameApi'

const EMAILS = {
  1: [
    { from:'hr@ciphercorp.com',           subject:'Your onboarding pack is ready for collection',  phish:false },
    { from:'security@paypa1-alert.com',   subject:'URGENT: Your account will be suspended!',       phish:true  },
    { from:'it@ciphercorp.com',           subject:'Scheduled maintenance this Saturday 2am-4am',   phish:false },
    { from:'noreply@micros0ft-login.net', subject:'Suspicious sign-in detected on your account',   phish:true  },
    { from:'payroll@ciphercorp.com',      subject:'Your payslip for November is now available',    phish:false },
  ],
  2: [
    { from:'ceo@ciphercorp-mail.co',      subject:'Urgent — buy gift cards for client right now',  phish:true  },
    { from:'admin@ciphercorp.com',        subject:'All-hands meeting moved to Thursday 3pm',       phish:false },
    { from:'support@amaz0n-verify.com',   subject:'Your Amazon order requires verification',       phish:true  },
    { from:'newsletter@linkedin.com',     subject:'You have 5 new connection requests this week',  phish:false },
    { from:'alerts@bankofam3rica.com',    subject:'Confirm your identity immediately to unlock',   phish:true  },
  ],
  3: [
    { from:'it-helpdesk@ciphercorp.com',  subject:'Password reset required — action needed today', phish:false },
    { from:'security@ciph3rcorp.com',     subject:'Critical security patch — install immediately', phish:true  },
    { from:'compliance@ciphercorp.com',   subject:'Mandatory GDPR compliance training is due',    phish:false },
    { from:'noreply@dropb0x-share.net',   subject:'Someone shared an important file with you',    phish:true  },
    { from:'cto@ciphercorp.com',          subject:'Q4 product roadmap — please review by Friday', phish:false },
  ],
}

const STORIES = {
  1: { title:'Inbox Under Attack', text:'<strong>Alert, Agent.</strong> Phishing emails are flooding the CipherCorp inbox. Social engineers are disguising malicious emails as legitimate messages. <strong>Identify the phishing emails</strong> before the intruder reaches your workstation. Each miss brings them closer.' },
  2: { title:'Advanced Deception', text:'<strong>The attacks are escalating.</strong> The threat actor is now using more sophisticated techniques — CEO fraud, fake supplier emails, and lookalike domains. <strong>Scrutinize every detail</strong> of the sender address and subject line.' },
  3: { title:'Expert Manipulation', text:'<strong>Final wave incoming.</strong> These are state-level phishing attempts. The domains look almost identical to real ones. The subjects are plausible. <strong>Only the sharpest eye</strong> will catch them all. One mistake could be catastrophic.' },
}

const HINTS = {
  1: 'Check the sender domain carefully. Fake domains swap letters for numbers — paypa1, micros0ft, amaz0n.',
  2: 'CEO fraud is common — real executives never ask for gift cards by email. Check the domain, not just the name.',
  3: 'At this level even one wrong character in a domain is suspicious. Compare every letter carefully.',
}

const BADGES = [
  { id:'sharpshooter', icon:'🎯', label:'SHARPSHOOTER', desc:'Zero false alarms',   color:'#4ade80' },
  { id:'guardian',     icon:'🛡️', label:'GUARDIAN',     desc:'All phishing caught', color:'#60a5fa' },
  { id:'ironwall',     icon:'🧱', label:'IRON WALL',    desc:'No lives lost',       color:'#fb923c' },
]

// Timer in ticks at ~60fps
// Phase 1: 6s = 360 ticks, Phase 2: 5s = 300 ticks, Phase 3: 3s = 180 ticks
const TIMER_MAX = { 1: 600, 2: 480, 3: 360 }

export default function InboxTrap() {
  const canvasRef = useRef(null)
  const stateRef  = useRef({
    tick:0, phase:1, task:0, totalTasks:15,
    lives:3, score:0, combo:0, maxCombo:0,
    hackerDist:680, hackerSpeed:0.22,
    particles:[], redFlash:0, greenFlash:0,
    caught:0, missed:0, falseAlarms:0,
    startTime:Date.now(), badges:[],
    emailIdx:0, timerTick:0, timerMax: TIMER_MAX[1],
    active:null, gameOver:false, won:false,
  })
  const animRef   = useRef(null)

  // showInstructions = true means instructions screen is visible
  // gameStarted = false means canvas loop hasn't started yet
  const [showInstructions, setShowInstructions] = useState(true)
  const [gameStarted, setGameStarted] = useState(false)

  const [ui, setUi] = useState({
    task:0, lives:3, score:0, phase:1,
    status:'playing', active:null, timerPct:1,
    story:STORIES[1], hint:HINTS[1], badges:[],
  })
  const { updateScore, updateBehavior, sessionId } = useGameStore()
  const navigate = useNavigate()

  // Start game when user clicks OK on instructions
  const handleStartGame = () => {
    setShowInstructions(false)
    setGameStarted(true)
  }

  useEffect(() => {
    // Don't start the canvas loop until instructions are dismissed
    if (!gameStarted) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const W = canvas.width = canvas.offsetWidth
    const H = canvas.height = canvas.offsetHeight
    const s = stateRef.current

    const addP = (x,y,color,n=10) => {
      for(let i=0;i<n;i++) s.particles.push({x,y,vx:(Math.random()-0.5)*8,vy:(Math.random()-0.5)*8-3,life:1,color,size:2+Math.random()*5})
    }

    const getPool = (phase) => EMAILS[phase]

    const spawnEmail = () => {
      if(s.active||s.gameOver) return
      const pool = getPool(s.phase)
      const e = pool[s.emailIdx%pool.length]; s.emailIdx++
      s.active={...e}; s.timerTick=0
      s.timerMax = TIMER_MAX[s.phase]
      setUi(u=>({...u,active:{...e},timerPct:1}))
    }

    const endGame = (won) => {
      s.gameOver=true;s.won=won
      const earned=[]
      if(s.falseAlarms===0)earned.push('sharpshooter')
      if(s.missed===0)earned.push('guardian')
      if(s.lives===3)earned.push('ironwall')
      s.badges=earned
      setUi(u=>({...u,status:won?'won':'lost',badges:earned,active:null}))
      cancelAnimationFrame(animRef.current)
    }

    stateRef.current._spawn=spawnEmail
    stateRef.current._end=endGame
    stateRef.current._addP=addP

    const drawBG = () => {
      ctx.fillStyle='#070910';ctx.fillRect(0,0,W,H)
      ctx.strokeStyle='#0e1018';ctx.lineWidth=1
      for(let y=0;y<H*0.7;y+=34){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
      for(let x=0;x<W;x+=68){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H*0.7);ctx.stroke()}
      ctx.fillStyle='#090b14';ctx.fillRect(0,H*0.7,W,H*0.3)
      ctx.strokeStyle='#151c28';ctx.lineWidth=1.5
      ctx.beginPath();ctx.moveTo(0,H*0.7);ctx.lineTo(W,H*0.7);ctx.stroke()
      ctx.strokeStyle='#0f1220';ctx.lineWidth=0.8
      for(let x=0;x<W;x+=50){ctx.beginPath();ctx.moveTo(x,H*0.7);ctx.lineTo(x,H);ctx.stroke()}
      for(let y=H*0.7;y<H;y+=25){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
      const vp={x:W/2,y:H*0.38}
      ctx.strokeStyle='#0d1020';ctx.lineWidth=0.5
      for(let x=0;x<W;x+=90){ctx.beginPath();ctx.moveTo(x,H);ctx.lineTo(vp.x,vp.y);ctx.stroke()}
      for(let lx=W*0.2;lx<W;lx+=W*0.22){
        const on=Math.sin(s.tick/28+lx)>-0.3
        ctx.fillStyle=on?'#fffbe618':'#ffffff03'
        ctx.beginPath();ctx.ellipse(lx,0,26,6,0,0,Math.PI*2);ctx.fill()
      }
      if(s.lives<3&&Math.sin(s.tick/14)>0){
        ctx.fillStyle='rgba(239,68,68,0.07)';ctx.fillRect(0,0,W,H)
        ctx.fillStyle='#ef4444'
        ;[18,W-18].forEach(lx=>{ctx.beginPath();ctx.arc(lx,14,7,0,Math.PI*2);ctx.fill()})
      }
      if(s.redFlash>0){ctx.fillStyle=`rgba(239,68,68,${s.redFlash*0.35})`;ctx.fillRect(0,0,W,H);s.redFlash-=0.05}
      if(s.greenFlash>0){ctx.fillStyle=`rgba(74,222,128,${s.greenFlash*0.2})`;ctx.fillRect(0,0,W,H);s.greenFlash-=0.05}
    }

    const drawHacker = () => {
      const dist=s.hackerDist
      const scale=Math.max(0.1,Math.min(2,650/Math.max(1,dist)))
      const cx=W/2,groundY=H*0.7
      const sz=60*scale
      if(sz<8) return
      ctx.save();ctx.globalAlpha=Math.min(1,scale*0.85+0.1)
      const gc=s.phase===3?'#dc2626':s.phase===2?'#a855f7':'#ef4444'
      ctx.shadowBlur=10*scale;ctx.shadowColor=gc
      ctx.fillStyle='#07070f';ctx.strokeStyle=gc;ctx.lineWidth=1.5*scale
      ctx.beginPath();ctx.roundRect(cx-sz*0.3,groundY-sz*1.6,sz*0.6,sz*0.85,4);ctx.fill();ctx.stroke()
      ctx.beginPath();ctx.arc(cx,groundY-sz*1.88,sz*0.28,0,Math.PI*2);ctx.fill();ctx.stroke()
      ctx.shadowBlur=0
      ctx.fillStyle='#020210';ctx.beginPath();ctx.ellipse(cx,groundY-sz*1.85,sz*0.14,sz*0.09,0,0,Math.PI*2);ctx.fill()
      const eg=0.5+0.5*Math.sin(s.tick/16)
      ctx.fillStyle=`rgba(${s.phase===3?'220,38,38':s.phase===2?'168,85,247':'239,68,68'},${eg})`
      ctx.shadowBlur=8*scale;ctx.shadowColor=gc
      ctx.beginPath();ctx.arc(cx-sz*0.09,groundY-sz*1.9,sz*0.05,0,Math.PI*2);ctx.arc(cx+sz*0.09,groundY-sz*1.9,sz*0.05,0,Math.PI*2);ctx.fill()
      ctx.shadowBlur=0
      const sw=Math.sin(s.tick/16)*sz*0.18
      ctx.strokeStyle='#07070f';ctx.lineWidth=sz*0.1;ctx.lineCap='round'
      ctx.beginPath()
      ctx.moveTo(cx-sz*0.3,groundY-sz*1.2);ctx.lineTo(cx-sz*0.52,groundY-sz*0.88+sw)
      ctx.moveTo(cx+sz*0.3,groundY-sz*1.2);ctx.lineTo(cx+sz*0.52,groundY-sz*0.88-sw)
      ctx.moveTo(cx-sz*0.14,groundY-sz*0.75);ctx.lineTo(cx-sz*0.16-sw*0.5,groundY-sz*0.35)
      ctx.moveTo(cx+sz*0.14,groundY-sz*0.75);ctx.lineTo(cx+sz*0.16+sw*0.5,groundY-sz*0.35)
      ctx.stroke()
      if(dist<240){
        const w=(240-dist)/280
        ctx.fillStyle=`rgba(239,68,68,${w*0.8})`
        ctx.font=`bold ${Math.round(10+w*5)}px monospace`
        ctx.textAlign='center';ctx.fillText('⚠ INTRUDER APPROACHING',W/2,H-16);ctx.textAlign='left'
      }
      ctx.globalAlpha=1;ctx.restore()
    }

    const drawDistBar = () => {
      const pct=Math.max(0,Math.min(1,s.hackerDist/680))
      const by=H-22
      ctx.fillStyle='#0d1117';ctx.beginPath();ctx.roundRect(14,by,W-28,8,4);ctx.fill()
      const bc=pct>0.6?'#4ade80':pct>0.3?'#eab308':'#ef4444'
      ctx.fillStyle=bc;ctx.shadowBlur=6;ctx.shadowColor=bc
      ctx.beginPath();ctx.roundRect(14,by,(W-28)*pct,8,4);ctx.fill();ctx.shadowBlur=0
      ctx.fillStyle='#4b5563';ctx.font='8px monospace'
      ctx.fillText('INTRUDER DISTANCE',14,by-3)
    }

    const loop = () => {
      ctx.clearRect(0,0,W,H);drawBG();s.tick++
      if(!s.gameOver){
        s.hackerDist=Math.max(30,s.hackerDist-s.hackerSpeed)
        if(s.hackerDist<=30){endGame(false);return}
        if(s.active){
          s.timerTick++
          const pct=1-s.timerTick/s.timerMax
          setUi(u=>({...u,timerPct:pct}))
          if(s.timerTick>=s.timerMax){
            if(s.active.phish){s.missed++;s.lives=Math.max(0,s.lives-1);s.hackerDist=Math.max(30,s.hackerDist-110);s.redFlash=1}
            s.active=null;s.task++
            setUi(u=>({...u,active:null,task:s.task,lives:s.lives}))
            if(s.lives<=0){endGame(false);return}
            if(s.task>=s.totalTasks){endGame(true);return}
            const np=s.task<5?1:s.task<10?2:3
            if(np!==s.phase){s.phase=np;s.hackerSpeed+=0.08;s.hackerDist=Math.min(680,s.hackerDist+160);s.timerMax=TIMER_MAX[np];setUi(u=>({...u,phase:np,story:STORIES[np],hint:HINTS[np]}))}
            setTimeout(()=>{if(!s.gameOver)s._spawn()},500)
          }
        } else if(s.tick>80&&s.task<s.totalTasks){
          s._spawn()
        }
      }
      s.particles=s.particles.filter(p=>p.life>0)
      s.particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=0.12;p.life-=0.03;ctx.globalAlpha=p.life;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1})
      drawHacker();drawDistBar()
      animRef.current=requestAnimationFrame(loop)
    }
    loop()
    return ()=>cancelAnimationFrame(animRef.current)
  }, [gameStarted])

  const handleDecision = useCallback((choice) => {
    const s = stateRef.current
    if(!s.active||s.gameOver) return
    const e = s.active
    if(e.phish&&choice==='phishing'){
      s.caught++;s.combo++;s.maxCombo=Math.max(s.maxCombo,s.combo)
      const pts=15*s.phase*Math.max(1,Math.floor(s.combo/3))
      s.score+=pts;s.hackerDist=Math.min(680,s.hackerDist+130);s.greenFlash=0.6
      stateRef.current._addP(canvasRef.current.width/2,canvasRef.current.height*0.7,'#4ade80',14)
    } else if(e.phish&&choice==='safe'){
      s.missed++;s.combo=0;s.lives=Math.max(0,s.lives-1)
      s.hackerDist=Math.max(30,s.hackerDist-115);s.redFlash=1
      stateRef.current._addP(canvasRef.current.width/2,canvasRef.current.height*0.7,'#ef4444',12)
    } else if(!e.phish&&choice==='phishing'){
      s.falseAlarms++;s.combo=0;s.score=Math.max(0,s.score-10);s.redFlash=0.5
    } else {
      s.score+=5;s.combo++
    }
    s.active=null;s.task++
    const np=s.task<5?1:s.task<10?2:3
    if(np!==s.phase){s.phase=np;stateRef.current.hackerSpeed+=0.08;stateRef.current.hackerDist=Math.min(680,stateRef.current.hackerDist+160);stateRef.current.timerMax=TIMER_MAX[np];setUi(u=>({...u,phase:np,story:STORIES[np],hint:HINTS[np]}))}
    setUi(u=>({...u,active:null,task:s.task,score:s.score,lives:s.lives,phase:s.phase}))
    if(s.lives<=0){stateRef.current._end(false);return}
    if(s.task>=s.totalTasks){stateRef.current._end(true);return}
    setTimeout(()=>{if(!s.gameOver)stateRef.current._spawn()},400)
  },[])

  const handleFinish = async () => {
    const s=stateRef.current
    const finalScore=Math.min(100,Math.round((s.caught/Math.max(1,s.caught+s.missed))*100))
    const timeTaken=(Date.now()-s.startTime)/1000
    updateScore('phishing',finalScore)
    updateBehavior({phishingCaught:s.caught,phishingMissed:s.missed,avgResponseTime:timeTaken})
    try{await submitPhishing(sessionId,finalScore,s.caught,s.missed)}catch(e){}
    navigate('/vault')   // ← goes to password game next
  }

  const phaseColor=ui.phase===3?'#ef4444':ui.phase===2?'#a855f7':'#7c3aed'
  const taskPct=(ui.task/15)*100
  const timerColor=ui.timerPct>0.5?'#4ade80':ui.timerPct>0.25?'#eab308':'#ef4444'

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100vh',background:'#070910',fontFamily:"'Inter',sans-serif",overflow:'hidden'}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Inter:wght@400;500;600;700;800&display=swap');*{box-sizing:border-box}::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#1e2535;border-radius:2px}@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}@keyframes slideUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}`}</style>

      {/* ── INSTRUCTIONS SCREEN ── */}
      {showInstructions && (
        <div style={{position:'fixed',inset:0,background:'rgba(7,9,16,0.97)',zIndex:100,display:'flex',alignItems:'center',justifyContent:'center',animation:'fadeUp 0.4s ease'}}>
          <div style={{maxWidth:520,width:'90%',background:'#0d1017',border:'1px solid #2a3347',borderRadius:20,padding:36,textAlign:'center'}}>

            {/* Icon */}
            <div style={{width:64,height:64,borderRadius:16,background:'rgba(124,58,237,0.15)',border:'1px solid rgba(124,58,237,0.3)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:30,margin:'0 auto 20px'}}>📧</div>

            {/* Title */}
            <div style={{fontFamily:"'Press Start 2P',monospace",fontSize:11,color:'#7c3aed',letterSpacing:2,marginBottom:6}}>INBOX TRAP</div>
            <div style={{fontSize:20,fontWeight:800,color:'#f1f5f9',marginBottom:6}}>How to Play</div>
            <div style={{fontSize:12,color:'#64748b',marginBottom:24,lineHeight:1.6}}>
              Phishing emails are flooding the CipherCorp inbox. Your job is to identify them before the intruder reaches your workstation.
            </div>

            {/* Steps */}
            <div style={{textAlign:'left',marginBottom:24}}>
              {[
                { icon:'👀', title:'Read carefully', desc:'Each email shows a sender address and subject line. Look for suspicious domains.' },
                { icon:'⚡', title:'Decide fast', desc:'A timer bar counts down for each email. If it runs out, the email is treated as missed.' },
                { icon:'✅', title:'Click SAFE or PHISHING', desc:'Correct answers push the intruder back. Wrong answers let him advance.' },
                { icon:'🧱', title:'Protect the building', desc:'You have 3 lives. Lose them all and the building is breached.' },
              ].map((step, i) => (
                <div key={i} style={{display:'flex',gap:12,marginBottom:14,alignItems:'flex-start'}}>
                  <div style={{width:36,height:36,borderRadius:10,background:'#1a1040',border:'1px solid #4c1d95',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16,flexShrink:0}}>
                    {step.icon}
                  </div>
                  <div>
                    <div style={{fontSize:13,fontWeight:700,color:'#f1f5f9',marginBottom:2}}>{step.title}</div>
                    <div style={{fontSize:12,color:'#64748b',lineHeight:1.5}}>{step.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Phases info */}
            <div style={{background:'#111827',border:'1px solid #1e2535',borderRadius:12,padding:'12px 16px',marginBottom:24,textAlign:'left'}}>
              <div style={{fontSize:9,color:'#7c3aed',letterSpacing:2,fontWeight:700,marginBottom:8}}>3 PHASES — 15 EMAILS TOTAL</div>
              <div style={{display:'flex',gap:8}}>
                {[
                  {label:'Phase 1',count:'5 emails',color:'#7c3aed',time:'6s each'},
                  {label:'Phase 2',count:'5 emails',color:'#a855f7',time:'5s each'},
                  {label:'Phase 3',count:'5 emails',color:'#ef4444',time:'3s each'},
                ].map((p,i) => (
                  <div key={i} style={{flex:1,background:`${p.color}18`,border:`1px solid ${p.color}44`,borderRadius:8,padding:'8px 10px',textAlign:'center'}}>
                    <div style={{fontSize:10,fontWeight:700,color:p.color}}>{p.label}</div>
                    <div style={{fontSize:9,color:'#64748b',marginTop:2}}>{p.count}</div>
                    <div style={{fontSize:9,color:'#4b5563',marginTop:1}}>⏱ {p.time}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* OK button */}
            <button
              onClick={handleStartGame}
              style={{width:'100%',padding:'14px',background:'#7c3aed',color:'#fff',border:'none',borderRadius:12,fontWeight:700,cursor:'pointer',fontSize:14,fontFamily:"'Inter',sans-serif",letterSpacing:0.5,transition:'all 0.15s'}}
              onMouseEnter={e=>e.currentTarget.style.background='#6d28d9'}
              onMouseLeave={e=>e.currentTarget.style.background='#7c3aed'}
            >
              OK — Start the Game →
            </button>
          </div>
        </div>
      )}

      {/* TOP NAV */}
      <div style={{height:50,background:'#0d1017',borderBottom:'1px solid #1e2535',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 20px',flexShrink:0}}>
        <div style={{display:'flex',alignItems:'center',gap:14,minWidth:0}}>
          <div style={{fontFamily:"'Press Start 2P',monospace",fontSize:10,color:'#7c3aed',flexShrink:0}}>CIPHER CITY</div>
          <div style={{width:1,height:20,background:'#1e2535',flexShrink:0}}/>
          <div style={{fontSize:11,color:'#64748b',flexShrink:0}}>Inbox Trap <span style={{color:'#a78bfa',fontWeight:600}}> — Phase {ui.phase}/3</span></div>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <div style={{background:'#1e2535',border:'1px solid #2a3347',borderRadius:99,padding:'4px 12px',fontSize:11,color:'#a78bfa',fontWeight:700}}>⚡ {ui.score} XP</div>
          <div style={{display:'flex',gap:4}}>
            {[0,1,2].map(i=>(
              <div key={i} style={{width:20,height:20,background:i<ui.lives?'#ef4444':'#1e2535',borderRadius:5,display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,opacity:i<ui.lives?1:0.3}}>♥</div>
            ))}
          </div>
        </div>
      </div>

      {/* MAIN SPLIT */}
      <div style={{display:'flex',flex:1,overflow:'hidden'}}>

        {/* LEFT PANEL */}
        <div style={{width:320,minWidth:320,background:'#0d1017',borderRight:'1px solid #1e2535',display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{padding:'20px 22px 16px',borderBottom:'1px solid #1e2535'}}>
            <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'#1a1040',border:'1px solid #4c1d95',borderRadius:99,padding:'4px 12px',fontSize:10,color:'#a78bfa',fontWeight:700,marginBottom:12,letterSpacing:1}}>
              📧 TASK {ui.task} OF 15
            </div>
            <div style={{fontSize:17,fontWeight:800,color:'#f1f5f9',marginBottom:6,lineHeight:1.3}}>{ui.story.title}</div>
            <div style={{fontSize:12,color:'#64748b',lineHeight:1.5}}>Classify each email as Safe or Phishing before the timer expires.</div>
          </div>

          <div style={{flex:1,overflowY:'auto',padding:'18px 22px'}}>
            <div style={{background:'#111827',border:'1px solid #1e2535',borderLeft:`3px solid ${phaseColor}`,borderRadius:10,padding:'14px 16px',marginBottom:16}}>
              <div style={{fontSize:9,color:phaseColor,fontWeight:700,letterSpacing:2,marginBottom:6}}>MISSION BRIEFING</div>
              <div style={{fontSize:12,color:'#94a3b8',lineHeight:1.7}} dangerouslySetInnerHTML={{__html:ui.story.text}}/>
            </div>

            <div style={{marginBottom:14}}>
              <div style={{fontSize:11,color:'#f1f5f9',fontWeight:700,marginBottom:10}}>📋 How to play</div>
              {[
                'An email appears — read the sender domain and subject carefully',
                'Click SAFE if it looks legitimate, PHISHING if it looks fake',
                'Act before the timer bar runs out or it counts as missed',
                'Each caught phishing email pushes the intruder back',
              ].map((text,i)=>(
                <div key={i} style={{display:'flex',alignItems:'flex-start',gap:10,marginBottom:8}}>
                  <div style={{width:20,height:20,borderRadius:'50%',background:phaseColor,display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,fontWeight:700,color:'#fff',flexShrink:0,marginTop:1}}>{i+1}</div>
                  <div style={{fontSize:12,color:'#94a3b8',lineHeight:1.5}}>{text}</div>
                </div>
              ))}
            </div>

            <div style={{background:'#0f2117',border:'1px solid #166534',borderRadius:10,padding:'12px 14px'}}>
              <div style={{fontSize:9,color:'#22c55e',fontWeight:700,letterSpacing:2,marginBottom:5}}>💡 HINT</div>
              <div style={{fontSize:12,color:'#4ade80',lineHeight:1.5}}>{ui.hint}</div>
            </div>
          </div>

          {/* BOTTOM — all 15 task dots fixed here */}
          <div style={{padding:'14px 22px',borderTop:'1px solid #1e2535'}}>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:10,color:'#64748b',marginBottom:6}}>
              <span>Task Progress</span>
              <span style={{color:'#a78bfa',fontWeight:700}}>{ui.task}/15</span>
            </div>

            {/* All 15 dots — split into 3 rows of 5 for clarity */}
            {[0,1,2].map(phase => (
              <div key={phase} style={{marginBottom:6}}>
                <div style={{fontSize:8,color:phase===0?'#7c3aed':phase===1?'#a855f7':'#ef4444',letterSpacing:2,marginBottom:4}}>
                  PHASE {phase+1}
                  {ui.task >= (phase+1)*5 ? ' ✓' : ''}
                </div>
                <div style={{display:'flex',gap:5}}>
                  {[...Array(5)].map((_,i) => {
                    const taskIndex = phase*5 + i
                    const isDone    = taskIndex < ui.task
                    const isCurrent = taskIndex === ui.task
                    const dotColor  = phase===0?'#7c3aed':phase===1?'#a855f7':'#ef4444'
                    return (
                      <div key={i} style={{
                        width:14,height:14,borderRadius:'50%',
                        background: isDone ? dotColor : isCurrent ? `${dotColor}55` : '#1e2535',
                        boxShadow: isCurrent ? `0 0 6px ${dotColor}` : 'none',
                        border: isCurrent ? `1px solid ${dotColor}` : '1px solid transparent',
                        transition:'all 0.3s',
                        display:'flex',alignItems:'center',justifyContent:'center',
                        fontSize:7,color:'#fff',fontWeight:700,
                      }}>
                        {isDone ? '✓' : ''}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT GAME */}
        <div style={{flex:1,position:'relative',overflow:'hidden',background:'#070910'}}>
          <canvas ref={canvasRef} style={{width:'100%',height:'100%',display:'block'}}/>

          {/* Email popup */}
          {ui.active&&ui.status==='playing'&&(
            <div style={{position:'absolute',bottom:36,left:'50%',transform:'translateX(-50%)',width:400,animation:'slideUp 0.3s ease'}}>
              <div style={{background:'rgba(13,16,23,0.97)',border:'1px solid #2a3347',borderRadius:14,padding:18,backdropFilter:'blur(10px)'}}>
                <div style={{height:3,background:'#1e2535',borderRadius:99,marginBottom:14,overflow:'hidden'}}>
                  <div style={{width:`${ui.timerPct*100}%`,height:'100%',background:timerColor,borderRadius:99,transition:'width 0.1s linear',boxShadow:`0 0 8px ${timerColor}`}}/>
                </div>
                <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:8}}>
                  <div style={{width:34,height:34,borderRadius:8,background:'#1e2535',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16,flexShrink:0}}>📧</div>
                  <div>
                    <div style={{fontSize:10,color:'#64748b',marginBottom:2}}>FROM</div>
                    <div style={{fontSize:12,color:'#f1f5f9',fontFamily:'monospace',fontWeight:600}}>{ui.active.from}</div>
                  </div>
                  <svg width="36" height="36" viewBox="0 0 36 36" style={{marginLeft:'auto',transform:'rotate(-90deg)',flexShrink:0}}>
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#1e2535" strokeWidth="3"/>
                    <circle cx="18" cy="18" r="14" fill="none" stroke={timerColor} strokeWidth="3"
                      strokeDasharray={`${ui.timerPct*88} 88`} strokeLinecap="round"/>
                  </svg>
                </div>
                <div style={{fontSize:14,fontWeight:700,color:'#f1f5f9',marginBottom:14,lineHeight:1.4}}>{ui.active.subject}</div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                  <button onClick={()=>handleDecision('safe')} style={{padding:'12px',borderRadius:10,border:'1.5px solid #166534',background:'#0f3027',color:'#4ade80',cursor:'pointer',fontSize:12,fontWeight:700,fontFamily:"'Inter',sans-serif",letterSpacing:0.5,transition:'all 0.15s'}}>✓ SAFE</button>
                  <button onClick={()=>handleDecision('phishing')} style={{padding:'12px',borderRadius:10,border:'1.5px solid #991b1b',background:'#2d0a0a',color:'#f87171',cursor:'pointer',fontSize:12,fontWeight:700,fontFamily:"'Inter',sans-serif",letterSpacing:0.5,transition:'all 0.15s'}}>⚠ PHISHING</button>
                </div>
              </div>
            </div>
          )}

          {/* Game over */}
          {ui.status!=='playing'&&(
            <div style={{position:'absolute',inset:0,background:'rgba(7,9,16,0.94)',display:'flex',alignItems:'center',justifyContent:'center',animation:'fadeUp 0.4s ease'}}>
              <div style={{textAlign:'center',maxWidth:440,padding:32}}>
                <div style={{fontSize:52,marginBottom:10}}>{ui.status==='won'?'🛡️':'🚨'}</div>
                <div style={{fontFamily:"'Press Start 2P',monospace",fontSize:13,color:ui.status==='won'?'#a78bfa':'#ef4444',marginBottom:6,letterSpacing:2}}>{ui.status==='won'?'BUILDING SECURED':'BUILDING BREACHED'}</div>
                <div style={{color:'#4b5563',fontSize:11,marginBottom:24}}>CAUGHT: <span style={{color:'#4ade80'}}>{stateRef.current.caught}</span> &nbsp;·&nbsp; MISSED: <span style={{color:'#ef4444'}}>{stateRef.current.missed}</span> &nbsp;·&nbsp; SCORE: <span style={{color:'#94a3b8'}}>{ui.score} XP</span></div>
                {ui.badges.length>0&&(
                  <div style={{marginBottom:24}}>
                    <div style={{fontSize:9,color:'#374151',letterSpacing:3,marginBottom:12}}>BADGES EARNED</div>
                    <div style={{display:'flex',gap:10,justifyContent:'center',flexWrap:'wrap'}}>
                      {ui.badges.map(bid=>{const b=BADGES.find(x=>x.id===bid);return(<div key={bid} style={{background:`${b.color}18`,border:`1px solid ${b.color}44`,borderRadius:12,padding:'12px 16px',textAlign:'center',minWidth:110}}><div style={{fontSize:26}}>{b.icon}</div><div style={{fontSize:10,color:b.color,fontWeight:700,marginTop:6,letterSpacing:1}}>{b.label}</div><div style={{fontSize:9,color:'#4b5563',marginTop:3}}>{b.desc}</div></div>)})}
                    </div>
                  </div>
                )}
                <button onClick={handleFinish} style={{background:ui.status==='won'?'#7c3aed':'#ef4444',color:'#fff',border:'none',padding:'13px 32px',borderRadius:10,fontWeight:700,cursor:'pointer',fontSize:13,fontFamily:"'Inter',sans-serif",letterSpacing:0.5}}>
                  {ui.status==='won'?'Next: Password Game →':'Continue →'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}