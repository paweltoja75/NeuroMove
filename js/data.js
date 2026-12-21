// NeuroMove — treści gry: obszary umysłu, quiz, profile i opisy mini-gier.
// Mechanika gier jest w js/games.js, logika i widoki w js/app.js.

// Obszary, które ćwiczą gry (jak „mapa mózgu” w Peak czy Elevate).
export const AREAS = {
  pamiec: { name: "Pamięć", icon: "🧠" },
  logika: { name: "Logika", icon: "🧩" },
  koncentracja: { name: "Koncentracja", icon: "🎯" },
  jezyk: { name: "Słowa", icon: "🔤" },
};

// Odpowiedzi mają wartość 0 (A), 1 (B), 2 (C), 3 (D).
export const QUIZ = [
  {
    id: "age",
    question: "Ile masz lat?",
    options: ["Do 17 lat", "18–64 lata", "65 lat lub więcej"],
  },
  {
    id: "time",
    question: "Ile czasu dziennie chcesz grać?",
    options: ["Kilka minut — 2 krótkie gry", "Około 5 minut — 3 gry", "10 minut lub więcej — 5 gier"],
  },
  {
    id: "puzzles",
    question: "Czy lubisz łamigłówki, zagadki i zadania na pamięć?",
    options: [
      "Nie przepadam, wolę coś bardzo prostego",
      "Czasami, na krótko",
      "Bardzo lubię wyzwania umysłowe",
    ],
  },
  {
    id: "focus",
    question: "Co chcesz ćwiczyć najbardziej?",
    options: ["Pamięć", "Logikę i liczenie", "Skupienie i uwagę", "Słowa i język"],
  },
  {
    id: "motivation",
    question: "Co najbardziej Cię motywuje?",
    options: ["Widoczny postęp i wynik", "Seria dni i odznaki", "Pobijanie własnych rekordów"],
  },
];

// Pytanie 4 wskazuje obszar, który dostaje miejsce w każdym treningu dnia.
export const FOCUS_AREAS = ["pamiec", "logika", "koncentracja", "jezyk"];

export const PROFILES = {
  light: {
    name: "Spokojny start",
    icon: "🌱",
    summary: "Dwie krótkie gry dziennie, zaczynamy od łatwych wersji. Najważniejsze, żeby wracać.",
    games: 2,
    short: true,
  },
  daily: {
    name: "Codzienna rozgrzewka",
    icon: "☀️",
    summary: "Trzy gry dziennie z różnych obszarów. Około pięciu minut dla głowy, bez presji.",
    games: 3,
    short: false,
  },
  challenge: {
    name: "Tryb wyzwań",
    icon: "🔥",
    summary: "Pięć gier dziennie i trudniejsze poziomy. Rywalizujesz z samym sobą.",
    games: 5,
    short: false,
  },
};

export function pickProfile(answers) {
  return ["light", "daily", "challenge"][answers.time] ?? "daily";
}

// Poziom startowy gier: seniorzy i osoby, które nie lubią łamigłówek, zaczynają od łatwego.
export function startLevel(answers) {
  if (!answers || answers.age === 2 || answers.puzzles === 0) return 1;
  return answers.puzzles === 2 ? 2 : 1;
}

// short = krótka, łatwa wersja gry (przełącznik „Krótki trening”).
export const GAMES = {
  pairs: {
    name: "Pary obrazków",
    icon: "🃏",
    area: "pamiec",
    rules: "Odkrywaj po dwie karty. Zapamiętuj, gdzie co leży, i znajdź wszystkie pary.",
  },
  sequence: {
    name: "Powtórz kolejność",
    icon: "🔷",
    area: "pamiec",
    rules: "Patrz, które pola się podświetlają. Potem dotknij ich w tej samej kolejności.",
  },
  counting: {
    name: "Liczenie w pamięci",
    icon: "➕",
    area: "logika",
    rules: "Policz w pamięci i dotknij dobrego wyniku. Nie ma limitu czasu.",
  },
  pattern: {
    name: "Dokończ ciąg",
    icon: "🔢",
    area: "logika",
    rules: "Znajdź regułę w ciągu liczb i wybierz liczbę, która pasuje na końcu.",
  },
  oddone: {
    name: "Znajdź inny",
    icon: "🔍",
    area: "koncentracja",
    rules: "Wszystkie znaki są takie same oprócz jednego. Znajdź go i dotknij.",
  },
  colors: {
    name: "Kolor czy słowo",
    icon: "🎨",
    area: "koncentracja",
    rules: "Patrz na kolor liter, nie na to, co jest napisane. Dotknij nazwy koloru, którym napisano słowo.",
  },
  anagram: {
    name: "Ułóż słowo",
    icon: "🔤",
    area: "jezyk",
    rules: "Litery się pomieszały. Dotykaj ich po kolei, żeby ułożyć słowo. Obrazek podpowiada, co to jest.",
  },
};
