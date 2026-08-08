import React, { useState } from 'react';
import { 
  RotateCcw, RotateCw, Scissors, Trash2, Check, Pencil, 
  Home, Tv, ChevronDown, Keyboard, Palette, Sun, Moon, Monitor, Sparkles
} from 'lucide-react';
import { AspectRatio } from '../types/editor';
import { useTheme, AppTheme } from '../contexts/ThemeContext';

interface HeaderProps {
  projectName: string;
  setProjectName: (name: string) => void;
  aspectRatio: AspectRatio;
  setAspectRatio: (ratio: AspectRatio) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  timelineZoom: number;
  setTimelineZoom: React.Dispatch<React.SetStateAction<number>>;
  onOpenExport: () => void;
  onClearAll: () => void;
  selectedItemId: string | null;
  onSplitSelected: () => void;
  onDeleteSelected: () => void;
  onGoHome?: () => void;
  onOpenShortcuts?: () => void;
}

const RATIO_OPTIONS: { ratio: AspectRatio; name: string; desc: string }[] = [
  { ratio: '16:9', name: '16:9 Widescreen', desc: 'YouTube, TV, Desktop' },
  { ratio: '9:16', name: '9:16 Portrait', desc: 'TikTok, Reels, Shorts' },
  { ratio: '1:1', name: '1:1 Square', desc: 'Instagram Posts' },
  { ratio: '4:5', name: '4:5 Social', desc: 'Instagram & FB Feed' },
  { ratio: '21:9', name: '21:9 Ultrawide', desc: 'Cinematic Widescreen' },
  { ratio: '4:3', name: '4:3 Standard', desc: 'Classic Display' },
];

const THEME_SWATCHES: { id: AppTheme; name: string; bg: string; accent: string; icon?: any }[] = [
  { id: 'dark', name: 'Dark (Default)', bg: '#0b0c10', accent: '#9fe870' },
  { id: 'light', name: 'Light', bg: '#f1f5f9', accent: '#6366f1' },
  { id: 'midnight', name: 'Midnight', bg: '#0f172a', accent: '#a855f7' },
  { id: 'sunset', name: 'Sunset', bg: '#1e131b', accent: '#f97316' },
  { id: 'auto', name: 'Auto (System)', bg: 'linear-gradient(135deg, #0b0c10 50%, #f1f5f9 50%)', accent: '#3b82f6', icon: Monitor },
];


export const Header: React.FC<HeaderProps> = ({
  projectName,
  setProjectName,
  aspectRatio,
  setAspectRatio,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenExport,
  selectedItemId,
  onSplitSelected,
  onDeleteSelected,
  onGoHome,
  onOpenShortcuts,
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(projectName);
  const [activeNavMode, setActiveNavMode] = useState<'edit' | 'record'>('edit');
  const [isFrameDropdownOpen, setIsFrameDropdownOpen] = useState(false);
  const [isThemeOpen, setIsThemeOpen] = useState(false);

  const { theme, setTheme, setPreviewTheme } = useTheme();

  const handleNameSave = () => {
    if (tempName.trim()) {
      setProjectName(tempName.trim());
    } else {
      setTempName(projectName);
    }
    setIsEditingName(false);
  };

  return (
    <header className="h-14 bg-white border-b border-gray-200 px-4 flex items-center justify-between text-gray-900 select-none z-30 relative shadow-2xs">
      {/* Left: Brand Logo + Project Name + Undo/Redo */}
      <div className="flex items-center space-x-3">
        {/* V / ClipForge Brand Logo Icon */}
        <div 
          onClick={onGoHome}
          className="w-8 h-8 rounded-lg bg-black text-white font-black flex items-center justify-center text-xl tracking-tighter shadow-sm cursor-pointer hover:bg-gray-800 transition"
          title="Back to Home Screen"
        >
          V
        </div>

        {/* Project Name Editable */}
        <div className="flex items-center space-x-1.5">
          {isEditingName ? (
            <div className="flex items-center space-x-1">
              <input
                type="text"
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleNameSave()}
                onBlur={handleNameSave}
                autoFocus
                className="bg-gray-50 border border-gray-300 text-gray-900 text-sm font-semibold px-2 py-1 rounded-md focus:outline-none focus:ring-2 focus:ring-black w-40"
              />
              <button 
                onClick={handleNameSave}
                className="p-1 hover:bg-gray-100 rounded-md text-emerald-600"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setTempName(projectName);
                setIsEditingName(true);
              }}
              className="group flex items-center space-x-1 px-2 py-1 rounded-md hover:bg-gray-100 transition text-sm font-bold text-gray-800"
              title="Click to rename project"
            >
              <span className="truncate max-w-[140px] sm:max-w-xs">{projectName}</span>
              <Pencil className="w-3.5 h-3.5 text-gray-400 group-hover:text-gray-700 transition opacity-0 group-hover:opacity-100" />
            </button>
          )}
        </div>

        {/* Undo / Redo Arrows */}
        <div className="flex items-center space-x-0.5 ml-1">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30 text-gray-600 hover:text-gray-900 transition"
            title="Undo (Ctrl+Z)"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30 text-gray-600 hover:text-gray-900 transition"
            title="Redo (Ctrl+Y)"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {/* Selected Clip Quick Edit split/delete buttons */}
        {selectedItemId && (
          <div className="hidden sm:flex items-center space-x-1 border-l border-gray-200 pl-3 ml-2">
            <button
              onClick={onSplitSelected}
              className="flex items-center space-x-1 px-2 py-1 rounded bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold transition"
              title="Split clip (S)"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Split</span>
            </button>
            <button
              onClick={onDeleteSelected}
              className="flex items-center space-x-1 px-2 py-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold transition"
              title="Delete clip (Del)"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

      {/* Center: Floating Segmented Mode Bar [ 🏠 | Create | Edit | Record ] */}
      <div className="hidden md:flex items-center bg-gray-100/90 border border-gray-200 rounded-full p-1 text-xs font-semibold space-x-1 shadow-2xs">
        <button
          onClick={onGoHome}
          className="p-1.5 rounded-full hover:bg-gray-200 text-gray-600 hover:text-gray-900 transition cursor-pointer"
          title="Home Screen"
        >
          <Home className="w-4 h-4" />
        </button>

        <div className="h-3 w-[1px] bg-gray-300" />

        {/* Video Frame Selector (Left of Edit) */}
        <div className="relative">
          <button
            onClick={() => setIsFrameDropdownOpen(!isFrameDropdownOpen)}
            className={`flex items-center space-x-1.5 px-3 py-1 rounded-full transition text-xs ${
              isFrameDropdownOpen
                ? 'bg-white text-gray-900 font-bold shadow-2xs border border-gray-200'
                : 'text-gray-700 hover:text-gray-900 hover:bg-gray-200/60 font-semibold'
            }`}
            title="Select Video Frame Aspect Ratio"
          >
            <Tv className="w-3.5 h-3.5 text-gray-600" />
            <span>Video Frame</span>
            <span className="text-[10px] font-extrabold bg-gray-200/80 text-gray-800 px-1.5 py-0.2 rounded-md">
              {aspectRatio}
            </span>
            <ChevronDown className="w-3 h-3 text-gray-500" />
          </button>

          {isFrameDropdownOpen && (
            <div className="absolute top-full left-0 mt-2 w-56 bg-white border border-gray-200/90 rounded-2xl shadow-xl py-1.5 z-50 overflow-hidden">
              <div className="px-3 py-1 text-[10px] font-black uppercase text-gray-400 tracking-wider">
                Video Frame Ratio
              </div>
              {RATIO_OPTIONS.map((r) => (
                <button
                  key={r.ratio}
                  onClick={() => {
                    setAspectRatio(r.ratio);
                    setIsFrameDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 text-xs font-semibold hover:bg-gray-100 flex items-center justify-between transition ${
                    aspectRatio === r.ratio ? 'bg-lime-50 text-black font-extrabold' : 'text-gray-700'
                  }`}
                >
                  <div>
                    <div className="font-bold">{r.name}</div>
                    <div className="text-[10px] text-gray-400">{r.desc}</div>
                  </div>
                  {aspectRatio === r.ratio && <div className="w-2 h-2 rounded-full bg-lime-500" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={() => setActiveNavMode('edit')}
          className={`px-3.5 py-1 rounded-full transition ${
            activeNavMode === 'edit'
              ? 'bg-white text-gray-900 font-bold shadow-2xs border border-gray-200'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60'
          }`}
        >
          Edit
        </button>

        <button
          onClick={() => setActiveNavMode('record')}
          className={`px-3 py-1 rounded-full transition ${
            activeNavMode === 'record'
              ? 'bg-white text-gray-900 font-bold shadow-2xs border border-gray-200'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60'
          }`}
        >
          Record
        </button>
      </div>

      {/* Right: Actions & Done/Export Button */}
      <div className="flex items-center space-x-2">
        {/* UI Theme Picker Button */}
        <div className="relative">
          <button
            onClick={() => setIsThemeOpen(!isThemeOpen)}
            className="p-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 hover:text-black font-semibold text-xs flex items-center space-x-1.5 transition cursor-pointer"
            title="Switch UI Theme"
          >
            <Palette className="w-4 h-4 text-purple-600" />
            <span className="hidden sm:inline capitalize">{theme}</span>
            <div 
              className="w-2.5 h-2.5 rounded-full border border-gray-300 shadow-2xs"
              style={{
                background: THEME_SWATCHES.find((s) => s.id === theme)?.bg || '#0b0c10',
              }}
            />
          </button>

          {/* Theme Dropdown Popover */}
          {isThemeOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-2xl shadow-xl p-3 z-50 animate-fadeIn space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                <div className="flex items-center space-x-1.5">
                  <Palette className="w-4 h-4 text-purple-600" />
                  <span className="text-xs font-black text-gray-900">UI Themes</span>
                </div>
                <span className="text-[10px] text-gray-400 font-medium">Hover to preview</span>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {THEME_SWATCHES.map((swatch) => {
                  const isActive = theme === swatch.id;
                  const Icon = swatch.icon;
                  return (
                    <button
                      key={swatch.id}
                      onClick={() => {
                        setTheme(swatch.id);
                        setPreviewTheme(null);
                        setIsThemeOpen(false);
                      }}
                      onMouseEnter={() => setPreviewTheme(swatch.id)}
                      onMouseLeave={() => setPreviewTheme(null)}
                      className={`w-full p-2 rounded-xl border text-xs font-bold transition flex items-center justify-between cursor-pointer ${
                        isActive
                          ? 'bg-purple-50 border-purple-500 text-purple-950 shadow-2xs'
                          : 'bg-white border-gray-100 hover:bg-gray-50 text-gray-800'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <div
                          className="w-5 h-5 rounded-full border border-gray-300 shadow-2xs flex items-center justify-center shrink-0 relative overflow-hidden"
                          style={{ background: swatch.bg }}
                        >
                          {Icon ? (
                            <Icon className="w-3 h-3 text-white z-10" />
                          ) : (
                            <div
                              className="w-2 h-2 rounded-full absolute"
                              style={{ backgroundColor: swatch.accent }}
                            />
                          )}
                        </div>
                        <span>{swatch.name}</span>
                      </div>

                      {isActive && <Check className="w-4 h-4 text-purple-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Keyboard Shortcuts Button */}
        {onOpenShortcuts && (
          <button
            onClick={onOpenShortcuts}
            className="p-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 hover:text-black font-semibold text-xs flex items-center space-x-1.5 transition cursor-pointer"
            title="Keyboard Shortcuts (?)"
          >
            <Keyboard className="w-4 h-4 text-gray-600" />
            <span className="hidden sm:inline">Shortcuts</span>
            <kbd className="hidden lg:inline-block px-1.5 py-0.2 text-[10px] font-mono font-bold bg-white border border-gray-300 rounded text-gray-700">?</kbd>
          </button>
        )}

        {/* Lime Green Done / Export Button */}
        <button
          onClick={onOpenExport}
          className="bg-[#9fe870] hover:bg-[#8ee05b] text-gray-900 font-bold px-4 py-1.5 rounded-lg text-xs flex items-center space-x-1.5 shadow-2xs transition transform active:scale-95 cursor-pointer"
        >
          <Check className="w-4 h-4 stroke-[3]" />
          <span>Done</span>
        </button>
      </div>
    </header>
  );
};
