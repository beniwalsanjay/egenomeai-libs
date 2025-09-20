import { injectable } from 'inversify';
import { 
  S3Client, 
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  CopyObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { BaseAwsService, AwsError } from '../../core';
import { 
  IS3Service,
  S3ServiceConfig,
  S3PresignedUrlOptions,
  S3PresignedUrlResult,
  S3UploadOptions,
  S3DownloadOptions,
  S3ObjectMetadata,
  S3ListObjectsOptions,
  S3ListObjectsResult,
  AwsResult
} from '../../types';

/**
 * S3 service implementation with presigned URL functionality
 */
@injectable()
export class S3Service extends BaseAwsService implements IS3Service {
  public readonly serviceName = 's3';
  private s3Client: S3Client | undefined = undefined;
  private s3Config?: S3ServiceConfig;

  /**
   * Create S3 client instance
   */
  protected async createClient(): Promise<void> {
    if (!this._config) {
      throw new AwsError({
        code: 'InvalidConfiguration',
        message: 'S3 service configuration is required',
        service: this.serviceName,
        operation: 'createClient',
      });
    }

    this.s3Config = this._config as S3ServiceConfig;

    const clientConfig: any = {
      region: this.s3Config.region,
      maxAttempts: this.s3Config.maxAttempts || 3,
    };

    if (this.s3Config.credentials) {
      clientConfig.credentials = this.s3Config.credentials;
    }

    if (this.s3Config.endpoint) {
      clientConfig.endpoint = this.s3Config.endpoint;
    }

    if (this.s3Config.forcePathStyle) {
      clientConfig.forcePathStyle = this.s3Config.forcePathStyle;
    }

    if (this.s3Config.useAccelerateEndpoint) {
      clientConfig.useAccelerateEndpoint = this.s3Config.useAccelerateEndpoint;
    }

    this.s3Client = new S3Client(clientConfig);
    this._client = this.s3Client;
  }

  /**
   * Perform S3-specific health check
   */
  protected async performHealthCheck(): Promise<void> {
    if (!this.s3Client) {
      throw new Error('S3 client not initialized');
    }

    // Simple health check using list buckets (if default bucket is set, check its access)
    if (this.s3Config?.defaultBucket) {
      const command = new ListObjectsV2Command({
        Bucket: this.s3Config.defaultBucket,
        MaxKeys: 1,
      });
      await this.s3Client.send(command);
    }
  }

  /**
   * Service-specific cleanup
   */
  protected async cleanup(): Promise<void> {
    if (this.s3Client) {
      this.s3Client.destroy();
    }
    this.s3Client = undefined;
  }

  /**
   * Generate presigned URL for upload
   */
  public async generateUploadUrl(
    options: S3PresignedUrlOptions
  ): Promise<AwsResult<S3PresignedUrlResult>> {
    return this.executeOperation('generateUploadUrl', async () => {
      if (!this.s3Client) {
        throw new Error('S3 client not initialized');
      }

      const command = new PutObjectCommand({
        Bucket: options.bucket,
        Key: options.key,
        ContentType: options.contentType,
        Metadata: options.metadata,
      });

      const expiresIn = options.expiresIn || 3600; // 1 hour default
      const url = await getSignedUrl(this.s3Client, command, { expiresIn });

      return {
        url,
        expiresAt: new Date(Date.now() + expiresIn * 1000),
        bucket: options.bucket,
        key: options.key,
      };
    });
  }

  /**
   * Generate presigned URL for download
   */
  public async generateDownloadUrl(
    options: S3DownloadOptions
  ): Promise<AwsResult<S3PresignedUrlResult>> {
    return this.executeOperation('generateDownloadUrl', async () => {
      if (!this.s3Client) {
        throw new Error('S3 client not initialized');
      }

      const commandInput: any = {
        Bucket: options.bucket,
        Key: options.key,
      };

      if (options.versionId) {
        commandInput.VersionId = options.versionId;
      }

      if (options.range) {
        commandInput.Range = options.range;
      }

      if (options.responseContentType) {
        commandInput.ResponseContentType = options.responseContentType;
      }

      if (options.responseContentDisposition) {
        commandInput.ResponseContentDisposition = options.responseContentDisposition;
      }

      const command = new GetObjectCommand(commandInput);
      const expiresIn = 3600; // 1 hour default
      const url = await getSignedUrl(this.s3Client, command, { expiresIn });

      return {
        url,
        expiresAt: new Date(Date.now() + expiresIn * 1000),
        bucket: options.bucket,
        key: options.key,
      };
    });
  }

  /**
   * Upload object to S3
   */
  public async uploadObject(
    options: S3UploadOptions,
    body: Buffer | Uint8Array | string
  ): Promise<AwsResult<S3ObjectMetadata>> {
    return this.executeOperation('uploadObject', async () => {
      if (!this.s3Client) {
        throw new Error('S3 client not initialized');
      }

      const commandInput: any = {
        Bucket: options.bucket,
        Key: options.key,
        Body: body,
        ContentType: options.contentType,
        Metadata: options.metadata,
      };

      if (options.acl) {
        commandInput.ACL = options.acl;
      }

      if (options.storageClass) {
        commandInput.StorageClass = options.storageClass;
      }

      if (options.serverSideEncryption) {
        commandInput.ServerSideEncryption = options.serverSideEncryption;
      }

      if (options.sseKmsKeyId) {
        commandInput.SSEKMSKeyId = options.sseKmsKeyId;
      }

      const command = new PutObjectCommand(commandInput);
      const result = await this.s3Client.send(command);

      const metadata: S3ObjectMetadata = {
        key: options.key,
        bucket: options.bucket,
        lastModified: new Date(),
        size: Buffer.byteLength(body as any),
        etag: result.ETag || '',
      };
      
      if (options.contentType) {
        (metadata as any).contentType = options.contentType;
      }
      
      if (options.metadata) {
        (metadata as any).metadata = options.metadata;
      }
      
      if (result.VersionId) {
        (metadata as any).versionId = result.VersionId;
      }
      
      return metadata;
    });
  }

  /**
   * Download object from S3
   */
  public async downloadObject(options: S3DownloadOptions): Promise<AwsResult<Buffer>> {
    return this.executeOperation('downloadObject', async () => {
      if (!this.s3Client) {
        throw new Error('S3 client not initialized');
      }

      const commandInput: any = {
        Bucket: options.bucket,
        Key: options.key,
      };

      if (options.versionId) {
        commandInput.VersionId = options.versionId;
      }

      if (options.range) {
        commandInput.Range = options.range;
      }

      const command = new GetObjectCommand(commandInput);
      const result = await this.s3Client.send(command);

      if (!result.Body) {
        throw new Error('No body in S3 response');
      }

      // Convert stream to buffer
      const chunks: Uint8Array[] = [];
      const reader = result.Body.transformToWebStream().getReader();
      
      try {
        let done = false;
        while (!done) {
          const { done: isDone, value } = await reader.read();
          done = isDone;
          if (!done) {
            chunks.push(value);
          }
        }
      } finally {
        reader.releaseLock();
      }

      const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
      const buffer = new Uint8Array(totalLength);
      let offset = 0;
      
      for (const chunk of chunks) {
        buffer.set(chunk, offset);
        offset += chunk.length;
      }

      return Buffer.from(buffer);
    });
  }

  /**
   * Delete object from S3
   */
  public async deleteObject(bucket: string, key: string): Promise<AwsResult<void>> {
    return this.executeOperation('deleteObject', async () => {
      if (!this.s3Client) {
        throw new Error('S3 client not initialized');
      }

      const command = new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      });

      await this.s3Client.send(command);
    });
  }

  /**
   * Check if object exists
   */
  public async objectExists(bucket: string, key: string): Promise<AwsResult<boolean>> {
    return this.executeOperation('objectExists', async () => {
      if (!this.s3Client) {
        throw new Error('S3 client not initialized');
      }

      try {
        const command = new HeadObjectCommand({
          Bucket: bucket,
          Key: key,
        });

        await this.s3Client.send(command);
        return true;
      } catch (error: any) {
        if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
          return false;
        }
        throw error;
      }
    });
  }

  /**
   * List objects in bucket
   */
  public async listObjects(options: S3ListObjectsOptions): Promise<AwsResult<S3ListObjectsResult>> {
    return this.executeOperation('listObjects', async () => {
      if (!this.s3Client) {
        throw new Error('S3 client not initialized');
      }

      const commandInput: any = {
        Bucket: options.bucket,
        Prefix: options.prefix,
        Delimiter: options.delimiter,
        MaxKeys: options.maxKeys,
        ContinuationToken: options.continuationToken,
      };

      const command = new ListObjectsV2Command(commandInput);
      const result = await this.s3Client.send(command);

      const objects: S3ObjectMetadata[] = (result.Contents || []).map(obj => {
        const metadata: S3ObjectMetadata = {
          key: obj.Key || '',
          bucket: options.bucket,
          lastModified: obj.LastModified || new Date(),
          size: obj.Size || 0,
          etag: obj.ETag || '',
        };
        
        if (obj.StorageClass) {
          (metadata as any).storageClass = obj.StorageClass;
        }
        
        return metadata;
      });

      const listResult: S3ListObjectsResult = {
        objects,
        isTruncated: result.IsTruncated || false,
      };
      
      if (result.NextContinuationToken) {
        (listResult as any).nextContinuationToken = result.NextContinuationToken;
      }
      
      if (result.CommonPrefixes && result.CommonPrefixes.length > 0) {
        (listResult as any).commonPrefixes = result.CommonPrefixes.map(prefix => prefix.Prefix || '');
      }
      
      return listResult;
    });
  }

  /**
   * Get object metadata
   */
  public async getObjectMetadata(bucket: string, key: string): Promise<AwsResult<S3ObjectMetadata>> {
    return this.executeOperation('getObjectMetadata', async () => {
      if (!this.s3Client) {
        throw new Error('S3 client not initialized');
      }

      const command = new HeadObjectCommand({
        Bucket: bucket,
        Key: key,
      });

      const result = await this.s3Client.send(command);

      const metadata: S3ObjectMetadata = {
        key,
        bucket,
        lastModified: result.LastModified || new Date(),
        size: result.ContentLength || 0,
        etag: result.ETag || '',
      };
      
      if (result.ContentType) {
        (metadata as any).contentType = result.ContentType;
      }
      
      if (result.Metadata) {
        (metadata as any).metadata = result.Metadata;
      }
      
      if (result.VersionId) {
        (metadata as any).versionId = result.VersionId;
      }
      
      return metadata;
    });
  }

  /**
   * Copy object within S3
   */
  public async copyObject(
    sourceBucket: string,
    sourceKey: string,
    destinationBucket: string,
    destinationKey: string
  ): Promise<AwsResult<S3ObjectMetadata>> {
    return this.executeOperation('copyObject', async () => {
      if (!this.s3Client) {
        throw new Error('S3 client not initialized');
      }

      const command = new CopyObjectCommand({
        CopySource: `${sourceBucket}/${sourceKey}`,
        Bucket: destinationBucket,
        Key: destinationKey,
      });

      const result = await this.s3Client.send(command);

      const metadata: S3ObjectMetadata = {
        key: destinationKey,
        bucket: destinationBucket,
        lastModified: result.CopyObjectResult?.LastModified || new Date(),
        size: 0, // Size not returned in copy operation
        etag: result.CopyObjectResult?.ETag || '',
      };
      
      if (result.VersionId) {
        (metadata as any).versionId = result.VersionId;
      }
      
      return metadata;
    });
  }
}
