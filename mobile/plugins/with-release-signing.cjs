const { withAppBuildGradle } = require('expo/config-plugins');

// EAS injects its managed signing config during the production build.
// Without it a local release must stay unsigned, never use debug credentials.
module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, mod => {
    const build = mod.modResults;
    if (build.language !== 'groovy') throw new Error('Check the Android release signing configuration');
    const marker = /buildTypes\s*\{[\s\S]*?\brelease\s*\{/;
    if (!marker.test(build.contents)) throw new Error('Android release build type missing');
    build.contents = build.contents.replace(
      /(buildTypes\s*\{[\s\S]*?\brelease\s*\{[^}]*?)signingConfig\s+signingConfigs\.debug\b/,
      '$1// Release credentials are supplied by EAS.',
    );
    if (/buildTypes\s*\{[\s\S]*?\brelease\s*\{[^}]*signingConfigs\.debug/.test(build.contents)) {
      throw new Error('A release cannot use the debug keystore');
    }
    return mod;
  });
};
