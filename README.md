# Media Finder — Polished Demo

This is a small static demo that shows a searchable suggestions popup for movies and anime with thumbnails and a polished UI intended for presentation or portfolio use.

Features
- Header search with live suggestions (anime via Jikan, movies via TMDB when provided).
- Thumbnails on the left of each suggestion and a detail modal with larger poster and metadata.
- Keyboard navigation (Arrow keys, Enter, Escape) and mouse selection (mousedown to avoid blur glitches).
- Responsive, modern layout with hover effects on cards.

How to run
1. Open the project folder in PowerShell and run:

```powershell
ii .\index.html
```

2. Use the search box in the header. Example queries: `naruto`, `one piece`, `inception`, `space`.

TMDB posters (optional)
- If you want movie posters to appear, get an API key from https://www.themoviedb.org/ and paste it into the `TMDB` key field in the header, then click `Save`.

Notes for presenting
- The modal shows a larger poster and description suitable for demos.
- Thumbnails come from public APIs (Jikan for anime, TMDB for movies). If no image is found a placeholder is shown.

Next improvements you could request
- Add highlighting of matched text in suggestions.
- Add paging or infinite scroll to suggestions.
- Persist the TMDB key in localStorage so it remains across reloads.

This demo was prepared to be concise and portfolio-ready. If you want, I can prepare a small deploy script or GitHub Pages setup so you can link it in an interview or application.

---
Local dev (scaffolded)

I scaffolded a minimal backend and frontend to get interns started quickly.

Backend (Node/Express):

- Folder: `backend`
- Start (from project root):

```powershell
cd backend
npm install
npm run dev
```

This backend exposes a simple `/api/search?q=...` endpoint (calls Jikan and optional TMDB via `TMDB_API_KEY` env var).

Frontend (React + Vite):

- Folder: `frontend`
- Start:

```powershell
cd frontend
npm install
npm run dev
```

The frontend is a minimal React app that calls the backend search endpoint and shows results.

Open the app in your browser (backend defaults to port 4000, vite defaults to 5173). For local dev you can run both and use the frontend to call the backend API.

Authentication (local demo):
- The backend provides simple `POST /auth/signup` and `POST /auth/login` endpoints. These use a file-based `users.json` for the demo (not production-safe).
- A minimal `auth.html` page is available under `frontend/auth.html` to sign up and sign in. After signing in the page stores a JWT in `localStorage` under `mf_token`.

Security note: The demo auth implementation is intentionally minimal and file-backed for quick prototyping. For production use, switch to a proper database, HTTPS, secure JWT secrets, and input validation.