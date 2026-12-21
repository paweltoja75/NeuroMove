// NeuroMove — mechanika mini-gier dla umysłu.
// Każda gra: play(root, { level, short, onFinish }) rysuje się w `root` i zwraca funkcję sprzątającą.
// level: 1 (łatwy), 2 (średni), 3 (trudny). short: krótka wersja na słabszy dzień.
// onFinish({ stars: 1–3, summary }) — wywoływane raz, na końcu gry.
// Zasady przyjazne seniorom: brak limitu czasu, duże pola, pomyłka niczego nie kasuje.

export const LEVEL_NAMES = ["Łatwy", "Średni", "Trudny"];

const rnd = (n) => Math.floor(Math.random() * n);
const pick = (list) => list[rnd(list.length)];

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function starsFor(mistakes, threeStarMax, twoStarMax) {
  if (mistakes <= threeStarMax) return 3;
  if (mistakes <= twoStarMax) return 2;
  return 1;
}

// Wspólny szkielet: obsługa kliknięć w elementy z data-g, timery anulowane przy wyjściu.
function setup(root, onTap) {
  let alive = true;
  const timers = new Set();
  const later = (fn, ms) => {
    const t = setTimeout(() => {
      timers.delete(t);
      if (alive) fn();
    }, ms);
    timers.add(t);
  };
  const handler = (e) => {
    const el = e.target.closest("[data-g]");
    if (el && root.contains(el) && !el.disabled) onTap(el.dataset.g, el);
  };
  root.addEventListener("click", handler);
  const cleanup = () => {
    alive = false;
    timers.forEach(clearTimeout);
    root.removeEventListener("click", handler);
  };
  return { later, cleanup };
}

// Gra z pytaniami i 3 odpowiedziami (liczenie, ciągi).
function quizGame(root, { count, makeQuestion, onFinish, label }) {
  let index = 0;
  let wrong = 0;
  let answered = null; // { chosen, correct }
  let q = makeQuestion();

  function draw() {
    root.innerHTML = `
      <p class="game-status">${label} ${index + 1} z ${count}</p>
      <div class="question" aria-live="polite">${q.text}</div>
      ${q.prompt ? `<p class="game-prompt">${q.prompt}</p>` : ""}
      <div class="answers ${q.optionClass ? "words" : ""}">
        ${q.options
          .map((opt) => {
            let cls = "";
            if (answered) {
              if (String(opt) === String(q.answer)) cls = "right";
              else if (String(opt) === answered.chosen) cls = "wrong";
            }
            return `<button class="btn answer ${q.optionClass ?? ""} ${cls}" data-g="${opt}" ${answered ? "disabled" : ""}>${opt}</button>`;
          })
          .join("")}
      </div>
      <p class="feedback">${
        answered ? (answered.correct ? "Dobrze! 👍" : `Prawidłowa odpowiedź: <strong>${q.answer}</strong>`) : "&nbsp;"
      }</p>`;
  }

  const { later, cleanup } = setup(root, (value) => {
    if (answered) return;
    const correct = value === String(q.answer);
    if (!correct) wrong++;
    answered = { chosen: value, correct };
    draw();
    later(() => {
      index++;
      if (index >= count) {
        onFinish({
          stars: starsFor(wrong, 0, Math.floor(count / 2)),
          summary: `Dobre odpowiedzi: ${count - wrong} z ${count}.`,
        });
        return;
      }
      answered = null;
      q = makeQuestion();
      draw();
    }, correct ? 900 : 2000);
  });

  draw();
  return cleanup;
}

function optionsAround(answer, spread) {
  const set = new Set([answer]);
  while (set.size < 3) {
    const delta = 1 + rnd(spread);
    const candidate = answer + (Math.random() < 0.5 ? -delta : delta);
    if (candidate >= 0) set.add(candidate);
  }
  return shuffle([...set]);
}

// ---------- 1. Pary obrazków (Pamięć) ----------

const PAIR_SYMBOLS = ["🍎", "🌻", "🐟", "🏠", "⭐", "🚲", "🎈", "🐶", "🌙", "☕", "🔔", "🍐"];

function pairs(root, { level, short, onFinish }) {
  const count = short ? 3 : [3, 6, 8][level - 1];
  const symbols = shuffle(PAIR_SYMBOLS).slice(0, count);
  const cards = shuffle([...symbols, ...symbols]).map((symbol, i) => ({ i, symbol, open: false, found: false }));
  const cols = cards.length <= 6 ? 3 : 4;
  let first = null;
  let locked = false;
  let mistakes = 0;
  let found = 0;

  function draw() {
    root.innerHTML = `
      <p class="game-status">Znalezione pary: <strong>${found} z ${count}</strong></p>
      <div class="pairs-grid" style="--cols:${cols}">
        ${cards
          .map((c) => {
            const visible = c.open || c.found;
            return `<button class="pair-card ${visible ? "open" : ""} ${c.found ? "found" : ""}" data-g="${c.i}"
              aria-label="${visible ? c.symbol : `Zakryta karta ${c.i + 1}`}" ${c.found ? "disabled" : ""}>${visible ? c.symbol : "?"}</button>`;
          })
          .join("")}
      </div>
      <p class="feedback">${locked ? "To nie para — zapamiętaj, co gdzie leży." : "&nbsp;"}</p>`;
  }

  const { later, cleanup } = setup(root, (value) => {
    if (locked) return;
    const card = cards[Number(value)];
    if (card.open || card.found) return;
    card.open = true;
    if (!first) {
      first = card;
      draw();
      return;
    }
    const a = first;
    first = null;
    if (a.symbol === card.symbol) {
      a.found = card.found = true;
      a.open = card.open = false;
      found++;
      draw();
      if (found === count) {
        later(
          () =>
            onFinish({
              stars: starsFor(mistakes, count, count * 2),
              summary: `Wszystkie pary znalezione! Nietrafione odkrycia: ${mistakes}.`,
            }),
          700
        );
      }
    } else {
      mistakes++;
      locked = true;
      draw();
      later(() => {
        a.open = card.open = false;
        locked = false;
        draw();
      }, 1400);
    }
  });

  draw();
  return cleanup;
}

// ---------- 2. Powtórz kolejność (Pamięć) ----------

const SEQ_TILES = [
  { symbol: "●", name: "Koło", cls: "t0" },
  { symbol: "▲", name: "Trójkąt", cls: "t1" },
  { symbol: "■", name: "Kwadrat", cls: "t2" },
  { symbol: "★", name: "Gwiazda", cls: "t3" },
];

function sequence(root, { level, short, onFinish }) {
  const rounds = short ? 2 : 3;
  const startLength = [2, 3, 4][level - 1];
  const speed = [1000, 800, 600][level - 1];
  let round = 0;
  let seq = [];
  let pos = 0;
  let lit = -1;
  let phase = "show"; // show | input | pause
  let retried = false;
  let mistakes = 0;
  let message = "";

  const newSequence = (length) => Array.from({ length }, () => rnd(SEQ_TILES.length));

  function draw() {
    const status =
      phase === "show" ? "Patrz uważnie…" : phase === "input" ? `Twoja kolej: ${pos} z ${seq.length}` : "&nbsp;";
    root.innerHTML = `
      <p class="game-status">Runda ${round + 1} z ${rounds} · ${seq.length} ${seq.length < 5 ? "pola" : "pól"}</p>
      <p class="seq-status" aria-live="polite">${status}</p>
      <div class="seq-grid">
        ${SEQ_TILES.map(
          (t, i) =>
            `<button class="seq-tile ${t.cls} ${lit === i ? "lit" : ""}" data-g="${i}" aria-label="${t.name}" ${
              phase !== "input" ? "disabled" : ""
            }>${t.symbol}</button>`
        ).join("")}
      </div>
      <p class="feedback">${message || "&nbsp;"}</p>
      ${phase === "input" && pos === 0 ? `<button class="btn ghost" data-g="replay">↻ Pokaż jeszcze raz</button>` : ""}`;
  }

  function show() {
    phase = "show";
    pos = 0;
    lit = -1;
    draw();
    let k = 0;
    const step = () => {
      if (k >= seq.length) {
        lit = -1;
        phase = "input";
        message = "";
        draw();
        return;
      }
      lit = seq[k];
      draw();
      later(() => {
        lit = -1;
        draw();
        k++;
        later(step, 300);
      }, speed);
    };
    later(step, 700);
  }

  function nextRound() {
    round++;
    if (round >= rounds) {
      onFinish({
        stars: starsFor(mistakes, 0, 2),
        summary: mistakes === 0 ? "Wszystkie rundy bez pomyłki!" : `Ukończone rundy: ${rounds}. Pomyłki: ${mistakes}.`,
      });
      return;
    }
    retried = false;
    seq = newSequence(startLength + round);
    show();
  }

  const { later, cleanup } = setup(root, (value) => {
    if (phase !== "input") return;
    if (value === "replay") {
      message = "";
      show();
      return;
    }
    const tile = Number(value);
    lit = tile;
    if (tile === seq[pos]) {
      pos++;
      if (pos === seq.length) {
        phase = "pause";
        message = "Dobrze! 👍";
        draw();
        later(() => {
          message = "";
          nextRound();
        }, 1100);
        return;
      }
      draw();
      later(() => {
        if (phase === "input") {
          lit = -1;
          draw();
        }
      }, 250);
      return;
    }
    mistakes++;
    phase = "pause";
    lit = -1;
    if (!retried) {
      retried = true;
      message = "Prawie! Popatrz jeszcze raz.";
      draw();
      later(() => {
        message = "";
        show();
      }, 1600);
    } else {
      message = "Nic nie szkodzi, idziemy dalej.";
      draw();
      later(() => {
        message = "";
        nextRound();
      }, 1600);
    }
  });

  seq = newSequence(startLength);
  show();
  return cleanup;
}

// ---------- 3. Liczenie w pamięci (Logika) ----------

function countingQuestion(level) {
  let text;
  let answer;
  if (level === 1) {
    const a = 1 + rnd(9);
    const b = 1 + rnd(9);
    if (Math.random() < 0.5) {
      text = `${a} + ${b}`;
      answer = a + b;
    } else {
      const [hi, lo] = a >= b ? [a + 5, b] : [b + 5, a];
      text = `${hi} − ${lo}`;
      answer = hi - lo;
    }
  } else if (level === 2) {
    const a = 10 + rnd(41);
    const b = 2 + rnd(19);
    if (Math.random() < 0.5) {
      text = `${a} + ${b}`;
      answer = a + b;
    } else {
      text = `${a + b} − ${b}`;
      answer = a;
    }
  } else if (Math.random() < 0.5) {
    const a = 2 + rnd(8);
    const b = 2 + rnd(8);
    text = `${a} × ${b}`;
    answer = a * b;
  } else {
    const a = 10 + rnd(21);
    const b = 2 + rnd(19);
    const c = 2 + rnd(Math.min(a + b - 2, 19));
    text = `${a} + ${b} − ${c}`;
    answer = a + b - c;
  }
  return { text: `${text} = ?`, answer, options: optionsAround(answer, level === 1 ? 3 : 5) };
}

function counting(root, { level, short, onFinish }) {
  return quizGame(root, {
    count: short ? 3 : 5,
    label: "Działanie",
    makeQuestion: () => countingQuestion(short ? 1 : level),
    onFinish,
  });
}

// ---------- 4. Dokończ ciąg (Logika) ----------

function patternQuestion(level) {
  let terms;
  if (level === 1) {
    const step = pick([1, 2, 5, 10]);
    const start = step * rnd(5) + 1 + rnd(3);
    terms = Array.from({ length: 5 }, (_, i) => start + i * step);
  } else if (level === 2) {
    const kind = rnd(3);
    if (kind === 0) {
      const step = pick([2, 3, 5]);
      const start = 30 + rnd(30);
      terms = Array.from({ length: 5 }, (_, i) => start - i * step);
    } else if (kind === 1) {
      const start = 1 + rnd(4);
      terms = Array.from({ length: 5 }, (_, i) => start * 2 ** i);
    } else {
      const step = pick([3, 4, 6]);
      const start = 1 + rnd(10);
      terms = Array.from({ length: 5 }, (_, i) => start + i * step);
    }
  } else {
    const kind = rnd(3);
    if (kind === 0) {
      // naprzemiennie +a, +b
      const a = 1 + rnd(3);
      const b = 4 + rnd(4);
      terms = [1 + rnd(10)];
      for (let i = 1; i < 6; i++) terms.push(terms[i - 1] + (i % 2 ? a : b));
    } else if (kind === 1) {
      // rosnący krok: +1, +2, +3…
      terms = [1 + rnd(10)];
      for (let i = 1; i < 5; i++) terms.push(terms[i - 1] + i);
    } else {
      // każda liczba to suma dwóch poprzednich
      terms = [1 + rnd(3), 1 + rnd(4)];
      while (terms.length < 6) terms.push(terms.at(-1) + terms.at(-2));
    }
  }
  const answer = terms.at(-1);
  const shown = terms.slice(0, -1);
  return {
    text: `${shown.join(", ")}, <span class="blank">?</span>`,
    answer,
    options: optionsAround(answer, level === 1 ? 3 : 4),
  };
}

function pattern(root, { level, short, onFinish }) {
  return quizGame(root, {
    count: short ? 3 : 4,
    label: "Ciąg",
    makeQuestion: () => patternQuestion(short ? 1 : level),
    onFinish,
  });
}

// ---------- 5. Znajdź inny (Koncentracja) ----------

const ODD_SETS = [
  // poziom 1: wyraźna różnica, siatka 3×3
  [["🍎", "🍌"], ["🐶", "🐱"], ["⭐", "🌙"], ["🚗", "🚲"], ["☀️", "☁️"], ["🌲", "🌻"]],
  // poziom 2: podobne obrazki, siatka 4×4
  [["🍎", "🍅"], ["🐟", "🐠"], ["😀", "😃"], ["🌕", "🌝"], ["🐝", "🐞"], ["🍊", "🍑"]],
  // poziom 3: podobne znaki, siatka 5×5
  [["b", "d"], ["6", "9"], ["O", "Q"], ["E", "F"], ["M", "N"], ["p", "q"], ["8", "3"]],
];

function oddone(root, { level, short, onFinish }) {
  const rounds = short ? 3 : 5;
  const lvl = short ? 1 : level;
  const size = [3, 4, 5][lvl - 1];
  const sets = shuffle(ODD_SETS[lvl - 1]);
  let round = 0;
  let mistakes = 0;
  let board;
  let solved = false;
  const marked = new Set();

  function newBoard() {
    const [common, odd] = shuffle(sets[round % sets.length]);
    const oddIndex = rnd(size * size);
    board = { common, odd, oddIndex };
    solved = false;
    marked.clear();
  }

  function draw() {
    root.innerHTML = `
      <p class="game-status">Plansza ${round + 1} z ${rounds}</p>
      <div class="odd-grid ${lvl === 3 ? "letters" : ""}" style="--cols:${size}">
        ${Array.from({ length: size * size }, (_, i) => {
          const isOdd = i === board.oddIndex;
          const cls = solved && isOdd ? "right" : marked.has(i) ? "wrong" : "";
          return `<button class="odd-cell ${cls}" data-g="${i}" aria-label="Pole ${i + 1}" ${solved ? "disabled" : ""}>${
            isOdd ? board.odd : board.common
          }</button>`;
        }).join("")}
      </div>
      <p class="feedback">${solved ? "Jest! 👍" : marked.size ? "To nie ten — szukaj dalej." : "&nbsp;"}</p>`;
  }

  const { later, cleanup } = setup(root, (value) => {
    if (solved) return;
    const i = Number(value);
    if (i !== board.oddIndex) {
      if (!marked.has(i)) mistakes++;
      marked.add(i);
      draw();
      return;
    }
    solved = true;
    draw();
    later(() => {
      round++;
      if (round >= rounds) {
        onFinish({
          stars: starsFor(mistakes, 0, 2),
          summary: mistakes === 0 ? "Wszystko znalezione bez pomyłki!" : `Plansze: ${rounds}. Pomyłki: ${mistakes}.`,
        });
        return;
      }
      newBoard();
      draw();
    }, 900);
  });

  newBoard();
  draw();
  return cleanup;
}

// ---------- 6. Kolor czy słowo (Koncentracja) ----------
// Test Stroopa bez pośpiechu: liczy się kolor liter, nie znaczenie słowa.

const COLORS = [
  { name: "czerwony", cls: "ink-red" },
  { name: "niebieski", cls: "ink-blue" },
  { name: "zielony", cls: "ink-green" },
  { name: "żółty", cls: "ink-yellow" },
];

function colorsQuestion(level) {
  const palette = level === 3 ? COLORS : COLORS.slice(0, 3);
  const ink = pick(palette);
  let word;
  if (level === 1) {
    word = "★★★★"; // na rozgrzewkę: same gwiazdki, bez mylącego słowa
  } else {
    // poziom 2: czasem słowo pasuje do koloru, poziom 3: zawsze myli
    const congruent = level === 2 && Math.random() < 0.35;
    word = (congruent ? ink : pick(palette.filter((c) => c !== ink))).name.toUpperCase();
  }
  return {
    prompt: "Jakim kolorem to napisano?",
    text: `<span class="stroop ${ink.cls}">${word}</span>`,
    answer: ink.name,
    options: shuffle(palette.map((c) => c.name)),
    optionClass: "word",
  };
}

function colors(root, { level, short, onFinish }) {
  return quizGame(root, {
    count: short ? 3 : 6,
    label: "Słowo",
    makeQuestion: () => colorsQuestion(short ? 1 : level),
    onFinish,
  });
}

// ---------- 7. Ułóż słowo (Słowa) ----------

const WORDS = [
  // poziom 1: krótkie słowa
  [["KOT", "🐱"], ["DOM", "🏠"], ["LAS", "🌲"], ["SER", "🧀"], ["RYBA", "🐟"], ["ŻABA", "🐸"], ["LODY", "🍦"], ["AUTO", "🚗"], ["KAWA", "☕"], ["PIES", "🐶"]],
  // poziom 2: 5–6 liter
  [["ZEGAR", "⏰"], ["KWIAT", "🌸"], ["SŁOŃCE", "☀️"], ["JABŁKO", "🍎"], ["ROWER", "🚲"], ["MLEKO", "🥛"], ["GITARA", "🎸"], ["CHLEB", "🍞"], ["OGIEŃ", "🔥"], ["KLUCZ", "🔑"]],
  // poziom 3: długie słowa
  [["TELEFON", "📞"], ["KAPELUSZ", "🎩"], ["TRUSKAWKA", "🍓"], ["SAMOLOT", "✈️"], ["BIEDRONKA", "🐞"], ["CZEKOLADA", "🍫"], ["KALENDARZ", "📅"], ["PARASOL", "☂️"], ["KSIĄŻKA", "📚"], ["MOTYL", "🦋"]],
];

function scramble(word) {
  const letters = [...word];
  for (let tries = 0; tries < 20; tries++) {
    const mixed = shuffle(letters);
    if (mixed.join("") !== word) return mixed;
  }
  return letters.reverse();
}

function anagram(root, { level, short, onFinish }) {
  const rounds = short ? 3 : 4;
  const lvl = short ? 1 : level;
  const words = shuffle(WORDS[lvl - 1]).slice(0, rounds);
  let round = 0;
  let mistakes = 0;
  let tries = 0;
  let letters; // [{ ch, used }]
  let built; // indeksy liter w kolejności dotknięć
  let phase; // input | right | reveal | wrong
  const [word, hint] = [() => words[round][0], () => words[round][1]];

  function newRound() {
    letters = scramble(word()).map((ch) => ({ ch, used: false }));
    built = [];
    tries = 0;
    phase = "input";
  }

  function draw() {
    const target = word();
    const slots = [...target]
      .map((ch, i) => {
        const shown = phase === "reveal" ? ch : built[i] !== undefined ? letters[built[i]].ch : "";
        const cls = phase === "right" ? "right" : phase === "wrong" ? "wrong" : phase === "reveal" ? "reveal" : "";
        return `<span class="slot ${cls}">${shown || "&nbsp;"}</span>`;
      })
      .join("");
    const feedback = {
      input: tries ? "Spróbuj jeszcze raz." : "&nbsp;",
      right: "Dobrze! 👍",
      wrong: "To nie to słowo — spróbuj jeszcze raz.",
      reveal: `To słowo: <strong>${target}</strong>`,
    }[phase];
    root.innerHTML = `
      <p class="game-status">Słowo ${round + 1} z ${rounds}</p>
      <div class="hint" aria-hidden="true">${hint()}</div>
      <div class="slots" aria-label="Ułożone litery">${slots}</div>
      <div class="letters">
        ${letters
          .map(
            (l, i) =>
              `<button class="btn letter-btn" data-g="${i}" ${l.used || phase !== "input" ? "disabled" : ""}>${l.ch}</button>`
          )
          .join("")}
      </div>
      <p class="feedback">${feedback}</p>
      <button class="btn ghost" data-g="undo" ${built.length && phase === "input" ? "" : "disabled"}>⌫ Cofnij literę</button>`;
  }

  function next() {
    round++;
    if (round >= rounds) {
      onFinish({
        stars: starsFor(mistakes, 0, rounds),
        summary: mistakes === 0 ? "Wszystkie słowa ułożone bez pomyłki!" : `Słowa: ${rounds}. Pomyłki: ${mistakes}.`,
      });
      return;
    }
    newRound();
    draw();
  }

  const { later, cleanup } = setup(root, (value) => {
    if (phase !== "input") return;
    if (value === "undo") {
      const last = built.pop();
      if (last !== undefined) letters[last].used = false;
      draw();
      return;
    }
    const i = Number(value);
    if (letters[i].used) return;
    letters[i].used = true;
    built.push(i);
    if (built.length < letters.length) {
      draw();
      return;
    }
    const guess = built.map((k) => letters[k].ch).join("");
    if (guess === word()) {
      phase = "right";
      draw();
      later(next, 1000);
      return;
    }
    mistakes++;
    tries++;
    phase = tries >= 2 ? "reveal" : "wrong";
    draw();
    if (phase === "reveal") {
      later(next, 2200);
    } else {
      later(() => {
        letters.forEach((l) => (l.used = false));
        built = [];
        phase = "input";
        draw();
      }, 1500);
    }
  });

  newRound();
  draw();
  return cleanup;
}

export const PLAYERS = { pairs, sequence, counting, pattern, oddone, colors, anagram };
