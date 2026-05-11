import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

vi.mock("./elevenlabs", () => ({
  getVoices: vi.fn().mockResolvedValue([
    {
      voice_id: "JBFqnCBsd6RMkjVDRZzb",
      name: "George",
      category: "premade",
      preview_url: "https://example.com/george-preview.mp3",
      labels: { gender: "male", accent: "British" },
      description: "A warm British male voice.",
    },
    {
      voice_id: "21m00Tcm4TlvDq8ikWAM",
      name: "Rachel",
      category: "premade",
      preview_url: "https://example.com/rachel-preview.mp3",
      labels: { gender: "female", accent: "American" },
      description: null,
    },
  ]),
  speechToSpeech: vi.fn().mockResolvedValue(Buffer.from("fake-mp3-bytes")),
  validateElevenLabsKey: vi.fn().mockResolvedValue(true),
}));

function createCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("karaoke.validateKey", () => {
  it("returns valid: true when ElevenLabs API key is set", async () => {
    const caller = appRouter.createCaller(createCtx());
    const result = await caller.karaoke.validateKey();
    expect(result.valid).toBe(true);
  });
});

describe("karaoke.voices", () => {
  it("returns a list of voices with required fields", async () => {
    const caller = appRouter.createCaller(createCtx());
    const result = await caller.karaoke.voices();
    expect(result.voices).toBeInstanceOf(Array);
    expect(result.voices.length).toBeGreaterThan(0);

    const voice = result.voices[0];
    expect(voice).toHaveProperty("voice_id");
    expect(voice).toHaveProperty("name");
    expect(voice).toHaveProperty("category");
    expect(voice).toHaveProperty("preview_url");
    expect(voice).toHaveProperty("labels");
  });
});

describe("karaoke.convert", () => {
  it("returns base64-encoded audio for valid input", async () => {
    const caller = appRouter.createCaller(createCtx());
    const fakeAudioBase64 = Buffer.from("fake audio recording").toString("base64");

    const result = await caller.karaoke.convert({
      audioBase64: fakeAudioBase64,
      mimeType: "audio/webm",
      voiceId: "JBFqnCBsd6RMkjVDRZzb",
    });

    expect(typeof result.audioBase64).toBe("string");
    expect(result.audioBase64.length).toBeGreaterThan(0);
    // Should be valid base64
    expect(() => Buffer.from(result.audioBase64, "base64")).not.toThrow();
  });

  it("rejects requests with empty voiceId", async () => {
    const caller = appRouter.createCaller(createCtx());
    const fakeAudioBase64 = Buffer.from("fake audio").toString("base64");

    await expect(
      caller.karaoke.convert({
        audioBase64: fakeAudioBase64,
        mimeType: "audio/webm",
        voiceId: "",
      })
    ).rejects.toThrow();
  });
});
