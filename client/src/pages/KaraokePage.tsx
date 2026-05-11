import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import {
  Mic2,
  MicOff,
  ArrowLeft,
  Play,
  Loader2,
  Volume2,
  CheckCircle2,
  Music,
  Sparkles,
  MoveRight,
  ChevronDown,
  Download
} from "lucide-react";
import { toast } from "sonner";

interface Voice {
  voice_id: string;
  name: string;
  category: string;
  preview_url: string | null;
  labels: Record<string, string>;
  description: string | null;
}

type Stage = "idle" | "recording" | "converting" | "done";

export default function KaraokePage() {
  const [, navigate] = useLocation();
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [convertedAudioUrl, setConvertedAudioUrl] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const resultAudioRef = useRef<HTMLAudioElement | null>(null);

  const { data: voicesData, isLoading: voicesLoading } = trpc.karaoke.voices.useQuery();
  const convertMutation = trpc.karaoke.convert.useMutation();

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRecording();
      if (convertedAudioUrl) URL.revokeObjectURL(convertedAudioUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startRecording = async () => {
    if (!selectedVoice) {
      toast.error("Please select a target persona first.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];

      const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.start(200);
      setStage("recording");
      setRecordingSeconds(0);
      setConvertedAudioUrl(null);

      timerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      toast.error("Microphone access denied. Please verify system permissions.");
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const handleStopAndConvert = () => {
    if (!selectedVoice) return;

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.requestData();
      mediaRecorderRef.current.onstop = async () => {
        await convertAudio();
      };
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setStage("converting");
  };

  const convertAudio = async () => {
    if (!selectedVoice || audioChunksRef.current.length === 0) {
      toast.error("No audio fragment detected.");
      setStage("idle");
      return;
    }

    const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
    if (blob.size < 500) {
      toast.error("Fragment too brief. Please provide a more substantial sample.");
      setStage("idle");
      return;
    }

    try {
      const arrayBuffer = await blob.arrayBuffer();
      const base64 = btoa(
        new Uint8Array(arrayBuffer).reduce(
          (data, byte) => data + String.fromCharCode(byte),
          ""
        )
      );

      const result = await convertMutation.mutateAsync({
        audioBase64: base64,
        mimeType: "audio/webm",
        voiceId: selectedVoice.voice_id,
      });

      const mp3Bytes = Uint8Array.from(atob(result.audioBase64), (c) => c.charCodeAt(0));
      const mp3Blob = new Blob([mp3Bytes], { type: "audio/mpeg" });
      const url = URL.createObjectURL(mp3Blob);
      setConvertedAudioUrl(url);
      setStage("done");
    } catch (err) {
      console.error(err);
      toast.error("Neural conversion failed. Try again.");
      setStage("idle");
    }
  };

  const handleMicButton = () => {
    if (stage === "idle" || stage === "done") {
      startRecording();
    } else if (stage === "recording") {
      handleStopAndConvert();
    }
  };

  const playPreview = (voice: Voice) => {
    if (!voice.preview_url) return;
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    if (previewingVoiceId === voice.voice_id) {
      setPreviewingVoiceId(null);
      return;
    }
    const audio = new Audio(voice.preview_url);
    previewAudioRef.current = audio;
    audio.play().catch(() => {});
    audio.onended = () => setPreviewingVoiceId(null);
    setPreviewingVoiceId(voice.voice_id);
  };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const voices: Voice[] = voicesData?.voices ?? [];

  return (
    <div className="min-h-screen bg-background flex flex-col page-transition selection:bg-primary/30">
      {/* Dynamic Background Glow */}
      <div
        className="fixed inset-0 pointer-events-none transition-all duration-1000 overflow-hidden"
      >
        <div 
          className={`absolute inset-0 transition-opacity duration-1000 ${stage === 'recording' ? 'opacity-20' : 'opacity-0'}`}
          style={{ background: 'radial-gradient(circle at 50% 50%, oklch(0.60 0.20 25), transparent 70%)' }}
        />
        <div 
          className={`absolute inset-0 transition-opacity duration-1000 ${stage === 'done' ? 'opacity-20' : 'opacity-0'}`}
          style={{ background: 'radial-gradient(circle at 50% 50%, var(--primary), transparent 70%)' }}
        />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-white/5 px-8 py-6 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            onClick={() => { stopRecording(); navigate("/"); }}
            className="group flex items-center gap-3 text-foreground hover:text-primary transition-all duration-300 text-sm font-black"
          >
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            </div>
            Back to Laboratory
          </button>
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shadow-lg shadow-accent/5">
              <Mic2 className="w-5 h-5 text-accent" />
            </div>
            <span className="text-sm font-bold tracking-[0.2em] uppercase text-foreground">Vocal Transmutation</span>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 px-8 py-20">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-16">

          {/* Left: Controls (Span 7) */}
          <div className="lg:col-span-7 flex flex-col gap-12">
            <div className="stagger-1">
               <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-[#FFD700] text-black mb-8 shadow-2xl shadow-yellow-500/20 transform hover:scale-105 transition-transform">
                <Sparkles className="w-4 h-4 fill-current" />
                <span className="text-[11px] font-black tracking-[0.2em] uppercase">Neural Persona Projection</span>
              </div>
              
              <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-foreground mb-8 leading-[1.1]">
                Your Voice. <br />
                <span className="gold-gradient-text">Any Persona.</span>
              </h1>
              <p className="text-muted-foreground text-xl font-light leading-relaxed max-w-xl">
                Shatter acoustic boundaries. Project your performance through state-of-the-art neural synthesis.
              </p>
            </div>

            {/* Mic Control Station */}
            <div className="glass-panel rounded-[3rem] p-12 flex flex-col items-center gap-10 shadow-2xl shadow-black/40 stagger-2">
              <div className="relative">
                {/* Outer decorative rings */}
                <div className={`absolute inset-[-20px] rounded-full border border-white/5 transition-all duration-1000 ${stage === 'recording' ? 'scale-110 opacity-100' : 'scale-90 opacity-0'}`} />
                <div className={`absolute inset-[-40px] rounded-full border border-white/5 transition-all duration-1000 ${stage === 'recording' ? 'scale-125 opacity-100 delay-100' : 'scale-90 opacity-0'}`} />
                
                <button
                  onClick={handleMicButton}
                  disabled={stage === "converting"}
                  className={`relative w-40 h-40 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed group/mic ${
                    stage === "recording"
                      ? "bg-red-500 text-white shadow-red-500/20"
                      : stage === "done"
                      ? "bg-primary text-white shadow-primary/20"
                      : "bg-white/5 hover:bg-white/10 text-white border border-white/10"
                  }`}
                >
                  {stage === "converting" ? (
                    <Loader2 className="w-12 h-12 animate-spin" />
                  ) : stage === "recording" ? (
                    <>
                      <MicOff className="w-12 h-12 animate-float" />
                      <div className="absolute inset-0 rounded-full border-4 border-white/20 animate-ping" />
                    </>
                  ) : (
                    <Mic2 className="w-12 h-12 group-hover/mic:scale-110 transition-transform duration-500" />
                  )}
                </button>
              </div>

              <div className="text-center flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                   <p className={`text-xl font-black tracking-tight ${stage === 'recording' ? 'text-red-400' : 'text-foreground'}`}>
                    {stage === "idle" && (selectedVoice ? "Begin Recording" : "Select Neural Target")}
                    {stage === "recording" && `Transmitting... ${formatTime(recordingSeconds)}`}
                    {stage === "converting" && "Synthesizing Vocal Vector..."}
                    {stage === "done" && "Transmutation Complete"}
                  </p>
                  <p className="text-[10px] font-black tracking-[0.3em] uppercase text-muted-foreground">
                    {stage === "idle" && "High Fidelity Capture Enabled"}
                    {stage === "recording" && "Neural feedback loop active"}
                    {stage === "converting" && "Synthesizing Vocal Vector..."}
                    {stage === "done" && "Fragment ready for review"}
                  </p>
                </div>
                
                {stage === "recording" && (
                   <div className="audio-visualizer h-6 mt-4">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                      <div key={i} className="visualizer-bar w-2 bg-red-400" style={{ animationDelay: `${i * 0.1}s` }} />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Results Player */}
            {stage === "done" && convertedAudioUrl && (
              <div className="glass-panel rounded-[2.5rem] p-8 stagger-3">
                <div className="flex items-center justify-between mb-8">
                   <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                      <Music className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground">Projection Result</p>
                      <p className="text-lg font-bold text-foreground">{selectedVoice?.name}</p>
                    </div>
                  </div>
                  <a
                    href={convertedAudioUrl}
                    download="vocal-transmutation.mp3"
                    className="btn-secondary-premium px-4 py-2 rounded-xl text-xs"
                  >
                    <Download className="w-4 h-4" /> Save Output
                  </a>
                </div>
                
                <audio
                  ref={resultAudioRef}
                  src={convertedAudioUrl}
                  controls
                  autoPlay
                  className="w-full h-12 rounded-2xl opacity-90 hover:opacity-100 transition-opacity"
                  style={{ accentColor: "var(--primary)" }}
                />
              </div>
            )}
          </div>

          {/* Right: Voice Picker (Span 5) */}
          <div className="lg:col-span-5 flex flex-col gap-6 stagger-2">
            <div className="flex items-center justify-between px-2">
              <div className="flex flex-col gap-1">
                 <p className="text-[10px] font-bold tracking-[0.3em] uppercase text-muted-foreground">Neural Personas</p>
                 <p className="text-xs font-semibold text-foreground">{voices.length} Registered Targets</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center">
                 <ChevronDown className="w-4 h-4 text-muted-foreground/40" />
              </div>
            </div>

            {voicesLoading ? (
              <div className="flex flex-col items-center justify-center py-32 gap-6 glass-panel rounded-[2.5rem]">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                <span className="text-[10px] font-bold tracking-[0.3em] uppercase text-muted-foreground">Fetching Persona Data...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 max-h-[700px] overflow-y-auto transcript-scroll pr-3 pb-20">
                {voices.map((voice, idx) => {
                  const isSelected = selectedVoice?.voice_id === voice.voice_id;
                  const isPreviewing = previewingVoiceId === voice.voice_id;
                  return (
                    <button
                      key={voice.voice_id}
                      onClick={() => setSelectedVoice(voice)}
                      className={`group flex items-center gap-5 rounded-[1.75rem] p-5 text-left transition-all duration-500 border stagger-${(idx % 3) + 1} ${
                        isSelected
                          ? "border-primary/40 bg-primary/10 shadow-xl shadow-primary/5"
                          : "border-white/5 glass-panel hover:border-white/20 hover:bg-white/5"
                      }`}
                    >
                      {/* Avatar */}
                      <div
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 text-lg font-bold transition-all duration-500 shadow-inner ${
                          isSelected ? "bg-primary text-primary-foreground scale-105" : "bg-white/5 text-muted-foreground group-hover:bg-white/10"
                        }`}
                      >
                        {voice.name.charAt(0)}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                           <p className={`font-bold text-base tracking-tight truncate ${isSelected ? "text-primary" : "text-foreground"}`}>
                            {voice.name}
                          </p>
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                        </div>
                        <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-muted-foreground truncate">
                          {voice.labels?.gender && `${voice.labels.gender} // `}
                          {voice.labels?.accent ?? voice.category}
                        </p>
                      </div>

                      {/* Preview button */}
                      {voice.preview_url && (
                        <button
                          onClick={(e) => { e.stopPropagation(); playPreview(voice); }}
                          className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-500 ${
                            isPreviewing ? 'bg-primary text-primary-foreground scale-95' : 'bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-white'
                          }`}
                          title="Preview Neural Signature"
                        >
                          {isPreviewing ? (
                            <div className="audio-visualizer h-3">
                               <div className="visualizer-bar w-1 bg-white" />
                               <div className="visualizer-bar w-1 bg-white" style={{ animationDelay: '0.2s' }} />
                               <div className="visualizer-bar w-1 bg-white" style={{ animationDelay: '0.4s' }} />
                            </div>
                          ) : (
                            <Play className="w-5 h-5 fill-current" />
                          )}
                        </button>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
