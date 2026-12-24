const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const fs = require('fs');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);
config.watchFolders = [monorepoRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Support NodeNext .js relative imports inside workspace TypeScript packages (@ev8nt/*)
const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Handle Expo monorepo serverRoot entry resolution during Gradle export:embed
  if (
    (moduleName === './index.ts' || moduleName === './index' || moduleName === './index.js') &&
    !fs.existsSync(path.resolve(path.dirname(context.originModulePath), 'index.ts'))
  ) {
    return { filePath: path.resolve(projectRoot, 'index.ts'), type: 'sourceFile' };
  }
  if (moduleName.endsWith('.js') && (moduleName.startsWith('./') || moduleName.startsWith('../'))) {
    const dir = path.dirname(context.originModulePath);
    const tsCandidate = path.resolve(dir, moduleName.replace(/\.js$/, '.ts'));
    const tsxCandidate = path.resolve(dir, moduleName.replace(/\.js$/, '.tsx'));
    if (fs.existsSync(tsCandidate)) {
      return { filePath: tsCandidate, type: 'sourceFile' };
    }
    if (fs.existsSync(tsxCandidate)) {
      return { filePath: tsxCandidate, type: 'sourceFile' };
    }
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
