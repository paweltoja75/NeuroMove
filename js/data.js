// NeuroMove — treści prototypu: quiz, profile, statystyki i biblioteka mikro-zadań.

export const STATS = {
  sila: { name: "Siła", group: "body", icon: "💪" },
  wytrzymalosc: { name: "Wytrzymałość", group: "body", icon: "🫀" },
  mobilnosc: { name: "Mobilność", group: "body", icon: "🤸" },
  logika: { name: "Logika", group: "mind", icon: "🧩" },
  pamiec: { name: "Pamięć", group: "mind", icon: "🧠" },
  koncentracja: { name: "Koncentracja", group: "mind", icon: "🎯" },
};

// Odpowiedzi mają wartość 0 (A), 1 (B), 2 (C).
export const QUIZ = [
  {
    id: "day",
    question: "Jak wygląda Twój typowy dzień i poziom zmęczenia?",
    options: [
      "Praca siedząca, głowa zmęczona",
      "Praca fizyczna lub zmianowa, ciało zmęczone",
      "Zmienny rytm dnia",
    ],
  },
  {
    id: "time",
    question: "Ile realnie czasu możesz poświęcić w najgorszy dzień?",
    options: ["1–2 minuty", "5–10 minut", "15 minut"],
  },
  {
    id: "training",
    question: "Jaki jest Twój stosunek do ćwiczeń fizycznych?",
    options: [
      "Nie znoszę, trzeba mnie popychać",
      "Zdarza się, brakuje mi regularności",
      "Ćwiczę regularnie",
    ],
  },
  {
    id: "puzzles",
    question: "Czy lubisz gry logiczne, zagadki i zadania na pamięć?",
    options: [
      "Nie przepadam, wolę coś bardzo prostego",
      "Czasami, na krótko",
      "Bardzo lubię wyzwania umysłowe",
    ],
  },
  {
    id: "motivation",
    question: "Co najbardziej Cię motywuje?",
    options: [
      "Widoczny postęp na wykresach",
      "Krótkie serie i odznaki",
      "Uczciwe sprawdzenie (kamera AI w wyzwaniach)",
    ],
  },
];

export const PROFILES = {
  zero: {
    name: "Zero oporu",
    icon: "🌱",
    summary:
      "Zaczynamy od rzeczy absurdalnie łatwych. Jeden przysiad też się liczy — najważniejsze, żeby się pojawić.",
    bodyTasks: 2,
    mindTasks: 1,
    level: "atomic",
  },
  balance: {
    name: "Równowaga",
    icon: "⚖️",
    summary:
      "Krótkie serie ruchu przeplatane zadaniami dla głowy. Codziennie trochę, bez presji.",
    bodyTasks: 2,
    mindTasks: 2,
    level: "standard",
  },
  challenge: {
    name: "Tryb wyzwań",
    icon: "🔥",
    summary:
      "Trudniejsze zadania dzienne i pełny pulpit statystyk. Rywalizujesz ze sobą.",
    bodyTasks: 3,
    mindTasks: 2,
    level: "standard",
  },
};

// Profil wynika głównie z czasu (pyt. 2) i stosunku do ćwiczeń (pyt. 3).
export function pickProfile(answers) {
  const score = answers.time + answers.training + (answers.motivation === 2 ? 1 : 0);
  if (score <= 1) return "zero";
  if (score <= 3) return "balance";
  return "challenge";
}

// Każde zadanie ma wersję „atomową” (słabszy dzień) i standardową.
// focus: dla kogo zadanie pasuje najlepiej wg pyt. 1 (0 siedząca, 1 fizyczna, 2 zmienny).
export const TASKS = [
  // --- Ciało ---
  {
    id: "squat",
    type: "body",
    stat: "sila",
    title: "Przysiady",
    atomic: "1 przysiad (możesz trzymać się krzesła)",
    standard: "10 spokojnych przysiadów",
    focus: [0, 2],
    xp: 10,
  },
  {
    id: "wallpush",
    type: "body",
    stat: "sila",
    title: "Pompki przy ścianie",
    atomic: "1 pompka o ścianę",
    standard: "10 pompek o ścianę lub blat",
    focus: [0, 2],
    xp: 10,
  },
  {
    id: "march",
    type: "body",
    stat: "wytrzymalosc",
    title: "Marsz w miejscu",
    atomic: "30 sekund marszu w miejscu",
    standard: "3 minuty marszu, wysoko unoś kolana",
    focus: [0, 2],
    xp: 10,
  },
  {
    id: "walk",
    type: "body",
    stat: "wytrzymalosc",
    title: "Wyjście z domu",
    atomic: "Załóż buty i wyjdź na 3 minuty",
    standard: "10 minut spaceru",
    focus: [0, 1, 2],
    xp: 10,
  },
  {
    id: "neck",
    type: "body",
    stat: "mobilnosc",
    title: "Kark i barki",
    atomic: "5 powolnych krążeń barkami",
    standard: "Krążenia barków i skłony głowy — 2 minuty",
    focus: [0, 1, 2],
    xp: 10,
  },
  {
    id: "ankles",
    type: "body",
    stat: "mobilnosc",
    title: "Stawy na siedząco",
    atomic: "10 krążeń stopami na krześle",
    standard: "Krążenia stóp, nadgarstków i kolan — 3 minuty",
    focus: [1, 2],
    xp: 10,
  },
  {
    id: "stretch",
    type: "body",
    stat: "mobilnosc",
    title: "Rozciąganie pleców",
    atomic: "Jedno głębokie przeciągnięcie z rękami w górze",
    standard: "Skłony i skręty tułowia — 3 minuty",
    focus: [1, 2],
    xp: 10,
  },
  {
    id: "balance",
    type: "body",
    stat: "sila",
    title: "Równowaga",
    atomic: "Stań na jednej nodze 10 sekund (przy krześle)",
    standard: "30 sekund na każdej nodze",
    focus: [1, 2],
    xp: 10,
  },
  // --- Umysł ---
  {
    id: "count7",
    type: "mind",
    stat: "logika",
    title: "Liczenie wstecz",
    atomic: "Policz od 20 do 0 co 2",
    standard: "Policz od 100 w dół co 7",
    focus: [0, 1, 2],
    xp: 10,
  },
  {
    id: "words",
    type: "mind",
    stat: "pamiec",
    title: "Lista słów",
    atomic: "Zapamiętaj 3 przedmioty w pokoju, zamknij oczy i wymień",
    standard: "Zapamiętaj 7 przedmiotów, za 5 minut wymień je z pamięci",
    focus: [0, 1, 2],
    xp: 10,
  },
  {
    id: "yesterday",
    type: "mind",
    stat: "pamiec",
    title: "Wczorajszy dzień",
    atomic: "Przypomnij sobie wczorajszy obiad",
    standard: "Odtwórz wczorajszy dzień godzina po godzinie",
    focus: [0, 1, 2],
    xp: 10,
  },
  {
    id: "letters",
    type: "mind",
    stat: "logika",
    title: "Słowa na literę",
    atomic: "Wymyśl 3 słowa na literę K",
    standard: "Wymyśl 15 słów na literę K w minutę",
    focus: [0, 1, 2],
    xp: 10,
  },
  {
    id: "breath",
    type: "mind",
    stat: "koncentracja",
    title: "Skupiony oddech",
    atomic: "3 spokojne, głębokie oddechy",
    standard: "Licz oddechy do 10 i od nowa — 2 minuty",
    focus: [0, 1, 2],
    xp: 10,
  },
  {
    id: "colors",
    type: "mind",
    stat: "koncentracja",
    title: "Szukanie kolorów",
    atomic: "Znajdź wokół siebie 3 rzeczy w kolorze niebieskim",
    standard: "Znajdź po 3 rzeczy w 5 różnych kolorach",
    focus: [0, 1, 2],
    xp: 10,
  },
];
