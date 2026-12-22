import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  computeMonthlyReport,
  createId,
  formatQuarterLabel,
  getMonthKeyFromDate,
  getQuarterForMonth,
  getTodayDateString,
} from '@/lib/analytics';
import { exportLifeOsBackup } from '@/lib/exportData';
import {
  getConfiguredOwnerUid,
  getFirebaseInstances,
  isAuthorizedOwnerUid,
  isFirebaseConfigured,
} from '@/lib/firebase';
import {
  applyNotificationPrefs,
  loadNotificationPrefs,
} from '@/lib/notifications';
import {
  loadLocalDataset,
  removeGoalRemote,
  removePhotoMomentRemote,
  resetLocalDataset,
  saveLocalDataset,
  seedFirestoreIfEmpty,
  subscribeToOwnerVault,
  syncCheckin,
  syncGoal,
  syncLifeAreas,
  syncMonthlyReport,
  syncPhotoMoment,
  syncSwotSnapshot,
} from '@/lib/repository';
import {
  getStoredPin,
  loadBiometricPref,
  saveBiometricPref,
  savePin,
} from '@/lib/vaultSecurity';
import {
  CURRENT_MONTH_KEY,
  CURRENT_QUARTER_ID,
  createSeedDataset,
} from '@/store/seedData';
import type {
  Goal,
  LifeOsDataset,
  MonthlyReflection,
  MonthlyReport,
  NotificationPrefs,
  PhotoMoment,
  SwotPairType,
  SwotQuadrantKey,
  SwotSnapshot,
  SyncMode,
  VaultSettings,
  WeeklyCheckin,
} from '@/types/lifeOs';

interface LifeOsContextValue {
  // Lifecycle & auth
  hydrated: boolean;
  firebaseConfigured: boolean;
  syncMode: SyncMode;
  ownerUid: string | null;
  ownerEmail: string | null;
  requiresSignIn: boolean;
  authError: string | null;
  isSigningIn: boolean;
  signInOwner: (email: string, password: string) => Promise<boolean>;
  signOutOwner: () => Promise<void>;
  continueInDemoMode: () => void;

  // Vault lock & settings
  isVaultLocked: boolean;
  lockVault: () => void;
  unlockVault: () => void;
  vaultSettings: VaultSettings;
  updatePin: (pin: string) => Promise<void>;
  setBiometricEnabled: (enabled: boolean) => Promise<void>;
  updateNotifications: (
    patch: Partial<NotificationPrefs>
  ) => Promise<string | undefined>;

  // Domain state
  dataset: LifeOsDataset;
  currentMonthKey: string;
  currentQuarterId: string;
  availableMonthKeys: string[];
  getReportForMonth: (monthKey: string) => MonthlyReport;

  // Actions
  submitWeeklyCheckin: (input: {
    scores: Record<string, number>;
    win: string;
    blocker: string;
  }) => Promise<void>;
  addSwotItem: (
    quarterId: string,
    quadrant: SwotQuadrantKey,
    text: string
  ) => Promise<void>;
  deleteSwotItem: (
    quarterId: string,
    quadrant: SwotQuadrantKey,
    index: number
  ) => Promise<void>;
  addSwotAction: (
    quarterId: string,
    input: { pairType: SwotPairType; text: string; areaId: string }
  ) => Promise<void>;
  deleteSwotAction: (quarterId: string, actionId: string) => Promise<void>;
  promoteSwotActionToGoal: (
    quarterId: string,
    actionId: string
  ) => Promise<Goal | null>;
  createSwotQuarter: (quarterId: string) => Promise<void>;
  addGoal: (input: {
    title: string;
    areaId: string;
    quarter?: string;
    linkedSwotActionId?: string;
  }) => Promise<Goal>;
  toggleGoalCompleted: (goalId: string) => Promise<void>;
  updateGoalProgress: (goalId: string, progress: number) => Promise<void>;
  deleteGoal: (goalId: string) => Promise<void>;
  updateMonthlyReflection: (
    monthKey: string,
    patch: Partial<MonthlyReflection>
  ) => Promise<void>;
  exportBackup: () => Promise<{ ok: boolean; message: string }>;
  resetDemoVault: () => Promise<void>;

  // Photo Moments metadata (image bytes live on-device + Google Drive)
  upsertPhotoMoment: (moment: PhotoMoment) => Promise<void>;
  patchPhotoMoment: (
    id: string,
    patch: Partial<PhotoMoment>
  ) => Promise<PhotoMoment | null>;
  removePhotoMoment: (id: string) => Promise<void>;
}

const LifeOsContext = createContext<LifeOsContextValue | null>(null);

export function LifeOsProvider({ children }: { children: React.ReactNode }) {
  const firebaseConfigured = isFirebaseConfigured();
  const [hydrated, setHydrated] = useState(false);
  const [dataset, setDataset] = useState<LifeOsDataset>(() =>
    createSeedDataset()
  );

  // Auth state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(!firebaseConfigured);
  const [demoOverride, setDemoOverride] = useState(!firebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Vault lock state (starts locked on launch so personal data stays private)
  const [isVaultLocked, setIsVaultLocked] = useState(true);
  const [vaultSettings, setVaultSettings] = useState<VaultSettings>({
    biometricEnabled: true,
    hasPin: false,
    notifications: {
      weeklyCheckinReminder: false,
      monthEndReportReminder: false,
    },
  });

  const activeOwnerUid =
    firebaseConfigured && authUser && isAuthorizedOwnerUid(authUser.uid)
      ? authUser.uid
      : null;

  const syncMode: SyncMode = activeOwnerUid ? 'firebase' : 'demo';
  const requiresSignIn =
    firebaseConfigured && authChecked && !activeOwnerUid && !demoOverride;

  // Hydrate offline dataset & vault settings immediately on boot
  useEffect(() => {
    let active = true;
    (async () => {
      const [localData, storedPin, bioEnabled, notifPrefs] = await Promise.all([
        loadLocalDataset(),
        getStoredPin(),
        loadBiometricPref(),
        loadNotificationPrefs(),
      ]);
      if (!active) return;
      setDataset(localData);
      setVaultSettings({
        biometricEnabled: bioEnabled,
        hasPin: Boolean(storedPin),
        notifications: notifPrefs,
      });
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Firebase Auth listener enforcing single-owner UID
  useEffect(() => {
    if (!firebaseConfigured) {
      setAuthChecked(true);
      return;
    }
    const instances = getFirebaseInstances();
    if (!instances) {
      setAuthChecked(true);
      return;
    }

    const unsub = onAuthStateChanged(instances.auth, async (user) => {
      if (user) {
        if (!isAuthorizedOwnerUid(user.uid)) {
          await signOut(instances.auth).catch(() => undefined);
          setAuthUser(null);
          setAuthError(
            'Access denied: this account UID does not match EXPO_PUBLIC_OWNER_UID.'
          );
        } else {
          setAuthError(null);
          setAuthUser(user);
          setDemoOverride(false);
        }
      } else {
        setAuthUser(null);
      }
      setAuthChecked(true);
    });

    return unsub;
  }, [firebaseConfigured]);

  // Firestore real-time subscription when authorized owner is signed in
  useEffect(() => {
    if (!activeOwnerUid) return;
    let cancelled = false;
    let unsub: (() => void) | null = null;

    (async () => {
      try {
        const localData = await loadLocalDataset();
        await seedFirestoreIfEmpty(activeOwnerUid, localData);
        if (cancelled) return;
        unsub = subscribeToOwnerVault(activeOwnerUid, (patch) => {
          setDataset((prev) => {
            const next: LifeOsDataset = {
              lifeAreas: patch.lifeAreas ?? prev.lifeAreas,
              weeklyCheckins: patch.weeklyCheckins ?? prev.weeklyCheckins,
              swotSnapshots: patch.swotSnapshots ?? prev.swotSnapshots,
              goals: patch.goals ?? prev.goals,
              monthlyReports: patch.monthlyReports ?? prev.monthlyReports,
              photoMoments: patch.photoMoments
                ? [
                    ...patch.photoMoments.map((remote) => {
                      const local = prev.photoMoments.find((p) => p.id === remote.id);
                      return local?.localUri
                        ? { ...remote, localUri: local.localUri }
                        : remote;
                    }),
                    // Keep photos captured offline that haven't reached Firestore yet
                    ...prev.photoMoments.filter(
                      (p) =>
                        p.syncStatus !== 'synced' &&
                        !patch.photoMoments?.some((r) => r.id === p.id)
                    ),
                  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                : prev.photoMoments,
            };
            void saveLocalDataset(next);
            return next;
          });
        });
      } catch {
        // Offline cache already loaded locally; Firestore sync resumes when online
      }
    })();

    return () => {
      cancelled = true;
      unsub?.();
    };
  }, [activeOwnerUid]);

  const signInOwner = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      const instances = getFirebaseInstances();
      if (!instances) {
        setAuthError('Firebase environment variables are not configured.');
        return false;
      }
      const configuredOwner = getConfiguredOwnerUid();
      if (!configuredOwner) {
        setAuthError(
          'EXPO_PUBLIC_OWNER_UID is missing in your .env configuration.'
        );
        return false;
      }

      setIsSigningIn(true);
      setAuthError(null);
      try {
        const credential = await signInWithEmailAndPassword(
          instances.auth,
          email.trim(),
          password
        );
        if (!isAuthorizedOwnerUid(credential.user.uid)) {
          await signOut(instances.auth);
          setAuthError(
            'Unauthorized account. Only the configured single owner UID can access this vault.'
          );
          return false;
        }
        setAuthUser(credential.user);
        setDemoOverride(false);
        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to sign in right now.';
        setAuthError(msg.replace('Firebase: ', ''));
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    []
  );

  const signOutOwner = useCallback(async () => {
    const instances = getFirebaseInstances();
    if (instances) {
      await signOut(instances.auth).catch(() => undefined);
    }
    setAuthUser(null);
    setDemoOverride(false);
    setIsVaultLocked(true);
  }, []);

  const continueInDemoMode = useCallback(() => {
    setAuthError(null);
    setDemoOverride(true);
  }, []);

  const lockVault = useCallback(() => setIsVaultLocked(true), []);
  const unlockVault = useCallback(() => setIsVaultLocked(false), []);

  const updatePin = useCallback(async (pin: string) => {
    await savePin(pin);
    setVaultSettings((prev) => ({ ...prev, hasPin: true }));
  }, []);

  const setBiometricEnabled = useCallback(async (enabled: boolean) => {
    await saveBiometricPref(enabled);
    setVaultSettings((prev) => ({ ...prev, biometricEnabled: enabled }));
  }, []);

  const updateNotifications = useCallback(
    async (patch: Partial<NotificationPrefs>) => {
      const merged: NotificationPrefs = {
        ...vaultSettings.notifications,
        ...patch,
      };
      const result = await applyNotificationPrefs(merged);
      setVaultSettings((prev) => ({
        ...prev,
        notifications: result.prefs,
      }));
      return result.notice;
    },
    [vaultSettings.notifications]
  );

  const persistLocal = useCallback((next: LifeOsDataset) => {
    void saveLocalDataset(next);
  }, []);

  const availableMonthKeys = useMemo(() => {
    const set = new Set<string>([CURRENT_MONTH_KEY]);
    dataset.weeklyCheckins.forEach((c) => set.add(c.monthKey));
    Object.keys(dataset.monthlyReports).forEach((k) => set.add(k));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [dataset.weeklyCheckins, dataset.monthlyReports]);

  const getReportForMonth = useCallback(
    (monthKey: string): MonthlyReport =>
      computeMonthlyReport({
        monthKey,
        currentMonthKey: CURRENT_MONTH_KEY,
        lifeAreas: dataset.lifeAreas,
        weeklyCheckins: dataset.weeklyCheckins,
        goals: dataset.goals,
        swotSnapshots: dataset.swotSnapshots,
        storedReport: dataset.monthlyReports[monthKey],
      }),
    [dataset]
  );

  const submitWeeklyCheckin = useCallback(
    async (input: {
      scores: Record<string, number>;
      win: string;
      blocker: string;
    }) => {
      const today = getTodayDateString();
      const monthKey = getMonthKeyFromDate(today) || CURRENT_MONTH_KEY;
      const newCheckin: WeeklyCheckin = {
        id: createId('chk'),
        date: today,
        monthKey,
        scores: { ...input.scores },
        win: input.win.trim(),
        blocker: input.blocker.trim(),
        createdAt: new Date().toISOString(),
      };

      let updatedAreas = dataset.lifeAreas;
      let updatedReport: MonthlyReport | null = null;

      setDataset((prev) => {
        updatedAreas = prev.lifeAreas.map((area) => ({
          ...area,
          currentScore:
            typeof input.scores[area.id] === 'number'
              ? Math.round(input.scores[area.id])
              : area.currentScore,
        }));
        const nextCheckins = [newCheckin, ...prev.weeklyCheckins];

        const computedCurrent = computeMonthlyReport({
          monthKey: CURRENT_MONTH_KEY,
          currentMonthKey: CURRENT_MONTH_KEY,
          lifeAreas: updatedAreas,
          weeklyCheckins: nextCheckins,
          goals: prev.goals,
          swotSnapshots: prev.swotSnapshots,
          storedReport: {
            ...prev.monthlyReports[CURRENT_MONTH_KEY],
            topWin:
              prev.monthlyReports[CURRENT_MONTH_KEY]?.topWin ||
              newCheckin.win,
          },
        });
        updatedReport = computedCurrent;

        const next: LifeOsDataset = {
          ...prev,
          lifeAreas: updatedAreas,
          weeklyCheckins: nextCheckins,
          monthlyReports: {
            ...prev.monthlyReports,
            [CURRENT_MONTH_KEY]: computedCurrent,
          },
        };
        persistLocal(next);
        return next;
      });

      await Promise.allSettled([
        syncCheckin(activeOwnerUid, newCheckin),
        syncLifeAreas(activeOwnerUid, updatedAreas),
        updatedReport
          ? syncMonthlyReport(activeOwnerUid, updatedReport)
          : Promise.resolve(),
      ]);
    },
    [activeOwnerUid, dataset.lifeAreas, persistLocal]
  );

  const updateSwotSnapshot = useCallback(
    async (
      quarterId: string,
      updater: (snap: SwotSnapshot) => SwotSnapshot
    ) => {
      let updatedSnap: SwotSnapshot | null = null;
      setDataset((prev) => {
        const nextSnapshots = prev.swotSnapshots.map((s) => {
          if (s.id !== quarterId) return s;
          updatedSnap = {
            ...updater(s),
            updatedAt: new Date().toISOString(),
          };
          return updatedSnap;
        });
        const next: LifeOsDataset = { ...prev, swotSnapshots: nextSnapshots };
        persistLocal(next);
        return next;
      });
      if (updatedSnap) {
        await syncSwotSnapshot(activeOwnerUid, updatedSnap).catch(
          () => undefined
        );
      }
    },
    [activeOwnerUid, persistLocal]
  );

  const addSwotItem = useCallback(
    async (quarterId: string, quadrant: SwotQuadrantKey, text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      await updateSwotSnapshot(quarterId, (snap) => ({
        ...snap,
        [quadrant]: [...snap[quadrant], cleaned],
      }));
    },
    [updateSwotSnapshot]
  );

  const deleteSwotItem = useCallback(
    async (quarterId: string, quadrant: SwotQuadrantKey, index: number) => {
      await updateSwotSnapshot(quarterId, (snap) => ({
        ...snap,
        [quadrant]: snap[quadrant].filter((_, i) => i !== index),
      }));
    },
    [updateSwotSnapshot]
  );

  const addSwotAction = useCallback(
    async (
      quarterId: string,
      input: { pairType: SwotPairType; text: string; areaId: string }
    ) => {
      const cleaned = input.text.trim();
      if (!cleaned) return;
      await updateSwotSnapshot(quarterId, (snap) => ({
        ...snap,
        actions: [
          {
            id: createId('act'),
            pairType: input.pairType,
            text: cleaned,
            areaId: input.areaId,
          },
          ...snap.actions,
        ],
      }));
    },
    [updateSwotSnapshot]
  );

  const deleteSwotAction = useCallback(
    async (quarterId: string, actionId: string) => {
      await updateSwotSnapshot(quarterId, (snap) => ({
        ...snap,
        actions: snap.actions.filter((a) => a.id !== actionId),
      }));
    },
    [updateSwotSnapshot]
  );

  const addGoal = useCallback(
    async (input: {
      title: string;
      areaId: string;
      quarter?: string;
      linkedSwotActionId?: string;
    }): Promise<Goal> => {
      const newGoal: Goal = {
        id: createId('goal'),
        title: input.title.trim(),
        areaId: input.areaId,
        quarter: input.quarter ?? CURRENT_QUARTER_ID,
        progress: 0,
        completed: false,
        linkedSwotActionId: input.linkedSwotActionId,
        createdAt: new Date().toISOString(),
      };

      setDataset((prev) => {
        const next: LifeOsDataset = {
          ...prev,
          goals: [newGoal, ...prev.goals],
        };
        persistLocal(next);
        return next;
      });

      await syncGoal(activeOwnerUid, newGoal).catch(() => undefined);
      return newGoal;
    },
    [activeOwnerUid, persistLocal]
  );

  const promoteSwotActionToGoal = useCallback(
    async (quarterId: string, actionId: string): Promise<Goal | null> => {
      const snap = dataset.swotSnapshots.find((s) => s.id === quarterId);
      const action = snap?.actions.find((a) => a.id === actionId);
      if (!snap || !action) return null;

      if (action.promotedToGoalId) {
        return (
          dataset.goals.find((g) => g.id === action.promotedToGoalId) ?? null
        );
      }

      const createdGoal = await addGoal({
        title: action.text,
        areaId: action.areaId,
        quarter: CURRENT_QUARTER_ID,
        linkedSwotActionId: action.id,
      });

      await updateSwotSnapshot(quarterId, (current) => ({
        ...current,
        actions: current.actions.map((a) =>
          a.id === actionId ? { ...a, promotedToGoalId: createdGoal.id } : a
        ),
      }));

      return createdGoal;
    },
    [addGoal, dataset.goals, dataset.swotSnapshots, updateSwotSnapshot]
  );

  const createSwotQuarter = useCallback(
    async (quarterId: string) => {
      const cleaned = quarterId.trim().toUpperCase();
      if (!cleaned) return;
      if (dataset.swotSnapshots.some((s) => s.id === cleaned)) return;

      const fresh: SwotSnapshot = {
        id: cleaned,
        quarterLabel: formatQuarterLabel(cleaned),
        strengths: [],
        weaknesses: [],
        opportunities: [],
        threats: [],
        actions: [],
        updatedAt: new Date().toISOString(),
      };

      setDataset((prev) => {
        const next: LifeOsDataset = {
          ...prev,
          swotSnapshots: [fresh, ...prev.swotSnapshots].sort((a, b) =>
            b.id.localeCompare(a.id)
          ),
        };
        persistLocal(next);
        return next;
      });

      await syncSwotSnapshot(activeOwnerUid, fresh).catch(() => undefined);
    },
    [activeOwnerUid, dataset.swotSnapshots, persistLocal]
  );

  const toggleGoalCompleted = useCallback(
    async (goalId: string) => {
      let updatedGoal: Goal | null = null;
      setDataset((prev) => {
        const nextGoals = prev.goals.map((g) => {
          if (g.id !== goalId) return g;
          const nextCompleted = !g.completed;
          updatedGoal = {
            ...g,
            completed: nextCompleted,
            progress: nextCompleted ? 100 : Math.min(g.progress, 90),
          };
          return updatedGoal;
        });
        const next: LifeOsDataset = { ...prev, goals: nextGoals };
        persistLocal(next);
        return next;
      });
      if (updatedGoal) {
        await syncGoal(activeOwnerUid, updatedGoal).catch(() => undefined);
      }
    },
    [activeOwnerUid, persistLocal]
  );

  const updateGoalProgress = useCallback(
    async (goalId: string, progress: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(progress)));
      let updatedGoal: Goal | null = null;
      setDataset((prev) => {
        const nextGoals = prev.goals.map((g) => {
          if (g.id !== goalId) return g;
          updatedGoal = {
            ...g,
            progress: clamped,
            completed: clamped === 100,
          };
          return updatedGoal;
        });
        const next: LifeOsDataset = { ...prev, goals: nextGoals };
        persistLocal(next);
        return next;
      });
      if (updatedGoal) {
        await syncGoal(activeOwnerUid, updatedGoal).catch(() => undefined);
      }
    },
    [activeOwnerUid, persistLocal]
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      setDataset((prev) => {
        const next: LifeOsDataset = {
          ...prev,
          goals: prev.goals.filter((g) => g.id !== goalId),
        };
        persistLocal(next);
        return next;
      });
      await removeGoalRemote(activeOwnerUid, goalId).catch(() => undefined);
    },
    [activeOwnerUid, persistLocal]
  );

  const updateMonthlyReflection = useCallback(
    async (monthKey: string, patch: Partial<MonthlyReflection>) => {
      let savedReport: MonthlyReport | null = null;
      setDataset((prev) => {
        const baseReport = computeMonthlyReport({
          monthKey,
          currentMonthKey: CURRENT_MONTH_KEY,
          lifeAreas: prev.lifeAreas,
          weeklyCheckins: prev.weeklyCheckins,
          goals: prev.goals,
          swotSnapshots: prev.swotSnapshots,
          storedReport: {
            ...prev.monthlyReports[monthKey],
            ...patch,
          },
        });
        savedReport = baseReport;
        const next: LifeOsDataset = {
          ...prev,
          monthlyReports: {
            ...prev.monthlyReports,
            [monthKey]: baseReport,
          },
        };
        persistLocal(next);
        return next;
      });
      if (savedReport) {
        await syncMonthlyReport(activeOwnerUid, savedReport).catch(
          () => undefined
        );
      }
    },
    [activeOwnerUid, persistLocal]
  );

  const exportBackup = useCallback(async () => {
    const computedReports: Record<string, MonthlyReport> = {};
    for (const key of availableMonthKeys) {
      computedReports[key] = getReportForMonth(key);
    }
    // Photo metadata (captions, dates, Drive file ids) is exported; image bytes stay in Drive.
    const photoMoments = dataset.photoMoments.map((p) =>
      p.localUri?.startsWith('data:') ? { ...p, localUri: undefined } : p
    );
    return exportLifeOsBackup(
      { ...dataset, monthlyReports: computedReports, photoMoments },
      activeOwnerUid ?? 'local-demo-vault'
    );
  }, [activeOwnerUid, availableMonthKeys, dataset, getReportForMonth]);

  const resetDemoVault = useCallback(async () => {
    const fresh = await resetLocalDataset();
    // Demo reset restores sample scores/goals but never deletes personal photos
    setDataset((prev) => {
      const next = { ...fresh, photoMoments: prev.photoMoments };
      persistLocal(next);
      return next;
    });
  }, [persistLocal]);

  const upsertPhotoMoment = useCallback(
    async (moment: PhotoMoment) => {
      setDataset((prev) => {
        const exists = prev.photoMoments.some((p) => p.id === moment.id);
        const photoMoments = exists
          ? prev.photoMoments.map((p) => (p.id === moment.id ? moment : p))
          : [moment, ...prev.photoMoments];
        const next: LifeOsDataset = { ...prev, photoMoments };
        persistLocal(next);
        return next;
      });
      await syncPhotoMoment(activeOwnerUid, moment).catch(() => undefined);
    },
    [activeOwnerUid, persistLocal]
  );

  const patchPhotoMoment = useCallback(
    async (id: string, patch: Partial<PhotoMoment>): Promise<PhotoMoment | null> => {
      let updated: PhotoMoment | null = null;
      setDataset((prev) => {
        const photoMoments = prev.photoMoments.map((p) => {
          if (p.id !== id) return p;
          updated = { ...p, ...patch };
          return updated;
        });
        const next: LifeOsDataset = { ...prev, photoMoments };
        persistLocal(next);
        return next;
      });
      if (updated) {
        await syncPhotoMoment(activeOwnerUid, updated).catch(() => undefined);
      }
      return updated;
    },
    [activeOwnerUid, persistLocal]
  );

  const removePhotoMoment = useCallback(
    async (id: string) => {
      setDataset((prev) => {
        const next: LifeOsDataset = {
          ...prev,
          photoMoments: prev.photoMoments.filter((p) => p.id !== id),
        };
        persistLocal(next);
        return next;
      });
      await removePhotoMomentRemote(activeOwnerUid, id).catch(() => undefined);
    },
    [activeOwnerUid, persistLocal]
  );

  const value = useMemo<LifeOsContextValue>(
    () => ({
      hydrated,
      firebaseConfigured,
      syncMode,
      ownerUid: activeOwnerUid,
      ownerEmail: authUser?.email ?? null,
      requiresSignIn,
      authError,
      isSigningIn,
      signInOwner,
      signOutOwner,
      continueInDemoMode,
      isVaultLocked,
      lockVault,
      unlockVault,
      vaultSettings,
      updatePin,
      setBiometricEnabled,
      updateNotifications,
      dataset,
      currentMonthKey: CURRENT_MONTH_KEY,
      currentQuarterId: getQuarterForMonth(CURRENT_MONTH_KEY) || CURRENT_QUARTER_ID,
      availableMonthKeys,
      getReportForMonth,
      submitWeeklyCheckin,
      addSwotItem,
      deleteSwotItem,
      addSwotAction,
      deleteSwotAction,
      promoteSwotActionToGoal,
      createSwotQuarter,
      addGoal,
      toggleGoalCompleted,
      updateGoalProgress,
      deleteGoal,
      updateMonthlyReflection,
      exportBackup,
      resetDemoVault,
      upsertPhotoMoment,
      patchPhotoMoment,
      removePhotoMoment,
    }),
    [
      activeOwnerUid,
      addGoal,
      addSwotAction,
      addSwotItem,
      authError,
      authUser?.email,
      availableMonthKeys,
      continueInDemoMode,
      createSwotQuarter,
      dataset,
      deleteGoal,
      deleteSwotAction,
      deleteSwotItem,
      exportBackup,
      firebaseConfigured,
      getReportForMonth,
      hydrated,
      isSigningIn,
      isVaultLocked,
      lockVault,
      patchPhotoMoment,
      promoteSwotActionToGoal,
      removePhotoMoment,
      upsertPhotoMoment,
      requiresSignIn,
      resetDemoVault,
      setBiometricEnabled,
      signInOwner,
      signOutOwner,
      submitWeeklyCheckin,
      syncMode,
      toggleGoalCompleted,
      unlockVault,
      updateGoalProgress,
      updateMonthlyReflection,
      updateNotifications,
      updatePin,
      vaultSettings,
    ]
  );

  return (
    <LifeOsContext.Provider value={value}>{children}</LifeOsContext.Provider>
  );
}

export function useLifeOs(): LifeOsContextValue {
  const ctx = useContext(LifeOsContext);
  if (!ctx) {
    throw new Error('useLifeOs must be used within LifeOsProvider');
  }
  return ctx;
}
