# 🎵 Sonic Intelligence

Sonic Intelligence is a suite of experimental music and emotion tools that leverage AI to create a unique sonic experience. From matching your current mood with the perfect playlist to having an AI band argue about your song concepts, this project pushes the boundaries of musical interaction.

![Sonic Intelligence Screenshot](client/public/screenshot.png)

## 🚀 Features

- **Vibe Synthesis**: Describe a feeling in plain English (e.g., *"driving at 2am in the rain, slightly sad"*) and get a curated playlist that matches your exact emotional frequency.
- **Neural Persona Projection**: Sing badly into the mic, pick any voice, and let AI convert your performance into something better. Much better.
- **AI Band That Argues**: Pitch a song concept and watch four AI bandmates (vocalist, guitarist, drummer, producer) argue about it in real-time, then hear the final (terrible) result.

## 🛠️ Tech Stack

- **Frontend**: [React](https://reactjs.org/) + [Vite](https://vitejs.dev/)
- **Backend**: [Express](https://expressjs.com/) + [tRPC](https://trpc.io/)
- **Database**: [Drizzle ORM](https://orm.drizzle.team/) + MySQL
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) + [Radix UI](https://www.radix-ui.com/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **AI Integration**: OpenAI (Whisper, GPT), Last.fm API

## 🏃 Getting Started

### Prerequisites

- Node.js (v18+)
- pnpm (recommended)
- MySQL database

### Setup

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd shazam-for-vibes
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
