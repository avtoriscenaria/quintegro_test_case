import { OrderRecord, OrderDTO, ProductRecord, PromoEntity, PaymentMethod, PaymentInfoRecord, ShippingAddressRecord } from '../types/entities';
import { IOrderRepository, IProductRepository, IPromoRepository } from '../repositories/interfaces';
import { paymentGateway } from './paymentGateway';
import { SavedCardService } from './savedCardService';
import { SavedAddressService } from './savedAddressService';

export interface SubmitOrderOptions {
  // Vault the freshly-tokenized `card` after charging it, so it can be
  // reused (via useSavedCard) on future orders without re-entering details.
  saveCard?: boolean;
  // Charge the user's already-saved card instead of `card`.
  useSavedCard?: boolean;
  // Bind `shippingAddress` to the account for future purchases.
  saveAddress?: boolean;
  // Ship to the user's already-saved address instead of `shippingAddress`.
  useSavedAddress?: boolean;
}

export class NoSavedCardError extends Error {
  constructor() {
    super('No saved card on file');
    this.name = 'NoSavedCardError';
  }
}

export class NoSavedAddressError extends Error {
  constructor() {
    super('No saved address on file');
    this.name = 'NoSavedAddressError';
  }
}

export class OrderService {
  constructor(
    private orderRepository: IOrderRepository,
    private productRepository: IProductRepository,
    private promoRepository: IPromoRepository,
    private savedCardService: SavedCardService,
    private savedAddressService: SavedAddressService
  ) {}

  async getOrdersByUserId(userId: string): Promise<OrderDTO[]> {
    const orders = this.orderRepository.findByUserId(userId);
    return orders.map(order => this.transformToDTO(order));
  }

  async getOrderById(orderId: string, userId: string): Promise<OrderDTO | null> {
    const order = this.orderRepository.findById(orderId);
    
    if (!order) {
      return null;
    }

    if (order.userId !== userId) {
      return null;
    }

    return this.transformToDTO(order);
  }

  calculateOrderSum(products: Array<{id: string, amount: number, price: number}>, promoId?: string): number {
    const subtotal = products.reduce((total, product) => {
      return total + (product.amount * product.price);
    }, 0);

    if (!promoId) {
      return subtotal;
    }

    // Validate promo
    const promo = this.promoRepository.findById(promoId);
    if (!promo) {
      return subtotal; // Return original sum if promo not found
    }

    // Check if promo is expired
    const currentTime = Date.now();
    if (currentTime > promo.dueDate) {
      return subtotal; // Return original sum if promo expired
    }

    // Apply discount
    const discount = (subtotal * promo.discount) / 100;
    return subtotal - discount;
  }

  async deleteProductFromOrder(orderId: string, productId: string, userId: string): Promise<OrderDTO | null> {
    const order = this.orderRepository.findById(orderId);
    
    if (!order) {
      return null;
    }

    if (order.userId !== userId) {
      return null;
    }

    // Remove the product from the order
    const updatedProducts = order.products.filter(item => item.id !== productId);
    
    // If no products left, return null (order would be empty)
    if (updatedProducts.length === 0) {
      return null;
    }

    // Create updated order record
    const updatedOrder: OrderRecord = {
      ...order,
      products: updatedProducts
    };

    // Update the in-memory repository
    this.updateOrder(updatedOrder);

    // Transform to DTO and return
    return this.transformToDTO(updatedOrder);
  }

  async updateProductAmount(orderId: string, productId: string, newAmount: number, userId: string): Promise<OrderDTO | null> {
    const order = this.orderRepository.findById(orderId);
    
    if (!order) {
      return null;
    }

    if (order.userId !== userId) {
      return null;
    }

    // Update the product amount
    const updatedProducts = order.products.map(item => 
      item.id === productId 
        ? { ...item, amount: Math.max(1, Math.min(10, newAmount)) }
        : item
    );

    // Create updated order record
    const updatedOrder: OrderRecord = {
      ...order,
      products: updatedProducts
    };

    // Update the in-memory repository
    this.updateOrder(updatedOrder);

    // Transform to DTO and return
    return this.transformToDTO(updatedOrder);
  }

  async submitOrder(
    orderId: string,
    userId: string,
    shippingAddress: ShippingAddressRecord | undefined,
    paymentMethod: PaymentMethod,
    card?: { cardholderName: string; token: string },
    options: SubmitOrderOptions = {}
  ): Promise<boolean> {
    const order = this.orderRepository.findById(orderId);

    if (!order) {
      return false;
    }

    if (order.userId !== userId) {
      return false;
    }

    // Check if order is in 'created' status
    if (order.status !== 'created') {
      return false;
    }

    let resolvedShippingAddress: ShippingAddressRecord;
    if (options.useSavedAddress) {
      const saved = this.savedAddressService.getSavedAddress(userId);
      if (!saved) {
        throw new NoSavedAddressError();
      }
      resolvedShippingAddress = {
        country: saved.country,
        city: saved.city,
        address: saved.address,
        postalCode: saved.postalCode,
      };
    } else {
      if (!shippingAddress) {
        throw new Error('Shipping address is required');
      }
      resolvedShippingAddress = shippingAddress;
      if (options.saveAddress) {
        this.savedAddressService.saveAddress(userId, shippingAddress);
      }
    }

    // We only ever hold a payment gateway token/reference here, never the
    // PAN/CVC (PCI DSS). The gateway resolves it to masked display data.
    // This will be replaced by a real Stripe charge once integrated.
    let payment: PaymentInfoRecord = { method: paymentMethod };
    if (options.useSavedCard) {
      const saved = this.savedCardService.getSavedCard(userId);
      if (!saved) {
        throw new NoSavedCardError();
      }
      const charge = await paymentGateway.chargeSavedCard(saved.cardRef);
      payment = {
        method: paymentMethod,
        cardholderName: saved.cardholderName,
        cardLast4: charge.last4,
        expiryDate: charge.expiryDate,
      };
    } else if (card) {
      if (options.saveCard) {
        const saved = await this.savedCardService.saveCard(userId, card.cardholderName, card.token);
        const charge = await paymentGateway.chargeSavedCard(saved.cardRef);
        payment = {
          method: paymentMethod,
          cardholderName: saved.cardholderName,
          cardLast4: charge.last4,
          expiryDate: charge.expiryDate,
        };
      } else {
        const charge = await paymentGateway.chargeCardToken(card.token);
        payment = {
          method: paymentMethod,
          cardholderName: card.cardholderName,
          cardLast4: charge.last4,
          expiryDate: charge.expiryDate,
        };
      }
    }

    // Update order status to 'submited'
    const updatedOrder: OrderRecord = {
      ...order,
      status: 'submited',
      shippingAddress: resolvedShippingAddress,
      payment
    };

    // Update the in-memory repository
    this.updateOrder(updatedOrder);
    return true;
  }

  private updateOrder(updatedOrder: OrderRecord): void {
    // Update the order in the in-memory repository
    // This method should be called whenever order state changes
    this.orderRepository.update(updatedOrder);
    console.log(`Order ${updatedOrder.orderId} updated in repository`);
  }

  private transformToDTO(order: OrderRecord): OrderDTO {
    const products = order.products.map(item => {
      const product = this.productRepository.findById(item.id);
      if (!product) {
        throw new Error(`Product with id ${item.id} not found`);
      }
      
      return {
        product,
        amount: Math.max(1, Math.min(10, item.amount)), // Ensure amount is between 1-10
        price: item.price
      };
    });

    // Remove duplicates and sum amounts for same products
    const uniqueProducts = new Map<string, { product: ProductRecord; amount: number; price: number }>();
    
    products.forEach(item => {
      const existing = uniqueProducts.get(item.product.id);
      if (existing) {
        existing.amount = Math.min(10, existing.amount + item.amount);
        // Keep the first price encountered for the product
        if (!existing.price) {
          existing.price = item.price;
        }
      } else {
        uniqueProducts.set(item.product.id, item);
      }
    });

    return {
      orderId: order.orderId,
      status: order.status,
      products: Array.from(uniqueProducts.values()),
      shippingAddress: order.shippingAddress,
      payment: order.payment
    };
  }
}
