# eGenomeAI Kafka Library - Running Examples

This directory contains comprehensive running examples for the `@egenomeai-libs/kafka` library, demonstrating real-world usage with Docker-based Kafka infrastructure.

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│                 │    │                 │    │                 │
│   Producer      │───▶│   Kafka Broker  │───▶│   Consumer      │
│   Examples      │    │  (localhost:    │    │   Examples      │
│                 │    │   29092)        │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
          │                       │                       │
          │                       │                       │
          ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Schema         │    │  Schema         │    │  Message        │
│  Registry       │    │  Validation     │    │  Processing     │
│  (localhost:    │    │  & Compression  │    │  & Statistics   │
│   8081)         │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites

1. **Docker & Docker Compose** - Required for Kafka infrastructure
2. **Node.js 18+** - Required for running examples
3. **NPM** - For installing dependencies

### 1. Start Infrastructure

```bash
# From the setup directory
docker-compose up -d

# Verify services are running
docker-compose ps
```

Wait for all services to be ready (30-60 seconds). You should see:
- ✅ Kafka broker running on `localhost:29092`
- ✅ Schema Registry running on `http://localhost:8081`
- ✅ Kafka UI running on `http://localhost:8080`

### 2. Install Dependencies

```bash
# Install example dependencies
npm install
```

### 3. Run Complete Demo

```bash
# Run the comprehensive demo (recommended first run)
npm run demo

# Or run the full workflow step by step
npm run demo:full
```

## 📋 Available Examples

### 🔧 Example Scripts

| Script | Description | Command |
|--------|-------------|---------|
| **Schema Setup** | Register Avro schemas with Schema Registry | `npm run setup-schemas` |
| **Single Producer** | Send individual messages with validation | `npm run producer-single` |
| **Batch Producer** | Send multiple messages efficiently | `npm run producer-batch` |
| **Consumer** | Consume and process messages | `npm run consumer` |
| **Security Demo** | Demonstrate SASL and SSL/TLS security features | `npm run security-demo` |
| **Comprehensive Demo** | Complete end-to-end workflow | `npm run demo` |

### 📁 File Structure

```
setup/
├── package.json                    # Dependencies and scripts
├── docker-compose.yml             # Kafka infrastructure
├── examples/
│   ├── schemas/                   # Avro schema definitions
│   │   ├── user-event.avsc       # User event schema
│   │   ├── order-event.avsc      # Order event schema
│   │   └── product-event.avsc    # Product event schema
│   ├── 01-schema-setup.js        # Schema registration
│   ├── 02-producer-single.js     # Single message producer
│   ├── 03-producer-batch.js      # Batch message producer
│   ├── 04-consumer.js            # Message consumer
│   ├── 05-comprehensive-demo.js  # Complete demo workflow
│   └── 06-producer-security.js   # Security features demonstration
└── README.md                      # This file
```

## 🔐 Security Features

The eGenomeAI Kafka library includes comprehensive security features for production environments:

### 🛡️ Available Security Options

| Security Feature | Purpose | Support |
|------------------|---------|---------|
| **SASL PLAIN** | Username/password authentication | ✅ Full Support |
| **SASL SCRAM-SHA-256** | Secure salted authentication | ✅ Full Support |
| **SASL SCRAM-SHA-512** | Enhanced secure authentication | ✅ Full Support |
| **SASL OAUTHBEARER** | OAuth Bearer token authentication | ✅ Full Support |
| **SSL/TLS Encryption** | Data encryption in transit | ✅ Full Support |
| **mTLS Client Authentication** | Mutual TLS with client certificates | ✅ Full Support |
| **Schema Registry Auth** | API Key/Username authentication | ✅ Full Support |

### 🚀 Quick Security Examples

```typescript
// SASL PLAIN Authentication
const producer = await setupKafkaWithSaslPlain({
  brokers: ['secure-kafka.example.com:9093'],
  schemaRegistryUrl: 'https://schema-registry.example.com',
  clientId: 'secure-client',
  saslUsername: 'kafka-user',
  saslPassword: 'kafka-password',
});

// SASL SCRAM-SHA-256 (Recommended)
const producer = await setupKafkaWithSaslScram256({
  brokers: ['secure-kafka.example.com:9093'],
  schemaRegistryUrl: 'https://schema-registry.example.com',
  clientId: 'secure-client',
  saslUsername: 'secure-user',
  saslPassword: 'secure-password',
});

// SSL/TLS with Client Certificates
const producer = await setupKafkaWithSsl({
  brokers: ['ssl-kafka.example.com:9093'],
  schemaRegistryUrl: 'https://schema-registry.example.com',
  clientId: 'ssl-client',
  ssl: {
    rejectUnauthorized: true,
    ca: '/path/to/ca-cert.pem',
    cert: '/path/to/client-cert.pem',
    key: '/path/to/client-key.pem',
  },
});

// Maximum Security: SASL + SSL
const producer = await setupKafkaWithSaslAndSsl({
  brokers: ['ultra-secure-kafka.example.com:9093'],
  schemaRegistryUrl: 'https://schema-registry.example.com',
  clientId: 'ultra-secure-client',
  sasl: {
    mechanism: 'scram-sha-256',
    username: 'admin-user',
    password: 'super-secure-password',
  },
  ssl: {
    rejectUnauthorized: true,
    ca: '/path/to/ca-cert.pem',
    cert: '/path/to/client-cert.pem',
    key: '/path/to/client-key.pem',
  },
});
```

### 🌍 Environment-Based Security Configuration

```bash
# SASL Configuration
KAFKA_SASL_MECHANISM=scram-sha-256
KAFKA_SASL_USERNAME=kafka-user
KAFKA_SASL_PASSWORD=secure-password

# SSL Configuration
KAFKA_SSL_REJECT_UNAUTHORIZED=true
KAFKA_SSL_CA=/path/to/ca.pem
KAFKA_SSL_CERT=/path/to/cert.pem
KAFKA_SSL_KEY=/path/to/key.pem

# Schema Registry Security
SCHEMA_REGISTRY_USERNAME=registry-user
SCHEMA_REGISTRY_PASSWORD=registry-password
```

### 🔍 Security Demo

Run the comprehensive security demonstration:

```bash
npm run security-demo
```

This demonstrates:
- ✅ SASL authentication mechanisms
- ✅ SSL/TLS encryption configuration
- ✅ Certificate loading and validation
- ✅ Environment-based configuration
- ✅ Security best practices

## 🎯 Example Details

### 1. Schema Setup (`01-schema-setup.js`)

**Purpose**: Register Avro schemas with Confluent Schema Registry

**Features**:
- ✅ Automatic schema registration
- ✅ Schema validation and versioning
- ✅ Registry health checking
- ✅ Subject management

**Schemas**:
- `user-events-value` - User lifecycle events
- `order-events-value` - Order processing events  
- `product-events-value` - Product catalog events

**Run**:
```bash
npm run setup-schemas
```

**Output**:
```
🚀 Starting Schema Registry Setup
✅ Schema Registry is available at http://localhost:8081
📋 Registering schema for subject: user-events-value
✅ Schema registered successfully!
   - Subject: user-events-value
   - Schema ID: 1
   - Schema: UserEvent (com.egenome.events.user)
```

### 2. Single Message Producer (`02-producer-single.js`)

**Purpose**: Demonstrate individual message sending with schema validation

**Features**:
- ✅ Schema validation per message
- ✅ Snappy compression
- ✅ Delivery acknowledgment callbacks
- ✅ Health monitoring
- ✅ Performance statistics

**Event Types**:
- User events (create, update, login, logout)
- Order events (create, update, ship)
- Product events (create, update, inventory)

**Run**:
```bash
npm run producer-single
```

**Output**:
```
👤 Sending User Event...
✅ User event sent successfully!
   - Topic: user-events
   - Partition: 0
   - Offset: 42
   - Timestamp: 2024-01-15T10:30:45.123Z

📊 Producer Statistics:
   - Total messages sent: 3
   - Average send latency: 45ms
   - Send errors: 0
```

### 3. Batch Message Producer (`03-producer-batch.js`)

**Purpose**: Demonstrate high-throughput batch message sending

**Features**:
- ✅ Batch processing optimization
- ✅ Parallel topic sending
- ✅ Throughput monitoring
- ✅ Batch delivery acknowledgments
- ✅ Performance benchmarking

**Batch Configurations**:
- User events: 5 messages per batch
- Order events: 3 messages per batch
- Product events: 4 messages per batch
- Mixed parallel batches

**Run**:
```bash
npm run producer-batch
```

**Output**:
```
👥 Sending User Event Batch (5 messages)...
✅ User event batch sent successfully!
   - Topic: user-events
   - Messages: 5
   - Duration: 125ms
   - Throughput: 40 msgs/sec

🎭 Sending Mixed Event Batch...
✅ Mixed batch sending completed!
   - Total messages: 14
   - Total duration: 89ms
   - Overall throughput: 157 msgs/sec
```

### 4. Message Consumer (`04-consumer.js`)

**Purpose**: Consume and process messages with Schema Registry deserialization

**Features**:
- ✅ Automatic schema deserialization
- ✅ Multi-topic consumption
- ✅ Message processing statistics
- ✅ Graceful shutdown
- ✅ Error handling and recovery

**Processing**:
- Real-time message display
- Event-specific processing logic
- Running statistics
- Consumption rate monitoring

**Run**:
```bash
npm run consumer
```

**Output**:
```
📨 Message received from user-events:
   - Partition: 0
   - Offset: 42
   - Timestamp: 2024-01-15T10:30:45.123Z

👤 USER EVENT RECEIVED:
   - User ID: user-001
   - Event Type: USER_LOGIN
   - Email: user123@example.com

📊 CONSUMER STATISTICS:
   ┌─────────────────────────────────────┐
   │ Total Messages:              23 │
   │ User Events:                 12 │
   │ Order Events:                 6 │
   │ Product Events:               5 │
   │ Throughput:              4.2 msg/s │
   └─────────────────────────────────────┘
```

### 5. Comprehensive Demo (`05-comprehensive-demo.js`)

**Purpose**: Complete end-to-end workflow demonstration

**Workflow**:
1. 🔧 **Schema Setup** - Register all schemas
2. 📤 **Single Producer** - Send individual messages
3. 📦 **Batch Producer** - Send message batches
4. 📥 **Consumer Demo** - Process messages for 30 seconds

**Run**:
```bash
npm run demo
```

**Output**:
```
🚀 eGenomeAI Kafka Library - Comprehensive Demo
========================================

🎯 Key Features Demonstrated:
  • Mandatory schema validation using Confluent Schema Registry
  • Always-on Snappy compression for optimal performance
  • Delivery acknowledgment callbacks for reliable messaging
  • SOLID principles architecture with clean DI patterns

🔧 STEP 1: Setting up schemas...
✅ Step 1 completed successfully

📤 STEP 2: Running single message producer...
✅ Step 2 completed successfully

📦 STEP 3: Running batch message producer...
✅ Step 3 completed successfully

📥 STEP 4: Demonstrating message consumption...
✅ Step 4 completed successfully

🎉 eGenomeAI Kafka Library Demo Completed!
🏆 Overall Success Rate: 4/4 (100%)
```

## 🔍 Monitoring & Debugging

### Kafka UI (Recommended)

**URL**: http://localhost:8080

**Features**:
- 📊 Topic management and monitoring
- 📋 Message browsing and searching
- 🔍 Consumer group monitoring
- ⚙️ Cluster configuration view

### Schema Registry API

**URL**: http://localhost:8081

**Useful Endpoints**:
```bash
# List all subjects
curl http://localhost:8081/subjects

# Get schema for subject
curl http://localhost:8081/subjects/user-events-value/versions/latest

# Get all schemas
curl http://localhost:8081/schemas
```

### Producer Health Monitoring

Each producer example includes health checks and statistics:

```javascript
// Check producer health
const health = await producer.getHealth();
console.log('Healthy:', health.isHealthy);

// Get performance statistics
const stats = producer.getStats();
console.log('Messages sent:', stats.totalMessagesSent);
console.log('Average latency:', stats.averageSendLatency);
```

## 🛠️ Development & Customization

### Adding New Event Types

1. **Create Schema**: Add new `.avsc` file in `examples/schemas/`
2. **Register Schema**: Update `01-schema-setup.js` with new subject
3. **Add Producer Logic**: Create message generation function
4. **Add Consumer Logic**: Add processing logic for new event type

### Performance Tuning

**Producer Optimization**:
```javascript
const producer = await createKafkaProducer({
  brokers: ['localhost:29092'],
  clientId: 'high-performance-producer',
  schemaRegistryUrl: 'http://localhost:8081',
  maxWaitTime: 50,        // Lower for higher throughput
  requestTimeout: 30000,  // Higher for reliability
  compression: 'snappy',  // Always enabled
  retry: {
    retries: 5,
    maxRetryTime: 30000
  }
});
```

**Consumer Optimization**:
```javascript
const consumer = kafka.consumer({
  groupId: 'high-performance-group',
  sessionTimeout: 30000,
  maxWaitTimeInMs: 5000,  // Batch processing interval
  heartbeatInterval: 3000
});
```

### Environment Configuration

**Development**:
```bash
# Use external Docker ports
KAFKA_BROKERS=localhost:29092
SCHEMA_REGISTRY_URL=http://localhost:8081
```

**Production**:
```bash
# Use internal cluster addresses
KAFKA_BROKERS=kafka-1:9092,kafka-2:9092,kafka-3:9092
SCHEMA_REGISTRY_URL=https://schema-registry.prod.com
SCHEMA_REGISTRY_USERNAME=prod-user
SCHEMA_REGISTRY_PASSWORD=prod-secret
```

## 🚨 Troubleshooting

### Common Issues

**1. Schema Registry Connection Failed**
```bash
# Check if Schema Registry is running
curl http://localhost:8081/subjects

# Restart if needed
docker-compose restart schema-registry
```

**2. Kafka Connection Timeout**
```bash
# Check Kafka broker
docker-compose logs kafka

# Verify port mapping
docker-compose ps kafka
```

**3. Consumer Group Issues**
```bash
# Reset consumer group (if needed)
docker exec kafka kafka-consumer-groups --bootstrap-server localhost:9092 --group egenome-consumer-group --reset-offsets --to-earliest --all-topics --execute
```

**4. Schema Compatibility Errors**
```bash
# Check schema compatibility
curl -X POST -H "Content-Type: application/vnd.schemaregistry.v1+json" \
  --data '{"schema": "{...}"}' \
  http://localhost:8081/compatibility/subjects/user-events-value/versions/latest
```

### Debug Mode

Enable debug logging:
```bash
# Run with debug output
DEBUG=* npm run producer-single

# Or with specific debugging
LOG_LEVEL=debug npm run consumer
```

## 📚 Integration Examples

### Express.js Integration

```javascript
import express from 'express';
import { createKafkaProducer } from '@egenomeai-libs/kafka';

const app = express();
const producer = await createKafkaProducer({
  brokers: ['localhost:29092'],
  clientId: 'web-api',
  schemaRegistryUrl: 'http://localhost:8081'
});

app.post('/api/events/user', async (req, res) => {
  try {
    await producer.sendMessage('user-events', {
      subject: 'user-events-value',
      value: req.body,
      key: req.body.userId
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

### Dependency Injection

```javascript
import { container, KAFKA_TYPES } from '@egenomeai-libs/kafka';
import { injectable, inject } from 'inversify';

@injectable()
class EventService {
  constructor(
    @inject(KAFKA_TYPES.IKafkaProducer) private producer: IKafkaProducer
  ) {}
  
  async publishUserEvent(userId: string, eventType: string, data: any) {
    return this.producer.sendMessage('user-events', {
      subject: 'user-events-value',
      value: { userId, eventType, ...data, timestamp: Date.now() },
      key: userId
    });
  }
}
```

## 🎯 Next Steps

1. **Explore Library Features**: Review the main library documentation
2. **Production Setup**: Configure SSL/TLS and SASL authentication
3. **Monitoring**: Integrate with your monitoring stack
4. **Schema Evolution**: Plan for schema versioning and compatibility
5. **Performance Testing**: Benchmark with your expected load

## 🤝 Contributing

Found an issue or have an improvement? Please check the main repository's contributing guidelines.

---

Made with ❤️ by the eGenome AI Team
