export const orderDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

export function formatOrderAmount(minor: number, currency: string) {
  const format = new Intl.NumberFormat(undefined, { style: 'currency', currency, currencyDisplay: 'symbol' })
  return format.format(minor / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2))
}
