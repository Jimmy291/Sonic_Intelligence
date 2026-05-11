import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock external dependencies
vi.mock("./lastfm", () => ({
  getTracksByTag: vi.fn().mockResolvedValue([
    {
      name: "Rainy Day",
      artist: "Test Artist",
      url: "https://last.fm/track/rainy-day",
      image: "https://example.com/art.jpg",
    },
  ]),
  searchTracks: vi.fn().mockResolvedValue([
    {
      name: "Night Drive",
      artist: "Another Artist",
      url: "https://last.fm/track/night-drive",
      image: "https://example.com/art2.jpg",
    },
  ]),
  validateApiKey: vi.fn().mockResolvedValue(true),
}));

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockImplementation(({ messages }: { messages: { role: string; content: string }[] }) => {
    const lastUserMsg = messages.find((m) => m.role === "user")?.content ?? "";

    // Vibe search response
    if (lastUserMsg.includes("driving") || lastUserMsg.includes("rain")) {
      return Promise.resolve({
        choices: [
          {
            message: {
              content: JSON.stringify({
                tags: ["melancholic", "rainy day", "indie"],
                queries: ["sad night drive music", "melancholic indie"],
              }),
            },
          },
        ],
      });
    }

    // Emotion scoring response
    return Promise.resolve({
      choices: [
        {
          message: {
            content: JSON.stringify({
              emotion: "tense",
              tensionScore: 72,
              description: "The conversation is heating up with rising disagreement.",
            }),
          },
        },
      ],
    });
  }),
}));

vi.mock("./_core/voiceTranscription", () => ({
  transcribeAudio: vi.fn().mockResolvedValue({
    text: "Hello, this is a test transcription.",
    language: "en",
    duration: 3.5,
    segments: [],
  }),
}));

vi.mock("./storage", () => ({
  storagePut: vi.fn().mockResolvedValue({ key: "audio-chunks/test.webm", url: "/manus-storage/test.webm" }),
}));

function createCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("vibes.validateKey", () => {
  it("returns valid: true when Last.fm API key is set", async () => {
    const caller = appRouter.createCaller(createCtx());
    const result = await caller.vibes.validateKey();
    expect(result.valid).toBe(true);
  });
});

describe("vibes.search", () => {
  it("returns tracks and tags for a vibe description", async () => {
    const caller = appRouter.createCaller(createCtx());
    const result = await caller.vibes.search({
      description: "driving at 2am in the rain, slightly sad",
    });

    expect(result.tags).toBeInstanceOf(Array);
    expect(result.tags.length).toBeGreaterThan(0);
    expect(result.tracks).toBeInstanceOf(Array);
    expect(result.tracks.length).toBeGreaterThan(0);

    const track = result.tracks[0];
    expect(track).toHaveProperty("name");
    expect(track).toHaveProperty("artist");
    expect(track).toHaveProperty("url");
    expect(track).toHaveProperty("image");
  });

  it("rejects descriptions that are too short", async () => {
    const caller = appRouter.createCaller(createCtx());
    await expect(caller.vibes.search({ description: "hi" })).rejects.toThrow();
  });
});

describe("argument.scoreEmotion", () => {
  it("returns emotion, tensionScore, and description", async () => {
    const caller = appRouter.createCaller(createCtx());
    const result = await caller.argument.scoreEmotion({
      transcript: "You never listen to me! This is the third time this week!",
    });

    expect(["calm", "tense", "triumphant", "sad"]).toContain(result.emotion);
    expect(result.tensionScore).toBeGreaterThanOrEqual(0);
    expect(result.tensionScore).toBeLessThanOrEqual(100);
    expect(typeof result.description).toBe("string");
    expect(result.description.length).toBeGreaterThan(0);
  });

  it("rejects empty transcripts", async () => {
    const caller = appRouter.createCaller(createCtx());
    await expect(caller.argument.scoreEmotion({ transcript: "" })).rejects.toThrow();
  });
});

describe("argument.transcribe", () => {
  it("returns text from audio base64", async () => {
    const caller = appRouter.createCaller(createCtx());
    // Minimal valid base64 (empty webm-like)
    const fakeBase64 = Buffer.from("fake audio data").toString("base64");
    const result = await caller.argument.transcribe({
      audioBase64: fakeBase64,
      mimeType: "audio/webm",
    });

    expect(typeof result.text).toBe("string");
  });
});
