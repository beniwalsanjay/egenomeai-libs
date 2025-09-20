import type { IKeyValueStore } from './store.interface';
import type { StoreOptions } from '../types/cache.types';

/**
 * Store factory interface for creating cache stores
 */
export interface IStoreFactory {
  /**
   * Create a store instance based on options
   */
  createStore<V = unknown>(options: StoreOptions): Promise<IKeyValueStore<V>>;

  /**
   * Create a production-ready store
   */
  createProductionStore<V = unknown>(namespace?: string): Promise<IKeyValueStore<V>>;

  /**
   * Create a store from URL configuration
   */
  createStoreFromUrl<V = unknown>(url: string, namespace?: string): Promise<IKeyValueStore<V>>;
}