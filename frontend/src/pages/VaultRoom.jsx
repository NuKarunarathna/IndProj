import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { submitPassword } from '../api/gameApi'

const WORD_BANKS = {
  easy: ['shield','cipher','secure','guard','block','vault','lock','key','safe','wall','scan','hack','code','fire','root'],
  medium: ['encrypt','firewall','defender','malware','network','phishing','ransomware','protocol','sandbox','exploit'],
  hard: ['authenticate','vulnerability','infrastructure','cryptography','penetration','authorization','surveillance','reconnaissance'],
}

function pickWords(bank, n) {
  return [...bank].sort(() => Math.random() - 0.5).slice(0, n)
}

const BADGES = [
  { id: 'quick', label: 'LIGHTNING FAST', desc: 'Completed in under 90 seconds', icon: '⚡', color: '#fbbf24' },
  { id: 'perfect', label: 'PERFECT DEFENSE', desc: 'No lives lost', icon: '🛡️', color: '#4ade80' },
  { id: 'combo', label: 'COMBO MASTER', desc: '5+ word streak without error', icon: '🔥', color: '#f97316' },
]

export default function VaultRoom() {
  const canvasRef = useRef(null)
  const stateRef  = useRef({
    phase: 1, task: 0, totalTasks: 15,
    lives: 3, score: 0, combo: 0, maxCombo: 0,
    words: [], currentWord: '', typed: '',
    hackerX: 0, vaultX: 0, hackerSpeed: 0.5,
    particles: [], screenShake: 0, redFlash: 0,
    tick: 0, gameOver: false, won: false,
    wordsCompleted: 0, startTime: Date.now(),
    badges: [],
  })
  const animRef   = useRef(null)
  const [ui, setUi] = useState({ task: 0, lives: 3, score: 0, phase: 1, typed: '', word: '', status: 'playing', badges: [] })
  const inputRef  = useRef(null)
  const { updateScore, updateBehavior, playerName, sessionId } = useGameStore()
  const navigate  = useNavigate()

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx    = canvas.getContext('2d')
    const W = canvas.width = canvas.offsetWidth
    const H = canvas.height = 480
    const s = stateRef.current
    s.vaultX  = W - 130
    s.hackerX = 100

    const getWords = (phase) => {
      if (phase === 1) return pickWords(WORD_BANKS.easy, 20)
      if (phase === 2) return pickWords(WORD_BANKS.medium, 20)
      return pickWords(WORD_BANKS.hard, 20)
    }

    s.words   = getWords(1)
    s.wordIdx = 0
    s.currentWord = s.words[0]

    const addP = (x, y, color, n = 10) => {
      for (let i = 0; i < n; i++) {
        s.particles.push({ x, y, vx: (Math.random()-0.5)*8, vy: (Math.random()-0.5)*8-2, life: 1, color, size: 2+Math.random()*5 })
      }
    }

    const drawBunker = () => {
      // Background — concrete bunker
      ctx.fillStyle = '#0a0c0f'
      ctx.fillRect(0, 0, W, H)

      // Concrete texture lines
      ctx.strokeStyle = '#111418'
      ctx.lineWidth = 1
      for (let y = 0; y < H; y += 30) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke()
      }
      for (let x = 0; x < W; x += 60) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke()
      }

      // Bunker floor
      ctx.fillStyle = '#0d1117'
      ctx.fillRect(0, H * 0.72, W, H * 0.28)
      ctx.strokeStyle = '#1a2233'
      ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.moveTo(0, H * 0.72); ctx.lineTo(W, H * 0.72); ctx.stroke()

      // Floor grid
      ctx.strokeStyle = '#141a24'
      ctx.lineWidth = 0.5
      for (let x = 0; x < W; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, H * 0.72); ctx.lineTo(x, H); ctx.stroke()
      }

      // Warning stripes on walls
      const stripeW = 16
      for (let y = 0; y < H * 0.72; y += stripeW * 2) {
        ctx.fillStyle = 'rgba(251,191,36,0.04)'
        ctx.fillRect(0, y, stripeW, stripeW)
        ctx.fillRect(W - stripeW, y + stripeW, stripeW, stripeW)
      }

      // Pipes on ceiling
      ctx.strokeStyle = '#1a2233'
      ctx.lineWidth = 8
      ctx.lineCap = 'round'
      for (let x = 80; x < W - 80; x += 140) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H * 0.15); ctx.stroke()
      }

      // Emergency lights — blinking red
      const blink = Math.sin(s.tick / 20) > 0
      if (s.lives < 3 && blink) {
        ctx.fillStyle = 'rgba(239,68,68,0.08)'
        ctx.fillRect(0, 0, W, H)
      }
      const lightColor = s.lives < 3 && blink ? '#ef4444' : '#374151'
      ;[40, W - 40].forEach(lx => {
        ctx.fillStyle = lightColor
        ctx.beginPath(); ctx.arc(lx, 20, 8, 0, Math.PI * 2); ctx.fill()
        if (s.lives < 3 && blink) {
          ctx.fillStyle = 'rgba(239,68,68,0.15)'
          ctx.beginPath(); ctx.arc(lx, 20, 24, 0, Math.PI * 2); ctx.fill()
        }
      })

      // Screen shake
      if (s.screenShake > 0) {
        ctx.translate((Math.random()-0.5)*s.screenShake, (Math.random()-0.5)*s.screenShake)
        s.screenShake -= 0.6
      }

      // Red flash
      if (s.redFlash > 0) {
        ctx.fillStyle = `rgba(239,68,68,${s.redFlash * 0.35})`
        ctx.fillRect(0, 0, W, H)
        s.redFlash -= 0.05
      }
    }

    const drawVault = (x, y) => {
      const cracked = s.lives < 3
      const glowing = s.score > 50

      // Vault frame
      ctx.fillStyle = cracked ? '#1a0808' : '#0d1a2e'
      ctx.strokeStyle = cracked ? '#dc2626' : '#22c55e'
      ctx.lineWidth = 3
      ctx.shadowBlur = glowing ? 20 : 0
      ctx.shadowColor = cracked ? '#dc2626' : '#22c55e'
      ctx.beginPath(); ctx.roundRect(x-60, y-90, 120, 130, 6); ctx.fill(); ctx.stroke()
      ctx.shadowBlur = 0

      // Vault label
      ctx.fillStyle = cracked ? '#dc2626' : '#22c55e'
      ctx.font = 'bold 9px monospace'
      ctx.textAlign = 'center'
      ctx.fillText('CLASSIFIED', x, y - 76)

      // Vault wheel
      const rot = s.tick / 40
      ctx.strokeStyle = cracked ? '#dc2626' : '#22c55e'
      ctx.lineWidth = 4
      ctx.beginPath(); ctx.arc(x, y-30, 34, 0, Math.PI*2); ctx.stroke()
      for (let i = 0; i < 8; i++) {
        const a = rot + i * Math.PI / 4
        ctx.beginPath()
        ctx.moveTo(x + 10*Math.cos(a), y-30 + 10*Math.sin(a))
        ctx.lineTo(x + 34*Math.cos(a), y-30 + 34*Math.sin(a))
        ctx.stroke()
      }
      ctx.fillStyle = cracked ? '#dc2626' : '#22c55e'
      ctx.beginPath(); ctx.arc(x, y-30, 10, 0, Math.PI*2); ctx.fill()

      // Cracks
      if (cracked) {
        ctx.strokeStyle = '#ef444488'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(x-40, y-90); ctx.lineTo(x-15, y-40); ctx.lineTo(x-35, y+20)
        ctx.moveTo(x+20, y-85); ctx.lineTo(x+5, y-30); ctx.lineTo(x+30, y+25)
        ctx.stroke()
      }

      // Bolts
      ;[-48, 48].forEach(dx => {
        ctx.fillStyle = '#374151'
        ctx.beginPath(); ctx.arc(x+dx, y-30, 5, 0, Math.PI*2); ctx.fill()
      })
      ctx.textAlign = 'left'
    }

    const drawHacker = (x, y) => {
      const phase = s.phase
      // Color gets more menacing per phase
      const bodyColor = phase === 3 ? '#1a0010' : phase === 2 ? '#0d0d1a' : '#0a0a14'
      const glowColor = phase === 3 ? '#dc2626' : phase === 2 ? '#a855f7' : '#ef4444'

      ctx.save()
      // Shadow
      ctx.fillStyle = `rgba(239,68,68,0.15)`
      ctx.beginPath(); ctx.ellipse(x, y+2, 22, 5, 0, 0, Math.PI*2); ctx.fill()

      // Body — military gear
      ctx.fillStyle = bodyColor
      ctx.strokeStyle = glowColor
      ctx.lineWidth = 1.5
      ctx.shadowBlur = 10; ctx.shadowColor = glowColor
      ctx.beginPath(); ctx.roundRect(x-18, y-60, 36, 60, 4); ctx.fill(); ctx.stroke()
      ctx.shadowBlur = 0

      // Head with helmet
      ctx.fillStyle = '#0a0a14'
      ctx.beginPath(); ctx.arc(x, y-75, 16, 0, Math.PI*2); ctx.fill(); ctx.stroke()
      // Helmet visor
      ctx.fillStyle = '#030712'
      ctx.beginPath(); ctx.ellipse(x, y-72, 10, 6, 0, 0, Math.PI*2); ctx.fill()

      // Glowing eyes
      const eg = 0.6 + 0.4*Math.sin(s.tick/18)
      ctx.fillStyle = `rgba(${phase===3?'220,38,38':phase===2?'168,85,247':'239,68,68'},${eg})`
      ctx.shadowBlur = 8; ctx.shadowColor = glowColor
      ctx.beginPath(); ctx.arc(x-5, y-75, 3, 0, Math.PI*2); ctx.arc(x+5, y-75, 3, 0, Math.PI*2); ctx.fill()
      ctx.shadowBlur = 0

      // Arms
      const sw = Math.sin(s.tick/14)*14
      ctx.strokeStyle = bodyColor
      ctx.lineWidth = 8; ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x-18, y-45); ctx.lineTo(x-34, y-25+sw)
      ctx.moveTo(x+18, y-45); ctx.lineTo(x+34, y-25-sw)
      ctx.stroke()

      // Legs
      ctx.beginPath()
      ctx.moveTo(x-10, y); ctx.lineTo(x-12-sw*0.5, y+28)
      ctx.moveTo(x+10, y); ctx.lineTo(x+12+sw*0.5, y+28)
      ctx.stroke()

      // Phase badge
      const phaseColors = ['#22c55e', '#a855f7', '#dc2626']
      ctx.fillStyle = phaseColors[phase-1]
      ctx.font = 'bold 8px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(`P${phase}`, x, y-92)
      ctx.textAlign = 'left'
      ctx.restore()
    }

    const drawHUD = () => {
      // Top status bar
      ctx.fillStyle = '#070a0e'
      ctx.fillRect(0, 0, W, 44)
      ctx.strokeStyle = '#1a2233'
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(W, 44); ctx.stroke()

      // Lives
      ctx.font = 'bold 18px monospace'
      ctx.textAlign = 'left'
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < s.lives ? '#ef4444' : '#1f2937'
        ctx.fillText('♥', 16 + i*26, 28)
      }

      // Task progress
      const taskPct = s.task / s.totalTasks
      ctx.fillStyle = '#111827'
      ctx.beginPath(); ctx.roundRect(W/2-120, 14, 240, 10, 5); ctx.fill()
      const barColor = s.phase===1 ? '#22c55e' : s.phase===2 ? '#a855f7' : '#dc2626'
      ctx.fillStyle = barColor
      ctx.shadowBlur = 6; ctx.shadowColor = barColor
      ctx.beginPath(); ctx.roundRect(W/2-120, 14, 240*taskPct, 10, 5); ctx.fill()
      ctx.shadowBlur = 0
      ctx.fillStyle = '#6b7280'
      ctx.font = '10px monospace'; ctx.textAlign = 'center'
      ctx.fillText(`TASK ${s.task}/${s.totalTasks}  ·  PHASE ${s.phase}/3`, W/2, 12)

      // Score + combo
      ctx.textAlign = 'right'
      ctx.font = 'bold 14px monospace'
      ctx.fillStyle = '#22c55e'
      ctx.fillText(`${s.score} PTS`, W-16, 20)
      if (s.combo > 1) {
        ctx.fillStyle = '#fbbf24'
        ctx.font = `bold ${10+Math.min(s.combo,8)}px monospace`
        ctx.fillText(`x${s.combo} COMBO`, W-16, 36)
      }
      ctx.textAlign = 'left'
    }

    const drawBreachBar = () => {
      const gap = s.vaultX - s.hackerX - 100
      const pct = Math.max(0, Math.min(1, 1 - gap/(W-240)))
      const y = 52
      ctx.fillStyle = '#0d1117'
      ctx.beginPath(); ctx.roundRect(16, y, W-32, 8, 4); ctx.fill()
      const bc = pct < 0.4 ? '#22c55e' : pct < 0.7 ? '#f59e0b' : '#dc2626'
      ctx.fillStyle = bc
      ctx.shadowBlur = 8; ctx.shadowColor = bc
      ctx.beginPath(); ctx.roundRect(16, y, (W-32)*pct, 8, 4); ctx.fill()
      ctx.shadowBlur = 0
      ctx.fillStyle = '#4b5563'; ctx.font = '9px monospace'; ctx.textAlign = 'left'
      ctx.fillText('BREACH LEVEL', 16, y-2)
      ctx.textAlign = 'left'
    }

    const drawWordBox = () => {
      const cx = W/2, cy = H-70
      ctx.fillStyle = '#070a0e'
      ctx.strokeStyle = '#1a3a5c'
      ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.roundRect(cx-180, cy-36, 360, 58, 10); ctx.fill(); ctx.stroke()

      // Typed (green) vs remaining (gray)
      const typed = s.typed
      const word = s.currentWord
      const remaining = word.slice(typed.length)
      ctx.font = 'bold 28px monospace'
      ctx.textAlign = 'center'
      const totalW = ctx.measureText(word).width
      const startX = cx - totalW/2
      ctx.fillStyle = '#4ade80'
      ctx.textAlign = 'left'
      ctx.fillText(typed, startX, cy+8)
      ctx.fillStyle = '#94a3b8'
      ctx.fillText(remaining, startX + ctx.measureText(typed).width, cy+8)

      ctx.textAlign = 'center'
      ctx.font = '9px monospace'
      ctx.fillStyle = '#374151'
      ctx.fillText('TYPE THE WORD TO PUSH BACK THE HACKER', cx, cy-22)
      ctx.textAlign = 'left'
    }

    const advanceTask = (success) => {
      s.task++
      if (success) {
        s.wordsCompleted++
        s.combo++
        s.maxCombo = Math.max(s.maxCombo, s.combo)
        const pts = 10 * s.phase * Math.max(1, Math.floor(s.combo/3))
        s.score += pts
        s.hackerX = Math.max(100, s.hackerX - 70)
        addP(s.hackerX, H*0.72, '#4ade80', 12)
      } else {
        s.combo = 0
        s.lives = Math.max(0, s.lives - 1)
        s.redFlash = 1
        s.screenShake = 8
        addP(s.vaultX, H*0.72, '#ef4444', 15)
        if (s.lives <= 0) { endGame(false); return }
      }

      // Phase transition every 5 tasks
      const newPhase = s.task < 6 ? 1 : s.task < 11 ? 2 : 3
      if (newPhase !== s.phase) {
        s.phase = newPhase
        s.hackerSpeed += 0.35
        s.hackerX = 100
        addP(W/2, H/2, s.phase===2?'#a855f7':'#dc2626', 25)
      }

      // Next word
      const bank = s.phase===1?WORD_BANKS.easy:s.phase===2?WORD_BANKS.medium:WORD_BANKS.hard
      s.wordIdx = (s.wordIdx+1) % bank.length
      s.currentWord = bank[s.wordIdx]
      s.typed = ''

      if (s.task >= s.totalTasks) { endGame(true); return }
      setUi(u => ({ ...u, task: s.task, lives: s.lives, score: s.score, phase: s.phase, typed: '', word: s.currentWord }))
    }

    const endGame = (won) => {
      s.gameOver = true; s.won = won
      // Assign badges
      const earned = []
      const elapsed = (Date.now() - s.startTime) / 1000
      if (elapsed < 90) earned.push('quick')
      if (s.lives === 3) earned.push('perfect')
      if (s.maxCombo >= 5) earned.push('combo')
      s.badges = earned
      setUi(u => ({ ...u, status: won ? 'won' : 'lost', badges: earned }))
      cancelAnimationFrame(animRef.current)
    }

    // Expose advanceTask to keydown handler
    stateRef.current._advance = advanceTask

    const loop = () => {
      ctx.save()
      ctx.clearRect(0, 0, W, H)
      drawBunker()
      s.tick++

      if (!s.gameOver) {
        s.hackerX += s.hackerSpeed
        if (s.hackerX >= s.vaultX - 95) {
          advanceTask(false)
          s.hackerX = 100
        }
      }

      // Particles
      s.particles = s.particles.filter(p => p.life > 0)
      s.particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.1; p.life -= 0.03
        ctx.globalAlpha = p.life
        ctx.fillStyle = p.color
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI*2); ctx.fill()
        ctx.globalAlpha = 1
      })

      drawVault(s.vaultX, H*0.72-10)
      drawHacker(s.hackerX, H*0.72-5)
      drawBreachBar()
      drawHUD()
      drawWordBox()
      ctx.restore()

      animRef.current = requestAnimationFrame(loop)
    }

    loop()
    inputRef.current?.focus()
    return () => cancelAnimationFrame(animRef.current)
  }, [])

  const handleKey = (e) => {
    const s = stateRef.current
    if (s.gameOver || e.key.length !== 1) return
    const expected = s.currentWord[s.typed.length]
    if (e.key === expected) {
      s.typed += e.key
      setUi(u => ({ ...u, typed: s.typed }))
      if (s.typed === s.currentWord) {
        s._advance(true)
      }
    } else {
      // Wrong key — hacker lurches forward
      s.hackerX += 18
      s.screenShake = 3
    }
  }

  const handleFinish = async () => {
    const s = stateRef.current
    const finalScore = Math.min(100, Math.round((s.wordsCompleted / s.totalTasks) * 100))
    const timeTaken = (Date.now() - s.startTime) / 1000
    updateScore('password', finalScore)
    updateBehavior({ passwordScore: finalScore, avgResponseTime: timeTaken })
    try { await submitPassword(sessionId, finalScore, timeTaken) } catch (e) {}
    navigate('/inbox')
  }

  return (
    <div style={{ minHeight: '100vh', background: '#050709', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 16px', fontFamily: "'Space Mono', monospace" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap');`}</style>

      {/* HUD bar */}
      <div style={{ width: '100%', maxWidth: 820, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div style={{ color: '#4ade80', fontSize: 11, letterSpacing: 3 }}>VAULT ROOM — CLASSIFIED</div>
        <div style={{ display: 'flex', gap: 20, fontSize: 11, color: '#4b5563' }}>
          <span>OPERATIVE: <span style={{ color: '#94a3b8' }}>{playerName || 'AGENT'}</span></span>
          <span>SCORE: <span style={{ color: '#4ade80' }}>{ui.score}</span></span>
          <span>PHASE: <span style={{ color: '#a855f7' }}>{ui.phase}/3</span></span>
        </div>
      </div>

      {/* Canvas */}
      <div style={{ width: '100%', maxWidth: 820, position: 'relative', borderRadius: 12, overflow: 'hidden', border: '1px solid #1a2233' }}>
        <canvas ref={canvasRef} style={{ width: '100%', height: 480, display: 'block' }} />

        {/* Phase transition banner */}
        {ui.task === 5 && ui.phase === 2 && (
          <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translateX(-50%)', background: '#0d0020', border: '1px solid #a855f7', borderRadius: 12, padding: '16px 32px', textAlign: 'center', animation: 'fadeIn 0.5s ease', zIndex: 10 }}>
            <div style={{ color: '#a855f7', fontSize: 18, fontWeight: 700, letterSpacing: 3 }}>PHASE 2 INITIATED</div>
            <div style={{ color: '#6b7280', fontSize: 11, marginTop: 4 }}>THREAT LEVEL ELEVATED — HARDER WORDS</div>
          </div>
        )}

        {/* Game over overlay */}
        {ui.status !== 'playing' && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(5,7,9,0.92)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ textAlign: 'center', maxWidth: 420 }}>
              <div style={{ fontSize: 48, marginBottom: 8 }}>{ui.status === 'won' ? '🔐' : '💥'}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: ui.status === 'won' ? '#4ade80' : '#ef4444', letterSpacing: 3, marginBottom: 4 }}>
                {ui.status === 'won' ? 'VAULT SECURED' : 'VAULT BREACHED'}
              </div>
              <div style={{ color: '#4b5563', fontSize: 11, marginBottom: 20 }}>FINAL SCORE: <span style={{ color: '#94a3b8' }}>{ui.score} PTS</span></div>

              {/* Badges */}
              {ui.badges.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ color: '#374151', fontSize: 9, letterSpacing: 3, marginBottom: 10 }}>BADGES EARNED</div>
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                    {ui.badges.map(bid => {
                      const b = BADGES.find(x => x.id === bid)
                      return (
                        <div key={bid} style={{ background: `${b.color}15`, border: `1px solid ${b.color}44`, borderRadius: 10, padding: '10px 14px', textAlign: 'center', minWidth: 110 }}>
                          <div style={{ fontSize: 22 }}>{b.icon}</div>
                          <div style={{ fontSize: 10, color: b.color, fontWeight: 700, marginTop: 4, letterSpacing: 1 }}>{b.label}</div>
                          <div style={{ fontSize: 9, color: '#4b5563', marginTop: 2 }}>{b.desc}</div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                <button onClick={handleFinish} style={{ background: ui.status === 'won' ? '#4ade80' : '#ef4444', color: '#030712', border: 'none', padding: '12px 28px', borderRadius: 8, fontWeight: 700, cursor: 'pointer', fontSize: 13, fontFamily: "'Space Mono', monospace", letterSpacing: 1 }}>
                  {ui.status === 'won' ? 'NEXT MODULE →' : 'CONTINUE →'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <input ref={inputRef} onKeyDown={handleKey} style={{ opacity: 0, position: 'absolute', pointerEvents: 'none' }} autoFocus readOnly />
      <div style={{ color: '#1f2937', fontSize: 10, marginTop: 10, letterSpacing: 2 }}>TYPE THE WORD — CLICK CANVAS FIRST IF KEYS DON'T RESPOND</div>
    </div>
  )
}