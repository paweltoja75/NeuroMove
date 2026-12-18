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

## Gry dla umysłu i pętla dnia (krok 3)

Zadania umysłowe to teraz prawdziwe mini-gry (bez limitu czasu, duże pola, pomyłka niczego nie kasuje):

| Gra | Statystyka | Na czym polega |
| --- | --- | --- |
| Pary obrazków | Pamięć | odkrywanie kart i szukanie par (3 / 6 / 8 par) |
| Powtórz kolejność | Pamięć | zapamiętanie kolejności podświetlonych pól (kształt + kolor) |
| Liczenie w pamięci | Logika | dodawanie i odejmowanie, na trudnym też mnożenie |
| Dokończ ciąg | Logika | odgadnięcie reguły w ciągu liczb |
| Znajdź inny | Koncentracja | jeden inny znak na planszy 3×3 / 4×4 / 5×5 |

- 3 poziomy trudności: wybór ręczny przed grą, a po grze poziom dopasowuje się sam
  (3 gwiazdki → trudniej, 1 gwiazdka → łatwiej). Startowy poziom zależy od pytania 4 z quizu.
- „Słabszy dzień” uruchamia krótką, łatwą wersję gry.
- Gra z listy zadań daje pełne punkty i odhacza zadanie; dodatkowe gry (sekcja „Gry dla umysłu”) dają połowę.
- Pętla dnia: po ostatnim ćwiczeniu dla ciała aplikacja proponuje grę dla głowy, a po grze — kolejne ćwiczenie.
- Nowe odznaki: „5 rozegranych gier”, „Gra na 3 gwiazdki”.

Pliki: `index.html`, `css/style.css`, `js/data.js` (quiz, profile, zadania, opisy gier),
`js/games.js` (mechanika mini-gier), `js/app.js` (logika i widoki).

## Aplikacja na Androida (APK)

Ta sama aplikacja jest pakowana jako natywna aplikacja na Androida przez
[Capacitor](https://capacitorjs.com/) — działa offline, dane zostają w telefonie.

- Budowanie: GitHub Actions (`.github/workflows/android.yml`). Każdy PR daje plik APK
  w zakładce **Actions → artefakty**, a każda zmiana na `main` tworzy nowe
  **Release** z plikiem `NeuroMove.apk`.
- Instalacja: na telefonie otwórz stronę *Releases* repozytorium, pobierz
  `NeuroMove.apk`, otwórz plik i zezwól przeglądarce na „instalowanie nieznanych aplikacji”.
- Podpis: domyślnie klucz `signing/neuromove-sideload.jks` (hasło `neuromove`) — wystarczy
  do instalacji ręcznej i aktualizacji. Przed publikacją w Google Play trzeba ustawić własny,
  tajny klucz w sekretach repozytorium: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
  `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
- Lokalnie (Node 24, JDK 21, Android SDK): `npm install && npm run android:init`,
  potem `cd android && ./gradlew assembleRelease`.

Katalogi `www/` i `android/` są generowane i nie trafiają do repozytorium; ikony aplikacji
powstają z plików w `assets/`.
