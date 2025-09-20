#!/usr/bin/env node

/**
 * Publish script for eGenomeai-libs
 * 
 * This script:
 * 1. Publishes all individual packages first
 * 2. Updates main package.json to replace workspace:* with actual versions
 * 3. Publishes the main package
 * 4. Restores the original package.json with workspace:* dependencies
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const MAIN_PACKAGE_JSON = path.join(__dirname, '..', 'package.json');
const PACKAGES_DIR = path.join(__dirname, '..', 'packages');

/**
 * Execute command and log output
 */
function exec(command, options = {}) {
  console.log(`\n🔧 Executing: ${command}`);
  try {
    const result = execSync(command, { 
      stdio: 'inherit', 
      cwd: options.cwd || process.cwd(),
      ...options 
    });
    return result;
  } catch (error) {
    console.error(`❌ Failed to execute: ${command}`);
    throw error;
  }
}

/**
 * Get package directories
 */
function getPackageDirectories() {
  return fs.readdirSync(PACKAGES_DIR).filter(dir => {
    const packagePath = path.join(PACKAGES_DIR, dir);
    return fs.statSync(packagePath).isDirectory() && 
           fs.existsSync(path.join(packagePath, 'package.json'));
  });
}

/**
 * Get package info
 */
function getPackageInfo(packageDir) {
  const packagePath = path.join(PACKAGES_DIR, packageDir, 'package.json');
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  return {
    name: packageJson.name,
    version: packageJson.version,
    path: packagePath,
    dir: path.join(PACKAGES_DIR, packageDir)
  };
}

/**
 * Backup and read main package.json
 */
function backupMainPackageJson() {
  const content = fs.readFileSync(MAIN_PACKAGE_JSON, 'utf8');
  fs.writeFileSync(MAIN_PACKAGE_JSON + '.backup', content);
  return JSON.parse(content);
}

/**
 * Restore main package.json from backup
 */
function restoreMainPackageJson() {
  if (fs.existsSync(MAIN_PACKAGE_JSON + '.backup')) {
    fs.copyFileSync(MAIN_PACKAGE_JSON + '.backup', MAIN_PACKAGE_JSON);
    fs.unlinkSync(MAIN_PACKAGE_JSON + '.backup');
    console.log('✅ Restored original package.json with workspace dependencies');
  }
}

/**
 * Update main package.json to use actual versions instead of workspace:*
 */
function updateMainPackageJson(packages) {
  const packageJson = JSON.parse(fs.readFileSync(MAIN_PACKAGE_JSON, 'utf8'));
  let hasChanges = false;
  
  // Replace workspace:* dependencies with actual versions
  if (packageJson.dependencies) {
    for (const pkg of packages) {
      const currentDep = packageJson.dependencies[pkg.name];
      if (currentDep === 'workspace:*') {
        packageJson.dependencies[pkg.name] = `^${pkg.version}`;
        console.log(`📦 Updated ${pkg.name}: workspace:* → ^${pkg.version}`);
        hasChanges = true;
      } else if (currentDep && currentDep.startsWith('^') && currentDep !== `^${pkg.version}`) {
        // Update version if it's already a caret version but different
        packageJson.dependencies[pkg.name] = `^${pkg.version}`;
        console.log(`📦 Updated ${pkg.name}: ${currentDep} → ^${pkg.version}`);
        hasChanges = true;
      } else if (currentDep && currentDep !== 'workspace:*' && currentDep !== `^${pkg.version}`) {
        // This package already has a specific version, skip it
        console.log(`ℹ️  Skipping ${pkg.name}: already has version ${currentDep}`);
      }
    }
  }
  
  if (hasChanges) {
    fs.writeFileSync(MAIN_PACKAGE_JSON, JSON.stringify(packageJson, null, 2));
    console.log('✅ Updated main package.json with actual versions');
  } else {
    console.log('ℹ️  No workspace dependencies to update in main package.json');
  }
}

/**
 * Check if user is logged in to npm
 */
function checkNpmLogin() {
  try {
    exec('npm whoami', { stdio: 'pipe' });
    console.log('✅ NPM authentication verified');
  } catch (error) {
    console.error('❌ Not logged in to npm. Please run: npm login');
    process.exit(1);
  }
}

/**
 * Build all packages
 */
function buildAllPackages() {
  console.log('\n🔨 Building all packages...');
  exec('npm run build:packages');
  console.log('✅ All packages built successfully');
}

/**
 * Publish individual package
 */
function publishPackage(pkg, dryRun = false) {
  console.log(`\n📦 Publishing ${pkg.name}@${pkg.version}...`);
  
  const publishCmd = dryRun 
    ? 'npm publish --access public --dry-run'
    : 'npm publish --access public';
    
  exec(publishCmd, { cwd: pkg.dir });
  
  if (!dryRun) {
    console.log(`✅ Successfully published ${pkg.name}@${pkg.version}`);
  }
}

/**
 * Publish main package
 */
function publishMainPackage(dryRun = false) {
  console.log('\n📦 Publishing main package...');
  
  if (dryRun) {
    console.log('🔍 Skipping main package build in dry-run mode');
    console.log('✅ Main package would be published successfully');
    return;
  }
  
  exec('npm run build:main');
  
  const publishCmd = 'npm publish --access public';
  exec(publishCmd);
  
  console.log('✅ Successfully published main package');
}

/**
 * Main publish function
 */
async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const skipIndividual = args.includes('--skip-individual');
  const onlyMain = args.includes('--only-main');
  
  console.log('🚀 Starting eGenomeai-libs publish process...');
  
  if (dryRun) {
    console.log('🔍 DRY RUN MODE - No actual publishing will occur');
  }
  
  let backupCreated = false;
  
  try {
    // Check npm authentication (skip for dry run)
    if (!dryRun) {
      checkNpmLogin();
    } else {
      console.log('ℹ️  Skipping npm authentication check for dry run');
    }
    
    // Get all package info
    const packageDirs = getPackageDirectories();
    const packages = packageDirs.map(getPackageInfo);
    
    console.log(`\n📋 Found ${packages.length} packages:`);
    packages.forEach(pkg => console.log(`  • ${pkg.name}@${pkg.version}`));
    
    if (!onlyMain) {
      // Build all packages (only if not dry run or specifically requested)
      if (!dryRun || !skipIndividual) {
        buildAllPackages();
      }
      
      if (!skipIndividual) {
        // Publish individual packages
        console.log('\n📦 Publishing individual packages...');
        for (const pkg of packages) {
          publishPackage(pkg, dryRun);
        }
        console.log('✅ All individual packages published');
      }
    }
    
    // Only backup and modify package.json if we're actually publishing main package
    if (!dryRun || onlyMain) {
      // Backup original package.json
      backupMainPackageJson();
      backupCreated = true;
      
      // Update main package.json
      updateMainPackageJson(packages);
    }
    
    // Publish main package
    publishMainPackage(dryRun);
    
    console.log('\n🎉 All packages published successfully!');
    console.log('\n📚 Your packages are now available:');
    packages.forEach(pkg => {
      console.log(`  • npm install ${pkg.name}`);
    });
    console.log(`  • npm install egenomeai-libs (main package)`);
    
  } catch (error) {
    console.error('\n❌ Publish failed:', error.message);
    console.error('Stack trace:', error.stack);
    
    process.exit(1);
  } finally {
    // Always restore original package.json if backup was created
    if (backupCreated) {
      restoreMainPackageJson();
    }
  }
}

// Handle cleanup on process termination
process.on('SIGINT', () => {
  console.log('\n⚠️  Process interrupted. Cleaning up...');
  restoreMainPackageJson();
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('\n⚠️  Process terminated. Cleaning up...');
  restoreMainPackageJson();
  process.exit(1);
});

if (require.main === module) {
  main();
}

module.exports = { main };