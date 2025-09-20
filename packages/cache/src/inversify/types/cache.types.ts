/**
 * Cache and Store Types for Dependency Injection
 * Following payment service naming conventions
 */
export const CACHE_TYPES = {
  ICacheService: Symbol.for('ICacheService'),
  CacheService: Symbol.for('CacheService'),
  CacheItemService: Symbol.for('CacheItemService'),
};

export const STORE_TYPES = {
  IKeyValueStore: Symbol.for('IKeyValueStore'),
  IEvictableStore: Symbol.for('IEvictableStore'),
  ITransactionalStore: Symbol.for('ITransactionalStore'),
  IObservableStore: Symbol.for('IObservableStore'),
  InMemoryStore: Symbol.for('InMemoryStore'),
  EnhancedMemoryStore: Symbol.for('EnhancedMemoryStore'),
  RedisStore: Symbol.for('RedisStore'),
  EnhancedRedisStore: Symbol.for('EnhancedRedisStore'),
  MultiTierStore: Symbol.for('MultiTierStore'),
  NamespacedStore: Symbol.for('NamespacedStore'),
};

export const FACTORY_TYPES = {
  IStoreFactory: Symbol.for('IStoreFactory'),
  StoreFactory: Symbol.for('StoreFactory'),
};
