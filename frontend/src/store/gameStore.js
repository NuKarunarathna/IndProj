import { create } from 'zustand'

const useGameStore = create((set) => ({
  // Auth
  token:      null,
  role:       null,
  userId:     null,
  playerName: '',
  userEmail:  '',

  // Game
  sessionId: null,
  scores: { password: null, phishing: null, fileHandling: null },
  behavioralData: {
    passwordScore: 0, phishingCaught: 0, phishingMissed: 0,
    fileCorrect: 0, fileWrong: 0, avgResponseTime: 0,
  },
  persona: null,

  setAuth:       (token, role, name) => set({ token, role, playerName: name }),
  setPlayerName: (name) => set({ playerName: name }),
  setSessionId:  (id)   => set({ sessionId: id }),
  setPersona:    (p)    => set({ persona: p }),
  updateScore:   (module, score) =>
    set((state) => ({ scores: { ...state.scores, [module]: score } })),
  updateBehavior: (data) =>
    set((state) => ({ behavioralData: { ...state.behavioralData, ...data } })),
  logout: () => set({
    token: null, role: null, playerName: '', sessionId: null,
    scores: { password: null, phishing: null, fileHandling: null },
    persona: null,
  }),
}))

export default useGameStore