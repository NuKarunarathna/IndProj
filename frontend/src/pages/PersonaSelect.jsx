import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { selectPersona, startSession } from '../api/gameApi'

const PERSONAS = [
  {
    id: 'Vault Master',
    icon: '🛡️',
    color: '#2dd4bf',
    bg: 'rgba(45,212,191,0.08)',
    border: 'rgba(45,212,191,0.25)',
    desc: 'I am very security aware. I use strong unique passwords, never click suspicious links, and always handle files carefully.',
    traits: ['Strong passwords always', 'Spots phishing easily', 'Handles files correctly'],
  },
  {
    id: 'Cautious Novice',
    icon: '📘',
    color: '#60a5fa',
    bg: 'rgba(96,165,250,0.08)',
    border: 'rgba(96,165,250,0.25)',
    desc: 'I try to be careful with security but I am not always confident. I sometimes reuse passwords or am unsure about suspicious emails.',
    traits: ['Sometimes reuses passwords', 'Occasionally misses phishing', 'Generally careful with files'],
  },
  {
    id: 'Careless Clicker',
    icon: '⚠️',
    color: '#fb923c',
    bg: 'rgba(251,146,60,0.08)',
    border: 'rgba(251,146,60,0.25)',
    desc: 'I sometimes click links without checking, reuse the same passwords, and do not always follow security guidelines.',
    traits: ['Reuses passwords often', 'Clicks links without checking', 'Ignores security warnings'],
  },
  {
    id: 'Social Engineering Victim',
    icon: '🎣',
    color: '#f87171',
    bg: 'rgba(248,113,113,0.08)',
    border: 'rgba(248,113,113,0.25)',
    desc: 'I have decent technical habits and use good passwords, but I sometimes get fooled by convincing emails or urgent requests.',
    traits: ['Good password habits', 'Falls for convincing emails', 'Trusts people too easily'],
  },
  {
    id: 'Negligent Insider',
    icon: '⛔',
    color: '#c084fc',
    bg: 'rgba(192,132,252,0.08)',
    border: 'rgba(192,132,252,0.25)',
    desc: 'I sometimes share files through personal channels like WhatsApp or USB drives because it is more convenient.',
    traits: ['Shares files via WhatsApp', 'Uses personal USB for work', 'Good at spotting phishing'],
  },
]

export default function PersonaSelect() {
  const { 
    sessionId,
    setSessionId,
    playerName,
    isPlaytest
  } = useGameStore()
  const navigate = useNavigate()
  const [selected, setSelected] = useState(null)
  const [loading, setLoading]   = useState(false)
  const [step, setStep]         = useState('select') // 'select' | 'confirm'

  const handleSelect = (id) => setSelected(id)

  const handleConfirm = async () => {
    if (!selected) return
    setLoading(true)
    try {
      // Start a new session if one doesn't exist
      let sid = sessionId
      if (!sid) {
        const res = await startSession(playerName || 'playtest_user')
        sid = res.data.session_id
        setSessionId(sid)
      }
      // Save the self-selected persona
      await selectPersona(sid, selected)
      if(isPlaytest){
        navigate('/playtest-inbox')
      }
      else{
        navigate('/dashboard')
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const chosen = PERSONAS.find(p => p.id === selected)

  return (
    <div style={{
      minHeight: '100vh',
      background: '#080c18',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
      color: '#e2e8f0',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box }
        @keyframes fadeUp { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
        .persona-card { transition: all 0.15s; cursor: pointer; }
        .persona-card:hover { transform: translateX(4px); }
      `}</style>

      <div style={{ maxWidth: 640, width: '100%', animation: 'fadeUp 0.4s ease' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: '#334155', letterSpacing: 4, marginBottom: 12 }}>
            CIPHER CITY — PLAYTEST SESSION
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: '#e2e8f0', marginBottom: 10 }}>
            Before you play — who do you think you are?
          </h1>
          <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.7, maxWidth: 480, margin: '0 auto' }}>
            Read the descriptions below and select the persona that best matches
            your current cybersecurity habits. Be honest — there are no wrong answers
            and your choice will not affect how you play.
          </p>
        </div>

        {/* Persona cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
          {PERSONAS.map(p => {
            const isSelected = selected === p.id
            return (
              <div
                key={p.id}
                className="persona-card"
                onClick={() => handleSelect(p.id)}
                style={{
                  background: isSelected ? p.bg : 'rgba(15,22,40,0.8)',
                  border: `0.5px solid ${isSelected ? p.color : '#1a2744'}`,
                  borderRadius: 14,
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 16,
                  boxShadow: isSelected ? `0 0 20px ${p.bg}` : 'none',
                }}
              >
                {/* Icon */}
                <div style={{
                  width: 48, height: 48, borderRadius: 12, flexShrink: 0,
                  background: p.bg, border: `0.5px solid ${p.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
                }}>
                  {p.icon}
                </div>

                {/* Content */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: isSelected ? p.color : '#e2e8f0' }}>
                      {p.id}
                    </div>
                    {isSelected && (
                      <div style={{ fontSize: 10, background: p.color, color: '#030712', padding: '2px 8px', borderRadius: 99, fontWeight: 700, fontFamily: 'JetBrains Mono' }}>
                        SELECTED
                      </div>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.6, marginBottom: 8 }}>
                    {p.desc}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {p.traits.map(t => (
                      <span key={t} style={{
                        fontSize: 10, padding: '2px 8px', borderRadius: 99,
                        background: isSelected ? `${p.color}22` : '#0f1628',
                        color: isSelected ? p.color : '#475569',
                        border: `0.5px solid ${isSelected ? p.border : '#1a2744'}`,
                        fontFamily: 'JetBrains Mono',
                      }}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Radio circle */}
                <div style={{
                  width: 20, height: 20, borderRadius: '50%', flexShrink: 0, marginTop: 4,
                  border: `2px solid ${isSelected ? p.color : '#1a2744'}`,
                  background: isSelected ? p.color : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.15s',
                }}>
                  {isSelected && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#030712' }} />}
                </div>
              </div>
            )
          })}
        </div>

        {/* Confirm button */}
        <button
          onClick={handleConfirm}
          disabled={!selected || loading}
          style={{
            width: '100%', padding: '14px',
            background: selected ? (chosen?.color || '#7c3aed') : '#1a2744',
            color: selected ? '#030712' : '#334155',
            border: 'none', borderRadius: 12,
            fontWeight: 700, cursor: selected ? 'pointer' : 'not-allowed',
            fontSize: 14, fontFamily: "'Plus Jakarta Sans', sans-serif",
            transition: 'all 0.2s',
          }}
        >
          {loading ? 'Starting...' : selected ? `I am a ${selected} — Start the Games →` : 'Select a persona to continue'}
        </button>

        <p style={{ textAlign: 'center', fontSize: 10, color: '#1e293b', marginTop: 16, fontFamily: 'JetBrains Mono' }}>
          Your selection and gameplay data are used for academic research only and are completely anonymous.
        </p>
      </div>
    </div>
  )
}

