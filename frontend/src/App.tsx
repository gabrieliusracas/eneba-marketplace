import { useEffect, useRef } from 'react'
import { BrowserRouter, Link, Outlet, Route, Routes, useLocation, useSearchParams } from 'react-router'
import { SessionProvider } from './app/SessionProvider'
import { SettingsProvider } from './app/SettingsProvider'
import { StorefrontHeader } from './app/StorefrontHeader'

function StorefrontLayout() {
  const { pathname } = useLocation()
  const previousPathname = useRef(pathname)
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    if (previousPathname.current !== pathname) main.current?.focus()
    previousPathname.current = pathname
  }, [pathname])

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <StorefrontHeader />
      <main ref={main} id="main-content" tabIndex={-1} className="storefront-container page-content">
        <Outlet />
      </main>
    </>
  )
}

function CatalogPlaceholder() {
  const [params] = useSearchParams()
  const query = params.get('q')
  return (
    <>
      <h1 className="section-heading">Catalog</h1>
      {query && <p className="wrap-anywhere">Search for “{query}”</p>}
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <SettingsProvider>
          <Routes>
            <Route element={<StorefrontLayout />}>
              <Route index element={<h1 className="section-heading">Game Market</h1>} />
              <Route path="catalog" element={<CatalogPlaceholder />} />
              <Route path="cart" element={<h1 className="section-heading">Cart</h1>} />
              <Route path="login" element={<h1 className="section-heading">Sign in</h1>} />
              <Route path="register" element={<h1 className="section-heading">Register</h1>} />
              <Route path="*" element={<>
                <h1 className="section-heading">Page not found</h1>
                <Link className="underline" to="/">Return to the storefront</Link>
              </>} />
            </Route>
          </Routes>
        </SettingsProvider>
      </SessionProvider>
    </BrowserRouter>
  )
}
