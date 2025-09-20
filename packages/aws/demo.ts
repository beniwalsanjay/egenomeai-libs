#!/usr/bin/env tsx

/**
 * AWS Package Demo Script
 * 
 * Quick demonstration of the AWS package capabilities
 * Run with: npm run demo
 */

import { S3Service, AwsConfigHelper, ValidationHelper, AwsError } from './src';

async function quickDemo() {
  console.log('🚀 AWS Package Quick Demo\n');
  
  try {
    // 1. Create S3 service
    console.log('📦 Creating S3 Service...');
    const s3Service = new S3Service();
    
    // 2. Configure from environment or use defaults
    const envConfig = AwsConfigHelper.getConfigFromEnv();
    const config = AwsConfigHelper.createS3Config(
      envConfig.defaultRegion || 'us-east-1',
      'demo-bucket'
    );
    
    await s3Service.initialize(config);
    console.log('✅ S3 Service initialized\n');
    
    // 3. Validation examples
    console.log('🔍 Validation Examples:');
    const bucketTests = ['valid-bucket', 'Invalid_Bucket', 'ab'];
    bucketTests.forEach(bucket => {
      const isValid = ValidationHelper.isValidBucketName(bucket);
      console.log(`  ${bucket}: ${isValid ? '✅' : '❌'}`);
    });
    console.log();
    
    // 4. Generate presigned URLs
    console.log('🔗 Generating Presigned URLs...');
    
    const uploadUrlResult = await s3Service.generateUploadUrl({
      bucket: 'demo-bucket',
      key: 'demo/file.txt',
      expiresIn: 3600,
      contentType: 'text/plain'
    });
    
    if (uploadUrlResult.success) {
      console.log('✅ Upload URL generated');
      console.log(`📅 Expires: ${uploadUrlResult.data?.expiresAt}`);
    } else {
      console.log('⚠️  Upload URL generation failed (expected in demo)');
      console.log(`Error: ${uploadUrlResult.error?.message}`);
    }
    
    const downloadUrlResult = await s3Service.generateDownloadUrl({
      bucket: 'demo-bucket',
      key: 'demo/file.txt'
    });
    
    if (downloadUrlResult.success) {
      console.log('✅ Download URL generated');
    } else {
      console.log('⚠️  Download URL generation failed (expected in demo)');
    }
    console.log();
    
    // 5. Error handling demo
    console.log('⚠️  Error Handling Demo:');
    
    const invalidResult = await s3Service.generateUploadUrl({
      bucket: 'invalid-bucket-name',
      key: 'test.txt'
    });
    
    if (!invalidResult.success && invalidResult.error) {
      const awsError = new AwsError(invalidResult.error);
      console.log(`❌ Expected error: ${awsError.code}`);
      console.log(`🔄 Retryable: ${awsError.isRetryable()}`);
    }
    console.log();
    
    // 6. Health check
    console.log('🏥 Health Check...');
    const healthResult = await s3Service.healthCheck();
    
    if (healthResult.success) {
      console.log(`✅ Service healthy: ${healthResult.data?.healthy}`);
      console.log(`⏱️  Latency: ${healthResult.data?.latency}ms`);
    } else {
      console.log('⚠️  Health check failed (expected in demo)');
    }
    console.log();
    
    // 7. Configuration helpers
    console.log('⚙️  Configuration Helpers:');
    console.log(`📍 Region validation: ${AwsConfigHelper.isValidRegion('us-east-1')}`);
    console.log(`🌍 Environment config available: ${Object.keys(envConfig).length > 0}`);
    console.log();
    
    // Cleanup
    await s3Service.destroy();
    console.log('🧹 Service cleaned up');
    
    console.log('\n🎉 Demo completed successfully!');
    console.log('\n📚 Next steps:');
    console.log('  1. Check out examples/ folder for detailed usage');
    console.log('  2. Read README.md for complete documentation');
    console.log('  3. Run tests with: npm test');
    console.log('  4. Build package with: npm run build');
    
  } catch (error) {
    console.error('❌ Demo failed:', error);
    process.exit(1);
  }
}

// Run demo
quickDemo().catch(console.error);
