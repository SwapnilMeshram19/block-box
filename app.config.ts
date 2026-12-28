/**
 * App settings. APP_VARIANT picks one of two apps, as in Expense Splitter:
 * - development (default): "Block Box Dev", installs next to the store app.
 * - production: the Google Play app. Only a release build should set this.
 */
import type { ExpoConfig } from 'expo/config';

const VARIANTS = {
  development: { name: 'Block Box Dev', id: 'in.ssoftapp.blockbox.dev', scheme: 'blockbox-dev' },
  production: { name: 'Block Box', id: 'in.ssoftapp.blockbox', scheme: 'blockbox' },
} as const;

const variant: string = process.env.APP_VARIANT?.trim() || 'development';
if (variant !== 'development' && variant !== 'production') {
  throw new Error(`APP_VARIANT must be "development" or "production", got "${variant}".`);
}
const { name, id, scheme } = VARIANTS[variant];

const config: ExpoConfig = {
  name,
  slug: 'block-box',
  scheme,
  version: '0.1.0',
  orientation: 'portrait',
  platforms: ['android', 'web'],
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  backgroundColor: '#150B3A',
  android: {
    package: id,
    adaptiveIcon: {
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
      backgroundColor: '#3A1D7A',
    },
  },
  web: { favicon: './assets/favicon.png' },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 140,
        resizeMode: 'contain',
        backgroundColor: '#28145A',
      },
    ],
  ],
  extra: { appVariant: variant },
};

export default config;
