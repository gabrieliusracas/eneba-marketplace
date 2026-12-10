import { useEffect, useEffectEvent, useState } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { platformLabels, regionLabels } from './catalogProduct'

function toEuros(minor: string | null) {
  if (!minor || !/^\d+$/.test(minor)) return ''
  const digits = minor.padStart(3, '0')
  return digits.slice(0, -2) + '.' + digits.slice(-2)
}

function toMinor(euros: string) {
  const match = /^(\d*)(?:[.,](\d{1,2}))?$/.exec(euros.trim())
  if (!match) return NaN

  const minor = Number(match[1] + (match[2] ?? '').padEnd(2, '0'))
  return Number.isSafeInteger(minor) ? minor : NaN
}

function readPrices(params: URLSearchParams) {
  return {
    min_price_minor: toEuros(params.get('min_price_minor')),
    max_price_minor: toEuros(params.get('max_price_minor')),
  }
}

const priceFields = [
  ['min_price_minor', 'Min price (€)'],
  ['max_price_minor', 'Max price (€)'],
] as const

type PriceValues = ReturnType<typeof readPrices>
type PriceErrors = Partial<Record<typeof priceFields[number][0], string>>
type PriceEdit = { prices: PriceValues; errors?: PriceErrors }

const filterFields = ['platform', 'region', 'min_price_minor', 'max_price_minor', 'sort']
const priceDebounceMs = 300

function setFilter(params: URLSearchParams, field: string, value: string) {
  if (value) params.set(field, value)
  else params.delete(field)
}

function priceValue(value: string) {
  if (!value.trim()) return ''

  const minor = toMinor(value)
  return Number.isNaN(minor) ? null : String(minor)
}

export function CatalogFilters({ params, onChange }: {
  params: URLSearchParams
  onChange: (next: URLSearchParams) => void
}) {
  const { key } = useLocation()
  const navigationType = useNavigationType()
  const search = params.get('q')
  const min = params.get('min_price_minor') ?? ''
  const max = params.get('max_price_minor') ?? ''
  const [previous, setPrevious] = useState({ key, search, min, max })
  const [edit, setEdit] = useState<PriceEdit>()

  if (previous.key !== key) {
    setPrevious({ key, search, min, max })
    if (edit) {
      const pricesChanged = previous.min !== min || previous.max !== max
      // Keep the text as typed when this edit is the source of the new URL.
      const matchesEdit = min === priceValue(edit.prices.min_price_minor) &&
        max === priceValue(edit.prices.max_price_minor)
      if (navigationType === 'POP' || previous.search !== search || (pricesChanged && !matchesEdit)) {
        setEdit(undefined)
      }
    }
  }

  const prices = edit?.prices ?? readPrices(params)
  const errors = edit?.errors

  const applyPrices = useEffectEvent((prices: PriceValues) => {
    const next = new URLSearchParams(params)
    const nextErrors: PriceErrors = {}

    for (const [field] of priceFields) {
      const value = priceValue(prices[field])
      if (value === null) nextErrors[field] = 'Enter a valid amount with up to two decimal places.'
      else setFilter(next, field, value)
    }

    const minimum = next.get('min_price_minor')
    const maximum = next.get('max_price_minor')
    if (!Object.keys(nextErrors).length && minimum !== null && maximum !== null && Number(minimum) > Number(maximum)) {
      nextErrors.max_price_minor = 'Enter an amount at least as high as the minimum.'
    }

    setEdit({ prices, errors: nextErrors })
    if (Object.keys(nextErrors).length || next.toString() === params.toString()) return

    next.delete('page')
    onChange(next)
  })

  useEffect(() => {
    if (!edit || edit.errors) return

    const timeout = window.setTimeout(() => applyPrices(edit.prices), priceDebounceMs)
    return () => window.clearTimeout(timeout)
  }, [edit])

  function updatePrice(field: keyof PriceValues, value: string) {
    setEdit({ prices: { ...prices, [field]: value } })
  }

  function updateFilter(field: string, value: string) {
    const next = new URLSearchParams(params)
    setFilter(next, field, value)
    next.delete('page')
    onChange(next)
  }

  function clear() {
    const next = new URLSearchParams(params)
    for (const field of filterFields) next.delete(field)
    next.delete('page')
    setEdit(undefined)
    onChange(next)
  }

  return (
    <div className="catalog-filters" role="group" aria-label="Catalog filters">
      <label>
        Platform
        <select className="ui-field" value={params.get('platform') ?? ''} onChange={(event) => updateFilter('platform', event.target.value)}>
          <option value="">All platforms</option>
          {Object.entries(platformLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label>
        Region
        <select className="ui-field" value={params.get('region') ?? ''} onChange={(event) => updateFilter('region', event.target.value)}>
          <option value="">All regions</option>
          {Object.entries(regionLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      {priceFields.map(([field, label]) => (
        <label key={field}>
          {label}
          <input className="ui-field" name={field} inputMode="decimal" value={prices[field]}
            aria-invalid={Boolean(errors?.[field])}
            aria-describedby={errors?.[field] ? field + '-error' : undefined}
            onChange={(event) => updatePrice(field, event.target.value)} />
          {errors?.[field] && <span id={field + '-error'} className="ui-field-error" role="alert">{errors[field]}</span>}
        </label>
      ))}
      <label>
        Sort by
        <select className="ui-field" value={params.get('sort') || (params.get('q')?.trim() ? '' : 'name')} onChange={(event) => updateFilter('sort', event.target.value)}>
          {params.get('q')?.trim() && <option value="">Relevance</option>}
          <option value="name">Name (A–Z)</option>
          <option value="price_asc">Price low to high</option>
          <option value="price_desc">Price high to low</option>
        </select>
      </label>
      <button type="button" className="ui-button ui-button-text catalog-clear" onClick={clear}>Clear filters</button>
    </div>
  )
}
