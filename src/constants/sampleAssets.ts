import { SampleMedia, TextPreset } from '../types/editor';

// Talking Characters AI Avatars matching VEED.IO
export const TALKING_CHARACTERS = [
  {
    id: 'char-1',
    title: 'Marcus (Podcast)',
    thumbnail: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&q=80',
    type: 'image' as const,
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&q=80',
    duration: 10,
    category: 'Avatar'
  },
  {
    id: 'char-2',
    title: 'Sarah (Outdoor)',
    thumbnail: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&q=80',
    type: 'image' as const,
    url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&q=80',
    duration: 10,
    category: 'Avatar'
  },
  {
    id: 'char-3',
    title: 'Mei (Creator)',
    thumbnail: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&q=80',
    type: 'image' as const,
    url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&q=80',
    duration: 10,
    category: 'Avatar'
  },
  {
    id: 'char-4',
    title: 'David (Mic Studio)',
    thumbnail: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&q=80',
    type: 'image' as const,
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80',
    duration: 10,
    category: 'Avatar'
  },
  {
    id: 'char-5',
    title: 'Carlos (Speaker)',
    thumbnail: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&q=80',
    type: 'image' as const,
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800&q=80',
    duration: 10,
    category: 'Avatar'
  },
  {
    id: 'char-6',
    title: 'Devon (Studio)',
    thumbnail: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&q=80',
    type: 'image' as const,
    url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&q=80',
    duration: 10,
    category: 'Avatar'
  },
  {
    id: 'char-7',
    title: 'Emma (Home Vlog)',
    thumbnail: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300&q=80',
    type: 'image' as const,
    url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&q=80',
    duration: 10,
    category: 'Avatar'
  },
  {
    id: 'char-8',
    title: 'Alex (Broadcaster)',
    thumbnail: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&q=80',
    type: 'image' as const,
    url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=800&q=80',
    duration: 10,
    category: 'Avatar'
  }
];

// High quality reliable copyright-free video assets & B-Roll
export const SAMPLE_VIDEOS: SampleMedia[] = [
  {
    id: 'vid-1',
    title: 'Neon Cyber City B-Roll',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=400&q=80',
    duration: 15,
    category: 'Cyberpunk'
  },
  {
    id: 'vid-2',
    title: 'Nature & Forest Sunbeams',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=400&q=80',
    duration: 12,
    category: 'Nature'
  },
  {
    id: 'vid-3',
    title: 'Ocean Wave & Sunset Horizon',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&q=80',
    duration: 15,
    category: 'Ocean'
  },
  {
    id: 'vid-4',
    title: 'Coastal Drone Escapes B-Roll',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&q=80',
    duration: 15,
    category: 'Drone'
  },
  {
    id: 'vid-5',
    title: '3-2-1 Cinematic Countdown Intro',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoypasses.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=400&q=80',
    duration: 10,
    category: 'Countdown'
  },
  {
    id: 'vid-6',
    title: 'Lo-Fi Chill Ambient Rain',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=400&q=80',
    duration: 15,
    category: 'Lo-Fi'
  },
  {
    id: 'vid-7',
    title: 'Cinematic Dragon Fantasy',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&q=80',
    duration: 15,
    category: 'Cinematic'
  },
  {
    id: 'vid-8',
    title: 'Urban City Traffic Light Trails',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnTheLakeside.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=400&q=80',
    duration: 15,
    category: 'Urban'
  },
  {
    id: 'vid-9',
    title: 'Supercar Track Racing Action',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=400&q=80',
    duration: 15,
    category: 'Sports'
  },
  {
    id: 'vid-10',
    title: 'Modern Automobile City Drive',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=400&q=80',
    duration: 15,
    category: 'Urban'
  },
  {
    id: 'vid-11',
    title: 'Futuristic Tech & Digital Matrix',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=400&q=80',
    duration: 15,
    category: 'Tech'
  },
  {
    id: 'vid-12',
    title: 'Vibrant Festival & Light Show',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=400&q=80',
    duration: 15,
    category: 'Cinematic'
  }
];

export const SAMPLE_IMAGES: SampleMedia[] = [
  {
    id: 'img-1',
    title: 'Neon Skyline',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=200&q=80',
    duration: 5,
    category: 'Urban'
  },
  {
    id: 'img-2',
    title: 'Sunset Mountains',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=200&q=80',
    duration: 5,
    category: 'Nature'
  },
  {
    id: 'img-3',
    title: 'Abstract Gradient Background',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=800&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=200&q=80',
    duration: 5,
    category: 'Abstract'
  },
  {
    id: 'img-4',
    title: 'Cosmic Nebula Space',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?w=800&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?w=200&q=80',
    duration: 5,
    category: 'Space'
  },
  {
    id: 'img-5',
    title: 'Gaming Setup Neon RGB',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=200&q=80',
    duration: 5,
    category: 'Gaming'
  },
  {
    id: 'img-6',
    title: 'Lo-Fi Aesthetic Coffee Room',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=200&q=80',
    duration: 5,
    category: 'Lo-Fi'
  }
];

export const SAMPLE_AUDIO: SampleMedia[] = [
  {
    id: 'aud-1',
    title: 'Upbeat Synthwave',
    type: 'audio',
    url: 'https://actions.google.com/sounds/v1/science_fiction/alien_spaceship_idle.ogg',
    thumbnail: '',
    duration: 10,
    category: 'Electronic BGM'
  },
  {
    id: 'aud-2',
    title: 'Chill Lo-Fi Rain Beat',
    type: 'audio',
    url: 'https://actions.google.com/sounds/v1/ambiences/rain_heavy.ogg',
    thumbnail: '',
    duration: 15,
    category: 'Ambient BGM'
  },
  {
    id: 'aud-3',
    title: 'Vine Boom Effect 💥',
    type: 'audio',
    url: 'https://actions.google.com/sounds/v1/impacts/crash_metal_heavy.ogg',
    thumbnail: '',
    duration: 2,
    category: 'Meme SFX'
  },
  {
    id: 'aud-4',
    title: 'Airhorn Blast 📢',
    type: 'audio',
    url: 'https://actions.google.com/sounds/v1/transportation/fog_horn.ogg',
    thumbnail: '',
    duration: 3,
    category: 'Meme SFX'
  },
  {
    id: 'aud-5',
    title: 'Applause & Cheer 👏',
    type: 'audio',
    url: 'https://actions.google.com/sounds/v1/human_voices/applause_moderate.ogg',
    thumbnail: '',
    duration: 4,
    category: 'Audience SFX'
  },
  {
    id: 'aud-6',
    title: 'Notification Bell 🔔',
    type: 'audio',
    url: 'https://actions.google.com/sounds/v1/foley/doorbell_ring.ogg',
    thumbnail: '',
    duration: 2,
    category: 'Social SFX'
  },
  {
    id: 'aud-7',
    title: 'Record Scratch ⚡',
    type: 'audio',
    url: 'https://actions.google.com/sounds/v1/foley/paper_rip.ogg',
    thumbnail: '',
    duration: 2,
    category: 'Meme SFX'
  },
  {
    id: 'aud-8',
    title: 'Sad Violin / Fail 🎻',
    type: 'audio',
    url: 'https://actions.google.com/sounds/v1/science_fiction/low_hum.ogg',
    thumbnail: '',
    duration: 5,
    category: 'Meme SFX'
  }
];

// Copyright Free Memes & Reaction Cards
export interface MemePreset {
  id: string;
  title: string;
  category: string;
  thumbnail: string;
  url: string;
  caption: string;
  width: number;
  height: number;
}

export const MEME_PRESETS: MemePreset[] = [
  {
    id: 'meme-1',
    title: 'Doge / Much Wow',
    category: 'Classic Memes',
    thumbnail: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=300&q=80',
    url: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=800&q=80',
    caption: 'MUCH EDIT • VERY WOW',
    width: 40,
    height: 35,
  },
  {
    id: 'meme-2',
    title: 'Mind Blown Space',
    category: 'Mind Blown',
    thumbnail: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?w=300&q=80',
    url: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?w=800&q=80',
    caption: 'MIND BLOWN 🤯',
    width: 45,
    height: 30,
  },
  {
    id: 'meme-3',
    title: 'Gigachad / Absolute Cinema',
    category: 'Reaction',
    thumbnail: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&q=80',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&q=80',
    caption: 'ABSOLUTE CINEMA ✋🗿🤚',
    width: 40,
    height: 35,
  },
  {
    id: 'meme-4',
    title: 'Stonks / Up Only',
    category: 'Finance Meme',
    thumbnail: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=300&q=80',
    url: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&q=80',
    caption: 'STONKS 📈',
    width: 45,
    height: 35,
  },
  {
    id: 'meme-5',
    title: 'Pop Cat Reaction',
    category: 'Animals',
    thumbnail: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=300&q=80',
    url: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=800&q=80',
    caption: 'POP POP POP 🐱',
    width: 35,
    height: 35,
  },
  {
    id: 'meme-6',
    title: 'Confused Looking Around',
    category: 'Confusion',
    thumbnail: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=300&q=80',
    url: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=800&q=80',
    caption: 'WAIT, WHAT? 🤔',
    width: 40,
    height: 35,
  },
  {
    id: 'meme-7',
    title: 'Sigma Glasses & Thug Life',
    category: 'Overlays',
    thumbnail: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=300&q=80',
    url: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80',
    caption: 'SIGMA GRINDSET 🕶️',
    width: 38,
    height: 30,
  },
  {
    id: 'meme-8',
    title: 'Success Kid',
    category: 'Achievement',
    thumbnail: 'https://images.unsplash.com/photo-1485546246426-74dc88dec4d9?w=300&q=80',
    url: 'https://images.unsplash.com/photo-1485546246426-74dc88dec4d9?w=800&q=80',
    caption: 'NAILED IT! ✊',
    width: 38,
    height: 32,
  }
];

// YouTube, Instagram, TikTok & Social Call-To-Action Popups
export interface SocialPopupPreset {
  id: string;
  name: string;
  platform: 'YouTube' | 'Instagram' | 'TikTok' | 'Twitter' | 'General';
  icon: string;
  text: string;
  subText?: string;
  bgColor: string;
  textColor: string;
  borderColor?: string;
  width: number;
  height: number;
}

export const SOCIAL_POPUPS: SocialPopupPreset[] = [
  {
    id: 'pop-yt-sub',
    name: 'YouTube Subscribe & Bell',
    platform: 'YouTube',
    icon: '🔔',
    text: 'SUBSCRIBE',
    subText: 'Turn on notifications!',
    bgColor: '#dc2626',
    textColor: '#ffffff',
    width: 45,
    height: 14,
  },
  {
    id: 'pop-yt-like',
    name: 'Smash Like Button',
    platform: 'YouTube',
    icon: '👍',
    text: 'SMASH THAT LIKE!',
    bgColor: '#1e293b',
    textColor: '#facc15',
    borderColor: '#eab308',
    width: 40,
    height: 12,
  },
  {
    id: 'pop-insta-follow',
    name: 'Instagram Follow Tag',
    platform: 'Instagram',
    icon: '📸',
    text: 'Follow @ClipForge',
    subText: 'Daily Edits & Shorts',
    bgColor: '#833ab4',
    textColor: '#ffffff',
    width: 42,
    height: 14,
  },
  {
    id: 'pop-insta-heart',
    name: 'Double Tap to Like',
    platform: 'Instagram',
    icon: '❤️',
    text: 'DOUBLE TAP TO LIKE',
    bgColor: '#be123c',
    textColor: '#ffffff',
    width: 38,
    height: 12,
  },
  {
    id: 'pop-tt-part2',
    name: 'TikTok Follow for Part 2',
    platform: 'TikTok',
    icon: '🎵',
    text: 'Follow for Part 2 🔥',
    subText: 'Link in Bio 🔗',
    bgColor: '#000000',
    textColor: '#25f4ee',
    borderColor: '#fe2c55',
    width: 44,
    height: 14,
  },
  {
    id: 'pop-comment-share',
    name: 'Comment & Share Pill',
    platform: 'General',
    icon: '💬',
    text: 'COMMENT & SHARE',
    subText: 'Tag your friends below!',
    bgColor: '#4f46e5',
    textColor: '#ffffff',
    width: 42,
    height: 13,
  },
  {
    id: 'pop-trending',
    name: 'Viral / Trending Badge',
    platform: 'General',
    icon: '🔥',
    text: 'VIRAL #1 TRENDING',
    bgColor: '#ea580c',
    textColor: '#ffffff',
    width: 38,
    height: 11,
  },
  {
    id: 'pop-spoiler',
    name: 'Warning / Spoiler Alert',
    platform: 'General',
    icon: '⚠️',
    text: 'SPOILER ALERT!',
    bgColor: '#eab308',
    textColor: '#000000',
    width: 36,
    height: 11,
  },
  {
    id: 'pop-live',
    name: 'Live Stream Badge',
    platform: 'General',
    icon: '🔴',
    text: 'LIVE NOW',
    bgColor: '#991b1b',
    textColor: '#ffffff',
    width: 30,
    height: 10,
  },
  {
    id: 'pop-free',
    name: '100% Free / Link in Bio',
    platform: 'General',
    icon: '🎁',
    text: '100% FREE DOWNLOAD',
    bgColor: '#15803d',
    textColor: '#ffffff',
    width: 40,
    height: 12,
  }
];

export const TEXT_PRESETS: TextPreset[] = [
  {
    id: 'txt-title',
    title: 'Main Title',
    text: 'YOUR HEADING HERE',
    fontFamily: 'Impact, sans-serif',
    fontSize: 48,
    textColor: '#ffffff',
    backgroundColor: '#00000088',
    shadowColor: 'rgba(0,0,0,0.8)',
    presetClass: 'font-black tracking-wider uppercase'
  },
  {
    id: 'txt-subtitle',
    title: 'Subheading',
    text: 'Add engaging subtitle text',
    fontFamily: 'system-ui, sans-serif',
    fontSize: 28,
    textColor: '#6366f1',
    shadowColor: 'rgba(99,102,241,0.5)',
    presetClass: 'font-bold tracking-wide'
  },
  {
    id: 'txt-yt-lowerthird',
    title: 'YouTube Lower Third',
    text: 'PRESENTS: THE ULTIMATE EDIT',
    fontFamily: 'system-ui, sans-serif',
    fontSize: 26,
    textColor: '#ffffff',
    backgroundColor: '#dc2626',
    presetClass: 'font-extrabold uppercase px-4 py-1.5'
  },
  {
    id: 'txt-neon',
    title: 'Neon Glow',
    text: 'NEON NIGHTS',
    fontFamily: 'Trebuchet MS, sans-serif',
    fontSize: 44,
    textColor: '#38bdf8',
    shadowColor: '#0ea5e9',
    presetClass: 'font-extrabold tracking-widest'
  },
  {
    id: 'txt-badge',
    title: 'Yellow Label',
    text: 'SPECIAL PROMO',
    fontFamily: 'Arial, sans-serif',
    fontSize: 24,
    textColor: '#0f172a',
    backgroundColor: '#facc15',
    presetClass: 'font-extrabold uppercase px-3 py-1'
  },
  {
    id: 'txt-caption',
    title: 'Video Caption',
    text: 'Click here to edit this subtitle caption block',
    fontFamily: 'system-ui, sans-serif',
    fontSize: 22,
    textColor: '#ffffff',
    backgroundColor: 'rgba(0,0,0,0.7)',
    presetClass: 'font-medium'
  },
  {
    id: 'txt-cyber',
    title: 'Cyberpunk Red',
    text: 'GLITCH VIBES',
    fontFamily: 'Courier New, monospace',
    fontSize: 40,
    textColor: '#ef4444',
    backgroundColor: '#000000',
    shadowColor: '#dc2626',
    presetClass: 'font-bold uppercase tracking-widest'
  }
];

export const STICKER_PRESETS = [
  { id: 'stk-1', name: 'Like Button', icon: '👍', color: '#3b82f6', text: 'LIKE' },
  { id: 'stk-2', name: 'Subscribe Pill', icon: '🔔', color: '#ef4444', text: 'SUBSCRIBE' },
  { id: 'stk-3', name: 'Fire Badge', icon: '🔥', color: '#f97316', text: 'TRENDING' },
  { id: 'stk-4', name: 'Star Rating', icon: '⭐', color: '#eab308', text: '5 STARS' },
  { id: 'stk-5', name: 'New Tag', icon: '✨', color: '#a855f7', text: 'NEW VIDEO' },
  { id: 'stk-6', name: 'Verified Check', icon: '✅', color: '#10b981', text: 'VERIFIED' },
  { id: 'stk-7', name: '100% Real', icon: '💯', color: '#ec4899', text: 'LEGIT' },
  { id: 'stk-8', name: 'Flame On', icon: '💥', color: '#dc2626', text: 'BOOM' }
];

export const COLOR_PRESETS = [
  { id: 'none', name: 'Normal', filter: { brightness: 100, contrast: 100, saturation: 100, blur: 0, hueRotate: 0, grayscale: 0, sepia: 0, preset: 'none' } },
  { id: 'vivid', name: 'Vivid Colors', filter: { brightness: 110, contrast: 120, saturation: 150, blur: 0, hueRotate: 0, grayscale: 0, sepia: 0, preset: 'vivid' } },
  { id: 'cinematic', name: 'Cinematic Blue', filter: { brightness: 95, contrast: 115, saturation: 110, blur: 0, hueRotate: 190, grayscale: 0, sepia: 10, preset: 'cinematic' } },
  { id: 'vintage', name: 'Vintage Warm', filter: { brightness: 105, contrast: 90, saturation: 90, blur: 0, hueRotate: 0, grayscale: 0, sepia: 40, preset: 'vintage' } },
  { id: 'bw', name: 'B&W Film', filter: { brightness: 100, contrast: 130, saturation: 0, blur: 0, hueRotate: 0, grayscale: 100, sepia: 0, preset: 'bw' } },
  { id: 'cyber', name: 'Cyber Neon', filter: { brightness: 110, contrast: 130, saturation: 180, blur: 0, hueRotate: 280, grayscale: 0, sepia: 0, preset: 'cyber' } },
  { id: 'warm', name: 'Sunset Warmth', filter: { brightness: 105, contrast: 105, saturation: 120, blur: 0, hueRotate: 20, grayscale: 0, sepia: 25, preset: 'warm' } },
  { id: 'dramatic', name: 'Dramatic Noir', filter: { brightness: 85, contrast: 150, saturation: 80, blur: 0, hueRotate: 0, grayscale: 50, sepia: 10, preset: 'dramatic' } }
];
