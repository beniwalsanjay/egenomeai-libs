#!/usr/bin/env node

/**
 * @file Comprehensive Cache Demo
 * This script demonstrates the complete eGenomeAI cache library workflow:
 * 1. Basic cache operations with memory store
 * 2. Redis store setup and persistence
 * 3. Multi-tier caching with L1 (memory) + L2 (Redis)
 * 4. Advanced patterns (cache-aside, write-through, bulk operations)
 * 5. Statistics monitoring and operational insights
 * 
 * This provides a complete end-to-end example of the library capabilities.
 */

import { runBasicPatterns } from './01-basic-patterns.js';
import { runRedisExamples, checkRedisAvailability } from './02-redis-store.js';
import { runMultiTierExamples, checkL2Availability } from './03-multi-tier-cache.js';
import { runAdvancedPatterns } from './04-advanced-patterns.js';
import { runStatisticsMonitoring } from './05-statistics-monitoring.js';

/**
 * Sleep helper function
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Display demo introduction
 */
function displayIntroduction() {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`🚀 eGenomeAI Cache Library - Comprehensive Demo`);
  console.log(`${'='.repeat(80)}`);
  console.log(`\nThis demo showcases the complete cache library workflow:`);
  console.log(`\n  1. 📦 Basic Patterns - Memory store operations and cache item service`);
  console.log(`  2. 🔴 Redis Store - Persistent caching with Redis backend`);
  console.log(`  3. 🏗️  Multi-Tier Cache - L1 (Memory) + L2 (Redis) architecture`);
  console.log(`  4. 🎯 Advanced Patterns - Production-ready caching strategies`);
  console.log(`  5. 📊 Statistics & Monitoring - Operational insights and metrics`);
  console.log(`\n🎯 Key Features Demonstrated:`);
  console.log(`  • Multiple store types with consistent API`);
  console.log(`  • Automatic cache promotion and write-through strategies`);
  console.log(`  • Enterprise-grade error handling and retry logic`);
  console.log(`  • SOLID principles architecture with clean DI patterns`);
  console.log(`  • Production-ready monitoring and alerting`);
  console.log(`  • Performance optimization and bulk operations`);
  console.log(`\n${'='.repeat(80)}`);
}

/**
 * Check prerequisites for the demo
 */
async function checkPrerequisites() {
  console.log(`\n🔍 Checking prerequisites...`);
  
  const checks = {
    basicCache: true, // Memory cache always available
    redisCache: false,
    multiTier: false,
  };

  // Check Redis availability (optional but recommended)
  try {
    checks.redisCache = await checkRedisAvailability();
    if (checks.redisCache) {
      checks.multiTier = await checkL2Availability();
    }
  } catch (error) {
    console.log(`   ⚠️  Redis check failed: ${error.message}`);
  }

  console.log(`\n📋 Prerequisite Status:`);
  console.log(`   • Basic Cache (Memory): ${checks.basicCache ? '✅ Available' : '❌ Not Available'}`);
  console.log(`   • Redis Cache: ${checks.redisCache ? '✅ Available' : '⚠️  Not Available (optional)'}`);
  console.log(`   • Multi-Tier Cache: ${checks.multiTier ? '✅ Available' : '⚠️  Not Available (needs Redis)'}`);

  if (!checks.redisCache) {
    console.log(`\n💡 To enable full demo features:`);
    console.log(`   1. Start Redis: docker-compose up -d`);
    console.log(`   2. Wait for Redis to be ready (30 seconds)`);
    console.log(`   3. Run this demo again`);
    console.log(`\n🔄 Continuing with available features...`);
  }

  return checks;
}

/**
 * Step 1: Basic Patterns Demo
 */
async function step1_BasicPatterns() {
  console.log(`\n🔧 STEP 1: Basic Cache Patterns`);
  console.log(`${'─'.repeat(50)}`);
  console.log(`Demonstrating fundamental cache operations...`);
  
  try {
    // Run a subset of basic patterns for the demo
    const { memoryStoreBasics, cacheItemServiceExamples } = await import('./01-basic-patterns.js');
    
    await memoryStoreBasics();
    await sleep(1000);
    await cacheItemServiceExamples();
    
    console.log(`✅ Step 1 completed successfully`);
    return true;
  } catch (error) {
    console.error(`❌ Step 1 failed:`, error.message);
    return false;
  }
}

/**
 * Step 2: Redis Store Demo
 */
async function step2_RedisStore(redisAvailable) {
  console.log(`\n🔴 STEP 2: Redis Store Operations`);
  console.log(`${'─'.repeat(50)}`);
  
  if (!redisAvailable) {
    console.log(`⚠️  Skipping Redis demo - Redis not available`);
    console.log(`   This step requires Redis to be running`);
    return true; // Don't fail the overall demo
  }
  
  console.log(`Demonstrating Redis persistence and configuration...`);
  
  try {
    const { redisStoreBasics, redisConfigurationExamples } = await import('./02-redis-store.js');
    
    await redisStoreBasics();
    await sleep(1000);
    await redisConfigurationExamples();
    
    console.log(`✅ Step 2 completed successfully`);
    return true;
  } catch (error) {
    console.error(`❌ Step 2 failed:`, error.message);
    return false;
  }
}

/**
 * Step 3: Multi-Tier Cache Demo
 */
async function step3_MultiTierCache(multiTierAvailable) {
  console.log(`\n🏗️  STEP 3: Multi-Tier Caching`);
  console.log(`${'─'.repeat(50)}`);
  
  if (!multiTierAvailable) {
    console.log(`⚠️  Skipping multi-tier demo - Redis L2 cache not available`);
    console.log(`   This step requires Redis for L2 cache functionality`);
    return true;
  }
  
  console.log(`Demonstrating L1 (Memory) + L2 (Redis) architecture...`);
  
  try {
    const { basicMultiTierOperations, cachePerformanceComparison } = await import('./03-multi-tier-cache.js');
    
    await basicMultiTierOperations();
    await sleep(1000);
    await cachePerformanceComparison();
    
    console.log(`✅ Step 3 completed successfully`);
    return true;
  } catch (error) {
    console.error(`❌ Step 3 failed:`, error.message);
    return false;
  }
}

/**
 * Step 4: Advanced Patterns Demo
 */
async function step4_AdvancedPatterns() {
  console.log(`\n🎯 STEP 4: Advanced Cache Patterns`);
  console.log(`${'─'.repeat(50)}`);
  console.log(`Demonstrating production-ready caching strategies...`);
  
  try {
    const { 
      cacheAsidePattern, 
      writeThroughPattern, 
      bulkOperationsPattern 
    } = await import('./04-advanced-patterns.js');
    
    await cacheAsidePattern();
    await sleep(1000);
    await writeThroughPattern();
    await sleep(1000);
    await bulkOperationsPattern();
    
    console.log(`✅ Step 4 completed successfully`);
    return true;
  } catch (error) {
    console.error(`❌ Step 4 failed:`, error.message);
    return false;
  }
}

/**
 * Step 5: Statistics & Monitoring Demo
 */
async function step5_StatisticsMonitoring() {
  console.log(`\n📊 STEP 5: Statistics & Monitoring`);
  console.log(`${'─'.repeat(50)}`);
  console.log(`Demonstrating operational insights and monitoring...`);
  
  try {
    const { 
      basicStatisticsMonitoring, 
      realTimePerformanceMonitoring,
      operationalDashboard 
    } = await import('./05-statistics-monitoring.js');
    
    await basicStatisticsMonitoring();
    await sleep(1000);
    await realTimePerformanceMonitoring();
    await sleep(1000);
    await operationalDashboard();
    
    console.log(`✅ Step 5 completed successfully`);
    return true;
  } catch (error) {
    console.error(`❌ Step 5 failed:`, error.message);
    return false;
  }
}

/**
 * Display final summary
 */
function displaySummary(steps, prerequisites) {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`🎉 eGenomeAI Cache Library Demo Completed!`);
  console.log(`${'='.repeat(80)}`);
  
  console.log(`\n📊 Demo Results:`);
  console.log(`  Step 1 - Basic Patterns:         ${steps.step1 ? '✅ Success' : '❌ Failed'}`);
  console.log(`  Step 2 - Redis Store:            ${steps.step2 ? '✅ Success' : '❌ Failed'} ${!prerequisites.redisCache ? '(skipped)' : ''}`);
  console.log(`  Step 3 - Multi-Tier Cache:       ${steps.step3 ? '✅ Success' : '❌ Failed'} ${!prerequisites.multiTier ? '(skipped)' : ''}`);
  console.log(`  Step 4 - Advanced Patterns:      ${steps.step4 ? '✅ Success' : '❌ Failed'}`);
  console.log(`  Step 5 - Statistics Monitoring:  ${steps.step5 ? '✅ Success' : '❌ Failed'}`);
  
  const completedSteps = Object.values(steps).filter(Boolean).length;
  const totalSteps = Object.keys(steps).length;
  
  console.log(`\n🏆 Overall Success Rate: ${completedSteps}/${totalSteps} (${Math.round(completedSteps/totalSteps*100)}%)`);
  
  if (completedSteps === totalSteps) {
    console.log(`\n🎯 All features demonstrated successfully!`);
    console.log(`\n🚀 You can now:`);
    console.log(`  • Run individual examples: npm run basic-patterns, npm run redis-store`);
    console.log(`  • Explore multi-tier caching: npm run multi-tier`);
    console.log(`  • Test advanced patterns: npm run advanced-patterns`);
    console.log(`  • Monitor cache performance: npm run statistics`);
    
    if (prerequisites.redisCache) {
      console.log(`  • View Redis data: http://localhost:5540 (RedisInsight)`);
    }
    
    console.log(`\n📚 Integration Options:`);
    console.log(`  • Import library: import { createMemoryStore } from '@egenomeai-libs/cache'`);
    console.log(`  • Use with DI: @inject(CACHE_TYPES.ICacheService)`);
    console.log(`  • Production setup: createProductionStore(namespace)`);
    console.log(`  • Multi-tier: createMultiTierStore(l1Config, l2Config)`);
  } else {
    console.log(`\n⚠️  Some steps failed or were skipped. Check the logs above for details.`);
    
    if (!prerequisites.redisCache) {
      console.log(`\n🔧 To enable full functionality:`);
      console.log(`  1. Install Redis: docker-compose up -d`);
      console.log(`  2. Wait for Redis startup (30-60 seconds)`);
      console.log(`  3. Run the demo again: npm run demo`);
    }
  }
  
  console.log(`\n🎓 What You've Learned:`);
  console.log(`  • Different cache store types and their use cases`);
  console.log(`  • Cache patterns: cache-aside, write-through, multi-tier`);
  console.log(`  • Performance optimization and bulk operations`);
  console.log(`  • Production monitoring and operational insights`);
  console.log(`  • Error handling and fallback strategies`);
  
  console.log(`\n${'='.repeat(80)}`);
}

/**
 * Run performance benchmark
 */
async function runPerformanceBenchmark() {
  console.log(`\n⚡ BONUS: Performance Benchmark`);
  console.log(`${'─'.repeat(50)}`);
  console.log(`Quick performance comparison across store types...`);
  
  try {
    const { createMemoryStore, createRedisStore } = await import('@egenomeai-libs/cache');
    
    // Memory store benchmark
    const memoryStore = await createMemoryStore({ maxItems: 1000 });
    const memoryStart = Date.now();
    
    for (let i = 0; i < 100; i++) {
      await memoryStore.set(`bench:mem:${i}`, { id: i, data: `memory_${i}` });
    }
    for (let i = 0; i < 100; i++) {
      await memoryStore.get(`bench:mem:${i}`);
    }
    
    const memoryTime = Date.now() - memoryStart;
    await memoryStore.close();
    
    console.log(`   📊 Memory Store: 200 operations in ${memoryTime}ms (${(200000/memoryTime).toFixed(0)} ops/sec)`);
    
    // Redis benchmark (if available)
    try {
      const redisStore = await createRedisStore({ keyPrefix: 'bench:' });
      const redisStart = Date.now();
      
      for (let i = 0; i < 100; i++) {
        await redisStore.set(`redis:${i}`, { id: i, data: `redis_${i}` });
      }
      for (let i = 0; i < 100; i++) {
        await redisStore.get(`redis:${i}`);
      }
      
      const redisTime = Date.now() - redisStart;
      await redisStore.close();
      
      console.log(`   📊 Redis Store: 200 operations in ${redisTime}ms (${(200000/redisTime).toFixed(0)} ops/sec)`);
      console.log(`   📈 Memory vs Redis: ${(redisTime/memoryTime).toFixed(1)}x difference`);
      
    } catch (error) {
      console.log(`   ⚠️  Redis benchmark skipped: ${error.message}`);
    }
    
    console.log(`✅ Performance benchmark completed`);
    
  } catch (error) {
    console.warn(`⚠️  Performance benchmark failed: ${error.message}`);
  }
}

/**
 * Main demo function
 */
async function runComprehensiveDemo() {
  displayIntroduction();
  
  // Check prerequisites
  const prerequisites = await checkPrerequisites();
  
  const steps = {
    step1: false,
    step2: false,
    step3: false,
    step4: false,
    step5: false
  };
  
  try {
    console.log(`\n⚡ Starting comprehensive cache demo workflow...`);
    
    // Step 1: Basic Patterns (always available)
    steps.step1 = await step1_BasicPatterns();
    if (!steps.step1) {
      throw new Error('Basic patterns failed - cannot continue');
    }
    
    await sleep(2000); // Brief pause between steps
    
    // Step 2: Redis Store (optional)
    steps.step2 = await step2_RedisStore(prerequisites.redisCache);
    if (!steps.step2 && prerequisites.redisCache) {
      console.warn(`⚠️  Redis store failed, continuing with remaining steps...`);
    }
    
    await sleep(2000);
    
    // Step 3: Multi-Tier Cache (needs Redis)
    steps.step3 = await step3_MultiTierCache(prerequisites.multiTier);
    if (!steps.step3 && prerequisites.multiTier) {
      console.warn(`⚠️  Multi-tier cache failed, continuing with remaining steps...`);
    }
    
    await sleep(2000);
    
    // Step 4: Advanced Patterns (always runs)
    steps.step4 = await step4_AdvancedPatterns();
    if (!steps.step4) {
      console.warn(`⚠️  Advanced patterns failed, continuing with final step...`);
    }
    
    await sleep(2000);
    
    // Step 5: Statistics & Monitoring (always runs)
    steps.step5 = await step5_StatisticsMonitoring();
    
    await sleep(1000);
    
    // Bonus: Performance benchmark
    await runPerformanceBenchmark();
    
  } catch (error) {
    console.error(`\n💥 Demo failed:`, error.message);
  } finally {
    displaySummary(steps, prerequisites);
  }
  
  // Exit with appropriate code
  const criticalSteps = [steps.step1, steps.step4, steps.step5]; // Essential steps
  const criticalSuccess = criticalSteps.every(Boolean);
  process.exit(criticalSuccess ? 0 : 1);
}

/**
 * Interactive mode - let user choose steps to run
 */
async function runInteractiveDemo() {
  console.log(`\n🎮 Interactive Demo Mode`);
  console.log(`Choose which steps to run:`);
  console.log(`  1. Basic patterns only`);
  console.log(`  2. Redis store only`);
  console.log(`  3. Multi-tier cache only`);
  console.log(`  4. Advanced patterns only`);
  console.log(`  5. Statistics monitoring only`);
  console.log(`  6. Performance benchmark only`);
  console.log(`  7. Run full demo (all steps)`);
  
  // For this example, we'll default to full demo
  // In a real interactive version, you'd use readline to get user input
  console.log(`\nRunning full demo (option 7)...`);
  await runComprehensiveDemo();
}

/**
 * Quick demo mode - essential features only
 */
async function runQuickDemo() {
  console.log(`\n⚡ Quick Demo Mode - Essential Features Only\n`);
  
  try {
    console.log(`🔧 Running basic patterns...`);
    const { memoryStoreBasics } = await import('./01-basic-patterns.js');
    await memoryStoreBasics();
    
    console.log(`\n🎯 Running cache-aside pattern...`);
    const { cacheAsidePattern } = await import('./04-advanced-patterns.js');
    await cacheAsidePattern();
    
    console.log(`\n📊 Running basic monitoring...`);
    const { basicStatisticsMonitoring } = await import('./05-statistics-monitoring.js');
    await basicStatisticsMonitoring();
    
    console.log(`\n✅ Quick demo completed! Run 'npm run demo' for the full experience.`);
    
  } catch (error) {
    console.error(`\n💥 Quick demo failed:`, error.message);
    process.exit(1);
  }
}

// Handle command line arguments
const args = process.argv.slice(2);
const interactiveMode = args.includes('--interactive') || args.includes('-i');
const quickMode = args.includes('--quick') || args.includes('-q');

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  if (interactiveMode) {
    runInteractiveDemo();
  } else if (quickMode) {
    runQuickDemo();
  } else {
    runComprehensiveDemo();
  }
}

export { 
  runComprehensiveDemo, 
  runInteractiveDemo,
  runQuickDemo,
  step1_BasicPatterns,
  step2_RedisStore,
  step3_MultiTierCache,
  step4_AdvancedPatterns,
  step5_StatisticsMonitoring,
  runPerformanceBenchmark,
};
