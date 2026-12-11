
import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      setError('登录失败，请检查邮箱和密码。')
      setLoading(false)
      return
    }
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background: '#f8f5ef',
        fontFamily: 'inherit',
      }}
    >
      <form
        onSubmit={handleLogin}
        style={{
          width: '100%',
          maxWidth: '400px',
          padding: '36px',
          borderRadius: '24px',
          background: '#ffffff',
          boxShadow: '0 8px 32px rgba(0,0,0,0.06)',
        }}
      >
        <div style={{ fontSize: '32px', marginBottom: '12px' }}>
          ✦
        </div>

        <h1 style={{ marginBottom: '8px', color: '#34352f' }}>
          Welcome back.
        </h1>

        <p style={{ color: '#85857d', marginBottom: '28px' }}>
          Sign in to your Family Language Lab.
        </p>

        <label style={{ display: 'block', marginBottom: '8px' }}>
          Email
        </label>

        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Your email address"
          required
          autoComplete="email"
          style={{
            width: '100%',
            boxSizing: 'border-box',
            padding: '13px',
            marginBottom: '20px',
            border: '1px solid #e5e1d8',
            borderRadius: '10px',
            fontSize: '15px',
          }}
        />

        <label style={{ display: 'block', marginBottom: '8px' }}>
          Password
        </label>

        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Your password"
          required
          autoComplete="current-password"
          style={{
            width: '100%',
            boxSizing: 'border-box',
            padding: '13px',
            marginBottom: '20px',
            border: '1px solid #e5e1d8',
            borderRadius: '10px',
            fontSize: '15px',
          }}
        />

        {error && (
          <p style={{ color: '#c04444', fontSize: '14px' }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '14px',
            border: 'none',
            borderRadius: '12px',
            background: '#657b65',
            color: '#ffffff',
            fontSize: '16px',
            cursor: 'pointer',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
