import { AREAS, QUIZ, PROFILES, GAMES, FOCUS_AREAS, pickProfile, startLevel } from "./data.js";
import { PLAYERS, LEVEL_NAMES } from "./games.js";

// v2: gra tylko dla umysłu. Postępy z wersji „ciało + umysł” (v1) nie są przenoszone.
const STORAGE_KEY = "neuromove.v2";
const POINTS_SHORT = 5;
const POINTS_GAME = 10;
const POINTS_LEVEL_BONUS = 2; // dodatkowe punkty za każdy wyższy poziom gry
const POINTS_PER_PLAYER_LEVEL = 100;
const MAX_SCORE = 900; // wynik gry: 100 (łatwy, 1 gwiazdka) … 900 (trudny, 3 gwiazdki)

const app = document.getElementById("app");

// ---------- Stan ----------

function defaultState() {
  return {
    answers: null,
    profile: null,
    settings: { fontScale: 1, contrast: false },
    points: 0,
    history: {}, // "RRRR-MM-DD": { points, plays: liczba gier, workout: [gameId ukończone w treningu dnia] }
    gameLevel: {}, // poziom trudności każdej gry: 1–3
    rating: {}, // wynik każdej gry (100–900), średnia ważona ostatnich rozgrywek
    best: {}, // rekord każdej gry
    stats: { played: 0, perfect: 0, records: 0 },
    today: null, // { date, games: [gameId], short: bool }
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const saved = JSON.parse(raw);
    const base = defaultState();
    return {
      ...base,
      ...saved,
      settings: { ...base.settings, ...saved.settings },
      stats: { ...base.stats, ...saved.stats },
    };
  } catch {
    return defaultState();
  }
}

let state = loadState();
let quizStep = 0;
let quizAnswers = {};
let view = state.profile ? "dashboard" : "welcome";
let currentGame = null; // { gameId, level, short, workout }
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

const focusArea = () => FOCUS_AREAS[state.answers?.focus] ?? "pamiec";

function gameLevel(gameId) {
  return state.gameLevel[gameId] ?? startLevel(state.answers);
}

function gamePoints(level, short) {
  return short ? POINTS_SHORT : POINTS_GAME + (level - 1) * POINTS_LEVEL_BONUS;
}

function playScore(level, stars, short) {
  return short ? stars * 100 : ((level - 1) * 3 + stars) * 100;
}

// Wynik obszaru = średnia wyników gier z tego obszaru (tylko gier już rozegranych).
function areaScore(area) {
  const scores = Object.keys(GAMES)
    .filter((g) => GAMES[g].area === area && state.rating[g])
    .map((g) => state.rating[g]);
  return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
}

function brainScore() {
  const scores = Object.keys(AREAS).map(areaScore).filter(Boolean);
  return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
}

// Trening dnia: różne obszary, obszar z pyt. 4 zawsze w środku, najsłabszy obszar ma pierwszeństwo.
function pickWorkout(count, rand) {
  const focus = focusArea();
  const areas = Object.keys(AREAS).sort((a, b) => {
    if (a === focus) return -1;
    if (b === focus) return 1;
    return areaScore(a) - areaScore(b) || rand() - 0.5;
  });
  const byArea = Object.fromEntries(areas.map((a) => [a, shuffle(Object.keys(GAMES).filter((g) => GAMES[g].area === a), rand)]));
  const picked = [];
  while (picked.length < count) {
    let added = false;
    for (const a of areas) {
      const next = byArea[a].shift();
      if (next && picked.length < count) {
        picked.push(next);
        added = true;
      }
    }
    if (!added) break;
  }
  return shuffle(picked, rand);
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
  const best = Math.max(0, ...Object.keys(AREAS).map(areaScore));
  const s = streak();
  return [
    { icon: "👣", name: "Pierwsza gra", got: state.stats.played >= 1 },
    { icon: "✅", name: "Trening dnia ukończony", got: workoutsCompleted() >= 1 },
    { icon: "🔥", name: "Seria 3 dni", got: s >= 3 },
    { icon: "🗓️", name: "7 aktywnych dni", got: activeDays() >= 7 },
    { icon: "🎮", name: "25 rozegranych gier", got: state.stats.played >= 25 },
    { icon: "🌟", name: "Gra na 3 gwiazdki", got: state.stats.perfect >= 1 },
    { icon: "🏆", name: "Pobity rekord", got: state.stats.records >= 1 },
    { icon: "🧭", name: "Wszystkie obszary", got: Object.keys(AREAS).every((a) => areaScore(a) > 0) },
    { icon: "💎", name: "Wynik 600 w obszarze", got: best >= 600 },
  ];
}

function applySettings() {
  document.documentElement.style.setProperty("--font-scale", state.settings.fontScale);
  document.body.classList.toggle("high-contrast", state.settings.contrast);
}

// ---------- Widoki: start i quiz ----------

function renderWelcome() {
  return `
    <section class="screen center">
      <div class="logo" aria-hidden="true">🧠</div>
      <h1>NeuroMove</h1>
      <p class="lead">Codzienny trening dla głowy: pamięć, logika, skupienie i słowa. Kilka minut dziennie, bez presji i bez limitu czasu.</p>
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
  const area = AREAS[focusArea()];
  return `
    <section class="screen center">
      <p class="muted">Twój profil startowy</p>
      <div class="logo" aria-hidden="true">${p.icon}</div>
      <h1>${esc(p.name)}</h1>
      <p class="lead">${esc(p.summary)}</p>
      <p>W każdym treningu będzie gra na: <strong>${area.icon} ${esc(area.name)}</strong>.</p>
      <p class="muted">Profil możesz zmienić w każdej chwili w ustawieniach.</p>
      <button class="btn primary big" data-action="go-dashboard">Pokaż trening dnia</button>
    </section>`;
}

// ---------- Widoki: pulpit ----------

function areaCard(key) {
  const a = AREAS[key];
  const score = areaScore(key);
  return `
    <div class="stat">
      <div class="stat-head">
        <span>${a.icon} ${esc(a.name)}</span>
        <span class="stat-level">${score ? score : "—"}</span>
      </div>
      <div class="bar mind" role="progressbar" aria-label="${esc(a.name)}" aria-valuemin="0" aria-valuemax="${MAX_SCORE}" aria-valuenow="${score}">
        <div style="width:${(score / MAX_SCORE) * 100}%"></div>
      </div>
    </div>`;
}

function workoutItem(gameId, i) {
  const g = GAMES[gameId];
  const a = AREAS[g.area];
  const done = workoutDone().includes(gameId);
  const isNext = !done && workoutLeft()[0] === gameId;
  return `
    <li class="workout-item ${done ? "done" : ""} ${isNext ? "next" : ""}">
      <span class="workout-num" aria-hidden="true">${done ? "✔" : i + 1}</span>
      <span class="game-icon" aria-hidden="true">${g.icon}</span>
      <span class="game-name">${esc(g.name)}<span class="muted small">${a.icon} ${esc(a.name)}${
        state.today.short ? " · krótka wersja" : ` · ${LEVEL_NAMES[gameLevel(gameId) - 1]}`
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
  const score = brainScore();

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
        <h2>Twój mózg</h2>
        <span class="pill" title="Wynik NeuroMove">${score ? `${score} pkt` : "—"}</span>
      </div>
      <p class="muted small">Wynik każdego obszaru rośnie, gdy grasz na wyższych poziomach i zdobywasz więcej gwiazdek (najwyżej ${MAX_SCORE}).</p>
      ${Object.keys(AREAS).map(areaCard).join("")}
    </section>`;

  const gamesSection = `
    <section class="card">
      <h2>Wszystkie gry</h2>
      <p class="muted small">Zagraj, kiedy chcesz — dodatkowa gra daje połowę punktów.</p>
      <div class="game-list">
        ${Object.entries(GAMES)
          .map(
            ([gid, g]) => `
          <button class="btn game-item" data-action="play-free" data-game="${gid}">
            <span class="game-icon" aria-hidden="true">${g.icon}</span>
            <span class="game-name">${esc(g.name)}<span class="muted small">${AREAS[g.area].icon} ${esc(AREAS[g.area].name)} · ${
              LEVEL_NAMES[gameLevel(gid) - 1]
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
    ${workoutSection}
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
  const a = AREAS[g.area];
  const step = currentGame.workout
    ? `<p class="pill">Trening dnia · gra ${state.today.games.indexOf(currentGame.gameId) + 1} z ${state.today.games.length}</p>`
    : "";
  const levelPicker = currentGame.short
    ? `<p class="note">Krótki trening — zagrasz w krótką, łatwą wersję. To też się liczy!</p>`
    : `<h3>Poziom trudności</h3>
       <div class="segmented">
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
    <section class="card center-text">
      ${step}
      <div class="logo" aria-hidden="true">${g.icon}</div>
      <h1>${esc(g.name)}</h1>
      <p class="muted">${a.icon} Ćwiczy: ${esc(a.name)}</p>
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
    <p class="muted small center-text">Bez pośpiechu — nie ma limitu czasu.</p>`;
}

function renderWorkoutSummary() {
  const games = state.today.games;
  return `
    <section class="card center-text summary">
      <div class="logo" aria-hidden="true">🏁</div>
      <h1>Trening dnia ukończony!</h1>
      <p class="lead">Seria: <strong>🔥 ${streak()} ${streak() === 1 ? "dzień" : "dni"}</strong> · Wynik NeuroMove: <strong>${brainScore()}</strong></p>
      <ul class="summary-list">
        ${games
          .map((gid) => {
            const g = GAMES[gid];
            return `<li><span>${g.icon} ${esc(g.name)}</span><span class="muted">${state.rating[gid] ?? "—"}</span></li>`;
          })
          .join("")}
      </ul>
      <p class="muted">Wróć jutro po nowy zestaw gier.</p>
    </section>`;
}

function renderGameResult() {
  const r = lastResult;
  const g = GAMES[r.gameId];
  const stars = "★".repeat(r.stars) + "☆".repeat(3 - r.stars);
  const praise = ["Dobra robota — każda gra trenuje mózg!", "Bardzo dobrze!", "Znakomicie!"][r.stars - 1];
  const nextId = r.workout ? workoutLeft()[0] : null;
  const next = nextId
    ? `<section class="card next-step mind">
        <p class="task-meta">Następna gra w treningu</p>
        <h3>${GAMES[nextId].icon} ${esc(GAMES[nextId].name)}</h3>
        <button class="btn primary" data-action="workout">▶ Dalej</button>
      </section>`
    : r.workout
    ? renderWorkoutSummary()
    : "";
  return `
    <section class="card center-text">
      <div class="logo" aria-hidden="true">${g.icon}</div>
      <div class="stars" aria-label="${r.stars} z 3 gwiazdek">${stars}</div>
      <h1>${praise}</h1>
      <p class="lead">${esc(r.summary)}</p>
      <p class="pill">+${r.gained} pkt · wynik gry ${r.score}</p>
      ${r.record ? `<p class="success">Nowy rekord: ${r.score}! 🏆</p>` : ""}
      ${r.levelNote ? `<p class="muted">${esc(r.levelNote)}</p>` : ""}
    </section>
    ${next}
    <div class="stack">
      ${r.workout && nextId ? "" : `<button class="btn" data-action="play-free" data-game="${r.gameId}">↻ Zagraj jeszcze raz</button>`}
      <button class="btn" data-action="go-dashboard">${r.workout && nextId ? "Dokończę później" : "Wróć do pulpitu"}</button>
    </div>`;
}

function finishGame(result) {
  const { gameId, level, short, workout } = currentGame;
  const key = dateKey();
  const day = dayInfo(key);
  const inWorkout = workout && !day.workout.includes(gameId);
  const full = gamePoints(level, short);
  const gained = inWorkout ? full : Math.ceil(full / 2);
  const score = playScore(level, result.stars, short);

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

  const old = state.rating[gameId];
  state.rating[gameId] = old ? Math.round(old * 0.6 + score * 0.4) : score;
  const record = Boolean(state.best[gameId]) && score > state.best[gameId];
  if (record) state.stats.records++;
  state.best[gameId] = Math.max(state.best[gameId] ?? 0, score);

  // Automatyczne dopasowanie trudności (krótka wersja nie zmienia poziomu).
  let levelNote = "";
  if (!short) {
    if (result.stars === 3 && level < 3) {
      state.gameLevel[gameId] = level + 1;
      levelNote = `Świetnie Ci idzie — następnym razem poziom: ${LEVEL_NAMES[level]}.`;
    } else if (result.stars === 1 && level > 1) {
      state.gameLevel[gameId] = level - 1;
      levelNote = `Następnym razem trochę łatwiej: ${LEVEL_NAMES[level - 2]}.`;
    } else {
      state.gameLevel[gameId] = level;
    }
  }
  save();
  lastResult = { ...result, gameId, workout: inWorkout, gained, score, record, levelNote };
  view = "game-result";
  render();
}

function openGame(gameId, workout = false) {
  const short = Boolean(workout && state.today?.short);
  currentGame = { gameId, workout, short, level: short ? 1 : gameLevel(gameId) };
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
    dashboard: renderDashboard,
    settings: renderSettings,
    "game-intro": renderGameIntro,
    game: renderGame,
    "game-result": renderGameResult,
  };
  app.innerHTML = views[view]();
  window.scrollTo(0, 0);
  if (view === "game") {
    const { gameId, level, short } = currentGame;
    gameCleanup = PLAYERS[gameId](document.getElementById("game-root"), { level, short, onFinish: finishGame });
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
      openGame(next, true);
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
