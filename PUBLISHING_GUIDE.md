# Publishing Guide for eGenomeai-libs

This guide explains how to publish both individual packages and the main library to npm.

## Overview

The `eGenomeai-libs` project is a monorepo that contains:
- **Individual packages**: `@egenomeai-libs/logger`, `@egenomeai-libs/cache`, `@egenomeai-libs/database`, `@egenomeai-libs/kafka`, `@egenomeai-libs/aws`
- **Main package**: `egenomeai-libs` (aggregates all individual packages)

## Quick Start

### Prerequisites

1. **Authenticate with npm**:
   ```bash
   npm login
   ```

2. **Ensure you're in the project root**:
   ```bash
   cd eGenomeai-libs
   ```

### Publishing Commands

#### 🚀 Publish Everything (Recommended)
```bash
npm run publish
```
This will:
1. Build and test all packages
2. Publish individual packages first
3. Update main package.json to use published versions
4. Publish the main package
5. Restore workspace dependencies

#### 🔍 Dry Run (Test Before Publishing)
```bash
npm run publish:dry-run
```
Test the entire publish process without actually publishing anything.

#### 📦 Publish Only Individual Packages
```bash
npm run publish:individual
```

#### 🏢 Publish Only Main Package
```bash
npm run publish:main-only
```

## Detailed Workflow

### 1. Individual Package Publishing

Each package is published independently with its own name:
- `@egenomeai-libs/logger@1.0.0`
- `@egenomeai-libs/cache@1.0.0`
- `@egenomeai-libs/database@1.0.0`
- `@egenomeai-libs/kafka@1.0.0`
- `@egenomeai-libs/aws@1.0.0`

### 2. Main Package Publishing

The main package (`egenomeai-libs`) automatically:
- Temporarily replaces `workspace:*` dependencies with actual versions
- Publishes to npm
- Restores the original workspace dependencies

## Usage After Publishing

### Install Individual Packages
```bash
# Install specific packages
npm install @egenomeai-libs/logger
npm install @egenomeai-libs/cache
npm install @egenomeai-libs/database
npm install @egenomeai-libs/kafka
npm install @egenomeai-libs/aws
```

### Install Main Package (All-in-One)
```bash
# Install everything
npm install egenomeai-libs
```

### Import Examples

#### Using Individual Packages
```typescript
import { Logger } from '@egenomeai-libs/logger';
import { CacheManager } from '@egenomeai-libs/cache';
import { DatabaseManager } from '@egenomeai-libs/database';
```

#### Using Main Package
```typescript
import { 
  Logger,
  CacheManager, 
  DatabaseManager,
  KafkaProducer,
  S3Service 
} from 'egenomeai-libs';

// Or use sub-imports
import { Logger } from 'egenomeai-libs/logger';
import { CacheManager } from 'egenomeai-libs/cache';
```

## Version Management

### Update All Versions
```bash
# Patch version (1.0.0 → 1.0.1)
npm run version:patch

# Minor version (1.0.0 → 1.1.0)
npm run version:minor

# Major version (1.0.0 → 2.0.0)
npm run version:major
```

### Manual Version Updates

If you need to update versions manually:

1. **Update individual package versions** in their respective `package.json` files
2. **Update main package version** in the root `package.json`
3. **The publish script automatically handles dependency versions**

## Troubleshooting

### Common Issues

#### 1. "EUNSUPPORTEDPROTOCOL" Error
This happens when trying to publish with `workspace:*` dependencies. Our publish script automatically fixes this.

#### 2. Authentication Issues
```bash
npm whoami  # Check if logged in
npm login   # Login to npm
```

#### 3. Package Already Published
Update version numbers before publishing:
```bash
npm run version:patch
```

#### 4. Build Failures
```bash
npm run clean      # Clean all builds
npm run build:all  # Rebuild everything
```

### Recovery

If publishing fails midway:
- The script automatically restores the original `package.json`
- Run `npm run publish:dry-run` to test before retrying
- Check individual package builds: `npm run build:packages`

## Scripts Reference

| Script | Description |
|--------|-------------|
| `npm run publish` | Full publish process (individual + main) |
| `npm run publish:dry-run` | Test publish without actually publishing |
| `npm run publish:individual` | Publish only individual packages |
| `npm run publish:main-only` | Publish only main package |
| `npm run build:all` | Build all packages |
| `npm run test:all` | Test all packages |
| `npm run clean` | Clean all build artifacts |

## Best Practices

1. **Always test first**: Use `npm run publish:dry-run` before publishing
2. **Version consistency**: Keep all packages at the same version for simplicity
3. **Test locally**: Run `npm run test:all` before publishing
4. **Clean builds**: Run `npm run clean && npm run build:all` for fresh builds
5. **Check authentication**: Ensure you're logged in with proper permissions

## Package Structure

```
eGenomeai-libs/
├── packages/
│   ├── logger/         → @egenomeai-libs/logger
│   ├── cache/          → @egenomeai-libs/cache
│   ├── database/       → @egenomeai-libs/database
│   ├── kafka/          → @egenomeai-libs/kafka
│   └── aws/            → @egenomeai-libs/aws
├── src/                → egenomeai-libs (main package)
└── scripts/
    └── publish.js      → Smart publish script
```

## Support

If you encounter issues:
1. Check this guide first
2. Run with `--dry-run` to debug
3. Verify npm authentication and permissions
4. Ensure all tests pass before publishing
