# ContainerModule Usage for Distributed Systems

This document explains how to use the ContainerModule exports from eGenomeAI-Libs for easy dependency injection setup in distributed systems.

## Overview

Each package now exports a pre-configured `ContainerModule` that contains all the bindings needed for that package to work in distributed systems. This allows for simple, clean dependency injection setup without needing to configure individual bindings.

## Available Modules

### Logger Module
```typescript
import { loggerContainerModule, LOGGER_TYPES } from 'egenomeai-libs';
// Includes: ILogger, ILoggerFactory, ConsoleTransport, WinstonTransport, ErrorProcessor
```

### Kafka Module  
```typescript
import { kafkaContainerModule, KafkaTypes } from 'egenomeai-libs';
// Includes: IKafkaProducer, IKafkaProducerFactory, ISchemaRegistryService, KafkaLogger
```

### Cache Module
```typescript
import { cacheContainerModule, CacheTypes } from 'egenomeai-libs';
// Includes: ICacheService, IStoreFactory, ConfigManager, Logger
```

### AWS Module
```typescript
import { awsContainerModule, AwsTypes } from 'egenomeai-libs';
// Includes: IAwsWrapper, IServiceRegistry, IS3Service, S3ServiceFactory
```

## Usage Patterns

### 1. Simple Microservice Setup
```typescript
import { Container } from 'inversify';
import { loggerContainerModule, cacheContainerModule, LOGGER_TYPES, CacheTypes } from 'egenomeai-libs';

const container = new Container({ defaultScope: 'Singleton' });

// Load only the modules you need
container.load(loggerContainerModule);
container.load(cacheContainerModule);

// Use the services
const logger = container.get(LOGGER_TYPES.ILogger);
const cache = container.get(CacheTypes.ICacheService);
```

### 2. Full-Stack Service
```typescript
import { Container } from 'inversify';
import { 
  loggerModule, 
  kafkaModule, 
  cacheModule, 
  awsModule,
  LOGGER_TYPES,
  KafkaTypes,
  CacheTypes,
  AwsTypes
} from 'egenomeai-libs';

const container = new Container({ defaultScope: 'Singleton' });

// Load all modules
container.load(loggerModule, kafkaModule, cacheModule, awsModule);

// All services are now available
const logger = container.get(LOGGER_TYPES.ILogger);
const kafka = container.get(KafkaTypes.IKafkaProducer);
const cache = container.get(CacheTypes.ICacheService);
const aws = container.get(AwsTypes.IAwsWrapper);
```

### 3. Conditional Module Loading
```typescript
const container = new Container({ defaultScope: 'Singleton' });

// Always load logger
container.load(loggerModule);

// Conditionally load other modules based on environment
if (process.env.ENABLE_KAFKA === 'true') {
  container.load(kafkaModule);
}

if (process.env.ENABLE_CACHE === 'true') {
  container.load(cacheModule);
}

if (process.env.ENABLE_AWS === 'true') {
  container.load(awsModule);
}
```

### 4. Testing Setup
```typescript
const testContainer = new Container({ defaultScope: 'Singleton' });

// Load only essential modules for testing
testContainer.load(loggerModule);

// Override with test implementations
testContainer.rebind(CacheTypes.ICacheService).to(MockCacheService);
```

## Benefits

✅ **Simple Setup**: Just `container.load(module)` to get all bindings
✅ **All Bindings Intact**: No need to configure individual services
✅ **Perfect for Microservices**: Load only what you need
✅ **Distributed Systems Ready**: Easy to compose services
✅ **Type Safe**: Full TypeScript support with proper typing
✅ **No Over-Engineering**: Simple, focused modules

## Migration from Individual Bindings

**Before:**
```typescript
container.load(loggerBindings, transportBindings, serviceBindings);
```

**After:**
```typescript
container.load(loggerModule);
```

The modules are simply pre-configured combinations of the individual bindings, so you get the same functionality with less setup code.

## Examples

See `examples/distributed-system-modules.ts` for complete working examples of all usage patterns.
