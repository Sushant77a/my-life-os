import { Platform, type TextStyle } from 'react-native';

export const COLORS = {
  // Surfaces
  bg: '#0F1115',
  card: '#181B22',
  cardElevated: '#1F232D',
  cardPressed: '#232834',
  border: '#262A34',
  borderSubtle: '#1E222B',

  // Typography
  textPrimary: '#F3F4F6',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',

  // Primary focus accent
  accent: '#F5A623',
  accentSoft: 'rgba(245, 166, 35, 0.14)',
  accentBorder: 'rgba(245, 166, 35, 0.35)',

  // Semantic accents
  positive: '#4ADE80',
  positiveSoft: 'rgba(74, 222, 128, 0.14)',
  positiveBorder: 'rgba(74, 222, 128, 0.30)',

  warning: '#FB923C',
  warningSoft: 'rgba(251, 146, 60, 0.14)',
  warningBorder: 'rgba(251, 146, 60, 0.30)',

  opportunity: '#60A5FA',
  opportunitySoft: 'rgba(96, 165, 250, 0.14)',
  opportunityBorder: 'rgba(96, 165, 250, 0.30)',

  risk: '#F87171',
  riskSoft: 'rgba(248, 113, 113, 0.14)',
  riskBorder: 'rgba(248, 113, 113, 0.30)',

  // Radar comparison line
  previousPolygon: '#6B7280',
} as const;

export const SWOT_THEME = {
  strengths: {
    label: 'Strengths',
    short: 'S',
    color: COLORS.positive,
    softBg: COLORS.positiveSoft,
    border: COLORS.positiveBorder,
    placeholder: 'What gave you leverage or energy?',
  },
  weaknesses: {
    label: 'Weaknesses',
    short: 'W',
    color: COLORS.warning,
    softBg: COLORS.warningSoft,
    border: COLORS.warningBorder,
    placeholder: 'Where is friction quietly compounding?',
  },
  opportunities: {
    label: 'Opportunities',
    short: 'O',
    color: COLORS.opportunity,
    softBg: COLORS.opportunitySoft,
    border: COLORS.opportunityBorder,
    placeholder: 'What tailwinds or openings exist now?',
  },
  threats: {
    label: 'Threats',
    short: 'T',
    color: COLORS.risk,
    softBg: COLORS.riskSoft,
    border: COLORS.riskBorder,
    placeholder: 'What external risk could derail momentum?',
  },
} as const;

export const TABULAR_NUMS: TextStyle = {
  fontVariant: ['tabular-nums'],
};

export const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});
