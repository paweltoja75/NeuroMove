# NeuroMove

Aplikacja dla każdego wieku (dzieci, młodzież, dorośli, seniorzy), która łączy ruch z treningiem umysłu.
Codziennie użytkownik dostaje krótkie, "atomowe" mikro‑zadania: ćwiczenia mięśni, ścięgien i stawów
oraz gry logiczne i pamięciowe, które pomagają utrzymać sprawność fizyczną i jasność umysłu.

## Główne założenia

- **Mikro‑zadania** – od 30 sekund do kilku minut, do zrobienia wszędzie.
- **Statystyki w stylu RPG**
  - Ciało: Siła, Wytrzymałość, Mobilność
  - Umysł: Logika, Pamięć, Koncentracja
- **Quiz onboardingowy** – 5 pytań, które przypisują jeden z 3 profili startowych.
- **Gry stymulujące** – krótkie gry logiczne, pamięciowe i na refleks.
- **Kamera AI (później, opcjonalnie)** – sprawdzanie poprawności ćwiczeń.

## Plan

1. Treści: biblioteka mikro‑zadań (ruch + umysł) z poziomami trudności.
2. Prototyp webowy: quiz onboardingowy + panel ze statystykami.
3. Gry dla umysłu i dzienna pętla zadań (punkty, serie, poziomy).
4. Później: kamera AI do weryfikacji ćwiczeń.

Szczegóły koncepcji: dokument „NeuroMove — Koncepcja aplikacji i quiz onboardingowy”.

## Prototyp webowy (krok 2)

Statyczna strona (HTML + CSS + JavaScript, bez instalacji i budowania), działa w przeglądarce telefonu z Androidem.

- Quiz onboardingowy: 5 pytań, jedno na ekran, duże przyciski.
- 3 profile startowe: „Zero oporu”, „Równowaga”, „Tryb wyzwań”.
- Pulpit: zadania na dziś z przyciskiem „Zrobione”, przełącznik „Słabszy dzień” (wersje atomowe),
  przycisk „Inne” do wymiany zadania, paski statystyk RPG, ostatnie 7 dni i odznaki.
- Ustawienia: wielkość tekstu (A / A+ / A++), wysoki kontrast, wyłączenie zadań umysłowych.
- Postępy zapisywane są tylko na urządzeniu (localStorage).

Uruchomienie lokalne: `python3 -m http.server` w katalogu repo i otwarcie `http://localhost:8000`.
Publikacja: GitHub Pages (Settings → Pages → gałąź `main`, katalog `/`).

Pliki: `index.html`, `css/style.css`, `js/data.js` (quiz, profile, zadania), `js/app.js` (logika i widoki).
