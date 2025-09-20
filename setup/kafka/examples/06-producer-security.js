#!/usr/bin/env node

/**
 * @file Kafka Security Example
 * This script demonstrates how to use the security features in the eGenomeAI Kafka library.
 * Shows SASL authentication and SSL/TLS configuration.
 */

import { 
  setupKafkaWithSaslPlain,
  setupKafkaWithSaslScram256,
  setupKafkaWithSsl,
  setupKafkaWithSaslAndSsl,
  createKafkaProducer,
  CompressionType,
  validateSaslConfig,
  validateSslConfig,
  SECURITY_CONSTANTS
} from '@egenomeai-libs/kafka';
import { createLogger, LogLevel } from '@egenomeai-libs/logger';

// Setup logger for examples
const logger = createLogger({
  level: LogLevel.INFO,
  service: 'kafka-security-example',
  enableConsole: true,
  transports: [
    {
      type: 'console',
      format: 'simple',
      colorize: true,
    },
  ],
});

/**
 * Example 1: SASL PLAIN Authentication
 */
async function demonstrateSaslPlain() {
  console.log('\n🔐 Example 1: SASL PLAIN Authentication');
  console.log('=====================================');

  // Validate SASL configuration first
  const saslConfig = {
    mechanism: 'plain',
    username: 'kafka-user',
    password: 'kafka-password',
  };

  try {
    validateSaslConfig(saslConfig);
    console.log('✅ SASL configuration is valid');

    // This would connect to a real Kafka cluster with SASL PLAIN
    const producer = await setupKafkaWithSaslPlain({
      brokers: ['secure-kafka.example.com:9093'],
      schemaRegistryUrl: 'https://schema-registry.example.com',
      clientId: 'secure-client-plain',
      saslUsername: 'kafka-user',
      saslPassword: 'kafka-password',
      schemaRegistryAuth: {
        username: 'registry-user',
        password: 'registry-password',
      },
    });

    console.log('📦 SASL PLAIN producer would be created (demo mode)');
    console.log('   - Mechanism: PLAIN');
    console.log('   - Username: kafka-user');
    console.log('   - Security: Username/Password authentication');

  } catch (error) {
    console.log('💡 Demo: SASL PLAIN authentication configured (would connect to real broker)');
    console.log('   Configuration:', JSON.stringify(saslConfig, null, 2));
  }
}

/**
 * Example 2: SASL SCRAM-SHA-256 Authentication
 */
async function demonstrateSaslScram256() {
  console.log('\n🔐 Example 2: SASL SCRAM-SHA-256 Authentication');
  console.log('===============================================');

  try {
    const saslConfig = {
      mechanism: 'scram-sha-256',
      username: 'secure-user',
      password: 'secure-password-123',
    };

    validateSaslConfig(saslConfig);
    console.log('✅ SASL SCRAM-SHA-256 configuration is valid');

    const producer = await setupKafkaWithSaslScram256({
      brokers: ['secure-kafka.example.com:9093'],
      schemaRegistryUrl: 'https://schema-registry.example.com',
      clientId: 'secure-client-scram',
      saslUsername: 'secure-user',
      saslPassword: 'secure-password-123',
    });

    console.log('📦 SASL SCRAM-SHA-256 producer would be created (demo mode)');
    console.log('   - Mechanism: SCRAM-SHA-256');
    console.log('   - Username: secure-user');
    console.log('   - Security: Salted Challenge Response Authentication');

  } catch (error) {
    console.log('💡 Demo: SASL SCRAM-SHA-256 authentication configured');
    console.log('   - More secure than PLAIN (salted passwords)');
    console.log('   - Protects against eavesdropping attacks');
  }
}

/**
 * Example 3: SSL/TLS Configuration
 */
async function demonstrateSsl() {
  console.log('\n🔒 Example 3: SSL/TLS Configuration');
  console.log('==================================');

  try {
    const sslConfig = {
      rejectUnauthorized: true,
      ca: '/path/to/ca-cert.pem',
      cert: '/path/to/client-cert.pem',
      key: '/path/to/client-key.pem',
      servername: 'kafka.example.com',
      checkServerIdentity: true,
    };

    validateSslConfig(sslConfig);
    console.log('✅ SSL/TLS configuration is valid');

    const producer = await setupKafkaWithSsl({
      brokers: ['kafka-ssl.example.com:9093'],
      schemaRegistryUrl: 'https://schema-registry.example.com',
      clientId: 'ssl-client',
      ssl: sslConfig,
    });

    console.log('📦 SSL/TLS producer would be created (demo mode)');
    console.log('   - Encryption: TLS encryption');
    console.log('   - Client Auth: mTLS with certificates');
    console.log('   - Server Verification: Enabled');

  } catch (error) {
    console.log('💡 Demo: SSL/TLS encryption configured');
    console.log('   - Encrypts all data in transit');
    console.log('   - Mutual TLS authentication');
    console.log('   - Certificate-based client authentication');
  }
}

/**
 * Example 4: Combined SASL + SSL (Maximum Security)
 */
async function demonstrateSaslAndSsl() {
  console.log('\n🛡️  Example 4: SASL + SSL/TLS (Maximum Security)');
  console.log('================================================');

  try {
    const producer = await setupKafkaWithSaslAndSsl({
      brokers: ['ultra-secure-kafka.example.com:9093'],
      schemaRegistryUrl: 'https://schema-registry.example.com',
      clientId: 'ultra-secure-client',
      sasl: {
        mechanism: 'scram-sha-256',
        username: 'admin-user',
        password: 'super-secure-password-456',
      },
      ssl: {
        rejectUnauthorized: true,
        ca: '/path/to/ca-cert.pem',
        cert: '/path/to/admin-cert.pem',
        key: '/path/to/admin-key.pem',
        servername: 'ultra-secure-kafka.example.com',
        checkServerIdentity: true,
      },
      schemaRegistryAuth: {
        apiKey: 'schema-api-key',
        apiSecret: 'schema-api-secret',
      },
    });

    console.log('📦 Ultra-secure producer would be created (demo mode)');
    console.log('   - Authentication: SASL SCRAM-SHA-256');
    console.log('   - Encryption: TLS with client certificates');
    console.log('   - Schema Registry: API key authentication');

  } catch (error) {
    console.log('💡 Demo: Maximum security configuration');
    console.log('   ✅ SASL authentication prevents unauthorized access');
    console.log('   ✅ SSL/TLS encrypts all communication');
    console.log('   ✅ mTLS provides client identity verification');
    console.log('   ✅ Schema Registry secured with API keys');
  }
}

/**
 * Example 5: Environment-based Security Configuration
 */
async function demonstrateEnvironmentConfig() {
  console.log('\n🌍 Example 5: Environment-based Security Configuration');
  console.log('======================================================');

  // Set environment variables for security
  process.env.KAFKA_BROKERS = 'localhost:29092';
  process.env.KAFKA_CLIENT_ID = 'env-secure-client';
  process.env.SCHEMA_REGISTRY_URL = 'http://localhost:8081';
  
  // SASL configuration
  process.env.KAFKA_SASL_MECHANISM = 'plain';
  process.env.KAFKA_SASL_USERNAME = 'kafka-user';
  process.env.KAFKA_SASL_PASSWORD = 'kafka-password';
  
  // SSL configuration  
  process.env.KAFKA_SSL_REJECT_UNAUTHORIZED = 'true';
  process.env.KAFKA_SSL_CA = '/path/to/ca.pem';
  process.env.KAFKA_SSL_CERT = '/path/to/cert.pem';
  process.env.KAFKA_SSL_KEY = '/path/to/key.pem';
  
  console.log('🔧 Environment variables set:');
  console.log('   - KAFKA_SASL_MECHANISM: plain');
  console.log('   - KAFKA_SASL_USERNAME: kafka-user');
  console.log('   - KAFKA_SSL_REJECT_UNAUTHORIZED: true');
  console.log('   - SSL certificate paths configured');

  try {
    // This would use createKafkaProducerFromEnvironment() to read all security config
    const config = {
      brokers: process.env.KAFKA_BROKERS.split(','),
      clientId: process.env.KAFKA_CLIENT_ID,
      schemaRegistryUrl: process.env.SCHEMA_REGISTRY_URL,
      sasl: {
        mechanism: process.env.KAFKA_SASL_MECHANISM,
        username: process.env.KAFKA_SASL_USERNAME,
        password: process.env.KAFKA_SASL_PASSWORD,
      },
      ssl: {
        rejectUnauthorized: process.env.KAFKA_SSL_REJECT_UNAUTHORIZED === 'true',
        ca: process.env.KAFKA_SSL_CA,
        cert: process.env.KAFKA_SSL_CERT,
        key: process.env.KAFKA_SSL_KEY,
      },
      compression: 'snappy',
    };

    console.log('📦 Environment-based configuration ready');
    console.log('   - Security config loaded from environment variables');
    console.log('   - Suitable for containerized deployments');

  } catch (error) {
    console.log('💡 Demo: Environment-based security configuration');
  }
}

/**
 * Example 6: Security Constants and Validation
 */
function demonstrateSecurityConstants() {
  console.log('\n📋 Example 6: Security Constants and Validation');
  console.log('===============================================');

  console.log('🔐 Available SASL Mechanisms:');
  SECURITY_CONSTANTS.SASL_MECHANISMS.forEach(mechanism => {
    console.log(`   - ${mechanism.toUpperCase()}`);
  });

  console.log('\n🔒 Available SSL Protocols:');
  SECURITY_CONSTANTS.SSL_PROTOCOLS.forEach(protocol => {
    console.log(`   - ${protocol}`);
  });

  console.log('\n🛡️  Security Defaults:');
  console.log(`   - SSL Reject Unauthorized: ${SECURITY_CONSTANTS.DEFAULT_SSL_REJECT_UNAUTHORIZED}`);
  console.log(`   - SSL Check Server Identity: ${SECURITY_CONSTANTS.DEFAULT_SSL_CHECK_SERVER_IDENTITY}`);

  // Demonstrate validation
  console.log('\n✅ Configuration Validation Examples:');
  
  try {
    validateSaslConfig({
      mechanism: 'plain',
      username: 'user',
      password: 'pass',
    });
    console.log('   ✅ Valid SASL PLAIN configuration');
  } catch (error) {
    console.log(`   ❌ Invalid SASL config: ${error.message}`);
  }

  try {
    validateSslConfig({
      cert: 'cert-content',
      key: 'key-content',
      rejectUnauthorized: true,
    });
    console.log('   ✅ Valid SSL configuration');
  } catch (error) {
    console.log(`   ❌ Invalid SSL config: ${error.message}`);
  }
}

/**
 * Run all security examples
 */
async function runSecurityExamples() {
  console.log('🚀 Kafka Security Features Demonstration');
  console.log('==========================================');
  console.log('This example shows how to use security features in the eGenomeAI Kafka library.');
  console.log('Note: Examples are in demo mode - they show configuration without connecting to real brokers.\n');

  try {
    await demonstrateSaslPlain();
    await demonstrateSaslScram256();
    await demonstrateSsl();
    await demonstrateSaslAndSsl();
    await demonstrateEnvironmentConfig();
    demonstrateSecurityConstants();

    console.log('\n🎉 Security features demonstration completed successfully!');
    console.log('=====================================');
    console.log('📋 Summary of Security Features:');
    console.log('   ✅ SASL PLAIN authentication');
    console.log('   ✅ SASL SCRAM-SHA-256 authentication');
    console.log('   ✅ SSL/TLS encryption');
    console.log('   ✅ mTLS client certificate authentication');
    console.log('   ✅ Combined SASL + SSL security');
    console.log('   ✅ Environment-based configuration');
    console.log('   ✅ Configuration validation utilities');

    console.log('\n🔐 Production Security Recommendations:');
    console.log('   1. Always use SASL + SSL in production');
    console.log('   2. Use SCRAM-SHA-256 instead of PLAIN when possible');
    console.log('   3. Enable certificate verification (rejectUnauthorized: true)');
    console.log('   4. Use strong passwords and rotate them regularly');
    console.log('   5. Store certificates and credentials securely');
    console.log('   6. Use environment variables for sensitive configuration');

  } catch (error) {
    console.error('💥 Security demonstration failed:', error.message);
    logger.error('Security example error', error);
  }
}

// Only run if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runSecurityExamples();
}

export {
  runSecurityExamples,
  demonstrateSaslPlain,
  demonstrateSaslScram256,
  demonstrateSsl,
  demonstrateSaslAndSsl,
  demonstrateEnvironmentConfig,
  demonstrateSecurityConstants,
};
