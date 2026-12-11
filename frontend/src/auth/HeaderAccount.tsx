import { UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ApiError } from '../api/client'
import { useSession } from '../app/session'
import { authUrl } from './authNavigation'
import { authRequest } from './authRequest'

export function HeaderAccount({ destination, onOpen }: { destination: string; onOpen: () => void }) {
  const { session, refresh } = useSession()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const account = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const signIn = useRef<HTMLAnchorElement>(null)
  const signedOut = useRef(false)

  useEffect(() => {
    if (!open || session.status !== 'authenticated') return
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !account.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open, session.status])

  useEffect(() => {
    if (session.status === 'guest' && signedOut.current) {
      signIn.current?.focus()
      signedOut.current = false
    }
  }, [session.status])

  async function logout() {
    if (pending) return
    setPending(true)
    setError('')
    try {
      await authRequest('/logout')
    } catch (failure) {
      if (!(failure instanceof ApiError) || failure.status !== 401) {
        setError('Sign-out couldn’t be confirmed. Try again.')
        return
      }
    } finally {
      setPending(false)
    }
    signedOut.current = account.current?.contains(document.activeElement) ?? false
    setOpen(false)
    refresh()
  }

  return (
    <div className="account relative" ref={account} onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }} onKeyDown={(event) => {
      if (!open || event.key !== 'Escape') return
      event.stopPropagation()
      setOpen(false)
      trigger.current?.focus()
    }}>
      {session.status === 'guest' && <>
        <Link ref={signIn} to={authUrl('/login', destination)} className="header-action ui-hover sign-in" aria-label="Sign in">
          <UserRound aria-hidden="true" /><span>Sign in</span>
        </Link>
        <Link to={authUrl('/register', destination)} className="header-action ui-hover desktop-register">Register</Link>
      </>}
      {session.status === 'authenticated' && <>
        <button ref={trigger} type="button" className="header-action ui-hover account-name"
          aria-label={`${session.account.name}, account menu`} aria-expanded={open} aria-controls={open ? 'header-account-panel' : undefined}
          onClick={() => {
            if (!open) onOpen()
            setOpen(!open)
          }}>
          <UserRound aria-hidden="true" /><span>{session.account.name}</span>
        </button>
        {open && <section id="header-account-panel" aria-label="Your account"
          className="absolute top-full right-0 z-10 grid w-64 max-w-[calc(100vw-40px)] gap-3 bg-panel-raised p-4 shadow-lg">
          <p className="font-bold wrap-anywhere">{session.account.name}</p>
          <Link className="ui-button ui-button-secondary font-bold" to="/orders" onClick={() => setOpen(false)}>
            Order history
          </Link>
          {error && <p className="ui-field-error text-sm" role="alert">{error}</p>}
          <button type="button" className="ui-button ui-button-secondary font-bold" aria-disabled={pending} onClick={logout}>
            {pending ? 'Signing out…' : 'Sign out'}
          </button>
        </section>}
      </>}
      {session.status === 'loading' && <span className="header-action" role="status">
        <UserRound aria-hidden="true" /><span className="sr-only">Checking account</span>
      </span>}
      {session.status === 'error' && <button className="header-action ui-hover sign-in" type="button"
        aria-label="Retry account check" onClick={refresh}>
        <UserRound aria-hidden="true" /><span>Retry account</span>
      </button>}
    </div>
  )
}
