const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// withReleaseSigning';

module.exports = function withReleaseSigning(config, { propertiesFile, prefix }) {
  return withAppBuildGradle(config, cfg => {
    let contents = cfg.modResults.contents;
    if (contents.includes(MARKER)) return cfg;

    contents = contents.replace(
      /^def jscFlavor.*$/m,
      match =>
        [
          match,
          '',
          MARKER,
          `def releaseSigningFile = new File(projectRoot, ${JSON.stringify(propertiesFile)})`,
          'def releaseSigning = new Properties()',
          'if (releaseSigningFile.exists()) {',
          '    releaseSigningFile.withInputStream { releaseSigning.load(it) }',
          '}',
        ].join('\n'),
    );

    contents = contents.replace(
      /(signingConfigs \{\n)/,
      [
        '$1',
        '        release {\n',
        '            if (releaseSigningFile.exists()) {\n',
        `                storeFile new File(releaseSigningFile.parentFile, releaseSigning['${prefix}_STORE_FILE'])\n`,
        `                storePassword releaseSigning['${prefix}_STORE_PASSWORD']\n`,
        `                keyAlias releaseSigning['${prefix}_KEY_ALIAS']\n`,
        `                keyPassword releaseSigning['${prefix}_KEY_PASSWORD']\n`,
        '            }\n',
        '        }\n',
      ].join(''),
    );

    const releaseDebugSigning = /(release \{\s*\n(?:\s*\/\/.*\n)*\s*)signingConfig signingConfigs\.debug/;
    if (!releaseDebugSigning.test(contents)) {
      throw new Error('withReleaseSigning: release signingConfig not found in app/build.gradle');
    }
    contents = contents.replace(
      releaseDebugSigning,
      '$1signingConfig releaseSigningFile.exists() ? signingConfigs.release : signingConfigs.debug',
    );

    cfg.modResults.contents = contents;
    return cfg;
  });
};
