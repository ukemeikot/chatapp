export const colors = {
  bg: '#FFFFFF',
  surface: '#F5F6F8',
  surfaceAlt: '#EEF0F3',
  border: '#E2E5EA',

  text: '#0B0D12',
  textMuted: '#6B7280',
  textInverse: '#FFFFFF',

  primary: '#222222',
  primaryPressed: '#000000',
  primaryText: '#FFFFFF',

  bubbleMine: '#222222',
  bubbleMineText: '#FFFFFF',
  bubbleTheirs: '#EEF0F3',
  bubbleTheirsText: '#0B0D12',

  danger: '#D92D20',
  success: '#12B76A',

  placeholder: '#9AA0A6',
} as const;

export type ColorKey = keyof typeof colors;
