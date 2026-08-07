import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { playtestLogin } from '../api/gameApi'

export default function PlaytestLogin() {

  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { setSessionId, startPlaytest } = useGameStore()

  const navigate = useNavigate()

  const handleSubmit = async () => {

    if (!code.trim()) {
      setError('Please enter the access code')
      return
    }

    setLoading(true)
    setError('')

    try {

      const res = await playtestLogin(code.trim())

      startPlaytest()

      setSessionId(res.data.session_id)

      // Go directly to the first playtest game
      navigate('/playtest-inbox')

    } catch (e) {

      setError('Invalid access code. Please check and try again.')

    } finally {

      setLoading(false)

    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#080c18',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        padding: '2rem',
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');

        *{
          box-sizing:border-box;
        }

        @keyframes fadeUp{
          from{
            opacity:0;
            transform:translateY(12px);
          }
          to{
            opacity:1;
            transform:translateY(0);
          }
        }
      `}</style>

      <div
        style={{
          maxWidth:420,
          width:'100%',
          animation:'fadeUp 0.4s ease'
        }}
      >

        {/* Logo */}

        <div
          style={{
            textAlign:'center',
            marginBottom:'2rem'
          }}
        >

          <div
            style={{
              width:64,
              height:64,
              borderRadius:16,
              margin:'0 auto 16px',
              background:'rgba(124,58,237,0.15)',
              border:'0.5px solid rgba(124,58,237,0.3)',
              display:'flex',
              alignItems:'center',
              justifyContent:'center',
              fontSize:30,
            }}
          >
            🔐
          </div>

          <div
            style={{
              fontFamily:'JetBrains Mono, monospace',
              fontSize:10,
              color:'#334155',
              letterSpacing:4,
              marginBottom:8,
            }}
          >
            CIPHER CITY
          </div>

          <h1
            style={{
              fontSize:22,
              fontWeight:800,
              color:'#e2e8f0',
              marginBottom:6,
            }}
          >
            Playtest Session
          </h1>

          <p
            style={{
              fontSize:12,
              color:'#475569',
              lineHeight:1.6,
            }}
          >
            Enter the access code shared with you to begin.
            <br />
            Your cyber-risk persona will be identified automatically based on your gameplay behaviour.
          </p>

        </div>

        {/* Card */}

        <div
          style={{
            background:'#0f1628',
            border:'0.5px solid #1a2744',
            borderRadius:16,
            padding:'28px 24px',
          }}
        >

          <div
            style={{
              fontSize:11,
              color:'#475569',
              marginBottom:8,
              fontFamily:'JetBrains Mono',
            }}
          >
            ACCESS CODE
          </div>

          <input
            type="text"
            value={code}
            onChange={(e)=>{
              setCode(e.target.value.toUpperCase())
              setError('')
            }}
            onKeyDown={(e)=>e.key==='Enter' && handleSubmit()}
            placeholder="e.g. CIPHER2024"
            autoFocus
            style={{
              width:'100%',
              padding:'12px 16px',
              background:'#070b14',
              border:`0.5px solid ${error ? '#ef4444' : '#1a2744'}`,
              borderRadius:10,
              color:'#e2e8f0',
              fontSize:16,
              fontFamily:'JetBrains Mono',
              letterSpacing:3,
              outline:'none',
              marginBottom:8,
            }}
          />

          {error && (
            <div
              style={{
                fontSize:12,
                color:'#ef4444',
                marginBottom:12,
              }}
            >
              {error}
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              width:'100%',
              padding:'13px',
              background:loading ? '#1a2744' : '#7c3aed',
              color:loading ? '#334155' : '#fff',
              border:'none',
              borderRadius:10,
              fontWeight:700,
              cursor:loading ? 'not-allowed' : 'pointer',
              fontSize:14,
            }}
          >
            {loading ? 'Checking...' : 'Enter →'}
          </button>

        </div>

        {/* Information */}

        <div
          style={{
            marginTop:20,
            background:'#0f1628',
            border:'0.5px solid #1a2744',
            borderRadius:12,
            padding:'14px 18px',
          }}
        >

          <div
            style={{
              fontSize:11,
              fontWeight:600,
              color:'#475569',
              marginBottom:8,
            }}
          >
            What happens next
          </div>

          {[
            '🎮 Play 3 short cybersecurity game modules',
            '📊 Your gameplay behaviour will be analysed',
            '🧠 Your cyber-risk persona will be identified automatically'
          ].map((text,index)=>(
            <div
              key={index}
              style={{
                fontSize:12,
                color:'#334155',
                marginBottom:index<2 ? 6 : 0,
                lineHeight:1.5,
              }}
            >
              {text}
            </div>
          ))}

        </div>

        <p
          style={{
            textAlign:'center',
            fontSize:10,
            color:'#1e293b',
            marginTop:16,
            fontFamily:'JetBrains Mono',
          }}
        >
          All responses are anonymous and used for academic research only
        </p>

      </div>
    </div>
  )
}