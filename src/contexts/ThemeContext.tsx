import React, { createContext, useContext, useEffect, useState } from 'react';

export type AppTheme = 'light' | 'dark' | 'midnight' | 'sunset' | 'auto';
export type ResolvedTheme = 'light' | 'dark' | 'midnight' | 'sunset';

export interface ThemeSuggestion {
  suggestedTheme: ResolvedTheme;
  themeName: string;
  reason: string;
  sourceImageName?: string;
  previewColor?: string;
}

interface ThemeContextType {
  theme: AppTheme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: AppTheme) => void;
  previewTheme: AppTheme | null;
  setPreviewTheme: (theme: AppTheme | null) => void;
  themeSuggestion: ThemeSuggestion | null;
  setThemeSuggestion: (suggestion: ThemeSuggestion | null) => void;
  applySuggestion: () => void;
  dismissSuggestion: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'clipforge_ui_theme';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved && ['light', 'dark', 'midnight', 'sunset', 'auto'].includes(saved)) {
        return saved as AppTheme;
      }
    } catch {
      // Fallback if localStorage fails
    }
    return 'dark';
  });

  const [previewTheme, setPreviewTheme] = useState<AppTheme | null>(null);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('dark');
  const [themeSuggestion, setThemeSuggestionState] = useState<ThemeSuggestion | null>(null);

  useEffect(() => {
    const activeThemeToResolve = previewTheme || theme;

    const calculateResolved = (): ResolvedTheme => {
      if (activeThemeToResolve === 'auto') {
        const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        return isDark ? 'dark' : 'light';
      }
      return activeThemeToResolve as ResolvedTheme;
    };

    const currentResolved = calculateResolved();
    setResolvedTheme(currentResolved);

    // Update document root classes
    const root = document.documentElement;
    root.classList.remove('theme-dark', 'theme-light', 'theme-midnight', 'theme-sunset', 'dark', 'light', 'midnight', 'sunset');
    root.classList.add(`theme-${currentResolved}`, currentResolved);

    // If theme suggestion matches current resolved theme, clear suggestion
    if (themeSuggestion && themeSuggestion.suggestedTheme === currentResolved) {
      setThemeSuggestionState(null);
    }

    // Setup listener for auto mode if needed
    if (activeThemeToResolve === 'auto') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => {
        const updatedResolved = mediaQuery.matches ? 'dark' : 'light';
        setResolvedTheme(updatedResolved);
        root.classList.remove('theme-dark', 'theme-light', 'theme-midnight', 'theme-sunset', 'dark', 'light', 'midnight', 'sunset');
        root.classList.add(`theme-${updatedResolved}`, updatedResolved);
      };

      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [theme, previewTheme]);

  const setTheme = (newTheme: AppTheme) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, newTheme);
    } catch {
      // Ignore storage errors
    }
  };

  const setThemeSuggestion = (suggestion: ThemeSuggestion | null) => {
    if (suggestion && suggestion.suggestedTheme === resolvedTheme) {
      setThemeSuggestionState(null);
      return;
    }
    setThemeSuggestionState(suggestion);
  };

  const applySuggestion = () => {
    if (themeSuggestion) {
      setTheme(themeSuggestion.suggestedTheme);
      setThemeSuggestionState(null);
    }
  };

  const dismissSuggestion = () => {
    setThemeSuggestionState(null);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        previewTheme,
        setPreviewTheme,
        themeSuggestion,
        setThemeSuggestion,
        applySuggestion,
        dismissSuggestion,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
