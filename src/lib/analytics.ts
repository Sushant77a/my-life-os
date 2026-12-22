import type {
  AreaSnapshot,
  Goal,
  LifeArea,
  MonthlyReport,
  SwotSnapshot,
  WeeklyCheckin,
} from '@/types/lifeOs';

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const monthIdx = Number(monthStr) - 1;
  if (!yearStr || Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return monthKey;
  }
  return `${MONTH_SHORT[monthIdx]} ${yearStr}`;
}

export function getPreviousMonthKey(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  let year = Number(yearStr);
  let month = Number(monthStr);
  if (Number.isNaN(year) || Number.isNaN(month)) return monthKey;
  month -= 1;
  if (month < 1) {
    month = 12;
    year -= 1;
  }
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function getQuarterForMonth(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const month = Number(monthStr);
  if (!yearStr || Number.isNaN(month)) return '2026-Q4';
  const quarter = Math.ceil(month / 3);
  return `${yearStr}-Q${quarter}`;
}

export function formatQuarterLabel(quarterId: string): string {
  const [year, q] = quarterId.split('-');
  if (!year || !q) return quarterId;
  return `${q} ${year}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKeyFromDate(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function computeOverallOutOfTen(scores: number[]): number {
  if (scores.length === 0) return 0;
  const avg = scores.reduce((sum, s) => sum + s, 0) / scores.length;
  return roundOneDecimal(avg / 10);
}

export function scoreToGrade(scoreOutOfTen: number): string {
  if (scoreOutOfTen >= 9.0) return 'A+';
  if (scoreOutOfTen >= 8.3) return 'A';
  if (scoreOutOfTen >= 7.7) return 'A-';
  if (scoreOutOfTen >= 7.2) return 'B+';
  if (scoreOutOfTen >= 6.6) return 'B';
  if (scoreOutOfTen >= 6.0) return 'B-';
  if (scoreOutOfTen >= 5.3) return 'C+';
  return 'C';
}

export function buildMomentumSummary(
  overallScore: number,
  delta: number,
  checkinCount: number
): string {
  if (delta >= 0.4) {
    return `Strong upward trajectory (+${delta.toFixed(1)} vs last month) backed by ${checkinCount} steady check-in${checkinCount === 1 ? '' : 's'}.`;
  }
  if (delta > 0) {
    return `Quiet, steady compounding (+${delta.toFixed(1)} vs last month). Your weekly reflection rhythm is paying off.`;
  }
  if (delta === 0) {
    return `Holding a grounded ${overallScore.toFixed(1)}/10 baseline. One deliberate adjustment next month can unlock the next tier.`;
  }
  return `A gentle recalibration month (${delta.toFixed(1)} vs last month). Use the signals below to lighten friction, not push harder.`;
}

export function formatSignedDelta(delta: number, suffix = ''): string {
  if (delta > 0) return `+${delta}${suffix}`;
  if (delta < 0) return `${delta}${suffix}`;
  return `0${suffix}`;
}

export function formatSignedDecimal(delta: number): string {
  const rounded = roundOneDecimal(delta);
  if (rounded > 0) return `+${rounded.toFixed(1)}`;
  if (rounded < 0) return `${rounded.toFixed(1)}`;
  return '0.0';
}

function getLatestCheckinForMonth(
  checkins: WeeklyCheckin[],
  monthKey: string
): WeeklyCheckin | undefined {
  return [...checkins]
    .filter((c) => c.monthKey === monthKey)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))[0];
}

function deriveSwotShifts(
  swotSnapshots: SwotSnapshot[],
  fallbackShifts: string[]
): string[] {
  if (fallbackShifts.length > 0) return fallbackShifts;
  const sorted = [...swotSnapshots].sort((a, b) => b.id.localeCompare(a.id));
  const latest = sorted[0];
  const prev = sorted[1];
  const shifts: string[] = [];

  if (latest && prev) {
    const promotedActions = latest.actions.filter((a) => a.promotedToGoalId).length;
    if (promotedActions > 0) {
      shifts.push(
        `Converted ${promotedActions} SWOT insight${promotedActions === 1 ? '' : 's'} into active goals`
      );
    }
    const strengthDelta = latest.strengths.length - prev.strengths.length;
    if (strengthDelta > 0) {
      shifts.push(`Added ${strengthDelta} new strength${strengthDelta === 1 ? '' : 's'} since ${prev.quarterLabel}`);
    }
    const weaknessDelta = prev.weaknesses.length - latest.weaknesses.length;
    if (weaknessDelta > 0) {
      shifts.push(`Resolved ${weaknessDelta} friction area${weaknessDelta === 1 ? '' : 's'} from ${prev.quarterLabel}`);
    }
  }

  return shifts.length > 0
    ? shifts
    : ['Quarterly SWOT audit active — review opportunities at month end'];
}

export function computeMonthlyReport(params: {
  monthKey: string;
  currentMonthKey: string;
  lifeAreas: LifeArea[];
  weeklyCheckins: WeeklyCheckin[];
  goals: Goal[];
  swotSnapshots: SwotSnapshot[];
  storedReport?: Partial<MonthlyReport>;
}): MonthlyReport {
  const {
    monthKey,
    currentMonthKey,
    lifeAreas,
    weeklyCheckins,
    goals,
    swotSnapshots,
    storedReport,
  } = params;

  const sortedAreas = [...lifeAreas].sort((a, b) => a.order - b.order);
  const monthCheckins = weeklyCheckins.filter((c) => c.monthKey === monthKey);
  const latestMonthCheckin = getLatestCheckinForMonth(weeklyCheckins, monthKey);
  const prevMonthKey = getPreviousMonthKey(monthKey);
  const prevMonthCheckin = getLatestCheckinForMonth(weeklyCheckins, prevMonthKey);

  const areaSnapshots: AreaSnapshot[] = sortedAreas.map((area) => {
    const currentScore =
      monthKey === currentMonthKey
        ? area.currentScore
        : (latestMonthCheckin?.scores[area.id] ?? area.previousMonthScore);

    const previousScore =
      monthKey === currentMonthKey
        ? (prevMonthCheckin?.scores[area.id] ?? area.previousMonthScore)
        : (prevMonthCheckin?.scores[area.id] ?? Math.max(0, currentScore - 3));

    return {
      areaId: area.id,
      name: area.name,
      color: area.color,
      score: currentScore,
      previousScore,
      delta: currentScore - previousScore,
    };
  });

  const overallScore = computeOverallOutOfTen(areaSnapshots.map((a) => a.score));
  const previousOverallScore = computeOverallOutOfTen(
    areaSnapshots.map((a) => a.previousScore)
  );

  const quarterId = getQuarterForMonth(monthKey);
  const quarterGoals = goals.filter((g) => g.quarter === quarterId);
  const goalsCompleted = quarterGoals.filter((g) => g.completed).length;

  return {
    monthKey,
    label: storedReport?.label ?? formatMonthLabel(monthKey),
    overallScore,
    previousOverallScore,
    grade: scoreToGrade(overallScore),
    checkinCount: monthCheckins.length,
    goalsCompleted,
    goalsTotal: quarterGoals.length,
    areaSnapshots,
    swotShifts: deriveSwotShifts(swotSnapshots, storedReport?.swotShifts ?? []),
    topWin: storedReport?.topWin ?? latestMonthCheckin?.win ?? '',
    keyLesson: storedReport?.keyLesson ?? '',
    nextMonthFocus: storedReport?.nextMonthFocus ?? '',
  };
}

export function getHighlightsFromReport(report: MonthlyReport): {
  biggestJump: AreaSnapshot | null;
  needsAttention: AreaSnapshot | null;
} {
  if (report.areaSnapshots.length === 0) {
    return { biggestJump: null, needsAttention: null };
  }

  const byDeltaDesc = [...report.areaSnapshots].sort(
    (a, b) => b.delta - a.delta || b.score - a.score
  );
  const biggestJump = byDeltaDesc[0];

  const byAttention = [...report.areaSnapshots].sort((a, b) => {
    // Prioritize negative deltas first, then lowest score
    const aPriority = a.delta < 0 ? a.delta * 2 + a.score / 20 : a.score;
    const bPriority = b.delta < 0 ? b.delta * 2 + b.score / 20 : b.score;
    return aPriority - bPriority;
  });
  const needsAttention =
    byAttention.find((a) => a.areaId !== biggestJump.areaId) ?? byAttention[0];

  return { biggestJump, needsAttention };
}

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}
