import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import {
  ResponseType,
  exchangeCodeAsync,
  makeRedirectUri,
  useAuthRequest,
} from 'expo-auth-session';
import {
  GOOGLE_DISCOVERY,
  GOOGLE_DRIVE_SCOPES,
  fetchGoogleEmail,
  getGoogleClientId,
  getNativeRedirectUri,
  isGoogleDriveConfigured,
  saveDriveToken,
  type DriveToken,
} from '@/lib/googleDrive';

WebBrowser.maybeCompleteAuthSession();

/**
 * Google OAuth for Drive using PKCE.
 * - iOS / Android: authorization code + PKCE → access + refresh token (no client secret).
 * - Web: implicit access token (1 hour; reconnect when it expires).
 */
export function useGoogleDriveConnect(onConnected: (token: DriveToken) => void) {
  const configured = isGoogleDriveConfigured();
  const isWeb = Platform.OS === 'web';
  const redirectUri = makeRedirectUri({ native: getNativeRedirectUri() });

  const [request, response, promptAsync] = useAuthRequest(
    {
      clientId: getGoogleClientId() || 'not-configured',
      scopes: GOOGLE_DRIVE_SCOPES,
      redirectUri,
      responseType: isWeb ? ResponseType.Token : ResponseType.Code,
      usePKCE: !isWeb,
      extraParams: isWeb ? {} : { access_type: 'offline', prompt: 'consent' },
    },
    GOOGLE_DISCOVERY
  );

  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!response) return;
    if (response.type === 'error') {
      setError(response.error?.message ?? 'Google sign-in failed.');
      setConnecting(false);
      return;
    }
    if (response.type !== 'success') {
      setConnecting(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        let token: DriveToken;
        if (isWeb) {
          const accessToken = response.params.access_token;
          const expiresIn = Number(response.params.expires_in ?? 3600);
          token = { accessToken, expiresAt: Date.now() + expiresIn * 1000 };
        } else {
          const exchanged = await exchangeCodeAsync(
            {
              clientId: getGoogleClientId(),
              code: response.params.code,
              redirectUri,
              extraParams: { code_verifier: request?.codeVerifier ?? '' },
            },
            GOOGLE_DISCOVERY
          );
          token = {
            accessToken: exchanged.accessToken,
            refreshToken: exchanged.refreshToken,
            expiresAt: Date.now() + (exchanged.expiresIn ?? 3600) * 1000,
          };
        }
        token.email = await fetchGoogleEmail(token.accessToken);
        await saveDriveToken(token);
        if (!cancelled) {
          setError(null);
          onConnected(token);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not connect Google Drive.');
        }
      } finally {
        if (!cancelled) setConnecting(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response]);

  const connect = useCallback(async () => {
    if (!configured) {
      setError('Add your Google OAuth client IDs to .env to enable Drive backup.');
      return;
    }
    setError(null);
    setConnecting(true);
    try {
      await promptAsync();
    } catch (err) {
      setConnecting(false);
      setError(err instanceof Error ? err.message : 'Could not open Google sign-in.');
    }
  }, [configured, promptAsync]);

  return {
    configured,
    ready: Boolean(request),
    connecting,
    error,
    connect,
  };
}
