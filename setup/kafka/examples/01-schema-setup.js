#!/usr/bin/env node

/**
 * @file Schema Setup Example
 * This script registers Avro schemas with the Confluent Schema Registry.
 * Run this before producing messages to ensure schemas are available.
 */

import { SchemaRegistry } from '@kafkajs/confluent-schema-registry';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Schema Registry configuration
const SCHEMA_REGISTRY_URL = 'http://localhost:8081';

// Subject names for our schemas (using underscores - Schema Registry compatible)
const SUBJECTS = {
  USER_EVENT: 'user_events_value',
  ORDER_EVENT: 'order_events_value', 
  PRODUCT_EVENT: 'product_events_value'
};

// Initialize Schema Registry client
const registry = new SchemaRegistry({
  host: SCHEMA_REGISTRY_URL,
  clientId: 'egenome-schema-setup'
});

/**
 * Register a schema with the Schema Registry using REST API
 */
async function registerSchema(subject, schemaPath) {
  try {
    console.log(`📋 Registering schema for subject: ${subject}`);
    
    // Read schema file
    const schemaContent = readFileSync(schemaPath, 'utf8');
    const schema = JSON.parse(schemaContent);
    
    // Register schema using REST API
    const payload = {
      schema: JSON.stringify(schema),
      schemaType: 'AVRO'
    };
    
    const response = await fetch(`${SCHEMA_REGISTRY_URL}/subjects/${subject}/versions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/vnd.schemaregistry.v1+json',
      },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }
    
    const result = await response.json();
    const id = result.id;
    
    console.log(`✅ Schema registered successfully!`);
    console.log(`   - Subject: ${subject}`);
    console.log(`   - Schema ID: ${id}`);
    console.log(`   - Schema: ${schema.name} (${schema.namespace})`);
    
    return { id, subject, schema };
  } catch (error) {
    console.error(`❌ Failed to register schema for ${subject}:`, error.message);
    throw error;
  }
}

/**
 * Check if Schema Registry is available
 */
async function checkSchemaRegistry() {
  try {
    console.log(`🔍 Checking Schema Registry at ${SCHEMA_REGISTRY_URL}...`);
    
    // Try to get subjects (this will fail if registry is not available)
    await fetch(`${SCHEMA_REGISTRY_URL}/subjects`);
    
    console.log(`✅ Schema Registry is available at ${SCHEMA_REGISTRY_URL}`);
    return true;
  } catch (error) {
    console.error(`❌ Schema Registry is not available at ${SCHEMA_REGISTRY_URL}`);
    console.error(`   Make sure docker-compose is running: docker-compose up -d`);
    throw new Error('Schema Registry unavailable');
  }
}

/**
 * List existing schemas
 */
async function listExistingSchemas() {
  try {
    console.log(`\n📚 Listing existing schemas...`);
    
    const response = await fetch(`${SCHEMA_REGISTRY_URL}/subjects`);
    const subjects = await response.json();
    
    if (subjects.length === 0) {
      console.log(`   No schemas found in registry`);
      return;
    }
    
    console.log(`   Found ${subjects.length} existing subjects:`);
    for (const subject of subjects) {
      try {
        const versionsResponse = await fetch(`${SCHEMA_REGISTRY_URL}/subjects/${subject}/versions`);
        const versions = await versionsResponse.json();
        console.log(`   - ${subject} (${versions.length} version${versions.length > 1 ? 's' : ''})`);
      } catch (error) {
        console.log(`   - ${subject} (version info unavailable)`);
      }
    }
  } catch (error) {
    console.warn(`⚠️  Could not list existing schemas:`, error.message);
  }
}

/**
 * Main setup function
 */
async function setupSchemas() {
  console.log(`🚀 Starting Schema Registry Setup`);
  console.log(`================================================`);
  
  try {
    // Check Schema Registry availability
    await checkSchemaRegistry();
    
    // List existing schemas
    await listExistingSchemas();
    
    console.log(`\n🔧 Registering new schemas...`);
    
    // Register schemas
    const schemasDir = join(__dirname, 'schemas');
    const registeredSchemas = [];
    
    // User Event Schema
    const userSchema = await registerSchema(
      SUBJECTS.USER_EVENT,
      join(schemasDir, 'user-event.avsc')
    );
    registeredSchemas.push(userSchema);
    
    console.log('');
    
    // Order Event Schema
    const orderSchema = await registerSchema(
      SUBJECTS.ORDER_EVENT,
      join(schemasDir, 'order-event.avsc')
    );
    registeredSchemas.push(orderSchema);
    
    console.log('');
    
    // Product Event Schema
    const productSchema = await registerSchema(
      SUBJECTS.PRODUCT_EVENT,
      join(schemasDir, 'product-event.avsc')
    );
    registeredSchemas.push(productSchema);
    
    console.log(`\n🎉 Schema setup completed successfully!`);
    console.log(`================================================`);
    console.log(`📊 Summary:`);
    console.log(`   - Schemas registered: ${registeredSchemas.length}`);
    console.log(`   - Schema Registry: ${SCHEMA_REGISTRY_URL}`);
    console.log(`   - Kafka UI: http://localhost:8080`);
    
    console.log(`\n📋 Registered subjects:`);
    registeredSchemas.forEach(({ subject, id, schema }) => {
      console.log(`   - ${subject} (ID: ${id}) - ${schema.name}`);
    });
    
    console.log(`\n🚀 Ready to produce messages! Run:`);
    console.log(`   npm run producer-single`);
    console.log(`   npm run producer-batch`);
    
  } catch (error) {
    console.error(`\n💥 Schema setup failed:`, error.message);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  setupSchemas();
}

export { setupSchemas, SUBJECTS, SCHEMA_REGISTRY_URL };
