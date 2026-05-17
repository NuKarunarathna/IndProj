import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { submitFiles } from '../api/gameApi'

const FILE_POOL = [
  { name: 'Q4_Financials.xlsx',    sensitivity: 'Confidential', correctBin: 'lock',  icon: '📊' },
  { name: 'MeetingNotes.docx',     sensitivity: 'Internal',     correctBin: 'share', icon: '📄' },
  { name: 'CustomerData.csv',      sensitivity: 'Restricted',   correctBin: 'shred', icon: '📋' },
  { name: 'PartyInvite.pdf',       sensitivity: 'Public',       correctBin: 'share', icon: '📕' },
  { name: 'ServerKeys.txt',        sensitivity: 'Top Secret',   correctBin: 'shred', icon: '🔑' },
  { name: 'TeamPhoto.jpg',         sensitivity: 'Public',       correctBin: 'share', icon: '🖼️' },
  { name: 'HRRecords.xlsx',        sensitivity: 'Restricted',   correctBin: 'lock',  icon: '📊' },
  { name: 'ProductRoadmap.pptx',   sensitivity: 'Confidential', correctBin: 'lock',  icon: '📑' },
  { name: 'ApiSecrets.env',        sensitivity: 'Top Secret',   correctBin: 'shred', icon: '⚙️' },
  { name: 'Newsletter.pdf',        sensitivity: 'Public',       correctBin: 'share', icon: '📰' },
]

const BINS = [
  { id: 'share', label: 'Share',    color: '#2dd4bf', bg: '#042f2e', x: 60,  desc: 'Safe to send' },
  { id: 'lock',  label: 'Lock',     color: '#60a5fa', bg: '#1e3a5f', x: 260, desc: 'Keep secure' },
  { id: 'shred', label: 'Shred',    color: '#f87171', bg: '#450a0a', x: 460, desc: 'Destroy it' },
]

const SENS_COLOR = {
  'Public':       '#4ade80',
  'Internal':     '#60a5fa',
  'Confidential': '#fb923c',
  'Restricted':   '#f87171',
  'Top Secret':   '#c084fc',
}

export default function EvidenceBoard() {
  const canvasRef   = useRef(null)
  const stateRef    = useRef({
    files: [], score: 0, correct: 0, wrong: 0,
    combo: 0, particles: [], tick: 0,
    gameOver: false, totalFiles: 0, maxFiles: 10,
    pool: [...FILE_POOL].sort(() => Math.random() - 0.5),
    poolIdx: 0, spawnTimer: 80, speed: 1.2,
    feedback: null,
  })
  const animRef     = useRef(null)
  const dragRef     = useRef(null)
  const canvasPos   = useRef({ x: 0, y: 0 })
  const [ui, setUi] = useState({ score: 0, combo: 0, phase: 'playing' })
  const { updateScore, updateBehavior, sessionId } = useGameStore()
  const navigate    = useNavigate()
  const startTime   = useRef(Date.now())

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx    = canvas.getContext('2d')
    const W = canvas.width  = canvas.offsetWidth
    const H = canvas.height = 520
    const s = stateRef.current
    const rect = canvas.getBoundingClientRect()
    canvasPos.current = { x: rect.left, y: rect.top }

    const spawnFile = () => {
      if (s.totalFiles >= s.maxFiles) return
      const template = s.pool[s.poolIdx % s.pool.length]
      s.poolIdx++
      s.totalFiles++
      s.files.push({
        ...template,
        id: Date.now() + Math.random(),
        x: 100 + Math.random() * (W - 200),
        y: -80,
        vy: s.speed,
        dragging: false,
        ox: 0, oy: 0,
        alpha: 1,
        rotation: (Math.random() - 0.5) * 0.3,
      })
    }

    const addParticles = (x, y, color, n = 10) => {
      for (let i = 0; i < n; i++) {
        s.particles.push({
          x, y,
          vx: (Math.random() - 0.5) * 8,
          vy: (Math.random() - 0.5) * 8 - 3,
          life: 1, color,
          size: 2 + Math.random() * 5,
        })
      }
    }

    const drawBackground = () => {
      ctx.fillStyle = '#050810'
      ctx.fillRect(0, 0, W, H)
      // Grid
      ctx.strokeStyle = '#0d1424'
      ctx.lineWidth = 1
      for (let x = 0; x < W; x += 50) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke()
      }
      for (let y = 0; y < H; y += 50) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke()
      }
      // Title area
      ctx.fillStyle = '#0a0f1a'
      ctx.fillRect(0, 0, W, 55)
      ctx.strokeStyle = '#f97316'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(0, 55); ctx.lineTo(W, 55); ctx.stroke()
      ctx.fillStyle = '#f97316'
      ctx.font = 'bold 14px monospace'
      ctx.textAlign = 'center'
      ctx.fillText('EVIDENCE BOARD — CLASSIFY INCOMING FILES', W / 2, 34)
      ctx.textAlign = 'left'
    }

    const drawBins = () => {
      BINS.forEach(bin => {
        const bw = 150, bh = 80
        const by = H - bh - 10
        // Hover glow if file near
        const near = s.files.some(f => f.dragging &&
          Math.abs((f.x) - (bin.x + bw / 2)) < 90 &&
          Math.abs((f.y) - by) < 100)

        ctx.fillStyle = near ? bin.bg + 'cc' : bin.bg + '88'
        ctx.strokeStyle = bin.color
        ctx.lineWidth = near ? 3 : 1.5
        if (near) { ctx.shadowBlur = 15; ctx.shadowColor = bin.color }
        ctx.beginPath()
        ctx.roundRect(bin.x, by, bw, bh, 12)
        ctx.fill()
        ctx.stroke()
        ctx.shadowBlur = 0

        // Bin icon
        ctx.fillStyle = bin.color
        ctx.font = 'bold 20px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(
          bin.id === 'share' ? '→' : bin.id === 'lock' ? '🔒' : '✂',
          bin.x + bw / 2, by + 35
        )
        ctx.font = 'bold 13px monospace'
        ctx.fillText(bin.label, bin.x + bw / 2, by + 56)
        ctx.font = '10px monospace'
        ctx.fillStyle = bin.color + 'aa'
        ctx.fillText(bin.desc, bin.x + bw / 2, by + 72)
        ctx.textAlign = 'left'
      })
    }

    const drawFile = (file) => {
      ctx.save()
      ctx.translate(file.x, file.y)
      ctx.rotate(file.dragging ? 0 : file.rotation)
      ctx.globalAlpha = file.alpha

      const fw = 140, fh = 80
      ctx.fillStyle = file.dragging ? '#1e293b' : '#0f172a'
      ctx.strokeStyle = SENS_COLOR[file.sensitivity]
      ctx.lineWidth = file.dragging ? 2.5 : 1.5
      if (file.dragging) {
        ctx.shadowBlur = 20
        ctx.shadowColor = SENS_COLOR[file.sensitivity]
      }
      ctx.beginPath()
      ctx.roundRect(-fw / 2, -fh / 2, fw, fh, 8)
      ctx.fill()
      ctx.stroke()
      ctx.shadowBlur = 0

      // File icon
      ctx.font = '22px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(file.icon, 0, -fh / 2 + 28)

      // File name
      ctx.font = '10px monospace'
      ctx.fillStyle = '#e2e8f0'
      const shortName = file.name.length > 18 ? file.name.slice(0, 16) + '…' : file.name
      ctx.fillText(shortName, 0, fh / 2 - 28)

      // Sensitivity badge
      ctx.fillStyle = SENS_COLOR[file.sensitivity] + '33'
      ctx.beginPath()
      ctx.roundRect(-45, fh / 2 - 22, 90, 16, 4)
      ctx.fill()
      ctx.fillStyle = SENS_COLOR[file.sensitivity]
      ctx.font = 'bold 9px monospace'
      ctx.fillText(file.sensitivity.toUpperCase(), 0, fh / 2 - 11)
      ctx.textAlign = 'left'

      ctx.globalAlpha = 1
      ctx.restore()
    }

    const drawHUD = () => {
      ctx.fillStyle = '#6b7280'
      ctx.font = '12px monospace'
      ctx.fillText(`SCORE: ${s.score}`, 16, 34)
      if (s.combo > 1) {
        ctx.fillStyle = '#fbbf24'
        ctx.font = `bold ${12 + s.combo}px monospace`
        ctx.fillText(`x${s.combo} COMBO!`, W - 120, 34)
      }
      // Progress
      ctx.fillStyle = '#1f2937'
      ctx.beginPath()
      ctx.roundRect(W / 2 - 80, 14, 160, 8, 4)
      ctx.fill()
      ctx.fillStyle = '#f97316'
      ctx.beginPath()
      ctx.roundRect(W / 2 - 80, 14, 160 * (s.totalFiles / s.maxFiles), 8, 4)
      ctx.fill()

      // Feedback popup
      if (s.feedback) {
        s.feedback.life -= 0.02
        if (s.feedback.life <= 0) { s.feedback = null; return }
        ctx.globalAlpha = s.feedback.life
        ctx.font = `bold 22px monospace`
        ctx.fillStyle = s.feedback.color
        ctx.textAlign = 'center'
        ctx.fillText(s.feedback.text, W / 2, H / 2 - 20)
        ctx.textAlign = 'left'
        ctx.globalAlpha = 1
      }
    }

    const checkBinDrop = (file) => {
      BINS.forEach(bin => {
        const bw = 150, bh = 80, by = H - bh - 10
        if (
          file.x > bin.x && file.x < bin.x + bw &&
          file.y > by - 40 && file.y < by + bh
        ) {
          const correct = file.correctBin === bin.id
          if (correct) {
            s.score += 10 * Math.max(1, s.combo)
            s.correct++
            s.combo++
            addParticles(file.x, file.y, bin.color, 12)
            s.feedback = { text: s.combo > 2 ? `COMBO x${s.combo}! +${10 * s.combo}` : 'CORRECT! +10', color: '#4ade80', life: 1 }
          } else {
            s.score = Math.max(0, s.score - 5)
            s.wrong++
            s.combo = 0
            addParticles(file.x, file.y, '#ef4444', 8)
            s.feedback = { text: `WRONG BIN! -5`, color: '#ef4444', life: 1 }
          }
          // Remove file
          s.files = s.files.filter(f => f.id !== file.id)
          setUi(u => ({ ...u, score: s.score, combo: s.combo }))
        }
      })
    }

    const loop = () => {
      ctx.clearRect(0, 0, W, H)
      drawBackground()

      const s = stateRef.current
      if (!s.gameOver) {
        s.tick++

        // Spawn files
        if (s.tick % s.spawnTimer === 0 && s.totalFiles < s.maxFiles) {
          spawnFile()
          // Speed up every 3 files
          if (s.totalFiles % 3 === 0) {
            s.speed = Math.min(3.5, s.speed + 0.3)
            s.spawnTimer = Math.max(50, s.spawnTimer - 8)
          }
        }

        // Move files
        s.files.forEach(file => {
          if (!file.dragging) {
            file.y += file.vy
            // File hit bottom without being sorted = wrong
            if (file.y > H + 50) {
              s.wrong++
              s.combo = 0
              s.feedback = { text: 'FILE MISSED! -5', color: '#ef4444', life: 1 }
              s.score = Math.max(0, s.score - 5)
              s.files = s.files.filter(f => f.id !== file.id)
              setUi(u => ({ ...u, score: s.score, combo: 0 }))
            }
          }
        })

        // Check win
        if (s.totalFiles >= s.maxFiles && s.files.filter(f => !f.dragging).length === 0) {
          s.gameOver = true
          setUi(u => ({ ...u, phase: 'won' }))
        }
      }

      // Particles
      s.particles = s.particles.filter(p => p.life > 0)
      s.particles.forEach(p => {
        p.x += p.vx; p.y += p.vy
        p.vy += 0.15
        p.life -= 0.03
        ctx.globalAlpha = p.life
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      })

      drawBins()
      s.files.forEach(f => drawFile(f))
      drawHUD()

      animRef.current = requestAnimationFrame(loop)
    }

    loop()
    return () => cancelAnimationFrame(animRef.current)
  }, [])

  // Mouse/touch drag handlers
  const getPos = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top)  * scaleY,
    }
  }

  const handleMouseDown = useCallback((e) => {
    const { x, y } = getPos(e)
    const s = stateRef.current
    const file = [...s.files].reverse().find(f =>
      Math.abs(f.x - x) < 70 && Math.abs(f.y - y) < 40
    )
    if (file) {
      file.dragging = true
      dragRef.current = { file, ox: x - file.x, oy: y - file.y }
    }
  }, [])

  const handleMouseMove = useCallback((e) => {
    if (!dragRef.current) return
    const { x, y } = getPos(e)
    dragRef.current.file.x = x - dragRef.current.ox
    dragRef.current.file.y = y - dragRef.current.oy
  }, [])

  const handleMouseUp = useCallback((e) => {
    if (!dragRef.current) return
    const file = dragRef.current.file
    file.dragging = false
    const s = stateRef.current
    // Check if dropped in a bin
    const { x, y } = getPos(e)
    file.x = x - dragRef.current.ox
    file.y = y - dragRef.current.oy
    checkBinDrop_ref.current(file)
    dragRef.current = null
  }, [])

  const checkBinDrop_ref = useRef(null)
  useEffect(() => {
    checkBinDrop_ref.current = (file) => {
      const s = stateRef.current
      const H = canvasRef.current?.height || 520
      BINS.forEach(bin => {
        const bw = 150, bh = 80, by = H - bh - 10
        if (file.x > bin.x && file.x < bin.x + bw && file.y > by - 40) {
          const correct = file.correctBin === bin.id
          if (correct) {
            s.score += 10 * Math.max(1, s.combo)
            s.correct++
            s.combo++
            s.feedback = { text: s.combo > 2 ? `COMBO x${s.combo}!` : 'CORRECT! +10', color: '#4ade80', life: 1 }
          } else {
            s.score = Math.max(0, s.score - 5)
            s.wrong++
            s.combo = 0
            s.feedback = { text: 'WRONG BIN! -5', color: '#ef4444', life: 1 }
          }
          s.files = s.files.filter(f => f.id !== file.id)
          setUi(u => ({ ...u, score: s.score, combo: s.combo }))
        }
      })
    }
  })

  const handleFinish = async () => {
    const s = stateRef.current
    const finalScore = Math.min(100, Math.round((s.correct / Math.max(1, s.correct + s.wrong)) * 100))
    updateScore('fileHandling', finalScore)
    updateBehavior({ fileCorrect: s.correct, fileWrong: s.wrong })
    try { await submitFiles(sessionId, finalScore, s.correct, s.wrong) } catch (e) {}
    navigate('/report')
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center py-6 px-4">
      <div className="w-full max-w-3xl flex justify-between items-center mb-3">
        <span className="text-orange-400 text-xs uppercase tracking-widest">Module 3 — Evidence Board</span>
        <span className="text-gray-400 text-xs">
          Score: <span className="text-orange-400 font-bold">{ui.score}</span>
          {ui.combo > 1 && <span className="text-yellow-400 font-bold ml-2">x{ui.combo} COMBO</span>}
        </span>
      </div>

      <div className="w-full max-w-3xl relative rounded-2xl overflow-hidden border border-gray-700 select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleMouseDown}
        onTouchMove={handleMouseMove}
        onTouchEnd={handleMouseUp}>
        <canvas ref={canvasRef} className="w-full" style={{ height: 520, display: 'block', cursor: 'grab' }} />

        {ui.phase === 'won' && (
          <div className="absolute inset-0 bg-black bg-opacity-85 flex flex-col items-center justify-center">
            <p className="text-6xl mb-3">🗄️</p>
            <h2 className="text-3xl font-bold text-orange-400 mb-2">Files Classified!</h2>
            <p className="text-gray-300 mb-1">
              Correct: {stateRef.current.correct} | Wrong: {stateRef.current.wrong}
            </p>
            <p className="text-gray-300 mb-4">Score: {ui.score}</p>
            <button onClick={handleFinish}
              className="bg-orange-500 hover:bg-orange-400 text-gray-950 font-bold px-8 py-3 rounded-xl">
              See Report Card →
            </button>
          </div>
        )}
      </div>

      <p className="text-gray-500 text-xs mt-3">
        Drag files into the correct bin — Share, Lock, or Shred — before they fall!
      </p>
    </div>
  )
}