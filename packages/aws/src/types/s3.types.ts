import type { BaseAwsServiceConfig, AwsResult } from './common.types';

/**
 * S3-specific configuration extending base AWS config
 */
export interface S3ServiceConfig extends BaseAwsServiceConfig {
  readonly defaultBucket?: string;
  readonly forcePathStyle?: boolean;
  readonly useAccelerateEndpoint?: boolean;
}

/**
 * S3 presigned URL options
 */
export interface S3PresignedUrlOptions {
  readonly bucket: string;
  readonly key: string;
  readonly expiresIn?: number; // seconds, default 3600 (1 hour)
  readonly contentType?: string;
  readonly metadata?: Record<string, string>;
  readonly conditions?: Array<{
    readonly field: string;
    readonly value: string | number;
  }>;
}

/**
 * S3 presigned URL result
 */
export interface S3PresignedUrlResult {
  readonly url: string;
  readonly fields?: Record<string, string>;
  readonly expiresAt: Date;
  readonly bucket: string;
  readonly key: string;
}

/**
 * S3 upload options
 */
export interface S3UploadOptions {
  readonly bucket: string;
  readonly key: string;
  readonly contentType?: string;
  readonly metadata?: Record<string, string>;
  readonly acl?: 'private' | 'public-read' | 'public-read-write' | 'authenticated-read';
  readonly storageClass?: 'STANDARD' | 'REDUCED_REDUNDANCY' | 'STANDARD_IA' | 'ONEZONE_IA' | 'INTELLIGENT_TIERING' | 'GLACIER' | 'DEEP_ARCHIVE';
  readonly serverSideEncryption?: 'AES256' | 'aws:kms';
  readonly sseKmsKeyId?: string;
}

/**
 * S3 download options
 */
export interface S3DownloadOptions {
  readonly bucket: string;
  readonly key: string;
  readonly versionId?: string;
  readonly range?: string; // e.g., "bytes=0-1023"
  readonly responseContentType?: string;
  readonly responseContentDisposition?: string;
}

/**
 * S3 object metadata
 */
export interface S3ObjectMetadata {
  readonly key: string;
  readonly bucket: string;
  readonly lastModified: Date;
  readonly size: number;
  readonly etag: string;
  readonly contentType?: string;
  readonly metadata?: Record<string, string>;
  readonly storageClass?: string;
  readonly versionId?: string;
}

/**
 * S3 list objects options
 */
export interface S3ListObjectsOptions {
  readonly bucket: string;
  readonly prefix?: string;
  readonly delimiter?: string;
  readonly maxKeys?: number;
  readonly continuationToken?: string;
}

/**
 * S3 list objects result
 */
export interface S3ListObjectsResult {
  readonly objects: S3ObjectMetadata[];
  readonly nextContinuationToken?: string;
  readonly isTruncated: boolean;
  readonly commonPrefixes?: string[];
}

/**
 * S3 service interface
 */
export interface IS3Service {
  /**
   * Generate presigned URL for upload
   */
  generateUploadUrl(options: S3PresignedUrlOptions): Promise<AwsResult<S3PresignedUrlResult>>;
  
  /**
   * Generate presigned URL for download
   */
  generateDownloadUrl(options: S3DownloadOptions): Promise<AwsResult<S3PresignedUrlResult>>;
  
  /**
   * Upload object to S3
   */
  uploadObject(options: S3UploadOptions, body: Buffer | Uint8Array | string): Promise<AwsResult<S3ObjectMetadata>>;
  
  /**
   * Download object from S3
   */
  downloadObject(options: S3DownloadOptions): Promise<AwsResult<Buffer>>;
  
  /**
   * Delete object from S3
   */
  deleteObject(bucket: string, key: string): Promise<AwsResult<void>>;
  
  /**
   * Check if object exists
   */
  objectExists(bucket: string, key: string): Promise<AwsResult<boolean>>;
  
  /**
   * List objects in bucket
   */
  listObjects(options: S3ListObjectsOptions): Promise<AwsResult<S3ListObjectsResult>>;
  
  /**
   * Get object metadata
   */
  getObjectMetadata(bucket: string, key: string): Promise<AwsResult<S3ObjectMetadata>>;
  
  /**
   * Copy object within S3
   */
  copyObject(sourceBucket: string, sourceKey: string, destinationBucket: string, destinationKey: string): Promise<AwsResult<S3ObjectMetadata>>;
}
