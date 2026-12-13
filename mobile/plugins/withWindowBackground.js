const { AndroidConfig, withAndroidStyles } = require('expo/config-plugins');

module.exports = (config, { color = '@color/splashscreen_background' } = {}) =>
  withAndroidStyles(config, cfg => {
    cfg.modResults = AndroidConfig.Styles.assignStylesValue(cfg.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'android:windowBackground',
      value: color,
    });
    return cfg;
  });
