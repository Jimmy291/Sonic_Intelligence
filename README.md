# 🎵 Sonic Intelligence

Sonic Intelligence is a suite of experimental music and emotion tools that leverage AI to create a unique sonic experience. From matching your current mood with the perfect playlist to having an AI band argue about your song concepts, this project pushes the boundaries of musical interaction.

![Sonic Intelligence Screenshot](client/public/screenshot.png)

## 🚀 Features

- **Vibe Synthesis**: Translate abstract feelings into sonic reality. Our LLM parses your emotions and maps them to a curated musical frequency.
- **Vocal Transmutation**: Shatter the boundaries of your own voice. Record a fragment and project it through any persona using state-of-the-art neural synthesis.
- **Creative Dissonance**: Observe the chaotic birth of music. Pitch a concept and watch AI entities with clashing egos debate, refine, and eventually compose.

## 🛠️ Tech Stack

- **Frontend**: [React 19](https://reactjs.org/) + [Vite 7](https://vitejs.dev/) + [TanStack Query](https://tanstack.com/query)
- **Backend**: [Express](https://expressjs.com/) + [tRPC](https://trpc.io/)
- **Database**: [Drizzle ORM](https://orm.drizzle.team/) + MySQL
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) + [Radix UI](https://www.radix-ui.com/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **AI Integration**: [OpenAI](https://openai.com/) (GPT, Whisper), [ElevenLabs](https://elevenlabs.io/), [Last.fm API](https://www.last.fm/api)

## 🏃 Getting Started

### Prerequisites

- Node.js (v18+)
- pnpm (recommended)
- MySQL database

### Setup

1. **Clone the repository**:
   ```bash
   git clone git@github.com:Jimmy291/Sonic_Intelligence.git
   cd Sonic_Intelligence
   ```

2. **Install dependencies**:
   ```bash
   pnpm install
   ```

3. **Environment Variables**:
   Create a `.env` file in the root directory and add your credentials:
   ```env
   # Example .env
   PORT=3000
   DATABASE_URL=mysql://user:password@localhost:3306/db_name
   OPENAI_API_KEY=your_openai_key
   LASTFM_API_KEY=your_lastfm_key
   ```

4. **Run Database Migrations**:
   ```bash
   pnpm db:push
   ```

5. **Start Development Server**:
   ```bash
   pnpm dev
   ```

The application will be running at `http://localhost:3000` (or the next available port).

## 🧪 Testing

Run tests with Vitest:
```bash
pnpm test
```

## 📄 License

This project is licensed under the MIT License.
