import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { getAllEmployees, assignTraining } from '../api/gameApi'

const personaColor = {
  'Vault Master':              'bg-green-900 text-green-300 border-green-700',
  'Careless Clicker':          'bg-red-900 text-red-300 border-red-700',
  'Social Engineering Victim': 'bg-orange-900 text-orange-300 border-orange-700',
  'Cautious Novice':           'bg-blue-900 text-blue-300 border-blue-700',
  'Negligent Insider':         'bg-purple-900 text-purple-300 border-purple-700',
}

const trainingOptions = [
  'Password Security 101',
  'Phishing Awareness',
  'Data Handling Best Practices',
  'Full Security Bootcamp',
  'Advanced Threat Awareness',
]

export default function AdminDashboard() {
  const { token, role, playerName, logout } = useGameStore()
  const [employees, setEmployees]   = useState([])
  const [loading, setLoading]       = useState(true)
  const [assigning, setAssigning]   = useState(null)
  const [search, setSearch]         = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (!token || role !== 'admin') { navigate('/'); return }
    getAllEmployees()
      .then(res => setEmployees(res.data))
      .catch(() => { logout(); navigate('/') })
      .finally(() => setLoading(false))
  }, [])

  const handleAssign = async (sessionId, module) => {
    setAssigning(sessionId)
    await assignTraining(sessionId, module)
    setEmployees(prev => prev.map(e =>
      e.session_id === sessionId ? { ...e, training_assigned: module } : e
    ))
    setAssigning(null)
  }

  const filtered = employees.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    (e.department || '').toLowerCase().includes(search.toLowerCase())
  )

  const avgScore = employees.length
    ? Math.round(employees.filter(e => e.score).reduce((a, b) => a + (b.score || 0), 0) / employees.filter(e => e.score).length)
    : 0

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-8">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-purple-400">CIPHER CITY — Admin</h1>
            <p className="text-gray-500 text-sm">Security Team Dashboard</p>
          </div>
          <button onClick={() => { logout(); navigate('/') }}
            className="text-gray-400 hover:text-white text-sm border border-gray-700 px-4 py-2 rounded-lg">
            Logout
          </button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-5 text-center">
            <div className="text-3xl font-bold text-white">{employees.length}</div>
            <div className="text-gray-400 text-xs mt-1">Total employees</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-5 text-center">
            <div className="text-3xl font-bold text-white">{employees.filter(e => e.score !== null).length}</div>
            <div className="text-gray-400 text-xs mt-1">Completed assessment</div>
          </div>
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-5 text-center">
            <div className="text-3xl font-bold text-white">{avgScore || '—'}</div>
            <div className="text-gray-400 text-xs mt-1">Avg security score</div>
          </div>
        </div>

        {/* Search */}
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or department..."
          className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 mb-6" />

        {/* Employee table */}
        {loading ? (
          <p className="text-gray-500 text-center py-20">Loading employees...</p>
        ) : filtered.length === 0 ? (
          <p className="text-gray-500 text-center py-20">No employees found.</p>
        ) : (
          <div className="space-y-3">
            {filtered.map(emp => (
              <div key={emp.id} className="bg-gray-900 border border-gray-700 rounded-2xl p-5">
                <div className="flex flex-wrap items-start gap-4">

                  {/* Avatar + info */}
                  <div className="flex items-center gap-3 flex-1 min-w-48">
                    <div className="w-10 h-10 rounded-full bg-purple-800 flex items-center justify-center font-bold text-white shrink-0">
                      {emp.name[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-white">{emp.name}</p>
                      <p className="text-gray-400 text-xs">{emp.email}</p>
                      <p className="text-gray-500 text-xs">{emp.department || 'No department'}</p>
                    </div>
                  </div>

                  {/* Scores */}
                  <div className="flex gap-4 text-center">
                    <div>
                      <div className="text-teal-400 font-bold">{emp.password_score ?? '—'}</div>
                      <div className="text-gray-500 text-xs">Password</div>
                    </div>
                    <div>
                      <div className="text-purple-400 font-bold">{emp.phishing_score ?? '—'}</div>
                      <div className="text-gray-500 text-xs">Phishing</div>
                    </div>
                    <div>
                      <div className="text-orange-400 font-bold">{emp.file_score ?? '—'}</div>
                      <div className="text-gray-500 text-xs">Files</div>
                    </div>
                    <div>
                      <div className="text-white font-bold text-lg">{emp.score ?? '—'}</div>
                      <div className="text-gray-500 text-xs">Overall</div>
                    </div>
                  </div>

                  {/* Persona badge */}
                  <div className="flex items-center">
                    {emp.persona ? (
                      <span className={`text-xs px-3 py-1 rounded-full border ${personaColor[emp.persona] || 'bg-gray-800 text-gray-300 border-gray-600'}`}>
                        {emp.persona}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-600 border border-gray-700 px-3 py-1 rounded-full">
                        No persona yet
                      </span>
                    )}
                  </div>

                  {/* Assign training */}
                  <div className="flex items-center gap-2">
                    <select
                      onChange={e => e.target.value && handleAssign(emp.session_id, e.target.value)}
                      defaultValue=""
                      className="bg-gray-800 border border-gray-600 text-gray-300 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500">
                      <option value="" disabled>Assign training...</option>
                      {trainingOptions.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    {emp.training_assigned && (
                      <span className="text-xs text-green-400 bg-green-950 border border-green-800 px-2 py-1 rounded-lg">
                        {emp.training_assigned}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}