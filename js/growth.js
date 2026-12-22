// NeuroMove — zakładka „Rozwój”: mapa systemów, karty na dziś, ścieżki i dylematy „Dwie strony”.
// Treści są w js/growth-data.js. Stan trzymamy w state.growth (tylko na urządzeniu).
//
// Dobór jest jawny: każda karta mówi, dlaczego się pojawiła. Wyborów w dylematach nie zapisujemy.
import { SYSTEMS, INTERESTS, HEADLINES, CONCEPTS, PATHS, DILEMMAS, LIBRARY } from "./growth-data.js";

const DAY_CONCEPTS = 4; // kart z pojęciami dziennie, do tego 1 dylemat
const RETURN_DAYS = [1, 7, 30, 90]; // po ilu dniach wraca pojęcie po kolejnych dobrych odpowiedziach
const LIKED_MIN = 2;

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const zl = (n) => `${Math.round(n).toLocaleString("pl-PL")} zł`;

export function growthDefaults() {
  return {
    found: false, // czy była zabawa „Co otwierasz najpierw?”
    likes: {}, // zainteresowanie → siła (rośnie po wyborach i przeczytanych kartach)
    concepts: {}, // pojęcie → { step, due, seen: [zainteresowania], blind }
    tries: {}, // system → [dobre, wszystkie]
    points: {}, // system → punkty (3 punkty = poziom)
    paths: {}, // ukończone ścieżki → data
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

  function whyText(cid, i, reason) {
    const c = CONCEPTS[cid];
    if (reason === "blind") return `wraca, bo ostatnio była tu pewna, ale błędna odpowiedź`;
    if (reason === "due") return `powtórka: ${c.name}`;
    if (reason === "outside") return `coś spoza Twoich tematów, dla równowagi`;
    const bits = [];
    if (liked().includes(i)) bits.push(`lubisz: ${INTERESTS[i].name}`);
    if (c.sys === weakest() && g.tries[c.sys]) bits.push(`ćwiczysz: ${SYSTEMS[c.sys].name}`);
    return bits.join(", ") || "nowa idea";
  }

  function buildDay() {
    const today = dateKey();
    const ids = Object.keys(CONCEPTS);
    const weak = weakest();
    const items = [];
    const add = (cid, reason) => {
      const i = variant(cid, reason === "outside");
      const outside = reason === "outside" && liked().includes(i) ? "new" : reason;
      items.push({ k: "c", c: cid, i, why: whyText(cid, i, outside) });
    };
    const used = (cid) => items.some((x) => x.c === cid);
    ids
      .filter((c) => g.concepts[c] && g.concepts[c].due <= today)
      .sort((a, b) => Number(Boolean(g.concepts[b].blind)) - Number(Boolean(g.concepts[a].blind)) || g.concepts[a].due.localeCompare(g.concepts[b].due))
      .slice(0, 2)
      .forEach((c) => add(c, g.concepts[c].blind ? "blind" : "due"));
    const score = (c) => (CONCEPTS[c].sys === weak ? 1 : 0) + (g.concepts[c] ? 0 : 2) + Math.random();
    const rest = ids.filter((c) => !used(c)).sort((a, b) => score(b) - score(a));
    while (items.length < DAY_CONCEPTS) add(rest.shift(), items.length === DAY_CONCEPTS - 1 && liked().length ? "outside" : "new");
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
    if (ok) g.points[sys] = (g.points[sys] ?? 0) + 1;
  }

  function recordConcept(cid, i, ok, sure) {
    const c = g.concepts[cid] ?? { step: 0, seen: [], blind: false };
    if (ok && c.blind) {
      g.log.unshift({ date: dateKey(), text: `Niedawno myliło Cię „${CONCEPTS[cid].name}”. Dziś widzisz to od razu.` });
      g.log = g.log.slice(0, 20);
    }
    c.blind = !ok && (sure || c.blind);
    c.step = ok ? c.step + 1 : 0;
    c.due = addDays(ok ? RETURN_DAYS[Math.min(c.step, RETURN_DAYS.length) - 1] : 1);
    if (!c.seen.includes(i)) c.seen.push(i);
    g.concepts[cid] = c;
    if (ok) g.likes[i] = Math.min(9, (g.likes[i] ?? 0) + 0.25);
    record(CONCEPTS[cid].sys, ok);
  }

  // ---------- Sesje ----------

  const cStep = (it) => ({ t: "c", c: it.c, i: it.i, why: it.why });
  const dSteps = (d) => ["a", "b", "mirror", "how", "sides", "end"].map((p) => ({ t: "d", d, p }));

  function start(kind, arg) {
    if (kind === "find") run = { kind, steps: HEADLINES.map((h) => ({ t: "h", h })) };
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
    if (run.n >= run.steps.length) {
      if (run.kind === "find") {
        g.found = true;
        g.today = null;
      } else if (run.kind === "path") {
        const sys = PATHS[run.id].sys;
        if (!g.paths[run.id]) g.points[sys] = (g.points[sys] ?? 0) + 2;
        g.paths[run.id] = dateKey();
      }
      if (run.kind !== "find") env.onDone(run.kind === "day" ? 10 : 5);
    }
    save();
    draw();
  }

  function close() {
    if (run?.kind !== "path") sel = weakest();
    run = null;
    draw();
  }

  // ---------- Widok sesji ----------

  const why = (w, d, s) =>
    `<div class="gr-why"><p>${w}</p>${d ? `<p><strong>Na co dzień:</strong> ${d}</p>` : ""}${s ? `<p class="small">Źródło: ${s}</p>` : ""}</div>`;
  const opts = (o, sel_, good) =>
    `<div class="gr-opts">${o
      .map((t, n) => {
        if (sel_ === undefined) return `<button class="btn" data-g="opt" data-v="${n}">${t}</button>`;
        if (good === undefined) return n === sel_ ? `<button class="btn picked" disabled>${t}</button>` : "";
        if (n === good) return `<button class="btn good" disabled>✔ ${t}</button>`;
        return n === sel_ ? `<button class="btn bad" disabled>Twój wybór: ${t}</button>` : "";
      })
      .join("")}</div>`;
  const nextBtn = (t = "Dalej") => `<button class="btn big center-text" data-g="next">${t}</button>`;

  function question(q, st, o = {}) {
    if (st.sel === undefined) return `<h2>${q.q}</h2>${opts(q.o)}`;
    if (o.sure && st.sure === undefined)
      return `<h2>${q.q}</h2>${opts(q.o, st.sel)}
        <p><strong>Na ile to wiesz?</strong></p>
        <div class="gr-opts"><button class="btn" data-g="sure" data-v="1">Wiem na pewno</button><button class="btn" data-g="sure" data-v="0">Raczej zgaduję</button></div>`;
    const wrong = st.sel !== q.a;
    const note = o.sure && wrong && st.sure ? `<p><strong>Masz tu odkrycie:</strong> to coś, co wydawało się pewne. Wróci jutro na innym przykładzie.</p>` : "";
    return `<h2>${q.q}</h2>${opts(q.o, st.sel, q.a)}${why(q.w, q.d, q.s)}${note}${nextBtn()}`;
  }

  function conceptOf(s) {
    const c = CONCEPTS[s.c];
    return { ...c.v[s.i], d: c.tip };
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
    const lvl = run.kind === "path" ? `<p>${SYSTEMS[PATHS[run.id].sys].name}: poziom ${run.was} → ${level(PATHS[run.id].sys)}</p>` : "";
    const title = run.kind === "day" ? "Na dziś wystarczy" : run.kind === "path" ? "Ścieżka ukończona" : "Dylemat ukończony";
    return `<h2>${title}</h2>${result}${lvl}
      <div class="gr-why"><p><strong>Co dalej i dlaczego:</strong> ${SYSTEMS[w].name}, bo tu masz teraz najwięcej do zyskania. Zawsze możesz wybrać inaczej.</p></div>
      <button class="btn big center-text" data-g="close">Wróć do mapy</button>`;
  }

  function stepMeta(s) {
    if (!s) return { color: "#24302c", label: "" };
    if (s.t === "c") return { color: SYSTEMS[CONCEPTS[s.c].sys].color, label: `${INTERESTS[s.i].icon} ${INTERESTS[s.i].name}`, why: s.why };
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
    const blind = Object.keys(g.concepts).filter((c) => g.concepts[c].blind);
    root.innerHTML = `
      <header class="topbar"><div class="title">Rozwój</div></header>
      <section class="card">${day}</section>
      <section class="card">
        <h2>Jak działa świat</h2>
        <div class="gr-net"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 16 80 33V67L50 84 20 67V33Z${Object.values(POS).map((p) => `M50 50L${p}`).join("")}"/></svg><b>Ty</b>
          ${Object.keys(SYSTEMS).map((k) => `<button data-g="sys" data-v="${k}" aria-pressed="${k === sel}" style="left:${POS[k][0]}%;top:${POS[k][1]}%;--k:${SYSTEMS[k].color}">${SYSTEMS[k].name.replace(" w ", " w&nbsp;")}<span>poziom ${level(k)}</span></button>`).join("")}</div>
        <div class="gr-det" style="--k:${s.color}"><h3>${s.icon} ${s.name}</h3><p>${s.info}</p><p><strong>Tłumaczą:</strong> ${s.people}</p>
          ${paths.map(([id, p]) => `<button class="btn" data-g="path" data-v="${id}"><strong>${g.paths[id] ? "✔ " : "▶ "}${p.name}</strong><br>${p.steps.length} ${p.steps.length > 4 ? "kroków" : "kroki"}</button>`).join("") || "<p>Ten system ćwiczysz na razie w kartach na dziś. Ścieżka jest w planie.</p>"}</div>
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
    if (s.t === "c") recordConcept(s.c, s.i, ok, run.st.sure);
    else record(PATHS[run.id].sys, ok);
    save();
  }

  const act = {
    find: () => start("find"),
    day: () => { if (g.today?.date !== dateKey()) buildDay(); start("day"); },
    path: (v) => start("path", v),
    dil: (v) => start("dil", v),
    close,
    next,
    show: () => { run.st.show = true; draw(true); },
    sys: (v) => { sel = v; draw(true); },
    like: (v) => { g.likes[v] = liked().includes(v) ? 0 : 3; save(); draw(true); },
    head: (v) => { g.likes[v] = (g.likes[v] ?? 0) + LIKED_MIN; next(); },
    sure: (v) => { run.st.sure = v === "1"; answer(run.steps[run.n]); draw(true); },
    opt: (v) => {
      const s = run.steps[run.n];
      if (s.t === "d") {
        run.picks[s.p] = Number(v);
        return next();
      }
      run.st.sel = Number(v);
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
