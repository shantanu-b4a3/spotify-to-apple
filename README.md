# MatchIQ

Smart football match analyzer: pick an upcoming match, get win probabilities, a predicted score, and quick insights — powered by Football-Data.org.

## Stack

- **Frontend** — React 18, Vite, plain CSS
- **Backend** — Node.js, Express 4, ESM

## Project structure

```
matchiq/
├── client/               # React + Vite frontend
│   └── src/
│       ├── components/   # MatchForm, ResultCard (+ legacy components)
│       ├── services/     # axios API wrapper
│       ├── App.jsx
│       └── main.jsx
└── server/               # Express backend
    └── src/
        ├── controllers/  # matchController.js
        ├── middleware/   # rateLimit.js
        ├── routes/       # football.js (+ legacy routes)
        ├── services/     # footballService.js, analysisService.js (+ legacy services)
        └── utils/        # scoring.js, cache.js
```

## Getting started

### 1. Install dependencies

```bash
npm install
npm install --workspace=client
npm install --workspace=server
```

### 2. Configure environment

```bash
cp server/.env.example server/.env
```

Fill in `server/.env` with your API keys:

| Variable | Where to get it |
|---|---|
| `FOOTBALL_DATA_API_KEY` | https://www.football-data.org/ |
| `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` | [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) |
| `APPLE_TEAM_ID` | Apple Developer account |
| `APPLE_KEY_ID` | Apple Developer → Certificates, Identifiers & Profiles → Keys (MusicKit) |
| `APPLE_PRIVATE_KEY` | Download the `.p8` file, paste contents with `\n` newlines |

### 3. Run in development

```bash
npm run dev
```

- Client: http://localhost:5173
- Server: http://localhost:5000

## Deploy (Vercel)

This repo is set up to deploy as a single Vercel project:

- Frontend: Vite static build from `client/`
- Backend: Serverless function (Express) at `api/[...path].js`

### Steps

1. Push this repo to GitHub.
2. In Vercel, **Import Project** → select the repo.
3. Add environment variables (Project Settings → Environment Variables):
   - `FOOTBALL_DATA_API_KEY`
   - Optional: `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `FOOTBALL_CACHE_TTL_MS`
4. Deploy.

The app will call the backend via same-origin `/api/*` routes.

## API endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/football/competitions` | Supported leagues list |
| `GET` | `/api/football/matches?competitionId=` | Upcoming scheduled matches |
| `POST` | `/api/football/analyze` | Win prob + score + insights for a match |

Legacy endpoints (still present in `server/src/routes/`):
- `/api/spotify/*`, `/api/apple/*`, `/api/convert`

### POST /api/football/analyze

**Request body:**
```json
{
  "matchId": 123456
}
```

**Response:**
```json
{
  "match": { "id", "utcDate", "homeTeam", "awayTeam", "competition" },
  "winProbability": { "home": 62, "draw": 20, "away": 18 },
  "predictedScore": { "home": 2, "away": 1 },
  "insights": ["..."]
}
```
