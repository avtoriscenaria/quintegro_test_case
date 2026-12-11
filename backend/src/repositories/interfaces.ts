import { UserRecord, AuthRecord, OrderRecord, ProductRecord, PromoEntity, SavedCardRecord, SavedAddressRecord } from '../types/entities';

export interface IUserRepository {
  findById(id: string): UserRecord | undefined;
  findAll(): UserRecord[];
}

export interface IAuthRepository {
  findByLogin(login: string): AuthRecord | undefined;
  findByLoginAndPassword(login: string, password: string): AuthRecord | undefined;
  findAll(): AuthRecord[];
}

export interface IOrderRepository {
  findById(orderId: string): OrderRecord | undefined;
  findByUserId(userId: string): OrderRecord[];
  findAll(): OrderRecord[];
  update(order: OrderRecord): void;
}

export interface IProductRepository {
  findById(id: string): ProductRecord | undefined;
  findAll(): ProductRecord[];
}

export interface IPromoRepository {
  findById(id: string): PromoEntity | undefined;
  findAll(): PromoEntity[];
}

export interface ISavedCardRepository {
  findByUserId(userId: string): SavedCardRecord | undefined;
  save(record: SavedCardRecord): void;
  deleteByUserId(userId: string): void;
}

export interface ISavedAddressRepository {
  findByUserId(userId: string): SavedAddressRecord | undefined;
  save(record: SavedAddressRecord): void;
  deleteByUserId(userId: string): void;
}
