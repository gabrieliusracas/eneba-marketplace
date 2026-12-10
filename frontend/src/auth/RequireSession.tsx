import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '../app/session'
import { authUrl } from './authNavigation'

export function RequireSession() {
  const { session, refresh } = useSession()
  const { pathname, search, hash } = useLocation()
  if (session.status === 'authenticated') return <Outlet />
  if (session.status === 'guest') return <Navigate replace to={authUrl('/login', pathname + search + hash)} />
  if (session.status === 'loading') return <p role="status">Checking your session…</p>
  return <div>
    <p role="alert">Your session couldn’t be checked.</p>
    <button className="ui-button ui-button-secondary" type="button" onClick={refresh}>Retry</button>
  </div>
}
