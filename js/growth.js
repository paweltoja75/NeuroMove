// NeuroMove — zakładka „Rozwój”: mapa systemów, karty na dziś, ścieżki i dylematy „Dwie strony”.
// Treści są w js/growth-data.js. Stan trzymamy w state.growth (tylko na urządzeniu).
//
// Dobór jest jawny: każda karta mówi, dlaczego się pojawiła. Wyborów w dylematach nie zapisujemy.
import { SYSTEMS, INTERESTS, GOALS, HEADLINES, CONCEPTS, PATHS, MISSIONS, DILEMMAS, LIBRARY } from "./growth-data.js";

const DAY_CONCEPTS = 4; // kart z pojęciami dziennie, do tego 1 dylemat
const RETURN_DAYS = [1, 7, 30, 90]; // po ilu dniach wraca pojęcie po kolejnych dobrych odpowiedziach
const LIKED_MIN = 2;
const STAGES = ["poznaj", "zastosuj", "połącz"];

const pick = (list) => list[Math.floor(Math.random() * list.length)];
function shuffled(n) {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Poniedziałek tygodnia, w którym jest dzień „RRRR-MM-DD”.
function weekStart(key) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
const zl = (n) => `${Math.round(n).toLocaleString("pl-PL")} zł`;

export function growthDefaults() {
  return {
    found: false, // czy była zabawa „Co otwierasz najpierw?”
    likes: {}, // zainteresowanie → siła (rośnie po wyborach i przeczytanych kartach)
    concepts: {}, // pojęcie → { step, due, seen: [zainteresowania], blind }
    tries: {}, // system → [dobre, wszystkie]
    points: {}, // system → punkty (3 punkty = poziom)
    goal: null, // klucz z GOALS, wybiera go użytkownik
    week: null, // { start, sys: { system → [dobre, wszystkie] } }
    paths: {}, // ukończone ścieżki → data
    missions: {}, // ukończone misje → data (bez decyzji)
    dilemmas: {}, // ukończone dylematy → data (bez odpowiedzi)
    log: [], // odkrycia: { date, text }
    today: null, // { date, items, done }
  };
}

// env: { root, state, save, age, dateKey, addDays, onDone, onHome }
export function mountGrowth(env) {
  const { root, state, save, dateKey, addDays } = env;
  state.growth = { ...growthDefaults(), ...state.growth };
  const g = state.growth;
  const adult = env.age !== 0;
  const allowed = (i) => adult || !INTERESTS[i].adult;
  let sel; // wybrany system na mapie
  let run = null; // bieżąca sesja: { kind, steps, n, st, ok, asked, back }

  // ---------- Dobór ----------

  const level = (sys) => 1 + Math.floor((g.points[sys] ?? 0) / 3);
  function accuracy(sys) {
    const [ok, all] = g.tries[sys] ?? [0, 0];
    return (ok + 1) / (all + 2); // bez odpowiedzi: 50%
  }
  function weakest() {
    return Object.keys(SYSTEMS).sort((a, b) => accuracy(a) - accuracy(b) || level(a) - level(b))[0];
  }
  const liked = () =>
    Object.keys(INTERESTS)
      .filter((i) => allowed(i) && (g.likes[i] ?? 0) >= LIKED_MIN)
      .sort((a, b) => g.likes[b] - g.likes[a]);

  const goalSys = () => GOALS[g.goal]?.sys ?? [];

  function week() {
    const start = weekStart(dateKey());
    if (g.week?.start !== start) g.week = { start, sys: {} };
    return g.week.sys;
  }

  // Stopień wynika z liczby udanych powtórek: 1 poznaj, 2 zastosuj, 3 połącz.
  const stage = (cid) => Math.min(3, 1 + (g.concepts[cid]?.step ?? 0));

  // Wariant pojęcia: najpierw niewidziany i z ulubionej dziedziny; outside = celowo spoza ulubionych.
  function variant(cid, outside) {
    const seen = g.concepts[cid]?.seen ?? [];
    const all = Object.keys(CONCEPTS[cid].v).filter(allowed);
    const fav = liked();
    const pool = all.filter((i) => fav.includes(i) !== Boolean(outside));
    return (
      pick(pool.filter((i) => !seen.includes(i))) ?? pick(all.filter((i) => !seen.includes(i))) ?? pick(pool) ?? pick(all)
    );
  }

  // Pytanie na stopniu 2 i 3: { i, n }. Bez pytań dozwolonych dla wieku wracamy do stopnia 1.
  function harder(cid, lv) {
    if (lv === 3) return { i: CONCEPTS[cid].join.i, n: 0 };
    const seen = g.concepts[cid]?.seen ?? [];
    const all = CONCEPTS[cid].use.map((q, n) => ({ i: q.i, n })).filter((q) => allowed(q.i));
    const fresh = all.filter((q) => !seen.includes(`use${q.n}`));
    const pool = fresh.length ? fresh : all;
    return pick(pool.filter((q) => liked().includes(q.i))) ?? pick(pool);
  }

  function whyText(cid, i, reason) {
    const c = CONCEPTS[cid];
    if (reason === "blind") return `wraca, bo ostatnio była tu pewna, ale błędna odpowiedź`;
    if (reason === "due") return `powtórka: ${c.name}`;
    if (reason === "balance") return `dla równowagi, w tym tygodniu nie było jeszcze: ${SYSTEMS[c.sys].name}`;
    if (reason === "outside") return `coś spoza Twoich tematów, dla równowagi`;
    const bits = [];
    if (liked().includes(i)) bits.push(`lubisz: ${INTERESTS[i].name}`);
    if (goalSys().includes(c.sys)) bits.push(`Twój cel: ${GOALS[g.goal].name}`);
    else if (c.sys === weakest() && g.tries[c.sys]) bits.push(`ćwiczysz: ${SYSTEMS[c.sys].name}`);
    return bits.join(", ") || "nowa idea";
  }

  function buildDay() {
    const today = dateKey();
    const ids = Object.keys(CONCEPTS);
    const weak = weakest();
    const items = [];
    const add = (cid, reason) => {
      const lv = stage(cid);
      const { i, n } = lv === 1 ? { i: variant(cid, reason === "outside") } : harder(cid, lv);
      if (reason === "outside" && liked().includes(i)) reason = "new";
      if (reason === "new" && !goalSys().includes(CONCEPTS[cid].sys) && Object.keys(week()).length && missing(cid)) reason = "balance";
      items.push({ k: "c", c: cid, i, lv, n, why: whyText(cid, i, reason) });
    };
    // Systemu nie było w tym tygodniu ani na dzisiejszej liście.
    const missing = (cid) => !week()[CONCEPTS[cid].sys] && !items.some((x) => CONCEPTS[x.c].sys === CONCEPTS[cid].sys);
    const used = (cid) => items.some((x) => x.c === cid);
    ids
      .filter((c) => g.concepts[c] && g.concepts[c].due <= today)
      .sort((a, b) => Number(Boolean(g.concepts[b].blind)) - Number(Boolean(g.concepts[a].blind)) || g.concepts[a].due.localeCompare(g.concepts[b].due))
      .slice(0, 2)
      .forEach((c) => add(c, g.concepts[c].blind ? "blind" : "due"));
    // Najpierw systemy, których w tym tygodniu jeszcze nie było, potem cel, luka i nowe pojęcia.
    const score = (c) =>
      (missing(c) ? 3 : 0) + (goalSys().includes(CONCEPTS[c].sys) ? 2 : 0) + (CONCEPTS[c].sys === weak ? 1 : 0) + (g.concepts[c] ? 0 : 2) + Math.random();
    while (items.length < DAY_CONCEPTS) {
      const best = ids.filter((c) => !used(c)).map((c) => [score(c), c]).sort((a, b) => b[0] - a[0])[0][1];
      add(best, items.length === DAY_CONCEPTS - 1 && liked().length ? "outside" : "new");
    }
    const open = dilemmas().filter((d) => !g.dilemmas[d]);
    const fav = liked();
    const d = pick(open.filter((x) => fav.includes(DILEMMAS[x].i))) ?? pick(open);
    if (d) items.push({ k: "d", d });
    g.today = { date: today, items, done: 0 };
    save();
  }

  const dilemmas = () => Object.keys(DILEMMAS).filter((d) => adult || !DILEMMAS[d].adult);

  // ---------- Zapisywanie wyników ----------

  function record(sys, ok) {
    const [a, b] = g.tries[sys] ?? [0, 0];
    g.tries[sys] = [a + (ok ? 1 : 0), b + 1];
    const w = week();
    const [c, d] = w[sys] ?? [0, 0];
    w[sys] = [c + (ok ? 1 : 0), d + 1];
    if (ok) g.points[sys] = (g.points[sys] ?? 0) + 1;
  }

  function recordConcept({ c: cid, i, lv = 1, n }, ok, sure) {
    const c = g.concepts[cid] ?? { step: 0, seen: [], blind: false };
    const ready = !c.due || c.due <= dateKey(); // powtórka przed terminem nie przyspiesza awansu
    if (ok && c.blind) {
      g.log.unshift({ date: dateKey(), text: `Niedawno myliło Cię „${CONCEPTS[cid].name}”. Dziś widzisz to od razu.` });
      g.log = g.log.slice(0, 20);
    }
    c.blind = !ok && (sure || c.blind);
    if (!ok) {
      c.step = Math.max(0, Math.min(c.step, 2) - 1); // o stopień łatwiej
      c.due = addDays(1);
    } else if (ready) {
      c.step++;
      c.due = addDays(RETURN_DAYS[Math.min(c.step, RETURN_DAYS.length) - 1]);
    }
    const mark = lv === 1 ? i : lv === 2 ? `use${n}` : "join";
    if (!c.seen.includes(mark)) c.seen.push(mark);
    g.concepts[cid] = c;
    if (ok) g.likes[i] = Math.min(9, (g.likes[i] ?? 0) + 0.25);
    record(CONCEPTS[cid].sys, ok);
    if (lv === 3) record(CONCEPTS[cid].join.to, ok); // łączy dwa systemy
  }

  // ---------- Sesje ----------

  const cStep = (it) => ({ t: "c", c: it.c, i: it.i, lv: it.lv ?? 1, n: it.n, why: it.why });
  const dSteps = (d) => ["a", "b", "mirror", "how", "sides", "end"].map((p) => ({ t: "d", d, p }));

  function start(kind, arg) {
    if (kind === "find") run = { kind, steps: [...HEADLINES.map((h) => ({ t: "h", h })), { t: "goal" }] };
    if (kind === "goal") run = { kind, steps: [{ t: "goal" }] };
    if (kind === "mis") {
      const m = MISSIONS[arg];
      run = { kind, id: arg, steps: [{ t: "m", p: "intro" }, ...m.years.map((_, y) => ({ t: "m", p: "year", y })), { t: "m", p: "after" }, { t: "m", p: "explain" }], was: level(m.sys) };
      run.m = { v: { ...m.begin }, flow: m.flow, later: [], news: [], old: null };
    }
    if (kind === "day") {
      const left = g.today.items.slice(g.today.done);
      run = { kind, steps: left.flatMap((it) => (it.k === "c" ? [cStep(it)] : dSteps(it.d))) };
    }
    if (kind === "path") run = { kind, id: arg, steps: PATHS[arg].steps, was: level(PATHS[arg].sys) };
    if (kind === "dil") run = { kind, id: arg, steps: dSteps(arg) };
    Object.assign(run, { n: 0, st: {}, good: 0, asked: 0, picks: {} });
    draw();
  }

  // Zapis po każdym kroku dnia, żeby przerwana sesja wracała w tym samym miejscu.
  function next() {
    const s = run.steps[run.n];
    if (run.kind === "day" && (s.t === "c" || s.p === "end")) g.today.done++;
    if (s.p === "end") g.dilemmas[s.d] = dateKey();
    run.n++;
    run.st = {};
    const to = run.steps[run.n];
    if (to?.t === "m" && to.p !== "explain") missionYear(to);
    if (run.n >= run.steps.length) {
      if (run.kind === "find") {
        g.found = true;
        g.today = null;
      } else if (run.kind === "path") {
        const sys = PATHS[run.id].sys;
        if (!g.paths[run.id]) g.points[sys] = (g.points[sys] ?? 0) + 2;
        g.paths[run.id] = dateKey();
      }
      if (run.kind === "mis") {
        const sys = MISSIONS[run.id].sys;
        if (!g.missions[run.id]) g.points[sys] = (g.points[sys] ?? 0) + 2;
        g.missions[run.id] = dateKey();
      }
      if (run.kind === "goal") return close();
      if (run.kind !== "find") env.onDone(run.kind === "day" ? 10 : 5);
    }
    save();
    draw();
  }

  // Nowy rok misji: dochodzą odłożone skutki, zdarzenie i roczny ubytek wody.
  function missionYear(s) {
    const m = run.m;
    const due = m.later.filter((x) => s.p === "after" || x.year <= s.y);
    m.later = m.later.filter((x) => !due.includes(x));
    m.news = due.map((x) => x.w);
    m.old = { ...m.v };
    for (const x of due) {
      m.flow += x.flow ?? 0;
      shift(m.v, x.fx);
    }
    if (s.y) shift(m.v, { woda: m.flow });
    if (s.p === "year") shift(m.v, MISSIONS[run.id].years[s.y].event ?? {});
  }
  function shift(v, fx) {
    for (const k in fx) v[k] = Math.max(0, Math.min(100, v[k] + fx[k]));
  }

  function close() {
    if (run?.kind !== "path") sel = weakest();
    run = null;
    draw();
  }

  // ---------- Widok sesji ----------

  const why = (w, d, s) =>
    `<div class="gr-why"><p>${w}</p>${d ? `<p><strong>Na co dzień:</strong> ${d}</p>` : ""}${s ? `<p class="small">Źródło: ${s}</p>` : ""}</div>`;
  // order — kolejność odpowiedzi (losowa w pytaniach z dobrą odpowiedzią), out — już odrzucona odpowiedź.
  const opts = (o, sel_, good, order = o.map((_, n) => n), out) =>
    `<div class="gr-opts">${order
      .map((n) => {
        const t = o[n];
        if (n === out && n !== sel_) return `<button class="btn bad" disabled>Pierwszy wybór: ${t}</button>`;
        if (sel_ === undefined) return `<button class="btn" data-g="opt" data-v="${n}">${t}</button>`;
        if (good === undefined) return n === sel_ ? `<button class="btn picked" disabled>${t}</button>` : "";
        if (n === good) return `<button class="btn good" disabled>✔ ${t}</button>`;
        return n === sel_ ? `<button class="btn bad" disabled>Twój wybór: ${t}</button>` : "";
      })
      .join("")}</div>`;
  const nextBtn = (t = "Dalej") => `<button class="btn big center-text" data-g="next">${t}</button>`;

  function question(q, st, o = {}) {
    st.order ??= shuffled(q.o.length);
    if (st.sel === undefined)
      return `<h2>${q.q}</h2>${st.first === undefined ? "" : `<div class="gr-why"><p><strong>Jeszcze nie. Wskazówka:</strong> ${q.hint}</p></div>`}${opts(q.o, undefined, undefined, st.order, st.first)}`;
    if (o.sure && st.sure === undefined)
      return `<h2>${q.q}</h2>${opts(q.o, st.sel, undefined, st.order)}
        <p><strong>Na ile to wiesz?</strong></p>
        <div class="gr-opts"><button class="btn" data-g="sure" data-v="1">Wiem na pewno</button><button class="btn" data-g="sure" data-v="0">Raczej zgaduję</button></div>`;
    const wrong = (st.first ?? st.sel) !== q.a;
    const saved = st.first !== undefined && st.sel === q.a ? `<p><strong>Udało się ze wskazówką.</strong></p>` : "";
    const note = o.sure && wrong && st.sure ? `<p><strong>Masz tu odkrycie:</strong> to coś, co wydawało się pewne. Wróci jutro na innym przykładzie.</p>` : "";
    return `<h2>${q.q}</h2>${opts(q.o, st.sel, q.a, st.order, st.first)}${saved}${why(q.w, q.d, q.s)}${note}${nextBtn()}`;
  }

  function conceptOf(s) {
    const c = CONCEPTS[s.c];
    const q = s.lv === 3 ? c.join : s.lv === 2 ? c.use[s.n] : c.v[s.i];
    return { ...q, d: c.tip, hint: c.hint };
  }

  const goalList = () =>
    `<div class="gr-opts">${Object.entries(GOALS).map(([k, x]) => `<button class="btn" data-g="setgoal" data-v="${k}">${x.icon} ${x.name}</button>`).join("")}</div>`;

  function gauges() {
    const { v, old } = run.m;
    return `<div class="gr-gauges">${Object.entries(MISSIONS[run.id].gauges)
      .map(([k, [icon, name]]) => {
        const diff = old ? v[k] - old[k] : 0;
        return `<div><p>${icon} ${name}: <strong>${v[k]}</strong>${diff ? ` (${diff > 0 ? "+" : "−"}${Math.abs(diff)})` : ""}</p><div class="gr-meter"><div style="width:${v[k]}%"></div></div></div>`;
      })
      .join("")}</div>`;
  }

  function mission(s) {
    const m = MISSIONS[run.id];
    const news = run.m.news.length ? `<div class="gr-why"><p><strong>Skutki wcześniejszych decyzji:</strong></p>${run.m.news.map((t) => `<p>${t}</p>`).join("")}</div>` : "";
    if (s.p === "intro") return `<h2>${m.icon} ${m.name}</h2><p>${m.intro}</p>${gauges()}<p class="small">Liczby są wymyślone, mechanizmy prawdziwe. Nie ma jednej dobrej drogi i nie zapisujemy Twoich decyzji.</p>${nextBtn("Obejmuję rządy")}`;
    if (s.p === "year") {
      const y = m.years[s.y];
      const flow = s.y && run.st.sel === undefined ? `<p class="small">W tym roku ${run.m.flow < 0 ? `ubyło ${-run.m.flow} wody` : "woda sama nie ubywa"}${y.event ? `, a deszcz dał ${y.event.woda}` : ""}.</p>` : "";
      if (run.st.sel === undefined) return `<p><strong>Rok ${s.y + 1} z ${m.years.length}</strong></p>${news}${flow}${gauges()}<h2>${y.q}</h2>${opts(y.o.map((x) => x.t))}`;
      const o = y.o[run.st.sel];
      return `<p><strong>Rok ${s.y + 1} z ${m.years.length}</strong></p><h2>${o.t}</h2><div class="gr-why"><p>${o.w}</p></div>${gauges()}${run.m.v.woda < 15 ? "<p><strong>Kranom brakuje wody. Po ulicach jeżdżą beczkowozy.</strong></p>" : ""}${nextBtn(s.y + 1 < m.years.length ? "Następny rok" : "Co było potem?")}`;
    }
    if (s.p === "after") {
      const v = Object.entries(run.m.v).sort((a, b) => b[1] - a[1]);
      const name = ([k]) => m.gauges[k][1].toLowerCase();
      return `<h2>Kilka lat później</h2>${news}${gauges()}<p>Najmocniejsza strona Twojego miasta: <strong>${name(v[0])}</strong>. Najsłabsza: <strong>${name(v[v.length - 1])}</strong>. Ktoś inny poświęciłby co innego.</p>${nextBtn()}`;
    }
    return `<h2>${m.explain.q}</h2>${run.st.show ? `<div class="gr-why"><p>${m.explain.w}</p><p><strong>Na co dzień:</strong> ${m.tip}</p></div>${nextBtn()}` : `<p>Wystarczą dwa zdania. Potem porównasz je z podpowiedzią.</p><button class="btn big center-text" data-g="show">Gotowe, porównaj</button>`}`;
  }

  function dilemma(s) {
    const d = DILEMMAS[s.d];
    const [first, second] = [run.picks.a, run.picks.b];
    if (s.p === "a" || s.p === "b")
      return `${s.p === "b" ? `<p><strong>Zamiana stron</strong></p>` : `<p>Tu nie ma dobrej odpowiedzi i nikt jej nie zapisze.</p>`}<h2>${d[s.p].q}</h2>${opts(d[s.p].o)}`;
    if (s.p === "mirror")
      return `<h2>${first === second ? "Ta sama zasada po obu stronach" : "Zasada zmieniła się razem z rolą"}</h2>
        <div class="gr-why"><p>Najpierw: <strong>${d.a.o[first]}</strong></p><p>Po zamianie: <strong>${d.b.o[second]}</strong></p></div>
        <p>${
          first === second
            ? "To znaczy, że trzymasz się zasady, a nie strony. Zobacz jednak, co powie ktoś, kto wybiera inaczej."
            : "Prawie każdemu się to zdarza i czasem jest ku temu dobry powód. Sprawdź: czy ten powód przekona też kogoś po drugiej stronie?"
        }</p>${nextBtn()}`;
    if (s.p === "how")
      return `<h2>${d.how.q}</h2>${run.st.show ? `<div class="gr-why"><p>${d.how.w}</p></div>${nextBtn()}` : `<p>Zdania „bo tak jest” się nie liczą. Wystarczą dwa kroki.</p><button class="btn big center-text" data-g="show">Gotowe, porównaj</button>`}`;
    if (s.p === "sides")
      return `<h2>Najmocniejsze zdanie każdej strony</h2>${d.sides.map(([t, w]) => `<div class="gr-why"><p><strong>${t}</strong></p><p>${w}</p></div>`).join("")}
        <p>Które z nich trudniej Ci odrzucić? Nie musisz zmieniać zdania.</p>${nextBtn("Zastanowione")}`;
    return `<h2>Dwie strony medalu: gotowe</h2><p>Nie chodziło o to, kto ma rację. Kto umie dobrze opowiedzieć cudze zdanie, tego trudniej nabrać, z każdej strony.</p>
      <div class="gr-why"><p><strong>Na dziś:</strong> powiedz komuś najlepszy argument strony, której nie popierasz.</p></div>${nextBtn()}`;
  }

  function simHtml(st) {
    const y = st.y ?? 10;
    const r = st.r ?? 8;
    const c = 100 * (1 + r / 100) ** y;
    const l = 100 + r * y;
    return `<p class="gr-num">${zl(c)}</p>
      <p class="small">Odsetki od odsetek</p><div class="gr-bar y" style="width:100%"></div>
      <p class="small">Odsetki tylko od pierwszych 100 zł: ${zl(l)}</p><div class="gr-bar" style="width:${(l / c) * 100}%"></div>
      <p><strong>Lata: ${y} · Procent rocznie: ${r}%</strong></p>`;
  }

  function stepBody(s) {
    const st = run.st;
    if (s.t === "h")
      return `<h2>Co otwierasz najpierw?</h2><p>Bez zastanowienia. Dzięki temu dobierzemy przykłady z Twojego świata.</p>
        <div class="gr-opts">${Object.entries(s.h).filter(([i]) => allowed(i)).map(([i, t]) => `<button class="btn" data-g="head" data-v="${i}">${t}</button>`).join("")}</div>`;
    if (s.t === "c") return question(conceptOf(s), st, { sure: true });
    if (s.t === "q") return question(s, st);
    if (s.t === "m") return mission(s);
    if (s.t === "goal") return `<h2>Po co chcesz się rozwijać?</h2><p>Dostaniesz więcej kart z tego tematu, ale co tydzień zajrzysz też do pozostałych. Cel zmienisz w każdej chwili.</p>${goalList()}`;
    if (s.t === "ch") return `<h2>${s.q}</h2>${opts(s.o, st.sel)}${st.sel === undefined ? "" : `<div class="gr-why"><p>${s.w}</p></div>${nextBtn()}`}`;
    if (s.t === "d") return dilemma(s);
    if (s.t === "sim")
      return `<h2>${s.q}</h2><p>Jednorazowa wpłata: 100 zł</p><div id="gr-sim">${simHtml(st)}</div>
        <label>Lata<input type="range" data-r="y" min="1" max="50" value="${st.y ?? 10}"></label>
        <label>Procent rocznie<input type="range" data-r="r" min="1" max="15" value="${st.r ?? 8}"></label>
        <p>Przez pierwsze lata prawie nie widać różnicy. Dlatego tak łatwo zrezygnować za wcześnie.</p>${nextBtn()}`;
    return st.show
      ? `<h2>${s.q}</h2><div class="gr-why"><p><strong>Twoja prognoza: ${st.p ?? 50}%.</strong> ${s.w}</p></div>${nextBtn()}`
      : `<h2>${s.q}</h2><p class="gr-num" id="gr-p">${st.p ?? 50}%</p><input type="range" data-r="p" aria-label="Szansa w procentach" min="0" max="100" step="5" value="${st.p ?? 50}"><button class="btn big center-text" data-g="show">Zapisz prognozę</button>`;
  }

  function endBody() {
    if (run.kind === "find") {
      const fav = liked();
      return `<h2>Wygląda na to, że to Twoje światy</h2>${fav.map((i) => `<p class="gr-like">${INTERESTS[i].icon} ${INTERESTS[i].name}</p>`).join("") || "<p>Masz szerokie zainteresowania, zaczniemy od wszystkiego po trochu.</p>"}
        <p>Zmienisz to w każdej chwili w „Twoich odkryciach”. Raz dziennie dostaniesz też coś spoza nich.</p><button class="btn big center-text" data-g="day">Pokaż karty na dziś</button>`;
    }
    const w = weakest();
    const result = run.asked ? `<p class="gr-num">${run.good} z ${run.asked}</p><p>dobrych odpowiedzi za pierwszym razem</p>` : "";
    const src = { path: PATHS, mis: MISSIONS }[run.kind]?.[run.id];
    const now = src && level(src.sys);
    const lvl = src ? `<p>${SYSTEMS[src.sys].name}: poziom ${now > run.was ? `${run.was} → ${now}` : now}</p>` : "";
    const again = run.kind === "mis" ? `<button class="btn big center-text" data-g="mis" data-v="${run.id}">Zagraj inaczej</button>` : "";
    const title = run.kind === "mis" ? "Misja ukończona" : run.kind === "day" ? "Na dziś wystarczy" : run.kind === "path" ? "Ścieżka ukończona" : "Dylemat ukończony";
    return `<h2>${title}</h2>${result}${lvl}
      <div class="gr-why"><p><strong>Co dalej i dlaczego:</strong> ${SYSTEMS[w].name}, bo tu masz teraz najwięcej do zyskania. Zawsze możesz wybrać inaczej.</p></div>
      ${again}
      <button class="btn big center-text" data-g="close">Wróć do mapy</button>`;
  }

  function stepMeta(s) {
    if (!s) return { color: "#24302c", label: "" };
    if (s.t === "c") {
      const c = CONCEPTS[s.c];
      const lv = s.lv ?? 1;
      const both = lv === 3 ? ` (${SYSTEMS[c.sys].name} + ${SYSTEMS[c.join.to].name})` : "";
      return { color: SYSTEMS[c.sys].color, label: `${INTERESTS[s.i].icon} ${INTERESTS[s.i].name}`, stage: `Stopień ${lv} z 3: ${STAGES[lv - 1]}${both}`, why: s.why };
    }
    if (s.t === "goal") return { color: "#24302c", label: "Twój cel" };
    if (s.t === "m") return { color: SYSTEMS[MISSIONS[run.id].sys].color, label: "Misja" };
    if (s.t === "d") return { color: "#4b3f72", label: `⚖️ Dwie strony: ${DILEMMAS[s.d].name}` };
    if (s.t === "h") return { color: "#24302c", label: "Odkrywamy, co Cię wciąga" };
    const sys = SYSTEMS[PATHS[run.id].sys];
    return { color: sys.color, label: `${sys.icon} ${PATHS[run.id].name}` };
  }

  function drawRun() {
    const s = run.steps[run.n];
    const m = stepMeta(s);
    root.innerHTML = `<section class="gr-run" style="--k:${m.color}">
      <div class="gr-head"><button class="btn" data-g="close">✕ Zakończ</button>
        <div class="gr-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${run.steps.length}" aria-valuenow="${run.n}"><div style="width:${(run.n / run.steps.length) * 100}%"></div></div></div>
      ${m.label ? `<p class="gr-label">${m.label}</p>` : ""}
      ${m.stage ? `<p class="small">${m.stage}</p>` : ""}
      ${m.why ? `<p class="small">Dlaczego to widzisz: ${m.why}</p>` : ""}
      <div class="gr-body">${s ? stepBody(s) : endBody()}</div>
    </section>`;
  }

  // ---------- Widok główny ----------

  const POS = { pie: [50, 16], dec: [80, 33], psy: [80, 67], lud: [50, 84], wsz: [20, 67], prz: [20, 33] };

  function drawHome() {
    if (g.found && g.today?.date !== dateKey()) buildDay();
    const s = SYSTEMS[sel];
    const left = g.today ? g.today.items.length - g.today.done : 0;
    const paths = Object.entries(PATHS).filter(([, p]) => p.sys === sel);
    const day = !g.found
      ? `<h2>Zacznijmy od Ciebie</h2><p>Pięć szybkich wyborów pokaże, na jakich przykładach najłatwiej Ci się myśli.</p><button class="btn primary big" data-g="find">Co mnie wciąga?</button>`
      : left
      ? `<h2>Karty na dziś</h2><p>Zostało: ${left} z ${g.today.items.length}. Kilka pytań z Twojego świata i jeden dylemat.</p><button class="btn primary big" data-g="day">▶ ${g.today.done ? "Kontynuuj" : "Zacznij"}</button>`
      : `<h2>Karty na dziś zrobione 🎉</h2><p class="muted">Jutro wrócą te, które warto utrwalić. Możesz jeszcze wybrać ścieżkę albo dylemat.</p>`;
    const w = week();
    const been = Object.keys(SYSTEMS).filter((k) => w[k]).length;
    const mine = goalSys().map((k) => w[k] ?? [0, 0]).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
    const goal = GOALS[g.goal];
    const weekCard = !g.found
      ? ""
      : `<section class="card"><h2>Twój cel i tydzień</h2>
        ${goal ? `<p><strong>${goal.icon} ${goal.name}</strong></p>${goal.sys.length ? `<p>${mine[1] ? `Dobre odpowiedzi na drodze do celu: ${mine[0]} z ${mine[1]} w tym tygodniu.` : "W tym tygodniu nie było jeszcze kart z tego tematu."}</p>` : ""}` : "<p>Wybierz, po co chcesz się rozwijać, a dobierzemy do tego więcej kart.</p>"}
        <p>Systemy poznawane w tym tygodniu: <strong>${been} z 6</strong></p>
        <ul class="gr-week">${Object.entries(SYSTEMS).map(([k, x]) => `<li>${w[k] ? "✔" : "○"} ${x.name}</li>`).join("")}</ul>
        <button class="btn" data-g="goal">${goal ? "Zmień cel" : "Wybierz cel"}</button></section>`;
    const known = Object.keys(CONCEPTS).filter((c) => CONCEPTS[c].sys === sel);
    const blind = Object.keys(g.concepts).filter((c) => g.concepts[c].blind);
    root.innerHTML = `
      <header class="topbar"><div class="title">Rozwój</div></header>
      <section class="card">${day}</section>
      ${weekCard}
      <section class="card">
        <h2>Jak działa świat</h2>
        <div class="gr-net"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 16 80 33V67L50 84 20 67V33Z${Object.values(POS).map((p) => `M50 50L${p}`).join("")}"/></svg><b>Ty</b>
          ${Object.keys(SYSTEMS).map((k) => `<button data-g="sys" data-v="${k}" aria-pressed="${k === sel}" style="left:${POS[k][0]}%;top:${POS[k][1]}%;--k:${SYSTEMS[k].color}">${SYSTEMS[k].name.replace(" w ", " w&nbsp;")}<span>poziom ${level(k)}</span></button>`).join("")}</div>
        <div class="gr-det" style="--k:${s.color}"><h3>${s.icon} ${s.name}</h3><p>${s.info}</p><p><strong>Tłumaczą:</strong> ${s.people}</p>
          <p><strong>Pojęcia:</strong></p>${known.map((c) => { const n = Math.min(3, g.concepts[c]?.step ?? 0); return `<p>${"●".repeat(n)}${"○".repeat(3 - n)} ${CONCEPTS[c].name}<span class="small"> (${n ? `zaliczone: ${STAGES[n - 1]}` : "przed Tobą"})</span></p>`; }).join("")}
          ${paths.map(([id, p]) => `<button class="btn" data-g="path" data-v="${id}"><strong>${g.paths[id] ? "✔ " : "▶ "}${p.name}</strong><br>${p.steps.length} ${p.steps.length > 4 ? "kroków" : "kroki"}</button>`).join("") || "<p>Ten system ćwiczysz na razie w kartach na dziś. Ścieżka jest w planie.</p>"}</div>
      </section>
      <section class="card">
        <h2>🧩 Misje</h2>
        <p class="muted small">Jeden trudny problem, kilka lat decyzji i skutki, które przychodzą z opóźnieniem.</p>
        <div class="stack">${Object.entries(MISSIONS).map(([k, x]) => `<button class="btn gr-row" data-g="mis" data-v="${k}">${x.icon} ${x.name}${g.missions[k] ? " ✔" : ""}</button>`).join("")}</div>
      </section>
      <section class="card">
        <h2>⚖️ Dwie strony</h2>
        <p class="muted small">Dylemat, zamiana ról i najmocniejszy argument każdej strony. Twoich wyborów nie zapisujemy.</p>
        <div class="stack">${dilemmas().map((d) => `<button class="btn gr-row" data-g="dil" data-v="${d}">${INTERESTS[DILEMMAS[d].i].icon} ${DILEMMAS[d].name}${g.dilemmas[d] ? " ✔" : ""}</button>`).join("")}</div>
      </section>
      <section class="card">
        <h2>Twoje odkrycia</h2>
        ${g.log.length ? g.log.slice(0, 5).map((x) => `<p class="success">${x.text}</p>`).join("") : `<p class="muted">Tu pojawi się to, co wcześniej Cię myliło, a teraz widzisz od razu.</p>`}
        ${blind.length ? `<p>Teraz pracujemy nad: <strong>${blind.map((c) => CONCEPTS[c].name).join(", ")}</strong>.</p>` : ""}
        <h3>Twoje światy</h3>
        <p class="muted small">Tak dobieramy przykłady. Dotknij, żeby zmienić. Zostaje tylko w tym telefonie.</p>
        <div class="gr-chips">${Object.keys(INTERESTS).filter(allowed).map((i) => `<button class="btn" data-g="like" data-v="${i}" aria-pressed="${liked().includes(i)}">${INTERESTS[i].icon} ${INTERESTS[i].name}</button>`).join("")}</div>
      </section>
      <section class="card">
        <h2>Biblioteka</h2>
        ${LIBRARY.map(([p, t, u, n]) => `<p><strong>${p}</strong><br>${u ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : t}<br><span class="muted small">${n ?? "Książka do kupienia lub wypożyczenia"}</span></p>`).join("")}
      </section>`;
  }

  function draw(keepScroll) {
    root.classList.toggle("running", Boolean(run));
    env.onHome(!run);
    if (run) drawRun();
    else drawHome();
    if (!keepScroll) window.scrollTo(0, 0);
  }

  // ---------- Zdarzenia ----------

  function answer(s) {
    const ok = run.st.sel === (s.t === "c" ? conceptOf(s).a : s.a);
    run.asked++;
    if (ok) run.good++;
    if (s.t === "c") recordConcept(s, ok, run.st.sure);
    else record(PATHS[run.id].sys, ok);
    save();
  }

  const act = {
    find: () => start("find"),
    day: () => { if (g.today?.date !== dateKey()) buildDay(); start("day"); },
    path: (v) => start("path", v),
    dil: (v) => start("dil", v),
    mis: (v) => start("mis", v),
    goal: () => start("goal"),
    setgoal: (v) => {
      g.goal = v;
      if (g.today && !g.today.done) g.today = null; // nierozpoczęte karty dobieramy od nowa
      next();
    },
    close,
    next,
    show: () => { run.st.show = true; draw(true); },
    sys: (v) => { sel = v; draw(true); },
    like: (v) => { g.likes[v] = liked().includes(v) ? 0 : 3; save(); draw(true); },
    head: (v) => { g.likes[v] = (g.likes[v] ?? 0) + LIKED_MIN; next(); },
    sure: (v) => {
      const s = run.steps[run.n];
      run.st.sure = v === "1";
      answer(s);
      // Pierwsza błędna odpowiedź: wskazówka i druga próba zamiast rozwiązania.
      if (run.st.sel !== conceptOf(s).a) {
        run.st.first = run.st.sel;
        run.st.sel = undefined;
      }
      draw(true);
    },
    opt: (v) => {
      const s = run.steps[run.n];
      if (s.t === "d") {
        run.picks[s.p] = Number(v);
        return next();
      }
      run.st.sel = Number(v);
      if (s.t === "m") {
        const o = MISSIONS[run.id].years[s.y].o[run.st.sel];
        run.m.old = { ...run.m.v };
        shift(run.m.v, o.fx);
        if (o.later) run.m.later.push({ ...o.later, year: s.y + o.later.after });
        return draw();
      }
      if (s.t === "q") answer(s);
      draw(true);
    },
  };

  root.onclick = (e) => {
    const b = e.target.closest("[data-g]");
    if (!b || b.disabled) return;
    const { g: a, v } = b.dataset;
    act[a](v);
    // Po przerysowaniu przywracamy fokus dla klawiatury i czytnika ekranu.
    if (a === "sys" || a === "like") root.querySelector(`[data-g="${a}"][data-v="${v}"]`)?.focus({ preventScroll: true });
  };
  root.oninput = (e) => {
    const k = e.target.dataset.r;
    if (!k) return;
    run.st[k] = Number(e.target.value);
    if (k === "p") root.querySelector("#gr-p").textContent = `${run.st.p}%`;
    else root.querySelector("#gr-sim").innerHTML = simHtml(run.st);
  };

  sel = weakest();
  draw();
  return () => { root.onclick = root.oninput = null; };
}
