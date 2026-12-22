import type { LifeOsDataset } from '@/types/lifeOs';

export const CURRENT_QUARTER_ID = '2026-Q4';
export const CURRENT_QUARTER_LABEL = 'Q4 2026';
export const CURRENT_MONTH_KEY = '2026-12';

export function createSeedDataset(): LifeOsDataset {
  return {
    photoMoments: [],
    lifeAreas: [
      {
        id: 'health',
        name: 'Health',
        currentScore: 84,
        previousMonthScore: 78,
        color: '#4ADE80',
        order: 0,
      },
      {
        id: 'career',
        name: 'Career',
        currentScore: 82,
        previousMonthScore: 79,
        color: '#F5A623',
        order: 1,
      },
      {
        id: 'finance',
        name: 'Finance',
        currentScore: 76,
        previousMonthScore: 74,
        color: '#60A5FA',
        order: 2,
      },
      {
        id: 'learning',
        name: 'Learning',
        currentScore: 80,
        previousMonthScore: 73,
        color: '#A78BFA',
        order: 3,
      },
      {
        id: 'relationships',
        name: 'Relationships',
        currentScore: 71,
        previousMonthScore: 73,
        color: '#FB923C',
        order: 4,
      },
      {
        id: 'mindset',
        name: 'Mindset',
        currentScore: 77,
        previousMonthScore: 69,
        color: '#34D399',
        order: 5,
      },
    ],

    weeklyCheckins: [
      // December 2026 (4/4 weeks)
      {
        id: 'chk-2026-12-21',
        date: '2026-12-21',
        monthKey: '2026-12',
        scores: {
          health: 84,
          career: 82,
          finance: 76,
          learning: 80,
          relationships: 71,
          mindset: 77,
        },
        win: 'Protected four 90-minute deep-work mornings and hit 5/5 strength sessions without late-night scrolling.',
        blocker: 'Skipped two planned catch-up calls with close friends during sprint wrap-up.',
        createdAt: '2026-12-21T19:30:00.000Z',
      },
      {
        id: 'chk-2026-12-14',
        date: '2026-12-14',
        monthKey: '2026-12',
        scores: {
          health: 82,
          career: 81,
          finance: 75,
          learning: 79,
          relationships: 72,
          mindset: 76,
        },
        win: 'Shipped the Q4 architecture RFC ahead of schedule and finished my systems design notes.',
        blocker: 'Evening energy dipped mid-week after back-to-back afternoons of meetings.',
        createdAt: '2026-12-14T19:15:00.000Z',
      },
      {
        id: 'chk-2026-12-07',
        date: '2026-12-07',
        monthKey: '2026-12',
        scores: {
          health: 81,
          career: 80,
          finance: 75,
          learning: 78,
          relationships: 70,
          mindset: 74,
        },
        win: 'Automated monthly index-fund transfer and completed year-end tax-loss review.',
        blocker: 'Need firmer boundaries around Sunday afternoon email checks.',
        createdAt: '2026-12-07T18:50:00.000Z',
      },
      {
        id: 'chk-2026-12-01',
        date: '2026-12-01',
        monthKey: '2026-12',
        scores: {
          health: 80,
          career: 79,
          finance: 74,
          learning: 76,
          relationships: 72,
          mindset: 73,
        },
        win: 'Closed November with a clean weekly reflection and 10:30 PM wind-down habit intact.',
        blocker: 'Holiday travel logistics created small bursts of scattered focus.',
        createdAt: '2026-12-01T19:00:00.000Z',
      },

      // November 2026 (4/4 weeks)
      {
        id: 'chk-2026-11-24',
        date: '2026-11-24',
        monthKey: '2026-11',
        scores: {
          health: 78,
          career: 79,
          finance: 74,
          learning: 73,
          relationships: 73,
          mindset: 69,
        },
        win: 'Hosted dinner for three close friends and wrapped up the core product milestone.',
        blocker: 'Reading cadence slipped to two evenings instead of daily 30-minute blocks.',
        createdAt: '2026-11-24T20:00:00.000Z',
      },
      {
        id: 'chk-2026-11-17',
        date: '2026-11-17',
        monthKey: '2026-11',
        scores: {
          health: 77,
          career: 78,
          finance: 73,
          learning: 72,
          relationships: 74,
          mindset: 68,
        },
        win: 'Started a 10-minute morning walk before checking phone notifications.',
        blocker: 'Context switching between three parallel workstreams drained afternoon clarity.',
        createdAt: '2026-11-17T19:40:00.000Z',
      },
      {
        id: 'chk-2026-11-10',
        date: '2026-11-10',
        monthKey: '2026-11',
        scores: {
          health: 76,
          career: 77,
          finance: 73,
          learning: 71,
          relationships: 72,
          mindset: 67,
        },
        win: 'Audited recurring subscriptions and redirected savings to emergency reserve.',
        blocker: 'Late caffeine twice this week shortened deep sleep.',
        createdAt: '2026-11-10T19:20:00.000Z',
      },
      {
        id: 'chk-2026-11-03',
        date: '2026-11-03',
        monthKey: '2026-11',
        scores: {
          health: 75,
          career: 76,
          finance: 72,
          learning: 70,
          relationships: 73,
          mindset: 67,
        },
        win: 'Set clear Q4 scope with leadership so weekends stay completely protected.',
        blocker: 'Over-scheduled mid-week errands.',
        createdAt: '2026-11-03T19:10:00.000Z',
      },

      // October 2026 (3/4 weeks)
      {
        id: 'chk-2026-10-27',
        date: '2026-10-27',
        monthKey: '2026-10',
        scores: {
          health: 72,
          career: 75,
          finance: 71,
          learning: 68,
          relationships: 74,
          mindset: 66,
        },
        win: 'Completed Q3 retrospective and trimmed quarterly goals down to four essentials.',
        blocker: 'Inconsistent bedtime still dragging morning energy below 75%.',
        createdAt: '2026-10-27T19:00:00.000Z',
      },
      {
        id: 'chk-2026-10-18',
        date: '2026-10-18',
        monthKey: '2026-10',
        scores: {
          health: 71,
          career: 74,
          finance: 70,
          learning: 67,
          relationships: 75,
          mindset: 65,
        },
        win: 'Weekend hiking trip reset mental clarity and deepened family connection.',
        blocker: 'Let inbox dictate the first hour of Monday and Tuesday.',
        createdAt: '2026-10-18T18:30:00.000Z',
      },
      {
        id: 'chk-2026-10-06',
        date: '2026-10-06',
        monthKey: '2026-10',
        scores: {
          health: 70,
          career: 74,
          finance: 70,
          learning: 66,
          relationships: 73,
          mindset: 64,
        },
        win: 'Kicked off Q4 with clean personal dashboard and realistic weekly cadence.',
        blocker: 'No dedicated study slot on calendar yet.',
        createdAt: '2026-10-06T19:00:00.000Z',
      },
    ],

    swotSnapshots: [
      {
        id: '2026-Q4',
        quarterLabel: 'Q4 2026',
        strengths: [
          'Consistent 10:30 PM sleep routine & morning training',
          'High-leverage deep work blocks before noon',
          'Calm weekly review rhythm that catches drift early',
        ],
        weaknesses: [
          'Proactive outreach to close friends slips during busy sprints',
          'Saying yes to low-impact advisory requests too quickly',
        ],
        opportunities: [
          'Lead cross-org architecture initiative opening in Q1',
          'Publish distilled engineering essays to compound network',
          'Automate quarterly portfolio rebalancing & tax prep',
        ],
        threats: [
          'Year-end deadline compression eroding recovery days',
          'Subtle digital fragmentation from evening news feeds',
        ],
        actions: [
          {
            id: 'act-q4-1',
            pairType: 'SO',
            text: 'Use protected morning blocks to draft the Q1 architecture vision memo',
            areaId: 'career',
            promotedToGoalId: 'goal-1',
          },
          {
            id: 'act-q4-2',
            pairType: 'WO',
            text: 'Schedule two standing Friday walks or dinners with close friends each month',
            areaId: 'relationships',
          },
          {
            id: 'act-q4-3',
            pairType: 'ST',
            text: 'Keep phone outside the bedroom after 10 PM to protect sleep recovery',
            areaId: 'mindset',
          },
        ],
        updatedAt: '2026-12-18T16:00:00.000Z',
      },
      {
        id: '2026-Q3',
        quarterLabel: 'Q3 2026',
        strengths: [
          'Strong technical execution under ambiguity',
          'Disciplined savings rate above 35%',
        ],
        weaknesses: [
          'Inconsistent sleep routine & skipped morning workouts',
          'No protected weekly reflection cadence',
          'Over-committing to too many parallel side projects',
        ],
        opportunities: [
          'Build a lightweight personal operating system for weekly check-ins',
          'Take ownership of flagship mobile reliability track',
        ],
        threats: [
          'Quiet burnout from unbuffered back-to-back sprints',
          'Neglecting long-term learning for urgent tickets',
        ],
        actions: [
          {
            id: 'act-q3-1',
            pairType: 'WO',
            text: 'Run a 60-second Sunday check-in every week for 12 weeks straight',
            areaId: 'mindset',
            promotedToGoalId: 'goal-q3-1',
          },
          {
            id: 'act-q3-2',
            pairType: 'WT',
            text: 'Cap active quarterly goals at four and archive low-leverage projects',
            areaId: 'career',
          },
        ],
        updatedAt: '2026-09-28T18:00:00.000Z',
      },
    ],

    goals: [
      {
        id: 'goal-1',
        title: 'Finalize & socialize Q1 platform architecture vision',
        areaId: 'career',
        quarter: '2026-Q4',
        progress: 85,
        completed: false,
        linkedSwotActionId: 'act-q4-1',
        createdAt: '2026-10-04T10:00:00.000Z',
      },
      {
        id: 'goal-2',
        title: 'Complete 48 strength & zone-2 workouts this quarter',
        areaId: 'health',
        quarter: '2026-Q4',
        progress: 92,
        completed: false,
        createdAt: '2026-10-04T10:15:00.000Z',
      },
      {
        id: 'goal-3',
        title: 'Finish 2 deep technical books with written syntheses',
        areaId: 'learning',
        quarter: '2026-Q4',
        progress: 70,
        completed: false,
        createdAt: '2026-10-06T12:00:00.000Z',
      },
      {
        id: 'goal-4',
        title: 'Automate monthly investments & complete year-end tax audit',
        areaId: 'finance',
        quarter: '2026-Q4',
        progress: 100,
        completed: true,
        createdAt: '2026-10-05T09:00:00.000Z',
      },
      {
        id: 'goal-q3-1',
        title: 'Maintain 12 consecutive Sunday check-ins',
        areaId: 'mindset',
        quarter: '2026-Q3',
        progress: 100,
        completed: true,
        linkedSwotActionId: 'act-q3-1',
        createdAt: '2026-07-02T09:00:00.000Z',
      },
    ],

    monthlyReports: {
      '2026-12': {
        monthKey: '2026-12',
        label: 'Dec 2026',
        overallScore: 7.8,
        previousOverallScore: 7.4,
        grade: 'A-',
        checkinCount: 4,
        goalsCompleted: 1,
        goalsTotal: 4,
        areaSnapshots: [],
        swotShifts: [
          'Weakness → Strength: Sleep & morning training routine stabilized',
          'Weakness → Strength: Weekly review rhythm now self-sustaining',
          'Active focus: Protect intentional social time during peak sprints',
        ],
        topWin:
          'Locked in a calm 10:30 PM shutdown routine that lifted both Health (+6%) and Mindset (+8%) without working fewer deep hours.',
        keyLesson:
          'Energy management compounds faster than calendar optimization—protecting mornings solved half my afternoon friction.',
        nextMonthFocus:
          'Book two recurring friend catch-ups on the calendar before January sprint planning fills every evening.',
      },
      '2026-11': {
        monthKey: '2026-11',
        label: 'Nov 2026',
        overallScore: 7.4,
        previousOverallScore: 7.0,
        grade: 'B+',
        checkinCount: 4,
        goalsCompleted: 1,
        goalsTotal: 4,
        areaSnapshots: [],
        swotShifts: [
          'Built 4-week consecutive check-in streak',
          'Reduced parallel workstreams from 5 to 2',
        ],
        topWin:
          'Hit all four weekly check-ins and shipped the core Q4 product milestone without sacrificing weekends.',
        keyLesson:
          'Saying no early prevents resentment later; two focused priorities beat five lukewarm ones.',
        nextMonthFocus:
          'Eliminate late-night phone browsing and close out year-end financial automation.',
      },
      '2026-10': {
        monthKey: '2026-10',
        label: 'Oct 2026',
        overallScore: 7.0,
        previousOverallScore: 6.8,
        grade: 'B',
        checkinCount: 3,
        goalsCompleted: 0,
        goalsTotal: 4,
        areaSnapshots: [],
        swotShifts: [
          'Archived Q3 SWOT and trimmed Q4 goal list to four essentials',
          'Identified bedtime drift as root bottleneck for Mindset',
        ],
        topWin:
          'Reset personal operating cadence and returned from the October hike with sharp Q4 priorities.',
        keyLesson:
          'Unscheduled learning never happens—study blocks need the same calendar protection as client meetings.',
        nextMonthFocus:
          'Establish a phone-free morning walk and lock in a Sunday reflection habit.',
      },
    },
  };
}
