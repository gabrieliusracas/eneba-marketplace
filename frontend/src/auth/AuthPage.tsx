import { Eye, EyeOff } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { ApiError } from '../api/client'
import { useSession } from '../app/session'
import { useSettings } from '../app/settings'
import { authUrl, returnDestination } from './authNavigation'
import './auth.css'

const fields = {
  name: { label: 'Name', type: 'text', autoComplete: 'name' },
  email: { label: 'Email', type: 'email', autoComplete: 'email' },
  password: { label: 'Password', type: 'password', autoComplete: 'current-password' },
  password_confirmation: { label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
}

type Field = keyof typeof fields
type PasswordField = 'password' | 'password_confirmation'
type FieldErrors = Partial<Record<Field, string>>
const registrationFields: Field[] = ['name', 'email', 'password', 'password_confirmation']
const loginFields: Field[] = ['email', 'password']

export function AuthPage({ registering = false }: { registering?: boolean }) {
  const [params] = useSearchParams()
  const destination = returnDestination(params.get('returnTo'))
  const { session, refresh: refreshSession, authenticating, authenticate } = useSession()
  const { settings, pending: settingsPending, refresh: refreshSettings } = useSettings()
  const [pending, setPending] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [visiblePasswords, setVisiblePasswords] = useState<Partial<Record<PasswordField, boolean>>>({})
  const [error, setError] = useState('')
  const minPassword = settings?.registration.min_password_length
  const visibleFields = registering ? registrationFields : loginFields
  const title = registering ? 'Create account' : 'Sign in'

  if (session.status === 'authenticated') return <Navigate to={destination} replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (authenticating || session.status !== 'guest' || (registering && minPassword === undefined)) return

    const form = event.currentTarget
    const data = new FormData(form)
    const email = String(data.get('email')).trim()
    const name = String(data.get('name') ?? '').trim()
    const password = (form.elements.namedItem('password') as HTMLInputElement).value
    const confirmation = (form.elements.namedItem('password_confirmation') as HTMLInputElement | null)?.value ?? ''
    const errors: FieldErrors = {}
    const emailInput = form.elements.namedItem('email') as HTMLInputElement
    if (registering && !name) errors.name = 'Enter your name.'
    if (!email || emailInput.validity.typeMismatch) errors.email = 'Enter a valid email address.'
    // Laravel's required rule uses PHP trim, which leaves Unicode whitespace intact.
    if ([...password].every((character) => ' \t\n\r\v\0'.includes(character))) {
      errors.password = 'Enter your password.'
    } else if (password.includes('\0') || /\p{Surrogate}/u.test(password)) {
      errors.password = 'Your password contains an unsupported character.'
    } else if (new TextEncoder().encode(password).length > 72) {
      errors.password = 'Your password is too long.'
    } else if (minPassword !== undefined && registering && [...password].length < minPassword) {
      errors.password = `Use at least ${minPassword} characters.`
    }
    if (registering && (!confirmation || confirmation !== password)) {
      errors.password_confirmation = 'Enter the same password again.'
    }

    function showFieldErrors(next: FieldErrors) {
      setFieldErrors(next)
      const first = visibleFields.find((field) => next[field])
      if (first) requestAnimationFrame(() => {
        if (form.isConnected) (form.elements.namedItem(first) as HTMLInputElement)?.focus()
      })
    }

    setError('')
    showFieldErrors(errors)
    if (Object.keys(errors).length) return

    setPending(true)
    try {
      await authenticate(registering ? '/register' : '/login', registering
        ? { name, email, password, password_confirmation: confirmation }
        : { email, password })
    } catch (failure) {
      if (!form.isConnected) return
      if (failure instanceof ApiError && failure.status === 422) {
        const messages: FieldErrors = {}
        for (const field of visibleFields) messages[field] = failure.problem.errors?.[field]?.[0]
        showFieldErrors(messages)
        if (!Object.values(messages).some(Boolean)) setError(failure.message)
        if (registering && messages.password) refreshSettings()
      } else if (failure instanceof ApiError && failure.status === 429) {
        setError('Too many attempts. Wait a moment and try again.')
      } else {
        setError('The request couldn’t be completed. Try again.')
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="auth-panel" aria-labelledby="auth-title">
      <h1 id="auth-title" className="section-heading">{title}</h1>
      <p className="mt-1 text-navigation">
        {registering ? 'Already have an account? ' : 'New to Game Market? '}
        <Link className="ui-button-text font-bold text-white"
          to={authUrl(registering ? '/login' : '/register', destination)}>
          {registering ? 'Sign in' : 'Create account'}
        </Link>
      </p>
      <form className="mt-5 grid gap-4" noValidate onSubmit={submit}
        onChange={(event) => {
          if (!(event.target instanceof HTMLInputElement)) return
          const field = event.target.name as Field
          setFieldErrors((current) => ({ ...current, [field]: undefined,
            ...(field === 'password' ? { password_confirmation: undefined } : {}) }))
          setError('')
        }}>
        {visibleFields.map((field) => {
          const { label, type, autoComplete } = fields[field]
          const id = 'auth-' + field
          const hint = field === 'password' && registering && minPassword !== undefined
          const message = fieldErrors[field]
          const passwordField = field === 'password' || field === 'password_confirmation'
          const revealed = passwordField && visiblePasswords[field]
          const input = (
            <input id={id} className="ui-field" name={field} type={revealed ? 'text' : type} required readOnly={pending}
              maxLength={passwordField ? undefined : 255}
              autoComplete={field === 'password' && registering ? 'new-password' : autoComplete}
              spellCheck={passwordField ? false : undefined}
              autoCapitalize={passwordField ? 'none' : undefined}
              aria-invalid={message ? true : undefined}
              aria-describedby={[hint && id + '-hint', message && id + '-error'].filter(Boolean).join(' ') || undefined} />
          )
          return (
            <div key={field} className="grid gap-1">
              <label htmlFor={id} className="text-sm font-bold">{label}</label>
              {passwordField ? <div className="auth-password-field">
                {input}
                <button type="button" className="ui-button ui-hover ui-focus-inset"
                  aria-controls={id}
                  aria-label={(revealed ? 'Hide ' : 'Show ') + (field === 'password' ? 'password' : 'confirmation password')}
                  onClick={() => setVisiblePasswords((current) => ({ ...current, [field]: !current[field] }))}>
                  {revealed ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                </button>
              </div> : input}
              {hint && <p id={id + '-hint'} className="text-sm text-navigation">Use at least {minPassword} characters.</p>}
              {message && <p id={id + '-error'} className="ui-field-error text-sm">{message}</p>}
            </div>
          )
        })}
        {registering && minPassword === undefined && (settingsPending
          ? <p role="status">Loading registration settings…</p>
          : <p role="status">Registration settings couldn’t load.{' '}
            <button type="button" className="ui-button ui-button-text" onClick={refreshSettings}>Retry</button>
          </p>)}
        {session.status === 'loading' && <p role="status">Checking your session…</p>}
        {session.status === 'error' && <p role="alert">Your session couldn’t be checked.{' '}
          <button type="button" className="ui-button ui-button-text" onClick={refreshSession}>Retry</button>
        </p>}
        {error && <p role="alert" className="ui-field-error">{error}</p>}
        {authenticating && !pending && <p role="status">Waiting for the previous request to finish…</p>}
        <button type="submit" className="ui-button ui-button-primary font-extrabold"
          disabled={authenticating || session.status !== 'guest' || (registering && minPassword === undefined)}>
          {pending ? (registering ? 'Creating account…' : 'Signing in…') : title}
        </button>
      </form>
    </section>
  )
}
