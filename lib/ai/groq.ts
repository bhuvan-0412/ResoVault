// Server-only helper for Groq (OpenAI-compatible chat completions API).
// Groq is tried first by every text AI route when GROQ_API_KEY is set.

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

/** Model used for every Groq call. Override with GROQ_MODEL without a code change. */
export const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

export function getGroqKey(): string {
  return process.env.GROQ_API_KEY || '';
}

/** Groq keys start with "gsk_", which lets a key pasted in the UI be routed to Groq. */
export function looksLikeGroqKey(key: string | undefined | null): boolean {
  return Boolean(key && key.trim().startsWith('gsk_'));
}

/** Parses model output as JSON: strips ``` fences, then falls back to the outermost [...] or {...}. */
export function extractJson(text: string): unknown {
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const starts = [cleaned.indexOf('['), cleaned.indexOf('{')].filter((i) => i >= 0);
    if (starts.length === 0) return null;
    const start = Math.min(...starts);
    const end = Math.max(cleaned.lastIndexOf(']'), cleaned.lastIndexOf('}'));
    if (end <= start) return null;
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

interface GroqOptions {
  /** Key to use instead of GROQ_API_KEY. */
  apiKey?: string;
  maxTokens?: number;
  /** Ask Groq for a JSON object. Only use when the prompt asks for an object, not a bare array. */
  jsonObject?: boolean;
}

/**
 * Sends one user prompt to Groq and returns the parsed JSON reply, or null when there is no key,
 * the request fails or the reply is not JSON. Never throws, so callers can fall through to the
 * next provider.
 */
export async function groqJson(prompt: string, options: GroqOptions = {}): Promise<unknown> {
  const key = options.apiKey || getGroqKey();
  if (!key) return null;

  try {
    const res = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        max_tokens: options.maxTokens ?? 4096,
        ...(options.jsonObject ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
    if (!res.ok) {
      console.warn(`Groq API error ${res.status}:`, (await res.text()).slice(0, 300));
      return null;
    }
    const json = await res.json();
    const content: unknown = json.choices?.[0]?.message?.content;
    return typeof content === 'string' ? extractJson(content) : null;
  } catch (err) {
    console.warn('Groq API call failed:', err);
    return null;
  }
}
