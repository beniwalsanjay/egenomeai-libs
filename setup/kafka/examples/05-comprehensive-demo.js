#!/usr/bin/env node

/**
 * @file Comprehensive Demo
 * This script demonstrates the complete eGenomeAI Kafka library workflow:
 * 1. Schema registration with Schema Registry
 * 2. Single message production with schema validation
 * 3. Batch message production with high throughput
 * 4. Message consumption and processing
 * 
 * This provides a complete end-to-end example of the library capabilities.
 */

import { createLogger, LogLevel } from '@egenomeai-libs/logger';
import { setupSchemas } from './01-schema-setup.js';
import { runSingleProducer } from './02-producer-single.js';
import { runBatchProducer } from './03-producer-batch.js';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Setup logger for demo
const logger = createLogger({
  level: LogLevel.INFO,
  service: 'kafka-comprehensive-demo',
  enableConsole: true,
});

/**
 * Sleep helper function
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Run a command and wait for it to complete
 */
function runCommand(command, args = [], options = {}) {
  return new Promise((resolve, reject) => {
    console.log(`🔧 Running: ${command} ${args.join(' ')}`);
    
    const child = spawn(command, args, {
      stdio: 'inherit',
      ...options
    });
    
    child.on('close', (code) => {
      if (code === 0) {
        resolve(code);
      } else {
        reject(new Error(`Command failed with exit code ${code}`));
      }
    });
    
    child.on('error', (error) => {
      reject(error);
    });
  });
}

/**
 * Start the consumer in the background
 */
function startConsumerBackground() {
  return new Promise((resolve, reject) => {
    console.log(`🎧 Starting consumer in background...`);
    
    const consumerPath = join(__dirname, '04-consumer.js');
    const child = spawn('node', [consumerPath], {
      stdio: ['inherit', 'pipe', 'pipe'],
      detached: false
    });
    
    let outputReceived = false;
    
    child.stdout.on('data', (data) => {
      const output = data.toString();
      process.stdout.write(output);
      
      // Look for consumer ready signal
      if (output.includes('Starting message consumption') && !outputReceived) {
        outputReceived = true;
        console.log(`✅ Consumer is ready to receive messages`);
        resolve(child);
      }
    });
    
    child.stderr.on('data', (data) => {
      process.stderr.write(data);
    });
    
    child.on('error', (error) => {
      reject(error);
    });
    
    // Timeout if consumer doesn't start
    setTimeout(() => {
      if (!outputReceived) {
        child.kill();
        reject(new Error('Consumer failed to start within timeout'));
      }
    }, 10000);
  });
}

/**
 * Check if Kafka and Schema Registry are available
 */
async function checkPrerequisites() {
  console.log(`🔍 Checking prerequisites...`);
  
  try {
    // Check Schema Registry
    const schemaResponse = await fetch('http://localhost:8081/subjects');
    if (!schemaResponse.ok) {
      throw new Error('Schema Registry not responding');
    }
    console.log(`✅ Schema Registry is available at http://localhost:8081`);
    
    // Check Kafka UI (optional)
    try {
      const uiResponse = await fetch('http://localhost:8080', { signal: AbortSignal.timeout(2000) });
      if (uiResponse.ok) {
        console.log(`✅ Kafka UI is available at http://localhost:8080`);
      }
    } catch (error) {
      console.log(`⚠️  Kafka UI not available (optional)`);
    }
    
    return true;
  } catch (error) {
    console.error(`❌ Prerequisites check failed:`, error.message);
    console.error(`   Make sure Docker Compose is running: docker-compose up -d`);
    return false;
  }
}

/**
 * Display demo introduction
 */
function displayIntroduction() {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`🚀 eGenomeAI Kafka Library - Comprehensive Demo`);
  console.log(`${'='.repeat(80)}`);
  console.log(`\nThis demo showcases the complete Kafka library workflow:`);
  console.log(`\n  1. 📋 Schema Registration - Register Avro schemas with Schema Registry`);
  console.log(`  2. 📤 Single Message Production - Send individual validated messages`);
  console.log(`  3. 📦 Batch Message Production - Send multiple messages efficiently`);
  console.log(`  4. 📥 Message Consumption - Consume and process messages`);
  console.log(`\n🎯 Key Features Demonstrated:`);
  console.log(`  • Mandatory schema validation using Confluent Schema Registry`);
  console.log(`  • Always-on Snappy compression for optimal performance`);
  console.log(`  • Delivery acknowledgment callbacks for reliable messaging`);
  console.log(`  • SOLID principles architecture with clean DI patterns`);
  console.log(`  • Enterprise-grade error handling and monitoring`);
  console.log(`  • Production-ready batching and throughput optimization`);
  console.log(`\n${'='.repeat(80)}`);
}

/**
 * Step 1: Setup schemas
 */
async function step1_SetupSchemas() {
  console.log(`\n🔧 STEP 1: Setting up schemas...`);
  console.log(`${'─'.repeat(50)}`);
  
  try {
    await setupSchemas();
    console.log(`✅ Step 1 completed successfully`);
    return true;
  } catch (error) {
    console.error(`❌ Step 1 failed:`, error.message);
    return false;
  }
}

/**
 * Step 2: Run single producer
 */
async function step2_SingleProducer() {
  console.log(`\n📤 STEP 2: Running single message producer...`);
  console.log(`${'─'.repeat(50)}`);
  
  try {
    await runSingleProducer();
    console.log(`✅ Step 2 completed successfully`);
    return true;
  } catch (error) {
    console.error(`❌ Step 2 failed:`, error.message);
    return false;
  }
}

/**
 * Step 3: Run batch producer
 */
async function step3_BatchProducer() {
  console.log(`\n📦 STEP 3: Running batch message producer...`);
  console.log(`${'─'.repeat(50)}`);
  
  try {
    await runBatchProducer();
    console.log(`✅ Step 3 completed successfully`);
    return true;
  } catch (error) {
    console.error(`❌ Step 3 failed:`, error.message);
    return false;
  }
}

/**
 * Step 4: Demonstrate consumption
 */
async function step4_DemonstrateConsumption() {
  console.log(`\n📥 STEP 4: Demonstrating message consumption...`);
  console.log(`${'─'.repeat(50)}`);
  console.log(`Starting consumer for 30 seconds to show message processing...`);
  
  let consumerProcess;
  
  try {
    // Start consumer
    consumerProcess = await startConsumerBackground();
    
    // Let it run for 30 seconds to consume messages
    console.log(`⏱️  Letting consumer run for 30 seconds...`);
    await sleep(30000);
    
    // Stop consumer gracefully
    console.log(`🛑 Stopping consumer...`);
    consumerProcess.kill('SIGINT');
    
    // Wait for clean shutdown
    await sleep(2000);
    
    console.log(`✅ Step 4 completed successfully`);
    return true;
  } catch (error) {
    console.error(`❌ Step 4 failed:`, error.message);
    if (consumerProcess) {
      consumerProcess.kill('SIGKILL');
    }
    return false;
  }
}

/**
 * Display final summary
 */
function displaySummary(steps) {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`🎉 eGenomeAI Kafka Library Demo Completed!`);
  console.log(`${'='.repeat(80)}`);
  
  console.log(`\n📊 Demo Results:`);
  console.log(`  Step 1 - Schema Setup:          ${steps.step1 ? '✅ Success' : '❌ Failed'}`);
  console.log(`  Step 2 - Single Producer:       ${steps.step2 ? '✅ Success' : '❌ Failed'}`);
  console.log(`  Step 3 - Batch Producer:        ${steps.step3 ? '✅ Success' : '❌ Failed'}`);
  console.log(`  Step 4 - Consumer Demo:         ${steps.step4 ? '✅ Success' : '❌ Failed'}`);
  
  const successCount = Object.values(steps).filter(Boolean).length;
  const totalSteps = Object.keys(steps).length;
  
  console.log(`\n🏆 Overall Success Rate: ${successCount}/${totalSteps} (${Math.round(successCount/totalSteps*100)}%)`);
  
  if (successCount === totalSteps) {
    console.log(`\n🎯 All features demonstrated successfully!`);
    console.log(`\n🚀 You can now:`);
    console.log(`  • Run individual examples: npm run producer-single, npm run producer-batch`);
    console.log(`  • Start a persistent consumer: npm run consumer`);
    console.log(`  • View messages in Kafka UI: http://localhost:8080`);
    console.log(`  • Explore schemas in Schema Registry: http://localhost:8081/subjects`);
    console.log(`\n📚 Integration Options:`);
    console.log(`  • Import library: import { createKafkaProducer } from '@egenomeai-libs/kafka'`);
    console.log(`  • Use with DI: @inject(KAFKA_TYPES.IKafkaProducer)`);
    console.log(`  • Production setup: setupProductionKafka(config)`);
  } else {
    console.log(`\n⚠️  Some steps failed. Check the logs above for details.`);
  }
  
  console.log(`\n${'='.repeat(80)}`);
}

/**
 * Main demo function
 */
async function runComprehensiveDemo() {
  displayIntroduction();
  
  // Check prerequisites
  const prerequisitesOk = await checkPrerequisites();
  if (!prerequisitesOk) {
    console.error(`\n💥 Demo cannot continue without required services.`);
    console.log(`\n🔧 To fix this:`);
    console.log(`  1. Make sure Docker is running`);
    console.log(`  2. Start services: docker-compose up -d`);
    console.log(`  3. Wait for services to be ready (30-60 seconds)`);
    console.log(`  4. Run this demo again`);
    process.exit(1);
  }
  
  const steps = {
    step1: false,
    step2: false,
    step3: false,
    step4: false
  };
  
  try {
    // Run all demo steps
    console.log(`\n⚡ Starting comprehensive demo workflow...`);
    
    steps.step1 = await step1_SetupSchemas();
    if (!steps.step1) {
      throw new Error('Schema setup failed');
    }
    
    await sleep(2000); // Brief pause between steps
    
    steps.step2 = await step2_SingleProducer();
    if (!steps.step2) {
      console.warn(`⚠️  Single producer failed, continuing with batch producer...`);
    }
    
    await sleep(2000); // Brief pause between steps
    
    steps.step3 = await step3_BatchProducer();
    if (!steps.step3) {
      console.warn(`⚠️  Batch producer failed, continuing with consumer demo...`);
    }
    
    await sleep(2000); // Brief pause between steps
    
    steps.step4 = await step4_DemonstrateConsumption();
    
  } catch (error) {
    console.error(`\n💥 Demo failed:`, error.message);
  } finally {
    displaySummary(steps);
  }
  
  // Exit with appropriate code
  const allSuccess = Object.values(steps).every(Boolean);
  process.exit(allSuccess ? 0 : 1);
}

/**
 * Interactive mode - let user choose steps to run
 */
async function runInteractiveDemo() {
  console.log(`\n🎮 Interactive Demo Mode`);
  console.log(`Choose which steps to run:`);
  console.log(`  1. Setup schemas only`);
  console.log(`  2. Run single producer only`);
  console.log(`  3. Run batch producer only`);
  console.log(`  4. Run consumer only`);
  console.log(`  5. Run full demo (all steps)`);
  
  // For this example, we'll default to full demo
  // In a real interactive version, you'd use readline to get user input
  console.log(`\nRunning full demo (option 5)...`);
  await runComprehensiveDemo();
}

// Handle command line arguments
const args = process.argv.slice(2);
const interactiveMode = args.includes('--interactive') || args.includes('-i');

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  if (interactiveMode) {
    runInteractiveDemo();
  } else {
    runComprehensiveDemo();
  }
}

export { 
  runComprehensiveDemo, 
  step1_SetupSchemas,
  step2_SingleProducer,
  step3_BatchProducer,
  step4_DemonstrateConsumption 
};
