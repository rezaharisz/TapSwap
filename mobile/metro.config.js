// Expo's default Metro config.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// From the Solana Mobile template: cache transforms per project. The machine-wide Metro cache can
// serve stale transforms from another project that uses the same packages.
config.cacheStores = ({ FileStore }) => [
  new FileStore({ root: path.join(__dirname, 'node_modules', '.cache', 'metro') }),
];

module.exports = config;
