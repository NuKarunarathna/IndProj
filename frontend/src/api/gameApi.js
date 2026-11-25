import axios from 'axios'
import useGameStore from '../store/gameStore'

const api = axios.create({ baseURL: 'http://localhost:8000' })

api.interceptors.request.use((config) => {
  const token = useGameStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Auth
export const registerUser  = (name, email, password, department) =>
  api.post('/api/auth/register', { name, email, password, department })
export const loginUser     = (email, password) =>
  api.post('/api/auth/login', { email, password })
export const getMe         = () => api.get('/api/auth/me')
export const updateProfile = (name, department) =>
  api.put('/api/auth/profile', { name, department })

// Game
export const startSession   = (playerName) =>
  api.post('/api/game/start', { player_name: playerName })
export const submitPassword = (sessionId, passwordScore, avgResponseTime) =>
  api.post('/api/game/submit/password', { session_id: sessionId, password_score: passwordScore, avg_response_time: avgResponseTime })
export const submitPhishing = (sessionId, phishingScore, caught, missed) =>
  api.post('/api/game/submit/phishing', { session_id: sessionId, phishing_score: phishingScore, phishing_caught: caught, phishing_missed: missed })
export const submitFiles    = (sessionId, fileScore, correct, wrong) =>
  api.post('/api/game/submit/files', { session_id: sessionId, file_score: fileScore, file_correct: correct, file_wrong: wrong })
export const getMyLatest = () => api.get('/api/game/my-latest')
export const getSession     = (sessionId) =>
  api.get(`/api/game/session/${sessionId}`)

// Admin
export const getAllEmployees  = () => api.get('/api/admin/employees')
export const assignTraining   = (sessionId, trainingModule) =>
  api.post('/api/admin/assign-training', { session_id: sessionId, training_module: trainingModule })

export const classifyPersona = (sessionId) =>
  api.post('/api/ml/classify', { session_id: sessionId })

export const getMyTraining = () => api.get('/api/training/my-modules')

// Playtest
export const playtestLogin  = (code) =>
  api.post('/api/playtest/login', { code })

export const selectPersona  = (sessionId, persona) =>
  api.post('/api/playtest/select-persona', { session_id: sessionId, persona })

export const exportDataset  = () =>
  api.get('/api/playtest/export-dataset', { responseType: 'blob' })

export const playtestStatus = () =>
  api.get('/api/playtest/status')

// Post-training assessment
export const getPostQuestions = () =>
  api.get('/api/assessment/questions')

export const submitPostAssessment = (sessionId, answers) =>
  api.post('/api/assessment/submit', {
    session_id: sessionId,
    answers
  })

export const getPostResult = (sessionId) =>
  api.get(`/api/assessment/result/${sessionId}`)

// Admin evaluation
export const getTrainingEvaluation = () =>
  api.get('/api/admin/training-evaluation')