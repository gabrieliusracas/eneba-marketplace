import type { ReactNode } from 'react'
import type { CartLine } from '../cart/cart'
import { ProductCover } from '../products/ProductCard'
import { platformLabels, regionLabels } from '../products/catalogProduct'

export function CheckoutProduct({ product, fallback, children }: {
  product: CartLine['product']
  fallback?: string
  children?: ReactNode
}) {
  return (
    <div className="checkout-product grid grid-cols-[44px_minmax(0,1fr)] items-start gap-3 wrap-anywhere">
      <div className="product-card-cover" aria-hidden="true">
        <ProductCover key={product?.image_url} src={product?.image_url ?? ''} />
      </div>
      <div>
        <h3 className="font-bold">{product?.name ?? fallback}</h3>
        {product && <p className="text-sm text-navigation">{platformLabels[product.platform]} · {regionLabels[product.region]}</p>}
        {children}
      </div>
    </div>
  )
}
