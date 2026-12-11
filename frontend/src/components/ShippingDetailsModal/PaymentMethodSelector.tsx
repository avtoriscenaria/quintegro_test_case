import React from 'react'
import { CreditCard, Apple } from 'lucide-react'
import { cn } from '@/lib/utils'

const optionClasses = (isSelected: boolean) =>
  cn(
    'flex flex-col items-center justify-center gap-1.5 rounded-lg border px-3 py-3 text-sm font-medium transition-colors',
    isSelected
      ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
      : 'border-gray-300 text-gray-700 hover:bg-gray-50'
  )

// Visa and Mastercard are combined into a single "Card payment" option,
// selected by default. Apple Pay isn't wired up yet, so selecting it just
// shows a heads-up instead of changing the active payment method.
const PaymentMethodSelector: React.FC = () => {
  const handleApplePayClick = () => {
    window.alert('Apple Pay: будет реализовано скоро')
  }

  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium text-gray-900">Payment method</span>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" aria-pressed={true} className={optionClasses(true)}>
          <CreditCard className="h-5 w-5" />
          Card payment
        </button>
        <button
          type="button"
          onClick={handleApplePayClick}
          aria-pressed={false}
          className={optionClasses(false)}
        >
          <Apple className="h-5 w-5" />
          Apple Pay
        </button>
      </div>
    </div>
  )
}

export default PaymentMethodSelector
