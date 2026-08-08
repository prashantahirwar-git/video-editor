import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse large JSON payloads (for base64 image data)
  app.use(express.json({ limit: '25mb' }));

  // Initialize Gemini client lazily on the server
  const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is not configured.');
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  };

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Gemini Smart Enhance Endpoint
  app.post('/api/gemini/enhance', async (req, res) => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'imageBase64 field is required' });
        return;
      }

      // Extract MIME type and raw base64 string
      const matches = imageBase64.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      let mimeType = 'image/jpeg';
      let rawBase64 = imageBase64;

      if (matches && matches.length === 3) {
        mimeType = matches[1];
        rawBase64 = matches[2];
      } else {
        // Fallback strip prefix if present
        rawBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
      }

      const ai = getGeminiClient();

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: rawBase64,
              },
            },
            {
              text: `Analyze this image's exposure, contrast, color balance, and saturation.
Identify any visual issues (e.g. underexposed shadows, washed out colors, low contrast).
Recommend numeric adjustments to smartly enhance the photo:
- brightness: 80 to 150 (baseline 100)
- contrast: 80 to 150 (baseline 100)
- saturation: 80 to 150 (baseline 100)
- vibrance: -50 to 50 (baseline 0)
Provide a concise 1-2 sentence reasoning explaining your observation and correction.`,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              brightness: {
                type: Type.NUMBER,
                description: 'Recommended brightness percentage scale (baseline 100)',
              },
              contrast: {
                type: Type.NUMBER,
                description: 'Recommended contrast percentage scale (baseline 100)',
              },
              saturation: {
                type: Type.NUMBER,
                description: 'Recommended saturation percentage scale (baseline 100)',
              },
              vibrance: {
                type: Type.NUMBER,
                description: 'Recommended vibrance score from -100 to 100 (baseline 0)',
              },
              reasoning: {
                type: Type.STRING,
                description: 'Concise explanation of underexposure/flaws and applied fix',
              },
            },
            required: ['brightness', 'contrast', 'saturation', 'vibrance', 'reasoning'],
          },
        },
      });

      const jsonText = response.text ? response.text.trim() : '';
      if (!jsonText) {
        throw new Error('Received empty response from Gemini model.');
      }

      const suggestion = JSON.parse(jsonText);
      res.json(suggestion);
    } catch (err: unknown) {
      console.error('Error in /api/gemini/enhance:', err);
      const message = err instanceof Error ? err.message : 'Unknown server error';
      res.status(500).json({ error: message });
    }
  });

  // Vite middleware for development vs static serve for production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
