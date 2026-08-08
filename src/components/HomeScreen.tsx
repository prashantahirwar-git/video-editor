import React, { useState } from 'react';
import { 
  Video, Plus, Film, Play, Sparkles, Clock, Trash2, 
  Smartphone, Monitor, Camera, Tv, ArrowRight, Layers,
  Check, Search, FileVideo, Music, Type, Wand2, X,
  ShieldCheck, Lock, Zap, Cpu, HardDrive, Share2, Award, EyeOff, Radio
} from 'lucide-react';
import { AspectRatio } from '../types/editor';

export interface SavedProject {
  id: string;
  name: string;
  aspectRatio: AspectRatio;
  duration: number;
  itemCount: number;
  updatedAt: string;
  thumbnail: string;
  isSample?: boolean;
}

interface HomeScreenProps {
  onStartNewProject: (config: { name: string; aspectRatio: AspectRatio; preset: 'sample' | 'blank' }) => void;
  onOpenSavedProject: (project: SavedProject) => void;
  recentProjects: SavedProject[];
  onDeleteProject?: (id: string) => void;
}

const RATIO_PRESETS: Array<{ ratio: AspectRatio; label: string; sub: string; icon: React.ReactNode; width: number; height: number; tag: string }> = [
  { ratio: '16:9', label: '16:9 Widescreen', sub: 'YouTube, Videos & Presentation', icon: <Monitor className="w-5 h-5" />, width: 1920, height: 1080, tag: 'Most Popular' },
  { ratio: '9:16', label: '9:16 Vertical', sub: 'TikTok, Instagram Reels, Shorts', icon: <Smartphone className="w-5 h-5" />, width: 1080, height: 1920, tag: 'Viral Formats' },
  { ratio: '1:1', label: '1:1 Square', sub: 'Instagram Feed & Social Ads', icon: <Camera className="w-5 h-5" />, width: 1080, height: 1080, tag: 'Square Post' },
  { ratio: '4:5', label: '4:5 Portrait', sub: 'Facebook & Instagram Feed', icon: <FileVideo className="w-5 h-5" />, width: 1080, height: 1350, tag: 'Feed Portrait' },
  { ratio: '21:9', label: '21:9 Cinematic', sub: 'Ultrawide & Movie Trailers', icon: <Tv className="w-5 h-5" />, width: 1920, height: 810, tag: 'Cinematic' },
];

const USE_CASE_IDEAS = [
  {
    title: 'Shorts & TikTok Reels',
    desc: 'Vertical videos with dynamic animated titles, stickers, and trending audio.',
    icon: <Smartphone className="w-5 h-5 text-indigo-400" />,
    ratio: '9:16' as AspectRatio,
    badge: 'Trending'
  },
  {
    title: 'AI Voiceover Videos',
    desc: 'Convert text scripts into professional voiceovers with synced caption overlays.',
    icon: <Sparkles className="w-5 h-5 text-theme-accent" />,
    ratio: '16:9' as AspectRatio,
    badge: 'AI Powered'
  },
  {
    title: 'Product & Social Ads',
    desc: 'Craft eye-catching promos with background blur, overlays, and custom branding.',
    icon: <Camera className="w-5 h-5 text-rose-400" />,
    ratio: '1:1' as AspectRatio,
    badge: 'High Conversion'
  },
  {
    title: 'YouTube Intros & Vlogs',
    desc: 'Multi-track timeline editing with smooth audio crossfades and text styles.',
    icon: <Monitor className="w-5 h-5 text-amber-400" />,
    ratio: '16:9' as AspectRatio,
    badge: 'HD 1080p'
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onStartNewProject,
  onOpenSavedProject,
  recentProjects,
  onDeleteProject,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [projectName, setProjectName] = useState('My Video Project');
  const [selectedRatio, setSelectedRatio] = useState<AspectRatio>('16:9');
  const [selectedPreset, setSelectedPreset] = useState<'sample' | 'blank'>('sample');
  const [searchQuery, setSearchQuery] = useState('');

  const openCreationModal = (ratio: AspectRatio = '16:9') => {
    setSelectedRatio(ratio);
    setProjectName(`Video Project - ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`);
    setIsModalOpen(true);
  };

  const handleConfirmCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) return;
    onStartNewProject({
      name: projectName.trim(),
      aspectRatio: selectedRatio,
      preset: selectedPreset,
    });
    setIsModalOpen(false);
  };

  const filteredProjects = recentProjects.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen w-full bg-[#f8f9fa] text-gray-900 flex flex-col font-sans select-none overflow-y-auto">
      {/* Top Header Navigation */}
      <header className="h-16 bg-white border-b border-gray-200 px-6 sm:px-10 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-black text-theme-accent font-black flex items-center justify-center text-xl shadow-xs">
            C
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-base tracking-tight text-gray-900">ClipForge</span>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-theme-accent text-theme-accent-contrast">
                100% In-Browser & Private
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="hidden md:flex items-center space-x-2 text-xs text-gray-500 font-semibold px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200">
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            <span>No Data Stored • No Server Uploads</span>
          </div>
          <button
            onClick={() => openCreationModal('16:9')}
            className="flex items-center space-x-2 bg-theme-accent hover:opacity-90 text-theme-accent-contrast font-black px-4 py-2 rounded-xl transition shadow-2xs transform active:scale-95 cursor-pointer text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Open Studio</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl w-full mx-auto px-6 py-8 space-y-10 flex-1">
        
        {/* PRIVACY PROMISE BANNER */}
        <div className="bg-emerald-950/90 text-emerald-100 rounded-2xl p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-emerald-800/50 shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-white flex items-center space-x-2">
                <span>100% Private & Anonymous Studio</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-400/20 text-emerald-300 text-[10px] uppercase font-mono">Zero Logs</span>
              </div>
              <p className="text-xs text-emerald-200/80 mt-0.5 font-normal">
                Your videos, audio files, and edits never touch an external server. Everything renders instantly inside your local Web browser.
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2 shrink-0">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-900/80 text-emerald-300 border border-emerald-700/60">
              <Check className="w-3.5 h-3.5 mr-1 text-emerald-400" />
              No Account Required
            </span>
          </div>
        </div>

        {/* HERO BANNER SECTION */}
        <div className="relative rounded-3xl bg-slate-950 text-white p-8 sm:p-12 overflow-hidden shadow-2xl border border-gray-800">
          {/* Decorative glowing gradient blobs */}
          <div className="absolute -right-10 -bottom-10 w-96 h-96 bg-[var(--color-accent)]/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute left-1/3 -top-20 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl space-y-6">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-lime-300">
              <Zap className="w-3.5 h-3.5 text-theme-accent" />
              <span>Next-Gen WebCodecs & Canvas Engine</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight text-white">
              Instant Video Editing with Pure Privacy.
            </h1>

            <p className="text-sm sm:text-base text-gray-300 leading-relaxed font-normal">
              Create professional video clips, layer text overlays, synthesize AI voiceovers, trim audio, and export HD MP4s — completely offline & inside your browser.
            </p>

            {/* Primary Action Button Bar */}
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                onClick={() => openCreationModal('16:9')}
                className="flex items-center space-x-3 bg-theme-accent hover:opacity-90 text-theme-accent-contrast font-black px-7 py-3.5 rounded-2xl transition shadow-xl transform active:scale-95 cursor-pointer text-base"
              >
                <Video className="w-5 h-5 text-theme-accent-contrast fill-current" />
                <span>Start Video Project</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>

              <button
                onClick={() => openCreationModal('9:16')}
                className="flex items-center space-x-2 bg-white/10 hover:bg-white/20 text-white font-bold px-5 py-3.5 rounded-2xl border border-white/20 transition backdrop-blur-xs cursor-pointer text-sm"
              >
                <Smartphone className="w-4 h-4 text-theme-accent" />
                <span>Create Vertical Reel (9:16)</span>
              </button>
            </div>
          </div>
        </div>

        {/* PRESET FORMATS SELECTION */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black text-gray-900 tracking-tight">Choose Canvas Ratio & Format</h2>
              <p className="text-xs text-gray-500 font-medium">Select a canvas format to start editing right away</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {RATIO_PRESETS.map((preset) => (
              <button
                key={preset.ratio}
                onClick={() => openCreationModal(preset.ratio)}
                className="group bg-white hover:bg-gray-50 border border-gray-200 hover:border-black p-4 rounded-2xl transition shadow-2xs hover:shadow-md text-left flex flex-col justify-between space-y-4 cursor-pointer relative overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-xl bg-gray-100 group-hover:bg-theme-accent group-hover:text-theme-accent-contrast text-gray-700 transition">
                    {preset.icon}
                  </div>
                  <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 group-hover:bg-black group-hover:text-white transition">
                    {preset.ratio}
                  </span>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-gray-900 group-hover:text-black">{preset.label}</h3>
                  <p className="text-[10px] text-gray-500 font-medium mt-0.5 leading-tight">{preset.sub}</p>
                </div>

                <div className="pt-1 flex items-center justify-between text-[10px] text-indigo-600 font-bold group-hover:translate-x-0.5 transition">
                  <span>{preset.tag}</span>
                  <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* INSPIRATION / WHAT YOU CAN BUILD */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-gray-900 tracking-tight">What You Can Create Instantaneously</h2>
            <span className="text-xs text-gray-500 font-semibold">Pre-loaded assets & templates inside</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {USE_CASE_IDEAS.map((idea, idx) => (
              <div
                key={idx}
                onClick={() => openCreationModal(idea.ratio)}
                className="bg-white p-5 rounded-2xl border border-gray-200 hover:border-black transition shadow-2xs hover:shadow-md cursor-pointer flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="p-2.5 rounded-xl bg-slate-900 text-white group-hover:bg-theme-accent group-hover:text-theme-accent-contrast transition">
                      {idea.icon}
                    </div>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                      {idea.badge}
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-gray-900 group-hover:text-black">
                    {idea.title}
                  </h3>
                  <p className="text-xs text-gray-500 leading-relaxed font-normal">
                    {idea.desc}
                  </p>
                </div>

                <div className="pt-2 flex items-center space-x-1 text-xs font-bold text-gray-900 group-hover:text-indigo-600 transition">
                  <span>Create Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RECENT PROJECTS SECTION */}
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-gray-200 pt-6">
            <div>
              <h2 className="text-lg font-black text-gray-900 tracking-tight">Recent Local Sessions</h2>
              <p className="text-xs text-gray-500 font-medium">Session state stored in memory & local storage</p>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search local projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Create New Project Card */}
            <button
              onClick={() => openCreationModal('16:9')}
              className="border-2 border-dashed border-gray-300 hover:border-black bg-white/50 hover:bg-white rounded-2xl p-6 flex flex-col items-center justify-center space-y-3 min-h-[160px] transition cursor-pointer text-center group"
            >
              <div className="w-12 h-12 rounded-full bg-gray-100 group-hover:bg-theme-accent flex items-center justify-center text-gray-700 group-hover:text-theme-accent-contrast transition">
                <Plus className="w-6 h-6" />
              </div>
              <div>
                <span className="text-sm font-black text-gray-900 block">Create Blank Project</span>
                <span className="text-xs text-gray-500 font-medium">Start from scratch with custom timeline</span>
              </div>
            </button>

            {/* Filtered Project Cards */}
            {filteredProjects.map((project) => (
              <div
                key={project.id}
                className="bg-white border border-gray-200 hover:border-gray-400 rounded-2xl overflow-hidden transition shadow-2xs hover:shadow-md flex flex-col justify-between group"
              >
                {/* Thumbnail Preview Header */}
                <div 
                  onClick={() => onOpenSavedProject(project)}
                  className="h-32 bg-slate-900 relative cursor-pointer overflow-hidden group"
                >
                  <img
                    src={project.thumbnail}
                    alt={project.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300 opacity-90"
                  />
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-theme-accent text-theme-accent-contrast flex items-center justify-center transform scale-90 group-hover:scale-100 transition shadow-md">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="absolute top-2 left-2 flex items-center space-x-1.5">
                    <span className="px-2 py-0.5 rounded bg-black/70 text-white font-mono text-[10px] font-bold backdrop-blur-xs">
                      {project.aspectRatio}
                    </span>
                    {project.isSample && (
                      <span className="px-2 py-0.5 rounded bg-theme-accent text-theme-accent-contrast text-[10px] font-extrabold uppercase tracking-wide">
                        Demo Clip
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white font-mono text-[10px] font-bold">
                    {project.duration}s
                  </div>
                </div>

                {/* Card Info */}
                <div className="p-4 flex items-start justify-between">
                  <div className="space-y-1">
                    <h3 
                      onClick={() => onOpenSavedProject(project)}
                      className="text-sm font-bold text-gray-900 group-hover:text-black hover:underline cursor-pointer truncate max-w-[180px]"
                    >
                      {project.name}
                    </h3>
                    <div className="flex items-center space-x-3 text-[11px] text-gray-500 font-medium">
                      <span className="flex items-center space-x-1">
                        <Layers className="w-3 h-3 text-gray-400" />
                        <span>{project.itemCount} clips</span>
                      </span>
                      <span>•</span>
                      <span>{project.updatedAt}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => onOpenSavedProject(project)}
                      className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-black hover:text-white text-xs font-bold text-gray-800 transition cursor-pointer"
                    >
                      Open
                    </button>
                    {onDeleteProject && !project.isSample && (
                      <button
                        onClick={() => onDeleteProject(project.id)}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-gray-400 hover:text-rose-600 transition cursor-pointer"
                        title="Delete project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PRIVACY & ARCHITECTURE HIGHLIGHTS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-gray-200">
          <div className="bg-white p-6 rounded-2xl border border-gray-200 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <EyeOff className="w-5 h-5 text-theme-accent" />
            </div>
            <h3 className="text-base font-bold text-gray-900">Zero Server Data Storage</h3>
            <p className="text-xs text-gray-600 leading-relaxed font-normal">
              We never store, analyze, or process your uploaded videos or photos on external databases. Your creative files stay 100% on your machine.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-200 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-theme-accent" />
            </div>
            <h3 className="text-base font-bold text-gray-900">AI Voice & Captions</h3>
            <p className="text-xs text-gray-600 leading-relaxed font-normal">
              Synthesize natural voiceovers with multi-pitch control and automatic text caption generation directly into timeline tracks.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-200 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Zap className="w-5 h-5 text-theme-accent" />
            </div>
            <h3 className="text-base font-bold text-gray-900">Hardware Accelerated MP4</h3>
            <p className="text-xs text-gray-600 leading-relaxed font-normal">
              Export high resolution 1080p MP4 videos with WebCodecs hardware rendering for maximum encoding speed.
            </p>
          </div>
        </div>
      </main>

      {/* Creation Modal Popup */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <form
            onSubmit={handleConfirmCreate}
            className="bg-white border border-gray-200 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col text-gray-900"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-theme-accent text-theme-accent-contrast flex items-center justify-center font-black">
                  <Film className="w-4 h-4 text-theme-accent-contrast" />
                </div>
                <h2 className="text-base font-extrabold text-gray-900">New Video Project</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-black transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-5">
              {/* Project Name Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Project Name</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Enter project title..."
                  required
                  autoFocus
                  className="w-full bg-gray-50 border border-gray-300 focus:border-black rounded-xl px-3.5 py-2.5 text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/20"
                />
              </div>

              {/* Aspect Ratio Selection */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-700">Aspect Ratio</label>
                <div className="grid grid-cols-3 gap-2">
                  {RATIO_PRESETS.map((p) => (
                    <button
                      key={p.ratio}
                      type="button"
                      onClick={() => setSelectedRatio(p.ratio)}
                      className={`p-2.5 rounded-xl border text-left flex flex-col items-center justify-center space-y-1 transition cursor-pointer ${
                        selectedRatio === p.ratio
                          ? 'bg-black text-white border-black shadow-xs font-bold'
                          : 'bg-gray-50 border-gray-200 text-gray-800 hover:bg-gray-100'
                      }`}
                    >
                      <div className="p-1">{p.icon}</div>
                      <span className="text-xs font-bold">{p.ratio}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Content Preset */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-700">Starting Content</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedPreset('sample')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start space-x-2.5 ${
                      selectedPreset === 'sample'
                        ? 'bg-lime-50 border-[var(--color-accent)] text-gray-950 font-bold ring-2 ring-[var(--color-accent)]/50'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Wand2 className="w-4 h-4 text-gray-900 mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold text-gray-900">Sample Demo Clips</div>
                      <div className="text-[10px] text-gray-500 font-normal">Preloaded with sample video & text</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPreset('blank')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start space-x-2.5 ${
                      selectedPreset === 'blank'
                        ? 'bg-lime-50 border-[var(--color-accent)] text-gray-950 font-bold ring-2 ring-[var(--color-accent)]/50'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Plus className="w-4 h-4 text-gray-900 mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold text-gray-900">Blank Canvas</div>
                      <div className="text-[10px] text-gray-500 font-normal">Empty tracks ready for your media</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Privacy Footer inside Modal */}
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center space-x-2 text-[11px] text-emerald-900 font-medium">
                <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Files and clips stay 100% on your device. No cloud sync required.</span>
              </div>

              {/* Action Submit */}
              <div className="pt-2 flex items-center justify-end space-x-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:text-black hover:bg-gray-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-theme-accent hover:opacity-90 text-theme-accent-contrast font-black text-xs transition shadow-2xs transform active:scale-95 cursor-pointer flex items-center space-x-1.5"
                >
                  <span>Open Video Studio</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

