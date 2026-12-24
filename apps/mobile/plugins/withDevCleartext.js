const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Persists android:usesCleartextTraffic="true" across expo prebuild runs
 * so local development HTTP servers (10.0.2.2:4000 / LAN Wi-Fi) stay reachable.
 * Production builds should point to HTTPS endpoints and remove this flag.
 */
module.exports = function withDevCleartext(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app) {
      app.$['android:usesCleartextTraffic'] = 'true';
    }
    return cfg;
  });
};
