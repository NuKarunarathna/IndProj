import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { getMyTraining } from '../api/gameApi'

const personaColor = {
  'Vault Master':              { text: 'text-green-400',  border: 'border-green-600',  bg: 'bg-green-950' },
  'Cautious Novice':           { text: 'text-blue-400',   border: 'border-blue-600',   bg: 'bg-blue-950' },
  'Careless Clicker':          { text: 'text-red-400',    border: 'border-red-600',    bg: 'bg-red-950' },
  'Social Engineering Victim': { text: 'text-orange-400', border: 'border-orange-600', bg: 'bg-orange-950' },
  'Negligent Insider':         { text: 'text-purple-400', border: 'border-purple-600', bg: 'bg-purple-950' },
}

export default function Training() {
  const { token } = useGameStore()
  const [data, setData]               = useState(null)
  const [loading, setLoading]         = useState(true)
  const [activeModule, setActive]     = useState(0)
  const [selected, setSelected]       = useState(null)
  const [answered, setAnswered]       = useState(false)
  const [completed, setCompleted]     = useState([])
  const [modulesDone, setModulesDone] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!token) { navigate('/'); return }
    getMyTraining()
      .then(res => setData(res.data))
      .catch(() => navigate('/dashboard'))
      .finally(() => setLoading(false))
  }, [])

  const handleAnswer = (idx) => {
    if (answered) return
    setSelected(idx)
    setAnswered(true)
  }

  const handleNext = () => {
    const current = data.modules[activeModule]
    setCompleted(prev => [...prev, current.id])
    if (activeModule + 1 < data.modules.length) {
      setActive(activeModule + 1)
      setSelected(null)
      setAnswered(false)
    } else {
      setModulesDone(true)
    }
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400 animate-pulse">Loading your training...</p>
    </div>
  )

  if (!data) return null

  const colors = personaColor[data.persona] || { text: 'text-teal-400', border: 'border-teal-600', bg: 'bg-teal-950' }
  const module = data.modules[activeModule]
  const progress = Math.round((completed.length / data.modules.length) * 100)

  if (modulesDone) return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center px-4">
      <div className={`border-2 ${colors.border} ${colors.bg} rounded-2xl p-8 w-full max-w-md text-center`}>
        <div className="text-5xl mb-4">🎓</div>
        <h2 className={`text-2xl font-bold ${colors.text} mb-2`}>Training Complete!</h2>
        <p className="text-gray-400 text-sm mb-2">You finished all {data.modules.length} modules for</p>
        <p className={`text-lg font-bold ${colors.text} mb-6`}>{data.persona}</p>
        <p className="text-gray-300 text-sm mb-8">
          Your results have been recorded. The security team has been notified of your progress.
        </p>
        <button onClick={() => navigate('/dashboard')}
          className="w-full bg-teal-500 hover:bg-teal-400 text-gray-950 font-bold py-3 rounded-lg transition-all">
          Back to Dashboard
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-10 flex flex-col items-center">
      <div className="w-full max-w-xl">

        {/* Header */}
        <div className="flex justify-between items-center mb-2">
          <span className={`text-xs uppercase tracking-widest ${colors.text}`}>
            {data.persona} — Micro Training
          </span>
          <span className="text-gray-500 text-xs">
            {activeModule + 1} / {data.modules.length}
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-gray-800 rounded-full h-1.5 mb-8">
          <div className={`h-1.5 rounded-full transition-all duration-500 ${colors.text.replace('text-', 'bg-')}`}
            style={{ width: `${progress}%` }} />
        </div>

        {/* Module card */}
        <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 mb-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-white font-bold text-lg">{module.title}</h3>
            <span className="text-gray-500 text-xs border border-gray-700 px-2 py-1 rounded-lg">
              {module.duration}
            </span>
          </div>

          {/* Scenario */}
          <div className={`${colors.bg} border ${colors.border} rounded-xl p-4 mb-6`}>
            <p className="text-gray-200 text-sm leading-relaxed">{module.content}</p>
          </div>

          {/* Options */}
          <div className="space-y-3">
            {module.options.map((opt, idx) => {
              let style = 'border-gray-600 bg-gray-800 text-gray-300 hover:border-gray-400'
              if (answered) {
                if (opt.correct) style = 'border-green-500 bg-green-950 text-green-200'
                else if (idx === selected && !opt.correct) style = 'border-red-500 bg-red-950 text-red-200'
                else style = 'border-gray-700 bg-gray-900 text-gray-500 opacity-60'
              } else if (selected === idx) {
                style = 'border-teal-500 bg-teal-950 text-teal-200'
              }

              return (
                <button key={idx} onClick={() => handleAnswer(idx)}
                  disabled={answered}
                  className={`w-full text-left border rounded-xl px-4 py-3 text-sm transition-all duration-200 ${style}`}>
                  <span className="font-mono text-xs mr-2 opacity-60">{String.fromCharCode(65 + idx)}.</span>
                  {opt.text}
                </button>
              )
            })}
          </div>

          {/* Feedback */}
          {answered && (
            <div className={`mt-4 rounded-xl p-4 border ${
              module.options[selected].correct
                ? 'bg-green-950 border-green-700 text-green-300'
                : 'bg-red-950 border-red-700 text-red-300'
            }`}>
              <p className="text-sm font-bold mb-1">
                {module.options[selected].correct ? 'Correct!' : 'Not quite.'}
              </p>
              <p className="text-xs opacity-90">{module.options[selected].feedback}</p>
            </div>
          )}
        </div>

        {answered && (
          <button onClick={handleNext}
            className="w-full bg-teal-500 hover:bg-teal-400 text-gray-950 font-bold py-3 rounded-lg transition-all">
            {activeModule + 1 < data.modules.length ? 'Next Scenario →' : 'Complete Training'}
          </button>
        )}
      </div>
    </div>
  )
}