import React from 'react';
import { COLORS } from './tokens';
import { useSettingsStore } from '@/store/settingsStore';
import { getVariantConfig } from '@/config/variants';

interface ThemeContextValue {
  accentColor: string;
  setAccentColor: (color: string) => void;
}

const ThemeContext = React.createContext<ThemeContextValue | null>(null);

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const variant = useSettingsStore((s) => s.variant);
  const [accentColor, setAccentColor] = React.useState(() =>
    getVariantConfig(variant).accentColor ?? COLORS.accentPrimary,
  );

  React.useEffect(() => {
    setAccentColor(getVariantConfig(variant).accentColor ?? COLORS.accentPrimary);
  }, [variant]);

  const value = React.useMemo(
    () => ({ accentColor, setAccentColor }),
    [accentColor],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const context = React.useContext(ThemeContext);
  if (!context) {
    throw new Error('useAppTheme must be used within ThemeProvider');
  }
  return context;
}
