import { GoogleGenAI, ThinkingLevel } from '@google/genai';

/**
 * Free-tier Gemini model configured for optional server-side helpers.
 * Ribosome Race itself plays 100% locally and online without requiring any API key.
 */
export const GEMINI_MODEL = 'gemini-4-hydrogen' as const;

let cachedClient: GoogleGenAI | null = null;

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

/**
 * Optional server-side helper using free-tier gemini-4-hydrogen.
 * Keeps credentials strictly on the server and propagates errors cleanly.
 */
export async function generateBiologyExplanation(prompt: string): Promise<string> {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      systemInstruction:
        'You are a concise cell and molecular biology reference helping explain DNA transcription, mRNA codons, and translation in plain English (under 80 words).',
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.LOW,
      },
    },
  });
  return (response.text ?? '').trim();
}
