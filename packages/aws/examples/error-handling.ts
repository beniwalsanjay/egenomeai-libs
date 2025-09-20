import { S3Service, AwsError, AwsConfigHelper, ValidationHelper } from '../src';

/**
 * Error Handling and Validation example
 * Demonstrates comprehensive error handling, validation, and retry logic
 */
async function errorHandlingExample() {
  console.log('⚠️  Starting Error Handling Example...\n');

  const s3Service = new S3Service();
  
  try {
    // 1. Configuration validation
    console.log('🔍 Configuration Validation...');
    
    const invalidRegion = 'invalid-region';
    const validRegion = 'us-east-1';
    
    console.log(`Invalid region "${invalidRegion}": ${AwsConfigHelper.isValidRegion(invalidRegion) ? 'Valid' : 'Invalid'}`);
    console.log(`Valid region "${validRegion}": ${AwsConfigHelper.isValidRegion(validRegion) ? 'Valid' : 'Invalid'}`);
    console.log();

    // 2. Input validation
    console.log('📝 Input Validation...');
    
    const testCases = [
      { bucket: 'valid-bucket', key: 'valid/key.txt', valid: true },
      { bucket: 'Invalid_Bucket', key: 'valid/key.txt', valid: false },
      { bucket: 'valid-bucket', key: '/invalid/key.txt', valid: false },
      { bucket: 'ab', key: 'valid/key.txt', valid: false }, // Too short
      { bucket: '192.168.1.1', key: 'valid/key.txt', valid: false }, // IP address
    ];

    testCases.forEach((testCase, index) => {
      const bucketValid = ValidationHelper.isValidBucketName(testCase.bucket);
      const keyValid = ValidationHelper.isValidObjectKey(testCase.key);
      const overallValid = bucketValid && keyValid;
      
      console.log(`Test ${index + 1}: bucket="${testCase.bucket}", key="${testCase.key}"`);
      console.log(`  Expected: ${testCase.valid ? 'Valid' : 'Invalid'}, Got: ${overallValid ? 'Valid' : 'Invalid'} ${testCase.valid === overallValid ? '✅' : '❌'}`);
      
      if (!bucketValid) console.log(`  ❌ Invalid bucket name`);
      if (!keyValid) console.log(`  ❌ Invalid object key`);
    });
    console.log();

    // 3. Initialize service with valid config
    const config = AwsConfigHelper.createS3Config('us-east-1', 'test-bucket');
    await s3Service.initialize(config);
    console.log('✅ S3 Service initialized\n');

    // 4. Presigned URL validation
    console.log('🔗 Presigned URL Validation...');
    
    const presignedUrlTests = [
      {
        options: { bucket: 'valid-bucket', key: 'file.txt', expiresIn: 3600 },
        shouldFail: false
      },
      {
        options: { bucket: 'Invalid_Bucket', key: 'file.txt' },
        shouldFail: true
      },
      {
        options: { bucket: 'valid-bucket', key: '/invalid-key.txt' },
        shouldFail: true
      },
      {
        options: { bucket: 'valid-bucket', key: 'file.txt', expiresIn: 700000 }, // > 7 days
        shouldFail: true
      }
    ];

    presignedUrlTests.forEach((test, index) => {
      const errors = ValidationHelper.validatePresignedUrlOptions(test.options as any);
      const hasErrors = errors.length > 0;
      
      console.log(`Presigned URL Test ${index + 1}:`);
      console.log(`  Options:`, test.options);
      console.log(`  Expected to fail: ${test.shouldFail}, Has errors: ${hasErrors} ${test.shouldFail === hasErrors ? '✅' : '❌'}`);
      
      if (errors.length > 0) {
        console.log(`  Errors: ${errors.join(', ')}`);
      }
      console.log();
    });

    // 5. Handling AWS service errors
    console.log('🔧 AWS Service Error Handling...');
    
    // Try to access non-existent bucket (this will fail)
    const invalidBucketResult = await s3Service.generateUploadUrl({
      bucket: 'non-existent-bucket-12345',
      key: 'test.txt'
    });

    if (!invalidBucketResult.success && invalidBucketResult.error) {
      console.log('❌ Expected error for non-existent bucket:');
      console.log(`  Code: ${invalidBucketResult.error.code}`);
      console.log(`  Message: ${invalidBucketResult.error.message}`);
      console.log(`  Service: ${invalidBucketResult.error.service}`);
      console.log(`  Operation: ${invalidBucketResult.error.operation}`);
      
      // Create AwsError for additional functionality
      const awsError = new AwsError(invalidBucketResult.error);
      console.log(`  Is Retryable: ${awsError.isRetryable()}`);
      console.log();
    }

    // 6. Error handling with AwsError class
    console.log('🎯 AwsError Class Usage...');
    
    try {
      // Simulate an error
      throw new Error('Simulated AWS error');
    } catch (error) {
      const awsError = AwsError.fromError(error as Error, 's3', 'testOperation');
      
      console.log('Created AwsError from generic error:');
      console.log(`  Code: ${awsError.code}`);
      console.log(`  Message: ${awsError.message}`);
      console.log(`  Service: ${awsError.service}`);
      console.log(`  Operation: ${awsError.operation}`);
      console.log(`  Is Retryable: ${awsError.isRetryable()}`);
      
      const errorInfo = awsError.toErrorInfo();
      console.log('  Error Info:', errorInfo);
      console.log();
    }

    // 7. Retry logic simulation
    console.log('🔄 Retry Logic Simulation...');
    
    const simulateRetryableError = () => {
      return new AwsError({
        code: 'ThrottledException',
        message: 'Request was throttled',
        statusCode: 429,
        service: 's3',
        operation: 'generateUploadUrl'
      });
    };

    const retryableError = simulateRetryableError();
    console.log(`Simulated error "${retryableError.code}" is retryable: ${retryableError.isRetryable()}`);
    
    // Simple retry logic
    async function withRetry<T>(
      operation: () => Promise<T>,
      maxRetries: number = 3,
      baseDelay: number = 1000
    ): Promise<T> {
      let lastError: Error;
      
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          return await operation();
        } catch (error) {
          lastError = error as Error;
          
          const awsError = error instanceof AwsError ? error : AwsError.fromError(lastError, 'unknown', 'retry');
          
          console.log(`  Attempt ${attempt} failed: ${awsError.message}`);
          
          if (!awsError.isRetryable() || attempt === maxRetries) {
            break;
          }
          
          const delay = baseDelay * Math.pow(2, attempt - 1); // Exponential backoff
          console.log(`  Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
      
      throw lastError!;
    }

    // Simulate operation that fails then succeeds
    let attemptCount = 0;
    const flakyOperation = async () => {
      attemptCount++;
      if (attemptCount < 3) {
        throw simulateRetryableError();
      }
      return 'Success!';
    };

    try {
      const result = await withRetry(flakyOperation, 5, 100);
      console.log(`✅ Retry operation succeeded: ${result}`);
    } catch (error) {
      console.log(`❌ Retry operation failed after all attempts: ${(error as Error).message}`);
    }
    console.log();

    // 8. Validation helper comprehensive test
    console.log('🧪 Comprehensive Validation Tests...');
    
    // Test sanitization
    const dirtyKeys = [
      '/leading/slash.txt',
      'double//slash.txt',
      'backslash\\file.txt',
      'multiple\\\\backslashes.txt'
    ];

    console.log('Key sanitization:');
    dirtyKeys.forEach(key => {
      const sanitized = ValidationHelper.sanitizeObjectKey(key);
      console.log(`  "${key}" → "${sanitized}"`);
    });
    console.log();

    // Test content type validation
    const contentTypes = [
      'text/plain',
      'application/json', 
      'image/jpeg',
      'invalid-type',
      'text/',
      '/json',
      ''
    ];

    console.log('Content type validation:');
    contentTypes.forEach(contentType => {
      const isValid = ValidationHelper.isValidContentType(contentType);
      console.log(`  "${contentType}": ${isValid ? 'Valid ✅' : 'Invalid ❌'}`);
    });
    console.log();

    // 9. Health check error handling
    console.log('🏥 Health Check Error Handling...');
    
    const healthResult = await s3Service.healthCheck();
    
    if (healthResult.success && healthResult.data) {
      console.log(`✅ Health check passed`);
      console.log(`  Service: ${healthResult.data.service}`);
      console.log(`  Healthy: ${healthResult.data.healthy}`);
      console.log(`  Latency: ${healthResult.data.latency}ms`);
    } else {
      console.log(`❌ Health check failed`);
      if (healthResult.error) {
        console.log(`  Error: ${healthResult.error.message}`);
      }
      if (healthResult.data) {
        console.log(`  Service: ${healthResult.data.service}`);
        console.log(`  Healthy: ${healthResult.data.healthy}`);
        console.log(`  Error: ${healthResult.data.error}`);
      }
    }

    console.log('\n🎉 Error handling example completed successfully!');

  } catch (error) {
    console.error('❌ Example failed with unhandled error:', error);
    
    if (error instanceof AwsError) {
      console.error('AWS Error Details:');
      console.error(`  Code: ${error.code}`);
      console.error(`  Service: ${error.service}`);
      console.error(`  Operation: ${error.operation}`);
      console.error(`  Retryable: ${error.isRetryable()}`);
    }
  } finally {
    // Always cleanup
    try {
      await s3Service.destroy();
      console.log('🧹 S3 Service destroyed');
    } catch (cleanupError) {
      console.error('❌ Cleanup failed:', cleanupError);
    }
  }
}

// Utility function for testing error scenarios
export async function testErrorScenarios() {
  console.log('\n🧪 Testing Various Error Scenarios...\n');
  
  const scenarios = [
    {
      name: 'Invalid Configuration',
      test: async () => {
        const service = new S3Service();
        // @ts-ignore - testing invalid config
        await service.initialize(null);
      }
    },
    {
      name: 'Service Not Initialized',
      test: async () => {
        const service = new S3Service();
        await service.generateUploadUrl({ bucket: 'test', key: 'test.txt' });
      }
    },
    {
      name: 'Invalid Bucket Name',
      test: async () => {
        const errors = ValidationHelper.validatePresignedUrlOptions({
          bucket: 'Invalid_Bucket_Name',
          key: 'test.txt'
        });
        if (errors.length > 0) {
          throw new Error(`Validation failed: ${errors.join(', ')}`);
        }
      }
    }
  ];

  for (const scenario of scenarios) {
    console.log(`Testing: ${scenario.name}`);
    try {
      await scenario.test();
      console.log(`  ❌ Expected error but none occurred`);
    } catch (error) {
      console.log(`  ✅ Expected error caught: ${(error as Error).message}`);
    }
  }
}

// Run the example
if (require.main === module) {
  async function runErrorExamples() {
    await errorHandlingExample();
    await testErrorScenarios();
  }
  
  runErrorExamples().catch(console.error);
}

export { errorHandlingExample, testErrorScenarios };
