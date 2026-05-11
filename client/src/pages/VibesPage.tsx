import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Music2, ArrowLeft, Search, ExternalLink, Loader2, Tag, Sparkles, MoveRight } from "lucide-react";
import { toast } from "sonner";

type Track = {
  name: string;
  artist: string;
  url: string;
  image: string;
  mbid?: string;
};

const PLACEHOLDERS = [
  "driving at 2am in the rain, slightly sad",
  "sunday morning coffee, warm and slow",
  "heartbreak that feels like relief",
  "euphoric but melancholic, like a last dance",
  "running through a city at night, alive",
];

export default function VibesPage() {
  const [, navigate] = useLocation();
  const [description, setDescription] = useState("");
  const [results, setResults] = useState<{ tracks: Track[]; tags: string[] } | null>(null);
  const [placeholder] = useState(() => PLACEHOLDERS[Math.floor(Math.random() * PLACEHOLDERS.length)]);

  const searchMutation = trpc.vibes.search.useMutation({
    onSuccess: (data) => {
      setResults(data);
    },
    onError: (err) => {
      toast.error("Something went wrong. Please try again.");
      console.error(err);
    },
  });

  const handleSearch = () => {
    if (!description.trim()) return;
    setResults(null);
    searchMutation.mutate({ description: description.trim() });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSearch();
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col page-transition">
      {/* Header */}
      <header className="relative z-10 border-b border-white/5 px-8 py-6 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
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
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shadow-lg shadow-primary/5">
              <Music2 className="w-5 h-5 text-primary" />
            </div>
            <span className="text-sm font-bold tracking-[0.2em] uppercase text-foreground">Vibe Synthesis</span>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 px-6 py-20">
        <div className="max-w-4xl mx-auto">
          {/* Hero Section */}
          <div className="mb-16 text-center max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 mb-8 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-primary">Acoustic Emotion mapping</span>
            </div>
            
            <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-foreground mb-6 leading-[1.1]">
              Describe your <span className="premium-gradient-text">Vibe</span>
            </h1>
            <p className="text-muted-foreground text-lg font-light leading-relaxed">
              Our neural network maps your descriptive sentiment to musical frequencies across the global audio landscape.
            </p>
          </div>

          {/* Search container */}
          <div className="glass-panel rounded-[3rem] p-3 mb-4 shadow-2xl transition-all duration-500 border-white/30">
            <div className="flex items-start gap-5 p-6 bg-white/10 rounded-[2.5rem] border-2 border-white/40 shadow-inner">
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                rows={2}
                className="flex-1 bg-transparent text-white placeholder:text-white/40 resize-none outline-none text-xl font-medium leading-relaxed py-2"
                disabled={searchMutation.isPending}
              />
              <button
                onClick={handleSearch}
                disabled={searchMutation.isPending || !description.trim()}
                className="btn-primary-premium p-4 rounded-[1.5rem] shrink-0 shadow-xl shadow-primary/40 hover:scale-105 active:scale-95 transition-all"
              >
                {searchMutation.isPending ? (
                  <Loader2 className="w-7 h-7 animate-spin" />
                ) : (
                  <Sparkles className="w-7 h-7" />
                )}
              </button>
            </div>
          </div>

          <div className="flex justify-center mb-20">
             <p className="text-[10px] font-bold tracking-[0.3em] uppercase text-muted-foreground">
              Press CMD+Enter to synthesize sentiment
            </p>
          </div>

          {/* Loading state */}
          {searchMutation.isPending && (
            <div className="flex flex-col items-center justify-center py-20 gap-8">
              <div className="audio-visualizer">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div
                    key={i}
                    className="visualizer-bar"
                    style={{ 
                      animationDelay: `${i * 0.1}s`,
                      height: '24px',
                      opacity: 1 - (i * 0.1)
                    }}
                  />
                ))}
              </div>
              <p className="text-muted-foreground text-sm font-light tracking-widest uppercase animate-pulse">
                Mapping emotional coordinates...
              </p>
            </div>
          )}

          {/* Tags Section */}
          {results && results.tags.length > 0 && (
            <div className="mb-12 flex flex-wrap gap-3 items-center justify-center">
              <Tag className="w-4 h-4 text-primary/40 mr-2" />
              {results.tags.map((tag, idx) => (
                <span
                  key={tag}
                  className={`text-[10px] font-bold tracking-widest uppercase px-4 py-2 rounded-full bg-white/5 border border-white/10 text-foreground stagger-${(idx % 3) + 1}`}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Results grid */}
          {results && results.tracks.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {results.tracks.map((track, i) => (
                <a
                  key={`${track.name}-${track.artist}-${i}`}
                  href={track.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group glass-card-interactive rounded-[2rem] overflow-hidden flex flex-col h-full stagger-${(i % 3) + 1}`}
                >
                  {/* Album art container */}
                  <div className="aspect-square relative overflow-hidden bg-black/20">
                    {track.image ? (
                      <img
                        src={track.image}
                        alt={`${track.name} by ${track.artist}`}
                        className="w-full h-full object-cover group-hover:scale-110 group-hover:rotate-1 transition-all duration-700"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Music2 className="w-12 h-12 text-white/10" />
                      </div>
                    )}
                    
                    {/* Overlay on hover */}
                    <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center backdrop-blur-[2px]">
                       <div className="w-12 h-12 rounded-full bg-white text-primary flex items-center justify-center scale-75 group-hover:scale-100 transition-transform duration-500 shadow-xl">
                          <ExternalLink className="w-5 h-5" />
                       </div>
                    </div>
                  </div>

                  {/* Track info */}
                  <div className="p-8 flex flex-col flex-1">
                    <h3 className="font-bold text-foreground text-lg leading-tight mb-2 line-clamp-2 group-hover:premium-gradient-text transition-all duration-300">
                      {track.name}
                    </h3>
                    <p className="text-muted-foreground text-sm mb-6 line-clamp-1 font-light italic">by {track.artist}</p>
                    
                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] uppercase text-primary">
                        Source
                        <span className="w-4 h-px bg-primary/30" />
                        Last.fm
                      </div>
                      <MoveRight className="w-4 h-4 text-primary group-hover:translate-x-1 transition-all" />
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}

          {/* Empty state */}
          {results && results.tracks.length === 0 && (
            <div className="text-center py-32 glass-panel rounded-[3rem]">
              <div className="w-20 h-20 rounded-3xl bg-white/5 flex items-center justify-center mx-auto mb-8 shadow-inner">
                <Music2 className="w-10 h-10 text-white/10" />
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-3">Silent Horizon</h3>
              <p className="text-muted-foreground font-light px-10">
                The current emotional landscape returned no matching frequencies. <br/>Try refining your descriptive parameters.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
