import {
  SECTIONS, AGE_NORMS, AGE_GROUP_NAMES, QUIZ, PROFILES, GAMES, FOCUS_SECTIONS, START_TEST, RETEST_DAYS,
  pickProfile, startLevel,
} from "./data.js";
import { PLAYERS, LEVEL_NAMES, MAX_LEVEL } from "./games.js";
import { mountGrowth } from "./growth.js";

// v2: gra tylko dla umysłu. Postępy z wersji „ciało + umysł” (v1) nie są przenoszone.
const STORAGE_KEY = "neuromove.v2";
const POINTS_SHORT = 5;
const POINTS_GAME = 10;
const POINTS_LEVEL_BONUS = 2; // dodatkowe punkty za każdy wyższy poziom gry
const POINTS_PER_PLAYER_LEVEL = 100;
// Wynik gry: 100 (łatwy, 1 gwiazdka) … 1500 (legendarny, 3 gwiazdki).
// Punkty rozwoju sekcji = suma wyników jej gier / 10, więc trudniejsze poziomy dają szybszy rozwój.
const XP_DIV = 10;

const app = document.getElementById("app");

// ---------- Stan ----------

function defaultState() {
  return {
    answers: null,
    profile: null,
    settings: { fontScale: 1, contrast: false, theme: "auto" }, // theme: "light" | "dark" | "auto" (jak w telefonie)
    points: 0,
    history: {}, // "RRRR-MM-DD": { points, plays: liczba gier, workout: [gameId ukończone w treningu dnia] }
    gameLevel: {}, // poziom trudności każdej gry: 1 (Łatwy) – 5 (Legendarny)
    xp: {}, // punkty rozwoju każdej sekcji (rosną bez limitu)
    secPlays: {}, // liczba gier w każdej sekcji
    rating: {}, // wynik każdej gry (100–900), średnia ważona ostatnich rozgrywek
    best: {}, // rekord każdej gry
    param: {}, // płynna trudność gier, które ją mają (np. czas pokazu w Błysku, ms)
    lastPlayed: {}, // "RRRR-MM-DD" ostatniej gry w każdą grę
    test: null, // test startowy / przegląd: { date, games: [gameId], done: [gameId], finished: bool }
    stats: { played: 0, perfect: 0, records: 0 },
    today: null, // { date, games: [gameId], short: bool }
    growth: null, // zakładka „Rozwój” (patrz js/growth.js)
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const saved = JSON.parse(raw);
    const base = defaultState();
    const merged = {
      ...base,
      ...saved,
      settings: { ...base.settings, ...saved.settings },
      stats: { ...base.stats, ...saved.stats },
    };
    if (!saved.xp) migrateXp(merged);
    return merged;
  } catch {
    return defaultState();
  }
}

// Starsze zapisy nie miały punktów rozwoju: szacujemy je z wyników gier (ok. 3 rozegrane gry na każdą grę z wynikiem).
function migrateXp(st) {
  for (const [gid, rating] of Object.entries(st.rating ?? {})) {
    const sec = GAMES[gid]?.section;
    if (!sec) continue;
    st.xp[sec] = (st.xp[sec] ?? 0) + Math.round((rating / XP_DIV) * 3);
    st.secPlays[sec] = (st.secPlays[sec] ?? 0) + 3;
  }
}

let state = loadState();
let quizStep = 0;
let quizAnswers = {};
let view = state.profile ? "dashboard" : "welcome";
let currentGame = null; // { gameId, level, short, mode: "workout" | "test" | "free" }
let lastResult = null;
let gameCleanup = null;

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ---------- Pomocnicze ----------

function dateKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

function seededRandom(seedText) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

const focusSection = () => FOCUS_SECTIONS[state.answers?.focus] ?? "pamiec";
const ageGroup = () => state.answers?.age ?? 1;
const norm = (sec) => AGE_NORMS[ageGroup()][sec];

function gameLevel(gameId) {
  return state.gameLevel[gameId] ?? startLevel(state.answers);
}

// Gry z płynną trudnością pokazują swój parametr zamiast poziomu.
function levelLabel(gameId) {
  if (gameId === "flash") return state.param.flash ? `pokaz ${state.param.flash} ms` : "nowa gra";
  return LEVEL_NAMES[gameLevel(gameId) - 1];
}

function gamePoints(level, short) {
  return short ? POINTS_SHORT : POINTS_GAME + (level - 1) * POINTS_LEVEL_BONUS;
}

function playScore(level, stars, short) {
  return short ? stars * 100 : ((level - 1) * 3 + stars) * 100;
}

// Wynik sekcji = średnia wyników gier z tej sekcji (tylko gier już rozegranych).
function sectionScore(sec) {
  const scores = Object.keys(GAMES)
    .filter((g) => GAMES[g].section === sec && state.rating[g])
    .map((g) => state.rating[g]);
  return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
}

function brainScore() {
  const scores = Object.keys(SECTIONS).map(sectionScore).filter(Boolean);
  return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
}

// Poziom rozwoju sekcji z punktów rozwoju: poziom n wymaga 20 · (n − 1)^1,5 pkt.
// Poziom 10 ≈ 540 pkt, 30 ≈ 3 100 pkt, 100 ≈ 19 700 pkt — bez górnej granicy.
const levelFromXp = (xp) => (Math.max(0, xp) / 20) ** (2 / 3) + 1; // ułamkowy, do wykresu
const xpForLevel = (n) => Math.ceil(20 * (n - 1) ** 1.5);
const sectionXp = (sec) => state.xp[sec] ?? 0;
const sectionLevel = (sec) => Math.floor(levelFromXp(sectionXp(sec)));
// Średnia dla wieku: tyle punktów rozwoju miałaby przeciętna osoba po tylu samych grach w tej sekcji.
const normXp = (sec) => ((state.secPlays[sec] ?? 0) * norm(sec)) / XP_DIV;
const mindLevel = () => Object.keys(SECTIONS).reduce((sum, sec) => sum + sectionLevel(sec), 0);

// Skala wykresu rośnie z rozwojem: 5, 10, 15, 20, 30 … 100, 150, 200 … 1000 …
function niceScale(v) {
  const steps = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 120, 150, 200, 250, 300, 400, 500, 600, 800, 1000];
  const need = v * 1.12;
  return steps.find((x) => x >= need) ?? Math.ceil(need / 500) * 500;
}

// Wynik względem średniej dla wieku (dodatni = lepiej niż przeciętnie w tej grupie wiekowej).
// Sekcja bez gry liczy się jako „na poziomie średniej”, żeby nie zawyżać ani nie zaniżać profilu.
function relScore(sec) {
  const s = sectionScore(sec);
  return s ? s - norm(sec) : 0;
}

// Sekcje od najsłabszej do najmocniejszej (tylko te, w które już grano).
function rankedSections() {
  return Object.keys(SECTIONS)
    .filter((sec) => sectionScore(sec))
    .sort((a, b) => relScore(a) - relScore(b));
}

function daysBetween(fromKey, toKey = dateKey()) {
  return Math.round((new Date(toKey) - new Date(fromKey)) / 86400000);
}

function sectionIdleDays(sec) {
  const dates = Object.keys(GAMES)
    .filter((g) => GAMES[g].section === sec && state.lastPlayed[g])
    .map((g) => state.lastPlayed[g])
    .sort();
  return dates.length ? daysBetween(dates[dates.length - 1]) : 7;
}

// Waga sekcji przy doborze gier (wzór z raportu):
// W = 1 + 1,5 · max(0, (średnia − wynik) / 100) + 0,2 · min(dni bez gry, 7) + premia 0,5 za cel z quizu.
function sectionWeight(sec) {
  const secs = Object.keys(SECTIONS);
  const mean = secs.map(relScore).reduce((a, b) => a + b, 0) / secs.length;
  const gap = Math.max(0, (mean - relScore(sec)) / 100);
  return 1 + 1.5 * gap + 0.2 * Math.min(sectionIdleDays(sec), 7) + (sec === focusSection() ? 0.5 : 0);
}

function weightedPick(items, weight, rand) {
  const total = items.reduce((a, it) => a + weight(it), 0);
  let r = rand() * total;
  for (const it of items) {
    r -= weight(it);
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

// Trening dnia:
// - ok. 60% gier z 2 najsłabszych sekcji, reszta losowana wagami (rotacja), najmocniejsza sekcja rzadko;
// - sekcja, w którą nie grano od 7 dni, wchodzi zawsze;
// - najwyżej 2 gry z jednej sekcji; kolejność: rozgrzewka z mocnej sekcji, potem słabsze.
function pickWorkout(count, rand) {
  const secs = Object.keys(SECTIONS);
  const ranked = [...secs].sort((a, b) => relScore(a) - relScore(b) || sectionWeight(b) - sectionWeight(a));
  const strongest = ranked[ranked.length - 1];
  const chosen = [];
  const gamesIn = (sec) => Object.keys(GAMES).filter((g) => GAMES[g].section === sec).length;
  const add = (sec) => {
    const n = chosen.filter((c) => c === sec).length;
    if (n < 2 && n < gamesIn(sec)) chosen.push(sec);
  };

  const weakSlots = Math.round(count * 0.6);
  const weak = ranked.slice(0, 2);
  for (let i = 0; i < 4 && chosen.length < weakSlots; i++) add(weak[i % 2]);
  const forgotten = secs
    .filter((sec) => sectionIdleDays(sec) >= 7 && !chosen.includes(sec))
    .sort((a, b) => sectionWeight(b) - sectionWeight(a));
  for (const sec of forgotten) if (chosen.length < count) add(sec);
  while (chosen.length < count) {
    const pool = secs.filter((sec) => !chosen.includes(sec) && (sec !== strongest || count >= 5));
    if (!pool.length) break;
    add(weightedPick(pool, sectionWeight, rand));
  }

  // Gra z sekcji: najpierw ta, w którą najdawniej grano.
  const used = new Set();
  const games = chosen.map((sec) => {
    const options = shuffle(Object.keys(GAMES).filter((g) => GAMES[g].section === sec && !used.has(g)), rand)
      .sort((a, b) => (state.lastPlayed[a] ?? "").localeCompare(state.lastPlayed[b] ?? ""));
    const g = options[0] ?? Object.keys(GAMES).find((x) => GAMES[x].section === sec);
    used.add(g);
    return g;
  });
  // Kolejność: najmocniejsza sekcja na rozgrzewkę, potem od najsłabszej.
  const order = (g) => ranked.indexOf(GAMES[g].section);
  const sorted = [...new Set(games)].sort((a, b) => order(a) - order(b));
  if (sorted.length > 2) sorted.unshift(sorted.pop());
  return sorted;
}

function ensureToday() {
  const key = dateKey();
  if (state.today?.date === key && state.today.games.every((g) => GAMES[g])) return;
  const profile = PROFILES[state.profile];
  state.today = { date: key, short: profile.short, games: pickWorkout(profile.games, seededRandom(key + state.profile)) };
  save();
}

const dayInfo = (key = dateKey()) => state.history[key] ?? { points: 0, plays: 0, workout: [] };
const workoutDone = () => dayInfo().workout;
const workoutLeft = () => state.today.games.filter((g) => !workoutDone().includes(g));

// Seria: kolejne dni z co najmniej jedną grą. Dzisiejszy dzień bez gry jeszcze jej nie przerywa.
function streak() {
  let n = 0;
  let i = (dayInfo().plays ?? 0) > 0 ? 0 : 1;
  while ((dayInfo(dateKey(daysAgo(i))).plays ?? 0) > 0) {
    n++;
    i++;
  }
  return n;
}

const activeDays = () => Object.values(state.history).filter((d) => d.plays > 0).length;
const workoutsCompleted = () =>
  Object.entries(state.history).filter(([, d]) => (d.workout?.length ?? 0) >= (d.workoutSize ?? 99)).length;

function badges() {
  const best = Math.max(0, ...Object.keys(SECTIONS).map(sectionScore));
  const s = streak();
  return [
    { icon: "👣", name: "Pierwsza gra", got: state.stats.played >= 1 },
    { icon: "✅", name: "Trening dnia ukończony", got: workoutsCompleted() >= 1 },
    { icon: "🔥", name: "Seria 3 dni", got: s >= 3 },
    { icon: "🗓️", name: "7 aktywnych dni", got: activeDays() >= 7 },
    { icon: "🎮", name: "25 rozegranych gier", got: state.stats.played >= 25 },
    { icon: "🌟", name: "Gra na 3 gwiazdki", got: state.stats.perfect >= 1 },
    { icon: "🏆", name: "Pobity rekord", got: state.stats.records >= 1 },
    { icon: "🧭", name: "Wszystkie sekcje", got: Object.keys(SECTIONS).every((a) => sectionScore(a) > 0) },
    { icon: "🧪", name: "Test startowy", got: Boolean(state.test?.finished) },
    { icon: "💎", name: "Wynik 600 w sekcji", got: best >= 600 },
    { icon: "🔟", name: "Sekcja na poziomie 10", got: Object.keys(SECTIONS).some((x) => sectionLevel(x) >= 10) },
    { icon: "👑", name: "Poziom legendarny", got: Object.values(state.gameLevel).some((l) => l >= MAX_LEVEL) },
  ];
}

const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
systemDark.addEventListener?.("change", () => applySettings());

function applySettings() {
  document.documentElement.style.setProperty("--font-scale", state.settings.fontScale);
  document.body.classList.toggle("high-contrast", state.settings.contrast);
  const theme = state.settings.theme ?? "auto";
  const dark = theme === "dark" || (theme === "auto" && systemDark.matches);
  document.body.classList.toggle("dark", dark && !state.settings.contrast);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = state.settings.contrast ? "#000000" : dark ? "#15191b" : "#2f6f5e";
}

// ---------- Widoki: start i quiz ----------

function renderWelcome() {
  return `
    <section class="screen center">
      <div class="logo" aria-hidden="true">🧠</div>
      <h1>NeuroMove</h1>
      <p class="lead">Codzienny trening dla głowy w 8 sekcjach: pamięć, uwaga, szybkość, logika, słowa, wyobraźnia i więcej. Kilka minut dziennie, bez presji.</p>
      <p>Odpowiedz na 5 krótkich pytań, a dobierzemy gry na start.</p>
      <button class="btn primary big" data-action="start-quiz">Zaczynamy</button>
    </section>`;
}

function renderQuiz() {
  const q = QUIZ[quizStep];
  const letters = ["A", "B", "C", "D"];
  return `
    <section class="screen">
      <div class="quiz-top">
        ${quizStep > 0 ? `<button class="btn ghost" data-action="quiz-back">← Wstecz</button>` : "<span></span>"}
        <span class="muted">Pytanie ${quizStep + 1} z ${QUIZ.length}</span>
      </div>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${QUIZ.length}" aria-valuenow="${quizStep + 1}">
        <div style="width:${((quizStep + 1) / QUIZ.length) * 100}%"></div>
      </div>
      <h2>${esc(q.question)}</h2>
      <div class="options">
        ${q.options
          .map(
            (opt, i) => `
          <button class="btn option ${quizAnswers[q.id] === i ? "selected" : ""}" data-action="answer" data-value="${i}">
            <span class="letter">${letters[i]}</span><span>${esc(opt)}</span>
          </button>`
          )
          .join("")}
      </div>
    </section>`;
}

function renderResult() {
  const p = PROFILES[state.profile];
  const sec = SECTIONS[focusSection()];
  return `
    <section class="screen center">
      <p class="muted">Twój profil startowy</p>
      <div class="logo" aria-hidden="true">${p.icon}</div>
      <h1>${esc(p.name)}</h1>
      <p class="lead">${esc(p.summary)}</p>
      <p>Twój cel: <strong>${sec.icon} ${esc(sec.name)}</strong>.</p>
      <div class="note">
        <p><strong>Teraz test startowy: 8 krótkich gier, ok. 8 minut.</strong></p>
        <p>Sprawdzimy każdą z 8 sekcji umysłu i porównamy wynik ze średnią dla wieku ${esc(AGE_GROUP_NAMES[ageGroup()])}. Potem trening będzie częściej ćwiczył to, co idzie Ci słabiej.</p>
      </div>
      <button class="btn primary big" data-action="start-test">Zacznij test startowy</button>
      <button class="btn" data-action="go-dashboard">Pomiń, zrobię go później</button>
    </section>`;
}

// ---------- Widoki: pulpit ----------

// Profil radarowy: 8 osi z poziomami rozwoju. Skala (kręgi) rośnie razem z graczem,
// więc wykres zawsze wypełnia się prawie do brzegu, a różnice między sekcjami są dobrze widoczne.
function radarSvg() {
  const secs = Object.keys(SECTIONS);
  const R = 112;
  const c = 160;
  const mine = secs.map((sec) => levelFromXp(sectionXp(sec)));
  const avg = secs.map((sec) => levelFromXp(normXp(sec)));
  const scale = niceScale(Math.max(...mine, ...avg, 4));
  const pt = (i, v) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / secs.length;
    const r = (Math.max(0, Math.min(scale * 1.25, v)) / scale) * R;
    return [c + r * Math.cos(a), c + r * Math.sin(a)];
  };
  const poly = (vals) => vals.map((v, i) => pt(i, v).map((n) => n.toFixed(1)).join(",")).join(" ");
  const ringVals = [0.25, 0.5, 0.75, 1].map((f) => Math.round(scale * f));
  const rings = ringVals
    .map((v, k) => `<polygon class="radar-ring ${k === 3 ? "outer" : ""}" points="${poly(secs.map(() => v))}"/>`)
    .join("");
  // liczby skali między pierwszą a drugą osią, żeby nie zasłaniały ikon
  const ringLabels = ringVals
    .map((v) => {
      const [x0, y0] = pt(0, v);
      const [x1, y1] = pt(1, v);
      return `<text x="${((x0 + x1) / 2).toFixed(1)}" y="${((y0 + y1) / 2).toFixed(1)}" class="radar-scale">${v}</text>`;
    })
    .join("");
  const axes = secs.map((_, i) => `<line class="radar-axis" x1="${c}" y1="${c}" x2="${pt(i, scale)[0]}" y2="${pt(i, scale)[1]}"/>`).join("");
  const played = secs.filter((sec) => sectionXp(sec) > 0).length;
  const me = played >= 3 ? `<polygon class="radar-me" points="${poly(mine)}"/>` : "";
  const dots = secs
    .map((sec, i) => (sectionXp(sec) ? `<circle cx="${pt(i, mine[i])[0]}" cy="${pt(i, mine[i])[1]}" r="6" fill="${SECTIONS[sec].color}"/>` : ""))
    .join("");
  const labels = secs
    .map((sec, i) => {
      const [x, y] = pt(i, scale * 1.22);
      return `<text x="${x}" y="${y}" class="radar-label">${SECTIONS[sec].icon}</text>`;
    })
    .join("");
  return `<svg class="radar" viewBox="0 0 320 320" role="img" aria-label="Profil umysłu: poziomy 8 sekcji, skala do poziomu ${scale}">
    ${rings}${axes}
    <polygon class="radar-norm" points="${poly(avg)}"/>
    ${me}${dots}${ringLabels}${labels}
  </svg>
  <p class="radar-caption small">Skala wykresu: do poziomu <strong>${scale}</strong>. Gdy dojdziesz do brzegu, skala urośnie.</p>`;
}

function sectionRow(sec, tag) {
  const a = SECTIONS[sec];
  const xp = sectionXp(sec);
  const lvl = sectionLevel(sec);
  const from = xpForLevel(lvl);
  const to = xpForLevel(lvl + 1);
  const pct = xp ? ((xp - from) / (to - from)) * 100 : 0;
  const score = sectionScore(sec);
  return `
    <div class="stat" style="--sec:${a.color}">
      <div class="stat-head">
        <span>${a.icon} ${esc(a.name)}${tag ? ` <span class="tag ${tag.cls}">${tag.text}</span>` : ""}</span>
        <span class="stat-level">${xp ? `poz. <strong>${lvl}</strong>` : "—"}</span>
      </div>
      <div class="bar sec" role="progressbar" aria-label="${esc(a.name)}: postęp do poziomu ${lvl + 1}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}">
        <div style="width:${pct}%"></div>
      </div>
      <p class="stat-sub small muted">${
        xp ? `Umiejętność ${score} · do poziomu ${lvl + 1}: ${Math.max(0, Math.ceil(to - xp))} pkt` : "Jeszcze bez gry"
      }</p>
    </div>`;
}

function renderProfile() {
  const ranked = rankedSections();
  const enough = ranked.length >= 3;
  const weak = enough ? ranked.slice(0, 2) : [];
  const strong = enough ? ranked[ranked.length - 1] : null;
  const tagFor = (sec) =>
    weak.includes(sec) ? { cls: "weak", text: "do wzmocnienia" } : sec === strong ? { cls: "strong", text: "mocna strona" } : null;
  const young = state.test?.date && daysBetween(state.test.date) < 14;
  return `
    ${radarSvg()}
    <p class="legend small"><span class="lg-me"></span> Ty <span class="lg-norm"></span> przeciętnie (${esc(AGE_GROUP_NAMES[ageGroup()])})</p>
    <p class="radar-caption small">Linia przerywana: poziom przeciętnej osoby w Twoim wieku po tylu samych grach.</p>
    ${
      enough
        ? `<p>Najwięcej ćwiczymy: <strong>${weak.map((x) => `${SECTIONS[x].icon} ${esc(SECTIONS[x].name)}`).join(" i ")}</strong>. Mocna strona: <strong>${SECTIONS[strong].icon} ${esc(SECTIONS[strong].name)}</strong>.</p>`
        : `<p class="muted">Zagraj w gry z co najmniej 3 sekcji (najlepiej zrób test startowy), a pokażemy Twój profil.</p>`
    }
    ${young ? `<p class="muted small">Profil jest jeszcze przybliżony: dokładniejszy będzie po 2 tygodniach grania.</p>` : ""}
    ${Object.keys(SECTIONS).map((sec) => sectionRow(sec, tagFor(sec))).join("")}
    <p class="muted small">Każda gra daje punkty rozwoju sekcji: im wyższy poziom trudności i więcej gwiazdek, tym więcej (Legendarny daje do 15× więcej niż Łatwy na 1 gwiazdkę). Profil pokazuje, jak idzie Ci w grach NeuroMove, a nie IQ.</p>`;
}

function testCard() {
  const t = state.test;
  if (t && !t.finished) {
    return `
      <section class="card test-card">
        <h2>🧪 Test startowy</h2>
        <p>Ukończone gry: <strong>${t.done.length} z ${t.games.length}</strong>.</p>
        <button class="btn primary big" data-action="test-next">▶ Kontynuuj test</button>
      </section>`;
  }
  if (!t) {
    return `
      <section class="card test-card">
        <h2>🧪 Test startowy</h2>
        <p>8 krótkich gier, po jednej z każdej sekcji (ok. 8 minut). Dzięki niemu trening dobierze gry do Ciebie.</p>
        <button class="btn primary big" data-action="start-test">Zacznij test</button>
      </section>`;
  }
  if (daysBetween(t.date) >= RETEST_DAYS) {
    return `
      <section class="card test-card">
        <h2>🧪 Czas na przegląd</h2>
        <p>Minęły ${daysBetween(t.date)} dni od ostatniego testu. Zagraj w te same 8 gier i zobacz postęp.</p>
        <button class="btn primary big" data-action="start-test">Zacznij przegląd</button>
      </section>`;
  }
  return "";
}

function workoutItem(gameId, i) {
  const g = GAMES[gameId];
  const a = SECTIONS[g.section];
  const done = workoutDone().includes(gameId);
  const isNext = !done && workoutLeft()[0] === gameId;
  return `
    <li class="workout-item ${done ? "done" : ""} ${isNext ? "next" : ""}" style="--sec:${a.color}">
      <span class="workout-num" aria-hidden="true">${done ? "✔" : i + 1}</span>
      <span class="game-icon" aria-hidden="true">${g.icon}</span>
      <span class="game-name">${esc(g.name)}<span class="muted small">${a.icon} ${esc(a.name)}${
        state.today.short ? " · krótka wersja" : ` · ${levelLabel(gameId)}`
      }</span></span>
    </li>`;
}

function renderWeek() {
  const names = ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "So"];
  const days = Array.from({ length: 7 }, (_, k) => {
    const date = daysAgo(6 - k);
    return { date, ...dayInfo(dateKey(date)) };
  });
  const max = Math.max(POINTS_GAME * 3, ...days.map((d) => d.points));
  return `
    <div class="week">
      ${days
        .map(
          (d) => `
        <div class="day ${d.plays ? "active" : ""}">
          <div class="day-bar"><div style="height:${(d.points / max) * 100}%"></div></div>
          <span class="day-name">${names[d.date.getDay()]}</span>
        </div>`
        )
        .join("")}
    </div>`;
}

function renderBadges() {
  return `
    <div class="badges">
      ${badges()
        .map((b) => `<div class="badge ${b.got ? "got" : ""}"><span class="badge-icon">${b.icon}</span><span>${esc(b.name)}</span></div>`)
        .join("")}
    </div>`;
}

function renderDashboard() {
  ensureToday();
  const p = PROFILES[state.profile];
  const left = workoutLeft();
  const total = state.today.games.length;
  const doneCount = total - left.length;
  const motivation = state.answers.motivation;
  const s = streak();

  const workoutSection = `
    <section class="card workout">
      <div class="row space">
        <h2>Trening dnia</h2>
        <span class="pill">${doneCount} / ${total}</span>
      </div>
      <ol class="workout-list">${state.today.games.map(workoutItem).join("")}</ol>
      ${
        left.length
          ? `<button class="btn primary big" data-action="workout">${doneCount ? "▶ Graj dalej" : "▶ Zacznij trening"}</button>`
          : `<p class="success">Trening na dziś ukończony. Świetna robota! 🎉</p>`
      }
      <label class="switch">
        <input type="checkbox" data-action="short" ${state.today.short ? "checked" : ""}>
        <span>Krótki trening — łatwe, krótkie wersje gier</span>
      </label>
    </section>`;

  const brainSection = `
    <section class="card">
      <div class="row space">
        <h2>Twój profil umysłu</h2>
        <span class="pill mind-level" title="Poziom umysłu = suma poziomów 8 sekcji">🧠 Poziom ${mindLevel()}</span>
      </div>
      ${renderProfile()}
    </section>`;

  const gamesSection = `
    <section class="card">
      <h2>Wszystkie gry</h2>
      <p class="muted small">Zagraj, kiedy chcesz — dodatkowa gra daje połowę punktów.</p>
      <div class="game-list">
        ${Object.entries(GAMES)
          .map(
            ([gid, g]) => `
          <button class="btn game-item" data-action="play-free" data-game="${gid}" style="--sec:${SECTIONS[g.section].color}">
            <span class="game-icon" aria-hidden="true">${g.icon}</span>
            <span class="game-name">${esc(g.name)}<span class="muted small">${SECTIONS[g.section].icon} ${esc(SECTIONS[g.section].name)} · ${
              levelLabel(gid)
            }${state.best[gid] ? ` · rekord ${state.best[gid]}` : ""}</span></span>
          </button>`
          )
          .join("")}
      </div>
    </section>`;

  const progressSection = `
    <section class="card">
      <h2>Ostatnie 7 dni</h2>
      ${renderWeek()}
      <p class="muted">Aktywne dni łącznie: <strong>${activeDays()}</strong>. Przerwa kasuje tylko serię — punkty i wyniki zostają.</p>
    </section>`;

  const badgesSection = `
    <section class="card">
      <h2>Odznaki</h2>
      ${renderBadges()}
    </section>`;

  // Kolejność sekcji zależy od tego, co motywuje (pyt. 5).
  const extras =
    motivation === 1 ? [badgesSection, progressSection, brainSection, gamesSection]
    : motivation === 2 ? [gamesSection, brainSection, progressSection, badgesSection]
    : [brainSection, progressSection, gamesSection, badgesSection];

  return `
    <header class="topbar">
      <div>
        <div class="muted small">${p.icon} ${esc(p.name)}</div>
        <div class="title">Poziom ${Math.floor(state.points / POINTS_PER_PLAYER_LEVEL) + 1} · ${state.points} pkt</div>
      </div>
      <div class="row">
        <span class="streak ${s ? "on" : ""}" aria-label="Seria: ${s} dni">🔥 ${s}</span>
        <button class="btn ghost icon" data-action="settings" aria-label="Ustawienia">⚙️</button>
      </div>
    </header>
    ${state.test && !state.test.finished ? testCard() + workoutSection : workoutSection + testCard()}
    ${extras.join("")}`;
}

function renderSettings() {
  const s = state.settings;
  const sizes = [
    [1, "A"],
    [1.2, "A+"],
    [1.4, "A++"],
  ];
  return `
    <header class="topbar">
      <button class="btn ghost" data-action="go-dashboard">← Wróć</button>
      <div class="title">Ustawienia</div>
      <span></span>
    </header>
    <section class="card">
      <h2>Wielkość tekstu</h2>
      <div class="segmented">
        ${sizes
          .map(([v, label]) => `<button class="btn ${s.fontScale === v ? "selected" : ""}" data-action="font" data-value="${v}">${label}</button>`)
          .join("")}
      </div>
      <h2>Wygląd</h2>
      <div class="segmented theme">
        ${[
          ["light", "☀️ Jasny"],
          ["dark", "🌙 Ciemny"],
          ["auto", "📱 Jak w telefonie"],
        ]
          .map(([v, label]) => `<button class="btn ${(s.theme ?? "auto") === v ? "selected" : ""}" data-action="theme" data-value="${v}">${label}</button>`)
          .join("")}
      </div>
      <label class="switch">
        <input type="checkbox" data-action="contrast" ${s.contrast ? "checked" : ""}>
        <span>Wysoki kontrast</span>
      </label>
    </section>
    <section class="card">
      <h2>Profil</h2>
      <p>Obecny profil: <strong>${esc(PROFILES[state.profile].name)}</strong></p>
      <button class="btn" data-action="start-quiz">Rozwiąż quiz ponownie</button>
    </section>
    <section class="card">
      <h2>Dane</h2>
      <p class="muted">Postępy są zapisane tylko na tym urządzeniu.</p>
      <button class="btn danger" data-action="reset">Usuń wszystkie postępy</button>
    </section>`;
}

// ---------- Gry ----------

function renderGameIntro() {
  const g = GAMES[currentGame.gameId];
  const a = SECTIONS[g.section];
  const step =
    currentGame.mode === "workout"
      ? `<p class="pill">Trening dnia · gra ${state.today.games.indexOf(currentGame.gameId) + 1} z ${state.today.games.length}</p>`
      : currentGame.mode === "test"
      ? `<p class="pill">Test startowy · gra ${state.test.done.length + 1} z ${state.test.games.length}</p>`
      : "";
  const continuous = currentGame.gameId === "flash";
  const levelPicker = currentGame.short
    ? `<p class="note">Krótki trening — zagrasz w krótką, łatwą wersję. To też się liczy!</p>`
    : continuous
    ? `<p class="muted small">Trudność dopasowuje się w trakcie gry: im lepiej idzie, tym krótszy pokaz.</p>`
    : currentGame.mode === "test"
    ? `<p class="muted small">Graj spokojnie, jak zwykle. Tu nie ma złych wyników — to punkt startowy.</p>`
    : `<h3>Poziom trudności</h3>
       <div class="segmented levels">
         ${LEVEL_NAMES.map(
           (name, i) =>
             `<button class="btn ${currentGame.level === i + 1 ? "selected" : ""}" data-action="game-level" data-value="${i + 1}">${name}</button>`
         ).join("")}
       </div>
       <p class="muted small">Poziom dopasowuje się sam: po bezbłędnej grze rośnie, po trudnej — maleje.</p>`;
  return `
    <header class="topbar">
      <button class="btn ghost" data-action="go-dashboard">← Wróć</button>
      <span></span>
    </header>
    <section class="card center-text sec-card" style="--sec:${a.color}">
      ${step}
      <div class="logo" aria-hidden="true">${g.icon}</div>
      <h1>${esc(g.name)}</h1>
      <p class="sec-label">${a.icon} Sekcja: ${esc(a.name)} — ${esc(a.info)}</p>
      <p class="lead">${esc(g.rules)}</p>
      ${levelPicker}
      <button class="btn primary big" data-action="game-start">Start</button>
    </section>`;
}

function renderGame() {
  const g = GAMES[currentGame.gameId];
  return `
    <header class="topbar">
      <div class="title">${g.icon} ${esc(g.name)}</div>
      <button class="btn ghost" data-action="go-dashboard">✕ Zakończ</button>
    </header>
    <section class="card game" id="game-root"></section>
    <p class="muted small center-text">Bez pośpiechu — na odpowiedź nie ma limitu czasu.</p>`;
}

function renderWorkoutSummary() {
  const games = state.today.games;
  return `
    <section class="card center-text summary">
      <div class="logo" aria-hidden="true">🏁</div>
      <h1>Trening dnia ukończony!</h1>
      <p class="lead">Seria: <strong>🔥 ${streak()} ${streak() === 1 ? "dzień" : "dni"}</strong> · 🧠 Poziom umysłu: <strong>${mindLevel()}</strong></p>
      <ul class="summary-list">
        ${games
          .map((gid) => {
            const g = GAMES[gid];
            return `<li style="--sec:${SECTIONS[g.section].color}"><span>${g.icon} ${esc(g.name)}</span><span class="muted">${state.rating[gid] ?? "—"}</span></li>`;
          })
          .join("")}
      </ul>
      <p class="muted">Wróć jutro po nowy zestaw gier.</p>
    </section>`;
}

function renderTestSummary() {
  return `
    <section class="card center-text summary">
      <div class="logo" aria-hidden="true">🧪</div>
      <h1>Test ukończony!</h1>
      <p class="lead">Oto Twój profil umysłu. Trening dnia będzie teraz częściej ćwiczył sekcje oznaczone „do wzmocnienia”.</p>
    </section>
    <section class="card">${renderProfile()}</section>`;
}

function nextInSession(mode) {
  if (mode === "workout") return workoutLeft()[0] ?? null;
  if (mode === "test") return state.test.games.find((g) => !state.test.done.includes(g)) ?? null;
  return null;
}

function renderGameResult() {
  const r = lastResult;
  const g = GAMES[r.gameId];
  const stars = "★".repeat(r.stars) + "☆".repeat(3 - r.stars);
  const praise = ["Dobra robota — każda gra trenuje mózg!", "Bardzo dobrze!", "Znakomicie!"][r.stars - 1];
  const nextId = nextInSession(r.mode);
  const action = r.mode === "test" ? "test-next" : "workout";
  const next = nextId
    ? `<section class="card next-step" style="--sec:${SECTIONS[GAMES[nextId].section].color}">
        <p class="task-meta">${r.mode === "test" ? "Następna gra testu" : "Następna gra w treningu"}</p>
        <h3>${GAMES[nextId].icon} ${esc(GAMES[nextId].name)}</h3>
        ${r.swapNote ? `<p class="muted small">${esc(r.swapNote)}</p>` : ""}
        <button class="btn primary" data-action="${action}">▶ Dalej</button>
      </section>`
    : r.mode === "workout"
    ? renderWorkoutSummary()
    : r.mode === "test"
    ? renderTestSummary()
    : "";
  const inSession = r.mode !== "free";
  return `
    <section class="card center-text">
      <div class="logo" aria-hidden="true">${g.icon}</div>
      <div class="stars" aria-label="${r.stars} z 3 gwiazdek">${stars}</div>
      <h1>${praise}</h1>
      <p class="lead">${esc(r.summary)}</p>
      <p class="pill">+${r.gained} pkt · wynik gry ${r.score}</p>
      <p class="xp-gain" style="--sec:${SECTIONS[r.sec].color}">${SECTIONS[r.sec].icon} ${esc(SECTIONS[r.sec].name)}: +${r.xpGain} pkt rozwoju</p>
      ${r.levelUp ? `<p class="level-up">⬆️ Nowy poziom sekcji: <strong>${r.levelUp}</strong>!</p>` : ""}
      ${r.record ? `<p class="success">Nowy rekord: ${r.score}! 🏆</p>` : ""}
      ${r.levelNote ? `<p class="muted">${esc(r.levelNote)}</p>` : ""}
    </section>
    ${next}
    <div class="stack">
      ${inSession && nextId ? "" : `<button class="btn" data-action="play-free" data-game="${r.gameId}">↻ Zagraj jeszcze raz</button>`}
      <button class="btn" data-action="go-dashboard">${inSession && nextId ? "Dokończę później" : "Wróć do pulpitu"}</button>
    </div>`;
}

// Ochrona przed frustracją: po 2 słabych grach z rzędu następna gra treningu jest z mocnej sekcji.
function maybeSwapForStrength(stars) {
  const t = state.today;
  t.lowStreak = stars === 1 ? (t.lowStreak ?? 0) + 1 : 0;
  if (t.lowStreak < 2) return "";
  const next = workoutLeft()[0];
  const ranked = rankedSections();
  const strong = ranked[ranked.length - 1];
  if (!next || !strong || GAMES[next].section === strong) return "";
  const swap = Object.keys(GAMES).find((g) => GAMES[g].section === strong && !t.games.includes(g));
  if (!swap) return "";
  t.games[t.games.indexOf(next)] = swap;
  t.lowStreak = 0;
  return "Zamieniliśmy ją na grę z Twojej mocnej strony — dla odmiany i dobrego humoru.";
}

function finishGame(result) {
  const { gameId, level, short, mode } = currentGame;
  const key = dateKey();
  const day = dayInfo(key);
  const inWorkout = mode === "workout" && !day.workout.includes(gameId);
  const inTest = mode === "test" && !state.test.done.includes(gameId);
  const full = gamePoints(level, short);
  const gained = inWorkout || inTest ? full : Math.ceil(full / 2);
  const score = result.score ?? playScore(level, result.stars, short);

  day.points += gained;
  day.plays += 1;
  if (inWorkout) {
    day.workout.push(gameId);
    day.workoutSize = state.today.games.length;
  }
  state.history[key] = day;
  state.points += gained;
  state.stats.played++;
  if (result.stars === 3) state.stats.perfect++;
  state.lastPlayed[gameId] = key;
  const sec = GAMES[gameId].section;
  const lvlBefore = sectionLevel(sec);
  const xpGain = Math.round(score / XP_DIV);
  state.xp[sec] = sectionXp(sec) + xpGain;
  state.secPlays[sec] = (state.secPlays[sec] ?? 0) + 1;
  const lvlAfter = sectionLevel(sec);
  if (result.param) state.param[gameId] = result.param;

  // Test daje świeży pomiar, więc liczy się mocniej niż zwykła gra.
  const old = state.rating[gameId];
  const w = inTest ? 0.7 : 0.4;
  state.rating[gameId] = old ? Math.round(old * (1 - w) + score * w) : score;
  const record = Boolean(state.best[gameId]) && score > state.best[gameId];
  if (record) state.stats.records++;
  state.best[gameId] = Math.max(state.best[gameId] ?? 0, score);

  if (inTest) {
    state.test.done.push(gameId);
    if (state.test.done.length >= state.test.games.length) {
      state.test.finished = true;
      state.today = null; // nowy profil = nowy dobór gier na dziś
    }
  }

  // Automatyczne dopasowanie trudności (krótka wersja i gry z płynną trudnością nie zmieniają poziomu).
  let levelNote = "";
  if (!short && !result.param) {
    if (result.stars === 3 && level < MAX_LEVEL) {
      state.gameLevel[gameId] = level + 1;
      levelNote = `Świetnie Ci idzie — następnym razem poziom: ${LEVEL_NAMES[level]}.`;
    } else if (result.stars === 1 && level > 1) {
      state.gameLevel[gameId] = level - 1;
      levelNote = `Następnym razem trochę łatwiej: ${LEVEL_NAMES[level - 2]}.`;
    } else {
      state.gameLevel[gameId] = level;
    }
  }
  const swapNote = inWorkout ? maybeSwapForStrength(result.stars) : "";
  save();
  lastResult = {
    ...result, gameId, mode: inWorkout ? "workout" : inTest ? "test" : "free", gained, score, record, levelNote, swapNote,
    xpGain, sec, levelUp: lvlAfter > lvlBefore ? lvlAfter : 0,
  };
  view = "game-result";
  render();
}

// ---------- Zakładki: Trening i Rozwój ----------

const TABS = { dashboard: "🎮 Trening", growth: "🌍 Rozwój" };

function renderTabs() {
  return `<nav class="tabs" aria-label="Zakładki">${Object.entries(TABS)
    .map(([v, name]) => `<button class="btn" data-action="tab" data-value="${v}" ${view === v ? 'aria-current="page"' : ""}>${name}</button>`)
    .join("")}</nav>`;
}

function startGrowth() {
  const nav = app.querySelector(".tabs");
  return mountGrowth({
    root: document.getElementById("growth-root"),
    state,
    save,
    age: ageGroup(),
    dateKey,
    addDays: (n) => dateKey(daysAgo(-n)),
    onHome: (home) => (nav.hidden = !home),
    // Ukończona sesja liczy się do serii dni tak samo jak gra.
    onDone: (points) => {
      const day = dayInfo();
      day.points += points;
      day.plays += 1;
      state.history[dateKey()] = day;
      state.points += points;
    },
  });
}

// Przesunięcie palcem w lewo otwiera Rozwój, w prawo wraca do Treningu.
let swipe = null;
app.addEventListener("touchstart", (e) => {
  const nav = app.querySelector(".tabs");
  const ok = nav && !nav.hidden && e.touches.length === 1 && e.target.type !== "range";
  swipe = ok ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
}, { passive: true });
app.addEventListener("touchend", (e) => {
  if (!swipe) return;
  const dx = e.changedTouches[0].clientX - swipe.x;
  const dy = e.changedTouches[0].clientY - swipe.y;
  swipe = null;
  if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(dy)) return;
  const target = dx < 0 ? "growth" : "dashboard";
  if (view === target) return;
  view = target;
  render();
}, { passive: true });

function openGame(gameId, mode = "free") {
  const short = Boolean(mode === "workout" && state.today?.short);
  currentGame = { gameId, mode, short, level: short ? 1 : gameLevel(gameId) };
  view = "game-intro";
}

function render() {
  applySettings();
  if (gameCleanup) {
    gameCleanup();
    gameCleanup = null;
  }
  const views = {
    welcome: renderWelcome,
    quiz: renderQuiz,
    result: renderResult,
    dashboard: () => renderDashboard() + renderTabs(),
    growth: () => `<div id="growth-root"></div>${renderTabs()}`,
    settings: renderSettings,
    "game-intro": renderGameIntro,
    game: renderGame,
    "game-result": renderGameResult,
  };
  app.innerHTML = views[view]();
  window.scrollTo(0, 0);
  if (view === "growth") gameCleanup = startGrowth();
  if (view === "game") {
    const { gameId, level, short } = currentGame;
    gameCleanup = PLAYERS[gameId](document.getElementById("game-root"), {
      level,
      short,
      param: state.param[gameId],
      onFinish: finishGame,
    });
  }
}

// ---------- Akcje ----------

app.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn || btn.tagName === "INPUT") return;
  const { action, value } = btn.dataset;

  switch (action) {
    case "start-quiz":
      quizStep = 0;
      quizAnswers = state.answers ? { ...state.answers } : {};
      view = "quiz";
      break;
    case "answer":
      quizAnswers[QUIZ[quizStep].id] = Number(value);
      if (quizStep < QUIZ.length - 1) {
        quizStep++;
      } else {
        state.answers = { ...quizAnswers };
        state.profile = pickProfile(state.answers);
        state.today = null;
        save();
        view = "result";
      }
      break;
    case "quiz-back":
      quizStep = Math.max(0, quizStep - 1);
      break;
    case "go-dashboard":
      view = "dashboard";
      break;
    case "tab":
      view = value;
      break;
    case "settings":
      view = "settings";
      break;
    case "workout": {
      ensureToday();
      const next = workoutLeft()[0];
      if (!next) {
        view = "dashboard";
        break;
      }
      openGame(next, "workout");
      break;
    }
    case "start-test":
      state.test = { date: dateKey(), games: [...START_TEST], done: [], finished: false };
      save();
      openGame(state.test.games[0], "test");
      break;
    case "test-next": {
      const next = state.test && nextInSession("test");
      if (!next) {
        view = "dashboard";
        break;
      }
      openGame(next, "test");
      break;
    }
    case "play-free":
      openGame(btn.dataset.game);
      break;
    case "game-level":
      currentGame.level = Number(value);
      break;
    case "game-start":
      view = "game";
      break;
    case "theme":
      state.settings.theme = value;
      save();
      break;
    case "font":
      state.settings.fontScale = Number(value);
      save();
      break;
    case "reset":
      if (!confirm("Na pewno usunąć wszystkie postępy?")) return;
      state = defaultState();
      save();
      view = "welcome";
      break;
    default:
      return;
  }
  render();
});

app.addEventListener("change", (e) => {
  const action = e.target.dataset.action;
  if (action === "short") {
    state.today.short = e.target.checked;
  } else if (action === "contrast") {
    state.settings.contrast = e.target.checked;
  } else {
    return;
  }
  save();
  render();
});

render();
