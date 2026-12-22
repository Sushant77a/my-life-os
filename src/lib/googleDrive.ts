import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { refreshAsync, type DiscoveryDocument } from 'expo-auth-session';

/**
 * Google Drive storage for Photo Moments.
 *
 * Uses the narrow `drive.file` scope: the app can only see and manage files it created
 * (never the rest of your Drive). Photos land in:
 *   My Drive / My Life OS / Photos / <YYYY-MM> / <date>_<id>.jpg
 */

export const GOOGLE_DRIVE_SCOPES = [
  'openid',
  'email',
  'https://www.googleapis.com/auth/drive.file',
];

export const GOOGLE_DISCOVERY: DiscoveryDocument = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
  userInfoEndpoint: 'https://openidconnect.googleapis.com/v1/userinfo',
};

export const DRIVE_ROOT_FOLDER = 'My Life OS';
export const DRIVE_PHOTOS_FOLDER = 'Photos';

const TOKEN_KEY = 'my_life_os_google_drive_token_v1';
const FOLDER_CACHE_KEY = '@my_life_os/drive_folder_cache_v1';
const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

export interface DriveToken {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number; // epoch ms
  email?: string;
}

export function getGoogleClientId(): string {
  const ios = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';
  const android = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? '';
  const web = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
  if (Platform.OS === 'ios') return ios;
  if (Platform.OS === 'android') return android;
  return web;
}

export function isGoogleDriveConfigured(): boolean {
  return Boolean(getGoogleClientId());
}

/** Native redirect URIs Google accepts for iOS / Android OAuth clients. */
export function getNativeRedirectUri(): string | undefined {
  if (Platform.OS === 'ios') {
    const reversed = getGoogleClientId().split('.').reverse().join('.');
    return `${reversed}:/oauthredirect`;
  }
  if (Platform.OS === 'android') {
    return 'com.mylifeos.app:/oauthredirect';
  }
  return undefined;
}

// ---------- Token persistence ----------

export async function loadDriveToken(): Promise<DriveToken | null> {
  try {
    const raw =
      Platform.OS === 'web'
        ? await AsyncStorage.getItem(TOKEN_KEY)
        : await SecureStore.getItemAsync(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as DriveToken) : null;
  } catch {
    return null;
  }
}

export async function saveDriveToken(token: DriveToken): Promise<void> {
  const raw = JSON.stringify(token);
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(TOKEN_KEY, raw);
  } else {
    await SecureStore.setItemAsync(TOKEN_KEY, raw, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }
}

export async function clearDriveToken(): Promise<void> {
  const token = await loadDriveToken();
  if (token?.accessToken) {
    // Best-effort revoke so the grant disappears from the Google account too
    await fetch(
      `${GOOGLE_DISCOVERY.revocationEndpoint}?token=${encodeURIComponent(
        token.refreshToken ?? token.accessToken
      )}`,
      { method: 'POST' }
    ).catch(() => undefined);
  }
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(TOKEN_KEY);
  } else {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
  await AsyncStorage.removeItem(FOLDER_CACHE_KEY);
}

export async function fetchGoogleEmail(accessToken: string): Promise<string | undefined> {
  try {
    const res = await fetch(GOOGLE_DISCOVERY.userInfoEndpoint as string, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return undefined;
    const json = (await res.json()) as { email?: string };
    return json.email;
  } catch {
    return undefined;
  }
}

export class DriveAuthError extends Error {
  constructor(message = 'Google Drive session expired. Please reconnect Drive in Settings.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

/** Returns a valid access token, refreshing it (native) when it is about to expire. */
export async function getValidAccessToken(): Promise<string> {
  const token = await loadDriveToken();
  if (!token) throw new DriveAuthError('Google Drive is not connected.');

  const stillValid = token.expiresAt - Date.now() > 60_000;
  if (stillValid) return token.accessToken;

  if (!token.refreshToken) throw new DriveAuthError();

  try {
    const refreshed = await refreshAsync(
      { clientId: getGoogleClientId(), refreshToken: token.refreshToken },
      GOOGLE_DISCOVERY
    );
    const next: DriveToken = {
      ...token,
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken ?? token.refreshToken,
      expiresAt: Date.now() + (refreshed.expiresIn ?? 3600) * 1000,
    };
    await saveDriveToken(next);
    return next.accessToken;
  } catch {
    throw new DriveAuthError();
  }
}

// ---------- Drive REST helpers ----------

async function driveFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const accessToken = await getValidAccessToken();
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers as Record<string, string> | undefined),
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (res.status === 401) throw new DriveAuthError();
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Google Drive error ${res.status}: ${body.slice(0, 180)}`);
  }
  return res;
}

async function loadFolderCache(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(FOLDER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

async function saveFolderCache(cache: Record<string, string>): Promise<void> {
  await AsyncStorage.setItem(FOLDER_CACHE_KEY, JSON.stringify(cache)).catch(
    () => undefined
  );
}

function escapeQuery(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function findOrCreateFolder(name: string, parentId: string): Promise<string> {
  const q = [
    `name = '${escapeQuery(name)}'`,
    `mimeType = '${FOLDER_MIME}'`,
    `'${parentId}' in parents`,
    'trashed = false',
  ].join(' and ');

  const listRes = await driveFetch(
    `${DRIVE_API}/files?q=${encodeURIComponent(q)}&fields=files(id,name)&spaces=drive&pageSize=1`
  );
  const list = (await listRes.json()) as { files?: { id: string }[] };
  if (list.files && list.files.length > 0) return list.files[0].id;

  const createRes = await driveFetch(`${DRIVE_API}/files?fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({ name, mimeType: FOLDER_MIME, parents: [parentId] }),
  });
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

/** Ensures My Life OS / Photos / <monthKey> exists and returns its folder id. */
export async function ensureMonthFolder(monthKey: string): Promise<string> {
  const cache = await loadFolderCache();
  const cacheKey = `${DRIVE_ROOT_FOLDER}/${DRIVE_PHOTOS_FOLDER}/${monthKey}`;
  if (cache[cacheKey]) return cache[cacheKey];

  const rootId =
    cache[DRIVE_ROOT_FOLDER] ?? (await findOrCreateFolder(DRIVE_ROOT_FOLDER, 'root'));
  const photosKey = `${DRIVE_ROOT_FOLDER}/${DRIVE_PHOTOS_FOLDER}`;
  const photosId =
    cache[photosKey] ?? (await findOrCreateFolder(DRIVE_PHOTOS_FOLDER, rootId));
  const monthId = await findOrCreateFolder(monthKey, photosId);

  await saveFolderCache({
    ...cache,
    [DRIVE_ROOT_FOLDER]: rootId,
    [photosKey]: photosId,
    [cacheKey]: monthId,
  });
  return monthId;
}

export interface DriveUploadResult {
  fileId: string;
  webViewLink?: string;
}

/** Uploads a JPEG (base64) into the month folder using a multipart request. */
export async function uploadPhotoToDrive(params: {
  base64Jpeg: string;
  fileName: string;
  monthKey: string;
  description?: string;
  appProperties?: Record<string, string>;
}): Promise<DriveUploadResult> {
  const folderId = await ensureMonthFolder(params.monthKey);
  const boundary = `mylifeos_${Date.now().toString(36)}`;
  const metadata = {
    name: params.fileName,
    mimeType: 'image/jpeg',
    parents: [folderId],
    description: params.description ?? '',
    appProperties: params.appProperties ?? {},
  };

  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    'Content-Type: image/jpeg\r\n' +
    'Content-Transfer-Encoding: base64\r\n\r\n' +
    `${params.base64Jpeg}\r\n` +
    `--${boundary}--`;

  const res = await driveFetch(
    `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,webViewLink`,
    {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body,
    }
  );
  const json = (await res.json()) as { id: string; webViewLink?: string };
  return { fileId: json.id, webViewLink: json.webViewLink };
}

/** Updates the caption stored as the Drive file description. */
export async function updateDriveDescription(fileId: string, description: string): Promise<void> {
  await driveFetch(`${DRIVE_API}/files/${fileId}?fields=id`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({ description }),
  });
}

/** Moves the file to Drive trash (recoverable for 30 days) rather than hard-deleting. */
export async function trashDriveFile(fileId: string): Promise<void> {
  await driveFetch(`${DRIVE_API}/files/${fileId}?fields=id`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({ trashed: true }),
  });
}

/** Downloads raw JPEG bytes (used to restore photos on a new device). */
export async function downloadDriveFile(fileId: string): Promise<ArrayBuffer> {
  const res = await driveFetch(`${DRIVE_API}/files/${fileId}?alt=media`);
  return res.arrayBuffer();
}
