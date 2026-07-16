const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = "https://api.themoviedb.org/3";

export const IMG = (path, size = "w500") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

// app uses short codes ("en" / "ur"); TMDB wants locale strings
export const toTmdbLang = (code) => (code === "ur" ? "ur-PK" : "en-US");

async function tmdbFetch(endpoint, params = {}, lang = "en-US") {
  if (!API_KEY) {
    throw new Error(
      "Missing TMDB API key. Add VITE_TMDB_API_KEY to your .env file (see README.md)."
    );
  }
  const url = new URL(BASE_URL + endpoint);
  url.searchParams.set("api_key", API_KEY);
  url.searchParams.set("language", lang);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  const res = await fetch(url.toString());
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.status_message || `TMDB request failed (${res.status})`);
  }
  return res.json();
}

export const getTrending = (lang) =>
  tmdbFetch("/trending/movie/week", {}, lang).then((d) => d.results);

export const getPopular = (page = 1, lang) =>
  tmdbFetch("/movie/popular", { page }, lang).then((d) => d.results);

export const getTopRated = (lang) =>
  tmdbFetch("/movie/top_rated", {}, lang).then((d) => d.results);

export const getNowPlaying = (lang) =>
  tmdbFetch("/movie/now_playing", {}, lang).then((d) => d.results);

export const getUpcoming = (lang) =>
  tmdbFetch("/movie/upcoming", {}, lang).then((d) => d.results);

export const getGenres = (lang) =>
  tmdbFetch("/genre/movie/list", {}, lang).then((d) => d.genres);

export const getByGenre = (genreId, page = 1, lang) =>
  tmdbFetch("/discover/movie", { with_genres: genreId, page, sort_by: "popularity.desc" }, lang).then(
    (d) => d.results
  );

// multiple genre ids at once, e.g. [28, 12] -> "28,12" (OR match)
export const getByGenres = (genreIds, page = 1, lang) =>
  tmdbFetch("/discover/movie", {
    with_genres: genreIds.join(","),
    page,
    sort_by: "popularity.desc",
  }, lang).then((d) => d.results);

// kid-safe discovery: Animation/Family genres, certified PG or lower, no adult content
export const getKidsMovies = (genreId = null, page = 1, lang) =>
  tmdbFetch("/discover/movie", {
    with_genres: genreId || "16,10751",
    certification_country: "US",
    "certification.lte": "PG",
    include_adult: false,
    sort_by: "popularity.desc",
    page,
  }, lang).then((d) => d.results);

export const KID_GENRES = [
  { id: 16, name: "Animation" },
  { id: 10751, name: "Family" },
  { id: 12, name: "Adventure" },
  { id: 14, name: "Fantasy" },
];

export const getMovieDetails = (id, lang) =>
  tmdbFetch(`/movie/${id}`, { append_to_response: "videos,credits" }, lang);

export const searchMovies = (query, page = 1, lang) =>
  tmdbFetch("/search/movie", { query, page }, lang).then((d) => d.results);

// picks the best YouTube trailer/teaser from a videos.results array
export function pickTrailer(videos) {
  if (!videos || !videos.results || videos.results.length === 0) return null;
  const list = videos.results.filter((v) => v.site === "YouTube");
  return (
    list.find((v) => v.type === "Trailer" && v.official) ||
    list.find((v) => v.type === "Trailer") ||
    list.find((v) => v.type === "Teaser") ||
    list[0] ||
    null
  );
}
