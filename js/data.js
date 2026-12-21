// NeuroMove — treści gry: sekcje umysłu, quiz, profile i opisy mini-gier.
// Mechanika gier jest w js/games.js, logika i widoki w js/app.js.

// Osiem sekcji umysłu (opis i źródła: raport „NeuroMove — badania: trening mózgu i rodzaje gier”).
// color — kolor sekcji na profilu, w treningu i w grach.
export const SECTIONS = {
  pamiec: { name: "Pamięć", icon: "🧠", color: "#7b4bb7", info: "zapamiętywanie obrazków, miejsc i zdarzeń" },
  robocza: { name: "Pamięć robocza", icon: "🔁", color: "#3d63b8", info: "trzymanie i układanie informacji w głowie" },
  uwaga: { name: "Uwaga", icon: "🎯", color: "#c0392b", info: "skupienie i wyszukiwanie szczegółów" },
  szybkosc: { name: "Szybkość", icon: "⚡", color: "#d9771e", info: "tempo, w jakim mózg odbiera to, co widzi" },
  kontrola: { name: "Kontrola", icon: "🛑", color: "#b0466e", info: "hamowanie odruchów i zmiana reguł" },
  logika: { name: "Logika i liczby", icon: "🧩", color: "#2f7a5e", info: "rozumowanie, wzory i rachunki" },
  slowa: { name: "Słowa", icon: "🔤", color: "#8a6d00", info: "słownictwo i praca z literami" },
  przestrzen: { name: "Przestrzeń", icon: "🧊", color: "#1f8a99", info: "obracanie kształtów w wyobraźni" },
};

// Szacowany średni wynik sekcji (100–900) dla grupy wiekowej z pytania 1: do 17, 18–64, 65+.
// Pierwsze przybliżenie z literatury (np. szybkość spada od ok. 20 lat, słownictwo rośnie do ok. 70).
// Do poprawy, gdy będą dane z aplikacji.
export const AGE_NORMS = [
  { pamiec: 400, robocza: 380, uwaga: 380, szybkosc: 420, kontrola: 340, logika: 360, slowa: 300, przestrzen: 380 },
  { pamiec: 400, robocza: 400, uwaga: 400, szybkosc: 400, kontrola: 400, logika: 400, slowa: 400, przestrzen: 400 },
  { pamiec: 320, robocza: 300, uwaga: 320, szybkosc: 260, kontrola: 300, logika: 340, slowa: 460, przestrzen: 300 },
];
export const AGE_GROUP_NAMES = ["do 17 lat", "18–64 lata", "65+ lat"];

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

// Pytanie 4 wskazuje sekcję, która dostaje premię przy doborze gier.
export const FOCUS_SECTIONS = ["pamiec", "logika", "uwaga", "slowa"];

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
    summary: "Trzy gry dziennie z różnych sekcji. Około pięciu minut dla głowy, bez presji.",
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
  return answers.puzzles === 2 ? 2 : 1; // wyższe poziomy (do 5, Legendarny) odblokowują się same
}

// short = krótka, łatwa wersja gry (przełącznik „Krótki trening”).
export const GAMES = {
  pairs: {
    name: "Pary obrazków",
    icon: "🃏",
    section: "pamiec",
    rules: "Odkrywaj po dwie karty. Zapamiętuj, gdzie co leży, i znajdź wszystkie pary.",
  },
  sequence: {
    name: "Powtórz kolejność",
    icon: "🔷",
    section: "robocza",
    rules: "Patrz, które pola się podświetlają. Potem dotknij ich w tej samej kolejności.",
  },
  counting: {
    name: "Liczenie w pamięci",
    icon: "➕",
    section: "logika",
    rules: "Policz w pamięci i dotknij dobrego wyniku. Nie ma limitu czasu.",
  },
  pattern: {
    name: "Dokończ ciąg",
    icon: "🔢",
    section: "logika",
    rules: "Znajdź regułę w ciągu liczb i wybierz liczbę, która pasuje na końcu.",
  },
  oddone: {
    name: "Znajdź inny",
    icon: "🔍",
    section: "uwaga",
    rules: "Wszystkie znaki są takie same oprócz jednego. Znajdź go i dotknij.",
  },
  colors: {
    name: "Kolor czy słowo",
    icon: "🎨",
    section: "kontrola",
    rules: "Patrz na kolor liter, nie na to, co jest napisane. Dotknij nazwy koloru, którym napisano słowo.",
  },
  anagram: {
    name: "Ułóż słowo",
    icon: "🔤",
    section: "slowa",
    rules: "Litery się pomieszały. Dotykaj ich po kolei, żeby ułożyć słowo. Obrazek podpowiada, co to jest.",
  },
  flash: {
    name: "Błysk",
    icon: "⚡",
    section: "szybkosc",
    rules: "Na chwilę pojawi się pojazd w środku i gwiazdka z boku. Potem wskaż, jaki był pojazd i gdzie była gwiazdka. Czas pokazu skraca się, gdy idzie Ci dobrze.",
  },
  rotate: {
    name: "Obróć figurę",
    icon: "🧊",
    section: "przestrzen",
    rules: "Obok wzoru jest obrócona figura. Obróć ją w wyobraźni i powiedz, czy to ta sama figura, czy jej lustrzane odbicie.",
  },
  rules: {
    name: "Zmiana reguł",
    icon: "🔀",
    section: "kontrola",
    rules: "Sortuj karty na lewo lub prawo — raz według koloru, raz według kształtu. Patrz, jaka reguła obowiązuje, bo się zmienia.",
  },
  faces: {
    name: "Twarze i imiona",
    icon: "🙂",
    section: "pamiec",
    rules: "Poznasz kilka osób. Zapamiętaj, jak ma na imię każda z nich, a potem przypomnij sobie imiona.",
  },
  tower: {
    name: "Wieża",
    icon: "🗼",
    section: "logika",
    rules: "Przenieś wszystkie krążki na słupek z flagą. Rusza się jeden krążek naraz i większy nie może leżeć na mniejszym. Spróbuj w jak najmniejszej liczbie ruchów.",
  },
  arrows: {
    name: "Strzałki",
    icon: "➡️",
    section: "uwaga",
    rules: "Wskaż kierunek środkowej strzałki. Strzałki obok mogą wskazywać w drugą stronę — nie daj się zmylić.",
  },
};

// Test startowy: po jednej grze z każdej sekcji, od najprostszych.
export const START_TEST = ["flash", "oddone", "colors", "sequence", "pairs", "pattern", "anagram", "rotate"];
export const RETEST_DAYS = 28;
