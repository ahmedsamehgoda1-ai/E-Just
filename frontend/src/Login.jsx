import { useState } from 'react'
import { getEmail, login, logout, register, saveLogin } from './api'
import './Login.css'

export default function Login({ libraryHref }) {
  const [mode, setMode] = useState('login') // 'login' or 'register'
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('')
  const [loggedInAs, setLoggedInAs] = useState(getEmail())
  const isRegister = mode === 'register'

  function handleInput(event) {
    const { name } = event.currentTarget
    setErrors((previous) => ({ ...previous, [name]: undefined }))
    setStatus('')
  }

  function switchMode() {
    setMode(isRegister ? 'login' : 'register')
    setErrors({})
    setStatus('')
  }

  async function handleLogout() {
    await logout()
    setLoggedInAs(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = form.elements
    const email = fields.namedItem('email')
    const password = fields.namedItem('password')
    const nextErrors = {}

    // 1. Check the input in the browser first
    if (!email.value.trim()) {
      nextErrors.email = 'Enter your email address.'
    } else if (email.validity.typeMismatch) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (!password.value.trim()) {
      nextErrors.password = 'Enter your password.'
    } else if (isRegister && password.value.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.'
    }

    setErrors(nextErrors)
    const firstInvalid = Object.keys(nextErrors)[0]
    if (firstInvalid) {
      setStatus('')
      fields.namedItem(firstInvalid).focus()
      return
    }

    // 2. Then send it to the backend
    try {
      if (isRegister) {
        await register(email.value, password.value)
        setMode('login')
        form.reset()
        setStatus('Account created. You can log in now.')
      } else {
        const data = await login(email.value, password.value)
        saveLogin(data)
        setLoggedInAs(data.email)
        window.location.hash = libraryHref // go back to the library
      }
    } catch (error) {
      setStatus(error.message)
    }
  }

  if (loggedInAs) {
    return (
      <section className="login-page" aria-labelledby="login-title">
        <a className="back" href={libraryHref}>← Back to experiment library</a>
        <h1 id="login-title">Log in</h1>
        <p className="login-status" role="status">You are logged in as {loggedInAs}.</p>
        <button type="button" className="login-switch" onClick={handleLogout}>Log out</button>
      </section>
    )
  }

  return (
    <section className="login-page" aria-labelledby="login-title">
      <a className="back" href={libraryHref}>← Back to experiment library</a>
      <h1 id="login-title">{isRegister ? 'Create account' : 'Log in'}</h1>
      <form className="login-form" noValidate onSubmit={handleSubmit}>
        <div className="login-field">
          <label htmlFor="login-email">Email address</label>
          <input id="login-email" name="email" type="email" autoComplete="username" required
            aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'login-email-error' : undefined}
            onChange={handleInput} />
          {errors.email && <p className="login-error" id="login-email-error" role="alert">{errors.email}</p>}
        </div>
        <div className="login-field">
          <label htmlFor="login-password">Password</label>
          <input id="login-password" name="password" type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'} required
            aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'login-password-error' : undefined}
            onChange={handleInput} />
          {errors.password && <p className="login-error" id="login-password-error" role="alert">{errors.password}</p>}
        </div>
        <button type="submit">{isRegister ? 'Create account' : 'Log in'}</button>
        <p className="login-status" role="status">{status}</p>
      </form>
      <button type="button" className="login-switch" onClick={switchMode}>
        {isRegister ? 'I already have an account' : 'Create a new account'}
      </button>
    </section>
  )
}
