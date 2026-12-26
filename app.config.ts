import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'CineJoy',
  slug: 'cinejoy-companion',
  scheme: 'cinejoycompanion',
  version: '0.1.0',
  platforms: ['ios'],
  // Fullscreen video can only rotate if the whole app may.
  orientation: 'default',
  userInterfaceStyle: 'dark',
  backgroundColor: '#09090B',
  icon: './assets/icon.png',
  ios: {
    // Changing this later installs a second app with an empty library.
    bundleIdentifier: 'com.cinejoycompanion.app',
    // Set in .env.local, which is not committed.
    appleTeamId: process.env.APPLE_TEAM_ID,
    buildNumber: '1',
    supportsTablet: false,
    config: { usesNonExemptEncryption: false },
  },
  plugins: [
    'expo-router',
    ['expo-splash-screen', { backgroundColor: '#09090B', image: './assets/splash.png', imageWidth: 120 }],
    'expo-sqlite',
  ],
  experiments: { typedRoutes: true },
};

export default config;
