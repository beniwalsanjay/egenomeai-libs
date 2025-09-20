#!/usr/bin/env node

/**
 * @file Statistics and Monitoring Examples
 * This script demonstrates cache statistics monitoring, performance tracking,
 * health checks, and operational metrics for production cache deployments.
 */

import {
  createMemoryStore,
  createRedisStore,
  createProductionStore,
  cacheItem,
  Ok,
  Err,
} from '@egenomeai-libs/cache';

/**
 * Sleep helper function
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Display section header
 */
function displayHeader(title) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📊 ${title}`);
  console.log(`${'='.repeat(60)}`);
}

/**
 * Performance metrics tracker
 */
class MetricsTracker {
  constructor() {
    this.metrics = {
      operations: {
        get: { count: 0, totalTime: 0, errors: 0 },
        set: { count: 0, totalTime: 0, errors: 0 },
        del: { count: 0, totalTime: 0, errors: 0 },
        mget: { count: 0, totalTime: 0, errors: 0 },
        mset: { count: 0, totalTime: 0, errors: 0 },
      },
      cache: {
        hits: 0,
        misses: 0,
        evictions: 0,
      },
      memory: {
        peakUsage: 0,
        currentUsage: 0,
      },
    };
    this.startTime = Date.now();
  }

  recordOperation(operation, duration, success = true) {
    if (this.metrics.operations[operation]) {
      this.metrics.operations[operation].count++;
      this.metrics.operations[operation].totalTime += duration;
      if (!success) {
        this.metrics.operations[operation].errors++;
      }
    }
  }

  recordCacheHit() {
    this.metrics.cache.hits++;
  }

  recordCacheMiss() {
    this.metrics.cache.misses++;
  }

  getHitRatio() {
    const total = this.metrics.cache.hits + this.metrics.cache.misses;
    return total > 0 ? this.metrics.cache.hits / total : 0;
  }

  getAverageOperationTime(operation) {
    const op = this.metrics.operations[operation];
    return op.count > 0 ? op.totalTime / op.count : 0;
  }

  getTotalOperations() {
    return Object.values(this.metrics.operations).reduce((sum, op) => sum + op.count, 0);
  }

  getUptime() {
    return Date.now() - this.startTime;
  }

  generateReport() {
    const uptime = this.getUptime();
    const hitRatio = this.getHitRatio();
    const totalOps = this.getTotalOperations();
    
    return {
      uptime: uptime,
      hitRatio: hitRatio,
      totalOperations: totalOps,
      operationsPerSecond: totalOps / (uptime / 1000),
      operations: this.metrics.operations,
      cache: this.metrics.cache,
      memory: this.metrics.memory,
    };
  }
}

/**
 * Basic Statistics Monitoring
 */
async function basicStatisticsMonitoring() {
  displayHeader('Basic Statistics Monitoring');
  
  try {
    const store = await createMemoryStore({
      maxItems: 100,
      defaultTtl: 60000,
      enableStats: true,
      autoCleanup: true,
    });

    console.log('✅ Memory store with statistics enabled');

    // Generate some cache activity
    console.log('\n🔸 Generating Cache Activity:');
    
    const activities = [
      () => store.set('stat:user:1', { name: 'User 1' }),
      () => store.set('stat:user:2', { name: 'User 2' }),
      () => store.set('stat:user:3', { name: 'User 3' }),
      () => store.get('stat:user:1'), // hit
      () => store.get('stat:user:2'), // hit
      () => store.get('stat:user:4'), // miss
      () => store.get('stat:user:5'), // miss
      () => store.set('stat:config:app', { version: '1.0' }),
      () => store.mset([
        { key: 'stat:temp:1', value: 'temp1' },
        { key: 'stat:temp:2', value: 'temp2' },
      ]),
      () => store.mget(['stat:user:1', 'stat:user:2', 'stat:user:3']),
    ];

    for (let i = 0; i < activities.length; i++) {
      await activities[i]();
      if (i % 3 === 2) {
        console.log(`   ✓ Completed ${i + 1}/${activities.length} operations`);
      }
    }

    // Get and display statistics
    console.log('\n📊 Cache Statistics:');
    
    const statsResult = await store.getStats();
    if (statsResult.ok) {
      const stats = statsResult.value;
      
      console.log(`   📈 Performance Metrics:`);
      console.log(`     • Hit Ratio: ${(stats.hitRatio * 100).toFixed(1)}%`);
      console.log(`     • Key Count: ${stats.keyCount}`);
      console.log(`     • Memory Usage: ${(stats.memoryUsageBytes / 1024).toFixed(1)} KB`);
      console.log(`     • Max Memory: ${(stats.maxMemoryUsageBytes / 1024).toFixed(1)} KB`);
      
      if (stats.operationCounts) {
        console.log(`   🔧 Operation Counts:`);
        Object.entries(stats.operationCounts).forEach(([op, count]) => {
          console.log(`     • ${op}: ${count}`);
        });
      }

      // Performance health check
      const performanceHealth = {
        hitRatio: stats.hitRatio >= 0.7 ? '✅ Good' : '⚠️  Needs improvement',
        memoryUsage: stats.memoryUsageBytes < 10 * 1024 * 1024 ? '✅ Normal' : '⚠️  High',
        keyCount: stats.keyCount < 1000 ? '✅ Normal' : '⚠️  High',
      };

      console.log(`   🏥 Health Check:`);
      Object.entries(performanceHealth).forEach(([metric, status]) => {
        console.log(`     • ${metric}: ${status}`);
      });
    }

    await store.close();
    console.log('\n✅ Basic statistics monitoring completed');

  } catch (error) {
    console.error('\n❌ Basic statistics monitoring failed:', error.message);
    throw error;
  }
}

/**
 * Real-time Performance Monitoring
 */
async function realTimePerformanceMonitoring() {
  displayHeader('Real-time Performance Monitoring');
  
  try {
    const store = await createMemoryStore({
      maxItems: 200,
      defaultTtl: 300000,
      enableStats: true,
    });

    const tracker = new MetricsTracker();
    console.log('✅ Real-time performance tracker initialized');

    // Wrapper function to track operations
    const trackedOperation = async (operation, fn) => {
      const start = Date.now();
      try {
        const result = await fn();
        const duration = Date.now() - start;
        tracker.recordOperation(operation, duration, true);
        
        // Record cache hits/misses for get operations
        if (operation === 'get' && result.ok) {
          if (result.value !== undefined) {
            tracker.recordCacheHit();
          } else {
            tracker.recordCacheMiss();
          }
        }
        
        return result;
      } catch (error) {
        const duration = Date.now() - start;
        tracker.recordOperation(operation, duration, false);
        throw error;
      }
    };

    console.log('\n🔸 Performance Tracking Simulation:');
    
    // Simulate various workload patterns
    const workloadPatterns = [
      {
        name: 'Write-Heavy Workload',
        operations: async () => {
          console.log('   📝 Simulating write-heavy pattern...');
          for (let i = 0; i < 20; i++) {
            await trackedOperation('set', () => 
              store.set(`write:item:${i}`, { id: i, data: `item_${i}` })
            );
          }
        },
      },
      {
        name: 'Read-Heavy Workload',
        operations: async () => {
          console.log('   📖 Simulating read-heavy pattern...');
          for (let i = 0; i < 30; i++) {
            const key = `write:item:${Math.floor(Math.random() * 20)}`;
            await trackedOperation('get', () => store.get(key));
          }
        },
      },
      {
        name: 'Mixed Workload',
        operations: async () => {
          console.log('   🔀 Simulating mixed pattern...');
          for (let i = 0; i < 25; i++) {
            if (Math.random() > 0.3) {
              // 70% reads
              const key = `write:item:${Math.floor(Math.random() * 20)}`;
              await trackedOperation('get', () => store.get(key));
            } else {
              // 30% writes
              await trackedOperation('set', () => 
                store.set(`mixed:item:${i}`, { mixed: true, timestamp: Date.now() })
              );
            }
          }
        },
      },
      {
        name: 'Batch Operations',
        operations: async () => {
          console.log('   📦 Simulating batch operations...');
          
          // Batch set
          const batchSetData = Array.from({ length: 10 }, (_, i) => ({
            key: `batch:set:${i}`,
            value: { batch: true, index: i },
          }));
          await trackedOperation('mset', () => store.mset(batchSetData));
          
          // Batch get
          const batchGetKeys = batchSetData.map(item => item.key);
          await trackedOperation('mget', () => store.mget(batchGetKeys));
        },
      },
    ];

    // Execute workload patterns
    for (const pattern of workloadPatterns) {
      await pattern.operations();
      await sleep(100); // Small delay between patterns
    }

    // Generate real-time report
    console.log('\n📊 Real-time Performance Report:');
    const report = tracker.generateReport();
    
    console.log(`   ⏱️  Uptime: ${report.uptime}ms`);
    console.log(`   📈 Hit Ratio: ${(report.hitRatio * 100).toFixed(1)}%`);
    console.log(`   🔢 Total Operations: ${report.totalOperations}`);
    console.log(`   ⚡ Operations/sec: ${report.operationsPerSecond.toFixed(2)}`);
    
    console.log(`   📊 Operation Performance:`);
    Object.entries(report.operations).forEach(([op, data]) => {
      if (data.count > 0) {
        const avgTime = (data.totalTime / data.count).toFixed(2);
        const errorRate = (data.errors / data.count * 100).toFixed(1);
        console.log(`     • ${op}: ${data.count} ops, ${avgTime}ms avg, ${errorRate}% errors`);
      }
    });

    // Performance alerts
    console.log(`   🚨 Performance Alerts:`);
    const alerts = [];
    
    if (report.hitRatio < 0.6) {
      alerts.push('Low hit ratio - consider increasing TTL or cache size');
    }
    if (tracker.getAverageOperationTime('get') > 10) {
      alerts.push('High GET latency - investigate performance issues');
    }
    if (tracker.getAverageOperationTime('set') > 20) {
      alerts.push('High SET latency - check memory/storage performance');
    }
    if (Object.values(report.operations).some(op => op.errors > 0)) {
      alerts.push('Operation errors detected - check logs for details');
    }
    
    if (alerts.length === 0) {
      console.log('     ✅ No performance alerts - system operating normally');
    } else {
      alerts.forEach(alert => console.log(`     ⚠️  ${alert}`));
    }

    await store.close();
    console.log('\n✅ Real-time performance monitoring completed');

  } catch (error) {
    console.error('\n❌ Real-time performance monitoring failed:', error.message);
    throw error;
  }
}

/**
 * Redis Monitoring (if available)
 */
async function redisMonitoring() {
  displayHeader('Redis Monitoring');
  
  try {
    console.log('🔍 Checking Redis availability for monitoring...');
    
    const redisStore = await createRedisStore({
      host: 'localhost',
      port: 6379,
      keyPrefix: 'monitor:',
      connectTimeoutMs: 5000,
    });

    const pingResult = await redisStore.ping();
    if (!pingResult.ok) {
      throw new Error('Redis not available');
    }

    console.log('✅ Redis monitoring enabled');

    // Redis-specific monitoring
    console.log('\n🔸 Redis-Specific Metrics:');
    
    // Generate Redis activity
    const redisActivities = [
      () => redisStore.set('redis:monitor:test:1', { test: 'data1' }),
      () => redisStore.set('redis:monitor:test:2', { test: 'data2' }),
      () => redisStore.set('redis:monitor:test:3', { test: 'data3' }),
      () => redisStore.get('redis:monitor:test:1'),
      () => redisStore.get('redis:monitor:test:2'),
      () => redisStore.get('redis:monitor:test:99'), // miss
      () => redisStore.mset([
        { key: 'redis:monitor:bulk:1', value: 'bulk1' },
        { key: 'redis:monitor:bulk:2', value: 'bulk2' },
      ]),
    ];

    console.log('   🔄 Generating Redis activity...');
    for (const activity of redisActivities) {
      await activity();
    }

    // Redis statistics
    const redisStatsResult = await redisStore.getStats();
    if (redisStatsResult.ok) {
      const stats = redisStatsResult.value;
      
      console.log(`   📊 Redis Statistics:`);
      console.log(`     • Hit Ratio: ${(stats.hitRatio * 100).toFixed(1)}%`);
      console.log(`     • Key Count: ${stats.keyCount}`);
      console.log(`     • Memory Usage: ${(stats.memoryUsageBytes / 1024 / 1024).toFixed(2)} MB`);
      
      // Redis health indicators
      const redisHealth = {
        connectivity: pingResult.ok ? '✅ Connected' : '❌ Disconnected',
        memory: stats.memoryUsageBytes < 100 * 1024 * 1024 ? '✅ Normal' : '⚠️  High',
        hitRatio: stats.hitRatio >= 0.7 ? '✅ Good' : '⚠️  Low',
        keyCount: stats.keyCount < 10000 ? '✅ Normal' : '⚠️  High',
      };

      console.log(`   🏥 Redis Health Check:`);
      Object.entries(redisHealth).forEach(([metric, status]) => {
        console.log(`     • ${metric}: ${status}`);
      });
    }

    // Redis connection monitoring
    console.log('\n🔸 Connection Monitoring:');
    
    const connectionTests = [];
    for (let i = 0; i < 5; i++) {
      const start = Date.now();
      const pingResult = await redisStore.ping();
      const latency = Date.now() - start;
      
      connectionTests.push({
        test: i + 1,
        success: pingResult.ok,
        latency: latency,
      });
    }

    const avgLatency = connectionTests.reduce((sum, test) => sum + test.latency, 0) / connectionTests.length;
    const successRate = connectionTests.filter(test => test.success).length / connectionTests.length;
    
    console.log(`   📡 Connection Test Results:`);
    console.log(`     • Success Rate: ${(successRate * 100).toFixed(1)}%`);
    console.log(`     • Average Latency: ${avgLatency.toFixed(2)}ms`);
    console.log(`     • Connection Status: ${successRate === 1 ? '✅ Stable' : '⚠️  Unstable'}`);

    await redisStore.close();
    console.log('\n✅ Redis monitoring completed');

  } catch (error) {
    console.warn('\n⚠️  Redis monitoring skipped:', error.message);
    console.log('   💡 To enable Redis monitoring: docker-compose up -d');
  }
}

/**
 * Operational Dashboard Simulation
 */
async function operationalDashboard() {
  displayHeader('Operational Dashboard Simulation');
  
  try {
    const prodStore = await createProductionStore('dashboard-demo');
    console.log('✅ Production store initialized for dashboard simulation');

    // Dashboard metrics collection
    const dashboardMetrics = {
      system: {
        uptime: Date.now(),
        lastUpdate: new Date().toISOString(),
      },
      cache: {
        totalOperations: 0,
        successRate: 0,
        averageLatency: 0,
        hitRatio: 0,
      },
      alerts: [],
      recommendations: [],
    };

    console.log('\n🖥️  Operational Dashboard Simulation:');
    
    // Simulate dashboard data collection
    console.log('   📊 Collecting operational metrics...');
    
    // Health check
    const healthResult = await prodStore.ping();
    dashboardMetrics.system.healthy = healthResult.ok;
    
    // Performance test
    const performanceTests = [];
    for (let i = 0; i < 10; i++) {
      const start = Date.now();
      try {
        await prodStore.set(`dashboard:perf:${i}`, { test: i, timestamp: Date.now() });
        const getResult = await prodStore.get(`dashboard:perf:${i}`);
        const latency = Date.now() - start;
        
        performanceTests.push({
          success: getResult.ok && getResult.value !== undefined,
          latency: latency,
        });
      } catch (error) {
        performanceTests.push({
          success: false,
          latency: Date.now() - start,
        });
      }
    }

    // Calculate metrics
    dashboardMetrics.cache.totalOperations = performanceTests.length * 2; // set + get
    dashboardMetrics.cache.successRate = performanceTests.filter(t => t.success).length / performanceTests.length;
    dashboardMetrics.cache.averageLatency = performanceTests.reduce((sum, t) => sum + t.latency, 0) / performanceTests.length;

    // Get cache statistics
    const statsResult = await prodStore.getStats();
    if (statsResult.ok) {
      dashboardMetrics.cache.hitRatio = statsResult.value.hitRatio;
      dashboardMetrics.cache.keyCount = statsResult.value.keyCount;
      dashboardMetrics.cache.memoryUsage = statsResult.value.memoryUsageBytes;
    }

    // Generate alerts and recommendations
    if (dashboardMetrics.cache.successRate < 0.95) {
      dashboardMetrics.alerts.push({
        level: 'WARNING',
        message: `Low success rate: ${(dashboardMetrics.cache.successRate * 100).toFixed(1)}%`,
        time: new Date().toISOString(),
      });
    }

    if (dashboardMetrics.cache.averageLatency > 50) {
      dashboardMetrics.alerts.push({
        level: 'WARNING',
        message: `High latency: ${dashboardMetrics.cache.averageLatency.toFixed(1)}ms`,
        time: new Date().toISOString(),
      });
    }

    if (dashboardMetrics.cache.hitRatio < 0.7) {
      dashboardMetrics.recommendations.push({
        type: 'PERFORMANCE',
        message: 'Consider increasing cache TTL or reviewing cache strategy',
        priority: 'MEDIUM',
      });
    }

    if (dashboardMetrics.cache.keyCount > 1000) {
      dashboardMetrics.recommendations.push({
        type: 'CAPACITY',
        message: 'High key count - implement cleanup strategy',
        priority: 'LOW',
      });
    }

    // Display dashboard
    console.log('\n📊 OPERATIONAL DASHBOARD');
    console.log('   ═══════════════════════════════════════════════════════');
    
    console.log(`   🏥 System Health:`);
    console.log(`     • Status: ${dashboardMetrics.system.healthy ? '🟢 Healthy' : '🔴 Unhealthy'}`);
    console.log(`     • Last Update: ${new Date(dashboardMetrics.system.lastUpdate).toLocaleTimeString()}`);
    
    console.log(`   📈 Cache Performance:`);
    console.log(`     • Success Rate: ${(dashboardMetrics.cache.successRate * 100).toFixed(1)}%`);
    console.log(`     • Hit Ratio: ${(dashboardMetrics.cache.hitRatio * 100).toFixed(1)}%`);
    console.log(`     • Avg Latency: ${dashboardMetrics.cache.averageLatency.toFixed(1)}ms`);
    console.log(`     • Total Operations: ${dashboardMetrics.cache.totalOperations}`);
    
    if (dashboardMetrics.cache.keyCount !== undefined) {
      console.log(`     • Key Count: ${dashboardMetrics.cache.keyCount}`);
      console.log(`     • Memory Usage: ${(dashboardMetrics.cache.memoryUsage / 1024 / 1024).toFixed(2)} MB`);
    }

    if (dashboardMetrics.alerts.length > 0) {
      console.log(`   🚨 Active Alerts:`);
      dashboardMetrics.alerts.forEach(alert => {
        const icon = alert.level === 'WARNING' ? '⚠️ ' : alert.level === 'ERROR' ? '❌' : 'ℹ️ ';
        console.log(`     ${icon} ${alert.message}`);
      });
    } else {
      console.log(`   ✅ No active alerts`);
    }

    if (dashboardMetrics.recommendations.length > 0) {
      console.log(`   💡 Recommendations:`);
      dashboardMetrics.recommendations.forEach(rec => {
        const priority = rec.priority === 'HIGH' ? '🔴' : rec.priority === 'MEDIUM' ? '🟡' : '🟢';
        console.log(`     ${priority} ${rec.message}`);
      });
    } else {
      console.log(`   ✅ No recommendations at this time`);
    }

    console.log('   ═══════════════════════════════════════════════════════');

    await prodStore.close();
    console.log('\n✅ Operational dashboard simulation completed');

  } catch (error) {
    console.error('\n❌ Operational dashboard simulation failed:', error.message);
    throw error;
  }
}

/**
 * Main function to run all statistics and monitoring examples
 */
async function runStatisticsMonitoring() {
  console.log('🚀 eGenomeAI Cache Library - Statistics & Monitoring Examples\n');
  console.log('This demo shows comprehensive monitoring and statistics for cache operations.');
  
  try {
    await basicStatisticsMonitoring();
    await realTimePerformanceMonitoring();
    await redisMonitoring();
    await operationalDashboard();
    
    console.log('\n🎉 All statistics and monitoring examples completed successfully!');
    console.log('\n🚀 Key Monitoring Features Demonstrated:');
    console.log('  📊 Basic Statistics: Hit ratios, operation counts, memory usage');
    console.log('  ⚡ Real-time Tracking: Performance metrics, latency monitoring');
    console.log('  🔍 Redis Monitoring: Connection health, Redis-specific metrics');
    console.log('  🖥️  Operational Dashboard: Comprehensive system overview');
    console.log('  🚨 Alert System: Performance thresholds and recommendations');
    
    console.log('\n🔗 Next steps:');
    console.log('  • Run comprehensive demo: npm run demo');
    console.log('  • Explore advanced patterns: npm run advanced-patterns');
    console.log('  • Set up production monitoring based on these patterns');
    
  } catch (error) {
    console.error('\n💥 Statistics and monitoring demo failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runStatisticsMonitoring();
}

export {
  runStatisticsMonitoring,
  basicStatisticsMonitoring,
  realTimePerformanceMonitoring,
  redisMonitoring,
  operationalDashboard,
  MetricsTracker,
};
