import { ResolvedTheme } from '../contexts/ThemeContext';

export interface ColorSamplingResult {
  r: number;
  g: number;
  b: number;
  hex: string;
  hsl: { h: number; s: number; l: number };
  suggestedTheme: ResolvedTheme;
  themeName: string;
  reason: string;
}

/**
 * Converts RGB to HSL color space.
 * h: 0..360, s: 0..100, l: 0..100
 */
export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / d + 2;
        break;
      case bNorm:
        h = (rNorm - gNorm) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

/**
 * Converts RGB values to a Hex string.
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Analyzes RGB/HSL properties and maps them to a complementary UI theme suggestion.
 */
export function classifyColorToTheme(r: number, g: number, b: number): ColorSamplingResult {
  const hex = rgbToHex(r, g, b);
  const hsl = rgbToHsl(r, g, b);

  let suggestedTheme: ResolvedTheme = 'dark';
  let themeName = 'Dark';
  let reason = 'Balanced dark tones match your project media';

  // Rule 1: High Lightness -> Light Theme
  if (hsl.l >= 75) {
    suggestedTheme = 'light';
    themeName = 'Light';
    reason = 'Bright, high-luminance image pairs best with the Light UI theme';
  }
  // Rule 2: Warm Tones (Red, Orange, Yellow, Coral, Pink/Magenta) with moderate lightness -> Sunset Theme
  else if (
    (hsl.h <= 45 || hsl.h >= 320) &&
    hsl.s >= 25 &&
    hsl.l >= 20 &&
    hsl.l < 80
  ) {
    suggestedTheme = 'sunset';
    themeName = 'Sunset';
    reason = 'Warm amber and sunset coral tones complement your image';
  }
  // Rule 3: Cool Purple, Indigo, Deep Blue Tones -> Midnight Theme
  else if (
    (hsl.h >= 200 && hsl.h <= 300) &&
    hsl.s >= 20 &&
    hsl.l >= 15 &&
    hsl.l < 75
  ) {
    suggestedTheme = 'midnight';
    themeName = 'Midnight';
    reason = 'Cool purple/navy undertones match the Midnight theme vibe';
  }
  // Rule 4: Moderate/Dark Tones -> Default Dark Theme
  else {
    suggestedTheme = 'dark';
    themeName = 'Dark (Default)';
    reason = 'Dark neutral tones match the signature Dark UI theme';
  }

  return { r, g, b, hex, hsl, suggestedTheme, themeName, reason };
}

/**
 * Samples pixel data from an image source using an offscreen canvas downsampled to 8x8 pixels.
 */
export async function sampleImageColor(imageSrc: string): Promise<ColorSamplingResult> {
  return new Promise((resolve) => {
    // Handling SVG or CSS gradient strings directly
    if (imageSrc.startsWith('data:image/svg+xml') || imageSrc.startsWith('gradient:')) {
      resolve(classifyColorToTheme(249, 115, 22)); // fallback warm
      return;
    }

    const img = new Image();
    img.crossOrigin = 'Anonymous';

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 8;
        canvas.height = 8;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          resolve(classifyColorToTheme(120, 120, 120));
          return;
        }

        ctx.drawImage(img, 0, 0, 8, 8);
        const imgData = ctx.getImageData(0, 0, 8, 8).data;

        let totalR = 0;
        let totalG = 0;
        let totalB = 0;
        let count = 0;

        for (let i = 0; i < imgData.length; i += 4) {
          const alpha = imgData[i + 3];
          if (alpha > 50) { // Ignore fully transparent pixels
            totalR += imgData[i];
            totalG += imgData[i + 1];
            totalB += imgData[i + 2];
            count++;
          }
        }

        if (count === 0) {
          resolve(classifyColorToTheme(15, 23, 42));
          return;
        }

        const avgR = Math.round(totalR / count);
        const avgG = Math.round(totalG / count);
        const avgB = Math.round(totalB / count);

        resolve(classifyColorToTheme(avgR, avgG, avgB));
      } catch (err) {
        // Handle cross-origin issues or context errors gracefully
        console.warn('Color sampling error or CORS restriction:', err);
        // Heuristic analysis based on keywords in URL
        if (/sunset|warm|amber|sun|fire|red|orange/i.test(imageSrc)) {
          resolve(classifyColorToTheme(249, 115, 22)); // Sunset orange
        } else if (/cyberpunk|neon|space|night|midnight|blue|purple/i.test(imageSrc)) {
          resolve(classifyColorToTheme(168, 85, 247)); // Midnight purple
        } else {
          resolve(classifyColorToTheme(20, 24, 33)); // Default dark
        }
      }
    };

    img.onerror = () => {
      // Fallback on load error
      if (/sunset|warm|amber|sun|fire|red|orange/i.test(imageSrc)) {
        resolve(classifyColorToTheme(249, 115, 22));
      } else if (/cyberpunk|neon|space|night|midnight|blue|purple/i.test(imageSrc)) {
        resolve(classifyColorToTheme(168, 85, 247));
      } else {
        resolve(classifyColorToTheme(20, 24, 33));
      }
    };

    img.src = imageSrc;
  });
}

/**
 * Samples a Hex color string (e.g. from canvas background picker).
 */
export function sampleHexColor(hexColor: string): ColorSamplingResult {
  let hex = hexColor.replace('#', '');
  if (hex.length === 3) {
    hex = hex.split('').map((c) => c + c).join('');
  }

  const num = parseInt(hex, 16);
  if (isNaN(num)) {
    return classifyColorToTheme(15, 23, 42);
  }

  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;

  return classifyColorToTheme(r, g, b);
}
