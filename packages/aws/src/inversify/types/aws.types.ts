/**
 * @file AWS DI Types
 * Dependency injection type symbols for AWS package
 * Following the categorized type organization pattern
 */

/**
 * Core AWS wrapper types for dependency injection
 */
export const AWS_TYPES = {
  IAwsWrapper: Symbol.for('IAwsWrapper'),
  AwsWrapper: Symbol.for('AwsWrapper'),
  IServiceRegistry: Symbol.for('IServiceRegistry'),
  ServiceRegistry: Symbol.for('ServiceRegistry'),
} as const;

/**
 * AWS service types for dependency injection
 */
export const SERVICE_TYPES = {
  IS3Service: Symbol.for('IS3Service'),
  S3Service: Symbol.for('S3Service'),
  IDynamoDBService: Symbol.for('IDynamoDBService'),
  DynamoDBService: Symbol.for('DynamoDBService'),
  ISQSService: Symbol.for('ISQSService'),
  SQSService: Symbol.for('SQSService'),
  ISNSService: Symbol.for('ISNSService'),
  SNSService: Symbol.for('SNSService'),
  ILambdaService: Symbol.for('ILambdaService'),
  LambdaService: Symbol.for('LambdaService'),
  ICognitoService: Symbol.for('ICognitoService'),
  CognitoService: Symbol.for('CognitoService'),
} as const;

/**
 * Factory types for dependency injection
 */
export const FACTORY_TYPES = {
  IS3ServiceFactory: Symbol.for('IS3ServiceFactory'),
  S3ServiceFactory: Symbol.for('S3ServiceFactory'),
  IDynamoDBServiceFactory: Symbol.for('IDynamoDBServiceFactory'),
  DynamoDBServiceFactory: Symbol.for('DynamoDBServiceFactory'),
} as const;

/**
 * Configuration types for dependency injection
 */
export const CONFIG_TYPES = {
  IAwsWrapperConfig: Symbol.for('IAwsWrapperConfig'),
  AwsWrapperConfig: Symbol.for('AwsWrapperConfig'),
  IS3ServiceConfig: Symbol.for('IS3ServiceConfig'),
  S3ServiceConfig: Symbol.for('S3ServiceConfig'),
  IConfigValidator: Symbol.for('IConfigValidator'),
  ConfigValidator: Symbol.for('ConfigValidator'),
} as const;

/**
 * Utility types for dependency injection
 */
export const UTILITY_TYPES = {
  IAwsConfigHelper: Symbol.for('IAwsConfigHelper'),
  AwsConfigHelper: Symbol.for('AwsConfigHelper'),
  IValidationHelper: Symbol.for('IValidationHelper'),
  ValidationHelper: Symbol.for('ValidationHelper'),
} as const;
