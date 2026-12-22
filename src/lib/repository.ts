import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseInstances } from '@/lib/firebase';
import { createSeedDataset } from '@/store/seedData';
import type {
  Goal,
  LifeArea,
  LifeOsDataset,
  MonthlyReport,
  PhotoMoment,
  SwotSnapshot,
  WeeklyCheckin,
} from '@/types/lifeOs';

const LOCAL_DATASET_KEY = '@my_life_os/dataset_v1';

export async function loadLocalDataset(): Promise<LifeOsDataset> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_DATASET_KEY);
    if (!raw) {
      const seed = createSeedDataset();
      await saveLocalDataset(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<LifeOsDataset>;
    const seed = createSeedDataset();
    return {
      lifeAreas: parsed.lifeAreas?.length ? parsed.lifeAreas : seed.lifeAreas,
      weeklyCheckins: parsed.weeklyCheckins ?? seed.weeklyCheckins,
      swotSnapshots: parsed.swotSnapshots?.length
        ? parsed.swotSnapshots
        : seed.swotSnapshots,
      goals: parsed.goals ?? seed.goals,
      monthlyReports: parsed.monthlyReports ?? seed.monthlyReports,
      photoMoments: parsed.photoMoments ?? [],
    };
  } catch {
    return createSeedDataset();
  }
}

export async function saveLocalDataset(dataset: LifeOsDataset): Promise<void> {
  try {
    await AsyncStorage.setItem(LOCAL_DATASET_KEY, JSON.stringify(dataset));
  } catch {
    // Non-fatal: keep in-memory state responsive
  }
}

export async function resetLocalDataset(): Promise<LifeOsDataset> {
  const seed = createSeedDataset();
  await saveLocalDataset(seed);
  return seed;
}

function userCollection(ownerUid: string, name: string) {
  const instances = getFirebaseInstances();
  if (!instances) return null;
  return collection(instances.db, 'users', ownerUid, name);
}

function userDoc(ownerUid: string, collectionName: string, docId: string) {
  const instances = getFirebaseInstances();
  if (!instances) return null;
  return doc(instances.db, 'users', ownerUid, collectionName, docId);
}

export async function seedFirestoreIfEmpty(
  ownerUid: string,
  dataset: LifeOsDataset
): Promise<void> {
  const instances = getFirebaseInstances();
  if (!instances) return;

  const areasCol = collection(instances.db, 'users', ownerUid, 'lifeAreas');
  const existing = await getDocs(areasCol);
  if (!existing.empty) return;

  const batch = writeBatch(instances.db);
  for (const area of dataset.lifeAreas) {
    batch.set(doc(instances.db, 'users', ownerUid, 'lifeAreas', area.id), area);
  }
  for (const checkin of dataset.weeklyCheckins) {
    batch.set(
      doc(instances.db, 'users', ownerUid, 'weeklyCheckins', checkin.id),
      checkin
    );
  }
  for (const snapshot of dataset.swotSnapshots) {
    batch.set(
      doc(instances.db, 'users', ownerUid, 'swotSnapshots', snapshot.id),
      snapshot
    );
  }
  for (const goal of dataset.goals) {
    batch.set(doc(instances.db, 'users', ownerUid, 'goals', goal.id), goal);
  }
  for (const [monthKey, report] of Object.entries(dataset.monthlyReports)) {
    batch.set(
      doc(instances.db, 'users', ownerUid, 'monthlyReports', monthKey),
      report
    );
  }
  await batch.commit();
}

export function subscribeToOwnerVault(
  ownerUid: string,
  onPatch: (patch: Partial<LifeOsDataset>) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const areasCol = userCollection(ownerUid, 'lifeAreas');
  const checkinsCol = userCollection(ownerUid, 'weeklyCheckins');
  const swotCol = userCollection(ownerUid, 'swotSnapshots');
  const goalsCol = userCollection(ownerUid, 'goals');
  const reportsCol = userCollection(ownerUid, 'monthlyReports');
  const photosCol = userCollection(ownerUid, 'photoMoments');

  if (!areasCol || !checkinsCol || !swotCol || !goalsCol || !reportsCol || !photosCol) {
    return () => undefined;
  }

  const unsubs: Unsubscribe[] = [
    onSnapshot(
      areasCol,
      (snap) => {
        if (!snap.empty) {
          const lifeAreas = snap.docs
            .map((d) => d.data() as LifeArea)
            .sort((a, b) => a.order - b.order);
          onPatch({ lifeAreas });
        }
      },
      (err) => onError?.(err)
    ),
    onSnapshot(
      checkinsCol,
      (snap) => {
        const weeklyCheckins = snap.docs
          .map((d) => d.data() as WeeklyCheckin)
          .sort((a, b) => b.date.localeCompare(a.date));
        onPatch({ weeklyCheckins });
      },
      (err) => onError?.(err)
    ),
    onSnapshot(
      swotCol,
      (snap) => {
        if (!snap.empty) {
          const swotSnapshots = snap.docs
            .map((d) => d.data() as SwotSnapshot)
            .sort((a, b) => b.id.localeCompare(a.id));
          onPatch({ swotSnapshots });
        }
      },
      (err) => onError?.(err)
    ),
    onSnapshot(
      goalsCol,
      (snap) => {
        const goals = snap.docs
          .map((d) => d.data() as Goal)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        onPatch({ goals });
      },
      (err) => onError?.(err)
    ),
    onSnapshot(
      reportsCol,
      (snap) => {
        const monthlyReports: Record<string, MonthlyReport> = {};
        snap.docs.forEach((d) => {
          monthlyReports[d.id] = d.data() as MonthlyReport;
        });
        onPatch({ monthlyReports });
      },
      (err) => onError?.(err)
    ),
    onSnapshot(
      photosCol,
      (snap) => {
        const photoMoments = snap.docs
          .map((d) => d.data() as PhotoMoment)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        onPatch({ photoMoments });
      },
      (err) => onError?.(err)
    ),
  ];

  return () => {
    unsubs.forEach((u) => u());
  };
}

export async function syncLifeAreas(
  ownerUid: string | null,
  areas: LifeArea[]
): Promise<void> {
  if (!ownerUid) return;
  const instances = getFirebaseInstances();
  if (!instances) return;
  const batch = writeBatch(instances.db);
  for (const area of areas) {
    batch.set(doc(instances.db, 'users', ownerUid, 'lifeAreas', area.id), area);
  }
  await batch.commit();
}

export async function syncCheckin(
  ownerUid: string | null,
  checkin: WeeklyCheckin
): Promise<void> {
  if (!ownerUid) return;
  const ref = userDoc(ownerUid, 'weeklyCheckins', checkin.id);
  if (ref) await setDoc(ref, checkin);
}

export async function syncSwotSnapshot(
  ownerUid: string | null,
  snapshot: SwotSnapshot
): Promise<void> {
  if (!ownerUid) return;
  const ref = userDoc(ownerUid, 'swotSnapshots', snapshot.id);
  if (ref) await setDoc(ref, snapshot);
}

export async function syncGoal(
  ownerUid: string | null,
  goal: Goal
): Promise<void> {
  if (!ownerUid) return;
  const ref = userDoc(ownerUid, 'goals', goal.id);
  if (ref) await setDoc(ref, goal);
}

export async function removeGoalRemote(
  ownerUid: string | null,
  goalId: string
): Promise<void> {
  if (!ownerUid) return;
  const ref = userDoc(ownerUid, 'goals', goalId);
  if (ref) await deleteDoc(ref);
}

export async function syncMonthlyReport(
  ownerUid: string | null,
  report: MonthlyReport
): Promise<void> {
  if (!ownerUid) return;
  const ref = userDoc(ownerUid, 'monthlyReports', report.monthKey);
  if (ref) await setDoc(ref, report, { merge: true });
}

/**
 * Syncs Photo Moment metadata (never image bytes) to Firestore.
 * Web data-URI previews are stripped so documents stay tiny; the photo itself lives in Google Drive.
 */
export async function syncPhotoMoment(
  ownerUid: string | null,
  moment: PhotoMoment
): Promise<void> {
  if (!ownerUid) return;
  const ref = userDoc(ownerUid, 'photoMoments', moment.id);
  if (!ref) return;
  const { localUri, ...rest } = moment;
  const portable: PhotoMoment = {
    ...rest,
    ...(localUri && !localUri.startsWith('data:') ? { localUri } : {}),
  };
  await setDoc(ref, portable);
}

export async function removePhotoMomentRemote(
  ownerUid: string | null,
  momentId: string
): Promise<void> {
  if (!ownerUid) return;
  const ref = userDoc(ownerUid, 'photoMoments', momentId);
  if (ref) await deleteDoc(ref);
}
