const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const path = require('path');

/** @type {import('@react-native/metro-config').MetroConfig} */
const config = {
  resolver: {
    // Path aliases are handled by babel-plugin-module-resolver (babel.config.js).
    // Do not add extraNodeModules here — it breaks Metro's middleware chain in RN 0.76.
    sourceExts: ['ts', 'tsx', 'js', 'jsx', 'json'],
  },
  watchFolders: [path.resolve(__dirname, 'src')],
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
