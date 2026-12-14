const fs = require('fs');
const path = require('path');
const { ROOT } = require('./native-config');

const FILE = path.join(ROOT, 'version.json');
const USAGE = 'Usage: node scripts/change-version.js [version] [--build <number> | --bump]';

const fail = message => {
  console.error(`\n❌ ${message}\n${USAGE}\n`);
  process.exit(1);
};

const args = process.argv.slice(2);

const bumpIndex = args.indexOf('--bump');
const bump = bumpIndex !== -1;
if (bump) args.splice(bumpIndex, 1);

let newBuild;
const buildIndex = args.indexOf('--build');
if (bump && buildIndex !== -1) fail('Use either --build <number> or --bump, not both.');
if (buildIndex !== -1) {
  newBuild = args[buildIndex + 1];
  args.splice(buildIndex, 2);
  if (!/^\d+$/.test(newBuild ?? '')) fail('The build number must be a whole number (e.g. --build 12).');
  newBuild = Number(newBuild);
}

if (args.length > 1) fail(`Unexpected arguments: ${args.slice(1).join(' ')}`);
const newVersion = args[0];
if (newVersion !== undefined && !/^\d+\.\d+\.\d+$/.test(newVersion)) {
  fail(`"${newVersion}" is not a valid version. Use three numbers, e.g. 1.0.0.`);
}

const current = JSON.parse(fs.readFileSync(FILE, 'utf8'));
console.log(`\n📱 TapSwap Coin  (version.json)`);
console.log(`   version      : ${current.version}`);
console.log(`   build number : ${current.buildNumber}`);

if (bump) newBuild = current.buildNumber + 1;

if (newVersion === undefined && newBuild === undefined) {
  console.log('\nNothing to change. Pass a version and/or --build <number> / --bump.\n');
  process.exit(0);
}

const next = {
  ...current,
  ...(newVersion !== undefined && { version: newVersion }),
  ...(newBuild !== undefined && { buildNumber: newBuild }),
};
fs.writeFileSync(FILE, `${JSON.stringify(next, null, 2)}\n`);

console.log('\n✅ Changed:');
if (newVersion !== undefined) console.log(`   version      : ${current.version} → ${next.version}`);
if (newBuild !== undefined) console.log(`   build number : ${current.buildNumber} → ${next.buildNumber}`);
console.log('\nRun npm run android:setup:<staging|prod> again so the native project picks it up.\n');
