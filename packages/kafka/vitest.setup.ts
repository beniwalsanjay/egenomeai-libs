/**
 * @file Vitest Setup
 * Global test setup for Kafka package
 */

import 'reflect-metadata';

// Mock KafkaJS for testing
vi.mock('kafkajs', () => ({
  Kafka: vi.fn().mockImplementation(() => ({
    producer: vi.fn().mockReturnValue({
      connect: vi.fn().mockResolvedValue(undefined),
      disconnect: vi.fn().mockResolvedValue(undefined),
      send: vi.fn().mockResolvedValue([{ partition: 0, offset: '123' }]),
      on: vi.fn(),
    }),
  })),
  CompressionTypes: {
    None: 0,
    GZIP: 1,
    Snappy: 2,
    LZ4: 3,
    ZSTD: 4,
  },
}));

// Mock Schema Registry
vi.mock('@kafkajs/confluent-schema-registry', () => ({
  SchemaRegistry: vi.fn().mockImplementation(() => ({
    encode: vi.fn().mockResolvedValue(Buffer.from('encoded-data')),
    getSchema: vi.fn().mockResolvedValue({ type: 'record', name: 'TestSchema' }),
    getLatestSchemaMetadata: vi.fn().mockResolvedValue({ id: 1, version: 1, schema: {} }),
    getRegistryId: vi.fn().mockResolvedValue(1),
    getSubjects: vi.fn().mockResolvedValue(['test-subject']),
  })),
}));

// Mock Snappy compression
vi.mock('snappyjs', () => ({
  compress: vi.fn().mockReturnValue(Buffer.from('compressed')),
  uncompress: vi.fn().mockReturnValue(Buffer.from('uncompressed')),
}));
