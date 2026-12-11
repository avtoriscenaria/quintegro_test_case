import { SavedAddressRecord, ShippingAddressRecord } from '../types/entities';
import { ISavedAddressRepository } from '../repositories/interfaces';

export class SavedAddressService {
  constructor(private savedAddressRepository: ISavedAddressRepository) {}

  getSavedAddress(userId: string): SavedAddressRecord | null {
    return this.savedAddressRepository.findByUserId(userId) ?? null;
  }

  saveAddress(userId: string, address: ShippingAddressRecord): SavedAddressRecord {
    const record: SavedAddressRecord = { userId, ...address };
    this.savedAddressRepository.save(record);
    return record;
  }

  removeSavedAddress(userId: string): void {
    this.savedAddressRepository.deleteByUserId(userId);
  }
}
