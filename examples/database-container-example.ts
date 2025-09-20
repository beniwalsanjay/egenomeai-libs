/**
 * @file Database Container Module Example
 * 
 * This example demonstrates how to use the database ContainerModule
 * for easy dependency injection setup in distributed systems.
 */

import { Container } from 'inversify';
import { 
  databaseContainerModule,
  DATABASE_TYPES,
  DatabaseType,
  type IDatabaseManager,
  type DatabaseConfig
} from '../src/index';

/**
 * Example 1: Basic database setup with container module
 */
export function setupDatabaseService() {
  const container = new Container({ defaultScope: 'Singleton' });
  
  // Load the database module
  container.load(databaseContainerModule);
  
  // Override the default configuration if needed
  const customConfig: DatabaseConfig = {
    type: DatabaseType.POSTGRESQL, 
    connection: {
      host: 'localhost',
      port: 5432,
      database: 'my_app_db',
      user: 'app_user',
      password: 'app_password',
      ssl: false,
    },
    pool: {
      min: 2,
      max: 10,
    },
  };
  
  container.rebind<DatabaseConfig>(DATABASE_TYPES.DatabaseConfig).toConstantValue(customConfig);
  
  // Get the database manager
  const databaseManager = container.get<IDatabaseManager>(DATABASE_TYPES.IDatabaseManager);
  
  return { container, databaseManager };
}

/**
 * Example 2: Multiple database connections
 */
export function setupMultipleDatabases() {
  const container = new Container({ defaultScope: 'Singleton' });
  
  // Load the database module
  container.load(databaseContainerModule);
  
  // Override with primary database config
  const primaryDbConfig: DatabaseConfig = {
    type: DatabaseType.POSTGRESQL,
    connection: {
      host: process.env.PRIMARY_DB_HOST || 'localhost',
      port: parseInt(process.env.PRIMARY_DB_PORT || '5432'),
      database: process.env.PRIMARY_DB_NAME || 'primary_db',
      user: process.env.PRIMARY_DB_USER || 'postgres',
      password: process.env.PRIMARY_DB_PASSWORD || '',
    },
    pool: { min: 2, max: 10 },
  };
  
  container.rebind<DatabaseConfig>(DATABASE_TYPES.DatabaseConfig).toConstantValue(primaryDbConfig);
  
  // For a secondary database, you could create a new symbol and binding
  const SECONDARY_DB = Symbol.for('SecondaryDatabase');
  const secondaryDbConfig: DatabaseConfig = {
    type: DatabaseType.MYSQL,
    connection: {
      host: process.env.SECONDARY_DB_HOST || 'localhost',
      port: parseInt(process.env.SECONDARY_DB_PORT || '3306'),
      database: process.env.SECONDARY_DB_NAME || 'secondary_db',
      user: process.env.SECONDARY_DB_USER || 'root',
      password: process.env.SECONDARY_DB_PASSWORD || '',
    },
    pool: { min: 1, max: 5 },
  };
  
  // Bind secondary database with custom identifier
  container.bind<DatabaseConfig>(SECONDARY_DB).toConstantValue(secondaryDbConfig);
  
  const primaryDb = container.get<IDatabaseManager>(DATABASE_TYPES.IDatabaseManager);
  
  return { container, primaryDb, SECONDARY_DB };
}

/**
 * Example 3: Full-stack service with database
 */
export function setupFullStackServiceWithDatabase() {
  const container = new Container({ defaultScope: 'Singleton' });
  
  // Load multiple modules including database
  // container.load(loggerContainerModule, cacheContainerModule, databaseContainerModule);
  container.load(databaseContainerModule);
  
  // Custom database configuration for production
  const prodDbConfig: DatabaseConfig = {
    type: DatabaseType.POSTGRESQL,
    connection: {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'production_db',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      ssl: process.env.NODE_ENV === 'production',
    },
    pool: {
      min: 5,
      max: 50,
      createTimeoutMillis: 30000,
      acquireTimeoutMillis: 60000,
      idleTimeoutMillis: 900000,
    },
    migrations: {
      tableName: 'migrations',
      directory: './migrations',
    },
    debug: process.env.NODE_ENV === 'development',
  };
  
  container.rebind<DatabaseConfig>(DATABASE_TYPES.DatabaseConfig).toConstantValue(prodDbConfig);
  
  const databaseManager = container.get<IDatabaseManager>(DATABASE_TYPES.IDatabaseManager);
  
  // Initialize database
  return databaseManager.initialize().then(() => {
    console.log('✅ Database initialized successfully');
    return { container, databaseManager };
  });
}

/**
 * Example 4: Testing setup with in-memory database
 */
export function setupTestDatabase() {
  const container = new Container({ defaultScope: 'Singleton' });
  
  container.load(databaseContainerModule);
  
  // Use SQLite in-memory for testing
  const testDbConfig: DatabaseConfig = {
    type: DatabaseType.SQLITE,
    connection: {
      filename: ':memory:',
      database: ':memory:',
    },
    useNullAsDefault: true,
    debug: false,
  };
  
  container.rebind<DatabaseConfig>(DATABASE_TYPES.DatabaseConfig).toConstantValue(testDbConfig);
  
  const databaseManager = container.get<IDatabaseManager>(DATABASE_TYPES.IDatabaseManager);
  
  return { container, databaseManager };
}

// Example usage
async function demonstrateUsage() {
  console.log('🚀 Database Container Module Examples\n');
  
  try {
    // Example 1: Basic setup
    console.log('1. Setting up basic database service...');
    const basicSetup = setupDatabaseService();
    await basicSetup.databaseManager.initialize();
    console.log('✅ Basic database service initialized');
    
    // Example 2: Multiple databases
    console.log('2. Setting up multiple databases...');
    const multipleDb = setupMultipleDatabases();
    await multipleDb.primaryDb.initialize();
    console.log('✅ Multiple databases configured');
    
    // Example 3: Full-stack service
    console.log('3. Setting up full-stack service...');
    const fullStack = await setupFullStackServiceWithDatabase();
    console.log('✅ Full-stack service with database ready');
    
    // Example 4: Test database
    console.log('4. Setting up test database...');
    const testSetup = setupTestDatabase();
    await testSetup.databaseManager.initialize();
    console.log('✅ Test database initialized');
    
    console.log('\n✅ All database examples completed successfully!');
    console.log('\nKey Benefits:');
    console.log('- ✅ Simple database module loading with container.load()');
    console.log('- ✅ Environment-based configuration');
    console.log('- ✅ Multiple database support');
    console.log('- ✅ Perfect for microservices');
    console.log('- ✅ Test-friendly with in-memory SQLite');
    console.log('- ✅ Production-ready with connection pooling');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error);
  }
}

// Run example if this file is executed directly
if (require.main === module) {
  demonstrateUsage().catch(console.error);
}
