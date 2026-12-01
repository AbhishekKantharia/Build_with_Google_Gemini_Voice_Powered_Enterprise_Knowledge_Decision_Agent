import { GoogleGenAI } from "@google/genai";
import { getEnv, hasGeminiEnv } from "@/lib/env";

export async function createEphemeralLiveToken() {
  if (!hasGeminiEnv()) throw new Error("GEMINI_API_KEY not configured");
  const env = getEnv();
  const client = new GoogleGenAI({
    apiKey: env.GEMINI_API_KEY!,
    httpOptions: { apiVersion: "v1alpha" },
  });

  const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  const newSessionExpireTime = new Date(Date.now() + 60 * 1000).toISOString();

  // SDK shape may vary by version; we handle common field names defensively.
  const authTokens = (client as unknown as { authTokens?: { create?: (args: unknown) => Promise<unknown> } }).authTokens;
  if (!authTokens?.create) {
    throw new Error("Ephemeral token API unavailable in installed @google/genai version. Update SDK or use server-side live proxy.");
  }

  const token = await authTokens.create({
    config: {
      uses: 1,
      expireTime,
      newSessionExpireTime,
      liveConnectConstraints: {
        model: env.GEMINI_LIVE_MODEL,
        config: {
          responseModalities: ["AUDIO"],
          sessionResumption: {},
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      },
      httpOptions: { apiVersion: "v1alpha" },
    },
  });

  const tokenObj = token as { name?: string; token?: { name?: string } };
  const name = tokenObj?.name || tokenObj?.token?.name;
  if (!name) throw new Error("Failed to create ephemeral token");
  return {
    token: name,
    model: env.GEMINI_LIVE_MODEL,
    expireTime,
    newSessionExpireTime,
  };
}
