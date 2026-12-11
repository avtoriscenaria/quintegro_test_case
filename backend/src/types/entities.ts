export interface UserRecord {
  id: string;
  name: string;
}

export interface AuthRecord {
  userId: string;
  login: string;
  password: string;
}

export interface LoginRequest {
  login: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}

export interface ProductRecord {
  id: string;
  title: string;
  description: string;
  image: string;
}

export type CardBrand = 'visa' | 'mastercard';
export type PaymentMethod = CardBrand | 'apple_pay';

export interface ShippingAddressRecord {
  country: string;
  city: string;
  address: string;
  postalCode: string;
}

// Deliberately holds no full card number or CVC (PCI DSS: never store those).
// Once Stripe is integrated, this will hold a Stripe payment method/token instead.
export interface PaymentInfoRecord {
  method: PaymentMethod;
  cardLast4?: string;
  cardholderName?: string;
  expiryDate?: string;
}

export interface OrderRecord {
  orderId: string;
  userId: string;
  status: 'created' | 'submited' | 'finished';
  createAt: number;
  products: Array<{
    id: string;
    amount: number;
    price: number;
  }>;
  promo?: PromoEntity;
  shippingAddress?: ShippingAddressRecord;
  payment?: PaymentInfoRecord;
}

export interface OrderDTO {
  orderId: string;
  status: 'created' | 'submited' | 'finished';
  products: Array<{
    product: ProductRecord;
    amount: number;
    price: number;
  }>;
  promo?: PromoEntity;
  shippingAddress?: ShippingAddressRecord;
  payment?: PaymentInfoRecord;
}

export interface PromoEntity {
  id: string;
  discount: number;
  dueDate: number;
}

// A card bound to a user's account for reuse across future orders. Like
// PaymentInfoRecord, this deliberately holds no PAN/CVC — only a persistent
// gateway reference (cardRef) and non-sensitive display data. Once Stripe is
// integrated, cardRef becomes a Stripe PaymentMethod id attached to a Customer.
export interface SavedCardRecord {
  userId: string;
  cardRef: string;
  brand: CardBrand;
  last4: string;
  expiryDate: string;
  cardholderName: string;
}

// An address bound to a user's account for reuse across future orders.
export interface SavedAddressRecord {
  userId: string;
  country: string;
  city: string;
  address: string;
  postalCode: string;
}
