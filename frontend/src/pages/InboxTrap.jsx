import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { submitPhishing } from '../api/gameApi'

const EMAIL_POOL = [
  { from: 'hr@ciphercorp.com',           subject: 'Your onboarding pack is ready',          isPhishing: false, tip: 'Legit company domain' },
  { from: 'security@paypa1-alert.com',   subject: 'URGENT: Account suspended!',             isPhishing: true,  tip: 'paypa1 ≠ paypal' },
  { from: 'it@ciphercorp.com',           subject: 'Maintenance window Saturday 2am',         isPhishing: false, tip: 'Real IT team' },
  { from: 'noreply@micros0ft-login.net', subject: 'Suspicious sign-in detected',            isPhishing: true,  tip: 'micros0ft is fake' },
  { from: 'ceo@ciphercorp-mail.co',      subject: 'Buy gift cards urgently please',         isPhishing: true,  tip: 'CEO fraud' },
  { from: 'newsletter@linkedin.com',     subject: '3 new connection requests',               isPhishing: false, tip: 'Real LinkedIn' },
  { from: 'support@amaz0n-verify.com',   subject: 'Your order is on hold',                  isPhishing: true,  tip: 'amaz0n is fake' },
  { from: 'payroll@ciphercorp.com',      subject: 'Payslip for this month attached',        isPhishing: false, tip: 'Real HR domain' },
  { from: 'alerts@bankofamerica.com',    subject: 'Confirm your identity now',               isPhishing: true,  tip: 'Banks never email like this' },
  { from: 'admin@ciphercorp.com',        subject: 'All-hands meeting moved to Thursday',    isPhishing: false, tip: 'Real company admin' },
]

export default function InboxTrap() {
  const canvasRef    = useRef(null)
  const stateRef     = useRef({
    hackerDist: 600, lives: 3, score: 0, caught: 0, missed: 0,
    emails: [], nextEmailIn: 120, tick: 0,
    gameOver: false, won: false, screenRed: 0,
    emailPool: [...EMAIL_POOL].sort(() => Math.random() - 0.5),
    poolIdx: 0, totalEmails: 0, maxEmails: 12,
  })
  const animRef      = useRef(null)
  const [ui, setUi]  = useState({ lives: 3, score: 0, phase: 'playing', activeEmail: null })
  const [activeEmail, setActiveEmail] = useState(null)
  const startTime    = useRef(Date.now())
  const { updateScore, updateBehavior, sessionId } = useGameStore()
  const navigate     = useNavigate()

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx    = canvas.getContext('2d')
    const W = canvas.width  = canvas.offsetWidth
    const H = canvas.height = 460
    const s = stateRef.current

    const spawnEmail = () => {
      if (s.activeEmail || s.gameOver) return
      const e = s.emailPool[s.poolIdx % s.emailPool.length]
      s.poolIdx++
      s.totalEmails++
      s.activeEmail = { ...e, timer: 200, id: Date.now() }
      setActiveEmail({ ...s.activeEmail })
    }

    const drawCorridor = () => {
      // Dark office corridor perspective
      ctx.fillStyle = '#050810'
      ctx.fillRect(0, 0, W, H)

      // Floor perspective lines
      const vp = { x: W / 2, y: H * 0.45 }
      const floorPoints = [[0, H], [W, H], [W * 0.75, vp.y], [W * 0.25, vp.y]]
      ctx.fillStyle = '#0a0f1a'
      ctx.beginPath()
      ctx.moveTo(floorPoints[0][0], floorPoints[0][1])
      floorPoints.forEach(p => ctx.lineTo(p[0], p[1]))
      ctx.closePath()
      ctx.fill()

      // Floor tiles
      ctx.strokeStyle = '#111827'
      ctx.lineWidth = 1
      for (let i = 1; i < 6; i++) {
        const t = i / 6
        const y = vp.y + (H - vp.y) * t
        const xl = vp.x - (vp.x) * (1 - (1 - t) * 0.3)
        const xr = vp.x + (W - vp.x) * (1 - (1 - t) * 0.3)
        ctx.beginPath()
        ctx.moveTo(xl, y)
        ctx.lineTo(xr, y)
        ctx.stroke()
      }

      // Ceiling
      ctx.fillStyle = '#070b14'
      ctx.fillRect(0, 0, W, H * 0.45)

      // Walls
      ctx.fillStyle = '#0d1424'
      ctx.fillRect(0, 0, W * 0.25, H)
      ctx.fillRect(W * 0.75, 0, W * 0.25, H)

      // Wall lines (perspective)
      ctx.strokeStyle = '#1a2744'
      ctx.lineWidth = 1
      for (let i = 0; i < 4; i++) {
        const y = H * 0.1 + i * H * 0.15
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(W * 0.25, vp.y + (y - 0) * 0.1)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(W, y)
        ctx.lineTo(W * 0.75, vp.y + (y - 0) * 0.1)
        ctx.stroke()
      }

      // Ceiling lights
      for (let i = 0; i < 3; i++) {
        const lx = W * (0.3 + i * 0.2)
        ctx.fillStyle = '#fbbf2408'
        ctx.beginPath()
        ctx.ellipse(lx, H * 0.43, 30, 8, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#fbbf2433'
        ctx.fillRect(lx - 4, H * 0.38, 8, 6)
      }

      // Red screen flash when life lost
      if (s.screenRed > 0) {
        ctx.fillStyle = `rgba(220,0,0,${s.screenRed * 0.4})`
        ctx.fillRect(0, 0, W, H)
        s.screenRed -= 0.04
      }
    }

    const drawHacker = () => {
      const dist = s.hackerDist
      const scale = Math.max(0.1, Math.min(1.5, 600 / dist))
      const cx = W / 2
      const cy = H * 0.45
      const size = 60 * scale
      const groundY = cy + 20 * scale

      if (dist < 50) return // too close, skip

      ctx.save()
      ctx.globalAlpha = Math.min(1, scale * 0.8 + 0.2)

      // Shadow
      ctx.fillStyle = 'rgba(239,68,68,0.15)'
      ctx.beginPath()
      ctx.ellipse(cx, groundY + size * 0.6, size * 0.5, size * 0.1, 0, 0, Math.PI * 2)
      ctx.fill()

      // Body
      ctx.fillStyle = '#0a0a1a'
      ctx.strokeStyle = dist < 150 ? '#ef4444' : '#7f1d1d'
      ctx.lineWidth = 1.5 * scale
      ctx.beginPath()
      ctx.roundRect(cx - size * 0.35, groundY - size, size * 0.7, size, 4)
      ctx.fill()
      ctx.stroke()

      // Head
      ctx.fillStyle = '#050510'
      ctx.beginPath()
      ctx.arc(cx, groundY - size - size * 0.3, size * 0.3, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      // Glowing eyes
      const eyeGlow = 0.6 + 0.4 * Math.sin(Date.now() / 400)
      ctx.fillStyle = `rgba(239,68,68,${eyeGlow})`
      ctx.shadowBlur = 8 * scale
      ctx.shadowColor = '#ef4444'
      ctx.beginPath()
      ctx.arc(cx - size * 0.1, groundY - size - size * 0.32, size * 0.06, 0, Math.PI * 2)
      ctx.arc(cx + size * 0.1, groundY - size - size * 0.32, size * 0.06, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0

      // Walking legs
      const legSwing = Math.sin(Date.now() / 200) * size * 0.2
      ctx.strokeStyle = '#0a0a1a'
      ctx.lineWidth = size * 0.12
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(cx - size * 0.15, groundY)
      ctx.lineTo(cx - size * 0.15 - legSwing, groundY + size * 0.4)
      ctx.moveTo(cx + size * 0.15, groundY)
      ctx.lineTo(cx + size * 0.15 + legSwing, groundY + size * 0.4)
      ctx.stroke()

      ctx.globalAlpha = 1
      ctx.restore()

      // Distance warning
      if (dist < 200) {
        ctx.fillStyle = `rgba(239,68,68,${(200 - dist) / 400})`
        ctx.font = `bold ${Math.round(11 + (200 - dist) / 20)}px monospace`
        ctx.textAlign = 'center'
        ctx.fillText('⚠ INTRUDER APPROACHING', W / 2, H - 20)
        ctx.textAlign = 'left'
      }
    }

    const drawHUD = () => {
      // Lives
      ctx.font = '20px monospace'
      ctx.textAlign = 'left'
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < s.lives ? '#ef4444' : '#374151'
        ctx.fillText('♥', 16 + i * 28, 30)
      }
      // Score
      ctx.font = '12px monospace'
      ctx.fillStyle = '#6b7280'
      ctx.fillText(`CAUGHT: ${s.caught}  MISSED: ${s.missed}`, 16, H - 14)

      // Progress
      const prog = s.totalEmails / s.maxEmails
      ctx.fillStyle = '#1f2937'
      ctx.beginPath()
      ctx.roundRect(W - 140, 16, 120, 8, 4)
      ctx.fill()
      ctx.fillStyle = '#7c3aed'
      ctx.beginPath()
      ctx.roundRect(W - 140, 16, 120 * prog, 8, 4)
      ctx.fill()
      ctx.fillStyle = '#6b7280'
      ctx.font = '10px monospace'
      ctx.textAlign = 'right'
      ctx.fillText(`${s.totalEmails}/${s.maxEmails} emails`, W - 14, 14)
      ctx.textAlign = 'left'
    }

    const loop = () => {
      ctx.clearRect(0, 0, W, H)
      const s = stateRef.current

      drawCorridor()
      drawHacker()
      drawHUD()

      if (!s.gameOver) {
        s.tick++

        // Hacker moves closer over time and when emails missed
        s.hackerDist = Math.max(30, s.hackerDist - 0.3)

        // Spawn email
        if (!s.activeEmail && s.tick % 140 === 0 && s.totalEmails < s.maxEmails) {
          spawnEmail()
        }

        // Email timer countdown
        if (s.activeEmail) {
          s.activeEmail.timer -= 1
          if (s.activeEmail.timer <= 0) {
            // Time's up — counts as missed if phishing
            if (s.activeEmail.isPhishing) {
              s.missed++
              s.lives = Math.max(0, s.lives - 1)
              s.hackerDist = Math.max(30, s.hackerDist - 80)
              s.screenRed = 1
              setUi(u => ({ ...u, lives: s.lives }))
            }
            s.activeEmail = null
            setActiveEmail(null)
          }
        }

        // Check win/lose
        if (s.lives <= 0) {
          s.gameOver = true
          setUi(u => ({ ...u, phase: 'lost' }))
        } else if (s.totalEmails >= s.maxEmails && !s.activeEmail) {
          s.gameOver = true
          setUi(u => ({ ...u, phase: 'won' }))
        }
      }

      animRef.current = requestAnimationFrame(loop)
    }

    loop()
    return () => cancelAnimationFrame(animRef.current)
  }, [])

  const handleDecision = useCallback((choice) => {
    const s = stateRef.current
    if (!s.activeEmail || s.gameOver) return
    const email = s.activeEmail

    if (email.isPhishing && choice === 'phishing') {
      // Correct — push hacker back
      s.caught++
      s.score += 20
      s.hackerDist = Math.min(600, s.hackerDist + 120)
    } else if (email.isPhishing && choice === 'safe') {
      // Missed phishing
      s.missed++
      s.lives = Math.max(0, s.lives - 1)
      s.hackerDist = Math.max(30, s.hackerDist - 100)
      s.screenRed = 1
      setUi(u => ({ ...u, lives: s.lives }))
    } else if (!email.isPhishing && choice === 'phishing') {
      // False alarm — minor penalty
      s.score = Math.max(0, s.score - 5)
    } else {
      // Correct safe
      s.score += 5
    }

    s.activeEmail = null
    setActiveEmail(null)
    setUi(u => ({ ...u, score: s.score }))
  }, [])

  const handleFinish = async () => {
    const s = stateRef.current
    const finalScore = Math.min(100, Math.round((s.caught / Math.max(1, s.caught + s.missed)) * 100))
    const timeTaken = (Date.now() - startTime.current) / 1000
    updateScore('phishing', finalScore)
    updateBehavior({ phishingCaught: s.caught, phishingMissed: s.missed, avgResponseTime: timeTaken })
    try { await submitPhishing(sessionId, finalScore, s.caught, s.missed) } catch (e) {}
    navigate('/evidence')
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center py-6 px-4">
      <div className="w-full max-w-3xl flex justify-between items-center mb-3">
        <span className="text-purple-400 text-xs uppercase tracking-widest">Module 2 — Inbox Trap</span>
        <span className="text-gray-400 text-xs">Score: <span className="text-purple-400 font-bold">{ui.score}</span></span>
      </div>

      <div className="w-full max-w-3xl relative rounded-2xl overflow-hidden border border-gray-700">
        <canvas ref={canvasRef} className="w-full" style={{ height: 460, display: 'block' }} />

        {/* Email popup */}
        {activeEmail && ui.phase === 'playing' && (
          <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-full max-w-md px-4">
            <div className="bg-gray-900 border border-purple-700 rounded-2xl p-4 shadow-2xl"
              style={{ animation: 'slideUp 0.3s ease' }}>
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1 mr-3">
                  <p className="text-xs text-gray-400 mb-0.5">
                    From: <span className="font-mono text-gray-200 text-xs">{activeEmail.from}</span>
                  </p>
                  <p className="text-sm font-bold text-white">{activeEmail.subject}</p>
                </div>
                {/* Timer ring */}
                <div className="shrink-0 w-10 h-10 relative">
                  <svg width="40" height="40" viewBox="0 0 40 40">
                    <circle cx="20" cy="20" r="16" fill="none" stroke="#374151" strokeWidth="3"/>
                    <circle cx="20" cy="20" r="16" fill="none" stroke="#7c3aed" strokeWidth="3"
                      strokeDasharray={`${(activeEmail.timer / 200) * 100} 100`}
                      strokeLinecap="round" transform="rotate(-90 20 20)"/>
                  </svg>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => handleDecision('safe')}
                  className="flex-1 bg-teal-600 hover:bg-teal-500 text-white font-bold py-2.5 rounded-xl transition-all text-sm">
                  Safe
                </button>
                <button onClick={() => handleDecision('phishing')}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2.5 rounded-xl transition-all text-sm">
                  Phishing!
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game over overlays */}
        {ui.phase === 'lost' && (
          <div className="absolute inset-0 bg-black bg-opacity-85 flex flex-col items-center justify-center">
            <p className="text-6xl mb-3">🚨</p>
            <h2 className="text-3xl font-bold text-red-400 mb-2">Building Breached!</h2>
            <p className="text-gray-300 mb-1">Caught: {stateRef.current.caught} | Missed: {stateRef.current.missed}</p>
            <button onClick={handleFinish} className="mt-4 bg-red-600 hover:bg-red-500 text-white font-bold px-8 py-3 rounded-xl">
              Continue
            </button>
          </div>
        )}
        {ui.phase === 'won' && (
          <div className="absolute inset-0 bg-black bg-opacity-85 flex flex-col items-center justify-center">
            <p className="text-6xl mb-3">🛡️</p>
            <h2 className="text-3xl font-bold text-purple-400 mb-2">Building Secured!</h2>
            <p className="text-gray-300 mb-1">Caught: {stateRef.current.caught} | Missed: {stateRef.current.missed}</p>
            <button onClick={handleFinish} className="mt-4 bg-purple-600 hover:bg-purple-500 text-white font-bold px-8 py-3 rounded-xl">
              Next Module →
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}</style>
      <p className="text-gray-500 text-xs mt-3">
        Identify phishing emails before the intruder reaches you — each miss brings them closer
      </p>
    </div>
  )
}