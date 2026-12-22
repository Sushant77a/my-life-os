export type LifeAreaId =
  | 'health'
  | 'career'
  | 'finance'
  | 'learning'
  | 'relationships'
  | 'mindset'
  | (string & {});

export interface LifeArea {
  id: LifeAreaId;
  name: string;
  currentScore: number; // 0-100
  previousMonthScore: number; // 0-100
  color: string;
  order: number;
}

export interface WeeklyCheckin {
  id: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  scores: Record<string, number>; // areaId -> 0-100
  win: string;
  blocker: string;
  createdAt: string; // ISO timestamp
}

export type SwotQuadrantKey =
  | 'strengths'
  | 'weaknesses'
  | 'opportunities'
  | 'threats';

export type SwotPairType = 'SO' | 'WO' | 'ST' | 'WT';

export interface SwotAction {
  id: string;
  pairType: SwotPairType;
  text: string;
  areaId: string;
  promotedToGoalId?: string;
}

export interface SwotSnapshot {
  id: string; // e.g. "2026-Q4"
  quarterLabel: string; // e.g. "Q4 2026"
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
  actions: SwotAction[];
  updatedAt: string; // ISO timestamp
}

export interface Goal {
  id: string;
  title: string;
  areaId: string;
  quarter: string; // e.g. "2026-Q4"
  progress: number; // 0-100
  completed: boolean;
  linkedSwotActionId?: string;
  createdAt: string; // ISO timestamp
}

export interface AreaSnapshot {
  areaId: string;
  name: string;
  color: string;
  score: number; // 0-100
  previousScore: number; // 0-100
  delta: number;
}

export interface MonthlyReflection {
  topWin: string;
  keyLesson: string;
  nextMonthFocus: string;
}

export interface MonthlyReport {
  monthKey: string; // YYYY-MM
  label: string; // e.g. "Dec 2026"
  overallScore: number; // 0-10 scale (1 decimal)
  previousOverallScore: number; // 0-10 scale (1 decimal)
  grade: string; // e.g. "A-", "B+"
  checkinCount: number;
  goalsCompleted: number;
  goalsTotal: number;
  areaSnapshots: AreaSnapshot[];
  swotShifts: string[];
  topWin: string;
  keyLesson: string;
  nextMonthFocus: string;
}

export interface NotificationPrefs {
  weeklyCheckinReminder: boolean;
  monthEndReportReminder: boolean;
}

export interface VaultSettings {
  biometricEnabled: boolean;
  hasPin: boolean;
  notifications: NotificationPrefs;
}

export type SyncMode = 'demo' | 'firebase';

export type PhotoSyncStatus = 'local' | 'uploading' | 'synced' | 'error';

export interface PhotoMoment {
  id: string;
  monthKey: string; // YYYY-MM the moment belongs to
  date: string; // YYYY-MM-DD
  caption: string;
  areaId?: string;
  /** Device-local file URI (native) or data URI (web). Not portable across devices. */
  localUri?: string;
  width: number;
  height: number;
  /** Google Drive file id once uploaded to "My Life OS/Photos/<monthKey>" */
  driveFileId?: string;
  driveWebViewLink?: string;
  syncStatus: PhotoSyncStatus;
  syncError?: string;
  createdAt: string; // ISO timestamp
}

export interface LifeOsDataset {
  lifeAreas: LifeArea[];
  weeklyCheckins: WeeklyCheckin[];
  swotSnapshots: SwotSnapshot[];
  goals: Goal[];
  monthlyReports: Record<string, MonthlyReport>;
  photoMoments: PhotoMoment[];
}

export interface LifeOsExportPayload {
  schemaVersion: number;
  app: 'My Life OS';
  exportedAt: string;
  ownerUid: string;
  data: LifeOsDataset;
}
