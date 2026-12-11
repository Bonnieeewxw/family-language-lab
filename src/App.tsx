
import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import Login from './components/Login'

type LearnerType = 'adult' | 'child'
type LanguageCode = 'en' | 'ja'
type Page = 'dashboard' | 'listening'

type Profile = {
  id: string
  display_name: string
  learner_type: LearnerType
}

type LearningLanguage = {
  profile_id: string
  language_code: LanguageCode
  daily_goal_minutes: number | null
}

const learningTasks = [
  { icon: '🎧', title: 'Listening', detail: '听力训练' },
  { icon: '🗣️', title: 'Speaking', detail: '口语练习' },
  { icon: '📖', title: 'Reading', detail: '阅读理解' },
  { icon: '✍️', title: 'Writing', detail: '写作表达' },
]

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [profiles, setProfiles] = useState<Profile[]>([])
  const [languages, setLanguages] = useState<LearningLanguage[]>([])
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null)
  const [language, setLanguage] = useState<LanguageCode>('en')

  const [dataLoading, setDataLoading] = useState(false)
  const [dataError, setDataError] = useState('')
  const [currentPage, setCurrentPage] = useState<Page>('dashboard')

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setAuthLoading(false)
    })

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    let active = true

    async function loadLearningData() {
      if (!session) {
        setProfiles([])
        setLanguages([])
        setSelectedProfileId(null)
        setDataError('')
        setDataLoading(false)
        setCurrentPage('dashboard')
        return
      }

      setDataLoading(true)
      setDataError('')

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, display_name, learner_type')

      if (!active) return

      if (profileError) {
        setDataError(`无法读取学习档案：${profileError.message}`)
        setDataLoading(false)
        return
      }

      const profileRows = (profileData ?? []) as Profile[]
      setProfiles(profileRows)

      if (profileRows.length === 0) {
        setLanguages([])
        setSelectedProfileId(null)
        setDataError('当前账号下没有找到学习档案。')
        setDataLoading(false)
        return
      }

      const profileIds = profileRows.map((profile) => profile.id)

      const { data: languageData, error: languageError } = await supabase
        .from('learning_languages')
        .select('profile_id, language_code, daily_goal_minutes')
        .in('profile_id', profileIds)

      if (!active) return

      if (languageError) {
        setDataError(`无法读取语言设置：${languageError.message}`)
        setDataLoading(false)
        return
      }

      setLanguages((languageData ?? []) as LearningLanguage[])

      setSelectedProfileId((currentId) => {
        if (currentId && profileRows.some((p) => p.id === currentId)) {
          return currentId
        }

        const adultProfile = profileRows.find(
          (profile) => profile.learner_type === 'adult',
        )

        return adultProfile?.id ?? profileRows[0].id
      })

      setDataLoading(false)
    }

    loadLearningData()

    return () => {
      active = false
    }
  }, [session])

  const activeProfile = profiles.find(
    (profile) => profile.id === selectedProfileId,
  )

  const availableLanguages = languages.filter(
    (item) => item.profile_id === selectedProfileId,
  )

  useEffect(() => {
    const exists = availableLanguages.some(
      (item) => item.language_code === language,
    )

    if (!exists && availableLanguages.length > 0) {
      setLanguage(availableLanguages[0].language_code)
    }
  }, [selectedProfileId, languages])

  if (authLoading) {
    return <main className="loading-screen">Loading...</main>
  }

  if (!session) {
    return <Login />
  }

  if (dataLoading) {
    return <main className="loading-screen">Loading your learning space...</main>
  }

  if (dataError) {
    return (
      <main className="loading-screen">
        <h2>Something went wrong</h2>
        <p>{dataError}</p>
        <button onClick={() => window.location.reload()}>
          Try again
        </button>
      </main>
    )
  }

  if (!activeProfile) {
    return <main className="loading-screen">No learning profile found.</main>
  }

  const isChild = activeProfile.learner_type === 'child'

  const currentLanguage = availableLanguages.find(
    (item) => item.language_code === language,
  )

  const dailyGoal = currentLanguage?.daily_goal_minutes

  const languageName =
    language === 'en' ? '🇬🇧 English' : '🇯🇵 日本語'

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) {
      setDataError(`退出登录失败：${error.message}`)
    }
  }

  const openListening = () => {
    setCurrentPage('listening')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goToDashboard = () => {
    setCurrentPage('dashboard')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <main className={`app ${isChild ? 'child-theme' : 'adult-theme'}`}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">✦</span>
          <span>Family Language Lab</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {currentPage === 'listening' && (
            <button onClick={goToDashboard}>
              ← Dashboard
            </button>
          )}
          <button onClick={handleSignOut}>Sign out</button>
        </div>
      </header>

      {currentPage === 'dashboard' ? (
        <>
          <section className="welcome">
            <p className="eyebrow">YOUR PERSONAL LEARNING SPACE</p>
            <h1>
              {isChild
                ? `Ready to explore, ${activeProfile.display_name}? 🌈`
                : `Welcome back, ${activeProfile.display_name}.`}
            </h1>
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
              {profiles.map((profile) => (
                <button
                  key={profile.id}
                  className={`learner-button ${
                    selectedProfileId === profile.id ? 'selected' : ''
                  }`}
                  onClick={() => setSelectedProfileId(profile.id)}
                >
                  <span className="learner-emoji">
                    {profile.learner_type === 'child' ? '🧒' : '👩'}
                  </span>
                  <span>
                    <strong>{profile.display_name}</strong>
                    <small>
                      {profile.learner_type === 'child'
                        ? 'My learning adventure'
                        : 'My learning space'}
                    </small>
                  </span>
                  {selectedProfileId === profile.id && (
                    <span className="check">✓</span>
                  )}
                </button>
              ))}
            </div>

            <div className="language-heading">
              <span>Choose a language</span>
            </div>

            <div className="language-options">
              {availableLanguages.map((item) => (
                <button
                  key={item.language_code}
                  className={`language-button ${
                    language === item.language_code ? 'selected' : ''
                  }`}
                  onClick={() => setLanguage(item.language_code)}
                >
                  {item.language_code === 'en' ? '🇬🇧 English' : '🇯🇵 日本語'}
                  {language === item.language_code && <span>✓</span>}
                </button>
              ))}
            </div>
          </section>

          <section className="goal-card">
            <div>
              <p className="eyebrow">TODAY'S GOAL</p>
              <h2>
                {dailyGoal === null || dailyGoal === undefined
                  ? 'Not set'
                  : `${dailyGoal} minutes`}
              </h2>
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
                <button
                  className="task-card"
                  key={task.title}
                  onClick={task.title === 'Listening' ? openListening : undefined}
                  disabled={task.title !== 'Listening'}
                  title={
                    task.title === 'Listening'
                      ? 'Open Listening Studio'
                      : 'Coming soon'
                  }
                >
                  <span className="task-icon">{task.icon}</span>
                  <strong>{task.title}</strong>
                  <small>
                    {task.title === 'Listening'
                      ? '进入听力训练'
                      : task.detail}
                  </small>
                </button>
              ))}
            </div>
          </section>

          <section className="more-section">
            <h2>Your learning space</h2>
            <div className="more-links">
              <div className="more-link">
                <span>📚</span>
                <span>
                  <strong>My Learning Library</strong>
                  <small>Your books, audio and learning materials</small>
                </span>
                <span>→</span>
              </div>

              <div className="more-link">
                <span>📈</span>
                <span>
                  <strong>Learning Progress</strong>
                  <small>See how far you have come</small>
                </span>
                <span>→</span>
              </div>
            </div>
          </section>
        </>
      ) : (
        <section style={{
          maxWidth: '900px',
          margin: '0 auto',
          padding: '36px 20px 60px',
        }}>
          <p className="eyebrow">LISTENING STUDIO</p>
          <h1 style={{ marginBottom: '8px' }}>Listening Practice 🎧</h1>
          <p className="subtitle">
            {isChild
              ? 'Listen, discover and enjoy your English adventure!'
              : 'Train your ears and build real-world listening skills.'}
          </p>

          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            margin: '24px 0',
          }}>
            <span style={tagStyle}>Learner: {activeProfile.display_name}</span>
            <span style={tagStyle}>Language: {languageName}</span>
          </div>

          <div style={{
            background: 'var(--card-bg, #ffffff)',
            borderRadius: '18px',
            padding: '24px',
            marginBottom: '24px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
          }}>
            <p className="eyebrow">YOUR LISTENING WORKSPACE</p>
            <h2 style={{ marginTop: '8px' }}>How would you like to learn?</h2>
            <p className="subtitle">
              选择一种训练方式。我们会逐步开放这些功能。
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '12px',
              marginTop: '20px',
            }}>
              {[
                { icon: '🎧', title: 'Full Listening', detail: '完整听力' },
                { icon: '⌨️', title: 'Dictation', detail: '逐句听写' },
                { icon: '🗣️', title: 'Shadowing', detail: '逐句跟读' },
                { icon: '🧠', title: 'Comprehension', detail: '理解测试' },
              ].map((mode) => (
                <div key={mode.title} style={modeStyle}>
                  <div style={{ fontSize: '28px' }}>{mode.icon}</div>
                  <strong>{mode.title}</strong>
                  <span style={{ color: '#777', fontSize: '13px' }}>
                    {mode.detail}
                  </span>
                  <span style={{
                    color: '#8a7bb5',
                    fontSize: '12px',
                    marginTop: '6px',
                  }}>
                    Coming soon
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{
            background: 'var(--card-bg, #ffffff)',
            borderRadius: '18px',
            padding: '24px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
          }}>
            <p className="eyebrow">MY MATERIALS</p>
            <h2 style={{ marginTop: '8px' }}>Listening Materials</h2>
            <div style={{
              border: '1px dashed #c9c5d5',
              borderRadius: '14px',
              padding: '30px 16px',
              textAlign: 'center',
              marginTop: '18px',
            }}>
              <div style={{ fontSize: '36px' }}>📚</div>
              <h3 style={{ margin: '10px 0 6px' }}>Your library is waiting</h3>
              <p style={{ color: '#777', fontSize: '14px' }}>
                这里将显示你上传的听力材料和生成的课程。
              </p>
              <p style={{ color: '#999', fontSize: '12px' }}>
                材料导入功能将在后续步骤开发。
              </p>
            </div>
          </div>

          <button
            onClick={goToDashboard}
            style={{
              marginTop: '24px',
              padding: '12px 20px',
              borderRadius: '10px',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            ← Back to Dashboard
          </button>
        </section>
      )}

      <footer>
        Family Language Lab · Learn together, grow together.
      </footer>
    </main>
  )
}

const tagStyle: React.CSSProperties = {
  background: '#eeeaf7',
  color: '#625581',
  padding: '8px 12px',
  borderRadius: '20px',
  fontSize: '13px',
}

const modeStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  padding: '18px 14px',
  borderRadius: '14px',
  background: '#f7f5fa',
}
