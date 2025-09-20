import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AwsConfigHelper } from '../src/utils/aws-config.helper';

describe('AwsConfigHelper', () => {
  beforeEach(() => {
    // Clear environment variables
    delete process.env.AWS_REGION;
    delete process.env.AWS_ACCESS_KEY_ID;
    delete process.env.AWS_SECRET_ACCESS_KEY;
    delete process.env.AWS_SESSION_TOKEN;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('createDefaultConfig', () => {
    it('should create default configuration with specified region', () => {
      const config = AwsConfigHelper.createDefaultConfig('us-east-1');

      expect(config).toEqual({
        defaultRegion: 'us-east-1',
        enableLogging: true,
        logLevel: 'info',
      });
    });
  });

  describe('createS3Config', () => {
    it('should create S3 configuration with required parameters', () => {
      const config = AwsConfigHelper.createS3Config('us-west-2', 'my-bucket');

      expect(config).toEqual({
        region: 'us-west-2',
        defaultBucket: 'my-bucket',
        maxAttempts: 3,
        requestTimeout: 30000,
      });
    });

    it('should create S3 configuration with additional options', () => {
      const config = AwsConfigHelper.createS3Config('eu-west-1', 'my-bucket', {
        forcePathStyle: true,
        useAccelerateEndpoint: true,
        maxAttempts: 5,
      });

      expect(config).toEqual({
        region: 'eu-west-1',
        defaultBucket: 'my-bucket',
        maxAttempts: 5,
        requestTimeout: 30000,
        forcePathStyle: true,
        useAccelerateEndpoint: true,
      });
    });
  });

  describe('mergeWithDefaults', () => {
    it('should merge user configuration with defaults', () => {
      const defaults = {
        region: 'us-east-1',
        maxAttempts: 3,
        requestTimeout: 30000,
      };

      const userConfig = {
        region: 'us-west-2',
        maxAttempts: 5,
      };

      const merged = AwsConfigHelper.mergeWithDefaults(userConfig, defaults);

      expect(merged).toEqual({
        region: 'us-west-2',
        maxAttempts: 5,
        requestTimeout: 30000,
      });
    });
  });

  describe('isValidRegion', () => {
    it('should validate correct AWS regions', () => {
      expect(AwsConfigHelper.isValidRegion('us-east-1')).toBe(true);
      expect(AwsConfigHelper.isValidRegion('eu-west-1')).toBe(true);
      expect(AwsConfigHelper.isValidRegion('ap-southeast-1')).toBe(true);
      expect(AwsConfigHelper.isValidRegion('ca-central-1')).toBe(true);
    });

    it('should reject invalid regions', () => {
      expect(AwsConfigHelper.isValidRegion('invalid')).toBe(false);
      expect(AwsConfigHelper.isValidRegion('US-EAST-1')).toBe(false);
      expect(AwsConfigHelper.isValidRegion('us_east_1')).toBe(false);
      expect(AwsConfigHelper.isValidRegion('')).toBe(false);
      expect(AwsConfigHelper.isValidRegion('us')).toBe(false);
    });
  });

  describe('getConfigFromEnv', () => {
    it('should return empty config when no environment variables are set', () => {
      const config = AwsConfigHelper.getConfigFromEnv();
      expect(config).toEqual({});
    });

    it('should return region from environment variable', () => {
      process.env.AWS_REGION = 'us-west-2';

      const config = AwsConfigHelper.getConfigFromEnv();
      expect(config.defaultRegion).toBe('us-west-2');
    });

    it('should return credentials from environment variables', () => {
      process.env.AWS_ACCESS_KEY_ID = 'test-access-key';
      process.env.AWS_SECRET_ACCESS_KEY = 'test-secret-key';
      process.env.AWS_SESSION_TOKEN = 'test-session-token';

      const config = AwsConfigHelper.getConfigFromEnv();
      expect(config.credentials).toEqual({
        accessKeyId: 'test-access-key',
        secretAccessKey: 'test-secret-key',
        sessionToken: 'test-session-token',
      });
    });

    it('should not include credentials if access key is missing', () => {
      process.env.AWS_SECRET_ACCESS_KEY = 'test-secret-key';

      const config = AwsConfigHelper.getConfigFromEnv();
      expect(config.credentials).toBeUndefined();
    });

    it('should not include credentials if secret key is missing', () => {
      process.env.AWS_ACCESS_KEY_ID = 'test-access-key';

      const config = AwsConfigHelper.getConfigFromEnv();
      expect(config.credentials).toBeUndefined();
    });

    it('should include credentials without session token', () => {
      process.env.AWS_ACCESS_KEY_ID = 'test-access-key';
      process.env.AWS_SECRET_ACCESS_KEY = 'test-secret-key';

      const config = AwsConfigHelper.getConfigFromEnv();
      expect(config.credentials).toEqual({
        accessKeyId: 'test-access-key',
        secretAccessKey: 'test-secret-key',
        sessionToken: undefined,
      });
    });

    it('should return complete configuration from environment', () => {
      process.env.AWS_REGION = 'eu-central-1';
      process.env.AWS_ACCESS_KEY_ID = 'test-access-key';
      process.env.AWS_SECRET_ACCESS_KEY = 'test-secret-key';

      const config = AwsConfigHelper.getConfigFromEnv();
      expect(config).toEqual({
        defaultRegion: 'eu-central-1',
        credentials: {
          accessKeyId: 'test-access-key',
          secretAccessKey: 'test-secret-key',
          sessionToken: undefined,
        },
      });
    });
  });
});
