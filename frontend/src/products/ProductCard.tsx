import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { platformLabels, type CatalogProduct } from './catalogProduct'
import './product-card.css'

const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
const regionLabels = { global: 'Global', europe: 'Europe' }

function ProductCover({ src }: { src: string }) {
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

  return (
    <article className="product-card">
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
            : <><span>From</span>{' '}<strong>{euro.format(price / 100)}</strong></>}
        </p>
      </div>
    </article>
  )
}
