import { describe, it, expect } from 'vitest';
import { ValidationHelper } from '../src/utils/validation.helper';
import { S3PresignedUrlOptions, S3UploadOptions, S3DownloadOptions } from '../src/types';

describe('ValidationHelper', () => {
  describe('isValidBucketName', () => {
    it('should validate correct bucket names', () => {
      expect(ValidationHelper.isValidBucketName('my-bucket')).toBe(true);
      expect(ValidationHelper.isValidBucketName('my.bucket.name')).toBe(true);
      expect(ValidationHelper.isValidBucketName('bucket123')).toBe(true);
      expect(ValidationHelper.isValidBucketName('a-b-c')).toBe(true);
    });

    it('should reject invalid bucket names', () => {
      // Too short
      expect(ValidationHelper.isValidBucketName('ab')).toBe(false);
      
      // Too long
      expect(ValidationHelper.isValidBucketName('a'.repeat(64))).toBe(false);
      
      // Uppercase letters
      expect(ValidationHelper.isValidBucketName('MyBucket')).toBe(false);
      
      // Invalid characters
      expect(ValidationHelper.isValidBucketName('my_bucket')).toBe(false);
      expect(ValidationHelper.isValidBucketName('my bucket')).toBe(false);
      
      // Consecutive dots
      expect(ValidationHelper.isValidBucketName('my..bucket')).toBe(false);
      
      // Ends with dot
      expect(ValidationHelper.isValidBucketName('mybucket.')).toBe(false);
      
      // Looks like IP address
      expect(ValidationHelper.isValidBucketName('192.168.1.1')).toBe(false);
      
      // Empty or null
      expect(ValidationHelper.isValidBucketName('')).toBe(false);
    });
  });

  describe('isValidObjectKey', () => {
    it('should validate correct object keys', () => {
      expect(ValidationHelper.isValidObjectKey('file.txt')).toBe(true);
      expect(ValidationHelper.isValidObjectKey('folder/file.txt')).toBe(true);
      expect(ValidationHelper.isValidObjectKey('deep/nested/folder/file.txt')).toBe(true);
      expect(ValidationHelper.isValidObjectKey('file-with-dashes.txt')).toBe(true);
      expect(ValidationHelper.isValidObjectKey('file_with_underscores.txt')).toBe(true);
    });

    it('should reject invalid object keys', () => {
      // Empty
      expect(ValidationHelper.isValidObjectKey('')).toBe(false);
      
      // Too long (over 1024 characters)
      expect(ValidationHelper.isValidObjectKey('a'.repeat(1025))).toBe(false);
      
      // Starts with slash
      expect(ValidationHelper.isValidObjectKey('/file.txt')).toBe(false);
      
      // Contains backslashes
      expect(ValidationHelper.isValidObjectKey('folder\\file.txt')).toBe(false);
    });
  });

  describe('validatePresignedUrlOptions', () => {
    it('should pass validation for valid options', () => {
      const options: S3PresignedUrlOptions = {
        bucket: 'my-bucket',
        key: 'file.txt',
        expiresIn: 3600,
      };

      const errors = ValidationHelper.validatePresignedUrlOptions(options);
      expect(errors).toHaveLength(0);
    });

    it('should return errors for invalid options', () => {
      const options: S3PresignedUrlOptions = {
        bucket: 'Invalid_Bucket',
        key: '/invalid/key.txt',
        expiresIn: 700000, // More than 7 days
      };

      const errors = ValidationHelper.validatePresignedUrlOptions(options);
      expect(errors).toContain('Invalid bucket name');
      expect(errors).toContain('Invalid object key');
      expect(errors).toContain('ExpiresIn must be between 1 second and 7 days (604800 seconds)');
    });
  });

  describe('validateUploadOptions', () => {
    it('should pass validation for valid upload options', () => {
      const options: S3UploadOptions = {
        bucket: 'my-bucket',
        key: 'file.txt',
        contentType: 'text/plain',
        storageClass: 'STANDARD',
        acl: 'private',
      };

      const errors = ValidationHelper.validateUploadOptions(options);
      expect(errors).toHaveLength(0);
    });

    it('should return errors for invalid upload options', () => {
      const options: S3UploadOptions = {
        bucket: 'Invalid_Bucket',
        key: '/invalid/key.txt',
        storageClass: 'INVALID_CLASS' as any,
        acl: 'invalid-acl' as any,
      };

      const errors = ValidationHelper.validateUploadOptions(options);
      expect(errors).toContain('Invalid bucket name');
      expect(errors).toContain('Invalid object key');
      expect(errors).toContain('Invalid storage class');
      expect(errors).toContain('Invalid ACL');
    });
  });

  describe('validateDownloadOptions', () => {
    it('should pass validation for valid download options', () => {
      const options: S3DownloadOptions = {
        bucket: 'my-bucket',
        key: 'file.txt',
        range: 'bytes=0-1023',
      };

      const errors = ValidationHelper.validateDownloadOptions(options);
      expect(errors).toHaveLength(0);
    });

    it('should return errors for invalid download options', () => {
      const options: S3DownloadOptions = {
        bucket: 'Invalid_Bucket',
        key: '/invalid/key.txt',
        range: 'invalid-range',
      };

      const errors = ValidationHelper.validateDownloadOptions(options);
      expect(errors).toContain('Invalid bucket name');
      expect(errors).toContain('Invalid object key');
      expect(errors).toContain('Invalid range format');
    });
  });

  describe('sanitizeObjectKey', () => {
    it('should sanitize object keys correctly', () => {
      expect(ValidationHelper.sanitizeObjectKey('/file.txt')).toBe('file.txt');
      expect(ValidationHelper.sanitizeObjectKey('//folder//file.txt')).toBe('folder/file.txt');
      expect(ValidationHelper.sanitizeObjectKey('folder\\file.txt')).toBe('folder/file.txt');
      expect(ValidationHelper.sanitizeObjectKey('folder\\\\file.txt')).toBe('folder/file.txt');
    });
  });

  describe('isValidContentType', () => {
    it('should validate correct content types', () => {
      expect(ValidationHelper.isValidContentType('text/plain')).toBe(true);
      expect(ValidationHelper.isValidContentType('application/json')).toBe(true);
      expect(ValidationHelper.isValidContentType('image/jpeg')).toBe(true);
      expect(ValidationHelper.isValidContentType('video/mp4')).toBe(true);
    });

    it('should reject invalid content types', () => {
      expect(ValidationHelper.isValidContentType('text')).toBe(false);
      expect(ValidationHelper.isValidContentType('text/')).toBe(false);
      expect(ValidationHelper.isValidContentType('/plain')).toBe(false);
      expect(ValidationHelper.isValidContentType('')).toBe(false);
    });
  });
});
