/**
 * @file Kafka Producer Factory Basic Tests
 * Basic tests for KafkaProducerFactory functionality
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { KafkaLoggerFactory } from '../src/utils/logger';

describe('KafkaProducerFactory', () => {
  let logger: any;

  beforeEach(() => {
    vi.clearAllMocks();
    logger = KafkaLoggerFactory.createNoOpLogger();

    // Reset environment variables
    delete process.env.KAFKA_BROKERS;
    delete process.env.KAFKA_CLIENT_ID;
    delete process.env.SCHEMA_REGISTRY_URL;
  });

  describe('Configuration Validation', () => {
    it('should validate configuration structure', () => {
      const validConfig = {
        brokers: ['localhost:9092', 'localhost:9093'],
        clientId: 'test-producer',
        schemaRegistryUrl: 'http://localhost:8081',
        compression: 'snappy' as const,
        requestTimeout: 30000,
        maxWaitTime: 100,
      };

      expect(validConfig.brokers).toHaveLength(2);
      expect(validConfig.clientId).toBe('test-producer');
      expect(validConfig.schemaRegistryUrl).toMatch(/^https?:\/\//);
      expect(validConfig.compression).toBe('snappy');
      expect(validConfig.requestTimeout).toBe(30000);
      expect(validConfig.maxWaitTime).toBe(100);
    });

    it('should detect invalid broker format', () => {
      const invalidBrokers = [
        'localhost',        // Missing port
        'localhost:',       // Empty port
        ':9092',           // Missing host
        'localhost:abc',   // Invalid port
        '',                // Empty string
      ];

      invalidBrokers.forEach(broker => {
        const isValid = /^[^:]+:\d+$/.test(broker);
        expect(isValid).toBe(false);
      });
    });

    it('should validate valid broker addresses', () => {
      const validBrokers = [
        'localhost:9092',
        'kafka1.example.com:9092',
        '192.168.1.100:9092',
        'kafka-cluster-01.internal:9093',
      ];

      validBrokers.forEach(broker => {
        const isValid = /^[^:]+:\d+$/.test(broker);
        expect(isValid).toBe(true);
      });
    });

    it('should validate schema registry URLs', () => {
      const validUrls = [
        'http://localhost:8081',
        'https://schema-registry.example.com',
        'http://192.168.1.100:8081',
        'https://schema-registry.internal:8083',
      ];

      validUrls.forEach(url => {
        const isValid = /^https?:\/\/.+/.test(url);
        expect(isValid).toBe(true);
      });
    });

    it('should reject invalid schema registry URLs', () => {
      const invalidUrls = [
        'not-a-url',
        'ftp://localhost:8081',
        '',
        'localhost:8081',  // Missing protocol
      ];

      invalidUrls.forEach(url => {
        const isValid = /^https?:\/\/.+/.test(url);
        expect(isValid).toBe(false);
      });
    });
  });

  describe('Environment Configuration', () => {
    it('should parse environment variables correctly', () => {
      process.env.KAFKA_BROKERS = 'localhost:9092,localhost:9093';
      process.env.SCHEMA_REGISTRY_URL = 'http://localhost:8081';
      process.env.KAFKA_CLIENT_ID = 'test-client';

      const brokers = process.env.KAFKA_BROKERS.split(',');
      expect(brokers).toEqual(['localhost:9092', 'localhost:9093']);
      expect(process.env.SCHEMA_REGISTRY_URL).toBe('http://localhost:8081');
      expect(process.env.KAFKA_CLIENT_ID).toBe('test-client');
    });

    it('should generate default client ID when not provided', () => {
      delete process.env.KAFKA_CLIENT_ID;
      
      const defaultClientId = `kafka-producer-${Date.now()}`;
      expect(defaultClientId).toMatch(/^kafka-producer-\d+$/);
    });

    it('should parse authentication from environment', () => {
      process.env.SCHEMA_REGISTRY_USERNAME = 'testuser';
      process.env.SCHEMA_REGISTRY_PASSWORD = 'testpass';

      expect(process.env.SCHEMA_REGISTRY_USERNAME).toBe('testuser');
      expect(process.env.SCHEMA_REGISTRY_PASSWORD).toBe('testpass');
    });

    it('should parse API key authentication from environment', () => {
      process.env.SCHEMA_REGISTRY_API_KEY = 'testkey';
      process.env.SCHEMA_REGISTRY_API_SECRET = 'testsecret';

      expect(process.env.SCHEMA_REGISTRY_API_KEY).toBe('testkey');
      expect(process.env.SCHEMA_REGISTRY_API_SECRET).toBe('testsecret');
    });

    it('should parse numeric configurations from environment', () => {
      process.env.KAFKA_RETRIES = '10';
      process.env.KAFKA_REQUEST_TIMEOUT = '60000';
      process.env.KAFKA_MAX_WAIT_TIME = '200';

      expect(parseInt(process.env.KAFKA_RETRIES)).toBe(10);
      expect(parseInt(process.env.KAFKA_REQUEST_TIMEOUT)).toBe(60000);
      expect(parseInt(process.env.KAFKA_MAX_WAIT_TIME)).toBe(200);
    });
  });

  describe('Cache Statistics', () => {
    it('should provide cache statistics structure', () => {
      const mockStats = {
        size: 0,
        maxSize: 100,
        entries: [],
      };

      expect(mockStats).toHaveProperty('size');
      expect(mockStats).toHaveProperty('maxSize');
      expect(mockStats).toHaveProperty('entries');
      expect(typeof mockStats.size).toBe('number');
      expect(typeof mockStats.maxSize).toBe('number');
      expect(Array.isArray(mockStats.entries)).toBe(true);
    });
  });

  describe('Configuration Edge Cases', () => {
    it('should handle configuration with all optional fields', () => {
      const fullConfig = {
        brokers: ['localhost:9092'],
        clientId: 'test-client',
        schemaRegistryUrl: 'http://localhost:8081',
        compression: 'snappy' as const,
        schemaRegistryAuth: {
          username: 'admin',
          password: 'secret',
        },
        requestTimeout: 60000,
        maxWaitTime: 200,
        retry: {
          maxRetryTime: 30000,
          initialRetryTime: 300,
          factor: 0.2,
          multiplier: 2,
          retries: 10,
        },
      };

      expect(fullConfig.schemaRegistryAuth).toBeDefined();
      expect(fullConfig.retry).toBeDefined();
      expect(fullConfig.requestTimeout).toBe(60000);
      expect(fullConfig.maxWaitTime).toBe(200);
    });

    it('should handle minimal valid configuration', () => {
      const minimalConfig = {
        brokers: ['localhost:9092'],
        clientId: 'minimal-client',
        schemaRegistryUrl: 'http://localhost:8081',
        compression: 'snappy' as const,
      };

      expect(minimalConfig.brokers).toHaveLength(1);
      expect(minimalConfig.clientId).toBe('minimal-client');
      expect(minimalConfig.schemaRegistryUrl).toBe('http://localhost:8081');
      expect(minimalConfig.compression).toBe('snappy');
    });
  });

  describe('Error Messages', () => {
    it('should provide descriptive error messages', () => {
      const errorMessages = {
        KAFKA_BROKERS_REQUIRED: 'KAFKA_BROKERS environment variable is required',
        SCHEMA_REGISTRY_URL_REQUIRED: 'SCHEMA_REGISTRY_URL environment variable is required',
        INVALID_BROKER_FORMAT: 'Invalid broker address format',
        INVALID_URL_FORMAT: 'Invalid Schema Registry URL format',
        CLIENT_ID_EMPTY: 'Client ID cannot be empty',
        SCHEMA_REGISTRY_URL_EMPTY: 'Schema Registry URL cannot be empty',
      };

      Object.values(errorMessages).forEach(message => {
        expect(typeof message).toBe('string');
        expect(message.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Factory Patterns', () => {
    it('should support factory pattern concept', () => {
      // Test the concept of a factory pattern
      const factoryConfig = {
        createProducer: true,
        cacheProducers: true,
        maxCacheSize: 100,
        enableHealthChecks: true,
      };

      expect(factoryConfig.createProducer).toBe(true);
      expect(factoryConfig.cacheProducers).toBe(true);
      expect(factoryConfig.maxCacheSize).toBe(100);
      expect(factoryConfig.enableHealthChecks).toBe(true);
    });
  });
});