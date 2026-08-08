export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:5' | '21:9' | '4:3';

export type TrackType = 'video' | 'audio' | 'text' | 'image' | 'element';

export interface Keyframe {
  time: number; // 0-1 normalized within item's duration
  x?: number;   // x offset
  y?: number;   // y offset
  scale?: number; // scale multiplier e.g. 1
  rotation?: number; // rotation offset in degrees
  opacity?: number;  // 0-1
  easing: 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'bounce' | 'elastic';
}

export interface FilterSettings {
  brightness: number; // 0 to 200 (100 default)
  contrast: number;   // 0 to 200 (100 default)
  saturation: number; // 0 to 200 (100 default)
  blur: number;       // 0 to 20px (0 default)
  hueRotate: number;  // 0 to 360 deg
  grayscale: number;  // 0 to 100%
  sepia: number;      // 0 to 100%
  preset: string;     // 'none' | 'vivid' | 'cinematic' | 'vintage' | 'bw' | 'cyber' | 'warm' | 'cool'
}

export interface TimelineItem {
  id: string;
  trackId: string;
  name: string;
  type: TrackType;
  startTime: number; // in seconds
  duration: number;  // in seconds
  sourceUrl?: string; // video, audio or image src
  thumbnail?: string;
  
  // Transform & Style
  x: number;          // percent of canvas (0-100)
  y: number;          // percent of canvas (0-100)
  width: number;      // width percent (0-100)
  height: number;     // height percent (0-100)
  rotation: number;   // degrees 0-360
  opacity: number;    // 0 to 1
  flipH: boolean;
  flipV: boolean;
  
  // Video & Audio properties
  volume: number;     // 0 to 1
  speed: number;      // 0.5 to 4
  fadeIn: number;     // seconds
  fadeOut: number;    // seconds
  muted: boolean;
  trimStart: number;  // trim start offset in source video
  
  // Filters
  filters: FilterSettings;
  
  // Text specific properties
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  textColor?: string;
  backgroundColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  bold?: boolean;
  italic?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  textStylePreset?: string;

  // AI & Audio tools
  fadeInOut?: boolean;
  cleanAudio?: boolean;
  eyeContact?: boolean;
  removeBackground?: boolean;
  processedSourceUrl?: string;
  isProcessingBg?: boolean;
  bgError?: string;

  // Image Editing & Animations
  cropX?: number;       // percent 0-100 (default 0)
  cropY?: number;       // percent 0-100 (default 0)
  cropWidth?: number;   // percent 0-100 (default 100)
  cropHeight?: number;  // percent 0-100 (default 100)
  straighten?: number;  // degrees -45 to 45 (default 0)
  isCropping?: boolean; // active crop mode toggle on canvas

  exposure?: number;    // -100 to 100 (default 0)
  highlights?: number;  // -100 to 100 (default 0)
  shadows?: number;     // -100 to 100 (default 0)
  vibrance?: number;    // -100 to 100 (default 0)

  animationPreset?: 'none' | 'fade' | 'zoom-in' | 'slide-left' | 'slide-right' | 'bounce' | 'shake' | 'sparkle-spin' | 'blur-fade' | 'pulse';
  animationDuration?: number; // seconds
  keyframes?: Keyframe[];
  sparklesEffect?: boolean;
  vignetteEffect?: boolean;
  borderRadius?: number; // 0 to 50
  shadowDepth?: number;  // 0 to 30
  shadePreset?: 'none' | 'sunset' | 'vintage' | 'emerald' | 'bw' | 'bloom' | 'cyberpunk' | 'warm';

  // Blend Mode & Masking
  blendMode?: GlobalCompositeOperation;
  maskShape?: 'none' | 'circle' | 'rounded' | 'star' | 'heart' | 'diamond' | 'hexagon';
  
  // Element specific
  shapeType?: 'rectangle' | 'circle' | 'star' | 'badge' | 'arrow';
  fillColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  
  // Transition
  transitionIn?: 'none' | 'fade' | 'slide-left' | 'zoom' | 'spin';
}

export interface Track {
  id: string;
  name?: string;
  type: TrackType;
  muted: boolean;
  locked: boolean;
  visible: boolean;
  index: number; // Layer order index (-2 to 5)
}

export interface SampleMedia {
  id: string;
  title: string;
  type: TrackType;
  url: string;
  thumbnail: string;
  duration?: number;
  category: string;
}

export interface TextPreset {
  id: string;
  title: string;
  text: string;
  fontFamily: string;
  fontSize: number;
  textColor: string;
  backgroundColor?: string;
  shadowColor?: string;
  presetClass: string;
}
