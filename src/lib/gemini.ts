import { GoogleGenAI, ApiError } from "@google/genai";

export const GEMINI_MODEL = "gemini-3-flash-preview";

const MAX_RETRIES = 4;
const INITIAL_DELAY_MS = 2000;

function isRetryableError(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.status === 429; // Quota Exceeded
  }
  if (err && typeof err === "object" && "status" in err) {
    return (err as { status: number }).status === 429;
  }
  return false;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type GenerateContentParams = {
  model: string;
  contents: string | unknown;
  config?: Record<string, unknown>;
};

/**
 * Call Gemini generateContent with exponential backoff on 429 (Quota Exceeded).
 * Waits 2s, then 4s, then 8s, etc. before retrying so the user doesn't see an error.
 */
export async function generateContentWithBackoff(
  ai: GoogleGenAI,
  params: GenerateContentParams
) {
  let lastError: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await ai.models.generateContent(params as Parameters<GoogleGenAI["models"]["generateContent"]>[0]);
    } catch (err) {
      lastError = err;
      if (attempt < MAX_RETRIES && isRetryableError(err)) {
        const waitMs = INITIAL_DELAY_MS * Math.pow(2, attempt);
        await delay(waitMs);
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}
