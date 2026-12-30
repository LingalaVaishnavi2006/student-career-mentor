export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

const DEPRECATED_GEMINI_MODELS = new Set([
  "gemini-2.5-flash",
  "models/gemini-2.5-flash",
  "gemini-2.0-flash",
  "models/gemini-2.0-flash",
  "gemini-1.5-flash",
  "models/gemini-1.5-flash",
]);

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getSupabasePublicConfig(): {
  url: string;
  anonKey: string;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase environment variables NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are not configured."
    );
  }

  return { url, anonKey };
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function getGeminiConfig(): { apiKey: string; model: string } {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured on the server. Add it to .env.local."
    );
  }

  const rawModel = process.env.GEMINI_MODEL?.trim();
  const model =
    !rawModel || DEPRECATED_GEMINI_MODELS.has(rawModel)
      ? DEFAULT_GEMINI_MODEL
      : rawModel.replace(/^models\//, "");

  return {
    apiKey,
    model,
  };
}
