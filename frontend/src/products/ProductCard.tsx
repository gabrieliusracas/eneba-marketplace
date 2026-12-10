import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { Link } from 'react-router'
import { AddToCartButton } from '../cart/AddToCartButton'
import { formatEuro, platformLabels, regionLabels, type CatalogProduct } from './catalogProduct'
import './product-card.css'

export function ProductCover({ src }: { src: string }) {
  const [failed, setFailed] = useState(false)

  return src.trim() && !failed
    ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
    : <ImageOff size={28} aria-hidden="true" />
}

export function ProductCard({ product, heading: Heading = 'h2' }: {
  product: CatalogProduct
  heading?: 'h2' | 'h3'
}) {
  const price = product.lowest_price_minor
  const destination = '/products/' + encodeURIComponent(product.slug)

  return (
    <article className="product-card">
      <Link className="product-card-link" to={destination}
        aria-label={`${product.name}, ${platformLabels[product.platform]}, ${regionLabels[product.region]}`} />
      <div className="product-card-cover">
        <ProductCover key={product.image_url} src={product.image_url} />
        <span className="product-card-platform">{platformLabels[product.platform]}</span>
      </div>
      <div className="product-card-body">
        <Heading className="product-card-name">{product.name}</Heading>
        <p className="product-card-region">{regionLabels[product.region]}</p>
        <p className="product-card-price">
          {price === null
            ? <span>Unavailable</span>
            : <><span>From</span>{' '}<strong>{formatEuro(price)}</strong></>}
        </p>
        <div className="product-card-actions">
          <AddToCartButton name={product.name} price={price} source={{ slug: product.slug }} compact />
          <Link to={destination} className="ui-button ui-button-compact ui-button-secondary" aria-label={`View offers for ${product.name}`}>View offers</Link>
        </div>
      </div>
    </article>
  )
}
