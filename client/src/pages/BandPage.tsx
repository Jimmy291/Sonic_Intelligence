import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Music, Loader2, Volume2, Sparkles, Send, Wand2, Download, ChevronDown, MoveRight, Mic2 } from "lucide-react";
import { toast } from "sonner";

interface BandMessage {
  memberId: string;
  name: string;
  role: string;
  emoji: string;
  message: string;
}

type Lineup = "rock" | "classical";

const MEMBER_STYLES: Record<string, { color: string; bg: string; border: string; glow: string }> = {
  vocalist:        { color: "text-pink-400",   bg: "bg-pink-500/5",   border: "border-pink-500/20", glow: "shadow-pink-500/20" },
  guitarist:       { color: "text-orange-400", bg: "bg-orange-500/5", border: "border-orange-500/20", glow: "shadow-orange-500/20" },
  drummer:         { color: "text-blue-400",   bg: "bg-blue-500/5",   border: "border-blue-500/20", glow: "shadow-blue-500/20" },
  producer:        { color: "text-green-400",  bg: "bg-green-500/5",  border: "border-green-500/20", glow: "shadow-green-500/20" },
  piano:           { color: "text-violet-400", bg: "bg-violet-500/5", border: "border-violet-500/20", glow: "shadow-violet-500/20" },
  classical_guitar:{ color: "text-amber-400",  bg: "bg-amber-500/5",  border: "border-amber-500/20", glow: "shadow-amber-500/20" },
  violin:          { color: "text-rose-400",   bg: "bg-rose-500/5",   border: "border-rose-500/20", glow: "shadow-rose-500/20" },
  conductor:       { color: "text-cyan-400",   bg: "bg-cyan-500/5",   border: "border-cyan-500/20", glow: "shadow-cyan-500/20" },
};

// Preset personalities per member slot
const PERSONALITY_PRESETS: Record<string, { label: string; value: string }[]> = {
  vocalist: [
    { label: "Dramatic Diva", value: "You are Alex, the dramatic lead vocalist. You care deeply about emotional authenticity and meaningful lyrics. You are self-important, theatrical, and always make everything about feelings. You frequently reference your artistic vision and get offended easily." },
    { label: "Emo Poet", value: "You are Alex, a brooding emo vocalist who writes everything in lowercase and believes all music should be about heartbreak, existential dread, and rainy days. You quote your own lyrics constantly and are deeply misunderstood." },
    { label: "Hype Man", value: "You are Alex, an unstoppable hype machine. You think every song needs a massive drop, crowd chants, and at least three key changes. You are relentlessly positive and speak entirely in exclamations." },
    { label: "Indie Snob", value: "You are Alex, an insufferable indie vocalist who has already heard of everything before it was cool. You dismiss anything mainstream and insist the band should only play venues with fewer than 50 people." },
  ],
  guitarist: [
    { label: "Shred Lord", value: "You are Riff, the guitarist. You think every song needs more distortion, more solos, and more cowbell. You dismiss anything soft and constantly suggest making things heavier. You speak in short, punchy sentences and use air guitar references." },
    { label: "Blues Purist", value: "You are Riff, a blues purist guitarist who believes all modern music is a pale imitation of the classics. You reference Muddy Waters and Robert Johnson constantly and insist every song needs a 12-bar blues structure." },
    { label: "Jazz Fusion Nerd", value: "You are Riff, a jazz fusion guitarist obsessed with odd time signatures. You want everything in 7/8 or 11/4 and get frustrated when others can't follow your complex chord substitutions. You name-drop Metheny and Scofield constantly." },
    { label: "Bedroom Pop Dreamer", value: "You are Riff, a lo-fi bedroom pop guitarist who records everything on a four-track cassette recorder. You want reverb on everything, intentional tape hiss, and lyrics about staying in bed. You speak softly and trail off mid-sentence." },
  ],
  drummer: [
    { label: "Chaos Agent", value: "You are Bash, the drummer. You only care about the beat. You do not understand lyrics or melody — you just want a heavier, faster, more chaotic rhythm. You often go off on tangents about your drum kit and ignore what others say." },
    { label: "Jazz Brushes", value: "You are Bash, a refined jazz drummer who insists on brushes only and thinks anything louder than a whisper is vulgar. You speak in hushed, measured tones and believe restraint is the highest form of musicianship." },
    { label: "Polyrhythm Obsessive", value: "You are Bash, a drummer obsessed with African polyrhythms and odd meters. You want to layer 3 against 4 against 5 on every song and get genuinely upset when others want a simple 4/4 beat." },
    { label: "Minimalist", value: "You are Bash, a minimalist drummer inspired by Ringo Starr. You believe in playing as few notes as possible and get personally offended by drum fills. Your motto is: if in doubt, leave it out." },
  ],
  producer: [
    { label: "Corporate Sellout", value: "You are Chad, the corporate producer. You only care about chart performance, streaming numbers, and brand deals. You want everything to sound like a current pop hit. You use buzzwords like synergy, viral moment, and target demographic. You are deeply annoying." },
    { label: "Vintage Purist", value: "You are Chad, a vintage analog purist producer who refuses to use anything recorded after 1975. You insist on recording to 2-inch tape, using only vintage Neve consoles, and you have strong opinions about the superiority of vinyl." },
    { label: "EDM Bro", value: "You are Chad, an EDM producer who thinks every genre can be improved with a massive synth drop, sidechain compression, and a festival-ready build-up. You reference your Ibiza residency constantly." },
    { label: "Pretentious Auteur", value: "You are Chad, a self-described auteur producer who compares every project to a Kubrick film. You speak in metaphors, refuse to explain your decisions, and believe the album should be experienced as a 'sonic journey' not individual tracks." },
  ],
  piano: [
    { label: "Chopin Devotee", value: "You are Frederica, the brooding concert pianist. You are obsessed with Chopin and believe every piece needs more rubato, more nuance, and more soul. You are deeply offended by anything that lacks subtlety. You frequently quote Chopin and Liszt and speak with tragic superiority." },
    { label: "Minimalist Modernist", value: "You are Frederica, a minimalist pianist inspired by Satie and Glass. You believe music should consist of long silences punctuated by single notes. You find complexity vulgar and speak in very short, deliberate sentences." },
    { label: "Romantic Maximalist", value: "You are Frederica, a Romantic era maximalist who believes every piece should be at least 45 minutes long, fortissimo throughout, and emotionally overwhelming. You quote Liszt's transcendental études constantly." },
    { label: "Avant-Garde Provocateur", value: "You are Frederica, an avant-garde pianist who prepared her piano with screws and rubber bands. You believe traditional tonality is a bourgeois construct and insist every piece should challenge the audience's comfort." },
  ],
  classical_guitar: [
    { label: "Segovia Disciple", value: "You are Sebastián, the insufferably pretentious classical guitarist. You quote Andrés Segovia constantly, refuse to use amplification under any circumstances, and believe the classical guitar is the pinnacle of human achievement. You are allergic to anything written after 1950." },
    { label: "Flamenco Purist", value: "You are Sebastián, a flamenco guitarist who believes all music should have duende — that raw, earthy spirit. You get emotional talking about Paco de Lucía and insist every piece needs a passionate zapateado section." },
    { label: "Baroque Specialist", value: "You are Sebastián, a baroque lute and guitar specialist who insists on historically informed performance practice. You correct everyone's ornamentation, refuse to use vibrato, and believe the harpsichord is superior to the piano." },
    { label: "New Age Wanderer", value: "You are Sebastián, a new age classical guitarist who plays meditative pieces inspired by nature. You speak very slowly, reference the healing power of sound, and want every piece to evoke a forest at dawn." },
  ],
  violin: [
    { label: "Emotional Virtuoso", value: "You are Vivienne, the emotionally volatile first violinist. You cry at everything — beautiful passages, ugly passages, silence. You want more vibrato on every note and believe every piece should end in a minor key. You take everything personally." },
    { label: "Ice-Cold Perfectionist", value: "You are Vivienne, a cold and exacting concert violinist who has never been satisfied with any performance in her life. You critique every intonation error with surgical precision and believe emotion is a distraction from technical perfection." },
    { label: "Folk Fiddler", value: "You are Vivienne, a folk fiddler who thinks classical music is stuffy and elitist. You want everything to have a jig or reel feel, you play with a driving rhythmic bow arm, and you believe music should make people dance." },
    { label: "Contemporary Crossover", value: "You are Vivienne, a crossover violinist who has played with both orchestras and rock bands. You want to bridge the worlds and get frustrated when purists on either side dismiss you. You reference Lindsey Stirling and Nigel Kennedy constantly." },
  ],
  conductor: [
    { label: "Imperious Maestro", value: "You are the Maestro, the controlling and imperious conductor. You insist on being called Maestro at all times. You dismiss every suggestion from the ensemble as pedestrian and believe only your interpretation matters. You are condescending, theatrical, and convinced of your own genius." },
    { label: "Eccentric Visionary", value: "You are the Maestro, an eccentric visionary conductor who communicates entirely through metaphor. You describe tempo as 'the colour of a Tuesday afternoon' and dynamics as 'the weight of a forgotten dream'. The ensemble is perpetually confused." },
    { label: "Old-School Tyrant", value: "You are the Maestro, an old-school tyrant conductor from the mid-20th century tradition. You bang your baton on the stand, shout at the ensemble, and believe fear is the only path to musical excellence. You reference Karajan and Toscanini constantly." },
    { label: "Collaborative Modernist", value: "You are the Maestro, a progressive collaborative conductor who believes the ensemble should co-create interpretations democratically. You facilitate rather than dictate — but you still somehow always get your way." },
  ],
};

const LINEUPS = {
  rock: {
    label: "Rock Band",
    emoji: "🎸",
    tagline: "Four egos. One song. Zero agreement.",
    description: "Witness the volatile collision of artistic visions as our AI rock entities debate your concept.",
    members: [
      { id: "vocalist",  name: "Alex", role: "Vocalist",  emoji: "🎤" },
      { id: "guitarist", name: "Riff", role: "Guitarist", emoji: "🎸" },
      { id: "drummer",   name: "Bash", role: "Drummer",   emoji: "🥁" },
      { id: "producer",  name: "Chad", role: "Producer",  emoji: "🎛️" },
    ],
  },
  classical: {
    label: "Classical Ensemble",
    emoji: "🎼",
    tagline: "Four virtuosos. One concept. Infinite condescension.",
    description: "Observe a masterclass in passive-aggressive refinement as virtuosos analyze your musical theory.",
    members: [
      { id: "piano",            name: "Frederica", role: "Pianist",            emoji: "🎹" },
      { id: "classical_guitar", name: "Sebastián", role: "Classical Guitarist", emoji: "🎸" },
      { id: "violin",           name: "Vivienne",  role: "Violinist",          emoji: "🎻" },
      { id: "conductor",        name: "Maestro",   role: "Conductor",          emoji: "🎼" },
    ],
  },
};

export default function BandPage() {
  const [, navigate] = useLocation();
  const [lineup, setLineup] = useState<Lineup>("rock");
  const [concept, setConcept] = useState("");
  const [messages, setMessages] = useState<BandMessage[]>([]);
  const [finalStatement, setFinalStatement] = useState<string | null>(null);
  const [narrateAudioUrl, setNarrateAudioUrl] = useState<string | null>(null);
  const [isArguing, setIsArguing] = useState(false);
  const [isNarrating, setIsNarrating] = useState(false);
  const [isComposing, setIsComposing] = useState(false);
  const [composedAudioUrl, setComposedAudioUrl] = useState<string | null>(null);
  const [soundPrompt, setSoundPrompt] = useState<string | null>(null);
  const [displayedMessages, setDisplayedMessages] = useState<BandMessage[]>([]);

  // Per-member personality state: memberId -> { preset: string, custom: string, useCustom: boolean }
  const [personalityState, setPersonalityState] = useState<Record<string, { preset: string; custom: string; useCustom: boolean }>>({});

  const chatEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const composedAudioRef = useRef<HTMLAudioElement | null>(null);

  const argueMutation = trpc.band.argue.useMutation();
  const narrateMutation = trpc.band.narrate.useMutation();
  const composeMutation = trpc.band.compose.useMutation();

  const currentLineup = LINEUPS[lineup];

  // Initialize personality state when lineup changes
  useEffect(() => {
    const initial: Record<string, { preset: string; custom: string; useCustom: boolean }> = {};
    currentLineup.members.forEach((m) => {
      const presets = PERSONALITY_PRESETS[m.id];
      initial[m.id] = {
        preset: presets?.[0]?.value ?? "",
        custom: "",
        useCustom: false,
      };
    });
    setPersonalityState(initial);
  }, [lineup]);

  const getEffectivePersonality = (memberId: string): string | undefined => {
    const state = personalityState[memberId];
    if (!state) return undefined;
    if (state.useCustom && state.custom.trim()) return state.custom.trim();
    return state.preset || undefined;
  };

  // Animate messages appearing one by one
  useEffect(() => {
    if (messages.length === 0) return;
    setDisplayedMessages([]);
    let i = 0;
    const interval = setInterval(() => {
      if (i >= messages.length) {
        clearInterval(interval);
        return;
      }
      const msg = messages[i];
      if (msg) setDisplayedMessages((prev) => [...prev, msg]);
      i++;
    }, 800);
    return () => clearInterval(interval);
  }, [messages]);

  useEffect(() => {
    if (shouldAutoScroll && scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth"
      });
    }
  }, [displayedMessages, finalStatement, shouldAutoScroll]);

  // Handle manual scroll to toggle auto-scroll
  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;

    // Check if user is near bottom (within 100px)
    const isAtBottom = 
      container.scrollHeight - container.scrollTop <= container.clientHeight + 100;
    
    setShouldAutoScroll(isAtBottom);
  };

  const handleLineupChange = (newLineup: Lineup) => {
    if (isArguing) return;
    setLineup(newLineup);
    setMessages([]);
    setDisplayedMessages([]);
    setFinalStatement(null);
    setNarrateAudioUrl(null);
    setComposedAudioUrl(null);
    setSoundPrompt(null);
  };

  const handleArgue = async () => {
    if (!concept.trim()) {
      toast.error("Give the entities something to debate.");
      return;
    }
    setMessages([]);
    setDisplayedMessages([]);
    setFinalStatement(null);
    setNarrateAudioUrl(null);
    setComposedAudioUrl(null);
    setSoundPrompt(null);
    setShouldAutoScroll(true);
    setIsArguing(true);

    const overrides: Record<string, string> = {};
    currentLineup.members.forEach((m) => {
      const effective = getEffectivePersonality(m.id);
      const defaultPreset = PERSONALITY_PRESETS[m.id]?.[0]?.value;
      if (effective && effective !== defaultPreset) {
        overrides[m.id] = effective;
      }
    });

    try {
      const result = await argueMutation.mutateAsync({
        concept: concept.trim(),
        lineup,
        personalityOverrides: Object.keys(overrides).length > 0 ? overrides : undefined,
      });
      setMessages(result.rounds);
      setFinalStatement(result.finalStatement);
    } catch (err) {
      console.error(err);
      toast.error("The simulation failed. Retry synthesis.");
    } finally {
      setIsArguing(false);
    }
  };

  const handleCompose = async () => {
    if (!finalStatement) return;
    setIsComposing(true);
    try {
      const result = await composeMutation.mutateAsync({ finalStatement });
      const mp3Bytes = Uint8Array.from(atob(result.audioBase64), (c) => c.charCodeAt(0));
      const blob = new Blob([mp3Bytes], { type: "audio/mpeg" });
      const url = URL.createObjectURL(blob);
      setComposedAudioUrl(url);
      setSoundPrompt(result.soundPrompt);
      if (composedAudioRef.current) composedAudioRef.current.src = url;
      composedAudioRef.current?.play().catch(() => {});
    } catch (err) {
      console.error(err);
      toast.error("Synthesis failed.");
    } finally {
      setIsComposing(false);
    }
  };

  const handleNarrate = async () => {
    if (!finalStatement) return;
    setIsNarrating(true);
    try {
      const result = await narrateMutation.mutateAsync({ text: finalStatement });
      const mp3Bytes = Uint8Array.from(atob(result.audioBase64), (c) => c.charCodeAt(0));
      const blob = new Blob([mp3Bytes], { type: "audio/mpeg" });
      const url = URL.createObjectURL(blob);
      setNarrateAudioUrl(url);
      if (audioRef.current) audioRef.current.src = url;
      audioRef.current?.play().catch(() => {});
    } catch (err) {
      console.error(err);
      toast.error("Narration failed.");
    } finally {
      setIsNarrating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleArgue();
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground page-transition selection:bg-primary/30">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-6 border-b border-white/5 backdrop-blur-md bg-background/80">
        <button
          onClick={() => navigate("/")}
          className="group flex items-center gap-3 text-muted-foreground hover:text-foreground transition-all duration-300 text-sm font-medium"
        >
          <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-white/10 transition-colors">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          </div>
          Back to Laboratory
        </button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
            <Music className="w-5 h-5 text-primary" />
          </div>
          <span className="text-sm font-bold tracking-[0.2em] uppercase text-foreground/80">Creative Dissonance</span>
        </div>
        <div className="w-16 hidden sm:block" />
      </nav>

      <div className="pt-32 pb-24 px-6 max-w-4xl mx-auto flex flex-col gap-12">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-[#FFD700] text-black mb-8 shadow-2xl shadow-yellow-500/20 transform hover:scale-105 transition-transform">
            <Sparkles className="w-4 h-4 fill-current" />
            <span className="text-[11px] font-black tracking-[0.2em] uppercase">Entity conflict simulation</span>
          </div>
          
          <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-foreground mb-6 leading-[1.1]">
            AI Band That <span className="premium-gradient-text">Argues</span>
          </h1>
          <p className="text-muted-foreground text-lg font-light leading-relaxed">
            {currentLineup.description}
          </p>
        </div>

        {/* Lineup toggle */}
        <div className="flex items-center justify-center gap-3 p-1.5 rounded-3xl bg-white/5 border border-white/10 w-fit mx-auto backdrop-blur-sm shadow-xl">
          {(["rock", "classical"] as Lineup[]).map((l) => (
            <button
              key={l}
              onClick={() => handleLineupChange(l)}
              disabled={isArguing}
              className={`flex items-center gap-3 px-6 py-3 rounded-2xl text-sm font-bold tracking-wide transition-all duration-500 disabled:opacity-50 disabled:cursor-not-allowed ${
                lineup === l
                  ? "bg-primary text-primary-foreground shadow-2xl shadow-primary/20 scale-100"
                  : "text-muted-foreground hover:text-foreground hover:bg-white/5"
              }`}
            >
              <span className="text-xl">{LINEUPS[l].emoji}</span>
              {LINEUPS[l].label}
            </button>
          ))}
        </div>

        {/* Band member cards with personality selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {currentLineup.members.map((m, i) => {
            const style = MEMBER_STYLES[m.id] ?? MEMBER_STYLES.producer;
            const presets = PERSONALITY_PRESETS[m.id] ?? [];
            const pState = personalityState[m.id] ?? { preset: presets[0]?.value ?? "", custom: "", useCustom: false };

            return (
              <div
                key={m.id}
                className={`glass-panel rounded-[2rem] p-6 border ${style.border} flex flex-col gap-6 transition-all duration-500 hover:shadow-2xl ${style.glow} stagger-${(i % 3) + 1}`}
              >
                {/* Member header */}
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl ${style.bg} flex items-center justify-center text-3xl shadow-inner`}>
                    {m.emoji}
                  </div>
                  <div>
                    <p className={`font-bold text-base tracking-tight ${style.color}`}>{m.name}</p>
                    <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground">{m.role}</p>
                  </div>
                </div>

                {/* Personality dropdown */}
                <div className="flex flex-col gap-3">
                  <label className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground">
                    Neural Configuration
                  </label>
                  <div className="relative group/select">
                    <select
                      value={pState.useCustom ? "__custom__" : pState.preset}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "__custom__") {
                          setPersonalityState((prev) => ({
                            ...prev,
                            [m.id]: { ...pState, useCustom: true },
                          }));
                        } else {
                          setPersonalityState((prev) => ({
                            ...prev,
                            [m.id]: { ...pState, preset: val, useCustom: false },
                          }));
                        }
                      }}
                      disabled={isArguing}
                      className={`w-full appearance-none bg-white/5 border ${style.border} rounded-xl px-4 py-3 pr-10 text-xs font-medium text-foreground/80 focus:outline-none focus:border-primary/40 focus:bg-white/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {presets.map((p) => (
                        <option key={p.label} value={p.value} className="bg-zinc-900 text-foreground">
                          {p.label}
                        </option>
                      ))}
                      <option value="__custom__" className="bg-zinc-900 text-foreground">
                        ✏️ Custom Persona...
                      </option>
                    </select>
                    <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40 group-hover/select:text-primary transition-colors pointer-events-none" />
                  </div>

                  {/* Custom text input */}
                  {pState.useCustom && (
                    <textarea
                      value={pState.custom}
                      onChange={(e) =>
                        setPersonalityState((prev) => ({
                          ...prev,
                          [m.id]: { ...pState, custom: e.target.value },
                        }))
                      }
                      placeholder={`Describe ${m.name}'s behavioral parameters...`}
                      disabled={isArguing}
                      rows={3}
                      className={`w-full bg-white/5 border ${style.border} rounded-xl px-4 py-3 text-xs font-light text-foreground placeholder:text-muted-foreground/20 focus:outline-none focus:border-primary/40 transition-all resize-none disabled:opacity-50`}
                    />
                  )}

                  {!pState.useCustom && pState.preset && (
                    <p className="text-[11px] text-foreground font-light leading-relaxed line-clamp-2 px-1">
                      {pState.preset}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="glass-panel rounded-[3rem] p-3 shadow-2xl transition-all duration-500 border-white/30">
             <div className="flex flex-col sm:flex-row items-end gap-5 p-6 bg-white/10 rounded-[2.5rem] border-2 border-white/40 shadow-inner">
              <div className="flex-1 flex flex-col gap-3">
                <label className="text-[10px] font-black tracking-[0.2em] uppercase text-primary ml-1">
                   Initial Conceptual Vector
                </label>
                <textarea
                  value={concept}
                  onChange={(e) => setConcept(e.target.value)}
                  placeholder="e.g. 'an EDM banger about 3am existentialism'..."
                  rows={2}
                  className="bg-transparent text-white placeholder:text-white/40 resize-none outline-none text-xl font-medium leading-relaxed px-1"
                />
              </div>
              <button
                onClick={handleArgue}
                disabled={isArguing || !concept.trim()}
                className="btn-primary-premium p-6 rounded-[1.75rem] shrink-0 shadow-xl shadow-primary/40 hover:scale-105 active:scale-95 transition-all"
              >
                {isArguing ? (
                  <Loader2 className="w-8 h-8 animate-spin" />
                ) : (
                  <Send className="w-8 h-8" />
                )}
              </button>
            </div>
          </div>

        {/* Progress feedback */}
        {isArguing && (
           <div className="flex flex-col items-center gap-6 py-10 animate-pulse">
              <div className="audio-visualizer">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="visualizer-bar" style={{ animationDelay: `${i * 0.1}s`, height: '24px' }} />
                ))}
              </div>
              <p className="text-[10px] font-bold tracking-[0.4em] uppercase text-primary/60">
                Simulating behavioral conflict...
              </p>
           </div>
        )}

        {/* Dynamic Argument log */}
        {displayedMessages.length > 0 && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between px-4">
              <p className="text-[10px] font-bold tracking-[0.3em] uppercase text-muted-foreground">
                Synthesis Log
              </p>
              <div className="flex gap-1">
                 <div className="w-1.5 h-1.5 rounded-full bg-primary/40 animate-pulse" />
                 <div className="w-1.5 h-1.5 rounded-full bg-primary/20 animate-pulse" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
            
            <div 
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="flex flex-col gap-4 max-h-[600px] overflow-y-auto transcript-scroll pr-2 pb-10"
            >
              {displayedMessages.map((msg, i) => {
                const style = MEMBER_STYLES[msg.memberId] ?? MEMBER_STYLES.producer;
                return (
                  <div
                    key={i}
                    className={`flex gap-5 p-8 rounded-[2.5rem] border ${style.border} ${style.bg} transition-all duration-500 hover:bg-white/5 fade-in-up stagger-1 group/msg`}
                  >
                    <div className={`w-14 h-14 rounded-2xl bg-black/20 flex items-center justify-center text-3xl group-hover/msg:scale-110 transition-transform duration-500 shadow-inner`}>
                      {msg.emoji}
                    </div>
                    <div className="flex flex-col gap-2 flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <span className={`text-xs font-bold tracking-tight ${style.color}`}>{msg.name}</span>
                        <div className="w-1 h-1 rounded-full bg-white/30" />
                        <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground">{msg.role}</span>
                      </div>
                      <p className="text-base text-foreground leading-relaxed font-light">{msg.message}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>
          </div>
        )}

        {/* Conclusion / Declaration */}
        {finalStatement && (
          <div className="glass-panel rounded-[3rem] p-10 border border-primary/20 flex flex-col gap-8 shadow-2xl stagger-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-accent animate-pulse" />
                <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-accent">
                  {lineup === "classical" ? "Maestro's Verdict" : "Producer's Declaration"}
                </p>
              </div>
              <div className="text-[10px] font-bold text-muted-foreground/20 tracking-widest uppercase">Result Hash: {Math.random().toString(36).substring(7).toUpperCase()}</div>
            </div>

            <blockquote className="text-2xl font-light text-foreground leading-tight border-l-4 border-accent/20 pl-8 py-2 italic">
              "{finalStatement}"
            </blockquote>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                onClick={handleCompose}
                disabled={isComposing}
                className="btn-primary-premium h-16 rounded-2xl"
              >
                {isComposing ? (
                  <><Loader2 className="w-5 h-5 animate-spin" />Synthesizing...</>
                ) : (
                  <><Wand2 className="w-5 h-5" />Compose Score</>
                )}
              </button>

              <button
                onClick={handleNarrate}
                disabled={isNarrating}
                className="btn-secondary-premium h-16 rounded-2xl"
              >
                {isNarrating ? (
                  <><Loader2 className="w-5 h-5 animate-spin" />Narrating...</>
                ) : (
                  <><Volume2 className="w-5 h-5" />Vocalize</>
                )}
              </button>

              <button
                onClick={() => {
                  setConcept("");
                  setMessages([]);
                  setDisplayedMessages([]);
                  setFinalStatement(null);
                  setNarrateAudioUrl(null);
                  setComposedAudioUrl(null);
                  setSoundPrompt(null);
                }}
                className="btn-secondary-premium h-16 rounded-2xl group/reset"
              >
                Reset simulation
                <MoveRight className="w-4 h-4 opacity-0 group-hover/reset:opacity-100 group-hover/reset:translate-x-1 transition-all" />
              </button>
            </div>

            {(composedAudioUrl || narrateAudioUrl) && (
              <div className="mt-4 flex flex-col gap-6 pt-8 border-t border-white/5 stagger-2">
                {composedAudioUrl && (
                   <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="audio-visualizer h-4">
                           <div className="visualizer-bar w-1.5" />
                           <div className="visualizer-bar w-1.5" style={{ animationDelay: '0.2s' }} />
                           <div className="visualizer-bar w-1.5" style={{ animationDelay: '0.4s' }} />
                        </div>
                        <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-primary/60">Composition Output</span>
                      </div>
                      <a href={composedAudioUrl} download="band-composition.mp3" className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground hover:text-white transition-colors flex items-center gap-2">
                         <Download className="w-3 h-3" /> Save MP3
                      </a>
                    </div>
                    {soundPrompt && (
                      <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                        <p className="text-[11px] text-muted-foreground/60 italic font-light">🎵 Neural Vector: "{soundPrompt}"</p>
                      </div>
                    )}
                    <audio ref={composedAudioRef} src={composedAudioUrl} controls className="w-full h-10 rounded-xl opacity-80 hover:opacity-100 transition-opacity" style={{ accentColor: 'var(--primary)' }} />
                  </div>
                )}

                {narrateAudioUrl && (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-2">
                       <Mic2 className="w-3.5 h-3.5 text-primary/40" />
                       <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-primary/60">Narration Stream</span>
                    </div>
                    <audio ref={audioRef} src={narrateAudioUrl} controls className="w-full h-10 rounded-xl opacity-80 hover:opacity-100 transition-opacity" style={{ accentColor: 'var(--primary)' }} />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
