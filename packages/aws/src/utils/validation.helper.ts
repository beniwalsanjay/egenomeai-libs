import type { S3PresignedUrlOptions, S3UploadOptions, S3DownloadOptions } from '../types';

/**
 * Validation helper functions for AWS operations
 */
export class ValidationHelper {
  /**
   * Validate S3 bucket name
   */
  public static isValidBucketName(bucket: string): boolean {
    if (!bucket || bucket.length < 3 || bucket.length > 63) {
      return false;
    }

    // Bucket name rules: only lowercase letters, numbers, dots, and hyphens
    const bucketPattern = /^[a-z0-9][a-z0-9.-]*[a-z0-9]$/;
    if (!bucketPattern.test(bucket)) {
      return false;
    }

    // Cannot contain consecutive dots or end with dot
    if (bucket.includes('..') || bucket.endsWith('.')) {
      return false;
    }

    // Cannot look like IP address
    const ipPattern = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/;
    if (ipPattern.test(bucket)) {
      return false;
    }

    return true;
  }

  /**
   * Validate S3 object key
   */
  public static isValidObjectKey(key: string): boolean {
    if (!key || key.length === 0 || key.length > 1024) {
      return false;
    }

    // Cannot start with slash or contain backslashes
    if (key.startsWith('/') || key.includes('\\')) {
      return false;
    }

    return true;
  }

  /**
   * Validate presigned URL options
   */
  public static validatePresignedUrlOptions(options: S3PresignedUrlOptions): string[] {
    const errors: string[] = [];

    if (!this.isValidBucketName(options.bucket)) {
      errors.push('Invalid bucket name');
    }

    if (!this.isValidObjectKey(options.key)) {
      errors.push('Invalid object key');
    }

    if (options.expiresIn && (options.expiresIn < 1 || options.expiresIn > 604800)) {
      errors.push('ExpiresIn must be between 1 second and 7 days (604800 seconds)');
    }

    return errors;
  }

  /**
   * Validate S3 upload options
   */
  public static validateUploadOptions(options: S3UploadOptions): string[] {
    const errors: string[] = [];

    if (!this.isValidBucketName(options.bucket)) {
      errors.push('Invalid bucket name');
    }

    if (!this.isValidObjectKey(options.key)) {
      errors.push('Invalid object key');
    }

    const validStorageClasses = [
      'STANDARD',
      'REDUCED_REDUNDANCY', 
      'STANDARD_IA',
      'ONEZONE_IA',
      'INTELLIGENT_TIERING',
      'GLACIER',
      'DEEP_ARCHIVE'
    ];

    if (options.storageClass && !validStorageClasses.includes(options.storageClass)) {
      errors.push('Invalid storage class');
    }

    const validAcls = ['private', 'public-read', 'public-read-write', 'authenticated-read'];
    if (options.acl && !validAcls.includes(options.acl)) {
      errors.push('Invalid ACL');
    }

    return errors;
  }

  /**
   * Validate S3 download options
   */
  public static validateDownloadOptions(options: S3DownloadOptions): string[] {
    const errors: string[] = [];

    if (!this.isValidBucketName(options.bucket)) {
      errors.push('Invalid bucket name');
    }

    if (!this.isValidObjectKey(options.key)) {
      errors.push('Invalid object key');
    }

    if (options.range && !this.isValidRange(options.range)) {
      errors.push('Invalid range format');
    }

    return errors;
  }

  /**
   * Validate HTTP range header format
   */
  private static isValidRange(range: string): boolean {
    const rangePattern = /^bytes=\d+-(\d+)?$/;
    return rangePattern.test(range);
  }

  /**
   * Sanitize object key to ensure it's safe
   */
  public static sanitizeObjectKey(key: string): string {
    return key
      .replace(/^\/+/, '') // Remove leading slashes
      .replace(/\/+/g, '/') // Replace multiple slashes with single slash
      .replace(/\\+/g, '/'); // Replace backslashes with forward slashes
  }

  /**
   * Check if content type is valid
   */
  public static isValidContentType(contentType: string): boolean {
    const contentTypePattern = /^[a-zA-Z0-9][a-zA-Z0-9!#$&-^]*\/[a-zA-Z0-9][a-zA-Z0-9!#$&-^]*$/;
    return contentTypePattern.test(contentType);
  }
}
