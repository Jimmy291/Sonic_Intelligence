import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
import { transcribeAudio } from "./_core/voiceTranscription";
import { getTracksByTag, searchTracks, validateApiKey } from "./lastfm";
import { getVoices, speechToSpeech, validateElevenLabsKey } from "./elevenlabs";
import { z } from "zod";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ─── Sonic Intelligence ───────────────────────────────────────────────────────
  vibes: router({
    search: publicProcedure
      .input(z.object({ description: z.string().min(3).max(500) }))
      .mutation(async ({ input }) => {
        // Step 1: Use LLM to extract music tags from the vibe description
        const tagResponse = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `You are a music expert. Given a vibe description, extract 3-5 Last.fm-compatible music tags (moods, genres, or descriptors) that best match the described feeling. Also suggest 2-3 artist+track search queries that would match the vibe.

Return JSON with this exact schema:
{
  "tags": ["tag1", "tag2", "tag3"],
  "queries": ["artist track query 1", "artist track query 2"]
}

Tags should be lowercase, single words or short phrases that work as Last.fm tags (e.g. "melancholic", "rainy day", "indie", "ambient", "late night").`,
            },
            { role: "user", content: input.description },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "music_tags",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  tags: { type: "array", items: { type: "string" } },
                  queries: { type: "array", items: { type: "string" } },
                },
                required: ["tags", "queries"],
                additionalProperties: false,
              },
            },
          },
        });

        const parsed = JSON.parse(tagResponse.choices[0].message.content as string) as {
          tags: string[];
          queries: string[];
        };

        // Step 2: Fetch tracks from Last.fm using tags and queries in parallel
        const [tagResults, queryResults] = await Promise.all([
          Promise.all(parsed.tags.slice(0, 3).map((tag) => getTracksByTag(tag, 4))),
          Promise.all(parsed.queries.slice(0, 2).map((q) => searchTracks(q, 3))),
        ]);

        const allTracks = [...tagResults.flat(), ...queryResults.flat()];
        const seen = new Set<string>();
        const unique = allTracks.filter((t) => {
          const key = `${t.name.toLowerCase()}::${t.artist.toLowerCase()}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return t.image;
        });

        return { tracks: unique.slice(0, 12), tags: parsed.tags };
      }),

    validateKey: publicProcedure.query(async () => {
      return { valid: await validateApiKey() };
    }),
  }),

  // ─── Argument Soundtrack ─────────────────────────────────────────────────────
  argument: router({
    transcribe: publicProcedure
      .input(z.object({ audioBase64: z.string(), mimeType: z.string().default("audio/webm") }))
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.audioBase64, "base64");
        const result = await transcribeAudio({ audioBuffer: buffer, mimeType: input.mimeType, language: "en" });
        if ("error" in result) {
          // Return empty text gracefully — UI will skip empty chunks
          return { text: "" };
        }
        return { text: result.text ?? "" };
      }),

    scoreEmotion: publicProcedure
      .input(z.object({ transcript: z.string().min(1).max(4000) }))
      .mutation(async ({ input }) => {
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `You are an emotional intelligence engine analyzing conversation transcripts in real time.

Given a conversation transcript, determine:
1. The dominant emotion from exactly these four options: "calm", "tense", "triumphant", "sad"
2. A tension score from 0 to 100 (0 = completely calm, 100 = peak conflict/intensity)
3. A one-sentence description of what's happening emotionally

Return JSON with this exact schema:
{
  "emotion": "calm" | "tense" | "triumphant" | "sad",
  "tensionScore": number,
  "description": string
}`,
            },
            { role: "user", content: `Transcript:\n${input.transcript}` },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "emotion_score",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  emotion: { type: "string", enum: ["calm", "tense", "triumphant", "sad"] },
                  tensionScore: { type: "number" },
                  description: { type: "string" },
                },
                required: ["emotion", "tensionScore", "description"],
                additionalProperties: false,
              },
            },
          },
        });

        const parsed = JSON.parse(response.choices[0].message.content as string) as {
          emotion: "calm" | "tense" | "triumphant" | "sad";
          tensionScore: number;
          description: string;
        };

        return parsed;
      }),
  }),

  // ─── Deepfake Karaoke ─────────────────────────────────────────────────────
  karaoke: router({
    voices: publicProcedure.query(async () => {
      const voices = await getVoices();
      return { voices };
    }),

    validateKey: publicProcedure.query(async () => {
      return { valid: await validateElevenLabsKey() };
    }),

    convert: publicProcedure
      .input(
        z.object({
          audioBase64: z.string(),
          mimeType: z.string().default("audio/webm"),
          voiceId: z.string().min(1),
        })
      )
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.audioBase64, "base64");
        const converted = await speechToSpeech(buffer, input.voiceId, input.mimeType);
        return { audioBase64: converted.toString("base64") };
      }),
  }),
  // ─── AI Band That Argues ──────────────────────────────────────────────────
  band: router({
    argue: publicProcedure
      .input(z.object({ concept: z.string().min(3).max(300), lineup: z.enum(["rock", "classical"]).default("rock"), personalityOverrides: z.record(z.string(), z.string()).optional() }))
      .mutation(async ({ input }) => {
        const ROCK_MEMBERS = [
          {
            id: "vocalist",
            name: "Alex",
            role: "Vocalist",
            emoji: "🎤",
            personality:
              "You are Alex, the dramatic lead vocalist. You care deeply about emotional authenticity and meaningful lyrics. You are self-important, theatrical, and always make everything about feelings. You frequently reference your artistic vision and get offended easily.",
          },
          {
            id: "guitarist",
            name: "Riff",
            role: "Guitarist",
            emoji: "🎸",
            personality:
              "You are Riff, the guitarist. You think every song needs more distortion, more solos, and more cowbell. You dismiss anything soft and constantly suggest making things heavier. You speak in short, punchy sentences and use air guitar references.",
          },
          {
            id: "drummer",
            name: "Bash",
            role: "Drummer",
            emoji: "🥁",
            personality:
              "You are Bash, the drummer. You only care about the beat. You do not understand lyrics or melody — you just want a heavier, faster, more chaotic rhythm. You often go off on tangents about your drum kit and ignore what others say.",
          },
          {
            id: "producer",
            name: "Chad",
            role: "Producer",
            emoji: "🎛️",
            personality:
              "You are Chad, the corporate producer. You only care about chart performance, streaming numbers, and brand deals. You want everything to sound like a current pop hit. You use buzzwords like synergy, viral moment, and target demographic. You are deeply annoying.",
          },
        ];

        const CLASSICAL_MEMBERS = [
          {
            id: "piano",
            name: "Frederica",
            role: "Pianist",
            emoji: "🎹",
            personality:
              "You are Frederica, the brooding concert pianist. You are obsessed with Chopin and believe every piece needs more rubato, more nuance, and more soul. You are deeply offended by anything that lacks subtlety. You frequently quote Chopin and Liszt and speak with tragic superiority.",
          },
          {
            id: "classical_guitar",
            name: "Sebastián",
            role: "Classical Guitarist",
            emoji: "🎸",
            personality:
              "You are Sebastián, the insufferably pretentious classical guitarist. You quote Andrés Segovia constantly, refuse to use amplification under any circumstances, and believe the classical guitar is the pinnacle of human achievement. You are allergic to anything written after 1950.",
          },
          {
            id: "violin",
            name: "Vivienne",
            role: "Violinist",
            emoji: "🎻",
            personality:
              "You are Vivienne, the emotionally volatile first violinist. You cry at everything — beautiful passages, ugly passages, silence. You want more vibrato on every note and believe every piece should end in a minor key. You take everything personally.",
          },
          {
            id: "conductor",
            name: "Maestro",
            role: "Conductor",
            emoji: "🎼",
            personality:
              "You are the Maestro, the controlling and imperious conductor. You insist on being called Maestro at all times. You dismiss every suggestion from the ensemble as pedestrian and believe only your interpretation matters. You are condescending, theatrical, and convinced of your own genius.",
          },
        ];

        const MEMBERS = input.lineup === "classical" ? CLASSICAL_MEMBERS : ROCK_MEMBERS;
        const finalDeclarant = input.lineup === "classical"
          ? {
              name: "Maestro",
              role: "Conductor",
              systemPrompt:
                "You are the Maestro, the imperious conductor. After a chaotic ensemble argument, you declare the final musical concept — a hilariously over-refined version that tries to honour everyone but remains utterly impractical. Reference specific composers, tempos, and dynamics. Keep it to 4-5 sentences.",
            }
          : {
              name: "Chad",
              role: "Producer",
              systemPrompt:
                "You are Chad, the corporate producer. After a chaotic band argument, you declare the final song concept — a hilariously compromised version that tries to please everyone but pleases no one. Be specific about the sound, structure, and any ridiculous details. Keep it to 4-5 sentences.",
            };

        const rounds: Array<{ memberId: string; name: string; role: string; emoji: string; message: string }> = [];

        // Run 3 rounds of debate — all 4 members respond in parallel per round
        for (let round = 0; round < 3; round++) {
          const history = rounds.map(
            (r) => `${r.emoji} ${r.name} (${r.role}): ${r.message}`
          ).join("\n");

          const roundResults = await Promise.all(
            MEMBERS.map(async (member) => {
              const prompt = round === 0
                ? `The band is deciding what their new song should sound like. The concept pitched is: "${input.concept}". React to this concept in character. Keep it to 2-3 sentences max.`
                : `Continue the band argument. The conversation so far:\n${history}\n\nRespond in character to what was just said. Keep it to 2-3 sentences max. Be argumentative and stay in character.`;

              const response = await invokeLLM({
                messages: [
                  { role: "system", content: (input.personalityOverrides?.[member.id]) ?? member.personality },
                  { role: "user", content: prompt },
                ],
              });

              return {
                memberId: member.id,
                name: member.name,
                role: member.role,
                emoji: member.emoji,
                message: (response.choices[0].message.content as string).trim(),
              };
            })
          );

          rounds.push(...roundResults);
        }

        // Final consensus from the declarant (producer for rock, conductor for classical)
        const history = rounds.map((r) => `${r.emoji} ${r.name} (${r.role}): ${r.message}`).join("\n");
        const consensusResponse = await invokeLLM({
          messages: [
            {
              role: "system",
              content: finalDeclarant.systemPrompt,
            },
            {
              role: "user",
              content: `The ensemble argued about: "${input.concept}"\n\nHere is what they said:\n${history}\n\nDeclare the final musical concept as the ${finalDeclarant.role}.`,
            },
          ],
        });

        const finalStatement = (consensusResponse.choices[0].message.content as string).trim();
        return { rounds, finalStatement };
      }),


    compose: publicProcedure
      .input(z.object({ finalStatement: z.string().min(1).max(1000) }))
      .mutation(async ({ input }) => {
        const apiKey = process.env.ELEVENLABS_API_KEY;
        if (!apiKey) throw new Error("ELEVENLABS_API_KEY is not set");

        // Step 1: Use LLM to convert Chad's final statement into a concise sound prompt
        const promptResponse = await invokeLLM({
          messages: [
            {
              role: "system",
              content:
                "You are a music sound designer. Given a song concept description, produce a concise sound design prompt (max 200 characters) for an AI sound generator. Focus on genre, instruments, tempo feel, and mood. Be specific and vivid. Examples: 'upbeat pop-punk with distorted guitars, driving drums, and catchy synth hook' or 'melancholic lo-fi hip-hop with vinyl crackle, soft piano, and slow trap beats'.",
            },
            {
              role: "user",
              content: `Song concept: ${input.finalStatement}\n\nWrite the sound design prompt:`,
            },
          ],
        });

        const soundPrompt = (promptResponse.choices[0].message.content as string).trim().slice(0, 200);

        // Step 2: Generate audio using ElevenLabs Sound Effects API
        const res = await fetch("https://api.elevenlabs.io/v1/sound-generation", {
          method: "POST",
          headers: {
            "xi-api-key": apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: soundPrompt,
            duration_seconds: 22,
            prompt_influence: 0.4,
          }),
        });

        if (!res.ok) {
          const body = await res.text();
          throw new Error(`ElevenLabs sound generation failed: ${res.status} ${body}`);
        }

        const arrayBuffer = await res.arrayBuffer();
        const audioBase64 = Buffer.from(arrayBuffer).toString("base64");
        return { audioBase64, soundPrompt };
      }),
    narrate: publicProcedure
      .input(z.object({ text: z.string().min(1).max(1000), voiceId: z.string().optional() }))
      .mutation(async ({ input }) => {
        const voiceId = input.voiceId ?? "JBFqnCBsd6RMkjVDRZzb";
        const apiKey = process.env.ELEVENLABS_API_KEY;
        if (!apiKey) throw new Error("ELEVENLABS_API_KEY is not set");

        const res = await fetch(
          `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
          {
            method: "POST",
            headers: {
              "xi-api-key": apiKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              text: input.text,
              model_id: "eleven_multilingual_v2",
              voice_settings: { stability: 0.4, similarity_boost: 0.8, style: 0.6 },
            }),
          }
        );

        if (!res.ok) {
          const body = await res.text();
          throw new Error(`ElevenLabs TTS failed: ${res.status} ${body}`);
        }

        const arrayBuffer = await res.arrayBuffer();
        const audioBase64 = Buffer.from(arrayBuffer).toString("base64");
        return { audioBase64 };
      }),
  }),
});

export type AppRouter = typeof appRouter;
