// Voice & Audio Synthesizer Utility

export interface AIVoicePersona {
  id: string;
  name: string;
  gender: 'female' | 'male';
  description: string;
  pitch: number;
  speed: number;
  formantFreq: number;
  previewText: string;
}

export const AI_VOICE_PERSONAS: AIVoicePersona[] = [
  {
    id: 'rachel',
    name: 'Rachel (Professional)',
    gender: 'female',
    description: 'Calm, clear, corporate presentation voice',
    pitch: 1.2,
    speed: 1.0,
    formantFreq: 180,
    previewText: 'Welcome! I will present your video with clarity and confidence.',
  },
  {
    id: 'adam',
    name: 'Adam (Deep Narrative)',
    gender: 'male',
    description: 'Rich, deep, cinematic documentary narrator',
    pitch: 0.8,
    speed: 0.95,
    formantFreq: 110,
    previewText: 'In a world of constant motion, story is everything.',
  },
  {
    id: 'emily',
    name: 'Emily (Vlog & Casual)',
    gender: 'female',
    description: 'Upbeat, friendly social media creator voice',
    pitch: 1.35,
    speed: 1.1,
    formantFreq: 210,
    previewText: 'Hey everyone! Check out this awesome clip!',
  },
  {
    id: 'marcus',
    name: 'Marcus (Tech & Energy)',
    gender: 'male',
    description: 'Dynamic, confident tech reviewer & hype tone',
    pitch: 0.95,
    speed: 1.05,
    formantFreq: 135,
    previewText: 'Let us dive straight into the groundbreaking features.',
  },
  {
    id: 'chloe',
    name: 'Chloe (Warm Storyteller)',
    gender: 'female',
    description: 'Soft, empathetic audio-book narrator',
    pitch: 1.1,
    speed: 0.9,
    formantFreq: 165,
    previewText: 'Relax and listen as the journey unfolds step by step.',
  },
];

/**
 * Speaks text using Web Speech API if supported in browser
 */
export function speakText(text: string, pitch: number = 1.0, speed: number = 1.0): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = pitch;
    utterance.rate = speed;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Graceful fallback
  }
}

/**
 * Generates a PCM 16-bit WAV Audio Blob URL for offline timeline preview and export
 */
export function generateVoiceAudioBlob(
  text: string,
  pitch: number = 1.0,
  speed: number = 1.0,
  formantBase: number = 150
): { url: string; duration: number } {
  const sampleRate = 22050;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  // Compute realistic audio duration (seconds) based on word count & speech speed
  const duration = Math.max(1.5, Math.min(60, (words / (2.6 * speed)) + 0.8));
  const numSamples = Math.floor(sampleRate * duration);
  const buffer = new Float32Array(numSamples);

  const baseFreq = Math.max(80, Math.min(300, formantBase * pitch));

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    
    // Rhythm envelope simulating syllable articulation
    const syllableWave = Math.sin(t * Math.PI * 5 * speed);
    const envelope = Math.max(0.15, Math.abs(syllableWave));
    const startFade = Math.min(1, t / 0.08);
    const endFade = Math.min(1, (duration - t) / 0.12);
    const masterGain = startFade * endFade * 0.25;

    // Harmonic formants
    const f1 = Math.sin(2 * Math.PI * baseFreq * t);
    const f2 = 0.5 * Math.sin(2 * Math.PI * baseFreq * 2.15 * t);
    const f3 = 0.25 * Math.sin(2 * Math.PI * baseFreq * 3.4 * t);

    buffer[i] = (f1 + f2 + f3) * envelope * masterGain;
  }

  // Create 44-byte WAV Header + 16-bit PCM Data
  const wavBuffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(wavBuffer);

  const writeString = (offset: number, str: string) => {
    for (let k = 0; k < str.length; k++) {
      view.setUint8(offset + k, str.charCodeAt(k));
    }
  };

  /* RIFF header */
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');

  /* fmt chunk */
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);

  /* data chunk */
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  // Write samples
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, buffer[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    offset += 2;
  }

  const blob = new Blob([wavBuffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  return { url, duration: Math.round(duration * 10) / 10 };
}
