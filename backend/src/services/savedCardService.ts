import { SavedCardRecord } from '../types/entities';
import { ISavedCardRepository } from '../repositories/interfaces';
import { PaymentGateway } from './paymentGateway';

export class SavedCardService {
  constructor(
    private savedCardRepository: ISavedCardRepository,
    private paymentGateway: PaymentGateway
  ) {}

  getSavedCard(userId: string): SavedCardRecord | null {
    return this.savedCardRepository.findByUserId(userId) ?? null;
  }

  async saveCard(userId: string, cardholderName: string, token: string): Promise<SavedCardRecord> {
    const vaulted = await this.paymentGateway.vaultCardToken(token);
    const record: SavedCardRecord = {
      userId,
      cardRef: vaulted.cardRef,
      brand: vaulted.brand,
      last4: vaulted.last4,
      expiryDate: vaulted.expiryDate,
      cardholderName,
    };
    this.savedCardRepository.save(record);
    return record;
  }

  removeSavedCard(userId: string): void {
    this.savedCardRepository.deleteByUserId(userId);
  }
}
