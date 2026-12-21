# NeuroMove

Gra do treningu umysłu dla każdego wieku (dzieci, młodzież, dorośli, seniorzy).
Codziennie kilka krótkich gier na pamięć, logikę, skupienie i słowa, bez limitu czasu i bez presji.

> Od grudnia 2026 NeuroMove jest grą tylko dla umysłu. Ćwiczenia dla ciała (pierwotny pomysł
> „ruch + umysł”) wrócą może później jako osobny moduł; ich treści są w historii repozytorium.

## Co dają duże aplikacje (Lumosity, Peak, Elevate, CogniFit, Memorado) i co z tego mamy

| Mocna strona dużych aplikacji | W NeuroMove |
| --- | --- |
| Gotowy „trening dnia” dobrany do gracza | ✅ 2 / 3 / 5 gier dziennie, jeden przycisk „Zacznij trening” |
| Mapa obszarów mózgu z wynikiem | ✅ Pamięć, Logika, Koncentracja, Słowa + „Wynik NeuroMove” (do 900) |
| Trudność dopasowana do gracza | ✅ 3 poziomy, zmieniają się same po każdej grze |
| Seria dni, odznaki, rekordy | ✅ seria 🔥, 9 odznak, rekord każdej gry |
| Dziesiątki gier | ⏳ na razie 7 gier — kolejne do dodania |
| Gry na szybkość z limitem czasu | ❌ celowo nie — limit czasu stresuje seniorów |
| Porównanie z rówieśnikami, przypomnienia | ⏳ później |

Przewaga NeuroMove: za darmo, bez reklam i konta, działa offline, duże przyciski i wysoki kontrast.

## Gry

| Gra | Obszar | Na czym polega |
| --- | --- | --- |
| Pary obrazków | Pamięć | odkrywanie kart i szukanie par (3 / 6 / 8 par) |
| Powtórz kolejność | Pamięć | zapamiętanie kolejności podświetlonych pól |
| Liczenie w pamięci | Logika | dodawanie i odejmowanie, na trudnym też mnożenie |
| Dokończ ciąg | Logika | odgadnięcie reguły w ciągu liczb |
| Znajdź inny | Koncentracja | jeden inny znak na planszy 3×3 / 4×4 / 5×5 |
| Kolor czy słowo | Koncentracja | test Stroopa: wskaż kolor liter, nie znaczenie słowa |
| Ułóż słowo | Słowa | ułożenie słowa z pomieszanych liter, obrazek podpowiada |

## Jak działa gra

- **Quiz na start** (5 pytań): wiek, czas dziennie, stosunek do łamigłówek, obszar do ćwiczenia,
  motywacja. Daje jeden z profili: „Spokojny start” (2 krótkie gry), „Codzienna rozgrzewka” (3 gry),
  „Tryb wyzwań” (5 gier). Seniorzy i osoby, które nie lubią łamigłówek, zaczynają od poziomu łatwego.
- **Trening dnia**: gry z różnych obszarów; wybrany w quizie obszar jest zawsze w zestawie,
  a najsłabszy obszar ma pierwszeństwo. Po każdej grze przycisk „Dalej”, na końcu podsumowanie.
- **Krótki trening**: przełącznik, który daje krótkie, łatwe wersje gier na słabszy dzień.
- **Wynik gry**: 100–900 (poziom i gwiazdki). Wynik obszaru to średnia jego gier, „Wynik NeuroMove”
  to średnia obszarów.
- **Punkty i poziom gracza**: gra w treningu daje pełne punkty, dodatkowa gra — połowę.
- Ustawienia: wielkość tekstu (A / A+ / A++), wysoki kontrast. Postępy zapisane tylko w telefonie.

Pliki: `index.html`, `css/style.css`, `js/data.js` (obszary, quiz, profile, opisy gier),
`js/games.js` (mechanika gier), `js/app.js` (logika i widoki).

Uruchomienie lokalne: `python3 -m http.server` w katalogu repo i otwarcie `http://localhost:8000`.
Wersja w przeglądarce: https://paweltoja75.github.io/neuromove/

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
