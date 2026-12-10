import { Link } from 'react-router'
import { formatEuro, platformLabels, regionLabels, type CatalogProduct } from '../products/catalogProduct'
import { ProductCover } from '../products/ProductCard'
import { searchUrl } from './useSearchSuggestions'

export function SearchSuggestions({ query, products, active, onChoose }: {
  query: string
  products: CatalogProduct[] | null | undefined
  active: string | null
  onChoose: () => void
}) {
  return (
    <div className="search-popup">
      <div role="status" className={products?.length ? 'sr-only' : 'search-popup-status'}>
        {products === undefined ? 'Searching games…' :
          products === null ? 'Suggestions couldn’t load.' :
          !products.length ? 'No matching games.' : products.length + ' suggested games.'}
      </div>
      <div id="game-search-options" role="listbox" aria-label="Game suggestions" onMouseDown={(event) => {
        if (event.button === 0) event.preventDefault()
      }}>
        {products?.map((product) => (
          <Link key={product.id} id={`game-search-option-${product.id}`} role="option"
            aria-selected={active === `game-search-option-${product.id}`} tabIndex={-1} className="search-option ui-hover"
            to={'/products/' + encodeURIComponent(product.slug)} onClick={onChoose}>
            <span className="search-option-cover">
              <ProductCover key={product.image_url} src={product.image_url} />
            </span>
            <span className="search-option-details">
              <strong>{product.name}</strong>
              <span>{platformLabels[product.platform]} · {regionLabels[product.region]}</span>
            </span>
            <span className="search-option-price">{product.lowest_price_minor === null
              ? 'Unavailable' : formatEuro(product.lowest_price_minor)}</span>
          </Link>
        ))}
        <Link id="game-search-view-all" role="option"
          aria-selected={active === 'game-search-view-all'} tabIndex={-1}
          className="search-option ui-hover" to={searchUrl(query)} onClick={onChoose}>
          View all results
        </Link>
      </div>
    </div>
  )
}
