import { Container } from 'inversify';
import {
  getAwsContainer,
  AWS_TYPES,
  IS3Service,
  IAwsWrapper,
  AwsWrapperConfig,
  S3ServiceFactory,
  AwsConfigHelper,
  ServiceRegistry,
} from '../src';

/**
 * Dependency Injection usage example
 * Demonstrates container setup, service registration, and wrapper usage
 */
async function dependencyInjectionExample() {
  console.log('🏗️  Starting Dependency Injection Example...\n');

  try {
    // 1. Get pre-configured container
    console.log('📦 Getting AWS container...');
    const container = getAwsContainer();
    console.log('✅ Container initialized\n');

    // 2. Configure AWS wrapper
    console.log('⚙️  Configuring AWS wrapper...');
    const awsWrapper = container.get<IAwsWrapper>(AWS_TYPES.AwsWrapper);

    // You can also get config from environment variables
    const envConfig = AwsConfigHelper.getConfigFromEnv();
    console.log('🌍 Environment config:', envConfig);

    const config: AwsWrapperConfig = {
      defaultRegion: envConfig.defaultRegion || 'us-east-1',
      credentials: envConfig.credentials,
      enableLogging: true,
      logLevel: 'info',
      services: {
        s3: {
          region: 'us-east-1',
          defaultBucket: 'my-app-bucket',
          maxAttempts: 3,
          requestTimeout: 30000,
        },
      },
    };

    await awsWrapper.initialize(config);
    console.log('✅ AWS wrapper initialized\n');

    // 3. Check available services
    console.log('🔍 Available services:');
    const availableServices = awsWrapper.getAvailableServices();
    availableServices.forEach((service, index) => {
      const isAvailable = awsWrapper.isServiceAvailable(service);
      console.log(`${index + 1}. ${service}: ${isAvailable ? 'Available' : 'Not Available'}`);
    });
    console.log();

    // 4. Get S3 service from wrapper
    console.log('📡 Getting S3 service from wrapper...');
    const s3Service = awsWrapper.getService<IS3Service>('s3');

    if (!s3Service) {
      throw new Error('S3 service not available');
    }

    console.log('✅ S3 service retrieved successfully\n');

    // 5. Use S3 service (same as basic example)
    console.log('🎯 Testing S3 operations...');
    const uploadResult = await s3Service.generateUploadUrl({
      bucket: 'my-app-bucket',
      key: 'di-example/test.txt',
      expiresIn: 1800, // 30 minutes
      contentType: 'text/plain',
    });

    if (uploadResult.success && uploadResult.data) {
      console.log('✅ Upload URL generated via DI');
      console.log(`🔗 URL expires at: ${uploadResult.data.expiresAt}\n`);
    }

    // 6. Health check all services via wrapper
    console.log('🏥 Performing health check on all services...');
    const healthResult = await awsWrapper.healthCheck();

    if (healthResult.success && healthResult.data) {
      console.log('✅ Health check results:');
      Object.entries(healthResult.data).forEach(([service, isHealthy]) => {
        console.log(`  ${service}: ${isHealthy ? '🟢 Healthy' : '🔴 Unhealthy'}`);
      });
      console.log();
    }

    // 7. Using Service Factory
    console.log('🏭 Using S3 Service Factory...');
    const s3Factory = container.get<S3ServiceFactory>(AWS_TYPES.S3ServiceFactory);

    // Create a separate S3 service for different region
    const euS3Service = await s3Factory.createAndInitialize({
      region: 'eu-west-1',
      defaultBucket: 'my-eu-bucket',
      maxAttempts: 5,
    });

    console.log('✅ EU S3 service created via factory');
    console.log(`🌍 Service region: ${euS3Service.getConfig().region}\n`);

    // 8. Working with Service Registry directly
    console.log('📋 Working with Service Registry...');
    const serviceRegistry = container.get<ServiceRegistry>(AWS_TYPES.ServiceRegistry);

    console.log('📊 Registry statistics:');
    console.log(`  Total services: ${serviceRegistry.size()}`);
    console.log(`  Service names: ${serviceRegistry.getServiceNames().join(', ')}`);
    console.log(`  Initialized services: ${serviceRegistry.getInitializedServices().join(', ')}`);
    console.log();

    // 9. Custom container configuration
    console.log('🔧 Creating custom container...');
    const customContainer = new Container();

    // Bind services manually for more control
    customContainer.bind<IS3Service>(AWS_TYPES.S3Service).to(S3Service);
    customContainer.bind<S3ServiceFactory>(AWS_TYPES.S3ServiceFactory).to(S3ServiceFactory);

    const customS3Factory = customContainer.get<S3ServiceFactory>(AWS_TYPES.S3ServiceFactory);
    const customS3Service = customS3Factory.create();

    console.log('✅ Custom container and services created\n');

    // 10. Configuration validation and merging
    console.log('✅ Configuration utilities...');
    
    // Validate region
    const isValidRegion = AwsConfigHelper.isValidRegion('us-east-1');
    console.log(`🌍 Region validation: ${isValidRegion ? 'Valid' : 'Invalid'}`);

    // Merge configurations
    const baseConfig = { region: 'us-east-1', maxAttempts: 3 };
    const userConfig = { maxAttempts: 5, requestTimeout: 60000 };
    const mergedConfig = AwsConfigHelper.mergeWithDefaults(userConfig, baseConfig);
    console.log('🔀 Merged configuration:', mergedConfig);
    console.log();

    // 11. Cleanup
    console.log('🧹 Cleaning up...');
    await awsWrapper.destroy();
    await euS3Service.destroy();
    console.log('✅ All services cleaned up');

    console.log('\n🎉 Dependency Injection example completed successfully!');
  } catch (error) {
    console.error('❌ Example failed:', error);
  }
}

// Advanced DI patterns
async function advancedDIPatterns() {
  console.log('\n🚀 Advanced DI Patterns Example...\n');

  const container = getAwsContainer();

  // 1. Service lifecycle management
  console.log('♻️  Service Lifecycle Management...');
  
  // Get wrapper and initialize
  const wrapper = container.get<IAwsWrapper>(AWS_TYPES.AwsWrapper);
  await wrapper.initialize({
    defaultRegion: 'us-east-1',
    services: {
      s3: { region: 'us-east-1' }
    }
  });

  // Check service availability
  const s3Available = wrapper.isServiceAvailable('s3');
  console.log(`S3 Service available: ${s3Available}`);

  // 2. Multi-region setup
  console.log('\n🌐 Multi-region Service Setup...');
  
  const factory = container.get<S3ServiceFactory>(AWS_TYPES.S3ServiceFactory);
  
  const regions = ['us-east-1', 'eu-west-1', 'ap-southeast-1'];
  const services: Map<string, IS3Service> = new Map();

  for (const region of regions) {
    const service = await factory.createAndInitialize({
      region,
      defaultBucket: `my-app-${region}`,
    });
    services.set(region, service);
    console.log(`✅ ${region} service initialized`);
  }

  // Use different services for different regions
  const usService = services.get('us-east-1');
  const euService = services.get('eu-west-1');

  if (usService && euService) {
    // Generate URLs for different regions
    const usUrl = await usService.generateUploadUrl({
      bucket: 'my-app-us-east-1',
      key: 'data/us-file.txt'
    });
    
    const euUrl = await euService.generateUploadUrl({
      bucket: 'my-app-eu-west-1', 
      key: 'data/eu-file.txt'
    });

    console.log(`US URL success: ${usUrl.success}`);
    console.log(`EU URL success: ${euUrl.success}`);
  }

  // Cleanup
  for (const [region, service] of services) {
    await service.destroy();
    console.log(`🧹 Cleaned up ${region} service`);
  }

  await wrapper.destroy();
  console.log('\n✅ Advanced patterns example completed!');
}

// Run examples
if (require.main === module) {
  async function runExamples() {
    await dependencyInjectionExample();
    await advancedDIPatterns();
  }
  
  runExamples().catch(console.error);
}

export { dependencyInjectionExample, advancedDIPatterns };
