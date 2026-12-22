import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Extends app.json at build time so the Google iOS OAuth redirect scheme
 * (the "reversed client ID") is registered when EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID is set.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';
  const reversedIosClientId = iosClientId
    ? iosClientId.split('.').reverse().join('.')
    : null;

  const baseScheme = typeof config.scheme === 'string' ? config.scheme : 'mylifeos';
  const androidPackage = config.android?.package ?? 'com.mylifeos.app';

  const schemes = [baseScheme, androidPackage];
  if (reversedIosClientId) schemes.push(reversedIosClientId);

  return {
    ...config,
    name: config.name ?? 'My Life OS',
    slug: config.slug ?? 'my-life-os',
    scheme: schemes,
  };
};
