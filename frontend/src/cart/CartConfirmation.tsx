import { Check } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'

export function CartConfirmation({ count, message, dismiss }: {
  count: number
  message: string
  dismiss: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    element.showModal()
    return () => element.close()
  }, [])

  function close() {
    dialog.current?.close()
    dismiss()
  }

  return (
    <dialog ref={dialog} className="cart-confirmation" aria-labelledby="cart-confirmation-title"
      aria-describedby="cart-confirmation-details"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}>
      <div className="cart-confirmation-content">
        <Check size={44} className="text-feedback-positive" aria-hidden="true" />
        <h2 id="cart-confirmation-title" className="text-2xl font-extrabold">Added to cart</h2>
        <div id="cart-confirmation-details">
          <p>{message}</p>
          <p className="mt-1 text-sm text-navigation">You have {count} {count === 1 ? 'item' : 'items'} in your cart.</p>
        </div>
        <div className="cart-confirmation-actions">
          <button type="button" className="ui-button ui-button-primary font-extrabold" onClick={close}>
            Continue shopping
          </button>
          <Link className="ui-button ui-button-secondary font-extrabold" to="/cart" onClick={close}>View cart</Link>
        </div>
      </div>
    </dialog>
  )
}
