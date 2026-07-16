import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Search, Bell, ChevronDown, Play, Info, Plus, Check, X,
  ChevronLeft, ChevronRight, ArrowLeft, ArrowRight, Star, Loader2,
  AlertTriangle, Sparkles, Home as HomeIcon, Flame, Trophy, Clock,
  Heart, Globe, Baby
} from "lucide-react";
import {
  IMG, toTmdbLang, getTrending, getPopular, getTopRated, getNowPlaying,
  getGenres, getByGenre, getByGenres, getKidsMovies, KID_GENRES,
  getMovieDetails, searchMovies, pickTrailer
} from "./api/tmdb";

/* ---------------------------------------------------------
   Constants
--------------------------------------------------------- */
const NAV_LINKS = [
  { key: "home", label: { en: "Home", ur: "ہوم" }, icon: HomeIcon },
  { key: "browse:popular", label: { en: "Popular", ur: "مقبول" }, icon: Flame },
  { key: "browse:top_rated", label: { en: "Top Rated", ur: "ٹاپ ریٹڈ" }, icon: Trophy },
  { key: "browse:now_playing", label: { en: "New", ur: "نیا" }, icon: Clock },
  { key: "mylist", label: { en: "My List", ur: "میری فہرست" }, icon: Heart },
];

const KID_NAV_LINKS = [
  { key: "home", label: { en: "Home", ur: "ہوم" }, icon: HomeIcon },
  { key: "browse:kids", label: { en: "Cartoons", ur: "کارٹونز" }, icon: Baby },
  { key: "mylist", label: { en: "My List", ur: "میری فہرست" }, icon: Heart },
];

const PROFILE_COLORS = ["#14b8a6", "#f59e0b", "#6366f1", "#ec4899", "#22c55e", "#38bdf8"];
const PROFILES_KEY = "streamhub_profiles";
const LIST_KEY = "streamhub_my_list";
const LANG_KEY = "streamhub_lang";

const ADULT_INTEREST_GENRES = [
  { id: 28, name: "Action" }, { id: 35, name: "Comedy" }, { id: 18, name: "Drama" },
  { id: 27, name: "Horror" }, { id: 10749, name: "Romance" }, { id: 878, name: "Sci-Fi" },
  { id: 53, name: "Thriller" }, { id: 80, name: "Crime" }, { id: 12, name: "Adventure" },
  { id: 14, name: "Fantasy" }, { id: 99, name: "Documentary" }, { id: 16, name: "Animation" },
];

function loadProfiles() {
  try { const s = localStorage.getItem(PROFILES_KEY); return s ? JSON.parse(s) : []; }
  catch { return []; }
}
function saveProfiles(list) { localStorage.setItem(PROFILES_KEY, JSON.stringify(list)); }

function t(lang, en, ur) { return lang === "ur" ? ur : en; }

/* ---------------------------------------------------------
   Small components
--------------------------------------------------------- */
function Pill({ children }) {
  return <span className="border px-2 py-0.5 rounded text-xs" style={{ borderColor: "#2c3648" }}>{children}</span>;
}

function Spinner({ label }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24" style={{ color: "#7280a3" }}>
      <Loader2 size={26} className="animate-spin" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

function ErrorBox({ message }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 px-6 text-center" style={{ color: "#f59e0b" }}>
      <AlertTriangle size={26} />
      <p className="text-sm max-w-md" style={{ color: "#c7d0e0" }}>{message}</p>
    </div>
  );
}

function Poster({ item, className, style, height = 230 }) {
  const src = IMG(item.poster_path, "w500");
  if (!src) {
    return (
      <div className={className} style={{ ...style, height, background: "#1a2333", display: "flex", alignItems: "center", justifyContent: "center", color: "#3d4a63", fontSize: 11, textAlign: "center", padding: 8, borderRadius: 10 }}>
        {item.title}
      </div>
    );
  }
  return <img src={src} alt={item.title} className={className} style={{ ...style, height, objectFit: "cover", borderRadius: 10 }} loading="lazy" />;
}

function MovieTile({ item, onOpen, inList, toggleList, lang }) {
  const [hover, setHover] = useState(false);
  return (
    <div
      className="relative rounded-xl overflow-hidden cursor-pointer group transition-transform duration-200"
      style={{ transform: hover ? "translateY(-6px)" : "none" }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => onOpen(item)}
    >
      <Poster item={item} className="w-full" height={230} />
      <div
        className="absolute inset-0 rounded-xl"
        style={{ background: "linear-gradient(180deg, transparent 50%, rgba(6,9,16,0.95) 100%)", boxShadow: hover ? "0 16px 30px rgba(0,0,0,0.5)" : "none" }}
      />
      {typeof item.vote_average === "number" && item.vote_average > 0 && (
        <span className="absolute top-2 left-2 text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1" style={{ background: "rgba(6,9,16,0.75)", color: "#f59e0b" }}>
          <Star size={9} fill="#f59e0b" /> {item.vote_average.toFixed(1)}
        </span>
      )}
      <button
        onClick={(e) => { e.stopPropagation(); toggleList(item); }}
        className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center transition-opacity"
        style={{ background: "rgba(6,9,16,0.7)", opacity: hover ? 1 : 0, border: "1px solid rgba(255,255,255,0.25)" }}
      >
        {inList ? <Check size={13} color="#14b8a6" /> : <Plus size={13} color="#fff" />}
      </button>
      <div className="absolute bottom-0 left-0 right-0 p-2.5">
        <p className="text-white text-[11px] font-bold truncate">{item.title}</p>
        <p className="text-[10px]" style={{ color: "#8894ac" }}>{(item.release_date || "").slice(0, 4)}</p>
      </div>
    </div>
  );
}

function Row({ label, items, onOpen, myList, toggleList, lang }) {
  const trackRef = useRef(null);
  const scrollBy = (dir) => trackRef.current && trackRef.current.scrollBy({ left: dir * 680, behavior: "smooth" });
  if (!items || items.length === 0) return null;
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-extrabold text-base tracking-wide flex items-center gap-2" style={{ color: "#eef2f7" }}>
          <span style={{ width: 3, height: 15, background: "#14b8a6", display: "inline-block", borderRadius: 2 }} />
          {label}
        </h3>
        <div className="hidden md:flex gap-1.5">
          <button onClick={() => scrollBy(-1)} className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: "#1a2333" }}><ChevronLeft size={15} color="#8894ac" /></button>
          <button onClick={() => scrollBy(1)} className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: "#1a2333" }}><ChevronRight size={15} color="#8894ac" /></button>
        </div>
      </div>
      <div ref={trackRef} className="flex gap-3.5 overflow-x-auto pb-2" style={{ scrollbarWidth: "none" }}>
        {items.map((item) => (
          <div key={item.id} className="flex-none" style={{ width: 160 }}>
            <MovieTile item={item} onOpen={onOpen} inList={myList.some((m) => m.id === item.id)} toggleList={toggleList} lang={lang} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------
   Sidebar + Topbar (non-Netflix shell)
--------------------------------------------------------- */
function Sidebar({ page, goTo, isKid, lang }) {
  const links = isKid ? KID_NAV_LINKS : NAV_LINKS;
  return (
    <aside
      className="hidden md:flex flex-col fixed top-0 left-0 bottom-0 z-40 py-7 px-5"
      style={{ width: 220, background: "#0d1320", borderRight: "1px solid #1c2537" }}
    >
      <button onClick={() => goTo("home")} className="flex items-center gap-2 mb-10 px-1">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm" style={{ background: "linear-gradient(135deg, #14b8a6, #6366f1)", color: "#06090f" }}>S</div>
        <span className="font-extrabold text-lg tracking-tight" style={{ color: "#eef2f7" }}>StreamHub</span>
      </button>
      <nav className="flex flex-col gap-1">
        {links.map((link) => {
          const Icon = link.icon;
          const active = page === link.key;
          return (
            <button
              key={link.key}
              onClick={() => goTo(link.key)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors"
              style={{ background: active ? "#161f30" : "transparent", color: active ? "#14b8a6" : "#8894ac" }}
            >
              <Icon size={17} /> {t(lang, link.label.en, link.label.ur)}
            </button>
          );
        })}
      </nav>
      <div className="mt-auto text-[11px] px-1" style={{ color: "#3d4a63" }}>
        {t(lang, "Demo project · TMDB data", "ڈیمو پراجیکٹ · TMDB ڈیٹا")}
      </div>
    </aside>
  );
}

function Topbar({ goTo, query, setQuery, searchOpen, setSearchOpen, notifOpen, setNotifOpen, profileOpen, setProfileOpen, activeProfile, lang, setLang, page }) {
  const notifications = {
    en: ["New trailers just landed in Popular.", "Top Rated list refreshed this week.", "Your list is synced on this device."],
    ur: ["مقبول میں نئے ٹریلرز شامل ہوئے۔", "ٹاپ ریٹڈ فہرست اپ ڈیٹ ہوئی۔", "آپ کی فہرست اس ڈیوائس پر محفوظ ہے۔"],
  };
  return (
    <header className="fixed top-0 right-0 left-0 md:left-[220px] z-30 flex items-center justify-between px-5 md:px-9 py-4" style={{ background: "rgba(11,15,26,0.85)", backdropFilter: "blur(8px)", borderBottom: "1px solid #1c2537" }}>
      <div className="md:hidden font-extrabold" style={{ color: "#14b8a6" }}>StreamHub</div>
      <div className="flex-1 max-w-md hidden md:block">
        {searchOpen ? (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg" style={{ background: "#141b2b", border: "1px solid #263042" }}>
            <Search size={15} color="#5b6b82" />
            <input
              autoFocus
              value={query}
              onChange={(e) => { setQuery(e.target.value); goTo("search"); }}
              onBlur={() => { if (!query) setSearchOpen(false); }}
              placeholder={t(lang, "Search movies...", "فلمیں تلاش کریں...")}
              className="bg-transparent outline-none text-sm flex-1"
              style={{ color: "#eef2f7" }}
            />
            {query && <button onClick={() => setQuery("")}><X size={14} color="#5b6b82" /></button>}
          </div>
        ) : (
          <button onClick={() => { setSearchOpen(true); goTo("search"); }} className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm" style={{ background: "#141b2b", color: "#5b6b82", border: "1px solid #263042" }}>
            <Search size={15} /> {t(lang, "Search movies...", "فلمیں تلاش کریں...")}
          </button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => setLang(lang === "en" ? "ur" : "en")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold"
          style={{ background: "#141b2b", color: "#14b8a6", border: "1px solid #263042" }}
        >
          <Globe size={13} /> {lang === "en" ? "EN" : "اردو"}
        </button>

        <div className="relative">
          <button onClick={() => { setNotifOpen((o) => !o); setProfileOpen(false); }} className="w-9 h-9 rounded-full flex items-center justify-center relative" style={{ background: "#141b2b" }}>
            <Bell size={16} color="#8894ac" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full" style={{ background: "#14b8a6" }} />
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-11 w-72 rounded-xl overflow-hidden shadow-2xl" style={{ background: "#141b2b", border: "1px solid #263042" }}>
              {notifications[lang].map((n, i) => (
                <div key={i} className="px-4 py-3 text-sm border-b" style={{ borderColor: "#1c2537", color: "#c7d0e0" }}>{n}</div>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button onClick={() => { setProfileOpen((o) => !o); setNotifOpen(false); }} className="flex items-center gap-1.5">
            <div className="w-9 h-9 rounded-full flex items-center justify-center font-extrabold text-sm" style={{ background: activeProfile.color, color: "#06090f" }}>
              {activeProfile.name[0]}
            </div>
            <ChevronDown size={13} color="#5b6b82" />
          </button>
          {profileOpen && (
            <div className="absolute right-0 top-11 w-44 rounded-xl overflow-hidden shadow-2xl" style={{ background: "#141b2b", border: "1px solid #263042" }}>
              <button onClick={() => goTo("profiles")} className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/5" style={{ color: "#c7d0e0" }}>
                {t(lang, "Switch Profile", "پروفائل تبدیل کریں")}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function MobileNav({ page, goTo, isKid, lang }) {
  const links = isKid ? KID_NAV_LINKS : NAV_LINKS;
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex justify-around py-2.5" style={{ background: "#0d1320", borderTop: "1px solid #1c2537" }}>
      {links.map((link) => {
        const Icon = link.icon;
        const active = page === link.key;
        return (
          <button key={link.key} onClick={() => goTo(link.key)} className="flex flex-col items-center gap-1 px-2">
            <Icon size={18} color={active ? "#14b8a6" : "#5b6b82"} />
            <span className="text-[9px]" style={{ color: active ? "#14b8a6" : "#5b6b82" }}>{t(lang, link.label.en, link.label.ur)}</span>
          </button>
        );
      })}
    </nav>
  );
}

/* ---------------------------------------------------------
   Profiles + Onboarding
--------------------------------------------------------- */
function ProfilesPage({ profiles, onSelect, onAddNew }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6" style={{ background: "#0b0f1a" }}>
      <h1 className="text-2xl font-bold mb-10" style={{ color: "#eef2f7" }}>Who's watching?</h1>
      <div className="flex gap-7 flex-wrap justify-center">
        {profiles.map((p) => (
          <button key={p.id} onClick={() => onSelect(p)} className="flex flex-col items-center gap-3 group">
            <div className="w-24 h-24 rounded-2xl flex items-center justify-center text-3xl font-black transition-transform group-hover:scale-105 relative" style={{ background: p.color, color: "#06090f" }}>
              {p.name[0]}
              {p.isKid && <span className="absolute -bottom-2 text-[9px] font-extrabold px-2 py-0.5 rounded-full" style={{ background: "#0b0f1a", color: "#f59e0b", border: "1px solid #f59e0b" }}>KIDS</span>}
            </div>
            <span className="text-sm" style={{ color: "#8894ac" }}>{p.name}</span>
          </button>
        ))}
        <button onClick={onAddNew} className="flex flex-col items-center gap-3 justify-center">
          <div className="w-24 h-24 rounded-2xl flex items-center justify-center text-2xl font-black border-2 transition-transform hover:scale-105" style={{ borderColor: "#263042", color: "#5b6b82" }}>+</div>
          <span className="text-sm" style={{ color: "#8894ac" }}>Add Profile</span>
        </button>
      </div>
    </div>
  );
}

function OnboardingPage({ onComplete, onCancel }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [selectedGenres, setSelectedGenres] = useState([]);
  const ageNum = parseInt(age, 10);
  const isKid = !isNaN(ageNum) && ageNum < 18;

  const toggleGenre = (id) => setSelectedGenres((p) => (p.includes(id) ? p.filter((g) => g !== id) : [...p, id]));

  const finish = () => onComplete({
    id: `${Date.now()}`,
    name: name.trim() || "Profile",
    color: PROFILE_COLORS[Math.floor(Math.random() * PROFILE_COLORS.length)],
    age: ageNum,
    isKid,
    genres: isKid ? [] : selectedGenres,
  });

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6" style={{ background: "#0b0f1a" }}>
      <div className="w-full max-w-md">
        {step === 1 && (
          <>
            <h1 className="text-2xl font-bold mb-2" style={{ color: "#eef2f7" }}>Create a profile</h1>
            <p className="text-sm mb-8" style={{ color: "#7280a3" }}>We tailor content based on age — kids get cartoons, adults pick their interests.</p>
            <label className="text-xs font-semibold uppercase tracking-wide mb-2 block" style={{ color: "#8894ac" }}>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Alisha" className="w-full px-4 py-3 rounded-lg mb-5 outline-none text-sm" style={{ background: "#141b2b", border: "1px solid #263042", color: "#eef2f7" }} />
            <label className="text-xs font-semibold uppercase tracking-wide mb-2 block" style={{ color: "#8894ac" }}>Age</label>
            <input value={age} onChange={(e) => setAge(e.target.value.replace(/[^0-9]/g, ""))} placeholder="e.g. 21" inputMode="numeric" className="w-full px-4 py-3 rounded-lg mb-8 outline-none text-sm" style={{ background: "#141b2b", border: "1px solid #263042", color: "#eef2f7" }} />
            <div className="flex gap-3">
              <button onClick={onCancel} className="px-5 py-2.5 rounded-lg text-sm font-semibold" style={{ background: "transparent", color: "#8894ac", border: "1px solid #263042" }}>Cancel</button>
              <button
                onClick={() => (name.trim() && age !== "" ? (isKid ? finish() : setStep(2)) : null)}
                disabled={!name.trim() || age === ""}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold"
                style={{ background: name.trim() && age !== "" ? "#14b8a6" : "#1c2537", color: name.trim() && age !== "" ? "#06090f" : "#5b6b82" }}
              >
                {isKid ? "Create Kids Profile" : "Next"} <ArrowRight size={15} />
              </button>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <h1 className="text-2xl font-bold mb-2 flex items-center gap-2" style={{ color: "#eef2f7" }}><Sparkles size={19} color="#f59e0b" /> What do you like?</h1>
            <p className="text-sm mb-6" style={{ color: "#7280a3" }}>Pick a few genres — your home page will be built around these.</p>
            <div className="flex flex-wrap gap-2 mb-8">
              {ADULT_INTEREST_GENRES.map((g) => (
                <button key={g.id} onClick={() => toggleGenre(g.id)} className="text-sm font-semibold px-4 py-2 rounded-full transition-colors" style={{ background: selectedGenres.includes(g.id) ? "#14b8a6" : "#141b2b", color: selectedGenres.includes(g.id) ? "#06090f" : "#c7d0e0", border: "1px solid " + (selectedGenres.includes(g.id) ? "#14b8a6" : "#263042") }}>
                  {g.name}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="px-5 py-2.5 rounded-lg text-sm font-semibold" style={{ background: "transparent", color: "#8894ac", border: "1px solid #263042" }}>Back</button>
              <button onClick={finish} className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold" style={{ background: "#14b8a6", color: "#06090f" }}>
                Finish <Check size={15} />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ApiKeyNotice() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center" style={{ background: "#0b0f1a" }}>
      <AlertTriangle size={30} color="#f59e0b" className="mb-4" />
      <h1 className="text-xl font-bold mb-3" style={{ color: "#eef2f7" }}>TMDB API key missing</h1>
      <p className="max-w-md text-sm mb-4" style={{ color: "#8894ac" }}>Create a <code>.env</code> file in the project root with:</p>
      <pre className="text-xs px-4 py-3 rounded-lg mb-4" style={{ background: "#141b2b", color: "#14b8a6" }}>VITE_TMDB_API_KEY=your_key_here</pre>
      <p className="text-sm" style={{ color: "#5b6b82" }}>Get a free key at themoviedb.org → Settings → API. See README.md.</p>
    </div>
  );
}

/* ---------------------------------------------------------
   Home
--------------------------------------------------------- */
function HomePage({ openDetails, myList, toggleList, activeProfile, lang }) {
  const [hero, setHero] = useState(null);
  const [rows, setRows] = useState({});
  const [status, setStatus] = useState("loading");
  const tmdbLang = toTmdbLang(lang);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setStatus("loading");
      try {
        if (activeProfile.isKid) {
          const [cartoons, family, adventure] = await Promise.all([
            getKidsMovies(16, 1, tmdbLang), getKidsMovies(10751, 1, tmdbLang), getKidsMovies(12, 1, tmdbLang),
          ]);
          if (cancelled) return;
          setHero(cartoons[0] || family[0]);
          setRows({
            [t(lang, "Cartoons For You", "آپ کے لیے کارٹونز")]: cartoons.slice(0, 12),
            [t(lang, "Family Movies", "فیملی فلمیں")]: family.slice(0, 12),
            [t(lang, "Kid-Friendly Adventures", "بچوں کے لیے ایڈونچرز")]: adventure.slice(0, 12),
          });
          setStatus("ready");
          return;
        }

        const [trending, popular, topRated, nowPlaying, picked] = await Promise.all([
          getTrending(tmdbLang), getPopular(1, tmdbLang), getTopRated(tmdbLang), getNowPlaying(tmdbLang),
          activeProfile.genres?.length > 0 ? getByGenres(activeProfile.genres, 1, tmdbLang) : Promise.resolve([]),
        ]);
        if (cancelled) return;
        setHero(trending[0]);
        const rowData = {};
        if (picked.length > 0) rowData[t(lang, "Picked For You", "آپ کے لیے منتخب")] = picked.slice(0, 12);
        rowData[t(lang, "Trending This Week", "اس ہفتے مقبول")] = trending.slice(0, 12);
        rowData[t(lang, "Popular", "مقبول")] = popular.slice(0, 12);
        rowData[t(lang, "Top Rated", "ٹاپ ریٹڈ")] = topRated.slice(0, 12);
        rowData[t(lang, "New Releases", "نئی ریلیز")] = nowPlaying.slice(0, 12);
        setRows(rowData);
        setStatus("ready");
      } catch (err) {
        if (!cancelled) setStatus(err.message);
      }
    })();
    return () => { cancelled = true; };
  }, [activeProfile, lang]);

  if (status === "loading") return <Spinner label={t(lang, "Fetching movies...", "فلمیں لوڈ ہو رہی ہیں...")} />;
  if (status !== "ready") return <ErrorBox message={status} />;

  return (
    <>
      {hero && (
        <div className="rounded-2xl overflow-hidden relative mb-9" style={{ height: 380 }}>
          <div className="absolute inset-0" style={{ backgroundImage: `url(${IMG(hero.backdrop_path, "original")})`, backgroundSize: "cover", backgroundPosition: "center top" }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(11,15,26,0.96) 15%, rgba(11,15,26,0.6) 55%, rgba(11,15,26,0.15) 100%)" }} />
          <div className="relative z-10 h-full flex flex-col justify-end p-8 max-w-lg">
            <div className="flex items-center gap-2 text-xs font-extrabold tracking-widest uppercase mb-3" style={{ color: "#14b8a6" }}>
              <Sparkles size={13} /> {t(lang, "Trending Now", "اس وقت مقبول")}
            </div>
            <h1 className="font-black leading-tight mb-3" style={{ fontSize: 34, color: "#eef2f7" }}>{hero.title}</h1>
            <div className="flex items-center gap-3 text-sm mb-3" style={{ color: "#8894ac" }}>
              <Pill>{(hero.release_date || "").slice(0, 4)}</Pill>
              <span className="flex items-center gap-1"><Star size={13} fill="#f59e0b" color="#f59e0b" /> {hero.vote_average?.toFixed(1)}</span>
            </div>
            <p className="text-sm leading-relaxed mb-5 line-clamp-3" style={{ color: "#a7b1c5" }}>{hero.overview}</p>
            <div className="flex gap-3">
              <button onClick={() => openDetails(hero)} className="flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm" style={{ background: "#14b8a6", color: "#06090f" }}>
                <Play size={15} fill="#06090f" /> {t(lang, "Play Trailer", "ٹریلر دیکھیں")}
              </button>
              <button onClick={() => toggleList(hero)} className="flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm" style={{ background: "rgba(255,255,255,0.1)", color: "#eef2f7" }}>
                {myList.some((m) => m.id === hero.id) ? <Check size={15} /> : <Plus size={15} />} {t(lang, "My List", "میری فہرست")}
              </button>
            </div>
          </div>
        </div>
      )}
      {Object.entries(rows).map(([label, items]) => (
        <Row key={label} label={label} items={items} onOpen={openDetails} myList={myList} toggleList={toggleList} lang={lang} />
      ))}
    </>
  );
}

/* ---------------------------------------------------------
   Browse
--------------------------------------------------------- */
function BrowsePage({ mode, title, openDetails, myList, toggleList, activeProfile, lang }) {
  const [genres, setGenres] = useState([]);
  const [genreFilter, setGenreFilter] = useState(null);
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading");
  const tmdbLang = toTmdbLang(lang);
  const isKid = activeProfile.isKid;

  useEffect(() => {
    if (isKid) { setGenres(KID_GENRES); return; }
    getGenres(tmdbLang).then(setGenres).catch(() => {});
  }, [tmdbLang, isKid]);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    const loader = isKid
      ? getKidsMovies(genreFilter, 1, tmdbLang)
      : genreFilter
      ? getByGenre(genreFilter, 1, tmdbLang)
      : mode === "popular" ? getPopular(1, tmdbLang)
      : mode === "top_rated" ? getTopRated(tmdbLang)
      : getNowPlaying(tmdbLang);

    loader
      .then((res) => { if (!cancelled) { setItems(res); setStatus("ready"); } })
      .catch((err) => { if (!cancelled) setStatus(err.message); });
    return () => { cancelled = true; };
  }, [mode, genreFilter, tmdbLang, isKid]);

  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-5" style={{ color: "#eef2f7" }}>{title}</h1>
      <div className="flex gap-2 mb-8 flex-wrap">
        {!isKid && (
          <button onClick={() => setGenreFilter(null)} className="text-xs font-bold px-3.5 py-1.5 rounded-full" style={{ background: !genreFilter ? "#14b8a6" : "#141b2b", color: !genreFilter ? "#06090f" : "#c7d0e0" }}>
            {t(lang, "All", "تمام")}
          </button>
        )}
        {genres.map((g) => (
          <button key={g.id} onClick={() => setGenreFilter(g.id)} className="text-xs font-bold px-3.5 py-1.5 rounded-full" style={{ background: genreFilter === g.id ? "#14b8a6" : "#141b2b", color: genreFilter === g.id ? "#06090f" : "#c7d0e0" }}>
            {g.name}
          </button>
        ))}
      </div>
      {status === "loading" && <Spinner label={t(lang, "Fetching movies...", "فلمیں لوڈ ہو رہی ہیں...")} />}
      {status !== "loading" && status !== "ready" && <ErrorBox message={status} />}
      {status === "ready" && (
        <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))" }}>
          {items.map((item) => (
            <MovieTile key={item.id} item={item} onOpen={openDetails} inList={myList.some((m) => m.id === item.id)} toggleList={toggleList} lang={lang} />
          ))}
          {items.length === 0 && <p style={{ color: "#5b6b82" }}>{t(lang, "Nothing here yet.", "ابھی کچھ نہیں ملا۔")}</p>}
        </div>
      )}
    </div>
  );
}

function SearchPage({ query, openDetails, myList, toggleList, lang }) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("idle");
  const tmdbLang = toTmdbLang(lang);

  useEffect(() => {
    if (!query.trim()) { setItems([]); setStatus("idle"); return; }
    let cancelled = false;
    setStatus("loading");
    const timer = setTimeout(() => {
      searchMovies(query, 1, tmdbLang)
        .then((res) => { if (!cancelled) { setItems(res); setStatus("ready"); } })
        .catch((err) => { if (!cancelled) setStatus(err.message); });
    }, 350);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query, tmdbLang]);

  return (
    <div>
      <h1 className="text-lg font-bold mb-5" style={{ color: "#8894ac" }}>
        {status === "idle" ? t(lang, "Start typing to search", "تلاش کے لیے ٹائپ کریں") : status === "loading" ? t(lang, "Searching...", "تلاش ہو رہی ہے...") : items.length ? t(lang, `Results for "${query}"`, `"${query}" کے نتائج`) : t(lang, `No results for "${query}"`, `"${query}" کے لیے کوئی نتیجہ نہیں`)}
      </h1>
      {status !== "idle" && status !== "loading" && status !== "ready" && <ErrorBox message={status} />}
      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))" }}>
        {items.map((item) => (
          <MovieTile key={item.id} item={item} onOpen={openDetails} inList={myList.some((m) => m.id === item.id)} toggleList={toggleList} lang={lang} />
        ))}
      </div>
    </div>
  );
}

function MyListPage({ myList, openDetails, toggleList, lang }) {
  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-6" style={{ color: "#eef2f7" }}>{t(lang, "My List", "میری فہرست")}</h1>
      {myList.length === 0 ? (
        <p style={{ color: "#5b6b82" }}>{t(lang, "Nothing added yet — tap the + on any title.", "ابھی کچھ شامل نہیں — کسی بھی فلم پر + دبائیں۔")}</p>
      ) : (
        <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))" }}>
          {myList.map((item) => (
            <MovieTile key={item.id} item={item} onOpen={openDetails} inList={true} toggleList={toggleList} lang={lang} />
          ))}
        </div>
      )}
    </div>
  );
}

function DetailsPage({ item, goBack, myList, toggleList, openDetails, lang }) {
  const [details, setDetails] = useState(null);
  const [related, setRelated] = useState([]);
  const [status, setStatus] = useState("loading");
  const [playing, setPlaying] = useState(false);
  const tmdbLang = toTmdbLang(lang);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setPlaying(false);
    getMovieDetails(item.id, tmdbLang)
      .then((d) => { if (!cancelled) { setDetails(d); setStatus("ready"); } })
      .catch((err) => { if (!cancelled) setStatus(err.message); });
    if (item.genre_ids?.[0]) {
      getByGenre(item.genre_ids[0], 1, tmdbLang).then((res) => {
        if (!cancelled) setRelated(res.filter((r) => r.id !== item.id).slice(0, 10));
      }).catch(() => {});
    }
    return () => { cancelled = true; };
  }, [item.id, tmdbLang]);

  const trailer = details ? pickTrailer(details.videos) : null;

  return (
    <div>
      <div className="relative rounded-2xl overflow-hidden mb-8" style={{ height: 420 }}>
        {playing && trailer ? (
          <iframe title="Trailer" src={`https://www.youtube.com/embed/${trailer.key}?autoplay=1`} className="w-full h-full" frameBorder="0" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        ) : (
          <div className="w-full h-full" style={{ backgroundImage: `url(${IMG(item.backdrop_path, "original") || IMG(item.poster_path, "original")})`, backgroundSize: "cover", backgroundPosition: "center top" }} />
        )}
        {!playing && <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,15,26,0.3) 0%, rgba(11,15,26,0.5) 55%, #0b0f1a 100%)" }} />}
        <button onClick={goBack} className="absolute top-5 left-5 z-10 flex items-center gap-2 text-sm font-semibold px-3 py-2 rounded-lg" style={{ background: "rgba(11,15,26,0.7)", color: "#eef2f7" }}>
          <ArrowLeft size={15} /> {t(lang, "Back", "واپس")}
        </button>
        {!playing && (
          <div className="absolute bottom-0 left-0 right-0 p-8 z-10 max-w-lg">
            <h1 className="font-black leading-tight mb-3" style={{ fontSize: 30, color: "#eef2f7" }}>{item.title}</h1>
            <div className="flex items-center gap-3 text-sm mb-4" style={{ color: "#8894ac" }}>
              <span className="flex items-center gap-1" style={{ color: "#22c55e" }}><Star size={13} fill="#22c55e" /> {item.vote_average?.toFixed(1)}</span>
              <Pill>{(item.release_date || "").slice(0, 4)}</Pill>
            </div>
            <div className="flex gap-3">
              <button onClick={() => trailer && setPlaying(true)} disabled={!trailer} className="flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm" style={{ background: trailer ? "#14b8a6" : "#1c2537", color: trailer ? "#06090f" : "#5b6b82" }}>
                <Play size={15} fill={trailer ? "#06090f" : "#5b6b82"} /> {trailer ? t(lang, "Play Trailer", "ٹریلر دیکھیں") : t(lang, "No trailer available", "ٹریلر دستیاب نہیں")}
              </button>
              <button onClick={() => toggleList(item)} className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.1)" }}>
                {myList.some((m) => m.id === item.id) ? <Check size={17} color="#eef2f7" /> : <Plus size={17} color="#eef2f7" />}
              </button>
            </div>
          </div>
        )}
      </div>

      {status === "loading" && <Spinner label={t(lang, "Loading details...", "تفصیلات لوڈ ہو رہی ہیں...")} />}
      {status !== "loading" && status !== "ready" && <ErrorBox message={status} />}
      {status === "ready" && details && (
        <div className="grid md:grid-cols-3 gap-8 mb-10">
          <div className="md:col-span-2">
            <p className="text-sm leading-relaxed mb-4" style={{ color: "#c7d0e0" }}>{details.overview || t(lang, "No overview available.", "کوئی تفصیل دستیاب نہیں۔")}</p>
          </div>
          <div className="text-sm" style={{ color: "#8894ac" }}>
            {details.credits?.cast?.length > 0 && <p className="mb-2"><span style={{ color: "#5b6b82" }}>{t(lang, "Cast: ", "اداکار: ")}</span>{details.credits.cast.slice(0, 4).map((c) => c.name).join(", ")}</p>}
            {details.genres?.length > 0 && <p className="mb-2"><span style={{ color: "#5b6b82" }}>{t(lang, "Genre: ", "صنف: ")}</span>{details.genres.map((g) => g.name).join(", ")}</p>}
            {details.runtime > 0 && <p><span style={{ color: "#5b6b82" }}>{t(lang, "Runtime: ", "دورانیہ: ")}</span>{details.runtime} min</p>}
          </div>
        </div>
      )}
      {related.length > 0 && <Row label={t(lang, "More Like This", "اس جیسی مزید")} items={related} onOpen={openDetails} myList={myList} toggleList={toggleList} lang={lang} />}
    </div>
  );
}

/* ---------------------------------------------------------
   App shell
--------------------------------------------------------- */
export default function StreamHub() {
  const [profiles, setProfiles] = useState(() => loadProfiles());
  const [activeProfile, setActiveProfile] = useState(null);
  const [page, setPage] = useState("home");
  const [prevPage, setPrevPage] = useState("home");
  const [selectedItem, setSelectedItem] = useState(null);
  const [myList, setMyList] = useState(() => {
    try { const s = localStorage.getItem(LIST_KEY); return s ? JSON.parse(s) : []; } catch { return []; }
  });
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [lang, setLangState] = useState(() => localStorage.getItem(LANG_KEY) || "en");

  const setLang = (l) => { setLangState(l); localStorage.setItem(LANG_KEY, l); };

  useEffect(() => { localStorage.setItem(LIST_KEY, JSON.stringify(myList)); }, [myList]);

  const toggleList = useCallback((item) => {
    setMyList((list) => (list.some((m) => m.id === item.id) ? list.filter((m) => m.id !== item.id) : [...list, item]));
  }, []);

  const goTo = (key) => {
    setNotifOpen(false); setProfileOpen(false);
    if (key === "profiles") { setActiveProfile(null); setPage("profiles"); return; }
    setPage(key);
    if (key !== "search") setSearchOpen(false);
  };

  const openDetails = (item) => { setPrevPage(page); setSelectedItem(item); setPage("details"); window.scrollTo(0, 0); };
  const goBack = () => { setPage(prevPage === "details" ? "home" : prevPage); window.scrollTo(0, 0); };

  const handleAddProfile = (profile) => {
    const updated = [...profiles, profile];
    setProfiles(updated); saveProfiles(updated);
    setActiveProfile(profile); setPage("home");
  };

  if (!import.meta.env.VITE_TMDB_API_KEY) return <ApiKeyNotice />;

  if (page === "onboarding") {
    return <OnboardingPage onComplete={handleAddProfile} onCancel={() => setPage("profiles")} />;
  }

  if (!activeProfile) {
    return <ProfilesPage profiles={profiles} onSelect={(p) => { setActiveProfile(p); setPage("home"); }} onAddNew={() => setPage("onboarding")} />;
  }

  const isKid = activeProfile.isKid;

  return (
    <div className="min-h-screen w-full" style={{ background: "#0b0f1a", color: "#eef2f7", fontFamily: lang === "ur" ? "'Noto Nastaliq Urdu', 'Segoe UI', sans-serif" : "Segoe UI, Helvetica Neue, Arial, sans-serif" }}>
      <Sidebar page={page} goTo={goTo} isKid={isKid} lang={lang} />
      <Topbar
        goTo={goTo} query={query} setQuery={setQuery} searchOpen={searchOpen} setSearchOpen={setSearchOpen}
        notifOpen={notifOpen} setNotifOpen={setNotifOpen} profileOpen={profileOpen} setProfileOpen={setProfileOpen}
        activeProfile={activeProfile} lang={lang} setLang={setLang} page={page}
      />

      <main className="md:ml-[220px] pt-24 px-5 md:px-9 pb-24 md:pb-12">
        {page === "home" && <HomePage openDetails={openDetails} myList={myList} toggleList={toggleList} activeProfile={activeProfile} lang={lang} />}
        {page === "browse:popular" && <BrowsePage mode="popular" title={t(lang, "Popular Movies", "مقبول فلمیں")} openDetails={openDetails} myList={myList} toggleList={toggleList} activeProfile={activeProfile} lang={lang} />}
        {page === "browse:top_rated" && <BrowsePage mode="top_rated" title={t(lang, "Top Rated", "ٹاپ ریٹڈ")} openDetails={openDetails} myList={myList} toggleList={toggleList} activeProfile={activeProfile} lang={lang} />}
        {page === "browse:now_playing" && <BrowsePage mode="now_playing" title={t(lang, "New & Popular", "نئی اور مقبول")} openDetails={openDetails} myList={myList} toggleList={toggleList} activeProfile={activeProfile} lang={lang} />}
        {page === "browse:kids" && <BrowsePage mode="kids" title={t(lang, "Cartoons & Family", "کارٹونز اور فیملی")} openDetails={openDetails} myList={myList} toggleList={toggleList} activeProfile={activeProfile} lang={lang} />}
        {page === "mylist" && <MyListPage myList={myList} openDetails={openDetails} toggleList={toggleList} lang={lang} />}
        {page === "search" && <SearchPage query={query} openDetails={openDetails} myList={myList} toggleList={toggleList} lang={lang} />}
        {page === "details" && selectedItem && <DetailsPage item={selectedItem} goBack={goBack} myList={myList} toggleList={toggleList} openDetails={openDetails} lang={lang} />}

        <footer className="mt-10 pt-8 text-xs" style={{ color: "#3d4a63", borderTop: "1px solid #1c2537" }}>
          {t(lang, "StreamHub — demo UI for portfolio purposes. Not affiliated with any streaming service. Movie data and trailers provided by TMDB.", "StreamHub — پورٹ فولیو کے لیے ڈیمو۔ کسی سٹریمنگ سروس سے وابستہ نہیں۔ ڈیٹا اور ٹریلرز TMDB سے۔")}
        </footer>
      </main>

      <MobileNav page={page} goTo={goTo} isKid={isKid} lang={lang} />
    </div>
  );
}
