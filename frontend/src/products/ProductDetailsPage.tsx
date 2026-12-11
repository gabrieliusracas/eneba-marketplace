import { ArrowLeft, Gamepad2, Globe2, KeyRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError, request, type Resource } from '../api/client'
import { usePageTitle } from '../app/usePageTitle'
import { AddToCartButton } from '../cart/AddToCartButton'
import { ProductCover } from './ProductCard'
import { formatEuro, platformLabels, regionLabels, type CatalogProduct } from './catalogProduct'
import './product-details.css'

type ProductDetails = CatalogProduct & {
  description: string
  activation_instructions: string | null
  offers: {
    id: number
    seller: { id: number; name: string }
    price_minor: number | null
    in_stock: boolean
  }[]
}

type ProductRead =
  | { status: 'loading' | 'error' | 'missing' }
  | { status: 'ready'; product: ProductDetails }

function ProductDetailsContent({ product }: { product: ProductDetails }) {
  const lowestOffer = product.offers.find((offer) => offer.in_stock && offer.price_minor !== null)
  const activationInstructions = product.activation_instructions?.trim()

  return (
    <div className="grid gap-8 wrap-anywhere">
      <div className="product-details-hero">
        <h1 className="product-details-title text-2xl leading-tight font-extrabold">{product.name}</h1>
        <div className="product-card-cover product-details-cover">
          <ProductCover key={product.image_url} src={product.image_url} />
        </div>
        <dl className="product-details-facts grid gap-2">
          <div className="product-details-fact">
            <dt><Gamepad2 size={20} aria-hidden="true" /> Platform</dt>
            <dd>{platformLabels[product.platform]}</dd>
          </div>
          <div className="product-details-fact">
            <dt><Globe2 size={20} aria-hidden="true" /> Region</dt>
            <dd>{regionLabels[product.region]}</dd>
          </div>
          <div className="product-details-fact">
            <dt><KeyRound size={20} aria-hidden="true" /> Format</dt>
            <dd>Digital key</dd>
          </div>
          {activationInstructions && (
            <div className="col-span-full">
              <dt className="sr-only">Redemption</dt>
              <dd><a className="ui-button ui-button-text" href="#activation">Activation instructions</a></dd>
            </div>
          )}
        </dl>
        <section className="product-details-purchase grid gap-3 border border-card-border bg-card p-5"
          aria-labelledby="product-price-heading">
          {lowestOffer && lowestOffer.price_minor !== null ? (
            <>
              <div>
                <h2 id="product-price-heading" className="text-sm font-bold text-navigation">Lowest available price</h2>
                <p className="my-1 text-4xl leading-tight font-extrabold">{formatEuro(lowestOffer.price_minor)}</p>
                <p className="text-sm text-navigation">Sold by {lowestOffer.seller.name}</p>
              </div>
              <AddToCartButton name={product.name} price={lowestOffer.price_minor}
                source={{ offerId: lowestOffer.id, seller: lowestOffer.seller.name }} />
            </>
          ) : (
            <>
              <h2 id="product-price-heading" className="text-xl font-bold">Currently unavailable</h2>
              <p className="text-sm text-navigation">No offers are in stock.</p>
            </>
          )}
          {product.offers.length > 0 && (
            <a className="ui-button ui-button-secondary font-bold" href="#seller-offers">View seller offers</a>
          )}
        </section>
      </div>

      <section aria-labelledby="seller-offers">
        <h2 id="seller-offers" tabIndex={-1} className="section-heading product-details-anchor">Seller offers</h2>
        {product.offers.length === 0 ? <p className="bg-panel p-4">No seller offers are listed for this product.</p> : (
          <ul className="grid gap-2" role="list">
            {product.offers.map((offer) => {
              const price = offer.in_stock ? offer.price_minor : null
              return (
                <li key={offer.id} className="product-details-offer bg-panel p-4">
                  <div>
                    <h3 className="font-bold">{offer.seller.name}</h3>
                    <p className={price === null ? 'text-sm text-navigation' : 'text-sm text-feedback-positive'}>
                      {price === null ? 'Out of stock' : 'In stock'}
                    </p>
                  </div>
                  {price !== null && (
                    <>
                      <p className="text-xl font-extrabold">{formatEuro(price)}</p>
                      <AddToCartButton name={product.name} price={price}
                        source={{ offerId: offer.id, seller: offer.seller.name }} />
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <div className="grid gap-6 bg-panel p-5">
        <section aria-labelledby="product-description">
          <h2 id="product-description" className="section-heading">Product description</h2>
          <p className="max-w-prose whitespace-pre-line">{product.description}</p>
        </section>
        {activationInstructions && (
          <section aria-labelledby="activation">
            <h2 id="activation" tabIndex={-1} className="section-heading product-details-anchor">Activation instructions</h2>
            <p className="max-w-prose whitespace-pre-line">{activationInstructions}</p>
          </section>
        )}
      </div>
    </div>
  )
}

function ProductDetailsRead({ slug }: { slug: string }) {
  const [read, setRead] = useState<ProductRead>({ status: 'loading' })
  const { status } = read
  const title = read.status === 'ready' ? read.product.name
    : read.status === 'missing' ? 'Product not found'
    : read.status === 'error' ? 'Product unavailable'
    : 'Product details'
  usePageTitle(title)

  useEffect(() => {
    if (status !== 'loading') return

    const controller = new AbortController()
    request<Resource<ProductDetails>>('/api/products/' + encodeURIComponent(slug), { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setRead({ status: 'ready', product: data })
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setRead({ status: error instanceof ApiError && error.status === 404 ? 'missing' : 'error' })
        }
      })
    return () => controller.abort()
  }, [slug, status])

  if (read.status === 'ready') return <ProductDetailsContent product={read.product} />
  if (read.status === 'loading') return <p className="bg-panel p-5" role="status">Loading product…</p>
  if (read.status === 'missing') return <h1 className="section-heading">Product not found</h1>

  return (
    <div className="bg-panel p-5">
      <h1 className="section-heading">Product unavailable</h1>
      <p role="status">The product couldn’t load.</p>
      <button type="button" className="ui-button ui-button-secondary mt-3 px-4 font-bold"
        onClick={() => setRead({ status: 'loading' })}>Retry</button>
    </div>
  )
}

export function ProductDetailsPage() {
  const { slug = '' } = useParams()
  return (
    <>
      <Link className="ui-button gap-2 text-sm font-bold text-navigation" to="/catalog">
        <ArrowLeft size={16} aria-hidden="true" />
        Browse games
      </Link>
      <div className="mt-4"><ProductDetailsRead key={slug} slug={slug} /></div>
    </>
  )
}
