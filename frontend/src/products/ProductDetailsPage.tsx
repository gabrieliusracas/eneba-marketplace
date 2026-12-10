import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError, request, type Resource } from '../api/client'
import { ProductCover } from './ProductCard'
import { formatEuro, platformLabels, regionLabels, type CatalogProduct } from './catalogProduct'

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
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-[minmax(0,200px)_minmax(0,1fr)]">
        <div className="product-card-cover w-full max-w-[200px]">
          <ProductCover key={product.image_url} src={product.image_url} />
        </div>
        <div className="wrap-anywhere">
          <h1 className="section-heading">{product.name}</h1>
          <p className="font-semibold text-navigation">
            {platformLabels[product.platform]} · {regionLabels[product.region]}
          </p>
          <p className="mt-3 whitespace-pre-line">{product.description}</p>
          {product.activation_instructions && (
            <section className="mt-5">
              <h2 className="font-bold">Activation instructions</h2>
              <p className="mt-1 whitespace-pre-line">{product.activation_instructions}</p>
            </section>
          )}
        </div>
      </div>
      <section className="mt-8" aria-labelledby="product-offers-heading">
        <h2 id="product-offers-heading" className="section-heading">Seller offers</h2>
        {product.offers.length === 0 ? <p>No seller offers available.</p> : (
          <ul className="grid gap-2" role="list">
            {product.offers.map((offer) => (
              <li key={offer.id} className="flex flex-wrap items-center justify-between gap-3 bg-panel p-4 wrap-anywhere">
                <span className="font-semibold">{offer.seller.name}</span>
                <span>{offer.in_stock && offer.price_minor !== null ? formatEuro(offer.price_minor) : 'Out of stock'}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

function ProductDetailsRead({ slug }: { slug: string }) {
  const [read, setRead] = useState<ProductRead>({ status: 'loading' })
  const { status } = read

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
  if (read.status === 'loading') return <p role="status">Loading product…</p>
  if (read.status === 'missing') return <>
    <h1 className="section-heading">Product not found</h1>
    <Link className="ui-button ui-button-text" to="/catalog">Browse games</Link>
  </>

  return (
    <div>
      <p role="status">The product couldn’t load.</p>
      <button type="button" className="ui-button ui-button-text"
        onClick={() => setRead({ status: 'loading' })}>Retry</button>
    </div>
  )
}

export function ProductDetailsPage() {
  const { slug = '' } = useParams()
  return <ProductDetailsRead key={slug} slug={slug} />
}
