import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Mic2, ArrowLeft, MicOff, Volume2, VolumeX, Loader2 } from "lucide-react";
import { toast } from "sonner";

type Emotion = "calm" | "tense" | "triumphant" | "sad";

interface EmotionConfig {
  label: string;
  color: string;
  bgGlow: string;
  meterColor: string;
  description: string;
  musicUrl: string;
}

const EMOTION_CONFIG: Record<Emotion, EmotionConfig> = {
  calm: {
    label: "Calm",
    color: "oklch(0.72 0.14 200)",
    bgGlow: "oklch(0.22 0.06 200 / 0.4)",
    meterColor: "oklch(0.72 0.14 200)",
    description: "The atmosphere is peaceful and composed.",
    musicUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  },
  tense: {
    label: "Tense",
    color: "oklch(0.60 0.22 25)",
    bgGlow: "oklch(0.22 0.08 25 / 0.5)",
    meterColor: "oklch(0.60 0.22 25)",
    description: "Tension is rising. The air is charged.",
    musicUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  },
  triumphant: {
    label: "Triumphant",
    color: "oklch(0.78 0.14 85)",
    bgGlow: "oklch(0.25 0.08 85 / 0.5)",
    meterColor: "oklch(0.78 0.14 85)",
    description: "Victory. Someone made a brilliant point.",
    musicUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  },
  sad: {
    label: "Sad",
    color: "oklch(0.65 0.12 280)",
    bgGlow: "oklch(0.20 0.05 280 / 0.4)",
    meterColor: "oklch(0.65 0.12 280)",
    description: "Something heavy is being carried here.",
    musicUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
  },
};

const CHUNK_INTERVAL_MS = 8000; // transcribe every 8 seconds

export default function ArgumentPage() {
  const [, navigate] = useLocation();
  const [isRecording, setIsRecording] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [emotion, setEmotion] = useState<Emotion>("calm");
  const [tensionScore, setTensionScore] = useState(0);
  const [emotionDescription, setEmotionDescription] = useState("Waiting for the conversation to begin...");
  const [transcript, setTranscript] = useState<string[]>([]);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const chunkTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fullTranscriptRef = useRef<string>("");

  const transcribeMutation = trpc.argument.transcribe.useMutation();
  const scoreEmotionMutation = trpc.argument.scoreEmotion.useMutation();

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  // Music playback
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.loop = true;
      audioRef.current.volume = 0.4;
    }
    const audio = audioRef.current;
    const config = EMOTION_CONFIG[emotion];

    if (isRecording && !isMuted) {
      if (audio.src !== config.musicUrl) {
        audio.src = config.musicUrl;
        audio.play().catch(() => {});
      } else if (audio.paused) {
        audio.play().catch(() => {});
      }
    } else {
      audio.pause();
    }
  }, [emotion, isRecording, isMuted]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRecording();
      audioRef.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const processChunk = useCallback(async () => {
    if (audioChunksRef.current.length === 0) return;

    const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
    audioChunksRef.current = [];

    if (blob.size < 1000) return; // skip tiny chunks

    setIsTranscribing(true);
    try {
      const arrayBuffer = await blob.arrayBuffer();
      const base64 = btoa(
        new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), "")
      );

      const transcribeResult = await transcribeMutation.mutateAsync({
        audioBase64: base64,
        mimeType: "audio/webm",
      });

      const text = transcribeResult.text?.trim();
      if (text && text.length > 2) {
        fullTranscriptRef.current = (fullTranscriptRef.current + " " + text).trim();
        setTranscript((prev) => [...prev, text]);

        // Score emotion on the last ~1000 chars of transcript
        const recentTranscript = fullTranscriptRef.current.slice(-1000);
        const emotionResult = await scoreEmotionMutation.mutateAsync({
          transcript: recentTranscript,
        });

        setEmotion(emotionResult.emotion);
        setTensionScore(Math.round(emotionResult.tensionScore));
        setEmotionDescription(emotionResult.description);
      }
    } catch (err) {
      console.error("Transcription error:", err);
    } finally {
      setIsTranscribing(false);
    }
  }, [transcribeMutation, scoreEmotionMutation]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.start(1000); // collect data every 1s
      setIsRecording(true);
      setTranscript([]);
      fullTranscriptRef.current = "";
      setEmotion("calm");
      setTensionScore(0);
      setEmotionDescription("Listening... start talking.");

      // Process chunks periodically
      chunkTimerRef.current = setInterval(() => {
        processChunk();
      }, CHUNK_INTERVAL_MS);
    } catch (err) {
      toast.error("Microphone access denied. Please allow mic access and try again.");
      console.error(err);
    }
  };

  const stopRecording = () => {
    if (chunkTimerRef.current) {
      clearInterval(chunkTimerRef.current);
      chunkTimerRef.current = null;
    }
    // Flush final buffered audio before stopping
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.requestData(); // flush remaining data
      mediaRecorderRef.current.stop();
      // Process any remaining chunks after a brief delay for the data event
      setTimeout(() => processChunk(), 300);
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const config = EMOTION_CONFIG[emotion];

  return (
    <div className="min-h-screen bg-background flex flex-col transition-all duration-1000">
      {/* Dynamic background glow based on emotion */}
      <div
        className="fixed inset-0 pointer-events-none transition-all duration-2000"
        style={{
          background: isRecording
            ? `radial-gradient(ellipse 70% 60% at 50% 0%, ${config.bgGlow}, transparent)`
            : "radial-gradient(ellipse 70% 50% at 50% -10%, oklch(0.20 0.04 260 / 0.4), transparent)",
        }}
      />

      {/* Header */}
      <header className="relative z-10 border-b border-border/40 px-6 py-5">
        <div className="max-w-6xl mx-auto flex items-center gap-4">
          <button
            onClick={() => { stopRecording(); navigate("/"); }}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-2">
            <Mic2 className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">Argument Soundtrack</span>
          </div>
          {isRecording && (
            <div className="ml-auto flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-xs text-muted-foreground">Live</span>
            </div>
          )}
        </div>
      </header>

      <main className="relative z-10 flex-1 px-6 py-10">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">

          {/* Left column: Controls + Emotion display */}
          <div className="flex flex-col gap-6">
            {/* Title */}
            <div>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground mb-3">
                Your scene,<br />
                <span className="gold-text">scored live</span>
              </h1>
              <p className="text-muted-foreground">
                Talk. Argue. Celebrate. The music follows your emotional state in real time.
              </p>
            </div>

            {/* Mic button */}
            <div className="flex items-center gap-4">
              <button
                onClick={toggleRecording}
                className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isRecording
                    ? "bg-red-500/20 border-2 border-red-500 hover:bg-red-500/30"
                    : "bg-primary/15 border-2 border-primary hover:bg-primary/25"
                }`}
              >
                {isRecording ? (
                  <>
                    <MicOff className="w-8 h-8 text-red-400" />
                    <div className="absolute inset-0 rounded-full border-2 border-red-500/40 animate-ping" />
                  </>
                ) : (
                  <Mic2 className="w-8 h-8 text-primary" />
                )}
              </button>
              <div>
                <p className="font-semibold text-foreground">
                  {isRecording ? "Stop Recording" : "Start Recording"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isRecording ? "Click to stop the scene" : "Click to begin"}
                </p>
              </div>
            </div>

            {/* Music toggle */}
            {isRecording && (
              <button
                onClick={() => setIsMuted((m) => !m)}
                className="flex items-center gap-3 glass-card rounded-xl px-4 py-3 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {isMuted ? "Music muted" : "Music playing"}
              </button>
            )}

            {/* Emotion display */}
            <div className="glass-card rounded-2xl p-6">
              <p className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-4">
                Current Emotion
              </p>

              {/* Emotion label */}
              <div
                className="text-5xl font-bold mb-2 transition-all duration-700"
                style={{ color: config.color }}
              >
                {config.label}
              </div>

              {/* Description */}
              <p className="text-muted-foreground text-sm mb-6 min-h-[2.5rem] transition-all duration-500">
                {emotionDescription}
              </p>

              {/* Tension meter */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                    Tension Meter
                  </span>
                  <span className="text-xs font-bold tabular-nums" style={{ color: config.color }}>
                    {tensionScore}%
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${tensionScore > 70 ? "tension-glow" : ""}`}
                    style={{
                      width: `${tensionScore}%`,
                      background: `linear-gradient(90deg, ${config.meterColor}80, ${config.meterColor})`,
                    }}
                  />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[10px] text-muted-foreground/50">Calm</span>
                  <span className="text-[10px] text-muted-foreground/50">Peak</span>
                </div>
              </div>
            </div>

            {/* Waveform indicator */}
            {isRecording && (
              <div className="flex items-end gap-1 h-8">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-full wave-bar"
                    style={{
                      background: config.color,
                      opacity: 0.7,
                      animationDelay: `${i * 0.12}s`,
                      height: "100%",
                    }}
                  />
                ))}
                {isTranscribing && (
                  <Loader2 className="w-4 h-4 text-muted-foreground animate-spin ml-2 self-center" />
                )}
              </div>
            )}
          </div>

          {/* Right column: Transcript */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                Live Transcript
              </p>
              {transcript.length > 0 && (
                <span className="text-xs text-muted-foreground/60">
                  {transcript.length} segment{transcript.length !== 1 ? "s" : ""}
                </span>
              )}
            </div>

            <div className="glass-card rounded-2xl p-5 flex-1 min-h-[400px] max-h-[560px] overflow-y-auto transcript-scroll">
              {transcript.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center gap-3">
                  <Mic2 className="w-10 h-10 text-muted-foreground/20" />
                  <p className="text-muted-foreground/50 text-sm">
                    {isRecording
                      ? "Listening... your words will appear here."
                      : "Start recording to see your conversation transcribed in real time."}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {transcript.map((segment, i) => (
                    <div
                      key={i}
                      className="text-sm text-foreground/80 leading-relaxed border-l-2 border-primary/20 pl-3 fade-in-up opacity-0"
                      style={{ animationFillMode: "forwards", animationDelay: "0ms" }}
                    >
                      {segment}
                    </div>
                  ))}
                  <div ref={transcriptEndRef} />
                </div>
              )}
            </div>

            {/* Music info */}
            {isRecording && (
              <div className="glass-card rounded-xl px-4 py-3 flex items-center gap-3">
                <div
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ background: config.color }}
                />
                <p className="text-xs text-muted-foreground">
                  Now playing: <span className="text-foreground font-medium">{config.label} soundtrack</span>
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
