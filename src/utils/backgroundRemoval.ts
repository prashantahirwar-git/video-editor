const bgCache = new Map<string, string>();

let removeBackgroundFn: typeof import('@imgly/background-removal').removeBackground | null = null;
let isLibraryLoaded = false;

export function isBgRemovalLoaded(): boolean {
  return isLibraryLoaded;
}

/**
 * Removes background from an image source URL using browser WASM/ONNX models.
 * Returns a Promise that resolves to an Object URL (blob:...) of the transparent PNG.
 */
export async function removeImageBackground(
  sourceUrl: string,
  onStatusUpdate?: (status: string) => void
): Promise<string> {
  if (bgCache.has(sourceUrl)) {
    return bgCache.get(sourceUrl)!;
  }

  if (!removeBackgroundFn) {
    onStatusUpdate?.('Preparing background removal (first use only, ~24MB)');
    const mod = await import('@imgly/background-removal');
    removeBackgroundFn = mod.removeBackground;
    isLibraryLoaded = true;
  }

  onStatusUpdate?.('AI engine erasing background...');

  const rmFn = removeBackgroundFn;

  if (typeof rmFn !== 'function') {
    throw new Error('Background removal module failed to initialize.');
  }

  try {
    const blob = await rmFn(sourceUrl, {
      debug: false,
    });

    const resultUrl = URL.createObjectURL(blob);
    bgCache.set(sourceUrl, resultUrl);
    return resultUrl;
  } catch (err) {
    // Fallback: load image into an offscreen image/canvas in case direct fetch has CORS restriction
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image for background removal'));
        img.src = sourceUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width || 500;
      canvas.height = img.naturalHeight || img.height || 500;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');
      ctx.drawImage(img, 0, 0);

      const canvasBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!canvasBlob) throw new Error('Failed to create canvas blob');

      const cutoutBlob = await rmFn(canvasBlob, {
        debug: false,
      });

      const resultUrl = URL.createObjectURL(cutoutBlob);
      bgCache.set(sourceUrl, resultUrl);
      return resultUrl;
    } catch (fallbackErr: any) {
      console.error('Background removal error:', err, fallbackErr);
      throw new Error(fallbackErr?.message || (err as any)?.message || 'Could not process background removal.');
    }
  }
}
