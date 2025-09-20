import { describe, it, expect } from 'vitest';
import 'reflect-metadata';

import {
  DatabaseType,
  ConnectionState,
  setupSQLite,
  createDatabaseManager,
} from '../src/index';

describe('Database', () => {
  describe('DatabaseManager', () => {
    it('should create database manager instance', async () => {
      // Basic functionality test - just verify it can be created
      expect(() => {
        const config = {
          type: DatabaseType.SQLITE,
          connection: {
            database: ':memory:',
          },
        };
        createDatabaseManager(config);
      }).not.toThrow();
    });

    it('should export database types and enums', () => {
      // Verify exports are available
      expect(DatabaseType).toBeDefined();
      expect(DatabaseType.SQLITE).toBe('sqlite');
      expect(ConnectionState).toBeDefined();
      expect(ConnectionState.CONNECTED).toBe('connected');
    });
  });

  describe('Convenience Functions', () => {
    it('should have setup functions available', () => {
      // Verify setup functions exist
      expect(setupSQLite).toBeDefined();
      expect(typeof setupSQLite).toBe('function');

      expect(createDatabaseManager).toBeDefined();
      expect(typeof createDatabaseManager).toBe('function');
    });
  });
});
