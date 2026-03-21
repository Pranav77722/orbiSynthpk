import { Platform } from 'react-native';

export const fonts = {
  mono: Platform.select({ android: 'monospace', default: 'monospace' }),
  monoBold: Platform.select({ android: 'monospace', default: 'monospace' }),
  sans: Platform.select({ android: 'sans-serif', default: 'sans-serif' }),
  sansMed: Platform.select({ android: 'sans-serif-medium', default: 'sans-serif' }),
  sansBold: Platform.select({ android: 'sans-serif', default: 'sans-serif' }),
  sansLight: Platform.select({ android: 'sans-serif-light', default: 'sans-serif' }),
};

export const typography = {
  displayXL: { fontFamily: fonts.monoBold, fontSize: 28, letterSpacing: 3, textTransform: 'uppercase' as const },
  displayL: { fontFamily: fonts.monoBold, fontSize: 22, letterSpacing: 2, textTransform: 'uppercase' as const },

  headlineL: { fontFamily: fonts.sansBold, fontSize: 17, lineHeight: 24, letterSpacing: -0.3 },
  headlineM: { fontFamily: fonts.sansMed, fontSize: 15, lineHeight: 22, letterSpacing: -0.2 },
  headlineS: { fontFamily: fonts.sansMed, fontSize: 13, lineHeight: 19, letterSpacing: 0 },

  dataXL: { fontFamily: fonts.monoBold, fontSize: 32, letterSpacing: -1 },
  dataL: { fontFamily: fonts.monoBold, fontSize: 24, letterSpacing: -0.5 },
  dataM: { fontFamily: fonts.mono, fontSize: 18, letterSpacing: 0 },
  dataS: { fontFamily: fonts.mono, fontSize: 13, letterSpacing: 0.5 },
  dataXS: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 0.5 },

  labelL: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase' as const },
  labelM: { fontFamily: fonts.sansBold, fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase' as const },
  labelS: { fontFamily: fonts.sansMed, fontSize: 9, letterSpacing: 1.0, textTransform: 'uppercase' as const },

  bodyL: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 23 },
  bodyM: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 20 },
  bodyS: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 18 },

  micro: { fontFamily: fonts.sansLight, fontSize: 11, letterSpacing: 0.3 },
} as const;
