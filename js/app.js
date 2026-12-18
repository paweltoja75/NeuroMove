import { STATS, QUIZ, PROFILES, TASKS, pickProfile } from "./data.js";

const STORAGE_KEY = "neuromove.v1";
const XP_PER_STAT_LEVEL = 50;
const XP_ATOMIC = 5;
const XP_STANDARD = 10;

const app = document.getElementById("app");

// ---------- Stan ----------

function defaultState() {
  return {
    answers: null,
    profile: null,
    settings: { fontScale: 1, contrast: false, mindOff: false },
    xp: Object.fromEntries(Object.keys(STATS).map((k) => [k, 0])),
    history: {}, // "RRRR-MM-DD": { xp, done: [taskId] }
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
    };
  } catch {
    return defaultState();
  }
}

let state = loadState();
let quizStep = 0;
let quizAnswers = {};
let view = state.profile ? "dashboard" : "welcome";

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
  if (state.today?.date === key) return;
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
  ];
}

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
      <div class="task-meta">${t.type === "body" ? "Ciało" : "Umysł"} · ${s.icon} ${esc(s.name)}${done ? "" : ` · +${weak ? XP_ATOMIC : XP_STANDARD} pkt`}</div>
      <h3>${esc(t.title)}</h3>
      <p class="task-text">${esc(weak ? t.atomic : t.standard)}</p>
      <div class="task-actions">
        ${
          done
            ? `<span class="done-label">✔ Zrobione</span>`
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

function render() {
  applySettings();
  const views = {
    welcome: renderWelcome,
    quiz: renderQuiz,
    result: renderResult,
    dashboard: renderDashboard,
    settings: renderSettings,
  };
  app.innerHTML = views[view]();
  window.scrollTo(0, 0);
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
  const key = dateKey();
  const gained = state.today.weak ? XP_ATOMIC : XP_STANDARD;
  const day = state.history[key] ?? { xp: 0, done: [] };
  if (day.done.includes(id)) return;
  const levelBefore = Math.floor(state.xp[t.stat] / XP_PER_STAT_LEVEL);
  day.done.push(id);
  day.xp += gained;
  state.history[key] = day;
  state.xp[t.stat] += gained;
  save();

  const levelAfter = Math.floor(state.xp[t.stat] / XP_PER_STAT_LEVEL);
  const statName = STATS[t.stat].name;
  const mindLeft = state.today.tasks.some((tid) => taskById(tid).type === "mind" && !day.done.includes(tid));
  let msg = `Brawo! +${gained} pkt do: ${statName}.`;
  if (levelAfter > levelBefore) msg = `Nowy poziom! ${statName}: poziom ${levelAfter + 1} ⭐`;
  else if (t.type === "body" && mindLeft) msg += " Teraz może coś dla głowy? 🧠";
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
