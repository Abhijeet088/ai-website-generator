# Quick.AI — AI Content Creation Suite

A React + Vite + Tailwind CSS SaaS application for AI-powered content creation, image generation/editing, resume review, and community sharing, backed by a lightweight Node.js OpenAI proxy server and Clerk authentication.

## ✨ Features

- **Authentication & Plan Gating (`/ai/*`)** — Sign-in, user profile management, and Free vs. Premium plan status powered by Clerk (`@clerk/clerk-react`).
- **AI Article Writer (`/ai/write-article`)** — Generate structured Markdown articles via OpenAI (`gpt-4o-mini`) by topic and length (`Short`, `Medium`, `Long`), with one-click Copy and `.md` Download.
- **Blog Title Generator (`/ai/blog-titles`)** — Generate 10 categorized blog title ideas via OpenAI (`gpt-4o-mini`).
- **AI Image Generator (`/ai/generate-images`)** — Generate styled `1024×1024` PNG artwork via OpenAI (`dall-e-3`) with optional publishing to the Community gallery and PNG download.
- **Background Removal (`/ai/remove-background`)** — Attempts OpenAI transparent background edit (`gpt-image-1`) with automatic client-side Canvas edge-connected alpha matting fallback and transparent PNG download.
- **Object Removal (`/ai/remove-object`)** — Interactive brush-mask canvas powered by OpenAI image inpainting (`dall-e-2`) with automatic client-side Canvas inpainting fallback and PNG download.
- **Resume Reviewer (`/ai/review-resume`)** — Extracts text from uploaded PDF resumes in the browser and evaluates ATS readiness, strengths, and improvements via OpenAI (`gpt-4o-mini`).
- **Dashboard & Community (`/ai`, `/ai/community`)** — Persists user creations and community likes in `localStorage`.

## 🚀 Tech Stack

- **Frontend:** React 19, React Router DOM v7, Vite 7, Tailwind CSS v4
- **Backend Proxy:** Zero-dependency Node.js HTTP server (`server/index.js`) keeping API keys server-side
- **AI Provider:** OpenAI API (`gpt-4o-mini`, `dall-e-3`, `dall-e-2` / `gpt-image-1`) with offline local fallbacks
- **Authentication & Billing UI:** Clerk (`@clerk/clerk-react`)
- **Utilities:** `lucide-react`, `react-markdown`, HTML5 Canvas, Web Compression Streams (`DecompressionStream`)

## 🛠️ Getting Started

### Prerequisites
- Node.js 18+
- A [Clerk](https://clerk.com/) publishable key
- An [OpenAI](https://platform.openai.com/) API key (for live AI generation)

### Installation

```bash
cd ai-website-generator
npm install
```

### Environment Variables

1. Frontend `.env` inside `ai-website-generator/`:

```env
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key_here
```

2. Backend `server/.env` inside `ai-website-generator/server/`:

```env
OPENAI_API_KEY=your_openai_api_key_here
PORT=3001
```

### Development & Verification

```bash
# Start both the Node API proxy (port 3001) and Vite dev server (port 5173)
npm run dev

# Build for production
npm run build

# Run ESLint
npm run lint
```
