import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Menu, Search, ShoppingCart, UserRound, X } from 'lucide-react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useCart } from '../cart/cart'
import { useSession } from './session'
import { useSettings } from './settings'
import { platformLabels } from '../products/catalogProduct'
import { SearchSuggestions } from './SearchSuggestions'
import { searchUrl, useSearchSuggestions } from './useSearchSuggestions'

const platforms = Object.entries(platformLabels)

export function StorefrontHeader() {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const submittedQuery = pathname === '/catalog' ? params.get('q') ?? '' : ''
  return <Header key={pathname} submittedQuery={submittedQuery} />
}

function Header({ submittedQuery }: { submittedQuery: string }) {
  const navigate = useNavigate()
  const { items } = useCart()
  const cartCount = items.reduce((count, item) => count + item.quantity, 0)
  const { session, refresh: refreshSession } = useSession()
  const { settings, pending, failed, refresh } = useSettings()
  const [query, setQuery] = useState(submittedQuery)
  const [previousQuery, setPreviousQuery] = useState(submittedQuery)
  const [panel, setPanel] = useState<'menu' | 'search' | null>(null)
  const [suggestionsOpen, setSuggestionsOpen] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const searchButton = useRef<HTMLButtonElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const value = query.trim()
  const { valid, products } = useSearchSuggestions(value, suggestionsOpen)
  const expanded = suggestionsOpen && valid
  const options = [...(products ?? []).map(({ id }) => `game-search-option-${id}`), 'game-search-view-all']
  const activeIndex = active === null ? -1 : options.indexOf(active)

  if (previousQuery !== submittedQuery) {
    setPreviousQuery(submittedQuery)
    setQuery(submittedQuery)
    setSuggestionsOpen(false)
    setActive(null)
  }

  useEffect(() => {
    if (panel === 'search') searchInput.current?.focus()
  }, [panel])

  function closePanel() {
    if (panel === 'menu') menuButton.current?.focus()
    if (panel === 'search') searchButton.current?.focus()
    setPanel(null)
    closeSuggestions()
  }

  function closeSuggestions() {
    setSuggestionsOpen(false)
    setActive(null)
  }

  function chooseSuggestion() {
    closeSuggestions()
    if (panel === 'search') closePanel()
  }

  function handleSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape' && expanded) {
      event.preventDefault()
      event.stopPropagation()
      closeSuggestions()
    }
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && valid) {
      event.preventDefault()
      setSuggestionsOpen(true)
      const direction = event.key === 'ArrowDown' ? 1 : -1
      const next = activeIndex < 0 && direction < 0
        ? options.length - 1 : (activeIndex + direction + options.length) % options.length
      setActive(options[next])
      document.getElementById(options[next])?.scrollIntoView({ block: 'nearest' })
    }
    if (event.key === 'Enter' && expanded && activeIndex >= 0) {
      event.preventDefault()
      document.getElementById(options[activeIndex])?.click()
    }
  }

  function handleEscape(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape' && panel) closePanel()
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setQuery(value)
    chooseSuggestion()
    navigate(searchUrl(value))
  }

  return (
    <header className="storefront-header" data-panel={panel} onKeyDown={handleEscape}>
      <div className="storefront-container header-row">
        <button ref={menuButton} type="button" className="header-action ui-hover compact-menu"
          aria-label={panel === 'menu' ? 'Close menu' : 'Open menu'}
          aria-expanded={panel === 'menu'} aria-controls="storefront-navigation"
          onClick={() => setPanel(panel === 'menu' ? null : 'menu')}>
          {panel === 'menu' ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <Link to="/" className="wordmark">Game Market</Link>
        <button ref={searchButton} type="button" className="header-action ui-hover compact-search"
          aria-label={panel === 'search' ? 'Close search' : 'Open search'}
          aria-expanded={panel === 'search'} aria-controls="storefront-search"
          onClick={() => setPanel(panel === 'search' ? null : 'search')}>
          {panel === 'search' ? <X aria-hidden="true" /> : <Search aria-hidden="true" />}
        </button>
        <form id="storefront-search" role="search" className="header-search" onSubmit={submitSearch}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) closeSuggestions()
          }}>
          <div className="search-field ui-field-group">
            <label htmlFor="game-search" className="sr-only">Search games</label>
            <input id="game-search" className="ui-field-input" name="q" type="search" placeholder="Search games"
              role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={expanded}
              aria-controls={expanded ? 'game-search-options' : undefined}
              aria-activedescendant={expanded && activeIndex >= 0 ? active ?? undefined : undefined}
              ref={searchInput}
              value={query} onFocus={() => setSuggestionsOpen(true)} onClick={() => setSuggestionsOpen(true)}
              onKeyDown={handleSearchKey}
              onChange={(event) => {
                setQuery(event.target.value)
                setSuggestionsOpen(true)
                setActive(null)
              }}
              maxLength={settings?.catalog.max_search_length} />
            <button type="submit" className="header-action ui-hover ui-focus-inset" aria-label="Submit search">
              <Search aria-hidden="true" />
            </button>
          </div>
          {pending && !settings && <span className="sr-only" role="status">Loading search settings</span>}
          {failed && <div className="search-error" role="status">
            Search settings couldn’t load. <button type="button" className="ui-button ui-button-text" onClick={refresh}>Retry</button>
          </div>}
          {expanded && <SearchSuggestions query={value} products={products} active={active}
            onChoose={chooseSuggestion} />}
        </form>
        <Link to="/cart" className="header-action header-cart ui-hover"
          aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}>
          <ShoppingCart aria-hidden="true" />
          {cartCount > 0 && <span className="header-cart-count" aria-hidden="true">{cartCount}</span>}
        </Link>
        <div className="account">
          {session.status === 'guest' && <>
            <Link to="/login" className="header-action ui-hover sign-in" aria-label="Sign in">
              <UserRound aria-hidden="true" /><span>Sign in</span>
            </Link>
            <Link to="/register" className="header-action ui-hover desktop-register">Register</Link>
          </>}
          {session.status === 'authenticated' &&
            <span className="header-action ui-hover account-name" aria-label={'Signed in as ' + session.account.name}>
              <UserRound aria-hidden="true" /><span>{session.account.name}</span>
            </span>}
          {session.status === 'loading' && <span className="header-action ui-hover" role="status">
            <UserRound aria-hidden="true" /><span className="sr-only">Checking account</span>
          </span>}
          {session.status === 'error' && <button className="header-action ui-hover sign-in" type="button"
            aria-label="Retry account check" onClick={refreshSession}>
            <UserRound aria-hidden="true" /><span>Retry account</span>
          </button>}
        </div>
      </div>
      <nav id="storefront-navigation" className="storefront-nav" aria-label="Storefront">
        <div className="storefront-container nav-links">
          <Link className="ui-hover" to="/catalog">All games</Link>
          {platforms.map(([platform, label]) => (
            <Link key={platform} className="ui-hover" to={'/catalog?platform=' + platform}>{label}</Link>
          ))}
          {session.status === 'guest' && <Link className="compact-register ui-hover" to="/register">Register</Link>}
        </div>
      </nav>
    </header>
  )
}
