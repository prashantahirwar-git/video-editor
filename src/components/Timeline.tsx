import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Scissors, Eye, EyeOff, Volume2, VolumeX, Lock, Unlock, 
  Trash2, Plus, ZoomIn, ZoomOut, Maximize2, Move, Copy, ChevronDown, Upload,
  Play, Pause, SkipBack, SkipForward, Magnet, Clock, Layers, Loader2, Wand2
} from 'lucide-react';
import { TimelineItem, Track } from '../types/editor';

interface TimelineProps {
  currentTime: number;
  setCurrentTime: React.Dispatch<React.SetStateAction<number>>;
  isPlaying?: boolean;
  setIsPlaying?: React.Dispatch<React.SetStateAction<boolean>>;
  duration: number;
  items: TimelineItem[];
  tracks: Track[];
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
  onUpdateItem: (id: string, updates: Partial<TimelineItem>) => void;
  onSplitSelected: () => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  timelineZoom: number;
  setTimelineZoom: React.Dispatch<React.SetStateAction<number>>;
  onToggleTrackMute: (trackId: string) => void;
  onToggleTrackLock: (trackId: string) => void;
  onToggleTrackVisibility: (trackId: string) => void;
  onAddTrack: (type: Track['type'], index?: number) => void;
  onDeleteTrack: (trackId: string) => void;
  onUpdateTrackIndex: (trackId: string, newIndex: number) => void;
  onAddItem: (item: Partial<TimelineItem>) => void;
}

export const getMediaDuration = (url: string, isAudio: boolean = false): Promise<number> => {
  return new Promise((resolve) => {
    const el = document.createElement(isAudio ? 'audio' : 'video') as HTMLMediaElement;
    el.preload = 'metadata';

    let resolved = false;
    const cleanUpAndResolve = (dur: number) => {
      if (!resolved) {
        resolved = true;
        el.onloadedmetadata = null;
        el.ondurationchange = null;
        el.onerror = null;
        el.ontimeupdate = null;
        el.onseeked = null;
        resolve(Math.max(0.1, Math.round(dur * 10) / 10));
      }
    };

    const checkDuration = () => {
      if (el.duration && !isNaN(el.duration) && isFinite(el.duration) && el.duration > 0) {
        cleanUpAndResolve(el.duration);
      } else if (el.duration === Infinity) {
        // Fix Chromium bug where blob video duration evaluates to Infinity
        const handleSeek = () => {
          if (el.currentTime > 0 && isFinite(el.currentTime) && el.currentTime < 1e9) {
            cleanUpAndResolve(el.currentTime);
          } else if (el.duration && isFinite(el.duration) && el.duration > 0) {
            cleanUpAndResolve(el.duration);
          }
        };
        el.onseeked = handleSeek;
        el.ontimeupdate = handleSeek;
        el.currentTime = 1e10;
      }
    };

    el.onloadedmetadata = checkDuration;
    el.ondurationchange = checkDuration;
    el.onerror = () => cleanUpAndResolve(10);
    el.src = url;
    el.load();

    setTimeout(() => {
      if (!resolved) {
        if (el.currentTime > 0 && isFinite(el.currentTime) && el.currentTime < 1e9) {
          cleanUpAndResolve(el.currentTime);
        } else if (el.duration && isFinite(el.duration) && el.duration > 0) {
          cleanUpAndResolve(el.duration);
        } else {
          cleanUpAndResolve(10);
        }
      }
    }, 3500);
  });
};

export type TimeDisplayMode = 'timecode' | 'frames' | 'seconds';

interface StepCandidate {
  major: number;       // in seconds
  minor: number;       // in seconds
  type: 'frame' | 'subsec' | 'sec' | 'min';
  subdivisions: number;
}

const DEFAULT_FPS = 30;

// Dynamic step choices for various zoom levels
const getStepCandidates = (fps: number = DEFAULT_FPS): StepCandidate[] => [
  // High zoom in: frames level
  { major: 5 / fps, minor: 1 / fps, type: 'frame', subdivisions: 5 },       // Major every 5 frames (~0.167s), minor every 1 frame
  { major: 10 / fps, minor: 2 / fps, type: 'frame', subdivisions: 5 },     // Major every 10 frames (~0.333s), minor every 2 frames
  { major: 15 / fps, minor: 3 / fps, type: 'frame', subdivisions: 5 },     // Major every 15 frames (0.5s), minor every 3 frames
  { major: 1, minor: 5 / fps, type: 'frame', subdivisions: 6 },            // Major every 1 sec (30 frames), minor every 5 frames
  
  // Standard zoom steps
  { major: 2, minor: 0.5, type: 'sec', subdivisions: 4 },                  // Major every 2s, minor every 0.5s
  { major: 5, minor: 1, type: 'sec', subdivisions: 5 },                    // Major every 5s, minor every 1s
  { major: 10, minor: 2, type: 'sec', subdivisions: 5 },                   // Major every 10s, minor every 2s
  { major: 15, minor: 5, type: 'sec', subdivisions: 3 },                   // Major every 15s, minor every 5s
  { major: 30, minor: 5, type: 'sec', subdivisions: 6 },                   // Major every 30s, minor every 5s
  
  // Zoomed out steps
  { major: 60, minor: 10, type: 'min', subdivisions: 6 },                  // Major every 1 min, minor every 10s
  { major: 120, minor: 30, type: 'min', subdivisions: 4 },                 // Major every 2 min, minor every 30s
  { major: 300, minor: 60, type: 'min', subdivisions: 5 },                 // Major every 5 min, minor every 1 min
  { major: 600, minor: 120, type: 'min', subdivisions: 5 },                // Major every 10 min, minor every 2 min
];

// Formatting helper for time labels
export const formatTimeMarker = (
  timeSec: number, 
  mode: TimeDisplayMode = 'timecode', 
  fps: number = DEFAULT_FPS,
  stepType?: 'frame' | 'subsec' | 'sec' | 'min'
): string => {
  const totalSecs = Math.max(0, timeSec);
  const m = Math.floor(totalSecs / 60);
  const s = Math.floor(totalSecs % 60);
  const mm = m.toString().padStart(2, '0');
  const ss = s.toString().padStart(2, '0');

  if (mode === 'frames') {
    const totalFrames = Math.round(totalSecs * fps);
    const frameNum = Math.floor(totalFrames % fps);
    const ff = frameNum.toString().padStart(2, '0');
    return `${mm}:${ss}:${ff}`;
  }

  if (mode === 'seconds') {
    const hundredths = Math.floor((totalSecs % 1) * 100).toString().padStart(2, '0');
    return `${mm}:${ss}.${hundredths}`;
  }

  // Auto / Timecode mode
  if (stepType === 'frame') {
    const totalFrames = Math.round(totalSecs * fps);
    const frameNum = Math.floor(totalFrames % fps);
    const ff = frameNum.toString().padStart(2, '0');
    return `${mm}:${ss}:${ff}`;
  } else if (stepType === 'subsec') {
    const tenths = Math.floor((totalSecs % 1) * 10);
    return `${mm}:${ss}.${tenths}`;
  }

  return `${mm}:${ss}`;
};

export interface RulerTick {
  index: number;
  time: number;       // time in seconds
  x: number;          // exact pixel offset from left
  isMajor: boolean;
  label?: string;
}

export const Timeline: React.FC<TimelineProps> = ({
  currentTime,
  setCurrentTime,
  isPlaying = false,
  setIsPlaying,
  duration,
  items,
  tracks,
  selectedItemId,
  setSelectedItemId,
  onUpdateItem,
  onSplitSelected,
  onDeleteSelected,
  onDuplicateSelected,
  timelineZoom,
  setTimelineZoom,
  onToggleTrackMute,
  onToggleTrackLock,
  onToggleTrackVisibility,
  onAddTrack,
  onDeleteTrack,
  onUpdateTrackIndex,
  onAddItem,
}) => {
  const rulerRef = useRef<HTMLDivElement>(null);
  const tracksContainerRef = useRef<HTMLDivElement>(null);

  // States
  const [isSnapping, setIsSnapping] = useState<boolean>(true);
  const [timeDisplayMode, setTimeDisplayMode] = useState<TimeDisplayMode>('timecode');
  const [fps] = useState<number>(30);

  // Active snap line position indicator (in seconds)
  const [activeSnapLineTime, setActiveSnapLineTime] = useState<number | null>(null);

  // Hover state for interactive ruler guide line
  const [hoverState, setHoverState] = useState<{ x: number; time: number } | null>(null);

  // Dragging states
  const [isDraggingPlayhead, setIsDraggingPlayhead] = useState(false);
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [trimmingHandle, setTrimmingHandle] = useState<'left' | 'right' | null>(null);
  const [dragStartX, setDragStartX] = useState(0);
  const [initialItemState, setInitialItemState] = useState<{ startTime: number; duration: number; trimStart?: number } | null>(null);

  // Drag and drop overlay state for desktop files/sidebar items
  const [isDragOverTimeline, setIsDragOverTimeline] = useState(false);

  // Sort tracks by index (track 0 at top)
  const sortedTracks = useMemo(() => [...tracks].sort((a, b) => a.index - b.index), [tracks]);

  // Pixels per second based on zoom factor (40px base scale per second)
  const pxPerSec = useMemo(() => 40 * timelineZoom, [timelineZoom]);

  // Calculate timeline horizontal span (duration + extra space for video extension)
  const maxClipEndTime = useMemo(() => {
    return items.reduce((max, item) => Math.max(max, item.startTime + item.duration), 0);
  }, [items]);

  const maxSpan = useMemo(() => {
    return Math.max(duration, maxClipEndTime + 10);
  }, [duration, maxClipEndTime]);

  // Dynamic Ruler Ticks & Grid Calculation
  const { ticks, chosenStep } = useMemo(() => {
    const candidates = getStepCandidates(fps);
    // Target ~65px minimum spacing between major labels to prevent text overlapping
    const reqSecPerLabel = 65 / pxPerSec;

    let chosen = candidates[candidates.length - 1];
    for (const cand of candidates) {
      if (cand.major >= reqSecPerLabel) {
        chosen = cand;
        break;
      }
    }

    const { major, minor, subdivisions, type } = chosen;
    const totalMajorTicks = Math.ceil(maxSpan / major) + 1;
    const ticksList: RulerTick[] = [];

    let globalIndex = 0;
    for (let m = 0; m <= totalMajorTicks; m++) {
      const majorTime = Math.round(m * major * 1000) / 1000;
      if (majorTime > maxSpan + major) break;

      const majorX = majorTime * pxPerSec;
      ticksList.push({
        index: globalIndex++,
        time: majorTime,
        x: majorX,
        isMajor: true,
        label: formatTimeMarker(majorTime, timeDisplayMode, fps, type),
      });

      for (let sub = 1; sub < subdivisions; sub++) {
        const minorTime = Math.round((majorTime + sub * minor) * 1000) / 1000;
        if (minorTime > maxSpan + major) break;

        const minorX = minorTime * pxPerSec;
        ticksList.push({
          index: globalIndex++,
          time: minorTime,
          x: minorX,
          isMajor: false,
        });
      }
    }

    return { ticks: ticksList, chosenStep: chosen };
  }, [maxSpan, pxPerSec, fps, timeDisplayMode]);

  // Helper function to snap a given time (in seconds) to nearby grid ticks, playhead, or clip boundaries
  const getSnappedTimeWithGuide = useCallback((
    time: number, 
    ignoreItemId?: string,
    snapThresholdPx: number = 10
  ): { time: number; snapLineTime: number | null } => {
    if (!isSnapping) return { time, snapLineTime: null };

    const timeThreshold = snapThresholdPx / pxPerSec;
    let closestTime = time;
    let minDiff = timeThreshold;
    let snapLineTime: number | null = null;

    // 1. Snap to Playhead position
    const playheadDiff = Math.abs(time - currentTime);
    if (playheadDiff < minDiff) {
      minDiff = playheadDiff;
      closestTime = currentTime;
      snapLineTime = currentTime;
    }

    // 2. Snap to Timeline origin (0s)
    const zeroDiff = Math.abs(time - 0);
    if (zeroDiff < minDiff) {
      minDiff = zeroDiff;
      closestTime = 0;
      snapLineTime = 0;
    }

    // 3. Snap to clip edges (start/end) of other clips
    for (const item of items) {
      if (ignoreItemId && item.id === ignoreItemId) continue;

      const startDiff = Math.abs(time - item.startTime);
      if (startDiff < minDiff) {
        minDiff = startDiff;
        closestTime = item.startTime;
        snapLineTime = item.startTime;
      }

      const itemEnd = item.startTime + item.duration;
      const endDiff = Math.abs(time - itemEnd);
      if (endDiff < minDiff) {
        minDiff = endDiff;
        closestTime = itemEnd;
        snapLineTime = itemEnd;
      }
    }

    // 4. Snap to grid ticks
    for (const tick of ticks) {
      const diff = Math.abs(time - tick.time);
      if (diff < minDiff) {
        minDiff = diff;
        closestTime = tick.time;
        snapLineTime = tick.time;
      }
    }

    return { time: Math.max(0, closestTime), snapLineTime };
  }, [isSnapping, pxPerSec, currentTime, items, ticks]);

  const getSnappedTime = useCallback((time: number, snapThresholdPx: number = 10, ignoreItemId?: string) => {
    return getSnappedTimeWithGuide(time, ignoreItemId, snapThresholdPx).time;
  }, [getSnappedTimeWithGuide]);

  // Compute time from client X mouse position relative to timeline scroll container
  const getTimeFromClientX = useCallback((clientX: number) => {
    if (!tracksContainerRef.current) return 0;
    const rect = tracksContainerRef.current.getBoundingClientRect();
    const scrollLeft = tracksContainerRef.current.scrollLeft;
    const relativePx = clientX - rect.left + scrollLeft;
    const rawTime = Math.max(0, Math.min(maxSpan, relativePx / pxPerSec));
    return getSnappedTime(rawTime);
  }, [maxSpan, pxPerSec, getSnappedTime]);

  // Ruler Mouse Events (Scrubbing / Playhead Dragging)
  const handleRulerMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDraggingPlayhead(true);

    const newTime = getTimeFromClientX(e.clientX);
    setCurrentTime(newTime);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const scrubTime = getTimeFromClientX(moveEvent.clientX);
      setCurrentTime(scrubTime);
    };

    const handleMouseUp = () => {
      setIsDraggingPlayhead(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Ruler Mouse Hover Handler
  const handleRulerMouseMove = (e: React.MouseEvent) => {
    if (!tracksContainerRef.current || isDraggingPlayhead) {
      setHoverState(null);
      return;
    }
    const rect = tracksContainerRef.current.getBoundingClientRect();
    const scrollLeft = tracksContainerRef.current.scrollLeft;
    const relativePx = e.clientX - rect.left + scrollLeft;
    if (relativePx >= 0) {
      const rawTime = Math.max(0, Math.min(maxSpan, relativePx / pxPerSec));
      const hoverTime = getSnappedTime(rawTime);
      setHoverState({ x: hoverTime * pxPerSec, time: hoverTime });
    }
  };

  const handleRulerMouseLeave = () => {
    setHoverState(null);
  };

  // Start Clip Dragging or Trimming
  const handleItemMouseDown = (e: React.MouseEvent, item: TimelineItem, handle?: 'left' | 'right') => {
    e.stopPropagation();
    setSelectedItemId(item.id);
    setDraggingItemId(item.id);
    setTrimmingHandle(handle || null);
    setDragStartX(e.clientX);
    setInitialItemState({ startTime: item.startTime, duration: item.duration, trimStart: item.trimStart || 0 });
  };

  // Global MouseMove for Item Dragging & Trimming
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!draggingItemId || !initialItemState) return;
      const targetItem = items.find((i) => i.id === draggingItemId);
      if (!targetItem) return;

      const deltaPx = e.clientX - dragStartX;
      const deltaSec = deltaPx / pxPerSec;

      if (trimmingHandle === 'left') {
        const speed = targetItem.speed || 1;
        const initialTrimStart = initialItemState.trimStart || 0;
        const initialStartTime = initialItemState.startTime;
        const initialDuration = initialItemState.duration;

        const minStartDelta = Math.max(-initialStartTime, -initialTrimStart / speed);
        const maxStartDelta = initialDuration - 0.5;

        const rawStartDelta = deltaPx / pxPerSec;
        const startDelta = Math.max(minStartDelta, Math.min(maxStartDelta, rawStartDelta));

        const rawClampedStart = Math.max(0, initialStartTime + startDelta);
        const startSnap = getSnappedTimeWithGuide(rawClampedStart, draggingItemId);
        const clampedStart = startSnap.time;
        setActiveSnapLineTime(startSnap.snapLineTime);

        const actualDelta = clampedStart - initialStartTime;

        const newDuration = Math.max(0.5, initialDuration - actualDelta);
        const newTrimStart = Math.max(0, initialTrimStart + actualDelta * speed);

        onUpdateItem(draggingItemId, {
          startTime: clampedStart,
          duration: newDuration,
          trimStart: newTrimStart,
        });
      } else if (trimmingHandle === 'right') {
        const rawEndTime = initialItemState.startTime + initialItemState.duration + deltaSec;
        const endSnap = getSnappedTimeWithGuide(rawEndTime, draggingItemId);
        const snappedEndTime = endSnap.time;
        setActiveSnapLineTime(endSnap.snapLineTime);

        const newDuration = Math.max(0.5, snappedEndTime - initialItemState.startTime);
        onUpdateItem(draggingItemId, { duration: newDuration });
      } else {
        // Move clip along timeline horizontally + vertically across tracks
        const rawStart = Math.max(0, initialItemState.startTime + deltaSec);
        const rawEnd = rawStart + initialItemState.duration;

        const startSnap = getSnappedTimeWithGuide(rawStart, draggingItemId);
        const endSnap = getSnappedTimeWithGuide(rawEnd, draggingItemId);

        let finalStart = rawStart;
        let snapGuide: number | null = null;

        const startDiff = startSnap.snapLineTime !== null ? Math.abs(startSnap.time - rawStart) : Infinity;
        const endDiff = endSnap.snapLineTime !== null ? Math.abs(endSnap.time - rawEnd) : Infinity;

        if (startDiff <= endDiff && startDiff !== Infinity) {
          finalStart = startSnap.time;
          snapGuide = startSnap.snapLineTime;
        } else if (endDiff < startDiff && endDiff !== Infinity) {
          finalStart = Math.max(0, endSnap.time - initialItemState.duration);
          snapGuide = endSnap.snapLineTime;
        }

        setActiveSnapLineTime(snapGuide);

        let targetTrackId = targetItem.trackId;

        if (tracksContainerRef.current) {
          const rect = tracksContainerRef.current.getBoundingClientRect();
          const relativeY = e.clientY - rect.top - 28; // 28px ruler height
          const trackIdx = Math.floor(relativeY / 48); // 48px row height
          if (trackIdx >= 0 && trackIdx < sortedTracks.length) {
            targetTrackId = sortedTracks[trackIdx].id;
          }
        }

        onUpdateItem(draggingItemId, { startTime: finalStart, trackId: targetTrackId });
      }
    };

    const handleMouseUp = () => {
      setDraggingItemId(null);
      setTrimmingHandle(null);
      setInitialItemState(null);
      setActiveSnapLineTime(null);
    };

    if (draggingItemId) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      setActiveSnapLineTime(null);
    };
  }, [draggingItemId, initialItemState, dragStartX, pxPerSec, items, trimmingHandle, onUpdateItem, sortedTracks, getSnappedTimeWithGuide]);

  // Wheel event for smooth trackpad / mouse zoom (Ctrl + Scroll or Alt + Scroll)
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
      setTimelineZoom((prev) => Math.max(0.1, Math.min(6.0, Math.round(prev * zoomFactor * 100) / 100)));
    }
  };

  // Drag and Drop handlers for uploading files directly onto timeline
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOverTimeline) {
      setIsDragOverTimeline(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOverTimeline(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverTimeline(false);

    let dropTime = currentTime;
    let dropTrackId = sortedTracks[0]?.id;
    if (tracksContainerRef.current) {
      const rect = tracksContainerRef.current.getBoundingClientRect();
      const scrollLeft = tracksContainerRef.current.scrollLeft;
      const dropPx = e.clientX - rect.left + scrollLeft;
      if (dropPx >= 0) {
        dropTime = getSnappedTime(Math.max(0, dropPx / pxPerSec));
      }
      const relativeY = e.clientY - rect.top - 28;
      const trackIdx = Math.floor(relativeY / 48);
      if (trackIdx >= 0 && trackIdx < sortedTracks.length) {
        dropTrackId = sortedTracks[trackIdx].id;
      }
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);
      for (let index = 0; index < files.length; index++) {
        const file = files[index];
        const url = URL.createObjectURL(file);
        let type: 'video' | 'audio' | 'image' | 'text' = 'video';
        if (file.type.startsWith('audio/')) {
          type = 'audio';
        } else if (file.type.startsWith('image/')) {
          type = 'image';
        }

        const exactDuration = type === 'image'
          ? 5
          : await getMediaDuration(url, type === 'audio');

        onAddItem({
          name: file.name,
          type: type,
          sourceUrl: url,
          thumbnail: file.type.startsWith('image/') ? url : undefined,
          startTime: dropTime + index * 1.5,
          duration: exactDuration,
          trackId: dropTrackId,
          width: 100,
          height: 100,
        });
      }
      return;
    }

    const mediaData = e.dataTransfer.getData('application/clipforge-media');
    if (mediaData) {
      try {
        const media = JSON.parse(mediaData);
        onAddItem({
          ...media,
          startTime: dropTime,
          trackId: dropTrackId || media.trackId,
        });
      } catch (err) {
        console.error('Error parsing dragged media item:', err);
      }
    }
  };

  // Auto Fit to View: calculates zoom so project fits in horizontal viewport
  const handleFitToView = () => {
    if (!tracksContainerRef.current) return;
    const containerWidth = tracksContainerRef.current.clientWidth - 40;
    if (containerWidth <= 0) return;
    
    const targetSpan = Math.max(duration, maxClipEndTime, 10);
    const neededPxPerSec = containerWidth / targetSpan;
    const newZoom = Math.max(0.1, Math.min(6.0, Math.round((neededPxPerSec / 40) * 100) / 100));
    setTimelineZoom(newZoom);
  };

  // Toggle Time Display Mode
  const cycleTimeDisplayMode = () => {
    if (timeDisplayMode === 'timecode') setTimeDisplayMode('frames');
    else if (timeDisplayMode === 'frames') setTimeDisplayMode('seconds');
    else setTimeDisplayMode('timecode');
  };

  const totalWidthPx = Math.max(maxSpan * pxPerSec + 300, 800);

  return (
    <div className="w-full h-full bg-white flex flex-col select-none z-20 relative overflow-hidden">
      {/* Top Accent Line */}
      <div className="h-1 bg-theme-accent w-full" />

      {/* Timeline Controls Toolbar Bar */}
      <div className="h-11 bg-white border-b border-gray-200 px-4 flex items-center justify-between text-xs font-semibold text-gray-800 shrink-0">
        {/* Left: Split, Duplicate, Delete */}
        <div className="flex items-center space-x-2">
          <button
            onClick={onSplitSelected}
            disabled={!selectedItemId}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 text-gray-900 border border-gray-200 font-bold transition shadow-2xs cursor-pointer"
            title="Split clip at playhead position (S)"
          >
            <Scissors className="w-3.5 h-3.5 text-gray-700" />
            <span>Split</span>
          </button>

          {selectedItemId && (
            <>
              <button
                onClick={onDuplicateSelected}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 text-gray-700 font-bold border border-gray-200 transition cursor-pointer"
                title="Duplicate clip"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                onClick={onDeleteSelected}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 text-rose-600 font-bold border border-rose-200 transition cursor-pointer"
                title="Delete clip (Del)"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </>
          )}

          {/* Snapping Toggle Button */}
          <div className="h-4 w-[1px] bg-gray-200 mx-1" />
          <button
            onClick={() => setIsSnapping(!isSnapping)}
            className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border font-bold transition cursor-pointer ${
              isSnapping
                ? 'bg-lime-50 text-lime-900 border-lime-300'
                : 'bg-gray-50 text-gray-400 border-gray-200 hover:text-gray-600'
            }`}
            title={isSnapping ? "Snapping enabled (Click to disable)" : "Snapping disabled (Click to enable)"}
          >
            <Magnet className={`w-3.5 h-3.5 ${isSnapping ? 'text-lime-600' : 'text-gray-400'}`} />
            <span className="hidden sm:inline text-[11px]">{isSnapping ? 'Snap On' : 'Snap Off'}</span>
          </button>
        </div>

        {/* Center: Playhead Controls & Interactive Timecode */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setCurrentTime((t) => Math.max(0, t - 1))}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-700 transition cursor-pointer"
            title="Step back 1s"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {/* Play / Pause Toggle Button */}
          <button
            onClick={() => setIsPlaying && setIsPlaying(!isPlaying)}
            className="p-1.5 px-3 rounded-lg bg-black hover:bg-gray-800 text-white font-bold transition shadow-2xs flex items-center justify-center space-x-1 cursor-pointer"
            title={isPlaying ? "Pause playback" : "Play video"}
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-white text-white" />
                <span className="text-[11px]">Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-white text-white ml-0.5" />
                <span className="text-[11px]">Play</span>
              </>
            )}
          </button>

          <button
            onClick={() => setCurrentTime((t) => Math.min(duration, t + 1))}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-700 transition cursor-pointer"
            title="Step forward 1s"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          {/* Timecode Badge - Click to toggle mode */}
          <button
            onClick={cycleTimeDisplayMode}
            className="font-mono text-xs font-bold text-gray-700 ml-1.5 px-2 py-1 rounded-md hover:bg-gray-100 border border-transparent hover:border-gray-200 transition cursor-pointer flex items-center space-x-1"
            title="Click to toggle time format (Timecode / Frames / Seconds)"
          >
            <Clock className="w-3 h-3 text-gray-400 mr-0.5" />
            <span className="text-black font-extrabold">
              {formatTimeMarker(currentTime, timeDisplayMode, fps)}
            </span>
            <span className="text-gray-400 mx-0.5">/</span>
            <span className="text-gray-500">
              {formatTimeMarker(duration, timeDisplayMode, fps)}
            </span>
            <span className="text-[9px] font-sans font-black bg-gray-200 text-gray-700 uppercase px-1 py-0.2 rounded ml-1">
              {timeDisplayMode}
            </span>
          </button>
        </div>

        {/* Right: Fit to View + Zoom Controls */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => setTimelineZoom((z) => Math.max(0.1, Math.round((z - 0.2) * 10) / 10))}
              className="p-1 rounded hover:bg-gray-100 text-gray-600 cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min="0.1"
              max="6.0"
              step="0.05"
              value={timelineZoom}
              onChange={(e) => setTimelineZoom(parseFloat(e.target.value))}
              className="w-20 accent-black cursor-pointer"
              title={`Zoom: ${Math.round(timelineZoom * 100)}% (${Math.round(pxPerSec)} px/s)`}
            />
            <button
              onClick={() => setTimelineZoom((z) => Math.min(6.0, Math.round((z + 0.2) * 10) / 10))}
              className="p-1 rounded hover:bg-gray-100 text-gray-600 cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-mono font-bold text-gray-400 min-w-[36px]">
              {Math.round(timelineZoom * 100)}%
            </span>
          </div>

          <button
            onClick={handleFitToView}
            className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-200 font-bold transition shadow-2xs text-xs flex items-center space-x-1 cursor-pointer"
            title="Fit timeline zoom to viewport width"
          >
            <span>Fit</span>
          </button>
        </div>
      </div>

      {/* Timeline Tracks & Ruler Body Area */}
      <div 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onWheel={handleWheel}
        className="flex-1 flex flex-row overflow-hidden relative"
      >
        {/* Drag & Drop File Upload Overlay */}
        {isDragOverTimeline && (
          <div className="absolute inset-0 bg-[var(--color-accent)]/25 backdrop-blur-[2px] border-2 border-dashed border-black z-50 flex items-center justify-center pointer-events-none transition animate-fadeIn">
            <div className="bg-white border-2 border-black px-6 py-4 rounded-2xl shadow-2xl flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-theme-accent flex items-center justify-center text-theme-accent-contrast font-black">
                <Upload className="w-5 h-5 text-theme-accent-contrast animate-bounce" />
              </div>
              <div>
                <div className="text-sm font-black text-black">Drop media directly onto Timeline</div>
                <div className="text-xs text-gray-600 font-semibold">Uploads video, audio, or images directly into timeline</div>
              </div>
            </div>
          </div>
        )}

        {/* Tracks Content Area (Scrollable Ruler + Canvas Grid + Clips) */}
        <div ref={tracksContainerRef} className="flex-1 h-full overflow-x-auto overflow-y-auto bg-gray-50 relative">
          <div style={{ width: `${totalWidthPx}px` }} className="min-h-full relative">
            
            {/* 1. Dynamic Background Grid Lines Layer (Running vertically down entire track container) */}
            <div className="absolute inset-0 pointer-events-none z-0">
              {ticks.map((tick) => (
                <div
                  key={`grid-${tick.index}-${tick.time}`}
                  style={{ left: `${tick.x}px` }}
                  className={`absolute top-0 bottom-0 w-[1px] ${
                    tick.isMajor
                      ? 'bg-gray-250 border-r border-gray-200/60'
                      : 'bg-gray-150/50'
                  }`}
                />
              ))}
            </div>

            {/* 2. Timeline Sticky Ruler Bar */}
            <div
              ref={rulerRef}
              onMouseDown={handleRulerMouseDown}
              onMouseMove={handleRulerMouseMove}
              onMouseLeave={handleRulerMouseLeave}
              className="h-7 border-b border-gray-200 bg-white sticky top-0 z-20 cursor-pointer select-none overflow-hidden shadow-2xs"
            >
              {ticks.map((tick) => (
                <div
                  key={`tick-${tick.index}-${tick.time}`}
                  style={{ left: `${tick.x}px` }}
                  className="absolute top-0 bottom-0 flex flex-col justify-between pointer-events-none"
                >
                  {tick.isMajor && tick.label ? (
                    <span className="text-[10px] font-mono text-gray-600 font-bold pl-1 pt-0.5 whitespace-nowrap select-none">
                      {tick.label}
                    </span>
                  ) : null}
                  <div
                    className={`w-[1px] ${
                      tick.isMajor 
                        ? 'h-3 bg-gray-500' 
                        : 'h-1.5 bg-gray-300'
                    }`}
                  />
                </div>
              ))}

              {/* Hover Indicator Line & Floating Badge */}
              {hoverState && !isDraggingPlayhead && (
                <div
                  style={{ left: `${hoverState.x}px` }}
                  className="absolute top-0 bottom-0 w-[1px] bg-sky-500/80 pointer-events-none z-30"
                >
                  <div className="absolute top-0.5 left-1 px-1 py-0.2 rounded bg-sky-600 text-white font-mono text-[9px] font-bold shadow-xs whitespace-nowrap">
                    {formatTimeMarker(hoverState.time, timeDisplayMode, fps)}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Playhead Scrub Line with Top Flag Badge */}
            <div
              style={{ left: `${currentTime * pxPerSec}px` }}
              className="absolute top-0 bottom-0 w-[2px] bg-black z-30 pointer-events-auto -translate-x-1/2 cursor-ew-resize group"
              onMouseDown={handleRulerMouseDown}
              title={`Playhead: ${formatTimeMarker(currentTime, timeDisplayMode, fps)}`}
            >
              {/* Flag Badge Head */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -mt-1 flex flex-col items-center">
                <div className="w-3.5 h-3.5 bg-black rounded-xs shadow-md flex items-center justify-center transform rotate-45 border border-white">
                  <div className="w-1 h-1 bg-theme-accent rounded-full" />
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-black text-white font-mono text-[9px] font-extrabold px-1.5 py-0.5 rounded shadow-lg mt-1 whitespace-nowrap pointer-events-none border border-gray-700">
                  {formatTimeMarker(currentTime, timeDisplayMode, fps)}
                </div>
              </div>
            </div>

            {/* 3.5 Active Snap Guide Indicator Line */}
            {activeSnapLineTime !== null && (
              <div
                style={{ left: `${activeSnapLineTime * pxPerSec}px` }}
                className="absolute top-0 bottom-0 w-[2px] bg-lime-500 shadow-[0_0_10px_#84cc16] pointer-events-none z-40 transition-all duration-75"
              >
                <div className="absolute top-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-slate-900 border border-lime-400 text-theme-accent font-mono text-[9px] font-black shadow-lg flex items-center space-x-1 uppercase whitespace-nowrap">
                  <Magnet className="w-2.5 h-2.5 text-theme-accent animate-pulse" />
                  <span>Snap</span>
                </div>
              </div>
            )}

            {/* 4. Empty State Notice if no clips */}
            {items.length === 0 && (
              <div className="h-40 flex items-center justify-center text-gray-400 font-semibold text-xs relative z-10">
                + Click media or drag files onto the timeline to start editing
              </div>
            )}

            {/* 5. Track Clip Rows */}
            <div className="divide-y divide-gray-200/80 relative z-10 pt-1">
              {sortedTracks.map((track) => {
                const trackItems = items.filter((i) => i.trackId === track.id);

                return (
                  <div key={track.id} className="h-12 relative bg-white/30 border-b border-gray-100 hover:bg-gray-100/20 transition-colors">
                    {/* Track Layer Label */}
                    <div className="sticky left-2 top-3 pointer-events-none z-0 inline-block">
                      <span className="px-2 py-0.5 rounded bg-gray-200/60 text-[10px] font-extrabold text-gray-500 uppercase tracking-wider select-none backdrop-blur-xs">
                        {track.name}
                      </span>
                    </div>

                    {/* Clip Elements */}
                    {trackItems.map((item) => {
                      const isSelected = selectedItemId === item.id;
                      const leftPx = item.startTime * pxPerSec;
                      const widthPx = Math.max(12, item.duration * pxPerSec);

                      // Style variants depending on item type
                      let bgStyle = 'bg-gray-100 text-gray-900 border-gray-300';
                      if (item.type === 'video') {
                        bgStyle = isSelected ? 'border-2 border-[#f59e0b] bg-slate-900' : 'border border-gray-700 bg-slate-900';
                      } else if (item.type === 'audio') {
                        bgStyle = isSelected ? 'bg-[#7dd3fc] text-slate-900 border-2 border-sky-600' : 'bg-[#7dd3fc]/90 text-slate-900 border border-sky-400';
                      } else if (item.type === 'text') {
                        bgStyle = isSelected ? 'bg-amber-100 text-amber-950 border-2 border-amber-600' : 'bg-amber-100/90 text-amber-950 border border-amber-300';
                      } else if (item.type === 'element') {
                        bgStyle = isSelected ? 'bg-lime-200 border-2 border-[#84cc16] text-lime-950' : 'bg-lime-100 border border-[#84cc16]/60 text-lime-950';
                      }

                      return (
                        <div
                          key={item.id}
                          onMouseDown={(e) => handleItemMouseDown(e, item)}
                          style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
                          className={`absolute top-1 bottom-1 rounded-lg flex items-center cursor-grab active:cursor-grabbing transition shadow-2xs overflow-hidden ${bgStyle} ${
                            isSelected ? 'ring-2 ring-black/20 z-20 font-bold' : 'hover:border-gray-500 z-10'
                          }`}
                        >
                          {/* Filmstrip Thumbnails for Video items */}
                          {item.type === 'video' && item.thumbnail ? (
                            <div className="absolute inset-0 flex items-center overflow-hidden opacity-90 pointer-events-none">
                              {Array.from({ length: Math.ceil(widthPx / 50) + 1 }).map((_, idx) => (
                                <img
                                  key={idx}
                                  src={item.thumbnail}
                                  alt=""
                                  className="h-full w-[50px] object-cover shrink-0 border-r border-black/30"
                                />
                              ))}
                              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#7dd3fc]/90" />
                            </div>
                          ) : null}

                          {/* Thumbnail / Icon if non-video */}
                          {item.type !== 'video' && item.thumbnail ? (
                            <img src={item.thumbnail} alt="" className="w-6 h-6 object-cover rounded ml-2 mr-1.5 shrink-0 z-10" />
                          ) : null}

                          <span className="text-[11px] font-extrabold truncate flex-1 pointer-events-none z-10 px-2 text-white drop-shadow-sm">
                            {item.name}
                          </span>

                          {item.isProcessingBg && (
                            <span className="text-[10px] bg-black/80 text-theme-accent px-1.5 py-0.5 rounded flex items-center space-x-1 shrink-0 z-10 mr-2 border border-[var(--color-accent)]/40">
                              <Loader2 className="w-3 h-3 animate-spin" />
                              <span>BG AI</span>
                            </span>
                          )}
                          {!item.isProcessingBg && item.removeBackground && item.processedSourceUrl && (
                            <span className="text-[9px] bg-theme-accent text-theme-accent-contrast px-1.5 py-0.2 rounded font-extrabold uppercase shrink-0 z-10 mr-2 shadow-2xs">
                              Cutout
                            </span>
                          )}

                          {/* Left Trim Handle */}
                          <div
                            onMouseDown={(e) => handleItemMouseDown(e, item, 'left')}
                            className="absolute left-0 top-0 bottom-0 w-2.5 bg-black/30 hover:bg-black/60 cursor-ew-resize rounded-l flex items-center justify-center z-20"
                            title="Drag to trim start of clip"
                          >
                            <div className="w-0.5 h-3 bg-white rounded" />
                          </div>

                          {/* Right Trim Handle */}
                          <div
                            onMouseDown={(e) => handleItemMouseDown(e, item, 'right')}
                            className="absolute right-0 top-0 bottom-0 w-2.5 bg-black/30 hover:bg-black/60 cursor-ew-resize rounded-r flex items-center justify-center z-20"
                            title="Drag to trim end of clip"
                          >
                            <div className="w-0.5 h-3 bg-white rounded" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
