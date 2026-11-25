
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'
import {
  getPostQuestions,
  getPostResult,
  submitPostAssessment
} from '../api/gameApi'

export default function PostAssessment() {
  const navigate = useNavigate()
  const { sessionId, token, persona } = useGameStore()

  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Load questions and check for an existing result
  useEffect(() => {
    if (!token || !sessionId) {
      navigate('/dashboard')
      return
    }

    let cancelled = false

    const loadAssessment = async () => {
      setLoading(true)
      setError('')

      try {
        const questionsResponse = await getPostQuestions()

        if (cancelled) return

        if (!Array.isArray(questionsResponse.data)) {
          throw new Error('Invalid question data received')
        }

        setQuestions(questionsResponse.data)
        console.log('Questions loaded:', questionsResponse.data.length)
      } catch (err) {
        console.error('Questions API error:', err)

        if (!cancelled) {
          setError(
            'Questions could not load: ' +
            (err.response?.data?.detail || err.message)
          )
          setLoading(false)
        }
        return
      }

      try {
        const resultResponse = await getPostResult(sessionId)

        if (!cancelled && resultResponse.data.completed) {
          setResult(resultResponse.data)
        }
      } catch (err) {
        console.error('Result API error:', err)

        if (!cancelled) {
          setError(
            'Previous result could not be checked: ' +
            (err.response?.data?.detail || err.message)
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadAssessment()

    return () => {
      cancelled = true
    }
  }, [token, sessionId, navigate])

  // Record the selected answer
  const answerQuestion = (id, index) => {
    setAnswers(prev => ({
      ...prev,
      [id]: index
    }))

    setError('')
  }

  // Submit the final assessment
  const submit = async () => {
    if (questions.length !== 15) {
      setError('The assessment questions have not loaded correctly.')
      return
    }

    if (questions.some(q => !Object.prototype.hasOwnProperty.call(answers, q.id))) {
      setError('Please answer all 15 questions before submitting.')
      return
    }

    setSaving(true)
    setError('')

    try {
      const response = await submitPostAssessment(sessionId, answers)

      setResult({
        ...response.data,
        completed: true
      })

      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      console.error('Submission error:', err)

      setError(
        err.response?.data?.detail ||
        err.message ||
        'Assessment submission failed.'
      )
    } finally {
      setSaving(false)
    }
  }

  const card = {
    background: '#101a2d',
    border: '1px solid #243650',
    borderRadius: 16,
    padding: 22,
    marginBottom: 18
  }

  const buttonStyle = {
    padding: '14px 24px',
    background: '#2dd4bf',
    color: '#06111c',
    border: 'none',
    borderRadius: 10,
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: 12
  }

  const answeredCount = questions.filter(q =>
    Object.prototype.hasOwnProperty.call(answers, q.id)
  ).length

  if (loading) {
    return (
      <div style={{
        padding: 40,
        color: 'white',
        background: '#080c18',
        minHeight: '100vh'
      }}>
        Loading assessment...
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#080c18',
      color: '#e2e8f0',
      padding: '40px 18px',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{ maxWidth: 780, margin: 'auto' }}>

        <h1 style={{
          color: '#2dd4bf',
          marginBottom: 8
        }}>
          RiskLens | Post-Training Assessment
        </h1>

        <p style={{
          color: '#94a3b8',
          marginBottom: 24
        }}>
          {persona || 'Security Awareness'} — 15 questions across three security areas
        </p>

        {result ? (
          // Assessment completed
          <div style={card}>
            <h2 style={{ color: '#2dd4bf' }}>
              Assessment Complete!
            </h2>

            <p style={{
              fontSize: 44,
              fontWeight: 800,
              margin: '20px 0'
            }}>
              {result.overall_score}%
            </p>

            <div style={{
              display: 'grid',
              gap: 12,
              marginBottom: 20
            }}>
              <p>
                Password Security: <strong>{result.password_score}%</strong>
              </p>

              <p>
                Phishing Awareness: <strong>{result.phishing_score}%</strong>
              </p>

              <p>
                Secure File Handling: <strong>{result.file_score}%</strong>
              </p>
            </div>

            <p style={{ color: '#94a3b8' }}>
              Your assessment results have been saved successfully.
              The administrator can now view your performance
              in the Results & Evaluation dashboard.
            </p>

            <button
              onClick={() => navigate('/dashboard')}
              style={buttonStyle}
            >
              Return to Dashboard
            </button>
          </div>
        ) : (
          <>
            {/* Assessment progress */}
            <div style={{
              ...card,
              padding: 16,
              marginBottom: 24
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 10,
                fontSize: 13
              }}>
                <span>Assessment Progress</span>
                <span style={{ color: '#2dd4bf' }}>
                  {answeredCount}/15 answered
                </span>
              </div>

              <div style={{
                height: 8,
                background: '#243650',
                borderRadius: 8,
                overflow: 'hidden'
              }}>
                <div style={{
                  height: '100%',
                  width: `${answeredCount / 15 * 100}%`,
                  background: '#2dd4bf',
                  transition: 'width 0.2s ease'
                }} />
              </div>
            </div>

            {/* Questions */}
            {questions.map((q, i) => (
              <div key={q.id} style={card}>
                <div style={{
                  color: '#2dd4bf',
                  fontSize: 12,
                  marginBottom: 8,
                  fontWeight: 700
                }}>
                  QUESTION {i + 1} / 15 · {q.area.toUpperCase()}
                </div>

                <h3 style={{
                  marginBottom: 18,
                  fontSize: 17
                }}>
                  {q.question}
                </h3>

                {q.options.map((option, index) => (
                  <label
                    key={index}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: 13,
                      marginBottom: 9,
                      borderRadius: 9,
                      cursor: 'pointer',
                      background: answers[q.id] === index
                        ? '#123d3b'
                        : '#0b1220',
                      border: answers[q.id] === index
                        ? '1px solid #2dd4bf'
                        : '1px solid #26344b'
                    }}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === index}
                      onChange={() => answerQuestion(q.id, index)}
                      style={{
                        accentColor: '#2dd4bf'
                      }}
                    />

                    <span>{option}</span>
                  </label>
                ))}
              </div>
            ))}

            {/* Error message */}
            {error && (
              <p style={{
                color: '#f87171',
                marginBottom: 16
              }}>
                {error}
              </p>
            )}

            {/* Submit */}
            <button
              onClick={submit}
              disabled={
                saving ||
                questions.length !== 15 ||
                answeredCount !== 15
              }
              style={{
                ...buttonStyle,
                width: '100%',
                opacity: (
                  saving ||
                  questions.length !== 15 ||
                  answeredCount !== 15
                ) ? 0.5 : 1,
                cursor: answeredCount === 15
                  ? 'pointer'
                  : 'not-allowed'
              }}
            >
              {saving
                ? 'Submitting Assessment...'
                : `Submit Assessment (${answeredCount}/15)`
              }
            </button>
          </>
        )}

        {/* Error when a result is displayed */}
        {result && error && (
          <p style={{ color: '#f87171' }}>
            {error}
          </p>
        )}

      </div>
    </div>
  )
}
