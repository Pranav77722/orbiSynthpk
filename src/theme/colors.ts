export const colors = {
  void: '#000000',
  abyss: '#050508',
  obsidian: '#0C0C12',
  graphite: '#141420',
  carbon: '#1E1E2E',
  ash: '#2A2A3E',
  smoke: '#3D3D55',
  navBackground: '#0a0f14',
  navBorder: '#1a2332',
  navActive: '#00d4ff',
  navInactive: '#4a5568',

  plasma: '#0FF4C6',
  plasmaFaint: 'rgba(15, 244, 198, 0.08)',
  plasmaMid: 'rgba(15, 244, 198, 0.20)',
  plasmaGlow: 'rgba(15, 244, 198, 0.40)',

  techPulse: '#A78BFA',
  financeArc: '#34D399',
  commodityFlare: '#F59E0B',
  happyBloom: '#FB7185',

  critical: '#FF1744',
  criticalFaint: 'rgba(255, 23, 68, 0.12)',
  criticalMid: 'rgba(255, 23, 68, 0.25)',
  criticalGlow: 'rgba(255, 23, 68, 0.50)',

  high: '#FF6D00',
  highFaint: 'rgba(255, 109, 0, 0.12)',
  highMid: 'rgba(255, 109, 0, 0.25)',

  medium: '#FFD600',
  mediumFaint: 'rgba(255, 214, 0, 0.10)',
  mediumMid: 'rgba(255, 214, 0, 0.22)',

  low: '#00E676',
  lowFaint: 'rgba(0, 230, 118, 0.10)',
  lowMid: 'rgba(0, 230, 118, 0.20)',

  info: '#40C4FF',
  infoFaint: 'rgba(64, 196, 255, 0.10)',
  infoMid: 'rgba(64, 196, 255, 0.22)',

  textPrimary: '#F0F0F8',
  textSecondary: '#8888AA',
  textMuted: '#50506A',
  textDisabled: '#333344',

  liveGreen: '#00E676',
  liveRed: '#FF1744',

  bullish: '#00E676',
  bearish: '#FF1744',
  neutral: '#8888AA',
} as const;

export type DesignColor = keyof typeof colors;
