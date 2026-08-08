/**
 * Gemini Smart Enhance Utility
 * 
 * SECURITY ARCHITECTURE NOTE:
 * Direct client-side API key exposure (e.g. embedding process.env.GEMINI_API_KEY in client bundles)
 * is unsafe for deployed production applications because secret keys can easily be inspected and abused
 * in browser network traffic and developer tools.
 * 
 * Therefore, all Gemini API interactions in this application are proxied through server-side endpoints
 * (/api/gemini/enhance) using the @google/genai SDK, keeping secret keys safely secured on the server.
 */

export interface EnhanceSuggestion {
  brightness: number;
  contrast: number;
  saturation: number;
  vibrance: number;
  reasoning: string;
}

/**
 * Converts any image URL (http, blob, data URL) to a base64 Data URL string
 */
async function urlToBase64DataUrl(url: string): Promise<string> {
  if (url.startsWith('data:image/')) {
    return url;
  }

  const response = await fetch(url);
  const blob = await response.blob();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert image blob to base64 string'));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Sends image data to the server-side Gemini API endpoint to obtain smart enhancement parameters.
 */
export async function requestSmartEnhance(imageUrl: string): Promise<EnhanceSuggestion> {
  const base64DataUrl = await urlToBase64DataUrl(imageUrl);

  const res = await fetch('/api/gemini/enhance', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ imageBase64: base64DataUrl }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Server returned error status ${res.status}`);
  }

  const suggestion: EnhanceSuggestion = await res.json();
  return suggestion;
}
