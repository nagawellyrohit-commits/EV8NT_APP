const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Persists android:usesCleartextTraffic="true" ONLY for non-production development builds
 * (local USB adb reverse / Wi-Fi LAN / emulator HTTP testing).
 * Production builds (EV8NT_PROD_BUILD=true) strictly enforce HTTPS.
 */
module.exports = function withDevCleartext(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app) {
      if (process.env.EV8NT_PROD_BUILD === 'true') {
        delete app.$['android:usesCleartextTraffic'];
      } else {
        app.$['android:usesCleartextTraffic'] = 'true';
      }
    }
    return cfg;
  });
};
