import { useEffect, useId, useRef, useState } from 'react'
import { Gamepad, Gamepad2, Monitor, Tablet, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { request, type Resource } from '../api/client'
import { ProductCard } from '../products/ProductCard'
import type { CatalogProduct } from '../products/catalogProduct'
import { ProductRail } from './ProductRail'
import './homepage.css'

type Destination = { label: string; target_url: string }

const shortcutIcons = new Map<string, LucideIcon>([
  ['steam', Monitor],
  ['xbox', Gamepad2],
  ['playstation', Gamepad],
  ['nintendo_switch', Tablet],
])

type Banner = {
  id: number
  title: string
  subtitle: string | null
  image_url: string
  target_url: string
}

type HomepageBlock = { id: string; title: string } & (
  | { type: 'banner_list'; items: Banner[] }
  | { type: 'shortcut_list'; items: (Destination & { id: string })[] }
  | {
    type: 'product_list'
    items: CatalogProduct[]
    surface?: 'muted'
    view_all?: Destination
  }
)

type HomepageRead =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; blocks: HomepageBlock[] }

function webDestination(value: string) {
  if (!value.trim()) return null

  try {
    const url = new URL(value, window.location.origin)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

function HomepageLink({ destination, className, icon: Icon }: {
  destination: Destination
  className: string
  icon?: LucideIcon
}) {
  const url = webDestination(destination.target_url)
  const content = <>
    {Icon && <Icon size={20} aria-hidden="true" />}
    <span>{destination.label}</span>
  </>

  return url
    ? <Link to={url} className={className}>{content}</Link>
    : <span className={className}>{content}</span>
}

function CampaignPanel({ banner, active, onSelect }: {
  banner: Banner
  active: boolean
  onSelect: () => void
}) {
  const destination = webDestination(banner.target_url)
  const titleId = useId()
  const linkRef = useRef<HTMLAnchorElement>(null)

  return (
    <div className="homepage-banner" data-active={active}>
      {banner.image_url.trim() && (
        <img key={banner.image_url} className="homepage-banner-image" src={banner.image_url}
          alt="" loading={active ? 'eager' : 'lazy'} decoding="async"
          onError={(event) => { event.currentTarget.hidden = true }} />
      )}
      <div className="homepage-banner-copy">
        <h3 id={titleId}>{banner.title}</h3>
        {banner.subtitle && <p>{banner.subtitle}</p>}
      </div>
      {destination && (
        <Link ref={linkRef} to={destination} className="homepage-banner-link ui-focus-inset"
          aria-labelledby={titleId} />
      )}
      {!active && (
        <button type="button" className="homepage-banner-select ui-focus-inset"
          aria-labelledby={titleId} onClick={(event) => {
            onSelect()
            // Keyboard activation replaces the selector with the destination link.
            if (event.detail === 0) requestAnimationFrame(() => linkRef.current?.focus())
          }} />
      )}
    </div>
  )
}

function Campaigns({ banners }: { banners: Banner[] }) {
  const [selectedId, setSelectedId] = useState<number>()
  const active = banners.find((banner) => banner.id === selectedId) ?? banners[0]
  if (!active) return null

  return (
    <div className="homepage-campaigns" data-multiple={banners.length > 1}>
      {banners.map((banner) => (
        <CampaignPanel key={banner.id} banner={banner} active={banner.id === active.id}
          onSelect={() => setSelectedId(banner.id)} />
      ))}
    </div>
  )
}

function SectionContent({ block, headingId }: { block: HomepageBlock; headingId: string }) {
  if (block.type === 'banner_list') return <Campaigns banners={block.items} />

  if (block.type === 'shortcut_list') {
    return (
      <ul className="homepage-shortcuts" role="list">
        {block.items.map((shortcut) => (
          <li key={shortcut.id}>
            <HomepageLink destination={shortcut} className="homepage-shortcut"
              icon={shortcutIcons.get(shortcut.id) ?? Gamepad2} />
          </li>
        ))}
      </ul>
    )
  }

  const cards = block.items.map((product) => (
    <li key={product.id}><ProductCard product={product} heading="h3" /></li>
  ))

  return (
    <>
      <ProductRail headingId={headingId}>{cards}</ProductRail>
      {block.view_all && (
        <div className="homepage-view-all">
          <HomepageLink destination={block.view_all} className="homepage-section-link ui-button ui-button-compact ui-button-secondary" />
        </div>
      )}
    </>
  )
}

function HomepageSection({ block }: { block: HomepageBlock }) {
  const headingId = 'homepage-' + block.id
  const surface = block.type === 'product_list' ? block.surface : undefined

  return (
    <section className="homepage-section" data-block={block.type} data-surface={surface} aria-labelledby={headingId}>
      <div className={block.type === 'banner_list' ? undefined : 'storefront-container'}>
        <h2 id={headingId} className={block.type === 'product_list' ? 'section-heading' : 'sr-only'}>{block.title}</h2>
        <SectionContent block={block} headingId={headingId} />
      </div>
    </section>
  )
}

export function Homepage() {
  const [read, setRead] = useState<HomepageRead>({ status: 'loading' })
  const { status } = read

  useEffect(() => {
    if (status !== 'loading') return

    const controller = new AbortController()
    request<Resource<HomepageBlock[]>>('/api/homepage', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setRead({ status: 'ready', blocks: data })
      })
      .catch(() => {
        if (!controller.signal.aborted) setRead({ status: 'error' })
      })
    return () => controller.abort()
  }, [status])

  return (
    <>
      <h1 className="sr-only">Game Market</h1>
      {read.status === 'loading' && <p className="storefront-container page-content" role="status">Loading storefront…</p>}
      {read.status === 'error' && (
        <div className="storefront-container page-content">
          <p role="status">The storefront couldn’t load.</p>
          <button type="button" className="ui-button ui-button-text"
            onClick={() => setRead({ status: 'loading' })}>Retry</button>
        </div>
      )}
      {read.status === 'ready' && (
        read.blocks.length === 0
          ? <p className="storefront-container page-content" role="status">There’s nothing featured right now.</p>
          : <div className="homepage-sections">
            {read.blocks.map((block) => <HomepageSection key={block.id} block={block} />)}
          </div>
      )}
    </>
  )
}
