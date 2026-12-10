import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export function ProductRail({ headingId, children }: { headingId: string; children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ previous: false, next: false })

  function updateEdges(list: HTMLUListElement) {
    const previous = list.scrollLeft > 1
    const next = list.scrollWidth - list.clientWidth - list.scrollLeft > 1
    setEdges((current) => current.previous === previous && current.next === next ? current : { previous, next })
  }

  useEffect(() => {
    const list = track.current
    if (!list) return

    const observer = new ResizeObserver(() => updateEdges(list))
    observer.observe(list)
    return () => observer.disconnect()
  }, [])

  function move(direction: 'previous' | 'next') {
    const list = track.current
    if (list && edges[direction]) list.scrollBy({ left: list.clientWidth * (direction === 'previous' ? -1 : 1) })
  }

  const scrollable = edges.previous || edges.next
  const trackId = headingId + '-products'

  return (
    <div className="homepage-product-row">
      <ul ref={track} id={trackId} className="product-grid homepage-rail" role="list"
        aria-labelledby={headingId} tabIndex={scrollable ? 0 : undefined}
        onScroll={(event) => updateEdges(event.currentTarget)}>
        {children}
      </ul>
      {scrollable && (
        <div className="homepage-rail-controls">
          <button type="button" aria-label="Previous products" aria-controls={trackId}
            aria-disabled={!edges.previous} tabIndex={edges.previous ? 0 : -1}
            onClick={() => move('previous')}>
            <ChevronLeft size={26} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Next products" aria-controls={trackId}
            aria-disabled={!edges.next} tabIndex={edges.next ? 0 : -1}
            onClick={() => move('next')}>
            <ChevronRight size={26} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
