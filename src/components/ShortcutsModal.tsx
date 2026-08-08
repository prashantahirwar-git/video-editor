import React from 'react';
import { 
  Keyboard, X, Play, Scissors, Trash2, Copy, RotateCcw, 
  RotateCw, Command, Layers, Sparkles 
} from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutGroup {
  category: string;
  items: Array<{
    keys: string[];
    description: string;
    icon?: React.ReactNode;
  }>;
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    category: 'Playback & Navigation',
    items: [
      { keys: ['Space'], description: 'Play / Pause Video Playback', icon: <Play className="w-3.5 h-3.5 text-lime-600 fill-lime-600" /> },
      { keys: ['Esc'], description: 'Close Modals / Deselect Active Clip', icon: <X className="w-3.5 h-3.5 text-gray-500" /> },
      { keys: ['?'], description: 'Toggle Keyboard Shortcuts Help', icon: <Keyboard className="w-3.5 h-3.5 text-indigo-500" /> },
    ],
  },
  {
    category: 'Clip Editing & Splitting',
    items: [
      { keys: ['S'], description: 'Split Selected Clip at Playhead', icon: <Scissors className="w-3.5 h-3.5 text-sky-500" /> },
      { keys: ['Delete', 'Backspace'], description: 'Delete Selected Clip', icon: <Trash2 className="w-3.5 h-3.5 text-rose-500" /> },
      { keys: ['Ctrl', 'D'], description: 'Duplicate Selected Clip', icon: <Layers className="w-3.5 h-3.5 text-purple-500" /> },
    ],
  },
  {
    category: 'History & Clipboard',
    items: [
      { keys: ['Ctrl', 'Z'], description: 'Undo Last Action', icon: <RotateCcw className="w-3.5 h-3.5 text-amber-500" /> },
      { keys: ['Ctrl', 'Y'], description: 'Redo Action', icon: <RotateCw className="w-3.5 h-3.5 text-amber-500" /> },
      { keys: ['Ctrl', 'C'], description: 'Copy Selected Clip', icon: <Copy className="w-3.5 h-3.5 text-blue-500" /> },
      { keys: ['Ctrl', 'V'], description: 'Paste Copied Clip', icon: <Command className="w-3.5 h-3.5 text-emerald-500" /> },
    ],
  },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div 
        className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 flex flex-col space-y-5 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-3.5">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-[#9fe870] font-black flex items-center justify-center shadow-xs">
              <Keyboard className="w-5 h-5 text-[#9fe870]" />
            </div>
            <div>
              <h3 className="text-base font-black text-gray-900 flex items-center space-x-2">
                <span>Keyboard Shortcuts</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-lime-100 text-gray-900 font-bold">
                  Quick Reference
                </span>
              </h3>
              <p className="text-xs text-gray-500 font-medium">Speed up your video editing workflow</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Groups */}
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.category} className="space-y-2">
              <h4 className="text-xs font-black uppercase text-gray-400 tracking-wider">
                {group.category}
              </h4>
              <div className="bg-gray-50 rounded-xl p-2 border border-gray-200/80 divide-y divide-gray-200/60">
                {group.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2 px-2.5">
                    <div className="flex items-center space-x-2 text-xs font-bold text-gray-800">
                      {item.icon}
                      <span>{item.description}</span>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0">
                      {item.keys.map((k, kIdx) => (
                        <React.Fragment key={kIdx}>
                          {kIdx > 0 && <span className="text-gray-400 text-[10px] font-bold">+</span>}
                          <kbd className="px-2 py-1 bg-white border border-gray-300 rounded-md text-[11px] font-mono font-extrabold text-gray-900 shadow-2xs">
                            {k}
                          </kbd>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer tip */}
        <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-1.5">
            <Sparkles className="w-3.5 h-3.5 text-lime-600" />
            <span className="font-semibold text-gray-700">Tip: Press <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-300 rounded text-[10px] font-mono font-bold text-gray-900">?</kbd> anytime to open this guide</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-gray-900 hover:bg-black text-white font-bold text-xs transition cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
