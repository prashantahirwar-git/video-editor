import React from 'react';
import { Sparkles, Check, X, Palette } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

export const ThemeSuggestionBanner: React.FC = () => {
  const { themeSuggestion, applySuggestion, dismissSuggestion, resolvedTheme } = useTheme();

  if (!themeSuggestion || themeSuggestion.suggestedTheme === resolvedTheme) {
    return null;
  }

  return (
    <div className="fixed top-14 left-1/2 transform -translate-x-1/2 z-50 animate-fadeIn pointer-events-auto max-w-md w-full px-4">
      <div className="bg-white/95 backdrop-blur-md border border-purple-200/80 shadow-xl rounded-2xl p-3 flex items-center justify-between space-x-3 text-xs text-gray-900 border-l-4 border-l-purple-600">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="p-1.5 rounded-xl bg-purple-100 text-purple-700 shrink-0">
            <Palette className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center space-x-1.5">
              <span className="font-extrabold truncate">
                Switch to <span className="text-purple-700 underline font-black">{themeSuggestion.themeName}</span> theme?
              </span>
              <span className="px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider bg-purple-100 text-purple-900 rounded-md shrink-0">
                Auto Match
              </span>
            </div>
            <p className="text-[11px] text-gray-500 truncate mt-0.5">
              {themeSuggestion.reason}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-1.5 shrink-0">
          <button
            onClick={applySuggestion}
            className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-extrabold rounded-xl transition flex items-center space-x-1 shadow-2xs cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Apply</span>
          </button>
          <button
            onClick={dismissSuggestion}
            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition cursor-pointer"
            title="Dismiss suggestion"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
