import { Platform } from 'react-native';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  type Firestore,
} from 'firebase/firestore';

export interface FirebaseEnvConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  ownerUid: string;
}

export function getFirebaseEnvConfig(): FirebaseEnvConfig {
  return {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
    ownerUid: (process.env.EXPO_PUBLIC_OWNER_UID ?? '').trim(),
  };
}

export function isFirebaseConfigured(): boolean {
  const cfg = getFirebaseEnvConfig();
  return Boolean(cfg.apiKey && cfg.projectId && cfg.appId);
}

export function getConfiguredOwnerUid(): string {
  return getFirebaseEnvConfig().ownerUid;
}

export function isAuthorizedOwnerUid(uid: string | null | undefined): boolean {
  if (!uid) return false;
  const configured = getConfiguredOwnerUid();
  if (!configured) return false;
  return uid === configured;
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export function getFirebaseInstances(): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
} | null {
  if (!isFirebaseConfigured()) {
    return null;
  }

  if (cachedApp && cachedAuth && cachedDb) {
    return { app: cachedApp, auth: cachedAuth, db: cachedDb };
  }

  const cfg = getFirebaseEnvConfig();
  const app =
    getApps().length > 0
      ? getApp()
      : initializeApp({
          apiKey: cfg.apiKey,
          authDomain: cfg.authDomain,
          projectId: cfg.projectId,
          storageBucket: cfg.storageBucket,
          messagingSenderId: cfg.messagingSenderId,
          appId: cfg.appId,
        });

  const auth = getAuth(app);

  // Enable offline persistence via persistentLocalCache when supported;
  // gracefully fall back to memoryLocalCache / getFirestore if already initialized.
  let db: Firestore;
  try {
    db = initializeFirestore(app, {
      ignoreUndefinedProperties: true,
      localCache:
        Platform.OS === 'web'
          ? persistentLocalCache()
          : memoryLocalCache(),
    });
  } catch {
    db = getFirestore(app);
  }

  cachedApp = app;
  cachedAuth = auth;
  cachedDb = db;

  return { app, auth, db };
}
