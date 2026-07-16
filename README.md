# StreamHub

A streaming-platform UI built with React + Vite + Tailwind CSS. Pulls **real
movies, posters, and trailers** live from The Movie Database (TMDB) — nothing
is hardcoded.

**Design note:** the interface uses a sidebar + navy/teal theme, deliberately
different from Netflix's top-nav/red-black layout, so it reads as an original
design rather than a copy.

## Features

- **Profile onboarding**: creating a profile asks for name + age.
  - Under 18 → automatically becomes a **Kids profile** (cartoons, family
    movies, PG-and-under content only, simplified nav).
  - 18+ → you pick genres you like, and the Home page gets a **"Picked For
    You"** row built from those genres.
- **Multiple profiles**, saved locally (like "Who's watching?").
- **English / Urdu toggle** (top right, globe icon) — movie titles and
  overviews load in the selected language via TMDB's translation data (not
  every title has an Urdu translation; TMDB falls back to English when one
  isn't available).
- Trailers play as embedded YouTube videos pulled from TMDB.
- My List, search, genre browsing — all backed by live TMDB data.

> Demo project for portfolio purposes only. Not affiliated with any streaming
> service. Movie data and trailers are provided by TMDB; this product uses
> the TMDB API but is not endorsed or certified by TMDB. **This app only
> plays trailers — it does not stream full movies**, since doing so without
> studio licensing isn't legal.

## 1. Get a free TMDB API key

1. Go to https://www.themoviedb.org/ and create a free account.
2. Go to **Settings → API** (https://www.themoviedb.org/settings/api).
3. Request an API key (choose "Developer", fill the short form).
4. Copy the **API Key (v3 auth)** value.

## 2. Configure the project

Copy `.env.example` to `.env` in the project root, then paste your key:

VITE_TMDB_API_KEY=848f65833a0939ac7d923afccaed1150

````

## 3. Run it locally

```bash
npm install
npm run dev
````

Open the URL Vite prints (usually http://localhost:5173).

## 4. Build for production

```bash
npm run build
npm run preview
```

## Project structure

```
streamhub-react/
├── .env.example
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── src/
    ├── main.jsx          # React entry point
    ├── StreamHub.jsx     # all pages, components, routing state
    ├── index.css         # Tailwind entry
    └── api/
        └── tmdb.js        # TMDB API helper functions (with language support)
```

## Notes

- Profiles and "My List" are saved to the browser's localStorage.
- Colors: teal `#14b8a6` accent, navy `#0b0f1a` background, amber `#f59e0b`
  for ratings — change these in `StreamHub.jsx` to re-theme.
