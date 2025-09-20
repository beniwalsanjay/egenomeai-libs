import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S3Service } from '../src/services/s3/s3.service';
import { S3ServiceConfig, S3PresignedUrlOptions, S3UploadOptions } from '../src/types';

// Mock AWS SDK
vi.mock('@aws-sdk/client-s3', () => ({
  S3Client: vi.fn().mockImplementation(() => ({
    send: vi.fn(),
    destroy: vi.fn(),
  })),
  GetObjectCommand: vi.fn(),
  PutObjectCommand: vi.fn(),
  DeleteObjectCommand: vi.fn(),
  HeadObjectCommand: vi.fn(),
  ListObjectsV2Command: vi.fn(),
  CopyObjectCommand: vi.fn(),
}));

vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: vi.fn().mockResolvedValue('https://signed-url.example.com'),
}));

describe('S3Service', () => {
  let s3Service: S3Service;
  let mockConfig: S3ServiceConfig;

  beforeEach(() => {
    s3Service = new S3Service();
    mockConfig = {
      region: 'us-east-1',
      defaultBucket: 'test-bucket',
      maxAttempts: 3,
      requestTimeout: 30000,
    };
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialization', () => {
    it('should initialize successfully with valid configuration', async () => {
      await s3Service.initialize(mockConfig);
      
      expect(s3Service.isInitialized()).toBe(true);
      expect(s3Service.serviceName).toBe('s3');
    });
    
    it('should throw error when initializing without configuration', async () => {
      const service = new S3Service();
      // @ts-ignore - testing invalid configuration
      const invalidConfig = null as any;
      
      await expect(service.initialize(invalidConfig)).rejects.toThrow('service configuration is required');
    });

    it('should throw error when initializing with missing region', async () => {
      const service = new S3Service();
      const configWithoutRegion = {
        maxAttempts: 3,
        requestTimeout: 30000,
      } as any;
      
      await expect(service.initialize(configWithoutRegion)).rejects.toThrow('requires a valid region');
    });
  });

  describe('generateUploadUrl', () => {
    beforeEach(async () => {
      await s3Service.initialize(mockConfig);
    });

    it('should generate upload URL successfully', async () => {
      const options: S3PresignedUrlOptions = {
        bucket: 'test-bucket',
        key: 'test-file.txt',
        expiresIn: 3600,
        contentType: 'text/plain',
      };

      const result = await s3Service.generateUploadUrl(options);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.url).toBe('https://signed-url.example.com');
      expect(result.data?.bucket).toBe('test-bucket');
      expect(result.data?.key).toBe('test-file.txt');
    });

    it('should use default expiration when not provided', async () => {
      const options: S3PresignedUrlOptions = {
        bucket: 'test-bucket',
        key: 'test-file.txt',
      };

      const result = await s3Service.generateUploadUrl(options);

      expect(result.success).toBe(true);
      expect(result.data?.expiresAt).toBeInstanceOf(Date);
    });
  });

  describe('generateDownloadUrl', () => {
    beforeEach(async () => {
      await s3Service.initialize(mockConfig);
    });

    it('should generate download URL successfully', async () => {
      const options = {
        bucket: 'test-bucket',
        key: 'test-file.txt',
      };

      const result = await s3Service.generateDownloadUrl(options);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.url).toBe('https://signed-url.example.com');
    });

    it('should handle version ID in download URL', async () => {
      const options = {
        bucket: 'test-bucket',
        key: 'test-file.txt',
        versionId: 'version123',
      };

      const result = await s3Service.generateDownloadUrl(options);

      expect(result.success).toBe(true);
    });
  });

  describe('uploadObject', () => {
    beforeEach(async () => {
      await s3Service.initialize(mockConfig);
    });

    it('should upload object successfully', async () => {
      const options: S3UploadOptions = {
        bucket: 'test-bucket',
        key: 'test-file.txt',
        contentType: 'text/plain',
      };
      const body = 'test content';

      // Mock successful upload response
      const mockSend = vi.fn().mockResolvedValue({
        ETag: '"etag123"',
        VersionId: 'version123',
      });
      (s3Service as any).s3Client = { send: mockSend };

      const result = await s3Service.uploadObject(options, body);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.key).toBe('test-file.txt');
      expect(result.data?.bucket).toBe('test-bucket');
      expect(result.data?.etag).toBe('"etag123"');
    });
  });

  describe('downloadObject', () => {
    beforeEach(async () => {
      await s3Service.initialize(mockConfig);
    });

    it('should download object successfully', async () => {
      const options = {
        bucket: 'test-bucket',
        key: 'test-file.txt',
      };

      // Mock download response
      const mockBody = {
        transformToWebStream: () => ({
          getReader: () => ({
            read: vi.fn()
              .mockResolvedValueOnce({ done: false, value: new Uint8Array([116, 101, 115, 116]) }) // "test"
              .mockResolvedValueOnce({ done: true }),
            releaseLock: vi.fn(),
          }),
        }),
      };

      const mockSend = vi.fn().mockResolvedValue({
        Body: mockBody,
      });
      (s3Service as any).s3Client = { send: mockSend };

      const result = await s3Service.downloadObject(options);

      expect(result.success).toBe(true);
      expect(result.data).toBeInstanceOf(Buffer);
    });
  });

  describe('deleteObject', () => {
    beforeEach(async () => {
      await s3Service.initialize(mockConfig);
    });

    it('should delete object successfully', async () => {
      const mockSend = vi.fn().mockResolvedValue({});
      (s3Service as any).s3Client = { send: mockSend };

      const result = await s3Service.deleteObject('test-bucket', 'test-file.txt');

      expect(result.success).toBe(true);
    });
  });

  describe('objectExists', () => {
    beforeEach(async () => {
      await s3Service.initialize(mockConfig);
    });

    it('should return true when object exists', async () => {
      const mockSend = vi.fn().mockResolvedValue({});
      (s3Service as any).s3Client = { send: mockSend };

      const result = await s3Service.objectExists('test-bucket', 'test-file.txt');

      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should return false when object does not exist', async () => {
      const notFoundError = new Error('Not Found');
      (notFoundError as any).name = 'NotFound';
      const mockSend = vi.fn().mockRejectedValue(notFoundError);
      (s3Service as any).s3Client = { send: mockSend };

      const result = await s3Service.objectExists('test-bucket', 'non-existent-file.txt');

      expect(result.success).toBe(true);
      expect(result.data).toBe(false);
    });
  });

  describe('listObjects', () => {
    beforeEach(async () => {
      await s3Service.initialize(mockConfig);
    });

    it('should list objects successfully', async () => {
      const mockResponse = {
        Contents: [
          {
            Key: 'file1.txt',
            LastModified: new Date(),
            Size: 1024,
            ETag: '"etag1"',
          },
          {
            Key: 'file2.txt',
            LastModified: new Date(),
            Size: 2048,
            ETag: '"etag2"',
          },
        ],
        IsTruncated: false,
      };

      const mockSend = vi.fn().mockResolvedValue(mockResponse);
      (s3Service as any).s3Client = { send: mockSend };

      const result = await s3Service.listObjects({
        bucket: 'test-bucket',
        prefix: 'uploads/',
      });

      expect(result.success).toBe(true);
      expect(result.data?.objects).toHaveLength(2);
      expect(result.data?.isTruncated).toBe(false);
    });
  });

  describe('getObjectMetadata', () => {
    beforeEach(async () => {
      await s3Service.initialize(mockConfig);
    });

    it('should get object metadata successfully', async () => {
      const mockResponse = {
        LastModified: new Date(),
        ContentLength: 1024,
        ETag: '"etag123"',
        ContentType: 'text/plain',
        Metadata: { author: 'test' },
      };

      const mockSend = vi.fn().mockResolvedValue(mockResponse);
      (s3Service as any).s3Client = { send: mockSend };

      const result = await s3Service.getObjectMetadata('test-bucket', 'test-file.txt');

      expect(result.success).toBe(true);
      expect(result.data?.size).toBe(1024);
      expect(result.data?.contentType).toBe('text/plain');
      expect(result.data?.metadata).toEqual({ author: 'test' });
    });
  });

  describe('copyObject', () => {
    beforeEach(async () => {
      await s3Service.initialize(mockConfig);
    });

    it('should copy object successfully', async () => {
      const mockResponse = {
        CopyObjectResult: {
          LastModified: new Date(),
          ETag: '"newetag123"',
        },
        VersionId: 'newversion123',
      };

      const mockSend = vi.fn().mockResolvedValue(mockResponse);
      (s3Service as any).s3Client = { send: mockSend };

      const result = await s3Service.copyObject(
        'source-bucket',
        'source-file.txt',
        'dest-bucket',
        'dest-file.txt'
      );

      expect(result.success).toBe(true);
      expect(result.data?.bucket).toBe('dest-bucket');
      expect(result.data?.key).toBe('dest-file.txt');
    });
  });

  describe('healthCheck', () => {
    it('should perform health check successfully', async () => {
      await s3Service.initialize(mockConfig);
      
      const mockSend = vi.fn().mockResolvedValue({});
      (s3Service as any).s3Client = { send: mockSend };

      const result = await s3Service.healthCheck();

      expect(result.success).toBe(true);
      expect(result.data?.healthy).toBe(true);
      expect(result.data?.service).toBe('s3');
    });

    it('should handle health check failure', async () => {
      await s3Service.initialize(mockConfig);
      
      const mockSend = vi.fn().mockRejectedValue(new Error('Health check failed'));
      (s3Service as any).s3Client = { send: mockSend };

      const result = await s3Service.healthCheck();

      expect(result.success).toBe(false);
      expect(result.data?.healthy).toBe(false);
    });
  });

  describe('destroy', () => {
    it('should destroy service successfully', async () => {
      await s3Service.initialize(mockConfig);
      
      await s3Service.destroy();

      expect(s3Service.isInitialized()).toBe(false);
    });
  });
});
