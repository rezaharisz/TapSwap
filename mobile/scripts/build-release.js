const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, expoEnv, readConfig, requireSetup } = require('./native-config');

const [output = 'apk'] = process.argv.slice(2);
if (!['apk', 'aab'].includes(output)) {
  console.error('Usage: node scripts/build-release.js [apk|aab]');
  process.exit(1);
}

let selection;
try {
  selection = requireSetup(readConfig(), 'android');
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const androidDir = path.join(ROOT, 'android');
if (!fs.existsSync(androidDir)) {
  console.error(`No android/ folder. Run npm run android:setup:${selection.env} first.`);
  process.exit(1);
}

const signed = fs.existsSync(path.join(ROOT, 'credentials', 'signing.properties'));
console.log(
  `Building TapSwap Coin ${selection.env.toUpperCase()} release ${output.toUpperCase()} ` +
    `(${signed ? 'release key' : 'debug keystore'})...`,
);
const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
const gradleArgs =
  output === 'apk'
    ? ['assembleRelease', '-PreactNativeArchitectures=armeabi-v7a,arm64-v8a']
    : ['bundleRelease'];
const result = spawnSync(gradlew, gradleArgs, {
  cwd: androidDir,
  env: expoEnv(selection.env),
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
if (result.status !== 0) process.exit(result.status ?? 1);

const built =
  output === 'apk'
    ? path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk')
    : path.join(androidDir, 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab');
const { version, buildNumber } = require(path.join(ROOT, 'version.json'));
const outDir = path.join(ROOT, 'dist');
fs.mkdirSync(outDir, { recursive: true });
const base = selection.env === 'prod' ? 'TapSwapCoin' : 'TapSwapCoin-beta';
const out = path.join(outDir, `${base}-${version}-${buildNumber}.${output}`);
fs.copyFileSync(built, out);
console.log(`\nRelease ${output.toUpperCase()}: ${out} (${(fs.statSync(out).size / 1024 / 1024).toFixed(1)} MB)`);
if (output === 'apk') console.log('Install on a connected phone: adb install -r "' + out + '"');
