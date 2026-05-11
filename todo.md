# Shazam for Vibes — Project TODO

## Setup
- [x] Initialize project with web-db-user scaffold
- [x] Add Last.fm API key secret
- [x] Royalty-free music clips sourced via SoundHelix URLs (calm, tense, triumphant, sad)

## Backend
- [x] Add Last.fm API integration helper (server/lastfm.ts)
- [x] Add vibe-to-tags LLM router (trpc: vibes.search)
- [x] Add emotion scoring LLM router (trpc: argument.scoreEmotion)
- [x] Add audio transcription endpoint (trpc: argument.transcribe) using Whisper

## Frontend — Global
- [x] Design system: dark elegant theme, typography, color palette in index.css
- [x] Landing page with two feature cards (Home.tsx)
- [x] Navigation between features

## Frontend — Shazam for Vibes
- [x] Vibe text input with animated submit
- [x] Results page: album art, artist, track name, Last.fm link
- [x] Loading and empty states

## Frontend — Argument Soundtrack
- [x] Microphone capture with MediaRecorder API
- [x] Periodic audio upload + Whisper transcription loop
- [x] Emotion label display (calm, tense, triumphant, sad)
- [x] Tension meter (animated bar)
- [x] Scrolling transcript panel
- [x] Dynamic background music playback tied to emotion state

## Testing & Polish
- [x] Vitest unit tests for backend routers (7 tests passing)
- [x] Final UI polish pass
- [x] Save checkpoint

## AI Band That Argues (Feature 4)

- [x] Backend: tRPC router for multi-agent band argument (band.argue) with streaming LLM
- [x] Backend: tRPC router for ElevenLabs narration of final statement (band.narrate)
- [x] Frontend: BandPage.tsx with song concept input, live chat UI, band member avatars
- [x] Frontend: Streaming message display per band member with personality colors
- [x] Frontend: Final consensus panel + ElevenLabs audio narration playback
- [x] Add BandPage to App.tsx routes
- [x] Add "AI Band That Argues" card to Home.tsx landing page
- [x] Vitest tests for band routers (5 tests passing, 16 total)
- [x] Save checkpoint

## AI Band — Song Composition (ElevenLabs Sound Effects)

- [x] Backend: band.compose tRPC endpoint — LLM converts Chad's statement to a sound prompt, ElevenLabs Sound Effects API generates audio
- [x] Frontend: "Compose the Song" button on BandPage after final statement appears
- [x] Frontend: Audio player for the generated song clip
- [x] Vitest test for band.compose endpoint (18 tests total passing)
- [x] Save checkpoint

## Download MP3 Button (Band Page)

- [x] Add download button next to the composed audio player on BandPage
- [x] Save checkpoint

## Band Lineup Selector

- [x] Backend: add Classical Ensemble members (Piano, Classical Guitar, Violin, Conductor) and lineup parameter to band.argue
- [x] Frontend: lineup toggle (Rock Band / Classical Ensemble) on BandPage before starting
- [x] Frontend: distinct color styles for classical members
- [x] Update tests for new lineup parameter (18 tests passing)
- [x] Save checkpoint

## Per-Member Personality Customization

- [x] Backend: band.argue accepts optional personalityOverrides map (memberId -> custom personality string)
- [x] Frontend: each member card has a personality dropdown (4 presets per instrument/role)
- [x] Frontend: "Custom..." option in dropdown reveals a free-text input field
- [x] Frontend: selected personality is sent to backend with the argue mutation
- [x] Save checkpoint
