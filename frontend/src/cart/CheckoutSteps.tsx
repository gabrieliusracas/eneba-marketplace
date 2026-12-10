import { Check } from 'lucide-react'
import { Link } from 'react-router'

const steps = ['Cart', 'Payment', 'Get your product'] as const

export function CheckoutSteps({ current }: { current: typeof steps[number] }) {
  const active = steps.indexOf(current)

  return (
    <ol className="checkout-steps" aria-label="Checkout steps">
      {steps.map((label, index) => {
        const complete = index < active
        const content = <>
          <span className="checkout-step-marker" aria-hidden="true">
            {complete ? <Check size={14} /> : index + 1}
          </span>
          <span>{label}{complete && <span className="sr-only"> (completed)</span>}</span>
        </>
        return (
          <li key={label} aria-current={index === active ? 'step' : undefined} data-complete={complete}>
            {label === 'Cart' && complete
              ? <Link className="checkout-step ui-button-text" to="/cart">{content}</Link>
              : <span className="checkout-step">{content}</span>}
          </li>
        )
      })}
    </ol>
  )
}
