export const colors = {
  background: '#09090B',
  surface: '#141416',
  elevated: '#1C1C20',
  accent: '#E50935',
  text: '#F5F5F7',
  secondary: '#96969F',
  border: '#27272A',
  success: '#34A853',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

// iOS picks SF Pro Display or SF Pro Text from the system font by size.
export const type = {
  largeTitle: { fontSize: 32, lineHeight: 38, fontWeight: '700' },
  title: { fontSize: 20, lineHeight: 25, fontWeight: '600' },
  headline: { fontSize: 16, lineHeight: 21, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  callout: { fontSize: 14, lineHeight: 19, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const;

export type ColorName = keyof typeof colors;
export type TypeName = keyof typeof type;
