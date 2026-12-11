import { gql } from 'apollo-server-express';

export const typeDefs = gql`
  type Product {
    id: ID!
    title: String!
    description: String!
    image: String!
  }

  type OrderItem {
    product: Product!
    amount: Int!
    price: Float!
  }

  type Promo {
    id: ID!
    discount: Int!
    dueDate: Float!
  }

  type ShippingAddress {
    country: String!
    city: String!
    address: String!
    postalCode: String!
  }

  type PaymentInfo {
    method: PaymentMethod!
    cardLast4: String
    cardholderName: String
    expiryDate: String
  }

  type Order {
    orderId: ID!
    status: OrderStatus!
    products: [OrderItem!]!
    promo: Promo
    shippingAddress: ShippingAddress
    payment: PaymentInfo
  }

  enum OrderStatus {
    created
    submited
    finished
  }

  enum PaymentMethod {
    visa
    mastercard
    apple_pay
  }

  input ProductInput {
    id: ID!
    amount: Int!
    price: Float!
  }

  input LoginInput {
    login: String!
    password: String!
  }

  input AddressInput {
    country: String!
    city: String!
    address: String!
    postalCode: String!
  }

  # The PAN/CVC are tokenized client-side and never reach this API — only an
  # opaque token plus the (non-sensitive) cardholder name are sent. Swap the
  # token's producer/consumer for Stripe once that's wired up.
  input CardPaymentInput {
    cardholderName: String!
    token: String!
  }

  # A card bound to the user's account. Like PaymentInfo, this never exposes
  # the PAN/CVC — only non-sensitive display data.
  type SavedCard {
    brand: PaymentMethod!
    last4: String!
    expiryDate: String!
    cardholderName: String!
  }

  # An address bound to the user's account for reuse across future orders.
  type SavedAddress {
    country: String!
    city: String!
    address: String!
    postalCode: String!
  }

  type LoginResponse {
    token: String!
  }

  type Query {
    orders: [Order!]!
    order(orderId: ID!): Order
    orderSum(orderId: ID!, products: [ProductInput!]!, promo: String): Float!
    promo(promoId: ID!): Promo
    savedCard: SavedCard
    savedAddress: SavedAddress
  }

  type Mutation {
    login(input: LoginInput!): LoginResponse!
    submitOrder(
      orderId: ID!
      shippingAddress: AddressInput
      paymentMethod: PaymentMethod!
      card: CardPaymentInput
      # Vaults \`card\` after charging it, so it can be reused via useSavedCard.
      saveCard: Boolean
      # Charges the user's previously saved card instead of \`card\`.
      useSavedCard: Boolean
      # Saves \`shippingAddress\` to the account for reuse via useSavedAddress.
      saveAddress: Boolean
      # Ships to the user's previously saved address instead of \`shippingAddress\`.
      useSavedAddress: Boolean
    ): Boolean!
    deleteProductFromOrder(orderId: ID!, productId: ID!): Order
    removeSavedCard: Boolean!
    removeSavedAddress: Boolean!
  }
`;
