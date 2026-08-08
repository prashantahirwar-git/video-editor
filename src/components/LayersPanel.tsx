import React, { useState } from 'react';
import { 
  Layers, Eye, EyeOff, Lock, Unlock, ArrowUp, ArrowDown, 
  Trash2, Copy, Move, Blend, Circle, Star, Heart, Square, 
  Video, Image as ImageIcon, Type, Music, Sparkles, ChevronRight, Search
} from 'lucide-react';
import { TimelineItem, Track } from '../types/editor';

interface LayersPanelProps {
  items: TimelineItem[];
  tracks: Track[];
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
  onUpdateItem: (id: string, updates: Partial<TimelineItem>) => void;
  onUpdateTrack?: (trackId: string, updates: Partial<Track>) => void;
  onReorderTracks?: (newTracks: Track[]) => void;
  onDeleteSelected?: () => void;
  onDuplicateSelected?: () => void;
}

export const LayersPanel: React.FC<LayersPanelProps> = ({
  items,
  tracks,
  selectedItemId,
  setSelectedItemId,
  onUpdateItem,
  onUpdateTrack,
  onReorderTracks,
  onDeleteSelected,
  onDuplicateSelected,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [draggedTrackIndex, setDraggedTrackIndex] = useState<number | null>(null);

  // Sort tracks by index descending (highest layer on top of stack)
  const sortedTracks = [...tracks].sort((a, b) => b.index - a.index);

  const handleToggleTrackVisibility = (trackId: string, currentVisible: boolean) => {
    if (onUpdateTrack) {
      onUpdateTrack(trackId, { visible: !currentVisible });
    }
  };

  const handleToggleTrackLock = (trackId: string, currentLocked: boolean) => {
    if (onUpdateTrack) {
      onUpdateTrack(trackId, { locked: !currentLocked });
    }
  };

  const handleMoveTrackLayer = (trackIndexInSorted: number, direction: 'up' | 'down') => {
    const targetSortedIndex = direction === 'up' ? trackIndexInSorted - 1 : trackIndexInSorted + 1;
    if (targetSortedIndex < 0 || targetSortedIndex >= sortedTracks.length) return;

    const trackA = sortedTracks[trackIndexInSorted];
    const trackB = sortedTracks[targetSortedIndex];

    // Swap indices
    if (onUpdateTrack) {
      const tempIndex = trackA.index;
      onUpdateTrack(trackA.id, { index: trackB.index });
      onUpdateTrack(trackB.id, { index: tempIndex });
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'video': return <Video className="w-4 h-4 text-blue-500 shrink-0" />;
      case 'image': return <ImageIcon className="w-4 h-4 text-emerald-500 shrink-0" />;
      case 'text': return <Type className="w-4 h-4 text-purple-500 shrink-0" />;
      case 'audio': return <Music className="w-4 h-4 text-amber-500 shrink-0" />;
      case 'element': return <Sparkles className="w-4 h-4 text-pink-500 shrink-0" />;
      default: return <Square className="w-4 h-4 text-gray-500 shrink-0" />;
    }
  };

  return (
    <div className="flex flex-col h-full bg-white text-gray-900 border-r border-gray-200">
      {/* Panel Header */}
      <div className="p-3 border-b border-gray-200 bg-gray-50/50 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Layers className="w-4 h-4 text-purple-600" />
          <h3 className="font-extrabold text-xs tracking-wide uppercase text-gray-800">Layers & Hierarchy</h3>
        </div>
        <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-purple-100 text-purple-800 rounded-full">
          {items.length} {items.length === 1 ? 'Layer' : 'Layers'}
        </span>
      </div>

      {/* Search Input */}
      <div className="p-2 border-b border-gray-100 bg-white">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 transform -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search layers..."
            className="w-full pl-8 pr-3 py-1.5 bg-gray-100 border border-transparent rounded-xl text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:bg-white focus:border-purple-500 transition"
          />
        </div>
      </div>

      {/* Layers List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {sortedTracks.map((track, trackSortedIdx) => {
          const trackItems = items.filter(
            (i) => i.trackId === track.id && i.name.toLowerCase().includes(searchQuery.toLowerCase())
          );

          if (searchQuery && trackItems.length === 0) return null;

          return (
            <div
              key={track.id}
              className={`rounded-2xl border transition-all ${
                track.locked ? 'bg-gray-50/80 border-gray-200' : 'bg-white border-gray-200 shadow-2xs hover:border-purple-300'
              }`}
            >
              {/* Track Header / Layer Control */}
              <div className="p-2.5 bg-gray-50/70 rounded-t-2xl border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center space-x-2 min-w-0">
                  <span className="text-[10px] font-mono font-extrabold text-gray-400 bg-gray-200/60 px-1.5 py-0.5 rounded">
                    L{track.index + 1}
                  </span>
                  <span className="text-xs font-bold text-gray-800 truncate">
                    {track.name || `Track ${track.index + 1}`}
                  </span>
                </div>

                <div className="flex items-center space-x-1 shrink-0">
                  {/* Layer Order Up/Down */}
                  <button
                    disabled={trackSortedIdx === 0}
                    onClick={() => handleMoveTrackLayer(trackSortedIdx, 'up')}
                    className="p-1 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition disabled:opacity-30 cursor-pointer"
                    title="Move Layer Up (Bring Forward)"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    disabled={trackSortedIdx === sortedTracks.length - 1}
                    onClick={() => handleMoveTrackLayer(trackSortedIdx, 'down')}
                    className="p-1 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition disabled:opacity-30 cursor-pointer"
                    title="Move Layer Down (Send Backward)"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>

                  {/* Visibility Toggle */}
                  <button
                    onClick={() => handleToggleTrackVisibility(track.id, track.visible)}
                    className={`p-1 rounded-lg transition cursor-pointer ${
                      track.visible
                        ? 'text-gray-600 hover:text-black hover:bg-gray-200/50'
                        : 'text-amber-600 bg-amber-50 hover:bg-amber-100'
                    }`}
                    title={track.visible ? 'Hide Layer Track' : 'Show Layer Track'}
                  >
                    {track.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>

                  {/* Lock Toggle */}
                  <button
                    onClick={() => handleToggleTrackLock(track.id, track.locked)}
                    className={`p-1 rounded-lg transition cursor-pointer ${
                      track.locked
                        ? 'text-rose-600 bg-rose-50 hover:bg-rose-100'
                        : 'text-gray-400 hover:text-gray-700 hover:bg-gray-200/50'
                    }`}
                    title={track.locked ? 'Unlock Layer Track' : 'Lock Layer Track'}
                  >
                    {track.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Items within this Track Layer */}
              <div className="p-1.5 space-y-1">
                {trackItems.length === 0 ? (
                  <div className="text-[11px] text-gray-400 italic px-2 py-1 text-center">
                    Empty layer track
                  </div>
                ) : (
                  trackItems.map((item) => {
                    const isSelected = selectedItemId === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedItemId(item.id)}
                        className={`p-2 rounded-xl border text-xs transition flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? 'bg-purple-50 border-purple-500 shadow-2xs text-purple-950 font-bold'
                            : 'bg-white border-gray-100 hover:bg-gray-50 text-gray-700'
                        }`}
                      >
                        <div className="flex items-center space-x-2.5 min-w-0">
                          {getTypeIcon(item.type)}
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-xs leading-tight">
                              {item.name}
                            </div>
                            
                            {/* Badges for Blend Mode & Mask Shape */}
                            <div className="flex items-center space-x-1.5 mt-0.5">
                              {item.blendMode && item.blendMode !== 'source-over' && (
                                <span className="px-1 py-0.2 text-[9px] font-mono font-bold uppercase bg-indigo-100 text-indigo-700 rounded">
                                  {item.blendMode}
                                </span>
                              )}
                              {item.maskShape && item.maskShape !== 'none' && (
                                <span className="px-1 py-0.2 text-[9px] font-mono font-bold capitalize bg-amber-100 text-amber-800 rounded">
                                  Mask: {item.maskShape}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Blend / MaskQuick Selectors if Selected */}
                        {isSelected && (
                          <div className="flex items-center space-x-1 shrink-0">
                            {onDuplicateSelected && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDuplicateSelected();
                                }}
                                className="p-1 text-gray-400 hover:text-purple-600 hover:bg-purple-100 rounded-lg transition cursor-pointer"
                                title="Duplicate Layer Item"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            )}
                            {onDeleteSelected && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteSelected();
                                }}
                                className="p-1 text-gray-400 hover:text-rose-600 hover:bg-rose-100 rounded-lg transition cursor-pointer"
                                title="Delete Layer Item"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
