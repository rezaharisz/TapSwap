// APP_ENV picks the build flavor: staging (default) or prod. It is set by the npm scripts
// (npm run android:setup:<staging|prod>, then npm run android).
//   staging -> com.rezadev.tapswapcoinbeta, "TapSwap Coin Beta", icon with a BETA badge
//   prod    -> com.rezadev.tapswapcoin,     "TapSwap Coin"
// Icons are rendered from src/assets/app-icons/logo-mark.js with `npm run icons`.
// Version and build number: version.json (npm run set-version).
// Release signing: STAG_/PROD_ keys in credentials/signing.properties if present, else the debug keystore.
const { version, buildNumber } = require('./version.json');

const APP_ENV = process.env.APP_ENV ?? 'staging';
const ICONS = './src/assets/app-icons';

const FLAVORS = {
  staging: {
    name: 'TapSwap Coin Beta',
    bundleId: 'com.rezadev.tapswapcoinbeta',
    scheme: 'tapswapcoinbeta',
    icon: `${ICONS}/icon-staging.png`,
    adaptiveIcon: `${ICONS}/adaptive-foreground-staging.png`,
  },
  prod: {
    name: 'TapSwap Coin',
    bundleId: 'com.rezadev.tapswapcoin',
    scheme: 'tapswapcoin',
    icon: `${ICONS}/icon-prod.png`,
    adaptiveIcon: `${ICONS}/adaptive-foreground-prod.png`,
  },
};

const flavor = FLAVORS[APP_ENV];
if (!flavor) {
  throw new Error(`Unknown APP_ENV "${APP_ENV}". Expected one of: ${Object.keys(FLAVORS).join(', ')}`);
}

const BRAND = '#4B32C3';

module.exports = {
  expo: {
    name: flavor.name,
    slug: 'tapswapcoin',
    scheme: flavor.scheme,
    version,
    orientation: 'portrait',
    icon: flavor.icon,
    userInterfaceStyle: 'light',
    ios: {
      supportsTablet: false,
      bundleIdentifier: flavor.bundleId,
      buildNumber: String(buildNumber),
    },
    android: {
      package: flavor.bundleId,
      versionCode: buildNumber,
      icon: flavor.icon,
      adaptiveIcon: {
        foregroundImage: flavor.adaptiveIcon,
        backgroundImage: `${ICONS}/adaptive-background.png`,
        backgroundColor: BRAND,
        monochromeImage: `${ICONS}/adaptive-monochrome.png`,
      },
      permissions: ['android.permission.CAMERA'],
      // From the Solana Mobile template: wallets must not be overlaid by other apps while signing.
      blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW'],
    },
    web: {
      favicon: `${ICONS}/favicon.png`,
    },
    plugins: [
      'expo-font',
      ['expo-camera', { cameraPermission: 'TapSwap Coin uses the camera to scan swap offer QR codes.' }],
      [
        'expo-splash-screen',
        { image: `${ICONS}/splash.png`, imageWidth: 180, resizeMode: 'contain', backgroundColor: BRAND },
      ],
      ['./plugins/withCmakeVersion', { version: '3.31.6' }],
      './plugins/withWindowBackground',
      [
        './plugins/withReleaseSigning',
        { propertiesFile: './credentials/signing.properties', prefix: APP_ENV === 'prod' ? 'PROD' : 'STAG' },
      ],
      ['expo-navigation-bar', { enforceContrast: false, style: 'light' }],
    ],
    extra: {
      appEnv: APP_ENV,
    },
  },
};
