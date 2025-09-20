# AWS Package - eGenomeAI Libraries

A scalable, enterprise-grade AWS SDK wrapper built with TypeScript, featuring S3 presigned URLs, dependency injection, and extensible architecture for multiple AWS services.

## Features

- ✅ **S3 Presigned URLs** - Generate secure upload/download URLs
- ✅ **Complete S3 Operations** - Upload, download, delete, list objects
- ✅ **Type Safety** - Full TypeScript support with comprehensive interfaces
- ✅ **Dependency Injection** - InversifyJS integration for scalable architecture
- ✅ **Error Handling** - Structured error responses with retry logic
- ✅ **Health Checks** - Service monitoring and health validation
- ✅ **Extensible** - Easy to add more AWS services (DynamoDB, SQS, SNS, etc.)
- ✅ **Enterprise Ready** - Configuration management, validation, and logging

## Installation

```bash
npm install @egenomeai-libs/aws
# Peer dependencies
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

## Quick Start

### Basic S3 Service Usage

```typescript
import { S3Service, AwsConfigHelper } from '@egenomeai-libs/aws';

// Create and configure S3 service
const s3Service = new S3Service();
const config = AwsConfigHelper.createS3Config('us-east-1', 'my-bucket');

await s3Service.initialize(config);

// Generate presigned upload URL
const uploadResult = await s3Service.generateUploadUrl({
  bucket: 'my-bucket',
  key: 'uploads/document.pdf',
  expiresIn: 3600, // 1 hour
  contentType: 'application/pdf'
});

if (uploadResult.success) {
  console.log('Upload URL:', uploadResult.data.url);
  console.log('Expires at:', uploadResult.data.expiresAt);
}
```

### Using with Dependency Injection

```typescript
import { Container } from 'inversify';
import { 
  getAwsContainer, 
  AWS_TYPES, 
  IS3Service,
  IAwsWrapper,
  AwsWrapperConfig 
} from '@egenomeai-libs/aws';

// Get pre-configured container
const container = getAwsContainer();

// Configure AWS wrapper
const awsWrapper = container.get<IAwsWrapper>(AWS_TYPES.AwsWrapper);
const config: AwsWrapperConfig = {
  defaultRegion: 'us-east-1',
  services: {
    s3: {
      region: 'us-east-1',
      defaultBucket: 'my-app-bucket'
    }
  }
};

await awsWrapper.initialize(config);

// Get S3 service
const s3Service = awsWrapper.getService<IS3Service>('s3');
```

## S3 Operations

### Presigned URLs

```typescript
// Upload URL
const uploadUrl = await s3Service.generateUploadUrl({
  bucket: 'my-bucket',
  key: 'files/image.jpg',
  expiresIn: 3600,
  contentType: 'image/jpeg',
  metadata: { userId: '12345', category: 'profile' }
});

// Download URL
const downloadUrl = await s3Service.generateDownloadUrl({
  bucket: 'my-bucket',
  key: 'files/image.jpg',
  responseContentType: 'image/jpeg',
  responseContentDisposition: 'attachment; filename="image.jpg"'
});
```

### File Operations

```typescript
// Upload file
const uploadResult = await s3Service.uploadObject({
  bucket: 'my-bucket',
  key: 'data/report.pdf',
  contentType: 'application/pdf',
  acl: 'private',
  storageClass: 'STANDARD'
}, fileBuffer);

// Download file
const downloadResult = await s3Service.downloadObject({
  bucket: 'my-bucket',
  key: 'data/report.pdf'
});

// Check if file exists
const existsResult = await s3Service.objectExists('my-bucket', 'data/report.pdf');

// Delete file
await s3Service.deleteObject('my-bucket', 'data/report.pdf');
```

### List Objects

```typescript
const listResult = await s3Service.listObjects({
  bucket: 'my-bucket',
  prefix: 'uploads/',
  maxKeys: 100
});

if (listResult.success) {
  listResult.data.objects.forEach(obj => {
    console.log(`${obj.key} - ${obj.size} bytes`);
  });
}
```

## Configuration

### Environment Variables

```bash
# AWS Credentials
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_SESSION_TOKEN=your-session-token  # Optional
AWS_REGION=us-east-1

# Application specific
S3_DEFAULT_BUCKET=my-app-bucket
```

### Programmatic Configuration

```typescript
import { AwsConfigHelper } from '@egenomeai-libs/aws';

// From environment variables
const envConfig = AwsConfigHelper.getConfigFromEnv();

// Custom configuration
const customConfig = AwsConfigHelper.createS3Config('us-west-2', 'my-bucket', {
  forcePathStyle: true,
  useAccelerateEndpoint: true,
  maxAttempts: 5,
  requestTimeout: 60000
});

// Merge configurations
const finalConfig = AwsConfigHelper.mergeWithDefaults(customConfig, defaultConfig);
```

## Error Handling

All operations return a structured `AwsResult<T>` type:

```typescript
const result = await s3Service.generateUploadUrl(options);

if (result.success) {
  // Use result.data
  console.log('Success:', result.data);
} else {
  // Handle error
  console.error('Error:', result.error);
  
  // Check if retryable
  const awsError = new AwsError(result.error);
  if (awsError.isRetryable()) {
    // Implement retry logic
  }
}
```

## Health Checks

```typescript
// Individual service health check
const healthResult = await s3Service.healthCheck();

// All services health check via wrapper
const allHealthResults = await awsWrapper.healthCheck();

if (allHealthResults.success) {
  Object.entries(allHealthResults.data).forEach(([service, isHealthy]) => {
    console.log(`${service}: ${isHealthy ? 'Healthy' : 'Unhealthy'}`);
  });
}
```

## Validation

Built-in validation helpers for AWS operations:

```typescript
import { ValidationHelper } from '@egenomeai-libs/aws';

// Validate bucket name
const isValidBucket = ValidationHelper.isValidBucketName('my-bucket');

// Validate object key
const isValidKey = ValidationHelper.isValidObjectKey('folder/file.txt');

// Validate complete options
const errors = ValidationHelper.validatePresignedUrlOptions({
  bucket: 'my-bucket',
  key: 'file.txt',
  expiresIn: 3600
});

if (errors.length > 0) {
  console.error('Validation errors:', errors);
}
```

## Extending with New AWS Services

The architecture is designed for easy extension. Here's how to add a new service:

1. **Create Service Interface**:
```typescript
// src/types/dynamodb.types.ts
export interface IDynamoDBService extends IAwsService {
  getItem(params: GetItemParams): Promise<AwsResult<DynamoDBItem>>;
  putItem(params: PutItemParams): Promise<AwsResult<void>>;
}
```

2. **Implement Service**:
```typescript
// src/services/dynamodb/dynamodb.service.ts
@injectable()
export class DynamoDBService extends BaseAwsService implements IDynamoDBService {
  public readonly serviceName = 'dynamodb';
  
  protected async createClient(): Promise<void> {
    this.dynamoClient = new DynamoDBClient(this.config);
  }
  
  // Implement interface methods...
}
```

3. **Register in Container**:
```typescript
// src/inversify/config.ts
container.bind<IDynamoDBService>(AWS_TYPES.DynamoDBService).to(DynamoDBService);
```

## Advanced Usage

### Custom Error Handling

```typescript
import { AwsError } from '@egenomeai-libs/aws';

try {
  await s3Service.uploadObject(options, buffer);
} catch (error) {
  const awsError = AwsError.fromError(error, 's3', 'uploadObject');
  
  console.log('Service:', awsError.service);
  console.log('Operation:', awsError.operation);
  console.log('Error Code:', awsError.code);
  console.log('Retryable:', awsError.isRetryable());
}
```

### Factory Pattern

```typescript
import { S3ServiceFactory } from '@egenomeai-libs/aws';

const factory = container.get<S3ServiceFactory>(AWS_TYPES.S3ServiceFactory);

// Create multiple S3 services for different regions
const usEastS3 = await factory.createAndInitialize({
  region: 'us-east-1',
  defaultBucket: 'us-east-bucket'
});

const euWestS3 = await factory.createAndInitialize({
  region: 'eu-west-1', 
  defaultBucket: 'eu-west-bucket'
});
```

## Testing

The package includes comprehensive test utilities:

```typescript
import { describe, it, expect, vi } from 'vitest';
import { S3Service } from '@egenomeai-libs/aws';

// Mock AWS SDK
vi.mock('@aws-sdk/client-s3');
vi.mock('@aws-sdk/s3-request-presigner');

describe('S3Service', () => {
  it('should generate presigned URLs', async () => {
    const s3Service = new S3Service();
    // Test implementation...
  });
});
```

## API Reference

### Core Classes

- **`AwsWrapper`** - Main wrapper for managing multiple AWS services
- **`S3Service`** - Complete S3 operations with presigned URL support
- **`ServiceRegistry`** - Service registration and management
- **`BaseAwsService`** - Abstract base class for AWS services

### Configuration Types

- **`AwsWrapperConfig`** - Main wrapper configuration
- **`S3ServiceConfig`** - S3-specific configuration
- **`BaseAwsServiceConfig`** - Base service configuration

### Utility Classes

- **`AwsConfigHelper`** - Configuration management utilities
- **`ValidationHelper`** - Input validation helpers
- **`AwsError`** - Structured error handling

## Contributing

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Ensure all tests pass: `npm test`
5. Submit a pull request

## License

MIT - See LICENSE file for details.

## Support

- 📧 Email: support@egenome.com
- 📖 Documentation: [Full API Docs](https://github.com/egenome/egenomeai-libs/tree/main/packages/aws)
- 🐛 Issues: [GitHub Issues](https://github.com/egenome/egenomeai-libs/issues)
