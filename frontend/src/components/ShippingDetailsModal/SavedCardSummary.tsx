import React from 'react'
import { CreditCard, Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SavedCard } from '@/lib/payments'

interface SavedCardSummaryProps {
  card: SavedCard
  disabled?: boolean
  isRemoving?: boolean
  onUseDifferentCard: () => void
  onRemove: () => void
}

const SavedCardSummary: React.FC<SavedCardSummaryProps> = ({
  card,
  disabled,
  isRemoving,
  onUseDifferentCard,
  onRemove,
}) => {
  return (
    <div className="space-y-3 rounded-lg border border-gray-200 p-4">
      <div className="flex items-center gap-3">
        <CreditCard className="h-5 w-5 text-gray-600" />
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-900">
            {card.brand === 'visa' ? 'Visa' : 'Mastercard'} •••• {card.last4}
          </p>
          <p className="text-xs text-gray-500">
            {card.cardholderName} · Expires {card.expiryDate}
          </p>
        </div>
      </div>

      <div className="flex gap-3 text-sm">
        <button
          type="button"
          onClick={onUseDifferentCard}
          disabled={disabled}
          className="text-blue-600 hover:underline disabled:opacity-50"
        >
          Use a different card
        </button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemove}
          disabled={disabled || isRemoving}
          className="h-auto p-0 text-red-600 hover:bg-transparent hover:text-red-700 hover:underline"
        >
          {isRemoving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
          Remove
        </Button>
      </div>
    </div>
  )
}

export default SavedCardSummary
