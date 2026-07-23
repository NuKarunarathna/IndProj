import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import { registerUser, loginUser } from '../api/gameApi'

export default function Home() {
  const [isLogin, setIsLogin]     = useState(true)
  const [name, setName]           = useState('')
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [department, setDept]     = useState('')
  const [error, setError]         = useState('')
  const [loading, setLoading]     = useState(false)
  const { setAuth } = useGameStore()
  const navigate = useNavigate()

  const handle = async () => {
    setError('')
    setLoading(true)
    try {
      let res
      if (isLogin) {
        res = await loginUser(email, password)
      } else {
        res = await registerUser(name, email, password, department)
      }
      const { token, role, name: userName } = res.data
      setAuth(token, role, userName)
      navigate(role === 'admin' ? '/admin' : '/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center text-white px-4">
      <h1 className="text-5xl font-bold text-teal-400 tracking-widest mb-2">CIPHER CITY</h1>
      <p className="text-gray-400 mb-8">Cybersecurity awareness — gamified.</p>

      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-8 w-full max-w-md">
        <div className="flex mb-6 bg-gray-800 rounded-xl p-1">
          <button onClick={() => setIsLogin(true)}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${isLogin ? 'bg-teal-500 text-gray-950' : 'text-gray-400'}`}>
            Login
          </button>
          <button onClick={() => setIsLogin(false)}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${!isLogin ? 'bg-teal-500 text-gray-950' : 'text-gray-400'}`}>
            Register
          </button>
        </div>

        <div className="space-y-4">
          {!isLogin && (
            <input value={name} onChange={e => setName(e.target.value)}
              placeholder="Full name"
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-teal-500" />
          )}
          <input value={email} onChange={e => setEmail(e.target.value)}
            placeholder="Email address" type="email"
            className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-teal-500" />
          <input value={password} onChange={e => setPassword(e.target.value)}
            placeholder="Password" type="password"
            className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-teal-500" />
          {!isLogin && (
            <input value={department} onChange={e => setDept(e.target.value)}
              placeholder="Department (e.g. Finance)"
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-teal-500" />
          )}
        </div>

        {error && <p className="text-red-400 text-sm mt-4">{error}</p>}

        <button onClick={handle} disabled={loading}
          className="w-full bg-teal-500 hover:bg-teal-400 disabled:bg-gray-700 disabled:text-gray-500 text-gray-950 font-bold py-3 rounded-lg mt-6 transition-all">
          {loading ? 'Please wait...' : isLogin ? 'Login' : 'Create Account'}
        </button>
      </div>
    </div>
  )
}