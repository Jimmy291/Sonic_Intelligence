import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the LLM to avoid real API calls
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [
      {
        message: {
          content: "This is a test response from the AI band member. Very dramatic. Much music.",
        },
      },
    ],
  }),
}));

// Mock ElevenLabs TTS fetch
const mockFetch = vi.fn().mockResolvedValue({
  ok: true,
  arrayBuffer: async () => new ArrayBuffer(100),
  headers: { get: () => "audio/mpeg" },
});
vi.stubGlobal("fetch", mockFetch);

function createCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("band.argue", () => {
  it("returns rounds and finalStatement for a valid concept", async () => {
    const caller = appRouter.createCaller(createCtx());
    const result = await caller.band.argue({ concept: "a sad country song about losing my Wi-Fi" });

    expect(result).toHaveProperty("rounds");
    expect(result).toHaveProperty("finalStatement");
    expect(Array.isArray(result.rounds)).toBe(true);
    // 4 members × 3 rounds = 12 messages
    expect(result.rounds.length).toBe(12);
  });

  it("each round message has required fields", async () => {
    const caller = appRouter.createCaller(createCtx());
    const result = await caller.band.argue({ concept: "an EDM banger about Monday mornings" });

    for (const msg of result.rounds) {
      expect(msg).toHaveProperty("memberId");
      expect(msg).toHaveProperty("name");
      expect(msg).toHaveProperty("role");
      expect(msg).toHaveProperty("emoji");
      expect(msg).toHaveProperty("message");
      expect(typeof msg.message).toBe("string");
      expect(msg.message.length).toBeGreaterThan(0);
    }
  });

  it("rejects concepts that are too short", async () => {
    const caller = appRouter.createCaller(createCtx());
    await expect(caller.band.argue({ concept: "hi" })).rejects.toThrow();
  });
});

describe("band.compose", () => {
  it("returns base64 audio and soundPrompt for a valid finalStatement", async () => {
    const caller = appRouter.createCaller(createCtx());
    const result = await caller.band.compose({
      finalStatement:
        "We will create a pop-country-metal fusion about losing Wi-Fi. It features a 32-bar guitar solo, a drop, and Chad's signature synth.",
    });

    expect(typeof result.audioBase64).toBe("string");
    expect(result.audioBase64.length).toBeGreaterThan(0);
    expect(typeof result.soundPrompt).toBe("string");
    expect(result.soundPrompt.length).toBeGreaterThan(0);
  });

  it("rejects empty finalStatement", async () => {
    const caller = appRouter.createCaller(createCtx());
    await expect(caller.band.compose({ finalStatement: "" })).rejects.toThrow();
  });
});

describe("band.narrate", () => {
  it("returns base64 audio for a valid text input", async () => {
    const caller = appRouter.createCaller(createCtx());
    const result = await caller.band.narrate({
      text: "We have decided to make a pop-country-metal fusion about losing Wi-Fi. It will feature a 32-bar guitar solo and a drop.",
    });

    expect(typeof result.audioBase64).toBe("string");
    expect(result.audioBase64.length).toBeGreaterThan(0);
    expect(() => Buffer.from(result.audioBase64, "base64")).not.toThrow();
  });

  it("rejects empty text", async () => {
    const caller = appRouter.createCaller(createCtx());
    await expect(caller.band.narrate({ text: "" })).rejects.toThrow();
  });
});
