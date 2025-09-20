#!/usr/bin/env node

/**
 * @file Kafka Consumer Example
 * This script demonstrates consuming messages from Kafka topics using KafkaJS.
 * Since the eGenomeAI library focuses on producing, we use KafkaJS directly for consumption.
 * Shows message deserialization using Schema Registry and processing of different event types.
 */

import { Kafka } from 'kafkajs';
import { SchemaRegistry } from '@kafkajs/confluent-schema-registry';
import { createLogger, LogLevel } from '@egenomeai-libs/logger';
import { SUBJECTS } from './01-schema-setup.js';

// Kafka configuration
const KAFKA_CONFIG = {
  brokers: ['localhost:29092'], // External Docker port
  clientId: 'egenome-consumer-example',
  groupId: 'egenome-consumer-group',
};

// Schema Registry configuration
const SCHEMA_REGISTRY_CONFIG = {
  host: 'http://localhost:8081',
  clientId: 'egenome-consumer-schema-client'
};

// Topics to consume from (using underscores for consistency)
const TOPICS = {
  USER_EVENTS: 'user_events',
  ORDER_EVENTS: 'order_events',
  PRODUCT_EVENTS: 'product_events'
};

// Setup logger for examples
const logger = createLogger({
  level: LogLevel.INFO,
  service: 'kafka-consumer-example',
  enableConsole: true,
});

// Initialize Kafka client and Schema Registry
const kafka = new Kafka({
  clientId: KAFKA_CONFIG.clientId,
  brokers: KAFKA_CONFIG.brokers,
  retry: {
    initialRetryTime: 300,
    retries: 3,
    maxRetryTime: 30000,
    factor: 0.2,
    multiplier: 2,
  },
});

const schemaRegistry = new SchemaRegistry(SCHEMA_REGISTRY_CONFIG);

// Message counters
let messageStats = {
  totalMessages: 0,
  userEvents: 0,
  orderEvents: 0,
  productEvents: 0,
  errors: 0,
  startTime: Date.now()
};

/**
 * Process user event message
 */
function processUserEvent(message, value) {
  console.log(`\n👤 USER EVENT RECEIVED:`);
  console.log(`   - User ID: ${value.userId}`);
  console.log(`   - Event Type: ${value.eventType}`);
  console.log(`   - Email: ${value.email || 'N/A'}`);
  console.log(`   - Timestamp: ${new Date(value.timestamp)}`);
  console.log(`   - Metadata: ${JSON.stringify(value.metadata, null, 4)}`);
  console.log(`   - Message Offset: ${message.offset}`);
  console.log(`   - Message Key: ${message.key?.toString()}`);
  
  messageStats.userEvents++;
  
  // Simulate processing
  logger.info('User event processed', {
    userId: value.userId,
    eventType: value.eventType,
    offset: message.offset
  });
}

/**
 * Process order event message
 */
function processOrderEvent(message, value) {
  console.log(`\n🛒 ORDER EVENT RECEIVED:`);
  console.log(`   - Order ID: ${value.orderId}`);
  console.log(`   - User ID: ${value.userId}`);
  console.log(`   - Event Type: ${value.eventType}`);
  console.log(`   - Total Amount: $${value.totalAmount ? 'Amount Encoded' : 'N/A'}`);
  console.log(`   - Currency: ${value.currency}`);
  console.log(`   - Items: ${value.items?.length || 0} items`);
  console.log(`   - Timestamp: ${new Date(value.timestamp)}`);
  console.log(`   - Message Offset: ${message.offset}`);
  console.log(`   - Message Key: ${message.key?.toString()}`);
  
  if (value.items && value.items.length > 0) {
    console.log(`   - Sample Item: Product ${value.items[0].productId}, Qty: ${value.items[0].quantity}`);
  }
  
  messageStats.orderEvents++;
  
  // Simulate processing
  logger.info('Order event processed', {
    orderId: value.orderId,
    userId: value.userId,
    eventType: value.eventType,
    offset: message.offset
  });
}

/**
 * Process product event message
 */
function processProductEvent(message, value) {
  console.log(`\n📦 PRODUCT EVENT RECEIVED:`);
  console.log(`   - Product ID: ${value.productId}`);
  console.log(`   - Event Type: ${value.eventType}`);
  console.log(`   - Name: ${value.name || 'N/A'}`);
  console.log(`   - Category: ${value.category || 'N/A'}`);
  console.log(`   - Price: $${value.price || 'N/A'} ${value.currency}`);
  console.log(`   - Timestamp: ${new Date(value.timestamp)}`);
  console.log(`   - Message Offset: ${message.offset}`);
  console.log(`   - Message Key: ${message.key?.toString()}`);
  
  if (value.inventory) {
    console.log(`   - Inventory: ${value.inventory.quantity} units (${value.inventory.reserved} reserved)`);
  }
  
  messageStats.productEvents++;
  
  // Simulate processing
  logger.info('Product event processed', {
    productId: value.productId,
    eventType: value.eventType,
    offset: message.offset
  });
}

/**
 * Process a single message
 */
async function processMessage(topic, message) {
  try {
    // Decode the message using Schema Registry
    const decodedValue = await schemaRegistry.decode(message.value);
    
    messageStats.totalMessages++;
    
    console.log(`\n📨 Message received from ${topic}:`);
    console.log(`   - Partition: ${message.partition}`);
    console.log(`   - Offset: ${message.offset}`);
    console.log(`   - Timestamp: ${new Date(parseInt(message.timestamp))}`);
    console.log(`   - Headers: ${JSON.stringify(message.headers, null, 2)}`);
    
    // Process based on topic
    switch (topic) {
      case TOPICS.USER_EVENTS:
        processUserEvent(message, decodedValue);
        break;
      case TOPICS.ORDER_EVENTS:
        processOrderEvent(message, decodedValue);
        break;
      case TOPICS.PRODUCT_EVENTS:
        processProductEvent(message, decodedValue);
        break;
      default:
        console.log(`   - Unknown topic: ${topic}`);
        console.log(`   - Raw value: ${JSON.stringify(decodedValue, null, 2)}`);
    }
    
    // Print running stats every 5 messages
    if (messageStats.totalMessages % 5 === 0) {
      printStats();
    }
    
  } catch (error) {
    messageStats.errors++;
    console.error(`❌ Error processing message from ${topic}:`, error.message);
    logger.error('Message processing failed', error, {
      topic,
      partition: message.partition,
      offset: message.offset
    });
  }
}

/**
 * Print current consumption statistics
 */
function printStats() {
  const now = Date.now();
  const uptimeSeconds = Math.floor((now - messageStats.startTime) / 1000);
  const throughput = messageStats.totalMessages / Math.max(uptimeSeconds, 1);
  
  console.log(`\n📊 CONSUMER STATISTICS:`);
  console.log(`   ┌─────────────────────────────────────┐`);
  console.log(`   │ Total Messages: ${messageStats.totalMessages.toString().padStart(15)} │`);
  console.log(`   │ User Events:    ${messageStats.userEvents.toString().padStart(15)} │`);
  console.log(`   │ Order Events:   ${messageStats.orderEvents.toString().padStart(15)} │`);
  console.log(`   │ Product Events: ${messageStats.productEvents.toString().padStart(15)} │`);
  console.log(`   │ Errors:         ${messageStats.errors.toString().padStart(15)} │`);
  console.log(`   │ Uptime:         ${uptimeSeconds.toString().padStart(12)}s │`);
  console.log(`   │ Throughput:     ${throughput.toFixed(2).padStart(10)} msg/s │`);
  console.log(`   └─────────────────────────────────────┘`);
}

/**
 * Setup signal handlers for graceful shutdown
 */
function setupSignalHandlers(consumer) {
  const gracefulShutdown = async (signal) => {
    console.log(`\n🛑 Received ${signal}. Initiating graceful shutdown...`);
    
    try {
      console.log(`📊 Final statistics:`);
      printStats();
      
      console.log(`\n🔌 Disconnecting consumer...`);
      await consumer.disconnect();
      console.log(`✅ Consumer disconnected successfully`);
      
      console.log(`\n🎉 Consumer shutdown completed gracefully`);
      process.exit(0);
    } catch (error) {
      console.error(`❌ Error during shutdown:`, error.message);
      process.exit(1);
    }
  };
  
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
}

/**
 * Main consumer function
 */
async function runConsumer() {
  console.log(`🚀 Starting Kafka Consumer Example`);
  console.log(`=================================`);
  console.log(`📋 Configuration:`);
  console.log(`   - Brokers: ${KAFKA_CONFIG.brokers.join(', ')}`);
  console.log(`   - Client ID: ${KAFKA_CONFIG.clientId}`);
  console.log(`   - Group ID: ${KAFKA_CONFIG.groupId}`);
  console.log(`   - Schema Registry: ${SCHEMA_REGISTRY_CONFIG.host}`);
  console.log(`   - Topics: ${Object.values(TOPICS).join(', ')}`);
  
  const consumer = kafka.consumer({
    groupId: KAFKA_CONFIG.groupId,
    sessionTimeout: 30000,
    heartbeatInterval: 3000,
    maxWaitTimeInMs: 5000,
    retry: {
      initialRetryTime: 300,
      retries: 3,
      maxRetryTime: 30000,
    },
  });
  
  // Setup graceful shutdown
  setupSignalHandlers(consumer);
  
  try {
    // Connect to Kafka
    console.log(`\n🔌 Connecting to Kafka...`);
    await consumer.connect();
    console.log(`✅ Connected to Kafka successfully`);
    
    // Subscribe to topics
    console.log(`\n📝 Subscribing to topics...`);
    await consumer.subscribe({
      topics: Object.values(TOPICS),
      fromBeginning: true // Start from beginning to see all messages
    });
    console.log(`✅ Subscribed to ${Object.values(TOPICS).length} topics`);
    
    // Start consuming messages
    console.log(`\n🎧 Starting message consumption...`);
    console.log(`   - Press Ctrl+C to stop the consumer gracefully`);
    console.log(`   - Messages will be displayed as they arrive`);
    console.log(`\n${'='.repeat(80)}`);
    
    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        await processMessage(topic, message);
      },
      eachBatch: async ({ batch }) => {
        // Optional: Handle batch processing
        if (batch.messages.length > 1) {
          console.log(`\n📦 Processing batch of ${batch.messages.length} messages from ${batch.topic}`);
        }
      },
    });
    
  } catch (error) {
    console.error(`\n💥 Consumer failed:`, error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    
    try {
      await consumer.disconnect();
    } catch (disconnectError) {
      console.error(`❌ Error during disconnect:`, disconnectError.message);
    }
    
    process.exit(1);
  }
}

/**
 * Check if topics exist and create them if needed
 */
async function ensureTopicsExist() {
  console.log(`\n🔍 Checking topic existence...`);
  
  const admin = kafka.admin();
  
  try {
    await admin.connect();
    
    const existingTopics = await admin.listTopics();
    const requiredTopics = Object.values(TOPICS);
    const missingTopics = requiredTopics.filter(topic => !existingTopics.includes(topic));
    
    if (missingTopics.length > 0) {
      console.log(`📝 Creating missing topics: ${missingTopics.join(', ')}`);
      
      await admin.createTopics({
        topics: missingTopics.map(topic => ({
          topic,
          numPartitions: 3,
          replicationFactor: 1,
          configEntries: [
            { name: 'cleanup.policy', value: 'delete' },
            { name: 'retention.ms', value: '86400000' }, // 1 day
          ]
        }))
      });
      
      console.log(`✅ Topics created successfully`);
    } else {
      console.log(`✅ All required topics exist`);
    }
    
    // List final topics
    const finalTopics = await admin.listTopics();
    console.log(`📋 Available topics: ${finalTopics.join(', ')}`);
    
  } catch (error) {
    console.warn(`⚠️  Could not check/create topics:`, error.message);
    console.log(`   This is normal if topics are auto-created`);
  } finally {
    await admin.disconnect();
  }
}

// Main execution
async function main() {
  try {
    // Ensure topics exist
    await ensureTopicsExist();
    
    // Start consuming
    await runConsumer();
  } catch (error) {
    console.error(`💥 Failed to start consumer:`, error.message);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { runConsumer, processMessage };
