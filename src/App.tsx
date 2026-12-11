
import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import Login from './components/Login'

type Learner = 'adult' | 'child'
type Language = 'en' | 'ja'

const learningTasks = [
  {
    icon: '🎧',
    title: 'Listening',
    description: 'Listen and understand',
    detail: '听力训练',
  },
  {
    icon: '🗣️',
    title: 'Speaking',
    description: 'Practice real conversations',
    detail: '口语练习',
  },
  {
    icon: '📖',
    title: 'Reading',
    description: 'Read and explore',
    detail: '阅读理解',
  },
  {
    icon: '✍️',
    title: 'Writing',
    description: 'Write with confidence',
    detail: '写作表达',
  },
]

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [learner, setLearner] = useState<Learner>('adult')
  const [language, setLanguage] = useState<Language>('en')

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setAuthLoading(false)
    })

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  if (authLoading) {
    return (
      <main
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: '#f8f5ef',
          color: '#657b65',
        }}
      >
        Loading...
      </main>
    )
  }

  if (!session) {
    return <Login />
  }

  const isChild = learner === 'child'
  const availableLanguages: Language[] = isChild ? ['en'] : ['en', 'ja']

  const changeLearner = (next: Learner) => {
    setLearner(next)
    setLanguage('en')
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
  }

  return (
    <main className={`app ${isChild ? 'child-theme' : 'adult-theme'}`}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">✦</span>
          <span>Family Language Lab</span>
        </div>

        <button
          onClick={handleSignOut}
          style={{
            border: '1px solid #e5e1d8',
            borderRadius: '20px',
            padding: '8px 14px',
            background: '#ffffff',
            color: '#657b65',
            cursor: 'pointer',
          }}
        >
          Sign out
        </button>
      </header>

      <section className="welcome">
        <p className="eyebrow">YOUR PERSONAL LEARNING SPACE</p>
        <h1>{isChild ? 'Ready to explore? 🌈' : 'Welcome back.'}</h1>
        <p className="subtitle">
          {isChild
            ? 'Every little step is a big achievement.'
            : 'A little practice, a little progress, every day.'}
        </p>
      </section>

      <section className="selector-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">LEARNING PROFILE</p>
            <h2>Who is learning today?</h2>
          </div>
        </div>

        <div className="learner-options">
          <button
            className={`learner-button ${learner === 'adult' ? 'selected' : ''}`}
            onClick={() => changeLearner('adult')}
          >
            <span className="learner-emoji">👩</span>
            <span>
              <strong>Adult</strong>
              <small>My learning space</small>
            </span>
            {learner === 'adult' && <span className="check">✓</span>}
          </button>

          <button
            className={`learner-button ${learner === 'child' ? 'selected' : ''}`}
            onClick={() => changeLearner('child')}
          >
            <span className="learner-emoji">🧒</span>
            <span>
              <strong>Child</strong>
              <small>My learning adventure</small>
            </span>
            {learner === 'child' && <span className="check">✓</span>}
          </button>
        </div>

        <div className="language-heading">
          <span>Choose a language</span>
        </div>

        <div className="language-options">
          {availableLanguages.map((item) => (
            <button
              key={item}
              className={`language-button ${language === item ? 'selected' : ''}`}
              onClick={() => setLanguage(item)}
            >
              {item === 'en' ? '🇬🇧 English' : '🇯🇵 日本語'}
              {language === item && <span>✓</span>}
            </button>
          ))}
        </div>
      </section>

      <section className="goal-card">
        <div>
          <p className="eyebrow">TODAY'S GOAL</p>
          <h2>{isChild ? '10 minutes' : '15 minutes'}</h2>
          <p className="subtitle">
            {isChild
              ? 'Small steps, great progress!'
              : 'Make time for yourself today.'}
          </p>
        </div>
        <div className="goal-icon">{isChild ? '🌟' : '🌱'}</div>
      </section>

      <section className="practice-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">BUILD YOUR SKILLS</p>
            <h2>What would you like to practice?</h2>
          </div>
        </div>

        <div className="task-grid">
          {learningTasks.map((task) => (
            <button className="task-card" key={task.title}>
              <span className="task-icon">{task.icon}</span>
              <strong>{task.title}</strong>
              <small>{task.detail}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="more-section">
        <h2>Your learning space</h2>
        <div className="more-links">
          <button className="more-link">
            <span>📚</span>
            <span>
              <strong>My Learning Library</strong>
              <small>Your books, audio and learning materials</small>
            </span>
            <span>→</span>
          </button>

          <button className="more-link">
            <span>📈</span>
            <span>
              <strong>Learning Progress</strong>
              <small>See how far you have come</small>
            </span>
            <span>→</span>
          </button>
        </div>
      </section>

      <footer>
        Family Language Lab · Learn together, grow together.
      </footer>
    </main>
  )
}
