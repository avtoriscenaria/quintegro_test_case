export type PaymentMethod = 'visa' | 'mastercard' | 'apple_pay'

export const isCardPaymentMethod = (
  method: PaymentMethod | ''
): method is 'visa' | 'mastercard' => method === 'visa' || method === 'mastercard'
