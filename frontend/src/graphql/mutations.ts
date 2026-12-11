import { gql } from '@apollo/client';

// Mutation for user login
export const LOGIN = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      token
    }
  }
`;

// Mutation to submit an order
export const SUBMIT_ORDER = gql`
  mutation SubmitOrder(
    $orderId: ID!
    $shippingAddress: AddressInput
    $paymentMethod: PaymentMethod!
    $card: CardPaymentInput
    $saveCard: Boolean
    $useSavedCard: Boolean
    $saveAddress: Boolean
    $useSavedAddress: Boolean
  ) {
    submitOrder(
      orderId: $orderId
      shippingAddress: $shippingAddress
      paymentMethod: $paymentMethod
      card: $card
      saveCard: $saveCard
      useSavedCard: $useSavedCard
      saveAddress: $saveAddress
      useSavedAddress: $useSavedAddress
    )
  }
`;

// Mutation to unlink the saved card from the account
export const REMOVE_SAVED_CARD = gql`
  mutation RemoveSavedCard {
    removeSavedCard
  }
`;

// Mutation to unlink the saved address from the account
export const REMOVE_SAVED_ADDRESS = gql`
  mutation RemoveSavedAddress {
    removeSavedAddress
  }
`;

// Mutation to delete a product from an order
export const DELETE_PRODUCT_FROM_ORDER = gql`
  mutation DeleteProductFromOrder($orderId: ID!, $productId: ID!) {
    deleteProductFromOrder(orderId: $orderId, productId: $productId) {
      orderId
      status
      products {
        product {
          id
          title
          description
          image
        }
        amount
        price
      }
      promo {
        id
        discount
        dueDate
      }
    }
  }
`;
