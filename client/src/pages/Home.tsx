import { useLocation } from "wouter";
import { Music2, Radio, Swords, Sparkles, MoveRight } from "lucide-react";

export default function Home() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col selection:bg-primary/30">
      {/* Background radial glow */}
      <div
        className="fixed inset-0 pointer-events-none overflow-hidden"
      >
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full animate-pulse-soft" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/5 blur-[120px] rounded-full animate-pulse-soft" style={{ animationDelay: '1s' }} />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-white/5 px-8 py-6 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center shadow-lg shadow-primary/20">
              <Music2 className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm font-black tracking-[0.2em] uppercase text-white shadow-sm">
              Sonic Intelligence
            </span>
          </div>
          <div className="flex items-center gap-6">
            <span className="text-[10px] font-black tracking-[0.2em] uppercase text-white">Lab v1.0.4</span>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-24">
        <div className="text-center max-w-4xl mx-auto mb-24 page-transition">
          <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-[#FFD700] text-black mb-8 shadow-2xl shadow-yellow-500/20 transform hover:scale-105 transition-transform">
            <Sparkles className="w-4 h-4 fill-current" />
            <span className="text-[11px] font-black tracking-[0.2em] uppercase">Experimental Audio Suite</span>
          </div>

          <h1 className="text-6xl sm:text-7xl lg:text-8xl font-bold tracking-tight text-foreground mb-8 leading-[0.95]">
            Where sound <br />
            meets <span className="premium-gradient-text">Intelligence</span>
          </h1>

          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed font-light">
            An exploration into the intersection of emotion, algorithms, and synthesis.
            Describe a vibe, deepfake your voice, or watch AI bands argue.
          </p>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-7xl px-4">
          {/* Sonic Intelligence / Vibe Synthesis */}
          <button
            onClick={() => navigate("/vibes")}
            className="group glass-card-interactive rounded-3xl p-10 text-left relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-3xl group-hover:bg-primary/10 transition-colors" />

            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-8 group-hover:bg-primary/20 transition-all duration-500 group-hover:scale-110 shadow-inner">
              <Music2 className="w-7 h-7 text-primary" />
            </div>

            <h2 className="text-3xl font-bold text-foreground mb-4 group-hover:premium-gradient-text transition-all duration-500">
              Vibe <br />Synthesis
            </h2>

            <p className="text-muted-foreground leading-relaxed mb-10 text-sm font-light">
              Translate abstract feelings into sonic reality. Our LLM parses your emotions and maps them to a curated musical frequency.
            </p>

            <div className="flex items-center gap-3 text-primary text-xs font-bold tracking-widest uppercase">
              Begin Exploration
              <MoveRight className="w-4 h-4 group-hover:translate-x-2 transition-transform duration-500" />
            </div>
          </button>

          {/* Deepfake Karaoke */}
          <button
            onClick={() => navigate("/karaoke")}
            className="group glass-card-interactive rounded-3xl p-10 text-left relative overflow-hidden stagger-1"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 blur-3xl group-hover:bg-accent/10 transition-colors" />

            <div className="w-16 h-16 rounded-[2rem] bg-primary/10 border-2 border-primary/30 flex items-center justify-center mb-8 group-hover:scale-110 transition-transform duration-500 shadow-lg shadow-primary/20">
              <Radio className="w-8 h-8 text-primary" />
            </div>

            <h2 className="text-3xl font-bold text-foreground mb-4 group-hover:gold-gradient-text transition-all duration-500">
              Vocal <br />Transmutation
            </h2>

            <p className="text-muted-foreground leading-relaxed mb-10 text-sm font-light">
              Shatter the boundaries of your own voice. Record a fragment and project it through any persona using state-of-the-art neural synthesis.
            </p>

            <div className="flex items-center gap-3 text-blue-400 text-xs font-bold tracking-widest uppercase">
              Transform Voice
              <MoveRight className="w-4 h-4 group-hover:translate-x-2 transition-transform duration-500" />
            </div>
          </button>

          {/* AI Band That Argues */}
          <button
            onClick={() => navigate("/band")}
            className="group glass-card-interactive rounded-3xl p-10 text-left relative overflow-hidden stagger-2"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-3xl group-hover:bg-primary/10 transition-colors" />

            <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center mb-8 group-hover:bg-white/10 transition-all duration-500 group-hover:scale-110 shadow-inner">
              <Swords className="w-7 h-7 text-foreground/60 group-hover:text-foreground transition-colors" />
            </div>

            <h2 className="text-3xl font-bold text-foreground mb-4 transition-all duration-500">
              Creative <br />Dissonance
            </h2>

            <p className="text-muted-foreground leading-relaxed mb-10 text-sm font-light">
              Observe the chaotic birth of music. Pitch a concept and watch AI entities with clashing egos debate, refine, and eventually compose.
            </p>

            <div className="flex items-center gap-3 text-white/60 group-hover:text-white transition-colors text-xs font-bold tracking-widest uppercase">
              Witness Conflict
              <MoveRight className="w-4 h-4 group-hover:translate-x-2 transition-transform duration-500" />
            </div>
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 px-8 py-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-[10px] font-bold tracking-[0.3em] uppercase text-muted-foreground">
            Powered by ElevenLabs · OpenAI · Last.fm
          </div>
          <div className="flex items-center gap-8">
            <span className="text-[10px] font-bold tracking-[0.3em] uppercase text-muted-foreground hover:text-primary transition-colors cursor-pointer">Archive</span>
            <span className="text-[10px] font-bold tracking-[0.3em] uppercase text-muted-foreground hover:text-primary transition-colors cursor-pointer">Ethics</span>
            <span className="text-[10px] font-bold tracking-[0.3em] uppercase text-muted-foreground hover:text-primary transition-colors cursor-pointer">Contact</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
