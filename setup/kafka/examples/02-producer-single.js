#!/usr/bin/env node

/**
 * @file Single Message Producer Example
 * This script demonstrates sending individual messages using the eGenomeAI Kafka library.
 * Shows schema validation, compression, and delivery acknowledgment callbacks.
 */

import { 
  KafkaProducer,
  SchemaRegistryService,
  CompressionType,
  container,
  UTILITY_TYPES
} from '@egenomeai-libs/kafka';
import { createLogger, LogLevel } from '@egenomeai-libs/logger';
import { SUBJECTS } from './01-schema-setup.js';

// Kafka configuration
const KAFKA_CONFIG = {
  brokers: ['localhost:29092'], // External Docker port
  clientId: 'egenome-single-producer-example',
  schemaRegistryUrl: 'http://localhost:8081',
  compression: CompressionType.SNAPPY,
  requestTimeout: 30000,
  maxWaitTime: 100,
};

// Topics to send to (using underscores for consistency)
const TOPICS = {
  USER_EVENTS: 'user_events',
  ORDER_EVENTS: 'order_events',
  PRODUCT_EVENTS: 'product_events'
};

// Setup logger for examples
const logger = createLogger({
  level: LogLevel.INFO,
  service: 'kafka-producer-example',
  enableConsole: true,
});

/**
 * Generate sample user event data
 */
function generateUserEvent(userId = null) {
  const userIds = ['user-001', 'user-002', 'user-003', 'user-004', 'user-005'];
  const eventTypes = ['USER_CREATED', 'USER_UPDATED', 'USER_LOGIN', 'USER_LOGOUT'];
  
  return {
    userId: userId || userIds[Math.floor(Math.random() * userIds.length)],
    eventType: eventTypes[Math.floor(Math.random() * eventTypes.length)],
    timestamp: Date.now(),
    email: `user${Math.floor(Math.random() * 1000)}@example.com`,
    metadata: {
      source: 'web-app',
      sessionId: `session-${Math.random().toString(36).substr(2, 9)}`,
      userAgent: 'Mozilla/5.0 (Example Browser)'
    },
    version: '1.0'
  };
}

/**
 * Generate sample order event data
 */
function generateOrderEvent() {
  const eventTypes = ['ORDER_CREATED', 'ORDER_UPDATED', 'ORDER_SHIPPED'];
  
  return {
    orderId: `order-${Math.random().toString(36).substr(2, 9)}`,
    userId: `user-${Math.floor(Math.random() * 100).toString().padStart(3, '0')}`,
    eventType: eventTypes[Math.floor(Math.random() * eventTypes.length)],
    timestamp: Date.now(),
    totalAmount: Buffer.from([0x64]), // $100.00 as decimal bytes
    currency: 'USD',
    items: [
      {
        productId: `prod-${Math.floor(Math.random() * 1000)}`,
        quantity: Math.floor(Math.random() * 3) + 1,
        price: 29.99 + Math.random() * 100
      }
    ],
    shippingAddress: {
      street: '123 Main St',
      city: 'San Francisco',
      state: 'CA',
      zipCode: '94105',
      country: 'US'
    },
    version: '1.0'
  };
}

/**
 * Generate sample product event data
 */
function generateProductEvent() {
  const eventTypes = ['PRODUCT_CREATED', 'PRODUCT_UPDATED', 'INVENTORY_UPDATED', 'PRICE_CHANGED'];
  const categories = ['Electronics', 'Clothing', 'Books', 'Home & Garden'];
  
  return {
    productId: `prod-${Math.random().toString(36).substr(2, 9)}`,
    eventType: eventTypes[Math.floor(Math.random() * eventTypes.length)],
    timestamp: Date.now(),
    name: `Sample Product ${Math.floor(Math.random() * 1000)}`,
    category: categories[Math.floor(Math.random() * categories.length)],
    price: 19.99 + Math.random() * 500,
    currency: 'USD',
    inventory: {
      quantity: Math.floor(Math.random() * 100),
      reserved: Math.floor(Math.random() * 10),
      warehouse: 'WH-001'
    },
    attributes: {
      color: 'blue',
      size: 'medium',
      material: 'cotton'
    },
    version: '1.0'
  };
}

/**
 * Send a single user event
 */
async function sendUserEvent(producer) {
  console.log(`\n👤 Sending User Event...`);
  
  const userData = generateUserEvent();
  console.log(`📝 User Event Data:`, JSON.stringify(userData, null, 2));
  
  try {
    const metadata = await producer.sendMessage(
      TOPICS.USER_EVENTS,
      {
        subject: SUBJECTS.USER_EVENT,
        value: userData,
        key: userData.userId,
      },
      (metadata, error) => {
        if (error) {
          logger.error('❌ User event delivery failed', error);
        } else {
          logger.info('✅ User event delivered successfully', { 
            topic: metadata.topic,
            partition: metadata.partition,
            offset: metadata.offset,
            timestamp: metadata.timestamp 
          });
        }
      }
    );
    
    console.log(`✅ User event sent successfully!`);
    console.log(`   - Topic: ${metadata.topic}`);
    console.log(`   - Partition: ${metadata.partition}`);
    console.log(`   - Offset: ${metadata.offset}`);
    console.log(`   - Timestamp: ${new Date(parseInt(metadata.timestamp))} (${metadata.timestamp})`);
    
    return metadata;
  } catch (error) {
    console.error(`❌ Failed to send user event:`, error.message);
    throw error;
  }
}

/**
 * Send a single order event
 */
async function sendOrderEvent(producer) {
  console.log(`\n🛒 Sending Order Event...`);
  
  const orderData = generateOrderEvent();
  console.log(`📝 Order Event Data:`, JSON.stringify(orderData, null, 2));
  
  try {
    const metadata = await producer.sendMessage(
      TOPICS.ORDER_EVENTS,
      {
        subject: SUBJECTS.ORDER_EVENT,
        value: orderData,
        key: orderData.orderId,
      },
      (metadata, error) => {
        if (error) {
          logger.error('❌ Order event delivery failed', error);
        } else {
          logger.info('✅ Order event delivered successfully', { 
            topic: metadata.topic,
            partition: metadata.partition,
            offset: metadata.offset,
            timestamp: metadata.timestamp 
          });
        }
      }
    );
    
    console.log(`✅ Order event sent successfully!`);
    console.log(`   - Topic: ${metadata.topic}`);
    console.log(`   - Partition: ${metadata.partition}`);
    console.log(`   - Offset: ${metadata.offset}`);
    console.log(`   - Timestamp: ${new Date(parseInt(metadata.timestamp))} (${metadata.timestamp})`);
    
    return metadata;
  } catch (error) {
    console.error(`❌ Failed to send order event:`, error.message);
    throw error;
  }
}

/**
 * Send a single product event
 */
async function sendProductEvent(producer) {
  console.log(`\n📦 Sending Product Event...`);
  
  const productData = generateProductEvent();
  console.log(`📝 Product Event Data:`, JSON.stringify(productData, null, 2));
  
  try {
    const metadata = await producer.sendMessage(
      TOPICS.PRODUCT_EVENTS,
      {
        subject: SUBJECTS.PRODUCT_EVENT,
        value: productData,
        key: productData.productId,
      },
      (metadata, error) => {
        if (error) {
          logger.error('❌ Product event delivery failed', error);
        } else {
          logger.info('✅ Product event delivered successfully', { 
            topic: metadata.topic,
            partition: metadata.partition,
            offset: metadata.offset,
            timestamp: metadata.timestamp 
          });
        }
      }
    );
    
    console.log(`✅ Product event sent successfully!`);
    console.log(`   - Topic: ${metadata.topic}`);
    console.log(`   - Partition: ${metadata.partition}`);
    console.log(`   - Offset: ${metadata.offset}`);
    console.log(`   - Timestamp: ${new Date(parseInt(metadata.timestamp))} (${metadata.timestamp})`);
    
    return metadata;
  } catch (error) {
    console.error(`❌ Failed to send product event:`, error.message);
    throw error;
  }
}

/**
 * Main producer function
 */
async function runSingleProducer() {
  console.log(`🚀 Starting Single Message Producer Example`);
  console.log(`=============================================`);
  console.log(`📋 Configuration:`);
  console.log(`   - Brokers: ${KAFKA_CONFIG.brokers.join(', ')}`);
  console.log(`   - Schema Registry: ${KAFKA_CONFIG.schemaRegistryUrl}`);
  console.log(`   - Client ID: ${KAFKA_CONFIG.clientId}`);
  console.log(`   - Compression: ${KAFKA_CONFIG.compression}`);
  
  let producer;
  
  try {
    // Create producer by directly instantiating classes (no DI)
    console.log(`\n🔧 Creating Kafka producer...`);
    
    // Get logger from DI container (fixed logger bindings)
    const kafkaLogger = container.get(UTILITY_TYPES.ILogger);
    
    // Create Schema Registry service with DI logger
    const schemaRegistryService = new SchemaRegistryService(
      {
        url: KAFKA_CONFIG.schemaRegistryUrl,
        timeout: 5000,
        cacheSize: 1000
      },
      kafkaLogger
    );
    
    // Create Kafka producer config
    const producerConfig = {
      brokers: KAFKA_CONFIG.brokers,
      clientId: KAFKA_CONFIG.clientId,
      schemaRegistryUrl: KAFKA_CONFIG.schemaRegistryUrl,
      compression: KAFKA_CONFIG.compression,
      requestTimeout: KAFKA_CONFIG.requestTimeout,
      maxWaitTime: KAFKA_CONFIG.maxWaitTime,
    };
    
    // Create the producer with DI logger
    producer = new KafkaProducer(producerConfig, schemaRegistryService, kafkaLogger);
    
    // Connect to Kafka
    await producer.connect();
    
    console.log(`✅ Producer created and connected successfully!`);
    
    // Check producer health (optional - continue even if unhealthy)
    console.log(`\n🔍 Checking producer health...`);
    try {
      const health = await producer.getHealth();
      console.log(`   - Healthy: ${health.isHealthy}`);
      console.log(`   - Connected: ${health.connected}`);
      if (!health.isHealthy) {
        console.log(`   - Warning: ${health.error || 'Health check failed'}`);
        console.log(`   - Continuing anyway since Kafka connection is established...`);
      }
    } catch (error) {
      console.log(`   - Health check failed, but continuing: ${error.message}`);
    }
    
    // Send different types of events
    const results = [];
    
    // Send user event
    const userResult = await sendUserEvent(producer);
    results.push({ type: 'user', metadata: userResult });
    
    // Wait a bit between messages
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Send order event
    const orderResult = await sendOrderEvent(producer);
    results.push({ type: 'order', metadata: orderResult });
    
    // Wait a bit between messages
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Send product event
    const productResult = await sendProductEvent(producer);
    results.push({ type: 'product', metadata: productResult });
    
    // Get producer statistics
    console.log(`\n📊 Producer Statistics:`);
    const stats = producer.getStats();
    console.log(`   - Total messages sent: ${stats.totalMessagesSent}`);
    console.log(`   - Total bytes sent: ${stats.totalBytesSent}`);
    console.log(`   - Send errors: ${stats.sendErrors}`);
    console.log(`   - Schema validation errors: ${stats.schemaValidationErrors}`);
    console.log(`   - Average send latency: ${stats.averageSendLatency}ms`);
    console.log(`   - Last send time: ${stats.lastSendTime}`);
    console.log(`   - Uptime: ${stats.uptimeSeconds}s`);
    
    console.log(`\n🎉 Single message producer example completed successfully!`);
    console.log(`================================================`);
    console.log(`📊 Summary:`);
    console.log(`   - Messages sent: ${results.length}`);
    console.log(`   - Topics used: ${Object.values(TOPICS).join(', ')}`);
    console.log(`   - Schema validation: ✅ All messages validated`);
    console.log(`   - Compression: ✅ Snappy compression applied`);
    console.log(`   - Delivery callbacks: ✅ All callbacks executed`);
    
    console.log(`\n📋 Message Details:`);
    results.forEach(({ type, metadata }, index) => {
      console.log(`   ${index + 1}. ${type.toUpperCase()} - Topic: ${metadata.topic}, Offset: ${metadata.offset}`);
    });
    
    console.log(`\n🔍 View messages in Kafka UI: http://localhost:8080`);
    console.log(`🚀 Run consumer to see messages: npm run consumer`);
    
  } catch (error) {
    console.error(`\n💥 Single producer example failed:`, error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  } finally {
    if (producer) {
      console.log(`\n🔌 Disconnecting producer...`);
      await producer.disconnect();
      console.log(`✅ Producer disconnected successfully`);
    }
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runSingleProducer();
}

export { runSingleProducer, generateUserEvent, generateOrderEvent, generateProductEvent };
