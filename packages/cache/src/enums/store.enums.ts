/**
 * Store type enumeration
 */
export enum StoreType {
  IN_MEMORY = 'IN_MEMORY',
  ENHANCED_MEMORY = 'ENHANCED_MEMORY',
  REDIS = 'REDIS',
  MULTI_TIER = 'MULTI_TIER',
  NAMESPACED = 'NAMESPACED',
}

/**
 * Eviction policy enumeration
 */
export enum EvictionPolicy {
  LRU = 'LRU',
  LFU = 'LFU',
  FIFO = 'FIFO',
  RANDOM = 'RANDOM',
}
