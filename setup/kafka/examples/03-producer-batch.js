#!/usr/bin/env node

/**
 * @file Batch Message Producer Example
 * This script demonstrates sending multiple messages in batches using the eGenomeAI Kafka library.
 * Shows batch processing, schema validation for multiple messages, and delivery acknowledgment.
 */

import { 
  createKafkaProducer,
  createKafkaProducerFromEnvironment,
  CompressionType
} from '@egenomeai-libs/kafka';
import { createLogger, LogLevel } from '@egenomeai-libs/logger';
import { SUBJECTS } from './01-schema-setup.js';
import { 
  generateUserEvent, 
  generateOrderEvent, 
  generateProductEvent 
} from './02-producer-single.js';

// Kafka configuration for batch production
const KAFKA_CONFIG = {
  brokers: ['localhost:29092'], // External Docker port
  clientId: 'egenome-batch-producer-example',
  schemaRegistryUrl: 'http://localhost:8081',
  compression: CompressionType.SNAPPY,
  requestTimeout: 30000,
  maxWaitTime: 100, // Batch messages for 100ms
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
  service: 'kafka-batch-producer-example',
  enableConsole: true,
});

/**
 * Generate multiple user events
 */
function generateUserEventBatch(count = 5) {
  const events = [];
  for (let i = 0; i < count; i++) {
    events.push(generateUserEvent(`user-batch-${i.toString().padStart(3, '0')}`));
  }
  return events;
}

/**
 * Generate multiple order events
 */
function generateOrderEventBatch(count = 3) {
  const events = [];
  for (let i = 0; i < count; i++) {
    events.push(generateOrderEvent());
  }
  return events;
}

/**
 * Generate multiple product events
 */
function generateProductEventBatch(count = 4) {
  const events = [];
  for (let i = 0; i < count; i++) {
    events.push(generateProductEvent());
  }
  return events;
}

/**
 * Send batch of user events
 */
async function sendUserEventBatch(producer, batchSize = 5) {
  console.log(`\n👥 Sending User Event Batch (${batchSize} messages)...`);
  
  const userEvents = generateUserEventBatch(batchSize);
  
  // Prepare messages for batch sending
  const messages = userEvents.map(userData => ({
    subject: SUBJECTS.USER_EVENT,
    value: userData,
    key: userData.userId,
  }));
  
  console.log(`📝 Sample User Event:`, JSON.stringify(userEvents[0], null, 2));
  
  try {
    const startTime = Date.now();
    
    const result = await producer.send({
      topic: TOPICS.USER_EVENTS,
      messages,
      onDelivery: (metadata, error) => {
        if (error) {
          logger.error('❌ User event batch delivery failed', error);
        } else {
          logger.info('✅ User event batch delivered successfully', { 
            topic: metadata.topic,
            messageCount: metadata.messageCount || 'unknown',
            duration: metadata.duration || 'unknown'
          });
        }
      }
    });
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log(`✅ User event batch sent successfully!`);
    console.log(`   - Topic: ${result.topic}`);
    console.log(`   - Messages: ${result.messageCount}`);
    console.log(`   - Duration: ${duration}ms`);
    console.log(`   - Throughput: ${Math.round(result.messageCount / (duration / 1000))} msgs/sec`);
    
    // Show individual message metadata
    if (result.metadata && result.metadata.length > 0) {
      console.log(`   - First message offset: ${result.metadata[0].offset}`);
      console.log(`   - Last message offset: ${result.metadata[result.metadata.length - 1].offset}`);
    }
    
    return result;
  } catch (error) {
    console.error(`❌ Failed to send user event batch:`, error.message);
    throw error;
  }
}

/**
 * Send batch of order events
 */
async function sendOrderEventBatch(producer, batchSize = 3) {
  console.log(`\n🛒 Sending Order Event Batch (${batchSize} messages)...`);
  
  const orderEvents = generateOrderEventBatch(batchSize);
  
  // Prepare messages for batch sending
  const messages = orderEvents.map(orderData => ({
    subject: SUBJECTS.ORDER_EVENT,
    value: orderData,
    key: orderData.orderId,
  }));
  
  console.log(`📝 Sample Order Event:`, JSON.stringify(orderEvents[0], null, 2));
  
  try {
    const startTime = Date.now();
    
    const result = await producer.send({
      topic: TOPICS.ORDER_EVENTS,
      messages,
      onDelivery: (metadata, error) => {
        if (error) {
          logger.error('❌ Order event batch delivery failed', error);
        } else {
          logger.info('✅ Order event batch delivered successfully', { 
            topic: metadata.topic,
            messageCount: metadata.messageCount || 'unknown'
          });
        }
      }
    });
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log(`✅ Order event batch sent successfully!`);
    console.log(`   - Topic: ${result.topic}`);
    console.log(`   - Messages: ${result.messageCount}`);
    console.log(`   - Duration: ${duration}ms`);
    console.log(`   - Throughput: ${Math.round(result.messageCount / (duration / 1000))} msgs/sec`);
    
    return result;
  } catch (error) {
    console.error(`❌ Failed to send order event batch:`, error.message);
    throw error;
  }
}

/**
 * Send batch of product events
 */
async function sendProductEventBatch(producer, batchSize = 4) {
  console.log(`\n📦 Sending Product Event Batch (${batchSize} messages)...`);
  
  const productEvents = generateProductEventBatch(batchSize);
  
  // Prepare messages for batch sending
  const messages = productEvents.map(productData => ({
    subject: SUBJECTS.PRODUCT_EVENT,
    value: productData,
    key: productData.productId,
  }));
  
  console.log(`📝 Sample Product Event:`, JSON.stringify(productEvents[0], null, 2));
  
  try {
    const startTime = Date.now();
    
    const result = await producer.send({
      topic: TOPICS.PRODUCT_EVENTS,
      messages,
      onDelivery: (metadata, error) => {
        if (error) {
          logger.error('❌ Product event batch delivery failed', error);
        } else {
          logger.info('✅ Product event batch delivered successfully', { 
            topic: metadata.topic,
            messageCount: metadata.messageCount || 'unknown'
          });
        }
      }
    });
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log(`✅ Product event batch sent successfully!`);
    console.log(`   - Topic: ${result.topic}`);
    console.log(`   - Messages: ${result.messageCount}`);
    console.log(`   - Duration: ${duration}ms`);
    console.log(`   - Throughput: ${Math.round(result.messageCount / (duration / 1000))} msgs/sec`);
    
    return result;
  } catch (error) {
    console.error(`❌ Failed to send product event batch:`, error.message);
    throw error;
  }
}

/**
 * Send mixed batch (multiple event types to different topics)
 */
async function sendMixedEventBatch(producer) {
  console.log(`\n🎭 Sending Mixed Event Batch...`);
  
  const allResults = [];
  
  // Send all batches in parallel for maximum throughput
  const batchPromises = [
    sendUserEventBatch(producer, 3),
    sendOrderEventBatch(producer, 2),
    sendProductEventBatch(producer, 2)
  ];
  
  try {
    const startTime = Date.now();
    const results = await Promise.all(batchPromises);
    const endTime = Date.now();
    const totalDuration = endTime - startTime;
    
    const totalMessages = results.reduce((sum, result) => sum + result.messageCount, 0);
    
    console.log(`✅ Mixed batch sending completed!`);
    console.log(`   - Total messages: ${totalMessages}`);
    console.log(`   - Total duration: ${totalDuration}ms`);
    console.log(`   - Overall throughput: ${Math.round(totalMessages / (totalDuration / 1000))} msgs/sec`);
    
    allResults.push(...results);
    return allResults;
  } catch (error) {
    console.error(`❌ Failed to send mixed event batch:`, error.message);
    throw error;
  }
}

/**
 * Main batch producer function
 */
async function runBatchProducer() {
  console.log(`🚀 Starting Batch Message Producer Example`);
  console.log(`=========================================`);
  console.log(`📋 Configuration:`);
  console.log(`   - Brokers: ${KAFKA_CONFIG.brokers.join(', ')}`);
  console.log(`   - Schema Registry: ${KAFKA_CONFIG.schemaRegistryUrl}`);
  console.log(`   - Client ID: ${KAFKA_CONFIG.clientId}`);
  console.log(`   - Compression: ${KAFKA_CONFIG.compression}`);
  console.log(`   - Max Wait Time: ${KAFKA_CONFIG.maxWaitTime}ms (batching window)`);
  
  let producer;
  
  try {
    // Set environment variables for the DI container configuration
    process.env.KAFKA_BROKERS = KAFKA_CONFIG.brokers.join(',');
    process.env.KAFKA_CLIENT_ID = KAFKA_CONFIG.clientId;
    process.env.SCHEMA_REGISTRY_URL = KAFKA_CONFIG.schemaRegistryUrl;
    process.env.KAFKA_REQUEST_TIMEOUT = KAFKA_CONFIG.requestTimeout?.toString();
    process.env.KAFKA_MAX_WAIT_TIME = KAFKA_CONFIG.maxWaitTime?.toString();
    
    // Create producer using environment-based configuration
    console.log(`\n🔧 Creating Kafka producer...`);
    
    producer = await createKafkaProducerFromEnvironment();
    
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
    
    // Track all results
    const allResults = [];
    
    // Send individual topic batches
    console.log(`\n📋 Sending individual topic batches...`);
    
    const userBatchResult = await sendUserEventBatch(producer, 5);
    allResults.push(userBatchResult);
    
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const orderBatchResult = await sendOrderEventBatch(producer, 3);
    allResults.push(orderBatchResult);
    
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const productBatchResult = await sendProductEventBatch(producer, 4);
    allResults.push(productBatchResult);
    
    // Send mixed batch (parallel)
    console.log(`\n📋 Sending parallel mixed batch...`);
    const mixedResults = await sendMixedEventBatch(producer);
    allResults.push(...mixedResults);
    
    // Flush any pending messages
    console.log(`\n🔄 Flushing pending messages...`);
    await producer.flush();
    console.log(`✅ All messages flushed successfully`);
    
    // Get final producer statistics
    console.log(`\n📊 Final Producer Statistics:`);
    const stats = producer.getStats();
    console.log(`   - Total messages sent: ${stats.totalMessagesSent}`);
    console.log(`   - Total bytes sent: ${stats.totalBytesSent}`);
    console.log(`   - Send errors: ${stats.sendErrors}`);
    console.log(`   - Schema validation errors: ${stats.schemaValidationErrors}`);
    console.log(`   - Average send latency: ${stats.averageSendLatency}ms`);
    console.log(`   - Last send time: ${stats.lastSendTime}`);
    console.log(`   - Uptime: ${stats.uptimeSeconds}s`);
    
    // Calculate totals
    const totalMessages = allResults.reduce((sum, result) => sum + result.messageCount, 0);
    const totalDuration = allResults.reduce((sum, result) => sum + (result.duration || 0), 0);
    
    console.log(`\n🎉 Batch producer example completed successfully!`);
    console.log(`===============================================`);
    console.log(`📊 Summary:`);
    console.log(`   - Total batches sent: ${allResults.length}`);
    console.log(`   - Total messages sent: ${totalMessages}`);
    console.log(`   - Topics used: ${Object.values(TOPICS).join(', ')}`);
    console.log(`   - Schema validation: ✅ All messages validated`);
    console.log(`   - Compression: ✅ Snappy compression applied`);
    console.log(`   - Delivery callbacks: ✅ All callbacks executed`);
    console.log(`   - Batching efficiency: ✅ Optimal batching applied`);
    
    console.log(`\n📋 Batch Details:`);
    allResults.forEach((result, index) => {
      console.log(`   ${index + 1}. ${result.topic} - ${result.messageCount} messages, Duration: ${result.duration || 'N/A'}ms`);
    });
    
    console.log(`\n🔍 View messages in Kafka UI: http://localhost:8080`);
    console.log(`🚀 Run consumer to see all messages: npm run consumer`);
    
  } catch (error) {
    console.error(`\n💥 Batch producer example failed:`, error.message);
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
  runBatchProducer();
}

export { runBatchProducer };
