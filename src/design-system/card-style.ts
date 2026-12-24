import { colors, radii } from '@/design-system/tokens';

export const cardSurface = {
  borderRadius: radii.lg,
  borderWidth: 1,
  borderColor: '#E3E9F0',
  backgroundColor: colors.white,
  shadowColor: colors.navy,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.055,
  shadowRadius: 7,
  elevation: 1,
} as const;

export const iconTones = [
  { backgroundColor: '#EDF3F9', color: '#315F8B' },
  { backgroundColor: '#F7EEEE', color: '#98545A' },
  { backgroundColor: '#EAF3EE', color: '#47745A' },
  { backgroundColor: '#F6F0E6', color: '#896C3F' },
  { backgroundColor: '#F0EDF6', color: '#685A89' },
  { backgroundColor: '#EAF2F2', color: '#467274' },
] as const;
