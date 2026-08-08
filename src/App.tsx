import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { CanvasStage } from './components/CanvasStage';
import { Timeline } from './components/Timeline';
import { ExportModal } from './components/ExportModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { ThemeSuggestionBanner } from './components/ThemeSuggestionBanner';
import { HomeScreen, SavedProject } from './components/HomeScreen';
import { AspectRatio, TimelineItem, Track } from './types/editor';
import { SAMPLE_VIDEOS, SAMPLE_AUDIO } from './constants/sampleAssets';

const INITIAL_TRACKS: Track[] = [
  { id: 'track-4', name: 'Track 4', type: 'video', muted: false, locked: false, visible: true, index: 3 },
  { id: 'track-3', name: 'Track 3', type: 'video', muted: false, locked: false, visible: true, index: 2 },
  { id: 'track-2', name: 'Track 2', type: 'video', muted: false, locked: false, visible: true, index: 1 },
  { id: 'track-1', name: 'Track 1', type: 'video', muted: false, locked: false, visible: true, index: 0 },
];

const INITIAL_ITEMS: TimelineItem[] = [
  {
    id: 'demo-video-1',
    name: 'Neon Cyber City B-Roll',
    type: 'video',
    sourceUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=300&q=80',
    startTime: 0,
    duration: 12,
    trimStart: 0,
    volume: 1,
    speed: 1,
    opacity: 1,
    trackId: 'track-1',
    x: 0,
    y: 0,
    width: 100,
    height: 100,
  },
  {
    id: 'demo-text-1',
    name: 'Title Overlay',
    type: 'text',
    text: 'CYBER CITY 2026',
    fontSize: 44,
    fontFamily: 'sans-serif',
    textColor: '#9fe870',
    bold: true,
    shadowColor: 'rgba(0,0,0,0.8)',
    shadowBlur: 10,
    startTime: 1,
    duration: 8,
    trimStart: 0,
    volume: 1,
    speed: 1,
    opacity: 1,
    trackId: 'track-2',
    x: 10,
    y: 75,
    width: 80,
    height: 16,
  },
];

const INITIAL_RECENT_PROJECTS: SavedProject[] = [
  {
    id: 'proj-demo-1',
    name: 'Neon Cyber City B-Roll',
    aspectRatio: '16:9',
    duration: 12,
    itemCount: 2,
    updatedAt: 'Just now',
    thumbnail: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=500&q=80',
    isSample: true,
  },
  {
    id: 'proj-demo-2',
    name: 'Social Reel Highlight',
    aspectRatio: '9:16',
    duration: 15,
    itemCount: 3,
    updatedAt: 'Yesterday',
    thumbnail: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=500&q=80',
    isSample: true,
  },
  {
    id: 'proj-demo-3',
    name: 'Square Promo Reel',
    aspectRatio: '1:1',
    duration: 10,
    itemCount: 2,
    updatedAt: '3 days ago',
    thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=500&q=80',
    isSample: true,
  },
];

export default function App() {
  const [currentView, setCurrentView] = useState<'home' | 'editor'>('home');
  const [recentProjects, setRecentProjects] = useState<SavedProject[]>(INITIAL_RECENT_PROJECTS);

  const [projectName, setProjectName] = useState('My ClipForge Video');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [duration, setDuration] = useState(20);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const [tracks, setTracks] = useState<Track[]>(INITIAL_TRACKS);
  const [items, setItems] = useState<TimelineItem[]>(INITIAL_ITEMS);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const [canvasBg, setCanvasBg] = useState('#000000');
  const [canvasBlurBg, setCanvasBlurBg] = useState(false);
  const [timelineZoom, setTimelineZoom] = useState(1);

  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  // Clipboard for copy & paste
  const clipboardItemRef = useRef<TimelineItem | null>(null);

  // Undo / Redo History Stack (caps at 50 snapshots, stores items + tracks)
  const [history, setHistory] = useState<Array<{ items: TimelineItem[]; tracks: Track[] }>>([
    { items: INITIAL_ITEMS, tracks: INITIAL_TRACKS }
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const pushHistory = useCallback((newItems: TimelineItem[], newTracks: Track[] = tracks) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    updatedHistory.push({ items: newItems, tracks: newTracks });
    if (updatedHistory.length > 50) {
      updatedHistory.shift();
    }
    setHistory(updatedHistory);
    setHistoryIndex(updatedHistory.length - 1);
  }, [history, historyIndex, tracks]);

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setItems(prev.items);
      setTracks(prev.tracks);
      setHistoryIndex(historyIndex - 1);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setItems(next.items);
      setTracks(next.tracks);
      setHistoryIndex(historyIndex + 1);
    }
  };

  // Auto-Update Project Duration strictly based on timeline clips' lengths
  useEffect(() => {
    if (items.length === 0) {
      setDuration(10);
      return;
    }
    const maxItemEndTime = items.reduce((max, item) => Math.max(max, item.startTime + item.duration), 0);
    const targetDuration = Math.max(10, Math.ceil(maxItemEndTime + 2));
    setDuration(targetDuration);
  }, [items]);

  // Smooth 60fps Playhead Animation Loop
  useEffect(() => {
    if (!isPlaying) return;

    let animId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const deltaSec = (now - lastTime) / 1000;
      lastTime = now;

      setCurrentTime((prev) => {
        const nextTime = prev + deltaSec;
        if (nextTime >= duration) {
          setIsPlaying(false);
          return 0;
        }
        return nextTime;
      });

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, duration]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept when typing in inputs
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setIsShortcutsOpen((p) => !p);
      } else if (e.key === 'Escape') {
        if (isShortcutsOpen) {
          setIsShortcutsOpen(false);
        } else {
          setSelectedItemId(null);
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedItemId) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if (e.key.toLowerCase() === 's') {
        if (selectedItemId) {
          e.preventDefault();
          handleSplitSelected();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        if (selectedItemId) {
          e.preventDefault();
          handleCopySelected();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        handlePasteSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        if (selectedItemId) {
          e.preventDefault();
          handleDuplicateSelected();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedItemId, currentTime, items, historyIndex, isShortcutsOpen]);

  // Ensure track exists or create a new track with auto index
  const getOrCreateTrack = (type: Track['type']): string => {
    const existingTrack = tracks.find((t) => t.type === type);
    if (existingTrack) return existingTrack.id;

    // Determine highest current index to assign index -2 to 5
    const highestIndex = tracks.reduce((max, t) => Math.max(max, t.index), 0);
    const newIndex = Math.min(5, Math.max(-2, highestIndex + 1));
    const newTrackId = `track-${type}-${Date.now()}`;
    const newTrack: Track = {
      id: newTrackId,
      name: `Track ${tracks.length + 1}`,
      type,
      muted: false,
      locked: false,
      visible: true,
      index: newIndex,
    };
    setTracks((prev) => [...prev, newTrack]);
    return newTrackId;
  };

  // Add Item to Timeline
  const handleAddItem = (newItem: Partial<TimelineItem>) => {
    const type = newItem.type || 'video';
    const trackId = newItem.trackId || getOrCreateTrack(type);

    const itemDuration = newItem.duration !== undefined ? newItem.duration : (type === 'image' || type === 'text' || type === 'element' ? 5 : 10);
    const itemStartTime = currentTime;

    const item: TimelineItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      trackId,
      name: newItem.name || 'New Clip',
      type,
      startTime: itemStartTime,
      duration: itemDuration,
      sourceUrl: newItem.sourceUrl,
      thumbnail: newItem.thumbnail,
      x: newItem.x !== undefined ? newItem.x : 0,
      y: newItem.y !== undefined ? newItem.y : 0,
      width: newItem.width !== undefined ? newItem.width : 100,
      height: newItem.height !== undefined ? newItem.height : 100,
      rotation: 0,
      opacity: 1,
      flipH: false,
      flipV: false,
      volume: 1,
      speed: 1,
      fadeIn: 0,
      fadeOut: 0,
      muted: false,
      trimStart: 0,
      filters: { brightness: 100, contrast: 100, saturation: 100, blur: 0, hueRotate: 0, grayscale: 0, sepia: 0, preset: 'none' },
      text: newItem.text,
      fontFamily: newItem.fontFamily,
      fontSize: newItem.fontSize,
      textColor: newItem.textColor,
      backgroundColor: newItem.backgroundColor,
      shadowColor: newItem.shadowColor,
      shadowBlur: newItem.shadowBlur,
      shapeType: newItem.shapeType,
      textStylePreset: newItem.textStylePreset
    };

    const nextItems = [...items, item];
    setItems(nextItems);
    setSelectedItemId(item.id);

    // Auto update duration if required
    const newEndTime = itemStartTime + itemDuration;
    if (newEndTime + 5 > duration) {
      setDuration(Math.ceil(newEndTime + 5));
    }

    pushHistory(nextItems);
  };

  // Update Item
  const handleUpdateItem = (id: string, updates: Partial<TimelineItem>) => {
    const nextItems = items.map((i) => (i.id === id ? { ...i, ...updates } : i));
    setItems(nextItems);

    // Auto expand duration if clip moved/trimmed beyond timeline bounds
    const updated = nextItems.find((i) => i.id === id);
    if (updated) {
      const clipEnd = updated.startTime + updated.duration;
      if (clipEnd + 5 > duration) {
        setDuration(Math.ceil(clipEnd + 5));
      }
    }

    pushHistory(nextItems);
  };

  // Update Track Layer
  const handleUpdateTrack = (trackId: string, updates: Partial<Track>) => {
    const nextTracks = tracks.map((t) => (t.id === trackId ? { ...t, ...updates } : t));
    setTracks(nextTracks);
    pushHistory(items, nextTracks);
  };

  // Copy Selected Clip
  const handleCopySelected = () => {
    if (!selectedItemId) return;
    const target = items.find((i) => i.id === selectedItemId);
    if (target) {
      clipboardItemRef.current = target;
    }
  };

  // Paste Selected Clip
  const handlePasteSelected = () => {
    if (!clipboardItemRef.current) return;
    const clip = clipboardItemRef.current;
    const newStartTime = currentTime;

    const pastedItem: TimelineItem = {
      ...clip,
      id: `item-pasted-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: `${clip.name} (Pasted)`,
      startTime: newStartTime,
    };

    const nextItems = [...items, pastedItem];
    setItems(nextItems);
    setSelectedItemId(pastedItem.id);

    // Automatically increase timeline length when pasting video beyond duration!
    const clipEnd = newStartTime + clip.duration;
    if (clipEnd + 5 > duration) {
      setDuration(Math.ceil(clipEnd + 5));
    }

    pushHistory(nextItems);
  };

  // Split Selected Clip at Playhead
  const handleSplitSelected = () => {
    if (!selectedItemId) return;
    const target = items.find((i) => i.id === selectedItemId);
    if (!target) return;

    if (currentTime <= target.startTime || currentTime >= target.startTime + target.duration) {
      alert('Move playhead inside the clip to split it.');
      return;
    }

    const firstDuration = currentTime - target.startTime;
    const secondDuration = target.duration - firstDuration;

    const firstItem: TimelineItem = {
      ...target,
      duration: firstDuration,
    };

    const secondItem: TimelineItem = {
      ...target,
      id: `item-split-${Date.now()}`,
      name: `${target.name} (Part 2)`,
      startTime: currentTime,
      duration: secondDuration,
      trimStart: target.trimStart + firstDuration * (target.speed || 1),
    };

    const nextItems = items.map((i) => (i.id === selectedItemId ? firstItem : i)).concat(secondItem);
    setItems(nextItems);
    setSelectedItemId(secondItem.id);
    pushHistory(nextItems);
  };

  // Delete Selected Clip
  const handleDeleteSelected = () => {
    if (!selectedItemId) return;
    const nextItems = items.filter((i) => i.id !== selectedItemId);
    setItems(nextItems);
    setSelectedItemId(null);
    pushHistory(nextItems);
  };

  // Duplicate Selected Clip
  const handleDuplicateSelected = () => {
    if (!selectedItemId) return;
    const target = items.find((i) => i.id === selectedItemId);
    if (!target) return;

    const newItem: TimelineItem = {
      ...target,
      id: `item-dup-${Date.now()}`,
      name: `${target.name} Copy`,
      startTime: target.startTime + target.duration + 0.5,
    };

    const nextItems = [...items, newItem];
    setItems(nextItems);
    setSelectedItemId(newItem.id);

    const newEndTime = newItem.startTime + newItem.duration;
    if (newEndTime + 5 > duration) {
      setDuration(Math.ceil(newEndTime + 5));
    }

    pushHistory(nextItems);
  };

  // Track Handlers
  const handleAddTrack = (type: Track['type'], index?: number) => {
    const maxIdx = tracks.reduce((max, t) => Math.max(max, t.index), -1);
    const nextIndex = index !== undefined ? index : maxIdx + 1;
    const newTrack: Track = {
      id: `track-${type}-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      name: `Layer ${nextIndex}`,
      type,
      muted: false,
      locked: false,
      visible: true,
      index: nextIndex,
    };
    setTracks((prev) => [...prev, newTrack]);
  };

  const handleUpdateTrackIndex = (trackId: string, newIndex: number) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, index: newIndex } : t))
    );
  };

  const handleDeleteTrack = (trackId: string) => {
    if (tracks.length <= 1) {
      alert('Cannot delete the last remaining track.');
      return;
    }
    const hasItems = items.some((i) => i.trackId === trackId);
    if (hasItems && !confirm('Deleting this track will remove all clips on it. Continue?')) {
      return;
    }
    setTracks((prev) => prev.filter((t) => t.id !== trackId));
    setItems((prev) => prev.filter((i) => i.trackId !== trackId));
  };

  const handleToggleTrackVisibility = (trackId: string) => {
    setTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, visible: !t.visible } : t)));
  };

  const handleToggleTrackMute = (trackId: string) => {
    setTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, muted: !t.muted } : t)));
  };

  const handleToggleTrackLock = (trackId: string) => {
    setTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, locked: !t.locked } : t)));
  };

  const handleClearAll = () => {
    if (confirm('Are you sure you want to clear all clips from the project?')) {
      setItems([]);
      setSelectedItemId(null);
      pushHistory([]);
    }
  };

  // Handle New Project Creation from Home Screen
  const handleStartNewProject = (config: { name: string; aspectRatio: AspectRatio; preset: 'sample' | 'blank' }) => {
    setProjectName(config.name);
    setAspectRatio(config.aspectRatio);
    setCurrentTime(0);
    setIsPlaying(false);
    setSelectedItemId(null);

    if (config.preset === 'blank') {
      setItems([]);
      setTracks(INITIAL_TRACKS);
      setDuration(15);
      setHistory([{ items: [], tracks: INITIAL_TRACKS }]);
      setHistoryIndex(0);
    } else {
      setItems(INITIAL_ITEMS);
      setTracks(INITIAL_TRACKS);
      setDuration(20);
      setHistory([{ items: INITIAL_ITEMS, tracks: INITIAL_TRACKS }]);
      setHistoryIndex(0);
    }

    // Add to recent projects
    const newProj: SavedProject = {
      id: `proj-${Date.now()}`,
      name: config.name,
      aspectRatio: config.aspectRatio,
      duration: config.preset === 'blank' ? 15 : 20,
      itemCount: config.preset === 'blank' ? 0 : INITIAL_ITEMS.length,
      updatedAt: 'Just now',
      thumbnail: config.preset === 'blank' 
        ? 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&q=80'
        : 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=500&q=80',
    };

    setRecentProjects((prev) => [newProj, ...prev]);
    setCurrentView('editor');
  };

  const handleOpenSavedProject = (project: SavedProject) => {
    setProjectName(project.name);
    setAspectRatio(project.aspectRatio);
    setCurrentTime(0);
    setIsPlaying(false);
    setCurrentView('editor');
  };

  const handleDeleteProject = (id: string) => {
    setRecentProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const selectedItem = items.find((i) => i.id === selectedItemId) || null;

  const [timelineHeight, setTimelineHeight] = useState<number>(280);
  const [isResizingTimeline, setIsResizingTimeline] = useState(false);

  const [sidebarWidth, setSidebarWidth] = useState<number>(350);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);

  const handleMouseDownSidebarResize = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizingSidebar(true);

    const startX = e.clientX;
    const startWidth = sidebarWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const newWidth = Math.max(260, Math.min(650, startWidth + deltaX));
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizingSidebar(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleMouseDownResize = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizingTimeline(true);

    const startY = e.clientY;
    const startHeight = timelineHeight;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = moveEvent.clientY - startY;
      const newHeight = Math.max(120, Math.min(window.innerHeight - 180, startHeight - deltaY));
      setTimelineHeight(newHeight);
    };

    const handleMouseUp = () => {
      setIsResizingTimeline(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  if (currentView === 'home') {
    return (
      <HomeScreen
        onStartNewProject={handleStartNewProject}
        onOpenSavedProject={handleOpenSavedProject}
        recentProjects={recentProjects}
        onDeleteProject={handleDeleteProject}
      />
    );
  }

  return (
    <div className="w-screen h-screen bg-white text-gray-900 flex flex-col overflow-hidden font-sans select-none">
      {/* Top Navbar */}
      <Header
        projectName={projectName}
        setProjectName={setProjectName}
        aspectRatio={aspectRatio}
        setAspectRatio={setAspectRatio}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onUndo={handleUndo}
        onRedo={handleRedo}
        timelineZoom={timelineZoom}
        setTimelineZoom={setTimelineZoom}
        onOpenExport={() => setIsExportOpen(true)}
        onClearAll={handleClearAll}
        selectedItemId={selectedItemId}
        onSplitSelected={handleSplitSelected}
        onDeleteSelected={handleDeleteSelected}
        onGoHome={() => setCurrentView('home')}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      {/* Non-intrusive adaptive theme suggestion banner */}
      <ThemeSuggestionBanner />

      {/* Main Workspace Grid (Left Sidebar full height + Right Workspace with Canvas & Timeline) */}
      <div className="flex-1 flex flex-row overflow-hidden min-h-0 relative">
        {/* Left Sidebar (Spans 100% full height under header down to screen bottom) */}
        <Sidebar
          width={sidebarWidth}
          currentTime={currentTime}
          onAddItem={handleAddItem}
          canvasBg={canvasBg}
          setCanvasBg={setCanvasBg}
          canvasBlurBg={canvasBlurBg}
          setCanvasBlurBg={setCanvasBlurBg}
          selectedItem={selectedItem}
          onUpdateSelectedItem={(updates) => selectedItemId && handleUpdateItem(selectedItemId, updates)}
          onUnselectItem={() => setSelectedItemId(null)}
          aspectRatio={aspectRatio}
          setAspectRatio={setAspectRatio}
          onDeleteSelected={handleDeleteSelected}
          onDuplicateSelected={handleDuplicateSelected}
          items={items}
          tracks={tracks}
          selectedItemId={selectedItemId}
          setSelectedItemId={setSelectedItemId}
          onUpdateTrack={handleUpdateTrack}
        />

        {/* Resizable Vertical Border Strip between Sidebar and Canvas Stage */}
        <div
          onMouseDown={handleMouseDownSidebarResize}
          className={`w-2 hover:w-2.5 bg-gray-200 hover:bg-[#9fe870] cursor-col-resize flex items-center justify-center transition-all select-none z-30 group relative border-x border-gray-300/60 shrink-0 ${
            isResizingSidebar ? 'bg-[#9fe870] w-2.5' : ''
          }`}
          title="Drag left or right to adjust sidebar width"
        >
          <div className="h-12 w-0.5 rounded-full bg-gray-400 group-hover:bg-black transition-colors" />
        </div>

        {/* Right Main Content Area (Canvas Stage on Top + Timeline on Bottom) */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#f8f9fa] relative overflow-hidden">
          {/* Upper Stage */}
          <div className="flex-1 flex flex-row overflow-hidden min-h-0 relative">
            <CanvasStage
              aspectRatio={aspectRatio}
              setAspectRatio={setAspectRatio}
              currentTime={currentTime}
              setCurrentTime={setCurrentTime}
              duration={duration}
              isPlaying={isPlaying}
              setIsPlaying={setIsPlaying}
              items={items}
              tracks={tracks}
              selectedItemId={selectedItemId}
              setSelectedItemId={setSelectedItemId}
              onUpdateItem={handleUpdateItem}
              onSplitSelected={handleSplitSelected}
              onDeleteSelected={handleDeleteSelected}
              onDuplicateSelected={handleDuplicateSelected}
              canvasBg={canvasBg}
              canvasBlurBg={canvasBlurBg}
              setCanvasBg={setCanvasBg}
              onAddItem={handleAddItem}
            />
          </div>

          {/* Resizable Divider Strip between Video Stage and Timeline */}
          <div
            onMouseDown={handleMouseDownResize}
            className={`h-2 hover:h-2.5 bg-gray-200 hover:bg-[#9fe870] cursor-row-resize flex items-center justify-center transition-all select-none z-30 group relative border-y border-gray-300/60 shrink-0 ${
              isResizingTimeline ? 'bg-[#9fe870] h-2.5' : ''
            }`}
            title="Drag up or down to adjust timeline height"
          >
            <div className="w-12 h-0.5 rounded-full bg-gray-400 group-hover:bg-black transition-colors" />
          </div>

          {/* Bottom Multi-track Timeline with Adjustable Height */}
          <div style={{ height: `${timelineHeight}px` }} className="w-full shrink-0 relative overflow-hidden">
            <Timeline
              currentTime={currentTime}
              setCurrentTime={setCurrentTime}
              isPlaying={isPlaying}
              setIsPlaying={setIsPlaying}
              duration={duration}
              items={items}
              tracks={tracks}
              selectedItemId={selectedItemId}
              setSelectedItemId={setSelectedItemId}
              onUpdateItem={handleUpdateItem}
              onSplitSelected={handleSplitSelected}
              onDeleteSelected={handleDeleteSelected}
              onDuplicateSelected={handleDuplicateSelected}
              timelineZoom={timelineZoom}
              setTimelineZoom={setTimelineZoom}
              onToggleTrackMute={handleToggleTrackMute}
              onToggleTrackLock={handleToggleTrackLock}
              onToggleTrackVisibility={handleToggleTrackVisibility}
              onAddTrack={handleAddTrack}
              onDeleteTrack={handleDeleteTrack}
              onUpdateTrackIndex={handleUpdateTrackIndex}
              onAddItem={handleAddItem}
            />
          </div>
        </div>
      </div>

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        projectName={projectName}
        aspectRatio={aspectRatio}
        duration={duration}
        items={items}
        canvasBg={canvasBg}
        canvasBlurBg={canvasBlurBg}
      />

      {/* Keyboard Shortcuts Help Modal */}
      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />
    </div>
  );
}
