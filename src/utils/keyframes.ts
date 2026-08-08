import { Keyframe } from '../types/editor';

export type EasingType = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'bounce' | 'elastic';

export function applyEasing(t: number, easing: EasingType = 'linear'): number {
  const clampT = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'easeIn':
      return clampT * clampT;
    case 'easeOut':
      return clampT * (2 - clampT);
    case 'easeInOut':
      return clampT < 0.5 ? 2 * clampT * clampT : -1 + (4 - 2 * clampT) * clampT;
    case 'bounce': {
      const n1 = 7.5625;
      const d1 = 2.75;
      let x = clampT;
      if (x < 1 / d1) {
        return n1 * x * x;
      } else if (x < 2 / d1) {
        return n1 * (x -= 1.5 / d1) * x + 0.75;
      } else if (x < 2.5 / d1) {
        return n1 * (x -= 2.25 / d1) * x + 0.9375;
      } else {
        return n1 * (x -= 2.625 / d1) * x + 0.984375;
      }
    }
    case 'elastic': {
      if (clampT === 0) return 0;
      if (clampT === 1) return 1;
      const c4 = (2 * Math.PI) / 3;
      return Math.pow(2, -10 * clampT) * Math.sin((clampT * 10 - 0.75) * c4) + 1;
    }
    case 'linear':
    default:
      return clampT;
  }
}

export interface InterpolatedState {
  x?: number;
  y?: number;
  scale?: number;
  rotation?: number;
  opacity?: number;
}

export function interpolateKeyframes(keyframes: Keyframe[], progress: number): InterpolatedState {
  if (!keyframes || keyframes.length === 0) {
    return {};
  }

  // Sort keyframes by time
  const sorted = [...keyframes].sort((a, b) => a.time - b.time);
  const p = Math.max(0, Math.min(1, progress));

  if (p <= sorted[0].time) {
    const k = sorted[0];
    return {
      x: k.x,
      y: k.y,
      scale: k.scale,
      rotation: k.rotation,
      opacity: k.opacity,
    };
  }

  if (p >= sorted[sorted.length - 1].time) {
    const k = sorted[sorted.length - 1];
    return {
      x: k.x,
      y: k.y,
      scale: k.scale,
      rotation: k.rotation,
      opacity: k.opacity,
    };
  }

  // Find segment
  let idx = 0;
  for (let i = 0; i < sorted.length - 1; i++) {
    if (p >= sorted[i].time && p <= sorted[i + 1].time) {
      idx = i;
      break;
    }
  }

  const k1 = sorted[idx];
  const k2 = sorted[idx + 1];

  const durationBetween = k2.time - k1.time;
  const segProgress = durationBetween > 0 ? (p - k1.time) / durationBetween : 0;
  const eased = applyEasing(segProgress, k2.easing || 'easeInOut');

  const interp = (v1?: number, v2?: number, defaultVal: number = 0) => {
    if (v1 === undefined && v2 === undefined) return undefined;
    const a = v1 ?? defaultVal;
    const b = v2 ?? defaultVal;
    return a + (b - a) * eased;
  };

  return {
    x: interp(k1.x, k2.x, 0),
    y: interp(k1.y, k2.y, 0),
    scale: interp(k1.scale, k2.scale, 1),
    rotation: interp(k1.rotation, k2.rotation, 0),
    opacity: interp(k1.opacity, k2.opacity, 1),
  };
}

export function generatePresetKeyframes(preset: string): Keyframe[] {
  switch (preset) {
    case 'fade':
      return [
        { time: 0, opacity: 0, scale: 1, x: 0, y: 0, rotation: 0, easing: 'easeOut' },
        { time: 0.3, opacity: 1, scale: 1, x: 0, y: 0, rotation: 0, easing: 'linear' },
        { time: 1.0, opacity: 1, scale: 1, x: 0, y: 0, rotation: 0, easing: 'linear' },
      ];
    case 'zoom-in':
      return [
        { time: 0, scale: 0.6, opacity: 0.5, x: 0, y: 0, rotation: 0, easing: 'easeOut' },
        { time: 0.3, scale: 1.0, opacity: 1.0, x: 0, y: 0, rotation: 0, easing: 'linear' },
        { time: 1.0, scale: 1.0, opacity: 1.0, x: 0, y: 0, rotation: 0, easing: 'linear' },
      ];
    case 'slide-left':
      return [
        { time: 0, x: 40, opacity: 0, scale: 1, y: 0, rotation: 0, easing: 'easeOut' },
        { time: 0.3, x: 0, opacity: 1, scale: 1, y: 0, rotation: 0, easing: 'linear' },
        { time: 1.0, x: 0, opacity: 1, scale: 1, y: 0, rotation: 0, easing: 'linear' },
      ];
    case 'slide-right':
      return [
        { time: 0, x: -40, opacity: 0, scale: 1, y: 0, rotation: 0, easing: 'easeOut' },
        { time: 0.3, x: 0, opacity: 1, scale: 1, y: 0, rotation: 0, easing: 'linear' },
        { time: 1.0, x: 0, opacity: 1, scale: 1, y: 0, rotation: 0, easing: 'linear' },
      ];
    case 'bounce':
      return [
        { time: 0, y: -30, scale: 0.9, opacity: 1, x: 0, rotation: 0, easing: 'bounce' },
        { time: 0.5, y: 0, scale: 1, opacity: 1, x: 0, rotation: 0, easing: 'bounce' },
        { time: 1.0, y: 0, scale: 1, opacity: 1, x: 0, rotation: 0, easing: 'linear' },
      ];
    case 'shake':
      return [
        { time: 0, x: 0, rotation: 0, scale: 1, opacity: 1, y: 0, easing: 'elastic' },
        { time: 0.2, x: -10, rotation: -4, scale: 1, opacity: 1, y: 0, easing: 'elastic' },
        { time: 0.4, x: 10, rotation: 4, scale: 1, opacity: 1, y: 0, easing: 'elastic' },
        { time: 0.6, x: -5, rotation: -2, scale: 1, opacity: 1, y: 0, easing: 'elastic' },
        { time: 1.0, x: 0, rotation: 0, scale: 1, opacity: 1, y: 0, easing: 'linear' },
      ];
    case 'sparkle-spin':
      return [
        { time: 0, rotation: -180, scale: 0.4, opacity: 0, x: 0, y: 0, easing: 'easeOut' },
        { time: 0.4, rotation: 0, scale: 1, opacity: 1, x: 0, y: 0, easing: 'linear' },
        { time: 1.0, rotation: 0, scale: 1, opacity: 1, x: 0, y: 0, easing: 'linear' },
      ];
    case 'blur-fade':
      return [
        { time: 0, opacity: 0, scale: 1.15, x: 0, y: 0, rotation: 0, easing: 'easeOut' },
        { time: 0.35, opacity: 1, scale: 1.0, x: 0, y: 0, rotation: 0, easing: 'linear' },
        { time: 1.0, opacity: 1, scale: 1.0, x: 0, y: 0, rotation: 0, easing: 'linear' },
      ];
    case 'pulse':
      return [
        { time: 0, scale: 1.0, opacity: 1, x: 0, y: 0, rotation: 0, easing: 'easeInOut' },
        { time: 0.25, scale: 1.1, opacity: 1, x: 0, y: 0, rotation: 0, easing: 'easeInOut' },
        { time: 0.5, scale: 1.0, opacity: 1, x: 0, y: 0, rotation: 0, easing: 'easeInOut' },
        { time: 0.75, scale: 1.1, opacity: 1, x: 0, y: 0, rotation: 0, easing: 'easeInOut' },
        { time: 1.0, scale: 1.0, opacity: 1, x: 0, y: 0, rotation: 0, easing: 'easeInOut' },
      ];
    case 'none':
    default:
      return [];
  }
}
