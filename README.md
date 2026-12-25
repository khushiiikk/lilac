# Lilac — Personal Knowledge Garden

Grow ideas as interconnected notes. Lilac is a full-stack knowledge garden with a React frontend, FastAPI backend, SQLite storage, and optional Gemini AI for semantic search, connection suggestions, knowledge gaps, and learning paths.

## Stack

- **Frontend:** React + Vite + Tailwind CSS + React Flow
- **Backend:** Python FastAPI + SQLite
- **AI:** Local heuristics by default; Google Gemini when an API key is set in Settings

## Project layout

```
LILAC/
├── frontend/     # React app (Vite)
└── backend/      # FastAPI API + SQLite
```

## Prerequisites

- Node.js 18+
- Python 3.10+

## Setup

### 1. Backend

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API: `http://127.0.0.1:8000`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App: `http://127.0.0.1:5173`  
Vite proxies `/api` to the backend on port 8000.

## Features

- Note garden (seed / growing / mature) with markdown editor
- Interactive knowledge mind map
- Daily seed logging and growth dashboard
- Timeline of knowledge growth
- AI Studio: connection suggestions, gap detection, learning paths
- Optional public read-only garden view
- Gemini API key stored locally in the browser (Settings)

## License

MIT
