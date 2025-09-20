import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  createMemoryStore,
  createProductionStore,
  StoreFactory,
  StoreType,
  cacheItem,
  EnhancedMemoryStore,
  type IKeyValueStore,
  getGlobalConfig,
  CACHE_TYPES,  FACTORY_TYPES,
} from '../src/index';

describe('Cache Module', () => {
  describe('Store Factory', () => {
    it('should create memory store', async () => {
      const { container } = await import('@egenomeai-libs/cache');
      const factory = container.get<StoreFactory>(FACTORY_TYPES.StoreFactory);
      const store = await factory.createStore({
        type: StoreType.ENHANCED_MEMORY,
        memoryConfig: {
          maxItems: 100,
          maxMemoryBytes: 1024 * 1024,
          defaultTtl: 60000,
        },
      });

      expect(store).toBeDefined();

      // Test basic operations
      const setResult = await store.set('test-key', 'test-value');
      expect(setResult.ok).toBe(true);

      const getResult = await store.get('test-key');
      expect(getResult.ok).toBe(true);
      if(getResult.ok) expect(getResult.value).toBe('test-value');

      await store.close();
    });

    it('should create production store', async () => {
      const { container } = await import('@egenomeai-libs/cache');
      const factory = container.get<StoreFactory>(FACTORY_TYPES.StoreFactory);
      const store = await factory.createProductionStore('test-namespace');

      expect(store).toBeDefined();

      // Test basic operations
      const setResult = await store.set('prod-key', { data: 'production' });
      if (!setResult.ok) {
        console.error('Set operation failed:', setResult.error);
      }
      expect(setResult.ok).toBe(true);

      const getResult = await store.get('prod-key');
      expect(getResult.ok).toBe(true);
      if(getResult.ok) expect(getResult.value).toEqual({ data: 'production' });

      await store.close();
    });
  });

  describe('Enhanced Memory Store', () => {
    let store: IKeyValueStore<string>;

    beforeEach(async () => {
      store = new EnhancedMemoryStore<string>({
        maxItems: 100,
        maxMemoryBytes: 1024 * 1024,
        defaultTtl: 60000,
        autoCleanup: false,
      });
    });

    afterEach(async () => {
      if (store) {
        await store.close();
      }
    });

    it('should store and retrieve values', async () => {
      const setResult = await store.set('key1', 'value1');
      expect(setResult.ok).toBe(true);

      const getResult = await store.get('key1');
      expect(getResult.ok).toBe(true);
      if(getResult.ok) expect(getResult.value).toBe('value1');
    });

    it('should handle non-existent keys', async () => {
      const getResult = await store.get('non-existent');
      expect(getResult.ok).toBe(true);
      if(getResult.ok) expect(getResult.value).toBeUndefined();
    });

    it('should delete values', async () => {
      await store.set('key2', 'value2');

      const deleteResult = await store.delete('key2');
      expect(deleteResult.ok).toBe(true);
      if(deleteResult.ok) expect(deleteResult.value).toBe(true);

      const getResult = await store.get('key2');
      expect(getResult.ok).toBe(true);
      if(getResult.ok) expect(getResult.value).toBeUndefined();
    });

    it('should handle TTL expiration', async () => {
      const setResult = await store.set('ttl-key', 'ttl-value', { ttlMs: 100 });
      expect(setResult.ok).toBe(true);

      // Immediate get should work
      let getResult = await store.get('ttl-key');
      expect(getResult.ok).toBe(true);
      if(getResult.ok) expect(getResult.value).toBe('ttl-value');

      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 150));

      getResult = await store.get('ttl-key');
      expect(getResult.ok).toBe(true);
      if(getResult.ok) expect(getResult.value).toBeUndefined();
    });

    it('should clear all values', async () => {
      await store.set('key1', 'value1');
      await store.set('key2', 'value2');

      const clearResult = await store.clear();
      expect(clearResult.ok).toBe(true);

      const stats = await store.getStats();
      expect(stats.ok).toBe(true);
      if(stats.ok) expect(stats.value?.keyCount).toBe(0);
    });

    it('should provide statistics', async () => {
      await store.set('stats-key', 'stats-value');
      await store.get('stats-key');

      const stats = await store.getStats();
      expect(stats.ok).toBe(true);
      if(stats.ok) expect(stats.value).toBeDefined();
      if(stats.ok) expect(stats.value?.keyCount).toBe(1);
      if(stats.ok) expect(stats.value?.hits).toBeGreaterThan(0);
    });
  });

  describe('Convenience Functions', () => {
    it('should create memory store via convenience function', async () => {
      const store = await createMemoryStore<string>({
        maxItems: 50,
        defaultTtl: 30000,
      });

      expect(store).toBeDefined();

      const setResult = await store.set('convenience-key', 'convenience-value');
      expect(setResult.ok).toBe(true);

      const getResult = await store.get('convenience-key');
      expect(getResult.ok).toBe(true);
      if(getResult.ok) expect(getResult.value).toBe('convenience-value');

      await store.close();
    });

    it('should create production store via convenience function', async () => {
      const store = await createProductionStore<any>('convenience-namespace');

      expect(store).toBeDefined();

      const setResult = await store.set('prod-convenience', { test: true });
      if (!setResult.ok) {
        console.error('Set operation failed (convenience):', setResult.error);
      }
      expect(setResult.ok).toBe(true);

      const getResult = await store.get('prod-convenience');
      expect(getResult.ok).toBe(true);
      if(getResult.ok) expect(getResult.value).toEqual({ test: true });

      await store.close();
    });
  });

  describe('High-Level Use Cases', () => {
    let store: IKeyValueStore<string>;

    beforeEach(async () => {
      store = await createMemoryStore<string>({
        maxItems: 100,
        defaultTtl: 60000,
      });
    });

    afterEach(async () => {
      await store.close();
    });

    it('should handle cacheItem use case', async () => {
      let fetchCount = 0;
      const fetcher = async () => {
        fetchCount++;
        return `fetched-value-${fetchCount}`;
      };

      // First call should fetch
      const result1 = await cacheItem({
        store,
        key: 'cache-item-key',
        fetcher,
        options: { ttlMs: 60000 },
      });

      expect(result1.ok).toBe(true);
      if(result1.ok) expect(result1.value?.value).toBe('fetched-value-1');
      if(result1.ok) expect(result1.value?.fromCache).toBe(false);
      expect(fetchCount).toBe(1);

      // Second call should use cache
      const result2 = await cacheItem({
        store,
        key: 'cache-item-key',
        fetcher,
        options: { ttlMs: 60000 },
      });

      expect(result2.ok).toBe(true);
      if(result2.ok) expect(result2.value?.value).toBe('fetched-value-1');
      if(result2.ok) expect(result2.value?.fromCache).toBe(true);
      expect(fetchCount).toBe(1); // Should not have fetched again
    });
  });

  describe('Configuration Management', () => {
    it('should allow global configuration', () => {
      const config = getGlobalConfig();

      config.updateConfig({
        defaultTtlMs: 120000,
        debug: true,
      });

      expect(config.get('defaultTtlMs')).toBe(120000);
      expect(config.get('debug')).toBe(true);
    });
  });

  describe('Batch Operations', () => {
    let store: IKeyValueStore<string>;

    beforeEach(async () => {
      store = await createMemoryStore<string>();
    });

    afterEach(async () => {
      await store.close();
    });

    it('should handle batch set operations', async () => {
      const operations = [
        { key: 'batch1', value: 'value1' },
        { key: 'batch2', value: 'value2' },
        { key: 'batch3', value: 'value3' },
      ];

      const result = await store.mset(operations);
      expect(result.ok).toBe(true);
      if(result.ok) expect(result.value?.successful.length).toBe(3);

      // Verify all values were set
      const getResult = await store.mget(['batch1', 'batch2', 'batch3']);
      expect(getResult.ok).toBe(true);
      if(getResult.ok) expect(getResult.value?.size).toBe(3);
      if(getResult.ok) expect(getResult.value?.get('batch1')).toBe('value1');
      if(getResult.ok) expect(getResult.value?.get('batch2')).toBe('value2');
      if(getResult.ok) expect(getResult.value?.get('batch3')).toBe('value3');
    });

    it('should handle batch delete operations', async () => {
      // Set up some values
      await store.mset([
        { key: 'del1', value: 'value1' },
        { key: 'del2', value: 'value2' },
        { key: 'del3', value: 'value3' },
      ]);

      // Delete some of them
      const deleteResult = await store.mdel(['del1', 'del3']);
      expect(deleteResult.ok).toBe(true);
      if(deleteResult.ok) expect(deleteResult.value?.successful).toContain('del1');
      if(deleteResult.ok) expect(deleteResult.value?.successful).toContain('del3');

      // Verify deletions
      const getResult = await store.mget(['del1', 'del2', 'del3']);
      expect(getResult.ok).toBe(true);
      if(getResult.ok) expect(getResult.value?.has('del1')).toBe(false);
      if(getResult.ok) expect(getResult.value?.has('del2')).toBe(true);
      if(getResult.ok) expect(getResult.value?.has('del3')).toBe(false);
    });
  });
});
