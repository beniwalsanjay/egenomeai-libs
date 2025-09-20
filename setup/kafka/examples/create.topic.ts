import { Kafka } from 'kafkajs';

const kafka = new Kafka({
  clientId: 'topic-creator',
  brokers: ['localhost:29092']
});

const admin = kafka.admin();

console.log('🔧 Creating Kafka topics...');

const topics = [
  { topic: 'user_events', numPartitions: 3, replicationFactor: 1 },
  { topic: 'order_events', numPartitions: 3, replicationFactor: 1 },
  { topic: 'product_events', numPartitions: 3, replicationFactor: 1 }
];

try {
  await admin.connect();
  await admin.createTopics({ topics }).catch((error) => {
    console.log('Topics might already exist or error:', error.message);
  });
  console.log('✅ Topics created successfully!');
  const topicList = await admin.listTopics();
  console.log('📋 Available topics:', topicList);
} catch (error) {
  console.log('Topics might already exist or error:', error.message);
} finally {
  await admin.disconnect();
}