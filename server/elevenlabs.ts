const ELEVENLABS_BASE = "https://api.elevenlabs.io";

function getApiKey() {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY is not set");
  return key;
}

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  category: string;
  preview_url: string | null;
  labels: Record<string, string>;
  description: string | null;
}

/**
 * Get a curated list of premade/default voices suitable for karaoke.
 * Uses native fetch to avoid axios multipart boundary issues.
 */
export async function getVoices(): Promise<ElevenLabsVoice[]> {
  const res = await fetch(`${ELEVENLABS_BASE}/v1/voices`, {
    headers: { "xi-api-key": getApiKey() },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`ElevenLabs voices failed: ${res.status} ${body}`);
  }

  const data = await res.json() as { voices?: any[] };
  const voices: any[] = data.voices ?? [];

  // Return premade voices — these are the built-in ElevenLabs voices
  return voices
    .filter((v) => v.category === "premade" || v.category === "professional" || !v.category)
    .map((v) => ({
      voice_id: v.voice_id,
      name: v.name,
      category: v.category ?? "premade",
      preview_url: v.preview_url ?? null,
      labels: v.labels ?? {},
      description: v.description ?? null,
    }))
    .slice(0, 20);
}

/**
 * Convert audio to a different voice using ElevenLabs Speech-to-Speech.
 * Uses native fetch + FormData (Node 18+) to avoid axios multipart boundary issues.
 * Returns the converted audio as a Buffer (mp3).
 */
export async function speechToSpeech(
  audioBuffer: Buffer,
  voiceId: string,
  mimeType = "audio/webm"
): Promise<Buffer> {
  const apiKey = getApiKey();

  // Use native FormData + Blob (available in Node 18+)
  const audioBlob = new Blob([new Uint8Array(audioBuffer)], { type: mimeType });
  const form = new FormData();
  form.append("audio", audioBlob, "recording.webm");
  form.append("model_id", "eleven_multilingual_sts_v2");
  form.append("remove_background_noise", "false");

  const res = await fetch(
    `${ELEVENLABS_BASE}/v1/speech-to-speech/${voiceId}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        // Do NOT set Content-Type manually — fetch sets it automatically with the correct boundary
      },
      body: form,
    }
  );

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`ElevenLabs STS failed: ${res.status} ${body}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Validate the ElevenLabs API key by hitting the voices endpoint (which we know works).
 */
export async function validateElevenLabsKey(): Promise<boolean> {
  try {
    const res = await fetch(`${ELEVENLABS_BASE}/v1/voices`, {
      headers: { "xi-api-key": getApiKey() },
    });
    return res.status === 200;
  } catch {
    return false;
  }
}
