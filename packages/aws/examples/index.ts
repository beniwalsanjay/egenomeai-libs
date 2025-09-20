/**
 * AWS Package Examples Index
 * 
 * This file exports all example functions for easy import and usage
 */

export { basicS3Example } from './basic-s3-usage';
export { dependencyInjectionExample, advancedDIPatterns } from './dependency-injection-usage';
export { errorHandlingExample, testErrorScenarios } from './error-handling';

// Main demo runner
export async function runAllExamples() {
  console.log('🚀 Running All AWS Package Examples...\n');
  
  const { basicS3Example } = await import('./basic-s3-usage');
  const { dependencyInjectionExample, advancedDIPatterns } = await import('./dependency-injection-usage');
  const { errorHandlingExample, testErrorScenarios } = await import('./error-handling');
  
  try {
    console.log('1️⃣  Basic S3 Usage Example');
    console.log('='.repeat(50));
    await basicS3Example();
    
    console.log('\n\n2️⃣  Dependency Injection Example');
    console.log('='.repeat(50));
    await dependencyInjectionExample();
    
    console.log('\n\n3️⃣  Advanced DI Patterns Example');
    console.log('='.repeat(50));
    await advancedDIPatterns();
    
    console.log('\n\n4️⃣  Error Handling Example');
    console.log('='.repeat(50));
    await errorHandlingExample();
    
    console.log('\n\n5️⃣  Error Scenarios Testing');
    console.log('='.repeat(50));
    await testErrorScenarios();
    
    console.log('\n🎉 All examples completed successfully!');
  } catch (error) {
    console.error('❌ Examples failed:', error);
    process.exit(1);
  }
}

// Run all examples if this file is executed directly
if (require.main === module) {
  runAllExamples().catch((error) => {
    console.error('Failed to run examples:', error);
    process.exit(1);
  });
}
