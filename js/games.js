// NeuroMove — mechanika mini-gier dla umysłu.
// Każda gra: play(root, { level, short, onFinish }) rysuje się w `root` i zwraca funkcję sprzątającą.
// level: 1 (łatwy) … 5 (legendarny). short: krótka wersja na słabszy dzień.
// onFinish({ stars: 1–3, summary, score?, param? }) — wywoływane raz, na końcu gry.
// Gry z płynną trudnością (np. Błysk) dostają `param` z poprzedniej gry i zwracają nowy `param` oraz własny `score`.
// Zasady przyjazne seniorom: brak limitu czasu, duże pola, pomyłka niczego nie kasuje.

export const LEVEL_NAMES = ["Łatwy", "Średni", "Trudny", "Bardzo trudny", "Legendarny"];
export const MAX_LEVEL = LEVEL_NAMES.length;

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
function quizGame(root, { count, makeQuestion, onFinish, label, twoStarMax = Math.floor(count / 2), threeStarMax = 0 }) {
  let index = 0;
  let wrong = 0;
  let answered = null; // { chosen, correct }
  let hidden = false; // q.hideAfter: pytanie znika po tylu ms (wyższe poziomy)
  let q;

  function draw() {
    root.innerHTML = `
      <p class="game-status">${label} ${index + 1} z ${count}</p>
      <div class="question" aria-live="polite">${hidden && !answered ? q.hiddenText ?? "·" : q.text}</div>
      ${q.prompt ? `<p class="game-prompt">${q.prompt}</p>` : ""}
      <div class="answers ${q.optionClass ? "words" : ""}">
        ${q.options
          .map((opt) => {
            let cls = "";
            if (answered) {
              if (String(opt) === String(q.answer)) cls = "right";
              else if (String(opt) === answered.chosen) cls = "wrong";
            }
            const label = q.optionHtml?.[opt] ?? opt;
            return `<button class="btn answer ${q.optionClass ?? ""} ${cls}" data-g="${opt}" ${answered ? "disabled" : ""}>${label}</button>`;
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
          stars: starsFor(wrong, threeStarMax, twoStarMax),
          summary: `Dobre odpowiedzi: ${count - wrong} z ${count}.`,
        });
        return;
      }
      nextQuestion();
    }, correct ? 900 : 2000);
  });

  function nextQuestion() {
    answered = null;
    hidden = false;
    q = makeQuestion();
    draw();
    if (q.hideAfter) {
      const current = q;
      later(() => {
        if (q === current && !answered) {
          hidden = true;
          draw();
        }
      }, q.hideAfter);
    }
  }

  nextQuestion();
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

const PAIR_SYMBOLS = ["🍎", "🌻", "🐟", "🏠", "⭐", "🚲", "🎈", "🐶", "🌙", "☕", "🔔", "🍐", "🎸", "🦋", "🍇"];
// Bardzo trudny i legendarny: podobne do siebie obrazki.
const PAIR_SIMILAR = ["🍎", "🍅", "🍒", "🍓", "🐟", "🐠", "🐡", "🌕", "🌝", "🌞", "😀", "😃", "😄", "🐶", "🐕"];

function pairs(root, { level, short, onFinish }) {
  const count = short ? 3 : [3, 6, 8, 10, 12][level - 1];
  const symbols = shuffle(level >= 4 && !short ? PAIR_SIMILAR : PAIR_SYMBOLS).slice(0, count);
  const cards = shuffle([...symbols, ...symbols]).map((symbol, i) => ({ i, symbol, open: false, found: false }));
  const cols = cards.length <= 6 ? 3 : cards.length <= 16 ? 4 : 5;
  const showMs = [1400, 1200, 1000, 800, 600][short ? 0 : level - 1];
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
      }, showMs);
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
  const rounds = short ? 2 : level >= 4 ? 4 : 3;
  const startLength = [2, 4, 5, 6, 7][level - 1];
  const speed = [1000, 750, 600, 500, 380][level - 1];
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
  const r = (a, b) => a + rnd(b - a + 1); // liczba z przedziału [a, b]
  if (level === 1) {
    const a = r(1, 9);
    const b = r(1, 9);
    if (Math.random() < 0.5) {
      text = `${a} + ${b}`;
      answer = a + b;
    } else {
      const [hi, lo] = a >= b ? [a + 5, b] : [b + 5, a];
      text = `${hi} − ${lo}`;
      answer = hi - lo;
    }
  } else if (level === 2) {
    // dwucyfrowe z przekroczeniem dziesiątki
    const a = r(15, 69);
    const b = r(12, 39);
    if (Math.random() < 0.5) {
      text = `${a} + ${b}`;
      answer = a + b;
    } else {
      text = `${a + b} − ${b}`;
      answer = a;
    }
  } else if (level === 3) {
    const kind = rnd(3);
    if (kind === 0) {
      const a = r(3, 12);
      const b = r(3, 12);
      text = `${a} × ${b}`;
      answer = a * b;
    } else if (kind === 1) {
      const a = r(25, 80);
      const b = r(15, 45);
      const c = r(10, 40);
      text = `${a} + ${b} − ${c}`;
      answer = a + b - c;
    } else {
      const b = r(3, 9);
      answer = r(4, 15);
      text = `${answer * b} : ${b}`;
    }
  } else if (level === 4) {
    const kind = rnd(3);
    if (kind === 0) {
      const a = r(12, 29);
      const b = r(3, 9);
      text = `${a} × ${b}`;
      answer = a * b;
    } else if (kind === 1) {
      const a = r(4, 12);
      const b = r(4, 12);
      const c = r(11, 60);
      text = `${a} × ${b} + ${c}`;
      answer = a * b + c;
    } else {
      const a = r(120, 480);
      const b = r(85, 260);
      text = `${a} − ${b}`;
      answer = a - b;
    }
  } else {
    const kind = rnd(3);
    if (kind === 0) {
      const a = r(12, 25);
      const b = r(11, 19);
      text = `${a} × ${b}`;
      answer = a * b;
    } else if (kind === 1) {
      const a = r(6, 15);
      const b = r(6, 15);
      const c = r(3, 9);
      const d = r(3, 9);
      text = `${a} × ${b} − ${c} × ${d}`;
      answer = a * b - c * d;
    } else {
      const b = r(6, 15);
      answer = r(12, 40);
      const c = r(20, 90);
      text = `${answer * b} : ${b} + ${c}`;
      answer += c;
    }
  }
  // na wyższych poziomach podpowiedzi są bliżej dobrej odpowiedzi (trudniej zgadnąć)
  return { text: `${text} = ?`, answer, options: optionsAround(answer, [3, 5, 4, 3, 2][level - 1]) };
}

function counting(root, { level, short, onFinish }) {
  return quizGame(root, {
    count: short ? 3 : [5, 5, 6, 6, 8][level - 1],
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
    const kind = rnd(4);
    if (kind === 3) {
      // rosnący krok: +1, +2, +3…
      terms = [1 + rnd(10)];
      for (let i = 1; i < 5; i++) terms.push(terms[i - 1] + i);
    } else if (kind === 0) {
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
  } else if (level === 3) {
    const kind = rnd(4);
    if (kind === 3) {
      // mnożenie przez 3
      const a = 1 + rnd(3);
      terms = Array.from({ length: 5 }, (_, i) => a * 3 ** i);
    } else if (kind === 0) {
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
  } else if (level === 4) {
    const kind = rnd(4);
    const k = 1 + rnd(5);
    if (kind === 0) {
      // kwadraty: 1, 4, 9, 16… (od losowego miejsca)
      terms = Array.from({ length: 5 }, (_, i) => (i + k) ** 2);
    } else if (kind === 1) {
      // ×2, potem +1
      terms = [1 + rnd(4)];
      while (terms.length < 6) terms.push(terms.at(-1) * 2 + 1);
    } else if (kind === 2) {
      // dwa ciągi na przemian: +3 i −2
      const a = 2 + rnd(5);
      const b = 30 + rnd(10);
      terms = [a, b, a + 3, b - 2, a + 6, b - 4, a + 9];
    } else {
      // kroki rosną co 2: +2, +4, +6…
      terms = [1 + rnd(10)];
      for (let i = 1; i < 6; i++) terms.push(terms[i - 1] + 2 * i);
    }
  } else {
    const kind = rnd(4);
    if (kind === 0) {
      // liczby pierwsze
      const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
      const i = rnd(6);
      terms = primes.slice(i, i + 6);
    } else if (kind === 1) {
      // n² + n
      const k = 1 + rnd(4);
      terms = Array.from({ length: 6 }, (_, i) => (i + k) ** 2 + (i + k));
    } else if (kind === 2) {
      // ×2, potem −3
      terms = [5 + rnd(4)];
      while (terms.length < 6) terms.push(terms.at(-1) * 2 - 3);
    } else {
      // każda liczba to suma trzech poprzednich
      terms = [1, 1 + rnd(2), 2 + rnd(2)];
      while (terms.length < 7) terms.push(terms.at(-1) + terms.at(-2) + terms.at(-3));
    }
  }
  const answer = terms.at(-1);
  const shown = terms.slice(0, -1);
  return {
    text: `${shown.join(", ")}, <span class="blank">?</span>`,
    answer,
    options: optionsAround(answer, [3, 4, 4, 3, 3][level - 1]),
  };
}

function pattern(root, { level, short, onFinish }) {
  return quizGame(root, {
    count: short ? 3 : [4, 4, 5, 5, 6][level - 1],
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
  // poziom 4: polskie znaki i bliźniacze litery, siatka 6×6
  [["ę", "e"], ["ó", "o"], ["ś", "s"], ["ż", "z"], ["ł", "t"], ["R", "P"], ["C", "G"]],
  // poziom 5: prawie identyczne znaki, siatka 7×7
  [["O", "0"], ["l", "I"], ["8", "B"], ["5", "S"], ["Z", "2"], ["ć", "ċ"], ["rn", "m"]],
];

function oddone(root, { level, short, onFinish }) {
  const rounds = short ? 3 : 5;
  const lvl = short ? 1 : level;
  const size = [3, 4, 5, 6, 7][lvl - 1];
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
      <div class="odd-grid ${lvl >= 3 ? "glyphs" : ""} ${size >= 6 ? "dense" : ""}" style="--cols:${size}">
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
  const palette = level >= 3 ? COLORS : COLORS.slice(0, 3);
  const ink = pick(palette);
  let word;
  if (level === 1) {
    word = "★★★★"; // na rozgrzewkę: same gwiazdki, bez mylącego słowa
  } else {
    // poziom 2: słowo zwykle myli, od poziomu 3 zawsze
    const congruent = level === 2 && Math.random() < 0.25;
    word = (congruent ? ink : pick(palette.filter((c) => c !== ink))).name;
  }
  // od poziomu 4 czasem odwrotne pytanie: „Co jest napisane?”
  const readWord = level >= 4 && Math.random() < (level === 4 ? 0.3 : 0.5);
  const options = shuffle(palette.map((c) => c.name));
  // legendarny: napisy na przyciskach też są w mylących kolorach
  const optionHtml =
    level === 5
      ? Object.fromEntries(options.map((n) => [n, `<span class="${pick(palette.filter((c) => c.name !== n)).cls}">${n}</span>`]))
      : null;
  return {
    prompt: readWord ? "<strong>Co jest napisane?</strong>" : "Jakim kolorem to napisano?",
    text: `<span class="stroop ${ink.cls}">${word.toUpperCase()}</span>`,
    answer: readWord ? word : ink.name,
    options,
    optionHtml,
    optionClass: "word",
  };
}

function colors(root, { level, short, onFinish }) {
  return quizGame(root, {
    count: short ? 3 : [6, 6, 8, 10, 12][level - 1],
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
  // poziom 4: bardzo długie słowa
  [["TELEWIZOR", "📺"], ["HULAJNOGA", "🛴"], ["SŁONECZNIK", "🌻"], ["NIEDŹWIEDŹ", "🐻"], ["POMARAŃCZA", "🍊"], ["KOMPUTER", "💻"], ["LOKOMOTYWA", "🚂"], ["PINGWINEK", "🐧"], ["ARBUZOWY", "🍉"], ["ŚNIEGOWIEC", "☃️"]],
  // poziom 5: bardzo długie słowa bez obrazka-podpowiedzi
  [["PRZYJACIEL", ""], ["ZEGARMISTRZ", ""], ["TRAMPOLINA", ""], ["WIEWIÓRECZKA", ""], ["KRZYŻÓWKA", ""], ["MATEMATYKA", ""], ["PODRÓŻNIK", ""], ["ŁAMIGŁÓWKA", ""], ["CZEKOLADKA", ""], ["MOTOCYKLISTA", ""]],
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
  const rounds = short ? 3 : level >= 4 ? 5 : 4;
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
      <div class="hint" aria-hidden="true">${hint() || "❓"}</div>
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

// ---------- 8. Błysk (Szybkość) ----------
// Wzorowane na treningu szybkości przetwarzania z badania ACTIVE (Useful Field of View):
// pojazd w środku + gwiazdka na obrzeżu pokazane przez ułamek sekundy. Czas pokazu zmienia się
// schodkowo: 3 dobre odpowiedzi z rzędu = krócej, błąd = dłużej (celem jest ok. 80% trafień).
// Na odpowiedź nie ma limitu czasu.

const FLASH_TARGETS = [
  { symbol: "🚗", name: "samochód" },
  { symbol: "🚚", name: "ciężarówka" },
];
const FLASH_SLOTS = [0, 1, 2, 3, 5, 6, 7, 8]; // pola siatki 3×3 bez środka (4)
const FLASH_START = [800, 450, 280, 170, 100]; // ms, start dla poziomu 1–5, gdy gra jest nowa
const FLASH_MIN = 20;
const FLASH_MAX = 1500;

// Wynik 100–1500 (jak inne gry na 5 poziomach) z czasu pokazu w skali logarytmicznej:
// 1500 ms → 100, 300 ms → ok. 630, 100 ms → ok. 990, 20 ms → 1500.
export function flashScore(ms) {
  const t = (Math.log(FLASH_MAX) - Math.log(ms)) / (Math.log(FLASH_MAX) - Math.log(FLASH_MIN));
  return Math.round(Math.min(1500, Math.max(100, 100 + t * 1400)));
}

function flash(root, { level, short, param, onFinish }) {
  const trials = short ? 6 : 12;
  let ms = Math.min(FLASH_MAX, Math.max(FLASH_MIN, param ? param * 1.15 : FLASH_START[(short ? 1 : level) - 1]));
  const startMs = ms;
  let trial = 0;
  let streakOk = 0;
  let hadError = false;
  let correctCount = 0;
  let phase = "ready"; // ready | show | mask | center | where | feedback
  let t; // { target, slot }
  let answer = {};
  let message = "";

  function cell(i) {
    if (phase === "show") {
      if (i === 4) return `<span class="flash-target">${FLASH_TARGETS[t.target].symbol}</span>`;
      if (i === t.slot) return `<span class="flash-star">⭐</span>`;
      return "";
    }
    if (phase === "mask") return `<span class="flash-mask">▦</span>`;
    if (phase === "where") return i === 4 ? "" : `<button class="flash-pick" data-g="slot-${i}" aria-label="Pole ${i + 1}">?</button>`;
    if (phase === "feedback") {
      if (i === 4) return `<span class="flash-target">${FLASH_TARGETS[t.target].symbol}</span>`;
      if (i === t.slot) return `<span class="flash-star ok">⭐</span>`;
      if (i === answer.slot) return `<span class="flash-miss">✕</span>`;
    }
    return "";
  }

  function draw() {
    const prompt =
      phase === "ready" ? "Patrz na środek planszy."
      : phase === "center" ? "Co było w środku?"
      : phase === "where" ? "Gdzie była gwiazdka?"
      : "&nbsp;";
    root.innerHTML = `
      <p class="game-status">Pokaz ${Math.min(trial + 1, trials)} z ${trials} · ${Math.round(ms)} ms</p>
      <p class="game-prompt">${prompt}</p>
      <div class="flash-grid ${phase}">
        ${Array.from({ length: 9 }, (_, i) => `<div class="flash-cell ${i === 4 ? "mid" : ""}">${cell(i)}</div>`).join("")}
      </div>
      ${
        phase === "center"
          ? `<div class="answers words">${FLASH_TARGETS.map(
              (f, i) => `<button class="btn answer word" data-g="target-${i}">${f.symbol} ${f.name}</button>`
            ).join("")}</div>`
          : ""
      }
      ${phase === "ready" ? `<button class="btn primary big" data-g="go">Pokaż</button>` : ""}
      <p class="feedback">${message || "&nbsp;"}</p>`;
  }

  function runTrial() {
    t = { target: rnd(FLASH_TARGETS.length), slot: pick(FLASH_SLOTS) };
    answer = {};
    message = "";
    phase = "show";
    draw();
    later(() => {
      phase = "mask";
      draw();
      later(() => {
        phase = "center";
        draw();
      }, 350);
    }, ms);
  }

  function judge() {
    const ok = answer.target === t.target && answer.slot === t.slot;
    if (ok) {
      correctCount++;
      streakOk++;
      // Do pierwszego błędu schodzimy szybciej (co 2 trafienia), potem co 3.
      if (streakOk >= (hadError ? 3 : 2)) {
        ms = Math.max(FLASH_MIN, ms * 0.8);
        streakOk = 0;
      }
      message = "Dobrze! 👍";
    } else {
      streakOk = 0;
      hadError = true;
      ms = Math.min(FLASH_MAX, ms * 1.25);
      message = answer.target !== t.target ? `W środku był: ${FLASH_TARGETS[t.target].name}.` : "Gwiazdka była w zaznaczonym miejscu.";
    }
    phase = "feedback";
    draw();
    later(() => {
      trial++;
      if (trial >= trials) {
        const score = flashScore(ms);
        const stars = ms <= startMs * 0.8 ? 3 : ms <= startMs * 1.05 ? 2 : 1;
        onFinish({
          stars,
          score,
          param: Math.round(ms),
          summary: `Trafienia: ${correctCount} z ${trials}. Czas pokazu: ${Math.round(startMs)} → ${Math.round(ms)} ms.`,
        });
        return;
      }
      runTrial();
    }, ok ? 900 : 1800);
  }

  const { later, cleanup } = setup(root, (value) => {
    if (value === "go" && phase === "ready") {
      runTrial();
    } else if (value.startsWith("target-") && phase === "center") {
      answer.target = Number(value.slice(7));
      phase = "where";
      draw();
    } else if (value.startsWith("slot-") && phase === "where") {
      answer.slot = Number(value.slice(5));
      judge();
    }
  });

  draw();
  return cleanup;
}

// ---------- 9. Obróć figurę (Przestrzeń) ----------
// Rotacja umysłowa: czy obrócona figura to ta sama, czy lustrzane odbicie.
// Figury są chiralne (odbicie nigdy nie jest obrotem), więc zawsze jest jedna dobra odpowiedź.

const SHAPES = [
  // poziom 1: 4 kratki
  [
    [[0, 0], [0, 1], [0, 2], [1, 2]], // L
    [[0, 0], [1, 0], [1, 1], [2, 1]], // S
  ],
  // poziom 2: 5 kratek
  [
    [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], // F
    [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], // P
    [[0, 0], [0, 1], [0, 2], [0, 3], [1, 1]], // Y
    [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3]], // N
  ],
  // poziom 3: 6 kratek
  [
    [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [2, 3]],
    [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2], [3, 1]],
    [[1, 0], [0, 1], [1, 1], [2, 1], [2, 2], [2, 3]],
  ],
  // poziom 4: 7 kratek
  [
    [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [3, 2], [2, 3]],
    [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [1, 3]],
    [[1, 0], [1, 1], [0, 1], [1, 2], [2, 2], [2, 3], [3, 3]],
  ],
];
SHAPES.push(SHAPES[3]); // legendarny: te same figury, ale 3 do wyboru
const ROTATE_ANGLES = [
  [90, 180, 270],
  [90, 180, 270],
  [45, 90, 135, 180, 225, 270, 315],
  [45, 90, 135, 180, 225, 270, 315],
  [30, 60, 120, 150, 210, 240, 300, 330],
];

function shapeSvg(cells, angle, mirror, cls) {
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const cx = (Math.min(...xs) + Math.max(...xs) + 1) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys) + 1) / 2;
  const rects = cells
    .map(([x, y]) => `<rect x="${x - cx}" y="${y - cy}" width="1" height="1" rx="0.12"/>`)
    .join("");
  // pole widzenia dopasowane do figury, żeby po obrocie nic nie wystawało poza ramkę
  const half = Math.max(2.2, Math.hypot(Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1) / 2 + 0.25);
  return `<svg class="shape ${cls}" viewBox="${-half} ${-half} ${2 * half} ${2 * half}" aria-hidden="true">
    <g transform="rotate(${angle}) scale(${mirror ? -1 : 1},1)">${rects}</g></svg>`;
}

function rotateQuestion(level) {
  const cells = pick(SHAPES[level - 1]);
  if (level === 5) {
    // trzy obrócone figury, tylko jedna nie jest odbiciem
    const good = rnd(3);
    const labels = ["A", "B", "C"];
    const figs = labels
      .map((l, i) => `<figure>${shapeSvg(cells, pick(ROTATE_ANGLES[4]), i !== good, "test small")}<figcaption>${l}</figcaption></figure>`)
      .join("");
    return {
      text: `<div class="shape-pair">
        <figure>${shapeSvg(cells, pick([0, 90, 180, 270]), false, "ref small")}<figcaption>Wzór</figcaption></figure>
      </div><div class="shape-pair three">${figs}</div>`,
      prompt: "Która figura to obrócony wzór (nie odbicie)?",
      answer: labels[good],
      options: labels,
    };
  }
  const mirror = Math.random() < 0.5;
  const angle = pick(ROTATE_ANGLES[level - 1]);
  const baseAngle = level === 1 ? 0 : pick([0, 90, 180, 270]);
  return {
    text: `<div class="shape-pair">
      <figure>${shapeSvg(cells, baseAngle, false, "ref")}<figcaption>Wzór</figcaption></figure>
      <figure>${shapeSvg(cells, baseAngle + angle, mirror, "test")}<figcaption>Obrócona</figcaption></figure>
    </div>`,
    prompt: "Czy to ta sama figura?",
    answer: mirror ? "Odbicie" : "Ta sama",
    options: ["Ta sama", "Odbicie"],
    optionClass: "word",
  };
}

function rotate(root, { level, short, onFinish }) {
  const count = short ? 5 : [10, 10, 10, 12, 12][level - 1];
  return quizGame(root, {
    count,
    label: "Figura",
    makeQuestion: () => rotateQuestion(short ? 1 : level),
    onFinish,
    threeStarMax: short ? 0 : 1,
    twoStarMax: short ? 1 : 3,
  });
}

// ---------- 10. Zmiana reguł (Kontrola) ----------
// Przełączanie zadań (task switching): karta ma kolor i kształt, a reguła mówi, według czego sortować.
// Poziom 4: reguła widoczna tylko przez chwilę. Poziom 5: reguła ukryta, trzeba ją odgadnąć z podpowiedzi „dobrze/źle”.

const RULE_CARDS = {
  color: [
    { key: "red", name: "czerwone", cls: "ink-red" },
    { key: "blue", name: "niebieskie", cls: "ink-blue" },
  ],
  shape: [
    { key: "circle", name: "koło" },
    { key: "square", name: "kwadrat" },
  ],
};

function ruleShapeSvg(shape, cls) {
  const body = shape === "circle" ? `<circle cx="50" cy="50" r="38"/>` : `<rect x="14" y="14" width="72" height="72" rx="8"/>`;
  return `<svg class="rule-shape ${cls}" viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
}

function rules(root, { level, short, onFinish }) {
  const lvl = short ? 1 : level;
  const trials = short ? 6 : [10, 12, 14, 16, 20][lvl - 1];
  let rule = pick(["color", "shape"]);
  let trial = 0;
  let mistakes = 0;
  let switches = 0;
  let sinceSwitch = 0;
  let hiddenSwitchAt = 4 + rnd(3);
  let card;
  let cueVisible = true;
  let answered = null; // { side, ok }

  const ruleName = (r) => (r === "color" ? "KOLOR" : "KSZTAŁT");

  function nextRule() {
    let change = false;
    if (lvl === 1) change = trial > 0 && trial % 5 === 0;
    else if (lvl === 2) change = trial > 0 && trial % 3 === 0;
    else if (lvl <= 4) change = trial > 0 && Math.random() < (lvl === 3 ? 0.4 : 0.5);
    else change = sinceSwitch >= hiddenSwitchAt;
    if (change) {
      rule = rule === "color" ? "shape" : "color";
      switches++;
      sinceSwitch = 0;
      hiddenSwitchAt = 4 + rnd(3);
    }
  }

  function newCard() {
    nextRule();
    card = { color: rnd(2), shape: rnd(2) };
    answered = null;
    cueVisible = lvl < 5;
    draw();
    if (lvl === 4) {
      const current = card;
      later(() => {
        if (card === current && !answered) {
          cueVisible = false;
          draw();
        }
      }, 1200);
    }
  }

  function draw() {
    const color = RULE_CARDS.color[card.color];
    const shape = RULE_CARDS.shape[card.shape];
    const cue =
      lvl === 5
        ? `<p class="rule-cue hidden-rule">Reguła jest ukryta — odgadnij ją. Uwaga: czasem się zmienia!</p>`
        : cueVisible
        ? `<p class="rule-cue ${rule}">Sortuj według: <strong>${ruleName(rule)}</strong></p>`
        : `<p class="rule-cue hidden-rule">Pamiętasz regułę?</p>`;
    const bin = (i) => {
      const c = RULE_CARDS.color[i];
      const sh = RULE_CARDS.shape[i];
      let cls = "";
      if (answered && answered.side === i) cls = answered.ok ? "right" : "wrong";
      return `<button class="btn rule-bin ${cls}" data-g="${i}" ${answered ? "disabled" : ""}>
        <span class="rule-swatch ${c.cls}">■</span> ${c.name}<br>${ruleShapeSvg(sh.key, "mini")} ${sh.name}
      </button>`;
    };
    root.innerHTML = `
      <p class="game-status">Karta ${trial + 1} z ${trials}</p>
      ${cue}
      <div class="rule-card">${ruleShapeSvg(shape.key, color.cls)}</div>
      <div class="answers words">${bin(0)}${bin(1)}</div>
      <p class="feedback">${
        answered ? (answered.ok ? "Dobrze! 👍" : lvl === 5 ? "Źle — może reguła się zmieniła?" : `Reguła: ${ruleName(rule)}`) : "&nbsp;"
      }</p>`;
  }

  const { later, cleanup } = setup(root, (value) => {
    if (answered) return;
    const side = Number(value);
    const correctSide = rule === "color" ? card.color : card.shape;
    const ok = side === correctSide;
    if (!ok) mistakes++;
    if (ok) sinceSwitch++;
    answered = { side, ok };
    draw();
    later(() => {
      trial++;
      if (trial >= trials) {
        const allowed = lvl === 5 ? switches + 1 : 1;
        onFinish({
          stars: starsFor(mistakes, allowed, allowed + Math.ceil(trials / 4)),
          summary: `Dobre karty: ${trials - mistakes} z ${trials}.${switches ? ` Zmiany reguły: ${switches}.` : ""}`,
        });
        return;
      }
      newCard();
    }, ok ? 800 : 1700);
  });

  newCard();
  return cleanup;
}

// ---------- 11. Twarze i imiona (Pamięć) ----------
// Skojarzenie imienia z twarzą — jedna z najczęstszych codziennych trudności pamięciowych.

const FACES = ["👵", "👴", "👩", "👨", "🧔", "👱‍♀️", "👩‍🦰", "👨‍🦱", "🧑‍🦳", "👧", "👦", "🧕", "👨‍🦲", "👩‍🦱", "👱‍♂️", "🧓", "👮", "👷", "👩‍🍳", "🤠"];
const NAMES = [
  "Anna", "Piotr", "Maria", "Jan", "Kasia", "Tomasz", "Zofia", "Marek", "Ewa", "Paweł", "Ola", "Adam",
  "Basia", "Jacek", "Hania", "Wojtek", "Ela", "Kuba", "Magda", "Staś", "Iza", "Bartek", "Jola", "Michał",
];

function faces(root, { level, short, onFinish }) {
  const lvl = short ? 1 : level;
  const count = short ? 3 : [3, 4, 6, 8, 10][lvl - 1];
  const optionCount = [3, 3, 4, 4, 5][lvl - 1];
  const names = shuffle(NAMES).slice(0, count);
  const people = shuffle(FACES)
    .slice(0, count)
    .map((face, i) => ({ face, name: names[i] }));
  const order = shuffle(people);
  let phase = "learn"; // learn | recall
  let index = 0;
  let mistakes = 0;
  let answered = null;
  let q;

  function makeRecall() {
    const person = order[index];
    // poziom 5: czasem odwrotnie — imię, a trzeba wskazać twarz
    const reverse = lvl === 5 && Math.random() < 0.5;
    const pool = lvl === 1 ? NAMES.filter((n) => !names.includes(n)) : names;
    if (reverse) {
      const others = shuffle(people.filter((p) => p !== person)).slice(0, optionCount - 1);
      return { person, reverse, options: shuffle([person, ...others].map((p) => p.face)), answer: person.face };
    }
    const others = shuffle(pool.filter((n) => n !== person.name)).slice(0, optionCount - 1);
    return { person, reverse, options: shuffle([person.name, ...others]), answer: person.name };
  }

  function draw() {
    if (phase === "learn") {
      const p = people[index];
      root.innerHTML = `
        <p class="game-status">Poznaj osobę ${index + 1} z ${count}</p>
        <div class="face-big" aria-hidden="true">${p.face}</div>
        <p class="face-name">${p.name}</p>
        <p class="muted small">Powiedz imię w myślach i skojarz je z czymś (np. „Anna z apteki”).</p>
        <button class="btn primary big" data-g="next">${index + 1 < count ? "Zapamiętane, dalej" : "Sprawdźmy, co pamiętasz"}</button>`;
      return;
    }
    root.innerHTML = `
      <p class="game-status">Przypomnij ${index + 1} z ${count}</p>
      ${
        q.reverse
          ? `<p class="face-name">${q.person.name}</p><p class="game-prompt">Która to osoba?</p>`
          : `<div class="face-big" aria-hidden="true">${q.person.face}</div><p class="game-prompt">Jak ma na imię?</p>`
      }
      <div class="answers ${q.reverse ? "" : "words"}">
        ${q.options
          .map((o) => {
            let cls = "";
            if (answered) cls = o === q.answer ? "right" : o === answered ? "wrong" : "";
            return `<button class="btn answer ${q.reverse ? "face-opt" : "word"} ${cls}" data-g="${o}" ${answered ? "disabled" : ""}>${o}</button>`;
          })
          .join("")}
      </div>
      <p class="feedback">${answered ? (answered === q.answer ? "Dobrze! 👍" : `To: <strong>${q.person.name}</strong>`) : "&nbsp;"}</p>`;
  }

  const { later, cleanup } = setup(root, (value) => {
    if (phase === "learn") {
      if (value !== "next") return;
      index++;
      if (index >= count) {
        phase = "recall";
        index = 0;
        q = makeRecall();
      }
      draw();
      return;
    }
    if (answered) return;
    answered = value;
    if (value !== q.answer) mistakes++;
    draw();
    later(() => {
      index++;
      if (index >= count) {
        onFinish({
          stars: starsFor(mistakes, 0, Math.max(1, Math.floor(count / 3))),
          summary: `Zapamiętane osoby: ${count - mistakes} z ${count}.`,
        });
        return;
      }
      answered = null;
      q = makeRecall();
      draw();
    }, value === q.answer ? 900 : 1900);
  });

  draw();
  return cleanup;
}

// ---------- 12. Wieża (Logika i liczby) ----------
// Wieże Hanoi: planowanie ruchów. Na wyższych poziomach krążki zaczynają w losowym (dozwolonym) ułożeniu.

function towerOptimal(n, pegOf, target) {
  // minimalna liczba ruchów, żeby krążki 1..n (1 = najmniejszy) trafiły na `target`
  if (n === 0) return 0;
  const p = pegOf[n - 1];
  if (p === target) return towerOptimal(n - 1, pegOf, target);
  const other = 3 - p - target;
  return towerOptimal(n - 1, pegOf, other) + 1 + (2 ** (n - 1) - 1);
}

function tower(root, { level, short, onFinish }) {
  const lvl = short ? 1 : level;
  const n = [3, 4, 5, 5, 6][lvl - 1];
  const target = 2;
  let pegOf; // pegOf[k] = słupek krążka k (0 = najmniejszy)
  do {
    pegOf = lvl >= 4 ? Array.from({ length: n }, () => rnd(3)) : Array(n).fill(0);
  } while (pegOf.every((p) => p === target));
  const optimal = towerOptimal(n, pegOf, target);
  let moves = 0;
  let selected = null;
  let message = "";
  let done = false;

  const stack = (peg) => pegOf.map((p, k) => (p === peg ? k : -1)).filter((k) => k >= 0); // od najmniejszego
  const top = (peg) => stack(peg)[0];

  function draw() {
    const width = (k) => 30 + (k / Math.max(1, n - 1)) * 62;
    root.innerHTML = `
      <p class="game-status">Ruchy: ${moves} · najmniej możliwych: ${optimal}</p>
      <p class="game-prompt">Przenieś wszystkie krążki na słupek z flagą 🚩. Większy nie może leżeć na mniejszym.</p>
      <div class="tower">
        ${[0, 1, 2]
          .map(
            (peg) => `
          <button class="tower-peg ${selected === peg ? "selected" : ""}" data-g="${peg}" aria-label="Słupek ${peg + 1}" ${done ? "disabled" : ""}>
            <span class="tower-flag">${peg === target ? "🚩" : "&nbsp;"}</span>
            <span class="tower-stack">
              ${stack(peg)
                .map((k) => `<span class="disc d${k % 7}" style="width:${width(k)}%"></span>`)
                .join("")}
            </span>
            <span class="tower-base"></span>
          </button>`
          )
          .join("")}
      </div>
      <p class="feedback">${message || (selected !== null ? "Teraz dotknij słupka, na który przenosisz." : "&nbsp;")}</p>`;
  }

  const { later, cleanup } = setup(root, (value) => {
    if (done) return;
    const peg = Number(value);
    message = "";
    if (selected === null) {
      if (top(peg) === undefined) {
        message = "Ten słupek jest pusty.";
      } else {
        selected = peg;
      }
      draw();
      return;
    }
    if (peg === selected) {
      selected = null;
      draw();
      return;
    }
    const disc = top(selected);
    const onto = top(peg);
    if (onto !== undefined && onto < disc) {
      message = "Większy krążek nie może leżeć na mniejszym.";
      selected = null;
      draw();
      return;
    }
    pegOf[disc] = peg;
    moves++;
    selected = null;
    if (pegOf.every((p) => p === target)) {
      done = true;
      message = "Wieża gotowa! 🎉";
      draw();
      later(
        () =>
          onFinish({
            stars: moves <= Math.ceil(optimal * 1.1) ? 3 : moves <= Math.ceil(optimal * 1.6) ? 2 : 1,
            summary: `Ruchy: ${moves} (najmniej możliwych: ${optimal}).`,
          }),
        1100
      );
      return;
    }
    draw();
  });

  draw();
  return cleanup;
}

// ---------- 13. Strzałki (Uwaga) ----------
// Test flankerów: liczy się kierunek środkowej strzałki, sąsiednie mogą mylić.
// Poziom 4–5: strzałki znikają po chwili. Legendarny: pomarańczowa środkowa = odpowiedz odwrotnie.

function arrowsQuestion(level) {
  const len = [3, 5, 5, 7, 7][level - 1];
  const dir = rnd(2); // 0 = lewo, 1 = prawo
  const glyph = (d) => (d ? "➡" : "⬅");
  const incongruentP = [0, 0.4, 0.6, 0.6, 0.7][level - 1];
  const kind = Math.random() < incongruentP ? "incongruent" : level === 2 && Math.random() < 0.3 ? "neutral" : "congruent";
  const reverse = level === 5 && Math.random() < 0.3;
  const mid = Math.floor(len / 2);
  const cells = Array.from({ length: len }, (_, i) => {
    if (i === mid) return `<span class="arrow mid ${reverse ? "reverse" : ""}">${glyph(dir)}</span>`;
    if (kind === "neutral") return `<span class="arrow">◆</span>`;
    return `<span class="arrow">${glyph(kind === "incongruent" ? 1 - dir : dir)}</span>`;
  }).join("");
  const answerDir = reverse ? 1 - dir : dir;
  return {
    prompt: level === 5 ? "Kierunek <strong>środkowej</strong> strzałki (pomarańczowa = odwrotnie!)" : "W którą stronę wskazuje <strong>środkowa</strong> strzałka?",
    text: `<div class="arrows">${cells}</div>`,
    hiddenText: `<div class="arrows">${Array.from({ length: len }, () => `<span class="arrow">·</span>`).join("")}</div>`,
    hideAfter: level === 4 ? 1500 : level === 5 ? 800 : 0,
    answer: glyph(answerDir),
    options: ["⬅", "➡"],
    optionClass: "arrow-opt",
  };
}

function arrows(root, { level, short, onFinish }) {
  const count = short ? 6 : [10, 12, 14, 16, 20][level - 1];
  return quizGame(root, {
    count,
    label: "Rząd",
    makeQuestion: () => arrowsQuestion(short ? 1 : level),
    onFinish,
    threeStarMax: short ? 0 : 1,
    twoStarMax: Math.ceil(count / 4),
  });
}

export const PLAYERS = { pairs, sequence, counting, pattern, oddone, colors, anagram, flash, rotate, rules, faces, tower, arrows };
