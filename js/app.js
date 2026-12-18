import { STATS, QUIZ, PROFILES, TASKS, GAMES, pickProfile } from "./data.js";
import { PLAYERS, LEVEL_NAMES } from "./games.js";

const STORAGE_KEY = "neuromove.v1";
const XP_PER_STAT_LEVEL = 50;
const XP_ATOMIC = 5;
const XP_STANDARD = 10;
const XP_GAME_LEVEL_BONUS = 2; // dodatkowe punkty za każdy wyższy poziom gry

const app = document.getElementById("app");

// ---------- Stan ----------

function defaultState() {
  return {
    answers: null,
    profile: null,
    settings: { fontScale: 1, contrast: false, mindOff: false },
    xp: Object.fromEntries(Object.keys(STATS).map((k) => [k, 0])),
    history: {}, // "RRRR-MM-DD": { xp, done: [taskId], games: liczba rozegranych gier }
    gameLevel: {}, // poziom trudności każdej gry: 1–3
    gameStats: { played: 0, perfect: 0 },
    today: null, // { date, tasks: [taskId], weak: bool }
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
      xp: { ...base.xp, ...saved.xp },
      gameLevel: { ...base.gameLevel, ...saved.gameLevel },
      gameStats: { ...base.gameStats, ...saved.gameStats },
    };
  } catch {
    return defaultState();
  }
}

let state = loadState();
let quizStep = 0;
let quizAnswers = {};
let view = state.profile ? "dashboard" : "welcome";
let currentGame = null; // { gameId, taskId, level, short }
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

const taskById = (id) => TASKS.find((t) => t.id === id);

// Wybiera zadania na dziś: różne statystyki, dopasowane do rytmu dnia (pyt. 1).
function pickTasks(type, count, rand, exclude = []) {
  const focus = state.answers?.day ?? 2;
  const pool = TASKS.filter((t) => t.type === type && !exclude.includes(t.id));
  const preferred = shuffle(pool.filter((t) => t.focus.includes(focus)), rand);
  const rest = shuffle(pool.filter((t) => !t.focus.includes(focus)), rand);
  const ordered = [...preferred, ...rest];
  const picked = [];
  const usedStats = new Set();
  for (const t of ordered) {
    if (picked.length >= count) break;
    if (!usedStats.has(t.stat)) {
      picked.push(t);
      usedStats.add(t.stat);
    }
  }
  for (const t of ordered) {
    if (picked.length >= count) break;
    if (!picked.includes(t)) picked.push(t);
  }
  return picked.map((t) => t.id);
}

function ensureToday() {
  const key = dateKey();
  // Zadania z poprzednich wersji aplikacji (już nieistniejące) wymuszają nowe losowanie.
  if (state.today?.date === key && state.today.tasks.every(taskById)) return;
  const profile = PROFILES[state.profile];
  const rand = seededRandom(key + state.profile);
  const mindCount = state.settings.mindOff ? 0 : state.answers.puzzles === 0 ? 1 : profile.mindTasks;
  state.today = {
    date: key,
    weak: profile.level === "atomic",
    tasks: [...pickTasks("body", profile.bodyTasks, rand), ...pickTasks("mind", mindCount, rand)],
  };
  save();
}

function todayDone() {
  return state.history[dateKey()]?.done ?? [];
}

function activeDaysCount() {
  return Object.values(state.history).filter((d) => d.done.length > 0).length;
}

function totalDone() {
  return Object.values(state.history).reduce((n, d) => n + d.done.length, 0);
}

function lastDays(n) {
  const days = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dateKey(d);
    days.push({ key, date: d, xp: state.history[key]?.xp ?? 0, done: state.history[key]?.done.length ?? 0 });
  }
  return days;
}

function badges() {
  const days = activeDaysCount();
  const done = totalDone();
  const bothInOneDay = Object.values(state.history).some((d) => {
    const types = new Set(d.done.map((id) => taskById(id)?.type));
    return types.has("body") && types.has("mind");
  });
  const levels = Object.values(state.xp).map((x) => Math.floor(x / XP_PER_STAT_LEVEL) + 1);
  return [
    { icon: "👣", name: "Pierwszy krok", got: done >= 1 },
    { icon: "🧠💪", name: "Ciało i umysł", got: bothInOneDay },
    { icon: "📅", name: "3 aktywne dni", got: days >= 3 },
    { icon: "🗓️", name: "7 aktywnych dni", got: days >= 7 },
    { icon: "🔟", name: "10 zadań", got: done >= 10 },
    { icon: "⭐", name: "Poziom 3 w statystyce", got: levels.some((l) => l >= 3) },
    { icon: "🎮", name: "5 rozegranych gier", got: state.gameStats.played >= 5 },
    { icon: "🌟", name: "Gra na 3 gwiazdki", got: state.gameStats.perfect >= 1 },
  ];
}

function gameLevel(gameId) {
  return state.gameLevel[gameId] ?? (state.answers?.puzzles === 2 ? 2 : 1);
}

function gameXp(level, short) {
  return short ? XP_ATOMIC : XP_STANDARD + (level - 1) * XP_GAME_LEVEL_BONUS;
}

function taskXp(t) {
  if (state.today.weak) return XP_ATOMIC;
  return t.game ? gameXp(gameLevel(t.game), false) : XP_STANDARD;
}

const bodyLeft = () => state.today.tasks.filter((id) => taskById(id).type === "body" && !todayDone().includes(id));
const mindLeft = () => state.today.tasks.filter((id) => taskById(id).type === "mind" && !todayDone().includes(id));

function applySettings() {
  document.documentElement.style.setProperty("--font-scale", state.settings.fontScale);
  document.body.classList.toggle("high-contrast", state.settings.contrast);
}

// ---------- Widoki ----------

function renderWelcome() {
  return `
    <section class="screen center">
      <div class="logo" aria-hidden="true">🧠💪</div>
      <h1>NeuroMove</h1>
      <p class="lead">Codziennie trochę ruchu i trochę ćwiczeń dla głowy. Bez presji, w Twoim tempie.</p>
      <p>Odpowiedz na 5 krótkich pytań, a dobierzemy zadania na start.</p>
      <button class="btn primary big" data-action="start-quiz">Zaczynamy</button>
    </section>`;
}

function renderQuiz() {
  const q = QUIZ[quizStep];
  const letters = ["A", "B", "C"];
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
  return `
    <section class="screen center">
      <p class="muted">Twój profil startowy</p>
      <div class="logo" aria-hidden="true">${p.icon}</div>
      <h1>${esc(p.name)}</h1>
      <p class="lead">${esc(p.summary)}</p>
      <p class="muted">Profil możesz zmienić w każdej chwili w ustawieniach.</p>
      <button class="btn primary big" data-action="go-dashboard">Pokaż moje zadania</button>
    </section>`;
}

function statCard(key) {
  const s = STATS[key];
  const xp = state.xp[key];
  const level = Math.floor(xp / XP_PER_STAT_LEVEL) + 1;
  const pct = ((xp % XP_PER_STAT_LEVEL) / XP_PER_STAT_LEVEL) * 100;
  return `
    <div class="stat">
      <div class="stat-head">
        <span>${s.icon} ${esc(s.name)}</span>
        <span class="stat-level">Poz. ${level}</span>
      </div>
      <div class="bar ${s.group}" role="progressbar" aria-label="${esc(s.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}">
        <div style="width:${pct}%"></div>
      </div>
    </div>`;
}

function taskCard(id) {
  const t = taskById(id);
  const done = todayDone().includes(id);
  const weak = state.today.weak;
  const s = STATS[t.stat];
  return `
    <article class="task ${t.type} ${done ? "done" : ""}">
      <div class="task-meta">${t.type === "body" ? "Ciało" : t.game ? "Gra" : "Umysł"} · ${s.icon} ${esc(s.name)}${
        t.game && !weak ? ` · ${LEVEL_NAMES[gameLevel(t.game) - 1]}` : ""
      }${done ? "" : ` · +${taskXp(t)} pkt`}</div>
      <h3>${esc(t.title)}</h3>
      <p class="task-text">${esc(weak ? t.atomic : t.standard)}</p>
      <div class="task-actions">
        ${
          done
            ? `<span class="done-label">✔ Zrobione</span>`
            : t.game
            ? `<button class="btn primary" data-action="play" data-id="${id}">▶ Zagraj</button>
               <button class="btn ghost" data-action="swap" data-id="${id}" aria-label="Wymień na inne zadanie">↻ Inne</button>`
            : `<button class="btn primary" data-action="done" data-id="${id}">Zrobione</button>
               <button class="btn ghost" data-action="swap" data-id="${id}" aria-label="Wymień na inne zadanie">↻ Inne</button>`
        }
      </div>
    </article>`;
}

function renderWeek() {
  const days = lastDays(7);
  const names = ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "So"];
  const max = Math.max(XP_STANDARD * 3, ...days.map((d) => d.xp));
  return `
    <div class="week">
      ${days
        .map(
          (d) => `
        <div class="day ${d.done ? "active" : ""}">
          <div class="day-bar"><div style="height:${(d.xp / max) * 100}%"></div></div>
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
  const doneCount = state.today.tasks.filter((id) => todayDone().includes(id)).length;
  const total = state.today.tasks.length;
  const totalXp = Object.values(state.xp).reduce((a, b) => a + b, 0);
  const motivation = state.answers.motivation;

  const statsSection = `
    <section class="card">
      <h2>Twoje statystyki</h2>
      <h3 class="group-title">Ciało</h3>
      ${["sila", "wytrzymalosc", "mobilnosc"].map(statCard).join("")}
      <h3 class="group-title">Umysł</h3>
      ${["logika", "pamiec", "koncentracja"].map(statCard).join("")}
    </section>`;

  const progressSection = `
    <section class="card">
      <h2>Ostatnie 7 dni</h2>
      ${renderWeek()}
      <p class="muted">Aktywne dni łącznie: <strong>${activeDaysCount()}</strong>. Liczy się każdy dzień, w którym coś zrobisz — przerwa niczego nie kasuje.</p>
    </section>`;

  const gamesSection = state.settings.mindOff
    ? ""
    : `<section class="card">
        <h2>Gry dla umysłu</h2>
        <p class="muted small">Zagraj kiedy chcesz — każda gra dodaje punkty do statystyk umysłu.</p>
        <div class="game-list">
          ${Object.entries(GAMES)
            .map(
              ([gid, g]) => `
            <button class="btn game-item" data-action="play-free" data-game="${gid}">
              <span class="game-icon" aria-hidden="true">${g.icon}</span>
              <span class="game-name">${esc(g.name)}<span class="muted small">${STATS[g.stat].icon} ${esc(STATS[g.stat].name)} · ${
                LEVEL_NAMES[gameLevel(gid) - 1]
              }</span></span>
            </button>`
            )
            .join("")}
        </div>
      </section>`;

  const badgesSection = `
    <section class="card">
      <h2>Odznaki</h2>
      ${renderBadges()}
    </section>`;

  const challengeSection =
    motivation === 2 || state.profile === "challenge"
      ? `<section class="card soon">
          <h2>🎥 Wyzwanie techniczne</h2>
          <p>Kamera AI policzy powtórzenia i sprawdzi technikę przysiadu czy pompki. Ta funkcja pojawi się w kolejnej wersji.</p>
        </section>`
      : "";

  // Kolejność sekcji zależy od tego, co motywuje (pyt. 5).
  const extras = motivation === 1 ? [badgesSection, progressSection] : [progressSection, badgesSection];

  return `
    <header class="topbar">
      <div>
        <div class="muted small">${p.icon} ${esc(p.name)}</div>
        <div class="title">Poziom ${Math.floor(totalXp / 100) + 1} · ${totalXp} pkt</div>
      </div>
      <button class="btn ghost icon" data-action="settings" aria-label="Ustawienia">⚙️</button>
    </header>

    <section class="card">
      <div class="row space">
        <h2>Na dziś</h2>
        <span class="pill">${doneCount} / ${total}</span>
      </div>
      <label class="switch">
        <input type="checkbox" data-action="weak" ${state.today.weak ? "checked" : ""}>
        <span>Słabszy dzień — pokaż najłatwiejsze wersje</span>
      </label>
      ${doneCount === total && total > 0 ? `<p class="success">Wszystko na dziś zrobione. Świetna robota! 🎉</p>` : ""}
      <div class="tasks">${state.today.tasks.map(taskCard).join("")}</div>
      <p class="muted small">Ćwicz w swoim tempie. Jeśli coś boli, przerwij.</p>
    </section>

    ${gamesSection}
    ${statsSection}
    ${extras.join("")}
    ${challengeSection}`;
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
      <label class="switch">
        <input type="checkbox" data-action="mind-off" ${s.mindOff ? "checked" : ""}>
        <span>Wyłącz zadania umysłowe</span>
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
  const s = STATS[g.stat];
  const levelPicker = currentGame.short
    ? `<p class="note">Słabszy dzień — zagrasz w krótką, łatwą wersję. To też się liczy!</p>`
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
      <div class="logo" aria-hidden="true">${g.icon}</div>
      <h1>${esc(g.name)}</h1>
      <p class="muted">${s.icon} Ćwiczy: ${esc(s.name)}</p>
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

function nextStepCard() {
  const nextBody = bodyLeft()[0];
  if (nextBody) {
    const t = taskById(nextBody);
    return `
      <div class="next-step body">
        <p class="task-meta">Teraz coś dla ciała</p>
        <h3>${esc(t.title)}</h3>
        <p>${esc(state.today.weak ? t.atomic : t.standard)}</p>
        <button class="btn primary" data-action="done" data-id="${t.id}">Zrobione</button>
      </div>`;
  }
  const nextMind = mindLeft()[0];
  if (nextMind) {
    const t = taskById(nextMind);
    return `
      <div class="next-step mind">
        <p class="task-meta">Teraz coś dla głowy</p>
        <h3>${esc(t.title)}</h3>
        ${
          t.game
            ? `<button class="btn primary" data-action="play" data-id="${t.id}">▶ Zagraj</button>`
            : `<p>${esc(state.today.weak ? t.atomic : t.standard)}</p>
               <button class="btn primary" data-action="done" data-id="${t.id}">Zrobione</button>`
        }
      </div>`;
  }
  return `<p class="success">Wszystkie zadania na dziś zrobione! 🎉</p>`;
}

function renderGameResult() {
  const r = lastResult;
  const g = GAMES[r.gameId];
  const stars = "★".repeat(r.stars) + "☆".repeat(3 - r.stars);
  const praise = ["Dobra robota — każda gra trenuje mózg!", "Bardzo dobrze!", "Znakomicie!"][r.stars - 1];
  return `
    <section class="card center-text">
      <div class="logo" aria-hidden="true">${g.icon}</div>
      <div class="stars" aria-label="${r.stars} z 3 gwiazdek">${stars}</div>
      <h1>${praise}</h1>
      <p class="lead">${esc(r.summary)}</p>
      <p class="pill">+${r.gained} pkt · ${STATS[g.stat].icon} ${esc(STATS[g.stat].name)}</p>
      ${r.statLevel ? `<p class="success">Nowy poziom! ${esc(STATS[g.stat].name)}: poziom ${r.statLevel} ⭐</p>` : ""}
      ${r.levelNote ? `<p class="muted">${esc(r.levelNote)}</p>` : ""}
    </section>
    ${r.taskId ? `<section class="card">${nextStepCard()}</section>` : ""}
    <div class="stack">
      <button class="btn" data-action="play-free" data-game="${r.gameId}">↻ Zagraj jeszcze raz</button>
      <button class="btn" data-action="go-dashboard">Wróć do zadań</button>
    </div>`;
}

// Pętla dnia: po ruchu proponujemy grę dla głowy.
function renderLoop() {
  return `
    <section class="screen center">
      <div class="logo" aria-hidden="true">💪➡️🧠</div>
      <h1>Ruch zrobiony!</h1>
      <p class="lead">Ciało jest rozgrzane — to dobry moment na chwilę dla głowy.</p>
      <div class="card full">${nextStepCard()}</div>
      <button class="btn ghost" data-action="go-dashboard">Później</button>
    </section>`;
}

function addXp(stat, gained, key = dateKey()) {
  const levelBefore = Math.floor(state.xp[stat] / XP_PER_STAT_LEVEL);
  const day = state.history[key] ?? { xp: 0, done: [] };
  day.xp += gained;
  state.history[key] = day;
  state.xp[stat] += gained;
  const levelAfter = Math.floor(state.xp[stat] / XP_PER_STAT_LEVEL);
  return levelAfter > levelBefore ? levelAfter + 1 : 0;
}

function finishGame(result) {
  const { gameId, taskId, level, short } = currentGame;
  const g = GAMES[gameId];
  const key = dateKey();
  const isTask = taskId && !todayDone().includes(taskId);
  const full = gameXp(level, short);
  const gained = isTask ? full : Math.ceil(full / 2);
  const statLevel = addXp(g.stat, gained, key);
  const day = state.history[key];
  if (isTask) day.done.push(taskId);
  day.games = (day.games ?? 0) + 1;
  state.gameStats.played++;
  if (result.stars === 3) state.gameStats.perfect++;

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
  lastResult = { ...result, gameId, taskId: isTask ? taskId : null, gained, statLevel, levelNote };
  view = "game-result";
  render();
}

function openGame(gameId, taskId = null) {
  const short = Boolean(taskId && state.today?.weak);
  currentGame = { gameId, taskId, short, level: short ? 1 : gameLevel(gameId) };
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
    loop: renderLoop,
  };
  app.innerHTML = views[view]();
  window.scrollTo(0, 0);
  if (view === "game") {
    const { gameId, level, short } = currentGame;
    gameCleanup = PLAYERS[gameId](document.getElementById("game-root"), { level, short, onFinish: finishGame });
  }
}

// ---------- Komunikaty ----------

let toastTimer;
function toast(message) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3500);
}

// ---------- Akcje ----------

function completeTask(id) {
  const t = taskById(id);
  if (todayDone().includes(id)) return;
  const gained = taskXp(t);
  const statLevel = addXp(t.stat, gained);
  state.history[dateKey()].done.push(id);
  save();

  const statName = STATS[t.stat].name;
  let msg = `Brawo! +${gained} pkt do: ${statName}.`;
  if (statLevel) msg = `Nowy poziom! ${statName}: poziom ${statLevel} ⭐`;
  // Pętla dnia: po ostatnim ćwiczeniu dla ciała od razu proponujemy grę dla głowy.
  if (t.type === "body" && bodyLeft().length === 0 && mindLeft().length > 0) {
    view = "loop";
  } else {
    view = "dashboard";
    if (t.type === "body" && mindLeft().length > 0 && !statLevel) msg += " Teraz może coś dla głowy? 🧠";
  }
  render();
  toast(msg);
}

function swapTask(id) {
  const t = taskById(id);
  const rand = seededRandom(`${Date.now()}`);
  const [replacement] = pickTasks(t.type, 1, rand, [...state.today.tasks, ...todayDone()]);
  if (!replacement) {
    toast("Brak innych zadań tego typu na dziś.");
    return;
  }
  state.today.tasks = state.today.tasks.map((tid) => (tid === id ? replacement : tid));
  save();
  render();
}

app.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn || btn.tagName === "INPUT") return;
  const { action, value, id } = btn.dataset;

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
        state.settings.mindOff = state.answers.puzzles === 0 ? state.settings.mindOff : false;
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
    case "done":
      completeTask(id);
      return;
    case "play":
      openGame(taskById(id).game, id);
      break;
    case "play-free":
      openGame(btn.dataset.game);
      break;
    case "game-level":
      currentGame.level = Number(value);
      break;
    case "game-start":
      view = "game";
      break;
    case "swap":
      swapTask(id);
      return;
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
  if (action === "weak") {
    state.today.weak = e.target.checked;
  } else if (action === "contrast") {
    state.settings.contrast = e.target.checked;
  } else if (action === "mind-off") {
    state.settings.mindOff = e.target.checked;
    state.today = null;
  } else {
    return;
  }
  save();
  render();
});

render();
