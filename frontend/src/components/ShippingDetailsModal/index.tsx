import React, { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery } from '@apollo/client'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogCloseButton,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import AddressFields, { AddressField } from './AddressFields'
import PaymentMethodSelector from './PaymentMethodSelector'
import CardDetailsFields, { CardDetailsFieldsHandle } from './CardDetailsFields'
import SavedCardSummary from './SavedCardSummary'
import { PaymentMethod, isCardPaymentMethod } from './constants'
import { CardDeclinedError, CardToken, CardValidationError, SavedCard } from '@/lib/payments'
import { GET_SAVED_CARD } from '@/graphql/queries'
import { REMOVE_SAVED_CARD } from '@/graphql/mutations'

export interface ShippingDetails {
  country: string
  city: string
  address: string
  postalCode: string
  paymentMethod: PaymentMethod | ''
  // Populated by tokenizing the card details right before submit. The raw
  // card number/CVC are never part of this (or any other) app state.
  cardToken?: CardToken
  // Charge the card already bound to the account instead of cardToken.
  useSavedCard?: boolean
  // Bind the freshly-tokenized card to the account for future purchases.
  saveCard?: boolean
}

interface ShippingDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (details: ShippingDetails) => Promise<void>
}

type FormErrors = Partial<
  Record<Exclude<keyof ShippingDetails, 'cardToken' | 'useSavedCard' | 'saveCard'>, string>
>

const INITIAL_FORM: ShippingDetails = {
  country: '',
  city: '',
  address: '',
  postalCode: '',
  paymentMethod: '',
}

const ShippingDetailsModal: React.FC<ShippingDetailsModalProps> = ({
  open,
  onOpenChange,
  onSubmit,
}) => {
  const [form, setForm] = useState<ShippingDetails>(INITIAL_FORM)
  const [errors, setErrors] = useState<FormErrors>({})
  const [isCheckingCard, setIsCheckingCard] = useState(false)
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [useDifferentCard, setUseDifferentCard] = useState(false)
  const [saveNewCard, setSaveNewCard] = useState(false)
  const cardFieldsRef = useRef<CardDetailsFieldsHandle>(null)
  const isBusy = isCheckingCard || isSubmittingOrder

  const { data: savedCardData, loading: savedCardLoading, refetch: refetchSavedCard } = useQuery<{
    savedCard: SavedCard | null
  }>(GET_SAVED_CARD, { skip: !open, fetchPolicy: 'network-only' })
  const savedCard = savedCardData?.savedCard ?? null

  const [removeSavedCard, { loading: isRemovingSavedCard }] = useMutation(REMOVE_SAVED_CARD, {
    onCompleted: () => refetchSavedCard(),
  })

  useEffect(() => {
    if (!open) {
      setUseDifferentCard(false)
      setSaveNewCard(false)
    }
  }, [open])

  const resetAndClose = () => {
    setForm(INITIAL_FORM)
    setErrors({})
    setIsCheckingCard(false)
    setIsSubmittingOrder(false)
    setSubmitError(null)
    setUseDifferentCard(false)
    setSaveNewCard(false)
    onOpenChange(false)
  }

  const handleAddressFieldChange =
    (field: AddressField) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const rawValue = event.target.value
      const value = field === 'postalCode' ? rawValue.replace(/\D/g, '') : rawValue
      setForm((prev) => ({ ...prev, [field]: value }))
      // Clear the field's error as soon as the user starts fixing it
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }

  const handleSelectPaymentMethod = (method: PaymentMethod) => {
    setForm((prev) => ({ ...prev, paymentMethod: method }))
    setErrors((prev) => ({ ...prev, paymentMethod: undefined }))
  }

  const validate = (values: ShippingDetails): FormErrors => {
    const nextErrors: FormErrors = {}
    if (!values.country.trim()) nextErrors.country = 'Country is required'
    if (!values.city.trim()) nextErrors.city = 'City is required'
    if (!values.address.trim()) nextErrors.address = 'Address is required'
    if (!values.postalCode.trim()) nextErrors.postalCode = 'Postal code is required'
    else if (!/^\d+$/.test(values.postalCode.trim()))
      nextErrors.postalCode = 'Postal code must contain digits only'
    if (!values.paymentMethod) nextErrors.paymentMethod = 'Payment method is required'
    return nextErrors
  }

  const willUseSavedCard = isCardPaymentMethod(form.paymentMethod) && Boolean(savedCard) && !useDifferentCard

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)

    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    let cardToken: CardToken | undefined
    if (isCardPaymentMethod(form.paymentMethod) && !willUseSavedCard) {
      setIsCheckingCard(true)
      try {
        // Card validation + the (stubbed) tokenization/check run here.
        // Replace stubPaymentGateway's body with real Stripe.js once wired up.
        cardToken = await cardFieldsRef.current?.tokenize()
      } catch (error) {
        if (error instanceof CardValidationError || error instanceof CardDeclinedError) {
          // Field- or decline-level feedback is already shown by
          // CardDetailsFields; let the user correct and resubmit.
          return
        }
        throw error
      } finally {
        setIsCheckingCard(false)
      }
    }

    setIsSubmittingOrder(true)
    try {
      // Wait for the actual order submission (and card charge/save on the
      // backend) before closing — otherwise a failed submit looks identical
      // to a successful one.
      await onSubmit({
        ...form,
        paymentMethod: willUseSavedCard && savedCard ? savedCard.brand : form.paymentMethod,
        cardToken,
        useSavedCard: willUseSavedCard,
        saveCard: isCardPaymentMethod(form.paymentMethod) && !willUseSavedCard && saveNewCard,
      })
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Failed to submit order. Please try again.'
      )
      return
    } finally {
      setIsSubmittingOrder(false)
    }

    resetAndClose()
  }

  const handleRemoveSavedCard = async () => {
    await removeSavedCard()
    setUseDifferentCard(false)
  }

  return (
    <Dialog open={open} onOpenChange={resetAndClose}>
      <DialogContent>
        <DialogCloseButton onClick={resetAndClose} />
        <DialogHeader>
          <DialogTitle>Shipping details</DialogTitle>
          <DialogDescription>
            Please provide your shipping details to submit the order.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <AddressFields
            values={form}
            errors={errors}
            onChange={handleAddressFieldChange}
          />

          <PaymentMethodSelector
            selected={form.paymentMethod}
            onSelect={handleSelectPaymentMethod}
            error={errors.paymentMethod}
          />

          {isCardPaymentMethod(form.paymentMethod) && (
            <>
              {savedCardLoading ? (
                <p className="text-sm text-gray-600">Checking for a saved card…</p>
              ) : willUseSavedCard && savedCard ? (
                <SavedCardSummary
                  card={savedCard}
                  disabled={isBusy}
                  isRemoving={isRemovingSavedCard}
                  onUseDifferentCard={() => setUseDifferentCard(true)}
                  onRemove={handleRemoveSavedCard}
                />
              ) : (
                <>
                  <CardDetailsFields
                    ref={cardFieldsRef}
                    brand={form.paymentMethod}
                    disabled={isBusy}
                  />
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={saveNewCard}
                      onChange={(event) => setSaveNewCard(event.target.checked)}
                      disabled={isBusy}
                      className="h-4 w-4 rounded border-gray-300"
                    />
                    Save this card for future purchases
                  </label>
                </>
              )}
              {isCheckingCard && (
                <p className="text-sm text-gray-600">Card info checking</p>
              )}
            </>
          )}

          {isSubmittingOrder && (
            <p className="text-sm text-gray-600">Submitting order…</p>
          )}
          {submitError && <p className="text-sm text-red-600">{submitError}</p>}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={resetAndClose}
              disabled={isBusy}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white"
              disabled={isBusy}
            >
              Confirm
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default ShippingDetailsModal
