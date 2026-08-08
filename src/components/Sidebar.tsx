import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, Video as VideoIcon, Music, Image as ImageIcon, 
  MessageSquare, Type, Sticker, FolderPlus, Sliders, 
  Upload, Wand2, ChevronRight, Search, Mic, MicOff, Plus, Check, Smile, Bell,
  ChevronLeft, RefreshCw, Volume2, VolumeX, Eye, ChevronDown, Zap, Loader2, Crop, RotateCcw, Compass, Grid,
  FlipHorizontal, FlipVertical, RotateCw, Trash2, Copy, Play, X, SlidersHorizontal, Info, Layers
} from 'lucide-react';
import { 
  TALKING_CHARACTERS, SAMPLE_VIDEOS, SAMPLE_IMAGES, SAMPLE_AUDIO, 
  TEXT_PRESETS, STICKER_PRESETS, COLOR_PRESETS, MEME_PRESETS, SOCIAL_POPUPS,
  MemePreset, SocialPopupPreset 
} from '../constants/sampleAssets';
import { SampleMedia, TextPreset, TrackType, TimelineItem, AspectRatio, Keyframe, Track } from '../types/editor';
import { generatePresetKeyframes, EasingType } from '../utils/keyframes';
import { getMediaDuration } from './Timeline';
import { AI_VOICE_PERSONAS, speakText, generateVoiceAudioBlob } from '../utils/audioSynth';
import { removeImageBackground, isBgRemovalLoaded } from '../utils/backgroundRemoval';
import { requestSmartEnhance } from '../utils/geminiEnhance';
import { useTheme } from '../contexts/ThemeContext';
import { sampleImageColor, sampleHexColor } from '../utils/colorSampling';
import { LayersPanel } from './LayersPanel';

const BlendAndMaskControls: React.FC<{
  selectedItem: TimelineItem;
  onUpdateSelectedItem: (updates: Partial<TimelineItem>) => void;
}> = ({ selectedItem, onUpdateSelectedItem }) => {
  const blendModes: { id: GlobalCompositeOperation; label: string }[] = [
    { id: 'source-over', label: 'Normal' },
    { id: 'multiply', label: 'Multiply' },
    { id: 'screen', label: 'Screen' },
    { id: 'overlay', label: 'Overlay' },
    { id: 'darken', label: 'Darken' },
    { id: 'lighten', label: 'Lighten' },
    { id: 'color-dodge', label: 'Color Dodge' },
    { id: 'difference', label: 'Difference' },
    { id: 'exclusion', label: 'Exclusion' },
  ];

  const maskShapes: { id: 'none' | 'circle' | 'rounded' | 'star' | 'heart' | 'diamond' | 'hexagon'; label: string; icon: string }[] = [
    { id: 'none', label: 'None', icon: '✕' },
    { id: 'circle', label: 'Circle', icon: '⚪' },
    { id: 'rounded', label: 'Rounded', icon: '▢' },
    { id: 'star', label: 'Star', icon: '⭐' },
    { id: 'heart', label: 'Heart', icon: '❤️' },
    { id: 'diamond', label: 'Diamond', icon: '🔷' },
    { id: 'hexagon', label: 'Hexagon', icon: '⬡' },
  ];

  return (
    <div className="space-y-3 pt-3 border-t border-gray-100">
      <div className="flex items-center justify-between">
        <h4 className="text-[11px] font-black uppercase text-purple-600 tracking-wider flex items-center space-x-1">
          <span>Blend Mode & Masking</span>
        </h4>
        <span className="text-[9px] bg-purple-100 text-purple-800 font-bold px-1.5 py-0.5 rounded">
          Pro FX
        </span>
      </div>

      {/* Blend Mode Selector */}
      <div className="space-y-1">
        <label className="text-xs font-bold text-gray-700 flex items-center justify-between">
          <span>Blend Mode</span>
          <span className="text-[10px] font-mono text-gray-500 uppercase">{selectedItem.blendMode || 'Normal'}</span>
        </label>
        <select
          value={selectedItem.blendMode || 'source-over'}
          onChange={(e) => onUpdateSelectedItem({ blendMode: e.target.value as GlobalCompositeOperation })}
          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:outline-none focus:border-purple-500 cursor-pointer"
        >
          {blendModes.map((bm) => (
            <option key={bm.id} value={bm.id}>
              {bm.label}
            </option>
          ))}
        </select>
      </div>

      {/* Mask Shape Selector */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-gray-700 flex items-center justify-between">
          <span>Non-Destructive Mask</span>
          <span className="text-[10px] font-mono text-gray-500 capitalize">{selectedItem.maskShape || 'none'}</span>
        </label>
        <div className="grid grid-cols-4 gap-1.5">
          {maskShapes.map((mask) => {
            const isSelected = (selectedItem.maskShape || 'none') === mask.id;
            return (
              <button
                key={mask.id}
                type="button"
                onClick={() => onUpdateSelectedItem({ maskShape: mask.id })}
                className={`p-1.5 rounded-xl border text-[11px] font-bold flex flex-col items-center justify-center transition cursor-pointer ${
                  isSelected
                    ? 'bg-purple-600 border-purple-600 text-white shadow-2xs'
                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className="text-sm">{mask.icon}</span>
                <span className="text-[9px] mt-0.5 truncate">{mask.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface SidebarProps {
  width?: number;
  currentTime?: number;
  onAddItem: (item: Partial<TimelineItem>) => void;
  canvasBg: string;
  setCanvasBg: (bg: string) => void;
  canvasBlurBg: boolean;
  setCanvasBlurBg: (blur: boolean) => void;
  selectedItem: TimelineItem | null;
  onUpdateSelectedItem: (updates: Partial<TimelineItem>) => void;
  onUnselectItem?: () => void;
  aspectRatio?: AspectRatio;
  setAspectRatio?: (ratio: AspectRatio) => void;
  onDeleteSelected?: () => void;
  onDuplicateSelected?: () => void;
  items?: TimelineItem[];
  tracks?: Track[];
  selectedItemId?: string | null;
  setSelectedItemId?: (id: string | null) => void;
  onUpdateTrack?: (trackId: string, updates: Partial<Track>) => void;
}

type TabType = 'media' | 'video' | 'audio' | 'image' | 'text' | 'elements' | 'layers' | 'settings';

export const Sidebar: React.FC<SidebarProps> = ({
  width,
  currentTime = 0,
  onAddItem,
  canvasBg,
  setCanvasBg,
  canvasBlurBg,
  setCanvasBlurBg,
  selectedItem,
  onUpdateSelectedItem,
  onUnselectItem,
  aspectRatio,
  setAspectRatio,
  onDeleteSelected,
  onDuplicateSelected,
  items = [],
  tracks = [],
  selectedItemId = null,
  setSelectedItemId = () => {},
  onUpdateTrack,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('media');
  const [userMediaFilter, setUserMediaFilter] = useState<'All' | 'video' | 'audio' | 'image'>('All');
  const [editSubTab, setEditSubTab] = useState<'animations' | 'adjust'>('animations');
  const [isAdvancedKeyframesOpen, setIsAdvancedKeyframesOpen] = useState(false);
  const [imageSubTab, setImageSubTab] = useState<'animations' | 'shades' | 'sparkles' | 'adjust'>('animations');
  const [videoCategory, setVideoCategory] = useState<string>('All');
  const [mediaSearch, setMediaSearch] = useState('');
  const [customUploadedMedia, setCustomUploadedMedia] = useState<SampleMedia[]>([]);

  // AI Voice & Speech Synthesizer Modal State
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [selectedVoiceId, setSelectedVoiceId] = useState('rachel');
  const [voiceTextPrompt, setVoiceTextPrompt] = useState('Welcome to our video! Professional AI voiceovers rendered instantly for your project.');
  const [voiceSpeed, setVoiceSpeed] = useState(1.0);
  const [voicePitch, setVoicePitch] = useState(1.0);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);

  // AI Video Generator Modal State
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [videoTextPrompt, setVideoTextPrompt] = useState('Futuristic cyberpunk neon city with glowing holograms');
  const [videoStyle, setVideoStyle] = useState('Cinematic');
  const [videoGenDuration, setVideoGenDuration] = useState(10);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);

  // Background Removal Status Message State
  const [bgStatusMsg, setBgStatusMsg] = useState<string>('');

  // Gemini Smart Enhance State
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [enhanceReasoning, setEnhanceReasoning] = useState<string | null>(null);
  const [enhanceError, setEnhanceError] = useState<string | null>(null);

  const { setThemeSuggestion, resolvedTheme } = useTheme();

  useEffect(() => {
    if (selectedItem && (selectedItem.type === 'image' || selectedItem.type === 'video')) {
      const imgSrc = selectedItem.thumbnail || selectedItem.src || selectedItem.sourceUrl;
      if (imgSrc) {
        sampleImageColor(imgSrc).then((res) => {
          if (res.suggestedTheme !== resolvedTheme) {
            setThemeSuggestion({
              suggestedTheme: res.suggestedTheme,
              themeName: res.themeName,
              reason: res.reason,
              sourceImageName: selectedItem.name,
              previewColor: res.hex,
            });
          }
        });
      }
    }
  }, [selectedItem?.id, resolvedTheme]);

  const handleSmartEnhance = async () => {
    if (!selectedItem || !selectedItem.src) return;
    setIsEnhancing(true);
    setEnhanceError(null);
    try {
      const suggestion = await requestSmartEnhance(selectedItem.src);
      onUpdateSelectedItem({
        filters: {
          ...(selectedItem.filters || {
            brightness: 100,
            contrast: 100,
            saturation: 100,
            blur: 0,
            hueRotate: 0,
            grayscale: 0,
            sepia: 0,
            preset: 'none',
          }),
          brightness: Math.round(suggestion.brightness),
          contrast: Math.round(suggestion.contrast),
          saturation: Math.round(suggestion.saturation),
        },
        vibrance: Math.round(suggestion.vibrance),
      });
      setEnhanceReasoning(suggestion.reasoning);
    } catch (err: unknown) {
      console.error('Smart enhance error:', err);
      const msg = err instanceof Error ? err.message : 'Failed to analyze image with Gemini';
      setEnhanceError(msg);
    } finally {
      setIsEnhancing(false);
    }
  };
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleGenerateAIVoice = () => {
    if (!voiceTextPrompt.trim()) return;
    setIsGeneratingVoice(true);

    const persona = AI_VOICE_PERSONAS.find((p) => p.id === selectedVoiceId) || AI_VOICE_PERSONAS[0];
    const { url, duration } = generateVoiceAudioBlob(voiceTextPrompt, voicePitch * persona.pitch, voiceSpeed * persona.speed, persona.formantFreq);

    setTimeout(() => {
      const voiceItem: SampleMedia = {
        id: `ai-voice-${Date.now()}`,
        title: `AI Voice: ${persona.name.split(' ')[0]}`,
        type: 'audio',
        url,
        thumbnail: '',
        duration,
        category: 'AI Voice'
      };

      setCustomUploadedMedia((prev) => [voiceItem, ...prev]);
      addItemToTimeline(voiceItem);

      // Add auto-generated caption clip
      onAddItem({
        name: `Caption: ${voiceTextPrompt.slice(0, 18)}...`,
        type: 'text',
        text: voiceTextPrompt,
        fontSize: 24,
        textColor: '#ffffff',
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        duration,
        width: 80,
        height: 16,
        x: 10,
        y: 80,
      });

      setIsGeneratingVoice(false);
      setIsVoiceModalOpen(false);
      speakText(voiceTextPrompt, voicePitch * persona.pitch, voiceSpeed * persona.speed);
    }, 600);
  };

  const handleGenerateAIVideo = () => {
    if (!videoTextPrompt.trim()) return;
    setIsGeneratingVideo(true);

    setTimeout(() => {
      const sample = SAMPLE_VIDEOS[Math.floor(Math.random() * SAMPLE_VIDEOS.length)];
      onAddItem({
        name: `AI Video: ${videoTextPrompt.slice(0, 20)}...`,
        type: 'video',
        sourceUrl: sample.url,
        thumbnail: sample.thumbnail,
        duration: videoGenDuration,
        trimStart: 0,
        volume: 1,
        speed: 1,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
      });

      setIsGeneratingVideo(false);
      setIsVideoModalOpen(false);
    }, 1000);
  };

  const navTabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'media', label: 'Media', icon: <Upload className="w-5 h-5 text-indigo-600" /> },
    { id: 'video', label: 'Video', icon: <VideoIcon className="w-5 h-5" /> },
    { id: 'audio', label: 'Audio', icon: <Music className="w-5 h-5" /> },
    { id: 'image', label: 'Image', icon: <ImageIcon className="w-5 h-5" /> },
    { id: 'text', label: 'Text', icon: <Type className="w-5 h-5" /> },
    { id: 'elements', label: 'Elements', icon: <Sticker className="w-5 h-5" /> },
    { id: 'layers', label: 'Layers', icon: <Layers className="w-5 h-5 text-purple-600" /> },
    { id: 'settings', label: 'Settings', icon: <Sliders className="w-5 h-5" /> },
  ];

  // Handle local user file upload (Video, Audio, Image)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    for (const file of fileList) {
      const url = URL.createObjectURL(file);
      let type: TrackType = 'video';
      if (file.type.startsWith('audio/')) type = 'audio';
      else if (file.type.startsWith('image/')) type = 'image';

      const duration = type === 'image'
        ? 5
        : await getMediaDuration(url, type === 'audio');

      const newMedia: SampleMedia = {
        id: `upload-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        title: file.name.replace(/\.[^/.]+$/, ''),
        type,
        url,
        thumbnail: type === 'image' ? url : '',
        duration,
        category: 'Uploads'
      };

      setCustomUploadedMedia((prev) => [newMedia, ...prev]);
      addItemToTimeline(newMedia);
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const addItemToTimeline = (media: SampleMedia) => {
    onAddItem({
      name: media.title,
      type: media.type,
      sourceUrl: media.url,
      thumbnail: media.thumbnail,
      duration: media.duration !== undefined ? media.duration : (media.type === 'image' ? 5 : 10),
      width: media.type === 'text' ? 60 : 100,
      height: media.type === 'text' ? 20 : 100,
    });

    // Sample color of added image/video to suggest complementary UI theme
    if (media.type === 'image' || media.type === 'video') {
      const imgSrc = media.thumbnail || media.url;
      if (imgSrc) {
        sampleImageColor(imgSrc).then((res) => {
          if (res.suggestedTheme !== resolvedTheme) {
            setThemeSuggestion({
              suggestedTheme: res.suggestedTheme,
              themeName: res.themeName,
              reason: res.reason,
              sourceImageName: media.title,
              previewColor: res.hex,
            });
          }
        });
      }
    }
  };

  const handleMediaDragStart = (e: React.DragEvent, item: { name: string; type: string; url: string; thumbnail?: string; duration?: number }) => {
    e.dataTransfer.setData('application/clipforge-media', JSON.stringify({
      name: item.name,
      type: item.type,
      sourceUrl: item.url,
      thumbnail: item.thumbnail,
      duration: item.duration !== undefined ? item.duration : (item.type === 'image' ? 5 : 10),
      width: item.type === 'text' ? 60 : 100,
      height: item.type === 'text' ? 20 : 100,
    }));
  };

  const addPresetTextToTimeline = (preset: TextPreset) => {
    onAddItem({
      name: preset.title,
      type: 'text',
      text: preset.text,
      fontFamily: preset.fontFamily,
      fontSize: preset.fontSize,
      textColor: preset.textColor,
      backgroundColor: preset.backgroundColor,
      shadowColor: preset.shadowColor,
      textStylePreset: preset.presetClass,
      duration: 5,
      width: 80,
      height: 25,
      x: 10,
      y: 70,
    });
  };

  const addSocialPopupToTimeline = (popup: SocialPopupPreset) => {
    onAddItem({
      name: popup.name,
      type: 'element',
      text: popup.subText ? `${popup.icon} ${popup.text}\n${popup.subText}` : `${popup.icon} ${popup.text}`,
      fontSize: 22,
      textColor: popup.textColor,
      backgroundColor: popup.bgColor,
      strokeColor: popup.borderColor || 'transparent',
      strokeWidth: popup.borderColor ? 2 : 0,
      duration: 5,
      width: popup.width,
      height: popup.height,
      x: Math.max(5, 50 - popup.width / 2),
      y: 72,
      shapeType: 'badge'
    });
  };

  const addStickerToTimeline = (sticker: typeof STICKER_PRESETS[0]) => {
    onAddItem({
      name: sticker.name,
      type: 'element',
      text: `${sticker.icon} ${sticker.text}`,
      fontSize: 26,
      textColor: '#ffffff',
      backgroundColor: sticker.color,
      duration: 5,
      width: 35,
      height: 12,
      x: 32.5,
      y: 44,
      shapeType: 'badge'
    });
  };

  // Voice recording logic
  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        const duration = Math.max(2, recordingTime);

        const voiceMedia: SampleMedia = {
          id: `voice-${Date.now()}`,
          title: `Voiceover recording (${duration}s)`,
          type: 'audio',
          url: audioUrl,
          thumbnail: '',
          duration,
          category: 'Voiceover'
        };

        setCustomUploadedMedia((prev) => [voiceMedia, ...prev]);
        addItemToTimeline(voiceMedia);
        setRecordingTime(0);
      };

      mediaRecorder.start(200);
      setIsRecording(true);
      setRecordingTime(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      alert('Microphone access is required for voiceover recording.');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      setIsRecording(false);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    }
  };

  const filteredVideos = SAMPLE_VIDEOS.filter((v) => {
    const matchesCategory = videoCategory === 'All' || v.category === videoCategory;
    const matchesSearch = !mediaSearch || v.title.toLowerCase().includes(mediaSearch.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <aside 
      style={width ? { width: `${width}px` } : undefined}
      className={`${width ? '' : 'w-80 sm:w-88'} h-full bg-white border-r border-gray-200 flex flex-row shrink-0 text-gray-900 select-none z-20`}
    >
      {/* 1. Leftmost Icon Navigation Bar */}
      <div className="w-[68px] h-full bg-white border-r border-gray-200 flex flex-col items-center py-2 space-y-1 shrink-0 overflow-y-auto">
        {navTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center w-14 py-2 rounded-xl transition ${
                isActive
                  ? 'bg-gray-100 text-black font-bold shadow-2xs'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <div className={`${isActive ? 'text-black' : 'text-gray-600'}`}>{tab.icon}</div>
              <span className="text-[10px] font-medium mt-1 tracking-tight text-center leading-tight">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* 2. Secondary Expanded Drawer Panel */}
      <div className="flex-1 h-full flex flex-col bg-white overflow-hidden">
        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          multiple
          accept="video/*,audio/*,image/*"
          className="hidden"
        />

        {/* SELECTED ITEM EDIT PANEL (Matches VEED.IO Screenshot when video/media is selected) */}
        {selectedItem ? (
          <div className="p-4 h-full flex flex-col space-y-4 overflow-y-auto bg-white">
            {selectedItem.type === 'image' ? (
              <>
                {/* Header */}
                <div className="flex items-center justify-between text-gray-900 pb-2 border-b border-gray-100">
                  <button
                    onClick={onUnselectItem}
                    className="p-1 rounded-lg hover:bg-gray-100 transition text-gray-700 flex items-center space-x-1"
                    title="Back to library"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    <span className="text-sm font-extrabold">Edit Image</span>
                  </button>

                  <div className="flex items-center space-x-1 shrink-0">
                    {onDuplicateSelected && (
                      <button
                        onClick={onDuplicateSelected}
                        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 hover:text-black transition"
                        title="Duplicate clip"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                    {onDeleteSelected && (
                      <button
                        onClick={onDeleteSelected}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-gray-600 hover:text-rose-600 transition"
                        title="Delete clip"
                      >
                        <Trash2 className="w-4 h-4 text-rose-500" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Replace Button */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-between transition border border-gray-200"
                >
                  <div className="flex items-center space-x-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-gray-600" />
                    <span>Replace Image</span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </button>

                {/* 4 Image Subtabs */}
                <div className="grid grid-cols-4 gap-1 p-1 bg-gray-100 rounded-xl">
                  <button
                    onClick={() => setImageSubTab('animations')}
                    className={`py-1.5 text-[11px] font-bold rounded-lg transition ${
                      imageSubTab === 'animations' ? 'bg-white text-black shadow-2xs' : 'text-gray-500 hover:text-black'
                    }`}
                  >
                    Anim
                  </button>
                  <button
                    onClick={() => setImageSubTab('shades')}
                    className={`py-1.5 text-[11px] font-bold rounded-lg transition ${
                      imageSubTab === 'shades' ? 'bg-white text-black shadow-2xs' : 'text-gray-500 hover:text-black'
                    }`}
                  >
                    Shades
                  </button>
                  <button
                    onClick={() => setImageSubTab('sparkles')}
                    className={`py-1.5 text-[11px] font-bold rounded-lg transition ${
                      imageSubTab === 'sparkles' ? 'bg-white text-black shadow-2xs' : 'text-gray-500 hover:text-black'
                    }`}
                  >
                    Sparkles
                  </button>
                  <button
                    onClick={() => setImageSubTab('adjust')}
                    className={`py-1.5 text-[11px] font-bold rounded-lg transition ${
                      imageSubTab === 'adjust' ? 'bg-white text-black shadow-2xs' : 'text-gray-500 hover:text-black'
                    }`}
                  >
                    Adjust
                  </button>
                </div>

                {/* IMAGE SUBTAB 1: ANIMATIONS */}
                {imageSubTab === 'animations' && (
                  <div className="space-y-3 pt-1">
                    <label className="text-xs font-bold text-gray-800">Motion & Entrance Presets</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'none', label: 'None 🚫' },
                        { id: 'fade', label: 'Fade In 🌫️' },
                        { id: 'zoom-in', label: 'Zoom In 🔍' },
                        { id: 'bounce', label: 'Bounce 🏀' },
                        { id: 'shake', label: 'Shake ⚡' },
                        { id: 'pulse', label: 'Pulse 💓' },
                        { id: 'sparkle-spin', label: 'Sparkle Spin ✨' },
                      ].map((anim) => {
                        const isSelected = (selectedItem.animationPreset || 'none') === anim.id;
                        return (
                          <button
                            key={anim.id}
                            onClick={() => onUpdateSelectedItem({ animationPreset: anim.id as any })}
                            className={`p-2.5 rounded-xl border text-xs font-bold transition text-left flex items-center justify-between ${
                              isSelected
                                ? 'bg-lime-50 border-lime-500 text-black shadow-2xs'
                                : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            <span>{anim.label}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-lime-700 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>

                    {/* Animation Speed / Duration */}
                    <div className="space-y-1 pt-2 border-t border-gray-100">
                      <div className="flex justify-between text-xs font-bold text-gray-800">
                        <span>Animation Speed</span>
                        <span>{(selectedItem.animationDuration || 1).toFixed(1)}s</span>
                      </div>
                      <input
                        type="range"
                        min={0.2}
                        max={3.0}
                        step={0.1}
                        value={selectedItem.animationDuration || 1}
                        onChange={(e) => onUpdateSelectedItem({ animationDuration: Number(e.target.value) })}
                        className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                      />
                    </div>
                  </div>
                )}

                {/* IMAGE SUBTAB 2: SHADES & FILTERS (Visual Canvas Theme Gallery) */}
                {imageSubTab === 'shades' && (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-gray-800">Canvas Color Themes</label>
                      <span className="text-[10px] text-gray-500 font-medium">Visual Swatch Gallery</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        {
                          id: 'none',
                          label: 'Original',
                          tag: 'Default',
                          gradient: 'from-slate-800 via-slate-600 to-slate-400',
                          filterStyle: 'none',
                        },
                        {
                          id: 'sunset',
                          label: 'Sunset Glow',
                          tag: 'Warm 🌅',
                          gradient: 'from-amber-600 via-orange-500 to-rose-600',
                          filterStyle: 'sepia(0.3) saturate(1.4) hue-rotate(-15deg)',
                        },
                        {
                          id: 'vintage',
                          label: 'Vintage Film',
                          tag: 'Retro 🎞️',
                          gradient: 'from-amber-800 via-yellow-700 to-amber-900',
                          filterStyle: 'sepia(0.6) contrast(1.1) brightness(0.9)',
                        },
                        {
                          id: 'emerald',
                          label: 'Emerald Lush',
                          tag: 'Vivid 💚',
                          gradient: 'from-emerald-800 via-teal-600 to-green-500',
                          filterStyle: 'hue-rotate(60deg) saturate(1.3)',
                        },
                        {
                          id: 'bw',
                          label: 'Monochrome',
                          tag: 'Noir 🏁',
                          gradient: 'from-black via-gray-600 to-slate-200',
                          filterStyle: 'grayscale(100%) contrast(1.2)',
                        },
                        {
                          id: 'bloom',
                          label: 'Soft Bloom',
                          tag: 'Dreamy ✨',
                          gradient: 'from-pink-400 via-purple-300 to-indigo-400',
                          filterStyle: 'brightness(1.15) contrast(0.9) saturate(1.2)',
                        },
                        {
                          id: 'cyberpunk',
                          label: 'Cyberpunk',
                          tag: 'Neon ⚡',
                          gradient: 'from-cyan-500 via-fuchsia-600 to-blue-600',
                          filterStyle: 'hue-rotate(180deg) saturate(1.8) contrast(1.2)',
                        },
                        {
                          id: 'warm',
                          label: 'Golden Hour',
                          tag: 'Golden ☀️',
                          gradient: 'from-amber-500 via-yellow-500 to-orange-400',
                          filterStyle: 'sepia(0.2) saturate(1.5) brightness(1.05)',
                        },
                      ].map((shade) => {
                        const isSelected = (selectedItem.shadePreset || 'none') === shade.id;
                        return (
                          <div
                            key={shade.id}
                            onClick={() => onUpdateSelectedItem({ shadePreset: shade.id as any })}
                            className={`group relative rounded-2xl border overflow-hidden cursor-pointer transition transform active:scale-98 ${
                              isSelected
                                ? 'border-amber-500 ring-2 ring-amber-400/40 shadow-md bg-amber-50/50'
                                : 'border-gray-200 hover:border-gray-400 bg-white hover:shadow-xs'
                            }`}
                          >
                            {/* Swatch Image Preview Container */}
                            <div className="relative aspect-video w-full overflow-hidden bg-gray-900">
                              <div
                                className={`w-full h-full bg-gradient-to-tr ${shade.gradient} group-hover:scale-105 transition-transform duration-300`}
                                style={{ filter: shade.filterStyle }}
                              />
                              
                              {/* Swatch Overlay Details */}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent p-2 flex flex-col justify-between">
                                <div className="flex justify-end">
                                  {isSelected && (
                                    <span className="w-5 h-5 rounded-full bg-amber-500 text-black flex items-center justify-center shadow-md">
                                      <Check className="w-3 h-3 stroke-[3]" />
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] font-mono font-extrabold text-amber-300 backdrop-blur-xs bg-black/40 px-1.5 py-0.5 rounded w-max">
                                  {shade.tag}
                                </div>
                              </div>
                            </div>

                            {/* Label */}
                            <div className="p-2 flex items-center justify-between bg-white">
                              <span className={`text-xs font-bold truncate ${isSelected ? 'text-amber-950 font-black' : 'text-gray-800'}`}>
                                {shade.label}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Fine Adjustments */}
                    <div className="space-y-2.5 pt-2 border-t border-gray-100">
                      <h4 className="text-[11px] font-black uppercase text-gray-500 tracking-wider">Fine Tuning</h4>
                      
                      {/* Brightness */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-bold text-gray-800">
                          <span>Brightness</span>
                          <span>{selectedItem.filters?.brightness ?? 100}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={200}
                          value={selectedItem.filters?.brightness ?? 100}
                          onChange={(e) =>
                            onUpdateSelectedItem({
                              filters: { ...(selectedItem.filters || { brightness: 100, contrast: 100, saturation: 100, blur: 0, hueRotate: 0, grayscale: 0, sepia: 0, preset: 'none' }), brightness: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                        />
                      </div>

                      {/* Saturation */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-bold text-gray-800">
                          <span>Saturation</span>
                          <span>{selectedItem.filters?.saturation ?? 100}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={200}
                          value={selectedItem.filters?.saturation ?? 100}
                          onChange={(e) =>
                            onUpdateSelectedItem({
                              filters: { ...(selectedItem.filters || { brightness: 100, contrast: 100, saturation: 100, blur: 0, hueRotate: 0, grayscale: 0, sepia: 0, preset: 'none' }), saturation: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                        />
                      </div>

                      {/* Blur */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-bold text-gray-800">
                          <span>Blur Depth</span>
                          <span>{selectedItem.filters?.blur ?? 0}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={20}
                          value={selectedItem.filters?.blur ?? 0}
                          onChange={(e) =>
                            onUpdateSelectedItem({
                              filters: { ...(selectedItem.filters || { brightness: 100, contrast: 100, saturation: 100, blur: 0, hueRotate: 0, grayscale: 0, sepia: 0, preset: 'none' }), blur: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                        />
                      </div>
                    </div>

                    {/* Blend Mode & Non-Destructive Masking Controls */}
                    <BlendAndMaskControls selectedItem={selectedItem} onUpdateSelectedItem={onUpdateSelectedItem} />
                  </div>
                )}

                {/* IMAGE SUBTAB 3: SPARKLES & FX */}
                {imageSubTab === 'sparkles' && (
                  <div className="space-y-3 pt-1">
                    {/* Sparkle Overlay Toggle */}
                    <div className="p-3 bg-gradient-to-r from-amber-50 to-amber-100 rounded-xl border border-amber-300 flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-8 h-8 rounded-lg bg-amber-400 flex items-center justify-center text-black font-black">
                          ✨
                        </div>
                        <div>
                          <div className="text-xs font-extrabold text-amber-950">AI Sparkle Stars</div>
                          <div className="text-[10px] text-amber-800 font-medium">Twinkling gold star particles</div>
                        </div>
                      </div>
                      <button
                        onClick={() => onUpdateSelectedItem({ sparklesEffect: !selectedItem.sparklesEffect })}
                        className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 ${
                          selectedItem.sparklesEffect ? 'bg-amber-500' : 'bg-gray-300'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                            selectedItem.sparklesEffect ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Vignette Toggle */}
                    <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-8 h-8 rounded-lg bg-gray-800 flex items-center justify-center text-white font-black text-xs">
                          🌓
                        </div>
                        <div>
                          <div className="text-xs font-extrabold text-gray-900">Vignette Edge</div>
                          <div className="text-[10px] text-gray-500 font-medium">Soft dark border gradient</div>
                        </div>
                      </div>
                      <button
                        onClick={() => onUpdateSelectedItem({ vignetteEffect: !selectedItem.vignetteEffect })}
                        className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 ${
                          selectedItem.vignetteEffect ? 'bg-theme-accent' : 'bg-gray-300'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                            selectedItem.vignetteEffect ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Corner Radius */}
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-xs font-bold text-gray-800">
                        <span>Rounded Corner Radius</span>
                        <span>{selectedItem.borderRadius || 0}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={50}
                        value={selectedItem.borderRadius || 0}
                        onChange={(e) => onUpdateSelectedItem({ borderRadius: Number(e.target.value) })}
                        className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                      />
                    </div>

                    {/* Drop Shadow Depth */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-gray-800">
                        <span>Drop Shadow Depth</span>
                        <span>{selectedItem.shadowDepth || 0}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={30}
                        value={selectedItem.shadowDepth || 0}
                        onChange={(e) => onUpdateSelectedItem({ shadowDepth: Number(e.target.value) })}
                        className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                      />
                    </div>
                  </div>
                )}

                {/* IMAGE SUBTAB 4: ADJUST & TRANSFORM */}
                {imageSubTab === 'adjust' && (
                  <div className="space-y-3 pt-1">
                    {/* Opacity */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-gray-800">
                        <span>Opacity</span>
                        <span>{Math.round((selectedItem.opacity ?? 1) * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round((selectedItem.opacity ?? 1) * 100)}
                        onChange={(e) => onUpdateSelectedItem({ opacity: Number(e.target.value) / 100 })}
                        className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                      />
                    </div>

                    {/* Flips & Orientation */}
                    <div className="space-y-2 pt-2 border-t border-gray-100">
                      <label className="text-xs font-bold text-gray-800">Flips & Orientation</label>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          onClick={() => onUpdateSelectedItem({ flipH: !selectedItem.flipH })}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1 transition ${
                            selectedItem.flipH ? 'bg-black text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                          }`}
                        >
                          <FlipHorizontal className="w-4 h-4" />
                          <span>Flip H</span>
                        </button>

                        <button
                          onClick={() => onUpdateSelectedItem({ flipV: !selectedItem.flipV })}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1 transition ${
                            selectedItem.flipV ? 'bg-black text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                          }`}
                        >
                          <FlipVertical className="w-4 h-4" />
                          <span>Flip V</span>
                        </button>

                        <button
                          onClick={() => onUpdateSelectedItem({ rotation: ((selectedItem.rotation || 0) + 90) % 360 })}
                          className="py-2 px-3 rounded-xl border border-gray-200 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold flex items-center justify-center space-x-1 transition"
                        >
                          <RotateCw className="w-4 h-4" />
                          <span>Rotate</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : selectedItem.type === 'text' || selectedItem.type === 'element' ? (
              /* TEXT & ELEMENT EDIT PANEL */
              <div className="space-y-4 pt-1">
                {/* Header */}
                <div className="flex items-center justify-between text-gray-900 pb-2 border-b border-gray-100">
                  <button
                    onClick={onUnselectItem}
                    className="p-1 rounded-lg hover:bg-gray-100 transition text-gray-700 flex items-center space-x-1"
                    title="Back to library"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    <span className="text-sm font-extrabold capitalize">
                      Edit {selectedItem.type}
                    </span>
                  </button>

                  <div className="flex items-center space-x-1 shrink-0">
                    {onDuplicateSelected && (
                      <button
                        onClick={onDuplicateSelected}
                        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 hover:text-black transition"
                        title="Duplicate clip"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                    {onDeleteSelected && (
                      <button
                        onClick={onDeleteSelected}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-gray-600 hover:text-rose-600 transition"
                        title="Delete clip"
                      >
                        <Trash2 className="w-4 h-4 text-rose-500" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Text Content */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-800">Text Content</label>
                  <input
                    type="text"
                    value={selectedItem.text || ''}
                    onChange={(e) => onUpdateSelectedItem({ text: e.target.value, name: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-black font-semibold"
                    placeholder="Type text..."
                  />
                </div>

                {/* Font Family */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-800">Font Family</label>
                  <select
                    value={selectedItem.fontFamily || 'sans-serif'}
                    onChange={(e) => onUpdateSelectedItem({ fontFamily: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-black font-semibold"
                  >
                    <option value="system-ui, sans-serif">System Sans</option>
                    <option value="Impact, sans-serif">Impact</option>
                    <option value="Arial, sans-serif">Arial</option>
                    <option value="Courier New, monospace">Courier Monospace</option>
                    <option value="Georgia, serif">Georgia</option>
                    <option value="Trebuchet MS, sans-serif">Trebuchet</option>
                  </select>
                </div>

                {/* Font Size */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-gray-800">
                    <span>Font Size</span>
                    <span>{selectedItem.fontSize || 32}px</span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={120}
                    value={selectedItem.fontSize || 32}
                    onChange={(e) => onUpdateSelectedItem({ fontSize: Number(e.target.value) })}
                    className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                  />
                </div>

                {/* Text Color & Background Color */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-gray-800">Text Color</label>
                    <div className="flex items-center space-x-2 mt-1">
                      <input
                        type="color"
                        value={selectedItem.textColor || '#ffffff'}
                        onChange={(e) => onUpdateSelectedItem({ textColor: e.target.value })}
                        className="w-8 h-8 rounded-lg border-0 cursor-pointer bg-transparent"
                      />
                      <span className="text-xs font-mono font-bold text-gray-700">{selectedItem.textColor || '#ffffff'}</span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-800">Background</label>
                    <div className="flex items-center space-x-2 mt-1">
                      <input
                        type="color"
                        value={selectedItem.backgroundColor || '#000000'}
                        onChange={(e) => onUpdateSelectedItem({ backgroundColor: e.target.value })}
                        className="w-8 h-8 rounded-lg border-0 cursor-pointer bg-transparent"
                      />
                      <button
                        onClick={() => onUpdateSelectedItem({ backgroundColor: '' })}
                        className="text-[11px] text-gray-500 hover:text-black font-semibold underline"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                </div>

                {/* Transform & Size */}
                <div className="space-y-3 pt-3 border-t border-gray-100">
                  <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Transform & Size</h4>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-gray-800">
                      <span>Width</span>
                      <span>{Math.round(selectedItem.width)}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={150}
                      value={selectedItem.width}
                      onChange={(e) => onUpdateSelectedItem({ width: Number(e.target.value) })}
                      className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-gray-800">
                      <span>Height</span>
                      <span>{Math.round(selectedItem.height)}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={150}
                      value={selectedItem.height}
                      onChange={(e) => onUpdateSelectedItem({ height: Number(e.target.value) })}
                      className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-gray-800">
                      <span>Rotation</span>
                      <span>{selectedItem.rotation || 0}°</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      value={selectedItem.rotation || 0}
                      onChange={(e) => onUpdateSelectedItem({ rotation: Number(e.target.value) })}
                      className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-gray-800">
                      <span>Opacity</span>
                      <span>{Math.round((selectedItem.opacity ?? 1) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round((selectedItem.opacity ?? 1) * 100)}
                      onChange={(e) => onUpdateSelectedItem({ opacity: Number(e.target.value) / 100 })}
                      className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => onUpdateSelectedItem({ flipH: !selectedItem.flipH })}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1 transition ${
                        selectedItem.flipH ? 'bg-black text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                      }`}
                    >
                      <FlipHorizontal className="w-4 h-4" />
                      <span>Flip H</span>
                    </button>
                    <button
                      onClick={() => onUpdateSelectedItem({ flipV: !selectedItem.flipV })}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1 transition ${
                        selectedItem.flipV ? 'bg-black text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                      }`}
                    >
                      <FlipVertical className="w-4 h-4" />
                      <span>Flip V</span>
                    </button>
                  </div>
                </div>

                {/* Blend Mode & Masking */}
                <BlendAndMaskControls selectedItem={selectedItem} onUpdateSelectedItem={onUpdateSelectedItem} />
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="flex items-center justify-between text-gray-900 pb-2 border-b border-gray-100">
                  <button
                    onClick={onUnselectItem}
                    className="p-1 rounded-lg hover:bg-gray-100 transition text-gray-700 flex items-center space-x-1"
                    title="Back to library"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    <span className="text-sm font-extrabold capitalize">
                      Edit {selectedItem.type}
                    </span>
                  </button>

                  <div className="flex items-center space-x-1 shrink-0">
                    {onDuplicateSelected && (
                      <button
                        onClick={onDuplicateSelected}
                        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 hover:text-black transition"
                        title="Duplicate clip"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                    {onDeleteSelected && (
                      <button
                        onClick={onDeleteSelected}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-gray-600 hover:text-rose-600 transition"
                        title="Delete clip"
                      >
                        <Trash2 className="w-4 h-4 text-rose-500" />
                      </button>
                    )}
                  </div>
                </div>

            {/* Replace Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-between transition border border-gray-200"
            >
              <div className="flex items-center space-x-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-gray-600" />
                <span>Replace</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            </button>

            {/* Subtabs: Animations | Adjust */}
            <div className="flex items-center p-1 bg-gray-100 rounded-xl">
              <button
                onClick={() => setEditSubTab('animations')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                  editSubTab === 'animations' ? 'bg-white text-black shadow-2xs' : 'text-gray-500 hover:text-black'
                }`}
              >
                <div className="flex items-center justify-center space-x-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Animations</span>
                </div>
              </button>
              <button
                onClick={() => setEditSubTab('adjust')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                  editSubTab === 'adjust' ? 'bg-white text-black shadow-2xs' : 'text-gray-500 hover:text-black'
                }`}
              >
                <div className="flex items-center justify-center space-x-1">
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Adjust</span>
                </div>
              </button>
            </div>

            {editSubTab === 'animations' && (
              <>
                {/* Speed Controls */}
                <div className="space-y-2 pt-1">
                  <label className="text-xs font-bold text-gray-800">Speed</label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[0.5, 1, 1.5, 2].map((s) => {
                      const isSelected = (selectedItem.speed || 1) === s;
                      return (
                        <button
                          key={s}
                          onClick={() => onUpdateSelectedItem({ speed: s })}
                          className={`py-1.5 text-xs font-bold rounded-xl transition border ${
                            isSelected
                              ? 'bg-theme-accent border-black text-theme-accent-contrast shadow-2xs'
                              : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {s}x
                        </button>
                      );
                    })}
                    <button
                      onClick={() => {
                        const custom = prompt('Enter custom speed multiplier (0.25 to 4.0):', String(selectedItem.speed || 1));
                        if (custom) {
                          const val = Math.max(0.25, Math.min(4, parseFloat(custom)));
                          if (!isNaN(val)) onUpdateSelectedItem({ speed: val });
                        }
                      }}
                      className={`py-1.5 text-xs font-bold rounded-xl transition border ${
                        ![0.5, 1, 1.5, 2].includes(selectedItem.speed || 1)
                          ? 'bg-theme-accent border-black text-theme-accent-contrast shadow-2xs'
                          : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      Custom
                    </button>
                  </div>
                </div>

                {/* Motion Animation Presets */}
                <div className="space-y-2 pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-gray-900 uppercase tracking-wider">
                      Animation Presets
                    </label>
                    {selectedItem.animationPreset && selectedItem.animationPreset !== 'none' && (
                      <span className="text-[10px] font-bold bg-lime-100 text-lime-900 px-2 py-0.5 rounded-full capitalize border border-lime-300">
                        {selectedItem.animationPreset}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'none', label: 'None' },
                      { id: 'fade', label: 'Fade In' },
                      { id: 'zoom-in', label: 'Zoom In' },
                      { id: 'slide-left', label: 'Slide Left' },
                      { id: 'slide-right', label: 'Slide Right' },
                      { id: 'bounce', label: 'Bounce' },
                      { id: 'shake', label: 'Shake' },
                      { id: 'sparkle-spin', label: 'Sparkle Spin' },
                      { id: 'blur-fade', label: 'Blur Fade' },
                      { id: 'pulse', label: 'Pulse' },
                    ].map((preset) => {
                      const isActive = selectedItem.animationPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          onClick={() => {
                            const newKfs = generatePresetKeyframes(preset.id);
                            onUpdateSelectedItem({
                              animationPreset: preset.id as any,
                              keyframes: newKfs,
                            });
                          }}
                          className={`py-1.5 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-between border cursor-pointer ${
                            isActive
                              ? 'bg-black text-white border-black shadow-xs'
                              : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <span>{preset.label}</span>
                          {isActive && <Sparkles className="w-3 h-3 text-theme-accent" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Keyframe System / Advanced Keyframe Editor */}
                <div className="space-y-2.5 pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1.5">
                      <SlidersHorizontal className="w-4 h-4 text-purple-600" />
                      <span className="text-xs font-black text-gray-900 uppercase tracking-wider">
                        Advanced Keyframes
                      </span>
                    </div>
                    <button
                      onClick={() => setIsAdvancedKeyframesOpen((p) => !p)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border transition cursor-pointer ${
                        isAdvancedKeyframesOpen
                          ? 'bg-purple-100 text-purple-900 border-purple-300'
                          : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'
                      }`}
                    >
                      {isAdvancedKeyframesOpen ? 'Hide' : 'Toggle Editor'}
                    </button>
                  </div>

                  {isAdvancedKeyframesOpen && (
                    <div className="p-3 bg-purple-50/50 border border-purple-200/80 rounded-2xl space-y-3">
                      {(() => {
                        const elapsed = Math.max(0, currentTime - selectedItem.startTime);
                        const dur = selectedItem.duration || 1;
                        const clipProgress = Math.max(0, Math.min(1, elapsed / dur));
                        const normTime = Math.round(clipProgress * 100) / 100;
                        const kfs = selectedItem.keyframes || [];

                        return (
                          <>
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-gray-700">Playhead Position:</span>
                              <span className="font-mono font-extrabold text-purple-950 bg-purple-100 px-2 py-0.5 rounded-md border border-purple-200">
                                {Math.round(clipProgress * 100)}% ({elapsed.toFixed(2)}s)
                              </span>
                            </div>

                            {/* Mini Timeline Bar */}
                            <div className="space-y-1">
                              <div className="text-[10px] font-bold text-gray-500 flex justify-between">
                                <span>0%</span>
                                <span>50%</span>
                                <span>100%</span>
                              </div>
                              <div className="relative w-full h-5 bg-purple-100 rounded-lg border border-purple-200 overflow-hidden flex items-center px-1 select-none">
                                {/* Playhead Indicator */}
                                <div
                                  className="absolute top-0 bottom-0 w-0.5 bg-purple-600 z-10 shadow-xs"
                                  style={{ left: `${clipProgress * 100}%` }}
                                />
                                {/* Keyframe Markers */}
                                {kfs.map((kf, i) => (
                                  <div
                                    key={i}
                                    title={`Keyframe #${i + 1} at ${Math.round(kf.time * 100)}%`}
                                    className="absolute w-2.5 h-2.5 bg-black border-2 border-white rounded-full shadow-xs transform -translate-x-1/2 z-20 cursor-pointer hover:scale-125 transition-transform"
                                    style={{ left: `${kf.time * 100}%` }}
                                  />
                                ))}
                              </div>
                            </div>

                            {/* Add Keyframe Button */}
                            <button
                              onClick={() => {
                                const newKf: Keyframe = {
                                  time: normTime,
                                  x: 0,
                                  y: 0,
                                  scale: 1,
                                  rotation: 0,
                                  opacity: 1,
                                  easing: 'easeInOut',
                                };
                                const updated = [...kfs.filter((k) => Math.abs(k.time - normTime) > 0.01), newKf].sort((a, b) => a.time - b.time);
                                onUpdateSelectedItem({ keyframes: updated });
                              }}
                              className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs rounded-xl transition flex items-center justify-center space-x-1.5 shadow-2xs cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Add Keyframe at Playhead ({Math.round(clipProgress * 100)}%)</span>
                            </button>

                            {/* Keyframes List */}
                            {kfs.length === 0 ? (
                              <p className="text-[11px] text-gray-500 italic text-center py-2 bg-white/60 border border-purple-100 rounded-xl">
                                No keyframes active. Choose a preset or click '+ Add Keyframe' above.
                              </p>
                            ) : (
                              <div className="space-y-2.5 pt-1">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-purple-950">
                                    Timeline Keyframes ({kfs.length})
                                  </span>
                                  <button
                                    onClick={() => onUpdateSelectedItem({ keyframes: [] })}
                                    className="text-[10px] text-rose-600 hover:text-rose-800 font-bold underline cursor-pointer"
                                  >
                                    Clear All
                                  </button>
                                </div>

                                {kfs.map((kf, index) => (
                                  <div
                                    key={index}
                                    className="p-2.5 bg-white border border-purple-200 rounded-xl space-y-2 shadow-2xs"
                                  >
                                    {/* Keyframe Card Header */}
                                    <div className="flex items-center justify-between border-b border-gray-100 pb-1.5">
                                      <div className="flex items-center space-x-1.5">
                                        <span className="w-5 h-5 rounded-full bg-purple-600 text-white font-black text-[10px] flex items-center justify-center">
                                          {index + 1}
                                        </span>
                                        <span className="text-xs font-extrabold text-gray-900">
                                          Point at {Math.round(kf.time * 100)}%
                                        </span>
                                      </div>
                                      <button
                                        onClick={() => {
                                          const updated = kfs.filter((_, idx) => idx !== index);
                                          onUpdateSelectedItem({ keyframes: updated });
                                        }}
                                        className="p-1 text-gray-400 hover:text-rose-600 transition cursor-pointer"
                                        title="Delete keyframe"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>

                                    {/* Keyframe Time Position Slider */}
                                    <div className="space-y-1">
                                      <div className="flex justify-between text-[11px] font-bold text-gray-700">
                                        <span>Keyframe Time</span>
                                        <span className="font-mono text-purple-900">{Math.round(kf.time * 100)}%</span>
                                      </div>
                                      <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        value={Math.round(kf.time * 100)}
                                        onChange={(e) => {
                                          const newTime = Number(e.target.value) / 100;
                                          const updated = kfs.map((k, idx) => (idx === index ? { ...k, time: newTime } : k)).sort((a, b) => a.time - b.time);
                                          onUpdateSelectedItem({ keyframes: updated });
                                        }}
                                        className="w-full accent-purple-600 cursor-pointer h-1.5 bg-purple-100 rounded-lg"
                                      />
                                    </div>

                                    {/* Easing Function Select */}
                                    <div className="space-y-1">
                                      <label className="text-[11px] font-bold text-gray-700 block">Easing Curve</label>
                                      <select
                                        value={kf.easing || 'easeInOut'}
                                        onChange={(e) => {
                                          const newEasing = e.target.value as EasingType;
                                          const updated = kfs.map((k, idx) => (idx === index ? { ...k, easing: newEasing } : k));
                                          onUpdateSelectedItem({ keyframes: updated });
                                        }}
                                        className="w-full text-xs font-bold bg-gray-50 border border-gray-200 rounded-lg px-2 py-1.5 text-gray-800 accent-purple-600 cursor-pointer"
                                      >
                                        <option value="linear">Linear</option>
                                        <option value="easeIn">Ease In</option>
                                        <option value="easeOut">Ease Out</option>
                                        <option value="easeInOut">Ease In-Out</option>
                                        <option value="bounce">Bounce</option>
                                        <option value="elastic">Elastic</option>
                                      </select>
                                    </div>

                                    {/* Transform Sliders Grid */}
                                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-gray-100">
                                      {/* Scale */}
                                      <div className="space-y-0.5">
                                        <div className="flex justify-between text-[10px] font-bold text-gray-700">
                                          <span>Scale</span>
                                          <span className="font-mono">{(kf.scale ?? 1).toFixed(2)}x</span>
                                        </div>
                                        <input
                                          type="range"
                                          min={0.2}
                                          max={2.5}
                                          step={0.05}
                                          value={kf.scale ?? 1}
                                          onChange={(e) => {
                                            const val = Number(e.target.value);
                                            const updated = kfs.map((k, idx) => (idx === index ? { ...k, scale: val } : k));
                                            onUpdateSelectedItem({ keyframes: updated });
                                          }}
                                          className="w-full accent-black cursor-pointer h-1 bg-gray-200 rounded-lg"
                                        />
                                      </div>

                                      {/* Opacity */}
                                      <div className="space-y-0.5">
                                        <div className="flex justify-between text-[10px] font-bold text-gray-700">
                                          <span>Opacity</span>
                                          <span className="font-mono">{Math.round((kf.opacity ?? 1) * 100)}%</span>
                                        </div>
                                        <input
                                          type="range"
                                          min={0}
                                          max={100}
                                          value={Math.round((kf.opacity ?? 1) * 100)}
                                          onChange={(e) => {
                                            const val = Number(e.target.value) / 100;
                                            const updated = kfs.map((k, idx) => (idx === index ? { ...k, opacity: val } : k));
                                            onUpdateSelectedItem({ keyframes: updated });
                                          }}
                                          className="w-full accent-black cursor-pointer h-1 bg-gray-200 rounded-lg"
                                        />
                                      </div>

                                      {/* X Offset */}
                                      <div className="space-y-0.5">
                                        <div className="flex justify-between text-[10px] font-bold text-gray-700">
                                          <span>X Offset</span>
                                          <span className="font-mono">{kf.x || 0}px</span>
                                        </div>
                                        <input
                                          type="range"
                                          min={-100}
                                          max={100}
                                          value={kf.x || 0}
                                          onChange={(e) => {
                                            const val = Number(e.target.value);
                                            const updated = kfs.map((k, idx) => (idx === index ? { ...k, x: val } : k));
                                            onUpdateSelectedItem({ keyframes: updated });
                                          }}
                                          className="w-full accent-black cursor-pointer h-1 bg-gray-200 rounded-lg"
                                        />
                                      </div>

                                      {/* Y Offset */}
                                      <div className="space-y-0.5">
                                        <div className="flex justify-between text-[10px] font-bold text-gray-700">
                                          <span>Y Offset</span>
                                          <span className="font-mono">{kf.y || 0}px</span>
                                        </div>
                                        <input
                                          type="range"
                                          min={-100}
                                          max={100}
                                          value={kf.y || 0}
                                          onChange={(e) => {
                                            const val = Number(e.target.value);
                                            const updated = kfs.map((k, idx) => (idx === index ? { ...k, y: val } : k));
                                            onUpdateSelectedItem({ keyframes: updated });
                                          }}
                                          className="w-full accent-black cursor-pointer h-1 bg-gray-200 rounded-lg"
                                        />
                                      </div>

                                      {/* Rotation */}
                                      <div className="col-span-2 space-y-0.5">
                                        <div className="flex justify-between text-[10px] font-bold text-gray-700">
                                          <span>Rotation</span>
                                          <span className="font-mono">{kf.rotation || 0}°</span>
                                        </div>
                                        <input
                                          type="range"
                                          min={-180}
                                          max={180}
                                          value={kf.rotation || 0}
                                          onChange={(e) => {
                                            const val = Number(e.target.value);
                                            const updated = kfs.map((k, idx) => (idx === index ? { ...k, rotation: val } : k));
                                            onUpdateSelectedItem({ keyframes: updated });
                                          }}
                                          className="w-full accent-black cursor-pointer h-1 bg-gray-200 rounded-lg"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* Volume Slider */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-xs font-bold text-gray-800">
                      <Volume2 className="w-4 h-4 text-gray-600" />
                      <span>Volume</span>
                    </div>
                    <span className="text-xs font-extrabold text-gray-900 bg-gray-100 px-2.5 py-0.5 rounded-lg border border-gray-200">
                      {Math.round((selectedItem.volume ?? 1) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    value={Math.round((selectedItem.volume ?? 1) * 100)}
                    onChange={(e) => onUpdateSelectedItem({ volume: Number(e.target.value) / 100 })}
                    className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                  />
                </div>

                {/* Fade Audio In/Out */}
                <div className="flex items-center justify-between py-2.5 my-1 border-t border-b border-gray-100">
                  <div className="flex items-center space-x-2">
                    <VolumeX className="w-4 h-4 text-gray-600" />
                    <span className="text-xs font-bold text-gray-800">Fade Audio In/Out</span>
                  </div>
                  <button
                    onClick={() => {
                      const next = !selectedItem.fadeInOut;
                      onUpdateSelectedItem({
                        fadeInOut: next,
                        fadeIn: next ? 1 : 0,
                        fadeOut: next ? 1 : 0,
                      });
                    }}
                    className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 ease-in-out ${
                      selectedItem.fadeInOut ? 'bg-theme-accent' : 'bg-gray-300'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200 ease-in-out ${
                        selectedItem.fadeInOut ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* AI Tools Section */}
                <div className="space-y-2 pt-1">
                  <h3 className="text-xs font-black text-gray-900 uppercase tracking-wider">AI Tools</h3>

                  <div className="space-y-2">
                    {/* Clean Audio */}
                    <div
                      onClick={() => onUpdateSelectedItem({ cleanAudio: !selectedItem.cleanAudio })}
                      className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                        selectedItem.cleanAudio
                          ? 'bg-lime-50 border-lime-400'
                          : 'bg-white border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start space-x-2.5">
                        <div className="w-7 h-7 rounded-lg bg-lime-100 flex items-center justify-center text-lime-700 shrink-0 mt-0.5">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-gray-900">Clean Audio</div>
                          <p className="text-[10px] text-gray-500 font-medium">Remove background noise</p>
                        </div>
                      </div>
                      <div className="w-6 h-6 rounded-md bg-amber-400 flex items-center justify-center text-black font-black text-[10px] shrink-0 shadow-2xs">
                        ⚡
                      </div>
                    </div>

                    {/* Eye Contact */}
                    <div
                      onClick={() => onUpdateSelectedItem({ eyeContact: !selectedItem.eyeContact })}
                      className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                        selectedItem.eyeContact
                          ? 'bg-lime-50 border-lime-400'
                          : 'bg-white border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start space-x-2.5">
                        <div className="w-7 h-7 rounded-lg bg-lime-100 flex items-center justify-center text-lime-700 shrink-0 mt-0.5">
                          <Eye className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-gray-900">Eye Contact</div>
                          <p className="text-[10px] text-gray-500 font-medium">Always look at the camera</p>
                        </div>
                      </div>
                      <div className="w-6 h-6 rounded-md bg-amber-400 flex items-center justify-center text-black font-black text-[10px] shrink-0 shadow-2xs">
                        ⚡
                      </div>
                    </div>

                    {/* Remove Background */}
                    <div className="space-y-1.5">
                      <div
                        onClick={async () => {
                          if (!selectedItem) return;
                          const isCurrentlyOn = !!selectedItem.removeBackground;

                          if (isCurrentlyOn) {
                            onUpdateSelectedItem({
                              removeBackground: false,
                              isProcessingBg: false,
                            });
                            return;
                          }

                          if (selectedItem.processedSourceUrl) {
                            onUpdateSelectedItem({
                              removeBackground: true,
                              isProcessingBg: false,
                              bgError: undefined,
                            });
                            return;
                          }

                          const src = selectedItem.sourceUrl || selectedItem.thumbnail;
                          if (!src) {
                            onUpdateSelectedItem({
                              bgError: 'No media source available for background removal.',
                            });
                            return;
                          }

                          const isFirstUse = !isBgRemovalLoaded();
                          const initialMsg = isFirstUse
                            ? 'Preparing background removal (first use only, ~24MB)'
                            : 'AI engine erasing background...';

                          setBgStatusMsg(initialMsg);

                          onUpdateSelectedItem({
                            removeBackground: true,
                            isProcessingBg: true,
                            bgError: undefined,
                          });

                          try {
                            const cutoutUrl = await removeImageBackground(src, (status) => {
                              setBgStatusMsg(status);
                            });
                            onUpdateSelectedItem({
                              processedSourceUrl: cutoutUrl,
                              isProcessingBg: false,
                              removeBackground: true,
                              bgError: undefined,
                            });
                          } catch (err: any) {
                            console.error('Failed to remove background:', err);
                            onUpdateSelectedItem({
                              removeBackground: false,
                              isProcessingBg: false,
                              bgError: err?.message || 'Background removal failed.',
                            });
                          } finally {
                            setBgStatusMsg('');
                          }
                        }}
                        className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                          selectedItem.removeBackground
                            ? 'bg-lime-50 border-lime-400'
                            : 'bg-white border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-start space-x-2.5">
                          <div className="w-7 h-7 rounded-lg bg-lime-100 flex items-center justify-center text-lime-700 shrink-0 mt-0.5">
                            <Wand2 className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-gray-900 flex items-center space-x-1.5">
                              <span>Remove Background</span>
                              {selectedItem.processedSourceUrl && selectedItem.removeBackground && (
                                <span className="text-[9px] bg-lime-200 text-lime-900 px-1.5 py-0.2 rounded-full font-extrabold uppercase tracking-wide">
                                  Cutout Active
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-gray-500 font-medium">
                              {selectedItem.isProcessingBg
                                ? (bgStatusMsg || 'AI engine erasing background...')
                                : 'Auto-erase background (WASM AI)'}
                            </p>
                          </div>
                        </div>

                        {selectedItem.isProcessingBg ? (
                          <div className="w-6 h-6 rounded-md bg-lime-200 flex items-center justify-center text-lime-900 shrink-0 shadow-2xs">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-md bg-amber-400 flex items-center justify-center text-black font-black text-[10px] shrink-0 shadow-2xs">
                            ⚡
                          </div>
                        )}
                      </div>

                      {/* One-time "Preparing background removal (first use only, ~24MB)" loading message banner */}
                      {selectedItem.isProcessingBg && bgStatusMsg.includes('first use only') && (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-[10px] font-bold flex items-center space-x-2 shadow-2xs animate-fadeIn">
                          <Loader2 className="w-3.5 h-3.5 text-amber-600 animate-spin shrink-0" />
                          <span>Preparing background removal (first use only, ~24MB)</span>
                        </div>
                      )}

                      {selectedItem.bgError && (
                        <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold flex items-center justify-between">
                          <span>{selectedItem.bgError}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateSelectedItem({ bgError: undefined });
                            }}
                            className="p-0.5 text-rose-500 hover:text-rose-900 font-bold ml-1"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}

            {editSubTab === 'adjust' && (
              <div className="space-y-4 pt-1">
                {/* AI Smart Enhance Card */}
                <div className="p-3.5 bg-gradient-to-r from-purple-50 via-indigo-50 to-emerald-50 border border-purple-200 rounded-xl space-y-2.5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-xs font-black text-purple-950 uppercase tracking-wider">
                      <Sparkles className="w-4 h-4 text-purple-600 animate-pulse" />
                      <span>AI Smart Enhance</span>
                    </div>
                    <span className="text-[10px] font-extrabold bg-purple-200 text-purple-900 px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Gemini 3.6
                    </span>
                  </div>

                  <p className="text-[11px] text-gray-600 font-medium leading-tight">
                    Analyze exposure, lighting flaws, and saturation with Gemini AI vision to auto-tune parameters.
                  </p>

                  <button
                    onClick={handleSmartEnhance}
                    disabled={isEnhancing || !selectedItem || !selectedItem.src}
                    className="w-full py-2 px-3 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white font-extrabold text-xs rounded-lg shadow-sm transition flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    {isEnhancing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>Gemini Analyzing Image...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-purple-200" />
                        <span>Smart Auto-Enhance</span>
                      </>
                    )}
                  </button>

                  {/* Reasoning Tooltip / Feedback Box */}
                  {enhanceReasoning && (
                    <div className="p-2.5 bg-white/90 border border-purple-200 rounded-lg text-xs space-y-1 relative shadow-2xs">
                      <div className="flex items-center justify-between text-[10px] font-black text-purple-900 uppercase">
                        <span className="flex items-center space-x-1">
                          <Info className="w-3 h-3 text-purple-600" />
                          <span>Gemini AI Recommendation</span>
                        </span>
                        <button
                          onClick={() => setEnhanceReasoning(null)}
                          className="p-0.5 text-gray-400 hover:text-gray-700 cursor-pointer"
                          title="Dismiss"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-[11px] text-gray-700 italic leading-snug">
                        "{enhanceReasoning}"
                      </p>
                    </div>
                  )}

                  {enhanceError && (
                    <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-[11px] text-rose-700 font-medium flex items-center justify-between">
                      <span>{enhanceError}</span>
                      <button onClick={() => setEnhanceError(null)} className="p-0.5 text-rose-500 cursor-pointer">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {/* Compare Before/After Hint */}
                  <div className="flex items-center justify-between px-2 py-1.5 bg-white/70 border border-purple-100 rounded-lg text-[11px] font-bold text-gray-700">
                    <span className="flex items-center space-x-1.5">
                      <Eye className="w-3.5 h-3.5 text-purple-600" />
                      <span>Compare Before / After</span>
                    </span>
                    <span className="px-1.5 py-0.5 bg-purple-100 border border-purple-200 rounded text-[10px] font-mono text-purple-900 shadow-2xs">
                      Hold Shift
                    </span>
                  </div>
                </div>
                {/* Crop & Frame Section */}
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-xs font-black text-gray-900 uppercase tracking-wider">
                      <Crop className="w-4 h-4 text-black" />
                      <span>Crop & Frame</span>
                    </div>
                    <button
                      onClick={() => onUpdateSelectedItem({ isCropping: !selectedItem.isCropping })}
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold flex items-center space-x-1.5 transition cursor-pointer ${
                        selectedItem.isCropping
                          ? 'bg-theme-accent text-theme-accent-contrast shadow-xs'
                          : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <Crop className="w-3 h-3" />
                      <span>{selectedItem.isCropping ? 'Cropping Active' : 'Crop Handles'}</span>
                    </button>
                  </div>

                  {/* Crop Presets */}
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold text-gray-500 uppercase">Aspect Presets</div>
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { label: 'Free', ratio: 'Free' },
                        { label: '1:1', ratio: '1:1' },
                        { label: '4:5', ratio: '4:5' },
                        { label: '16:9', ratio: '16:9' },
                        { label: '9:16', ratio: '9:16' },
                      ].map((p) => (
                        <button
                          key={p.label}
                          onClick={() => {
                            if (p.ratio === 'Free') {
                              onUpdateSelectedItem({ cropX: 0, cropY: 0, cropWidth: 100, cropHeight: 100, isCropping: true });
                              return;
                            }
                            let targetRatio = 1;
                            if (p.ratio === '1:1') targetRatio = 1;
                            else if (p.ratio === '4:5') targetRatio = 0.8;
                            else if (p.ratio === '16:9') targetRatio = 16 / 9;
                            else if (p.ratio === '9:16') targetRatio = 9 / 16;

                            const origRatio = (selectedItem.width || 100) / (selectedItem.height || 100);
                            let cW = 100;
                            let cH = 100;
                            let cX = 0;
                            let cY = 0;

                            if (targetRatio > origRatio) {
                              cW = 100;
                              cH = Math.max(10, Math.round((origRatio / targetRatio) * 100));
                              cY = Math.round((100 - cH) / 2);
                            } else {
                              cH = 100;
                              cW = Math.max(10, Math.round((targetRatio / origRatio) * 100));
                              cX = Math.round((100 - cW) / 2);
                            }

                            onUpdateSelectedItem({
                              cropX: cX,
                              cropY: cY,
                              cropWidth: cW,
                              cropHeight: cH,
                              isCropping: true,
                            });
                          }}
                          className="px-1.5 py-1 bg-white hover:bg-gray-200 border border-gray-200 rounded-md text-[10px] font-bold text-gray-800 text-center transition cursor-pointer"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(selectedItem.cropX !== undefined && (selectedItem.cropX > 0 || selectedItem.cropY! > 0 || selectedItem.cropWidth! < 100 || selectedItem.cropHeight! < 100)) && (
                    <button
                      onClick={() => onUpdateSelectedItem({ cropX: 0, cropY: 0, cropWidth: 100, cropHeight: 100 })}
                      className="text-[10px] text-gray-500 hover:text-black font-bold underline cursor-pointer"
                    >
                      Reset Crop Box
                    </button>
                  )}
                </div>

                {/* Straighten Horizon Tool */}
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-xs font-black text-gray-900 uppercase tracking-wider">
                      <Compass className="w-4 h-4 text-black" />
                      <span>Straighten Horizon</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-extrabold font-mono text-gray-800">
                        {(selectedItem.straighten || 0) > 0 ? `+${selectedItem.straighten}°` : `${selectedItem.straighten || 0}°`}
                      </span>
                      {(selectedItem.straighten || 0) !== 0 && (
                        <button
                          onClick={() => onUpdateSelectedItem({ straighten: 0 })}
                          className="text-[10px] text-gray-500 hover:text-black font-bold p-0.5"
                          title="Reset straighten angle"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    step={0.5}
                    value={selectedItem.straighten || 0}
                    onChange={(e) => onUpdateSelectedItem({ straighten: Number(e.target.value) })}
                    className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                  />
                </div>

                {/* Light & Color Tuning */}
                <div className="space-y-3">
                  <div className="text-xs font-black text-gray-900 uppercase tracking-wider pt-1">
                    Tone & Color Adjustments
                  </div>

                  {/* Exposure */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-gray-800">
                      <span>Exposure</span>
                      <span className="font-mono">{selectedItem.exposure || 0}</span>
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={selectedItem.exposure || 0}
                      onChange={(e) => onUpdateSelectedItem({ exposure: Number(e.target.value) })}
                      className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                    />
                  </div>

                  {/* Highlights */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-gray-800">
                      <span>Highlights</span>
                      <span className="font-mono">{selectedItem.highlights || 0}</span>
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={selectedItem.highlights || 0}
                      onChange={(e) => onUpdateSelectedItem({ highlights: Number(e.target.value) })}
                      className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                    />
                  </div>

                  {/* Shadows */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-gray-800">
                      <span>Shadows</span>
                      <span className="font-mono">{selectedItem.shadows || 0}</span>
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={selectedItem.shadows || 0}
                      onChange={(e) => onUpdateSelectedItem({ shadows: Number(e.target.value) })}
                      className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                    />
                  </div>

                  {/* Vibrance */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-gray-800">
                      <span>Vibrance</span>
                      <span className="font-mono">{selectedItem.vibrance || 0}</span>
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={selectedItem.vibrance || 0}
                      onChange={(e) => onUpdateSelectedItem({ vibrance: Number(e.target.value) })}
                      className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                    />
                  </div>

                  {/* Brightness */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-gray-800">
                      <span>Brightness</span>
                      <span className="font-mono">{selectedItem.filters?.brightness ?? 100}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={200}
                      value={selectedItem.filters?.brightness ?? 100}
                      onChange={(e) =>
                        onUpdateSelectedItem({
                          filters: { ...(selectedItem.filters || { brightness: 100, contrast: 100, saturation: 100, blur: 0, hueRotate: 0, grayscale: 0, sepia: 0, preset: 'none' }), brightness: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                    />
                  </div>

                  {/* Contrast */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-gray-800">
                      <span>Contrast</span>
                      <span className="font-mono">{selectedItem.filters?.contrast ?? 100}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={200}
                      value={selectedItem.filters?.contrast ?? 100}
                      onChange={(e) =>
                        onUpdateSelectedItem({
                          filters: { ...(selectedItem.filters || { brightness: 100, contrast: 100, saturation: 100, blur: 0, hueRotate: 0, grayscale: 0, sepia: 0, preset: 'none' }), contrast: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                    />
                  </div>

                  {/* Saturation */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-gray-800">
                      <span>Saturation</span>
                      <span className="font-mono">{selectedItem.filters?.saturation ?? 100}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={200}
                      value={selectedItem.filters?.saturation ?? 100}
                      onChange={(e) =>
                        onUpdateSelectedItem({
                          filters: { ...(selectedItem.filters || { brightness: 100, contrast: 100, saturation: 100, blur: 0, hueRotate: 0, grayscale: 0, sepia: 0, preset: 'none' }), saturation: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                    />
                  </div>

                  {/* Opacity */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-gray-800">
                      <span>Opacity</span>
                      <span className="font-mono">{Math.round((selectedItem.opacity ?? 1) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round((selectedItem.opacity ?? 1) * 100)}
                      onChange={(e) => onUpdateSelectedItem({ opacity: Number(e.target.value) / 100 })}
                      className="w-full accent-black cursor-pointer h-1.5 bg-gray-200 rounded-lg"
                    />
                  </div>

                  {/* Reset All Adjustments */}
                  <div className="pt-2">
                    <button
                      onClick={() =>
                        onUpdateSelectedItem({
                          straighten: 0,
                          cropX: 0,
                          cropY: 0,
                          cropWidth: 100,
                          cropHeight: 100,
                          exposure: 0,
                          highlights: 0,
                          shadows: 0,
                          vibrance: 0,
                          opacity: 1,
                          filters: { brightness: 100, contrast: 100, saturation: 100, blur: 0, hueRotate: 0, grayscale: 0, sepia: 0, preset: 'none' },
                        })
                      }
                      className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs rounded-xl transition flex items-center justify-center space-x-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset All Adjustments</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
              </>
            )}
          </div>
        ) : (
          <>
            {/* USER MEDIA / UPLOADS TAB (Only shows media uploaded by the user) */}
            {activeTab === 'media' && (
              <div className="p-4 h-full flex flex-col space-y-4 overflow-y-auto">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-black text-gray-900">Your Media</h2>
                    <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full border border-gray-200">
                      {customUploadedMedia.length} {customUploadedMedia.length === 1 ? 'file' : 'files'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 font-medium">
                    Upload and manage your custom video, audio, and image files.
                  </p>
                </div>

                {/* Upload Action Drop Zone */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="p-5 border-2 border-dashed border-gray-300 hover:border-black rounded-2xl bg-gray-50 hover:bg-gray-100/80 cursor-pointer text-center transition group flex flex-col items-center justify-center space-y-2 select-none"
                >
                  <div className="w-10 h-10 rounded-full bg-white border border-gray-200 group-hover:border-black group-hover:bg-theme-accent flex items-center justify-center text-gray-700 group-hover:text-theme-accent-contrast transition shadow-2xs">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-900 group-hover:text-black">
                      Click to upload or drag & drop files
                    </div>
                    <div className="text-[10px] font-medium text-gray-400 mt-0.5">
                      Videos, Audios, or Images from your computer
                    </div>
                  </div>
                </div>

                {/* Uploaded Items List */}
                {customUploadedMedia.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center border border-gray-100 rounded-2xl bg-gray-50/50 my-2">
                    <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400 mb-3">
                      <FolderPlus className="w-6 h-6" />
                    </div>
                    <h3 className="text-xs font-bold text-gray-800">No Uploaded Media Yet</h3>
                    <p className="text-[11px] text-gray-500 mt-1 max-w-[220px]">
                      Your uploaded videos, music, and pictures will appear here for easy access across tracks.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    {/* Media Type Filter Pills */}
                    <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
                      {(['All', 'video', 'audio', 'image'] as const).map((filter) => (
                        <button
                          key={filter}
                          onClick={() => setUserMediaFilter(filter)}
                          className={`px-3 py-1 rounded-full text-xs font-bold capitalize transition ${
                            userMediaFilter === filter
                              ? 'bg-black text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {filter}
                        </button>
                      ))}
                    </div>

                    {/* Filtered Custom Uploads Grid */}
                    <div className="space-y-2">
                      {customUploadedMedia
                        .filter((item) => userMediaFilter === 'All' || item.type === userMediaFilter)
                        .map((item) => (
                          <div
                            key={item.id}
                            onClick={() => addItemToTimeline(item)}
                            draggable
                            onDragStart={(e) =>
                              handleMediaDragStart(e, {
                                name: item.title,
                                type: item.type,
                                url: item.url,
                                thumbnail: item.thumbnail,
                                duration: item.duration,
                              })
                            }
                            className="group relative flex items-center p-2 rounded-xl border border-gray-200 bg-white hover:border-black hover:shadow-2xs cursor-pointer transition"
                          >
                            {/* Preview/Icon */}
                            <div className="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center border border-gray-200 relative mr-3">
                              {item.type === 'image' && item.thumbnail ? (
                                <img src={item.thumbnail} alt={item.title} className="w-full h-full object-cover" />
                              ) : item.type === 'video' ? (
                                <div className="w-full h-full bg-gray-900 flex items-center justify-center text-white">
                                  <VideoIcon className="w-5 h-5" />
                                </div>
                              ) : (
                                <div className="w-full h-full bg-lime-100 flex items-center justify-center text-lime-800">
                                  <Music className="w-5 h-5" />
                                </div>
                              )}
                              <span className="absolute bottom-0.5 right-0.5 bg-black/80 text-[9px] text-white px-1 py-0.2 rounded font-mono font-bold">
                                {item.duration ? `${Math.floor(item.duration / 60)}:${Math.floor(item.duration % 60).toString().padStart(2, '0')}` : '0:05'}
                              </span>
                            </div>

                            {/* Details */}
                            <div className="flex-1 min-w-0 pr-2">
                              <div className="text-xs font-bold text-gray-900 truncate">{item.title}</div>
                              <div className="flex items-center space-x-2 mt-0.5">
                                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.2 rounded bg-gray-100 text-gray-600 border border-gray-200">
                                  {item.type}
                                </span>
                                <span className="text-[10px] text-gray-400 font-mono">
                                  {item.duration ? `${item.duration}s` : '5s'}
                                </span>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center space-x-1 shrink-0">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  addItemToTimeline(item);
                                }}
                                className="p-1.5 rounded-lg bg-gray-100 group-hover:bg-theme-accent text-gray-700 group-hover:text-theme-accent-contrast transition"
                                title="Add to timeline"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCustomUploadedMedia((prev) => prev.filter((m) => m.id !== item.id));
                                }}
                                className="p-1.5 rounded-lg hover:bg-rose-50 text-gray-400 hover:text-rose-600 transition"
                                title="Remove from uploads"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

        {/* VIDEO TAB (Matching VEED.IO Screenshot) */}
        {activeTab === 'video' && (
          <div className="p-4 h-full flex flex-col space-y-4 overflow-y-auto">
            <h2 className="text-lg font-black text-gray-900">Video</h2>

            {/* Top Action Buttons: Lime Green Generate + Light Gray Upload */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setIsVideoModalOpen(true)}
                className="flex-1 bg-theme-accent hover:opacity-90 text-theme-accent-contrast font-extrabold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-2xs transition cursor-pointer"
              >
                <Wand2 className="w-4 h-4 fill-current text-theme-accent-contrast" />
                <span>AI Video Generator</span>
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-1.5 border border-gray-200 transition cursor-pointer"
              >
                <Upload className="w-4 h-4 text-gray-600" />
                <span>Upload</span>
              </button>
            </div>

            {/* Talking Characters Section (Avatar Grid matching VEED) */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-gray-900">Talking Characters</span>
                <button className="text-xs font-semibold text-gray-500 hover:text-gray-900 flex items-center">
                  <span>View all</span>
                  <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {TALKING_CHARACTERS.map((char) => (
                  <div
                    key={char.id}
                    onClick={() => addItemToTimeline(char as any)}
                    draggable
                    onDragStart={(e) => handleMediaDragStart(e, { name: char.title, type: char.type, url: char.url, thumbnail: char.thumbnail, duration: char.duration })}
                    className="group relative aspect-square rounded-xl overflow-hidden cursor-pointer border border-gray-200 hover:border-black transition"
                  >
                    <img
                      src={char.thumbnail}
                      alt={char.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition pointer-events-none"
                    />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                      <Plus className="w-5 h-5 text-white bg-black/60 rounded-full p-1" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stock Videos Section */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-gray-900">Stock Videos</span>
                <button className="text-xs font-semibold text-gray-500 hover:text-gray-900 flex items-center">
                  <span>View all</span>
                  <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                </button>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center space-x-1.5 overflow-x-auto pb-2 scrollbar-none">
                {['All', 'Cinematic', 'Nature', 'Ocean', 'Drone', 'Cyberpunk', 'Urban', 'Sports', 'Tech', 'Lo-Fi', 'Countdown'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setVideoCategory(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                      videoCategory === cat
                        ? 'bg-black text-white shadow-xs'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Grid of Stock Videos with Time & Title */}
              <div className="grid grid-cols-2 gap-2.5 mt-2">
                {filteredVideos.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => addItemToTimeline(item)}
                    draggable
                    onDragStart={(e) => handleMediaDragStart(e, { name: item.title, type: item.type, url: item.url, thumbnail: item.thumbnail, duration: item.duration })}
                    className="group relative aspect-video bg-gray-900 rounded-xl overflow-hidden border border-gray-200 cursor-pointer hover:border-black transition shadow-2xs flex flex-col justify-between"
                  >
                    <img src={item.thumbnail} alt={item.title} className="w-full h-full object-cover pointer-events-none group-hover:scale-105 transition duration-300" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2 flex flex-col justify-between">
                      <div className="flex justify-between items-start">
                        <span className="text-[9px] font-mono font-extrabold px-1.5 py-0.5 rounded bg-black/60 text-theme-accent uppercase tracking-wider backdrop-blur-xs">
                          {item.category}
                        </span>
                        <span className="bg-black/75 text-[10px] text-white px-1.5 py-0.5 rounded font-mono font-bold">
                          0:{item.duration < 10 ? `0${item.duration}` : item.duration}
                        </span>
                      </div>
                      
                      <div className="text-[11px] font-bold text-white leading-tight truncate drop-shadow-md">
                        {item.title}
                      </div>
                    </div>

                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                      <div className="bg-theme-accent text-theme-accent-contrast font-extrabold text-xs px-2.5 py-1 rounded-full flex items-center space-x-1 shadow-md">
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Clip</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Uploaded Files */}
            {customUploadedMedia.length > 0 && (
              <div className="pt-2 border-t border-gray-100">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">Your Uploads</span>
                <div className="grid grid-cols-2 gap-2">
                  {customUploadedMedia.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => addItemToTimeline(item)}
                      draggable
                      onDragStart={(e) => handleMediaDragStart(e, { name: item.title, type: item.type, url: item.url, thumbnail: item.thumbnail, duration: item.duration })}
                      className="group relative bg-gray-50 rounded-lg overflow-hidden border border-gray-200 cursor-pointer hover:border-black transition p-1"
                    >
                      <div className="h-16 bg-gray-200 rounded flex items-center justify-center relative overflow-hidden">
                        {item.type === 'image' || item.thumbnail ? (
                          <img src={item.thumbnail || item.url} alt={item.title} className="w-full h-full object-cover pointer-events-none" />
                        ) : (
                          <VideoIcon className="w-6 h-6 text-gray-500" />
                        )}
                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                          <Plus className="w-5 h-5 text-white bg-black/60 rounded-full p-1" />
                        </div>
                      </div>
                      <div className="text-[11px] font-semibold text-gray-800 truncate mt-1">{item.title}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* IMAGE TAB */}
        {activeTab === 'image' && (
          <div className="p-4 h-full flex flex-col space-y-4 overflow-y-auto">
            <h2 className="text-lg font-black text-gray-900">Stock Photos</h2>
            <div className="grid grid-cols-2 gap-2">
              {SAMPLE_IMAGES.map((item) => (
                <div
                  key={item.id}
                  onClick={() => addItemToTimeline(item)}
                  className="group relative aspect-square bg-gray-100 rounded-lg overflow-hidden border border-gray-200 cursor-pointer hover:border-black transition"
                >
                  <img src={item.thumbnail} alt={item.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <Plus className="w-5 h-5 text-white bg-black/60 rounded-full p-1" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TEXT TAB */}
        {activeTab === 'text' && (
          <div className="p-4 h-full flex flex-col space-y-4 overflow-y-auto">
            <h2 className="text-lg font-black text-gray-900">Text & Titles</h2>
            <button
              onClick={() => addPresetTextToTimeline(TEXT_PRESETS[0])}
              className="w-full bg-black hover:bg-gray-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Text Heading</span>
            </button>

            <div className="space-y-2">
              {TEXT_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  onClick={() => addPresetTextToTimeline(preset)}
                  className="p-3 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer hover:border-black transition"
                >
                  <div className="text-xs font-bold text-gray-800">{preset.title}</div>
                  <div className="text-xs text-gray-600 mt-1 truncate">{preset.text}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AUDIO TAB */}
        {activeTab === 'audio' && (
          <div className="p-4 h-full flex flex-col space-y-4 overflow-y-auto">
            <h2 className="text-xl font-black text-gray-900">Audio</h2>

            {/* Top Action Buttons matching VEED Screenshot 2 */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setIsVoiceModalOpen(true)}
                className="bg-theme-accent hover:opacity-90 text-theme-accent-contrast font-extrabold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-1.5 transition shadow-2xs cursor-pointer"
              >
                <Sparkles className="w-4 h-4 fill-current text-theme-accent-contrast" />
                <span>AI voice</span>
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center space-x-1.5 border border-gray-200 transition cursor-pointer"
              >
                <Upload className="w-4 h-4 text-gray-700" />
                <span>Upload</span>
              </button>
            </div>

            {/* Voice Section */}
            <div className="space-y-2 pt-1">
              <div className="text-xs font-bold text-gray-900 flex items-center space-x-1">
                <span className="text-amber-500 font-black">⚡</span>
                <span>Voice</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setIsVoiceModalOpen(true)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center space-x-1 border border-gray-200 transition cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 text-gray-600" />
                  <span>Voice Cloning</span>
                </button>
                <button
                  onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                  className={`font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center space-x-1 border transition ${
                    isRecording ? 'bg-rose-600 text-white border-rose-600 animate-pulse' : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border-gray-200'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>{isRecording ? `Recording ${recordingTime}s` : 'Voiceover'}</span>
                </button>
              </div>
            </div>

            {/* Stock Music Section */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-gray-900">Stock Music</span>
                <button className="text-xs font-semibold text-gray-500 hover:text-gray-900 flex items-center">
                  <span>View all</span>
                  <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                </button>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center space-x-1.5 overflow-x-auto pb-2 scrollbar-none">
                {['All', 'Free', 'Now Trending', 'Lifestyle Vlog', 'Cinematic'].map((cat, idx) => (
                  <button
                    key={cat}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                      idx === 0
                        ? 'bg-black text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Track Cards */}
              <div className="space-y-2 mt-2">
                {SAMPLE_AUDIO.map((audio) => (
                  <div
                    key={audio.id}
                    onClick={() => addItemToTimeline(audio)}
                    className="p-3 bg-gray-50 hover:bg-gray-100 border border-gray-200 hover:border-black rounded-xl cursor-pointer transition flex items-center justify-between group"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                        <Plus className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-gray-900">{audio.title}</div>
                        <div className="text-[10px] text-gray-500">{audio.duration}:00</div>
                      </div>
                    </div>

                    <div className="flex items-end space-x-0.5 h-4 opacity-40 group-hover:opacity-100 transition">
                      <div className="w-1 bg-gray-400 h-2 rounded-full" />
                      <div className="w-1 bg-gray-400 h-4 rounded-full" />
                      <div className="w-1 bg-gray-400 h-3 rounded-full" />
                      <div className="w-1 bg-gray-400 h-1 rounded-full" />
                      <div className="w-1 bg-gray-400 h-3.5 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ELEMENTS TAB */}
        {activeTab === 'elements' && (
          <div className="p-4 h-full flex flex-col space-y-4 overflow-y-auto">
            <div className="flex items-center space-x-2">
              <ChevronRight className="w-4 h-4 text-gray-500 rotate-180 cursor-pointer" />
              <h2 className="text-sm font-bold text-gray-900">
                Animated Stickers <span className="text-[10px] text-gray-400 font-normal">Powered by GIPHY</span>
              </h2>
            </div>

            {/* Search Input Bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search for Animated Stickers"
                className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>

            {/* Confetti Grid */}
            <div>
              <div className="text-xs font-bold text-gray-900 mb-2">Confetti</div>
              <div className="grid grid-cols-4 gap-2">
                {['🎉', '🎊', '✨', '💥', '⭐', '🎈', '🎆', '🌟'].map((emo, idx) => (
                  <div
                    key={idx}
                    onClick={() => addStickerToTimeline({ id: `confetti-${idx}`, name: 'Confetti Sticker', icon: emo })}
                    className="aspect-square bg-gray-50 border border-gray-200 hover:border-black rounded-xl cursor-pointer flex items-center justify-center text-2xl transition hover:scale-105"
                  >
                    {emo}
                  </div>
                ))}
              </div>
            </div>

            {/* Social Media Grid */}
            <div>
              <div className="text-xs font-bold text-gray-900 mb-2">Social Media</div>
              <div className="grid grid-cols-4 gap-2">
                {SOCIAL_POPUPS.map((pop) => (
                  <div
                    key={pop.id}
                    onClick={() => addSocialPopupToTimeline(pop)}
                    className="aspect-square bg-gray-50 border border-gray-200 hover:border-black rounded-xl cursor-pointer flex flex-col items-center justify-center transition hover:scale-105 p-1 text-center"
                  >
                    <span className="text-2xl">{pop.icon}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Work Grid */}
            <div>
              <div className="text-xs font-bold text-gray-900 mb-2">Work</div>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { icon: '🐱', label: 'Hard Work' },
                  { icon: '💻', label: 'Laptop' },
                  { icon: '💼', label: 'Team' },
                  { icon: '📊', label: 'Busy' },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => addStickerToTimeline({ id: `work-${idx}`, name: item.label, icon: item.icon })}
                    className="aspect-square bg-gray-50 border border-gray-200 hover:border-black rounded-xl cursor-pointer flex items-center justify-center text-2xl transition hover:scale-105"
                  >
                    {item.icon}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* LAYERS TAB */}
        {activeTab === 'layers' && (
          <div className="h-full overflow-hidden">
            <LayersPanel
              items={items}
              tracks={tracks}
              selectedItemId={selectedItemId}
              setSelectedItemId={setSelectedItemId}
              onUpdateItem={(id, updates) => onUpdateSelectedItem(updates)}
              onUpdateTrack={onUpdateTrack}
              onDeleteSelected={onDeleteSelected}
              onDuplicateSelected={onDuplicateSelected}
            />
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <div className="p-4 h-full flex flex-col space-y-4 overflow-y-auto">
            <h2 className="text-lg font-black text-gray-900">Canvas Settings</h2>
            <div className="space-y-4">
              {/* Aspect Ratio Selection */}
              {aspectRatio && setAspectRatio && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-800">Canvas Format & Ratio</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { ratio: '16:9', name: 'YouTube / Widescreen' },
                      { ratio: '9:16', name: 'TikTok / Shorts / Reels' },
                      { ratio: '1:1', name: 'Instagram Post' },
                      { ratio: '4:5', name: 'Portrait' },
                      { ratio: '21:9', name: 'Cinematic Ultrawide' },
                    ].map((r) => (
                      <button
                        key={r.ratio}
                        onClick={() => setAspectRatio(r.ratio as AspectRatio)}
                        className={`p-2.5 rounded-xl border text-left transition ${
                          aspectRatio === r.ratio
                            ? 'bg-lime-50 border-lime-500 font-extrabold text-black shadow-2xs'
                            : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <div className="text-xs font-bold">{r.ratio}</div>
                        <div className="text-[10px] text-gray-500">{r.name}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-gray-800">Blur Background Mode</span>
                  <input
                    type="checkbox"
                    checked={canvasBlurBg}
                    onChange={(e) => setCanvasBlurBg(e.target.checked)}
                    className="w-4 h-4 accent-black"
                  />
                </label>
              </div>

              <div>
                <span className="text-xs font-semibold text-gray-700 block mb-2">Background Color</span>
                <div className="grid grid-cols-6 gap-2">
                  {['#000000', '#111827', '#374151', '#ffffff', '#ef4444', '#3b82f6'].map((color) => (
                    <button
                      key={color}
                      onClick={() => {
                        setCanvasBg(color);
                        setCanvasBlurBg(false);
                        const res = sampleHexColor(color);
                        if (res.suggestedTheme !== resolvedTheme) {
                          setThemeSuggestion({
                            suggestedTheme: res.suggestedTheme,
                            themeName: res.themeName,
                            reason: res.reason,
                            sourceImageName: 'Canvas Background',
                            previewColor: res.hex,
                          });
                        }
                      }}
                      className="w-full aspect-square rounded-lg border border-gray-300 shadow-2xs hover:scale-105 transition cursor-pointer"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    )}
  </div>

  {/* AI VOICE GENERATOR MODAL */}
  {isVoiceModalOpen && (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 flex flex-col space-y-4 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-lime-100 text-black font-extrabold flex items-center justify-center">
              <Sparkles className="w-4 h-4 fill-black" />
            </div>
            <div>
              <h3 className="text-base font-black text-gray-900">AI Voiceover & Speech Generator</h3>
              <p className="text-xs text-gray-500 font-medium">Synthesize realistic voice tracks with automatic captions</p>
            </div>
          </div>
          <button
            onClick={() => setIsVoiceModalOpen(false)}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Voice Persona Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-900">Select Voice Persona</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1 border border-gray-200 rounded-xl bg-gray-50">
            {AI_VOICE_PERSONAS.map((p) => {
              const isSelected = selectedVoiceId === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedVoiceId(p.id)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition flex items-center justify-between ${
                    isSelected
                      ? 'bg-lime-50 border-lime-500 shadow-2xs'
                      : 'bg-white border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-gray-900">{p.name}</div>
                    <div className="text-[10px] text-gray-500 truncate max-w-[140px]">{p.description}</div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      speakText(p.previewText, p.pitch, p.speed);
                    }}
                    className="p-1 rounded-lg bg-gray-100 hover:bg-black hover:text-white text-gray-700 transition"
                    title="Test Voice Preview"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Script / Text Prompt Input */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-900">Script / Voiceover Text</label>
          <textarea
            value={voiceTextPrompt}
            onChange={(e) => setVoiceTextPrompt(e.target.value)}
            rows={3}
            placeholder="Type speech script here..."
            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        {/* Speed & Pitch Controls */}
        <div className="grid grid-cols-2 gap-4 pt-1">
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-bold text-gray-800">
              <span>Speed</span>
              <span>{voiceSpeed}x</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={voiceSpeed}
              onChange={(e) => setVoiceSpeed(Number(e.target.value))}
              className="w-full accent-black h-1.5 bg-gray-200 rounded-lg cursor-pointer"
            />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-bold text-gray-800">
              <span>Pitch</span>
              <span>{voicePitch}x</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.5}
              step={0.1}
              value={voicePitch}
              onChange={(e) => setVoicePitch(Number(e.target.value))}
              className="w-full accent-black h-1.5 bg-gray-200 rounded-lg cursor-pointer"
            />
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2 flex items-center space-x-2">
          <button
            onClick={() => speakText(voiceTextPrompt, voicePitch, voiceSpeed)}
            className="px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-800 font-bold text-xs flex items-center space-x-1 transition"
          >
            <Play className="w-4 h-4" />
            <span>Test Script</span>
          </button>
          <button
            onClick={handleGenerateAIVoice}
            disabled={isGeneratingVoice || !voiceTextPrompt.trim()}
            className="flex-1 bg-theme-accent hover:opacity-90 disabled:opacity-50 text-theme-accent-contrast font-extrabold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-md transition cursor-pointer"
          >
            {isGeneratingVoice ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Synthesizing Audio & Captions...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 fill-current text-theme-accent-contrast" />
                <span>Generate & Add to Timeline</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )}

  {/* AI VIDEO GENERATOR MODAL */}
  {isVideoModalOpen && (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 flex flex-col space-y-4 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-black text-white font-extrabold flex items-center justify-center">
              <Wand2 className="w-4 h-4 text-theme-accent" />
            </div>
            <div>
              <h3 className="text-base font-black text-gray-900">AI Video Generator</h3>
              <p className="text-xs text-gray-500 font-medium">Create custom cinematic video clips from text</p>
            </div>
          </div>
          <button
            onClick={() => setIsVideoModalOpen(false)}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Prompt Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-900">Video Description / Prompt</label>
          <textarea
            value={videoTextPrompt}
            onChange={(e) => setVideoTextPrompt(e.target.value)}
            rows={3}
            placeholder="Describe the video scene..."
            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-black"
          />

          {/* Prompt Quick Badges */}
          <div className="flex flex-wrap gap-1 pt-1">
            {[
              'Cyberpunk neon city',
              'Sunset ocean aerial',
              'Futuristic tech HUD',
              'Abstract golden light',
            ].map((promptText) => (
              <button
                key={promptText}
                onClick={() => setVideoTextPrompt(promptText)}
                className="px-2 py-0.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-[10px] font-semibold transition"
              >
                + {promptText}
              </button>
            ))}
          </div>
        </div>

        {/* Style Selection */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-900">Visual Style</label>
          <div className="grid grid-cols-3 gap-1.5">
            {['Cinematic', 'Anime', '3D Render', 'Cyberpunk', 'Photorealistic'].map((style) => (
              <button
                key={style}
                onClick={() => setVideoStyle(style)}
                className={`py-1.5 text-xs font-bold rounded-xl border transition ${
                  videoStyle === style
                    ? 'bg-black text-white border-black shadow-2xs'
                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        {/* Duration Pills */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-900">Clip Duration</label>
          <div className="grid grid-cols-3 gap-2">
            {[5, 10, 15].map((dur) => (
              <button
                key={dur}
                onClick={() => setVideoGenDuration(dur)}
                className={`py-1.5 text-xs font-bold rounded-xl border transition ${
                  videoGenDuration === dur
                    ? 'bg-lime-50 border-lime-500 text-black font-extrabold shadow-2xs'
                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {dur} Seconds
              </button>
            ))}
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            onClick={handleGenerateAIVideo}
            disabled={isGeneratingVideo || !videoTextPrompt.trim()}
            className="w-full bg-theme-accent hover:opacity-90 disabled:opacity-50 text-theme-accent-contrast font-extrabold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-md transition cursor-pointer"
          >
            {isGeneratingVideo ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Rendering AI Video Clip...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 fill-current text-theme-accent-contrast" />
                <span>Generate AI Video</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )}
</aside>
  );
};
