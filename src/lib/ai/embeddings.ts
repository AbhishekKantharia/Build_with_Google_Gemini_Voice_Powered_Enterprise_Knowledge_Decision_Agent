import { getEnv, hasGeminiEnv } from "@/lib/env";

export async function embedText(text: string): Promise<number[] | null> {
  if (!hasGeminiEnv()) return null;
  const env = getEnv();
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_EMBEDDING_MODEL)}:embedContent?key=${encodeURIComponent(env.GEMINI_API_KEY!)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: { parts: [{ text }] },
      }),
    },
  );
  if (!res.ok) {
    console.error("Embedding failed", await res.text());
    return null;
  }
  const json = await res.json();
  const values = json?.embedding?.values;
  return Array.isArray(values) ? values : null;
}
