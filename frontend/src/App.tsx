import { useEffect, useRef } from 'react'
import { BrowserRouter, Link, Outlet, Route, Routes, useLocation } from 'react-router'
import { SessionProvider } from './app/SessionProvider'
import { SettingsProvider } from './app/SettingsProvider'
import { StorefrontHeader } from './app/StorefrontHeader'
import { AuthPage } from './auth/AuthPage'
import { CartPage } from './cart/CartPage'
import { CartProvider } from './cart/CartProvider'
import { CatalogPage } from './products/CatalogPage'
import { ProductDetailsPage } from './products/ProductDetailsPage'
import { Homepage } from './homepage/Homepage'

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
      <main ref={main} id="main-content" tabIndex={-1}
        className={pathname === '/' ? undefined : 'storefront-container page-content'}>
        <Outlet />
      </main>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <SettingsProvider>
          <CartProvider>
            <Routes>
              <Route element={<StorefrontLayout />}>
                <Route index element={<Homepage />} />
                <Route path="catalog" element={<CatalogPage />} />
                <Route path="products/:slug" element={<ProductDetailsPage />} />
                <Route path="cart" element={<CartPage />} />
                <Route path="login" element={<AuthPage key="login" />} />
                <Route path="register" element={<AuthPage key="register" registering />} />
                <Route path="*" element={<>
                  <h1 className="section-heading">Page not found</h1>
                  <Link className="ui-button ui-button-text" to="/">Return to the storefront</Link>
                </>} />
              </Route>
            </Routes>
          </CartProvider>
        </SettingsProvider>
      </SessionProvider>
    </BrowserRouter>
  )
}
