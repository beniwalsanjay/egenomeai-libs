import { S3Service, AwsConfigHelper, ValidationHelper } from '../src';

/**
 * Basic S3 service usage example
 * Demonstrates presigned URLs, file operations, and error handling
 */
async function basicS3Example() {
  console.log('🚀 Starting Basic S3 Example...\n');

  // 1. Create and configure S3 service
  const s3Service = new S3Service();
  const config = AwsConfigHelper.createS3Config('us-east-1', 'my-demo-bucket');

  try {
    await s3Service.initialize(config);
    console.log('✅ S3 Service initialized successfully');

    // 2. Validate inputs before using
    const bucket = 'my-demo-bucket';
    const key = 'uploads/demo-file.txt';

    const bucketValid = ValidationHelper.isValidBucketName(bucket);
    const keyValid = ValidationHelper.isValidObjectKey(key);

    console.log(`📝 Bucket validation: ${bucketValid ? 'Valid' : 'Invalid'}`);
    console.log(`📝 Key validation: ${keyValid ? 'Valid' : 'Invalid'}\n`);

    if (!bucketValid || !keyValid) {
      throw new Error('Invalid bucket name or key');
    }

    // 3. Generate presigned upload URL
    console.log('📤 Generating presigned upload URL...');
    const uploadResult = await s3Service.generateUploadUrl({
      bucket,
      key,
      expiresIn: 3600, // 1 hour
      contentType: 'text/plain',
      metadata: {
        userId: '12345',
        uploadedBy: 'demo-script',
        timestamp: new Date().toISOString(),
      },
    });

    if (uploadResult.success && uploadResult.data) {
      console.log(`✅ Upload URL generated successfully`);
      console.log(`🔗 URL: ${uploadResult.data.url}`);
      console.log(`⏰ Expires at: ${uploadResult.data.expiresAt}`);
      console.log(`📦 Bucket: ${uploadResult.data.bucket}`);
      console.log(`🗝️  Key: ${uploadResult.data.key}\n`);
    } else {
      console.error('❌ Failed to generate upload URL:', uploadResult.error);
      return;
    }

    // 4. Upload a file directly (alternative to presigned URL)
    console.log('📤 Uploading file directly...');
    const fileContent = 'Hello, S3! This is a demo file uploaded via eGenomeAI Libraries.';
    const uploadFileResult = await s3Service.uploadObject(
      {
        bucket,
        key: 'direct-uploads/demo.txt',
        contentType: 'text/plain',
        acl: 'private',
        metadata: {
          source: 'direct-upload',
          demo: 'true',
        },
      },
      fileContent
    );

    if (uploadFileResult.success && uploadFileResult.data) {
      console.log('✅ File uploaded successfully');
      console.log(`📄 File size: ${uploadFileResult.data.size} bytes`);
      console.log(`🏷️  ETag: ${uploadFileResult.data.etag}\n`);
    } else {
      console.error('❌ File upload failed:', uploadFileResult.error);
    }

    // 5. Check if object exists
    console.log('🔍 Checking if file exists...');
    const existsResult = await s3Service.objectExists(bucket, 'direct-uploads/demo.txt');

    if (existsResult.success) {
      console.log(`✅ File exists: ${existsResult.data}\n`);
    } else {
      console.error('❌ Error checking file existence:', existsResult.error);
    }

    // 6. Get object metadata
    console.log('📋 Getting object metadata...');
    const metadataResult = await s3Service.getObjectMetadata(bucket, 'direct-uploads/demo.txt');

    if (metadataResult.success && metadataResult.data) {
      console.log('✅ Metadata retrieved:');
      console.log(`📏 Size: ${metadataResult.data.size} bytes`);
      console.log(`📅 Last Modified: ${metadataResult.data.lastModified}`);
      console.log(`🏷️  Content Type: ${metadataResult.data.contentType}`);
      console.log(`📝 Custom Metadata:`, metadataResult.data.metadata);
      console.log();
    }

    // 7. Generate presigned download URL
    console.log('📥 Generating presigned download URL...');
    const downloadResult = await s3Service.generateDownloadUrl({
      bucket,
      key: 'direct-uploads/demo.txt',
      responseContentType: 'text/plain',
      responseContentDisposition: 'attachment; filename="demo-download.txt"',
    });

    if (downloadResult.success && downloadResult.data) {
      console.log('✅ Download URL generated successfully');
      console.log(`🔗 URL: ${downloadResult.data.url}`);
      console.log(`⏰ Expires at: ${downloadResult.data.expiresAt}\n`);
    }

    // 8. List objects in bucket
    console.log('📂 Listing objects in bucket...');
    const listResult = await s3Service.listObjects({
      bucket,
      prefix: 'direct-uploads/',
      maxKeys: 10,
    });

    if (listResult.success && listResult.data) {
      console.log(`✅ Found ${listResult.data.objects.length} objects:`);
      listResult.data.objects.forEach((obj, index) => {
        console.log(`${index + 1}. ${obj.key} (${obj.size} bytes)`);
      });
      console.log();
    }

    // 9. Download the file
    console.log('📥 Downloading file...');
    const downloadFileResult = await s3Service.downloadObject({
      bucket,
      key: 'direct-uploads/demo.txt',
    });

    if (downloadFileResult.success && downloadFileResult.data) {
      const content = downloadFileResult.data.toString('utf-8');
      console.log('✅ File downloaded successfully');
      console.log(`📄 Content: "${content}"\n`);
    }

    // 10. Copy object
    console.log('📋 Copying object...');
    const copyResult = await s3Service.copyObject(
      bucket,
      'direct-uploads/demo.txt',
      bucket,
      'copied-files/demo-copy.txt'
    );

    if (copyResult.success && copyResult.data) {
      console.log('✅ Object copied successfully');
      console.log(`📄 New location: ${copyResult.data.bucket}/${copyResult.data.key}\n`);
    }

    // 11. Health check
    console.log('🏥 Performing health check...');
    const healthResult = await s3Service.healthCheck();

    if (healthResult.success && healthResult.data) {
      console.log(`✅ Service health: ${healthResult.data.healthy ? 'Healthy' : 'Unhealthy'}`);
      console.log(`⏱️  Latency: ${healthResult.data.latency}ms`);
      console.log(`📅 Last checked: ${healthResult.data.lastChecked}\n`);
    }

    // 12. Cleanup - delete uploaded files
    console.log('🧹 Cleaning up uploaded files...');
    const filesToDelete = ['direct-uploads/demo.txt', 'copied-files/demo-copy.txt'];

    for (const fileKey of filesToDelete) {
      const deleteResult = await s3Service.deleteObject(bucket, fileKey);
      if (deleteResult.success) {
        console.log(`✅ Deleted: ${fileKey}`);
      } else {
        console.error(`❌ Failed to delete ${fileKey}:`, deleteResult.error);
      }
    }

    console.log('\n🎉 Basic S3 example completed successfully!');
  } catch (error) {
    console.error('❌ Example failed:', error);
  } finally {
    // Cleanup service
    await s3Service.destroy();
    console.log('🧹 S3 Service destroyed');
  }
}

// Run the example
if (require.main === module) {
  basicS3Example().catch(console.error);
}

export { basicS3Example };
