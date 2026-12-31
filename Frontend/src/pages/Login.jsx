import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, Lock, User, Eye, EyeOff, ArrowRight, Sparkles, Dumbbell, Droplet, Flower2 } from 'lucide-react'
import api, { clearToken } from '../api.js'
import Bunny from '../components/Bunny.jsx'
import './Login.css'

export default function Login() {
  const navigate = useNavigate()
  const [signup, setSignup] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [focus, setFocus] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [welcome, setWelcome] = useState('')

  const mood = welcome ? 'happy' : show ? 'hide peek' : focus === 'password' ? 'hide' : focus ? 'look' : ''
  const bubble = show ? 'Okay, just one peek!'
    : { name: 'Nice to meet you!', email: 'I’m listening!', password: 'I won’t peek!' }[focus] || 'Hi there! Ready to move?'

  const field = (name) => ({
    id: name,
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
    onFocus: () => setFocus(name),
    onBlur: () => setFocus(''),
    required: true,
  })

  const switchMode = (value) => { setSignup(value); setError('') }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (signup && form.name.trim().length < 3) return setError('Name must be at least 3 characters.')
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError('Enter a valid email address.')
    if (!form.password) return setError('Enter your password.')
    if (signup && form.password.length < 8) return setError('Password must be at least 8 characters.')

    setBusy(true)
    try {
      const { email, password } = form
      const { data } = await api.post(signup ? '/auth/signup' : '/auth/login', signup ? form : { email, password })
      clearToken()
      ;(remember ? localStorage : sessionStorage).setItem('token', data.authToken)
      setWelcome(`Welcome${signup ? '' : ' back'}, ${data.user.name}!`)
      setTimeout(() => navigate('/dashboard'), 2200)
    } catch (err) {
      const message = err.response?.data?.error
      setError((Array.isArray(message) ? message[0]?.msg : message) || 'Can’t reach the server. Is the backend running?')
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <div className="sky" aria-hidden="true">
        <i className="cloud c1" /><i className="cloud c2" />
        <b style={{ left: '83%', top: '7%' }}><Sparkles /></b>
        <b style={{ left: '29%', top: '9%' }}><Dumbbell /></b>
        <b style={{ left: '5%', top: '50%' }}><Flower2 /></b>
        <b style={{ left: '93%', top: '33%' }}><Droplet /></b>
      </div>

      <section className="hero">
        <p className="pill">✨ FitStreak • Bunny’s Welcome Corner</p>
        <div className="stage">
          <p className="bubble" aria-live="polite">{bubble}</p>
          <Bunny mood={mood} />
        </div>
        <h1>Your little journey<br />starts here.</h1>
        <p className="soft">Gentle daily movement, hydration check-ins, and mindful streaks, all kept in one warm journal.</p>
      </section>

      <section className="card">
        <div className="tabs">
          <button type="button" aria-pressed={!signup} onClick={() => switchMode(false)}>Sign In</button>
          <button type="button" aria-pressed={signup} onClick={() => switchMode(true)}>Sign Up</button>
        </div>
        <h2>{signup ? 'Start your journal' : 'Welcome back to your journal'}</h2>
        <p className="soft">{signup ? 'Create an account and begin your first streak.' : 'Sign in to check today’s habits and keep your streak glowing.'}</p>

        <form onSubmit={submit} noValidate>
          <div className={`collapse ${signup ? 'open' : ''}`} inert={!signup}>
            <div>
              <label htmlFor="name">Your name</label>
              <div className="input"><User /><input {...field('name')} autoComplete="name" placeholder="Clara" /></div>
            </div>
          </div>

          <label htmlFor="email">Email address</label>
          <div className="input"><Mail /><input {...field('email')} type="email" autoComplete="email" placeholder="clara@fitstreak.app" /></div>

          <label htmlFor="password">Password</label>
          <div className="input">
            <Lock />
            <input {...field('password')} type={show ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} placeholder="Enter your password" />
            <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? <EyeOff key="off" /> : <Eye key="on" />}
            </button>
          </div>

          <label className="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Keep me signed in on this device
          </label>
          <p className="error" role="alert">{error}</p>
          <button className="primary" disabled={busy}>{signup ? 'Create account' : 'Sign In'} <ArrowRight size={18} /></button>
        </form>
      </section>

      {welcome && (
        <div className="welcome" role="status">
          <Bunny mood="happy" />
          <h2>{welcome}</h2>
        </div>
      )}
    </main>
  )
}
