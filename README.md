# IntelliChat – AI Chatbot Assistant

**Tagline:** *Ask. Learn. Explore.*

IntelliChat is a full-stack AI chatbot web application powered by the **Google Gemini API** (`@google/genai`). It pairs a modern dark-navy and purple/blue glassmorphic interface with real-time streaming responses, multi-turn conversation memory, syntax-highlighted code blocks, English & Hinglish fluency, and persistent chat history.

---

## Features

- **Real Google Gemini AI Streaming**: Server-sent events (SSE) stream live responses from Google Gemini via a secure Express backend (`POST /api/chat`).
- **Context-Aware Follow-Up Memory**: Replays conversation history so follow-up questions, debugging iterations, and multi-step explanations stay coherent.
- **English & Hinglish Support**: Seamlessly converse in English or Hinglish, or lock your preferred language and assistant tone (`Balanced`, `Concise`, `Detailed`, `Study Tutor`) in Settings.
- **Rich Markdown & Code Highlighting**: Renders headings, lists, tables, blockquotes, and fenced code blocks with `highlight.js` syntax highlighting and one-click **Copy code** buttons.
- **Persistent Chat History**:
  - Automatically saves conversations to the backend file-backed database (`data/intellichat.db.json`) with seamless `localStorage` fallback.
  - Search conversations, rename chats inline, delete individual chats, or clear all history with confirmation.
- **Interactive Dashboard**: Welcome screen with AI mascot illustration, live API connection status, and four quick-action cards (*Get Instant Answers*, *Learn Anything*, *Write & Debug Code*, *Boost Your Productivity*).
- **Dual Theme Support**: Switch between Dark Navy Mode and Light Mode at any time, persisted across reloads.
- **Responsive Design**: Full desktop sidebar layout with a slide-over drawer on mobile and tablet screens.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, `react-markdown`, `remark-gfm`, `highlight.js`
- **Backend**: Node.js, Express.js, `@google/genai` (Interactions API)
- **Persistence**: Atomic server-side JSON database (`server/storage.ts`) + browser `localStorage` fallback

---

## Project Structure

```text
├── server.ts                  # Express server, API routes & Vite dev middleware
├── server/
│   ├── gemini.ts              # Google Gemini SDK client & streaming helper
│   ├── storage.ts             # Persistent JSON file database for chats & settings
│   └── types.ts               # Shared backend TypeScript models
├── src/
│   ├── App.tsx                # Main application state & workspace orchestration
│   ├── index.css              # Tailwind CSS v4 config, dark variant & code theme
│   ├── main.tsx               # React entry point
│   ├── types/
│   │   └── chat.ts            # Frontend TypeScript interfaces & asset paths
│   ├── services/
│   │   └── api.ts             # API client, SSE stream parser & localStorage fallback
│   └── components/
│       ├── AboutModal.tsx     # About IntelliChat dialog
│       ├── ChatView.tsx       # Chat thread, bubbles, typing animation & composer
│       ├── ConfirmModal.tsx   # Confirmation modal for destructive actions
│       ├── DashboardWelcome.tsx # Welcome screen & 4 quick-action cards
│       ├── MarkdownRenderer.tsx # Markdown & syntax-highlighted code block renderer
│       ├── SettingsView.tsx   # Theme, preferences, profile, API health & history controls
│       └── Sidebar.tsx        # Navigation, search, chat history & user profile
├── .env.example               # Environment variable template
├── index.html                 # App entry HTML & font configuration
├── metadata.json              # Application metadata
├── package.json               # Scripts & dependencies
└── README.md                  # Project documentation
```

---

## Getting Started

### 1. Prerequisites

- Node.js **v20+** (recommended v22+)
- A Google Gemini API key

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and set your Gemini API key:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_actual_gemini_api_key"
APP_URL="http://localhost:3000"
```

> **Security Note:** Never commit `.env` or expose `GEMINI_API_KEY` in frontend code. All Gemini requests are executed exclusively on the Express server.

### 4. Run in Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Build & Run in Production

```bash
npm run build
NODE_ENV=production npm start
```

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns backend health, storage status, and whether `GEMINI_API_KEY` is configured |
| `POST` | `/api/chat` | Streams AI responses via SSE using `@google/genai` |
| `GET` | `/api/conversations` | Lists all persisted conversations |
| `POST` | `/api/conversations` | Creates or updates a conversation |
| `PATCH` | `/api/conversations/:id` | Renames or updates a conversation |
| `DELETE` | `/api/conversations/:id` | Deletes a single conversation |
| `DELETE` | `/api/conversations` | Clears all saved conversations |
| `GET` | `/api/preferences` | Reads user preferences and profile |
| `PUT` | `/api/preferences` | Saves user preferences and profile |
