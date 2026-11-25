import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { classifyPersona } from '../api/gameApi'

const personaInfo = {
  'Security-Conscious Defender': {
    color:  'text-green-400',
    border: 'border-green-600',
    bg:     'bg-green-950',
    desc:   'Excellent security awareness. You create strong passwords, spot phishing attempts, and handle sensitive data responsibly. Keep it up!',
    training: 'Advanced Threat Awareness',
  },
  'Credential Security Risk': {
    color:  'text-blue-400',
    border: 'border-blue-600',
    bg:     'bg-blue-950',
    desc:   'You have good instincts but some gaps. With a little more practice you\'ll be a security champion.',
    training: 'Password Security 101 + Phishing Awareness',
  },
  'Phishing-Susceptible User': {
    color:  'text-red-400',
    border: 'border-red-600',
    bg:     'bg-red-950',
    desc:   'You\'re at high risk. Weak passwords and missed phishing emails are the top causes of breaches. Training is strongly recommended.',
    training: 'Full Security Bootcamp',
  },
  'File Security Risk': {
    color:  'text-orange-400',
    border: 'border-orange-600',
    bg:     'bg-orange-950',
    desc:   'Good password habits but vulnerable to social engineering. Attackers often target people exactly like you. Stay alert!',
    training: 'Phishing Awareness',
  },
  'Foundational Security Learner': {
    color:  'text-purple-400',
    border: 'border-purple-600',
    bg:     'bg-purple-950',
    desc:   'Your biggest risk is data mishandling. Sharing the wrong file with the wrong person is one of the most common breach causes.',
    training: 'Data Handling Best Practices',
  },
}

export default function ReportCard() {
  const { scores, sessionId, setPersona, playerName, token } = useGameStore()
  const [persona, setLocalPersona]   = useState(null)
  const [loading, setLoading]        = useState(true)
  const [error, setError]            = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (!token) { navigate('/'); return }
    if (!sessionId) { setLoading(false); return }
    classifyPersona(sessionId)
      .then(res => {
        setLocalPersona(res.data.persona)
        setPersona(res.data.persona)
      })
      .catch(() => setError('Could not classify persona. Make sure all 3 modules are complete.'))
      .finally(() => setLoading(false))
  }, [])

  const info = personaInfo[persona] || {}
  const avg  = Object.values(scores).filter(v => v !== null)
  const overall = avg.length ? Math.round(avg.reduce((a, b) => a + b, 0) / avg.length) : 0

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-10 flex flex-col items-center">
      <div className="w-full max-w-lg">
        <h2 className="text-3xl font-bold text-teal-400 mb-1 text-center">Mission Complete</h2>
        <p className="text-gray-400 text-center mb-8">{playerName}'s Security Report</p>

        {/* Score breakdown */}
        <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 mb-4">
          <div className="space-y-4">
            {[
              { label: 'Vault Room (Password)',    score: scores.password,    color: 'text-teal-400' },
              { label: 'Inbox Trap (Phishing)',    score: scores.phishing,    color: 'text-purple-400' },
              { label: 'Evidence Board (Files)',   score: scores.fileHandling, color: 'text-orange-400' },
            ].map(({ label, score, color }) => (
              <div key={label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-300">{label}</span>
                  <span className={`font-bold ${color}`}>{score ?? '—'}/100</span>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-2">
                  <div className={`h-2 rounded-full transition-all duration-700 ${color.replace('text-', 'bg-')}`}
                    style={{ width: `${score || 0}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-gray-700 flex justify-between items-center">
            <span className="text-gray-400">Overall score</span>
            <span className="text-4xl font-bold text-white">{overall}<span className="text-xl text-gray-500">/100</span></span>
          </div>
        </div>

        {/* Persona card */}
        {loading ? (
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 text-center">
            <p className="text-gray-400 animate-pulse">Analysing your behaviour profile...</p>
          </div>
        ) : error ? (
          <div className="bg-red-950 border border-red-700 rounded-2xl p-6 text-center">
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        ) : persona && (
          <div className={`border-2 ${info.border} ${info.bg} rounded-2xl p-6 mb-4`}>
            <p className="text-gray-400 text-xs uppercase tracking-widest mb-2">Your cyber-risk persona</p>
            <h3 className={`text-2xl font-bold mb-3 ${info.color}`}>{persona}</h3>
            <p className="text-gray-300 text-sm mb-4">{info.desc}</p>
            <div className="border-t border-gray-700 pt-3">
              <p className="text-gray-500 text-xs uppercase tracking-widest mb-1">Recommended training</p>
              <p className={`text-sm font-bold ${info.color}`}>{info.training}</p>
            </div>
          </div>
        )}

        <div className="flex gap-3">
  <button onClick={() => navigate('/training')}
    className="flex-1 bg-teal-500 hover:bg-teal-400 text-gray-950 font-bold py-3 rounded-lg transition-all">
    Start My Training
  </button>
  <button onClick={() => navigate('/dashboard')}
    className="flex-1 border border-gray-600 text-gray-300 hover:text-white font-bold py-3 rounded-lg transition-all">
    Dashboard
  </button>
</div>


      </div>
    </div>
  )
}