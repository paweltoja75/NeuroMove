# NeuroMove

Gra do treningu umysłu dla każdego wieku (dzieci, młodzież, dorośli, seniorzy).
Codziennie kilka krótkich gier w 8 sekcjach umysłu, bez presji. Test startowy mierzy każdą sekcję,
a trening dnia częściej ćwiczy te, które idą słabiej.

> Od grudnia 2026 NeuroMove jest grą tylko dla umysłu. Ćwiczenia dla ciała (pierwotny pomysł
> „ruch + umysł”) wrócą może później jako osobny moduł; ich treści są w historii repozytorium.

Podstawa: raport „NeuroMove — badania: trening mózgu i rodzaje gier” (grudzień 2026) z przeglądem
badań (m.in. ACTIVE, metaanalizy treningu komputerowego) i aplikacji (Dr Kawashima, BrainHQ,
CogniFit, Elevate, Peak, Lumosity). Ten kod to etap 1 z planu w raporcie.

## 8 sekcji umysłu

| Sekcja | Co ćwiczy | Gry |
| --- | --- | --- |
| 🧠 Pamięć | zapamiętywanie obrazków, miejsc, zdarzeń | Pary obrazków |
| 🔁 Pamięć robocza | trzymanie i układanie informacji w głowie | Powtórz kolejność |
| 🎯 Uwaga | skupienie, wyszukiwanie szczegółów | Znajdź inny |
| ⚡ Szybkość | tempo przetwarzania tego, co widać | Błysk (nowa) |
| 🛑 Kontrola | hamowanie odruchów, zmiana reguł | Kolor czy słowo |
| 🧩 Logika i liczby | rozumowanie, wzory, rachunki | Liczenie w pamięci, Dokończ ciąg |
| 🔤 Słowa | słownictwo, litery | Ułóż słowo |
| 🧊 Przestrzeń | obracanie kształtów w wyobraźni | Obróć figurę (nowa) |

Nowe gry:
- **Błysk** — wzorowany na treningu szybkości z badania ACTIVE: pojazd w środku i gwiazdka na obrzeżu
  pokazane na ułamek sekundy. Czas pokazu zmienia się schodkowo (3 trafienia z rzędu = krócej,
  błąd = dłużej; do pierwszego błędu co 2 trafienia) i jest zapamiętywany między grami.
  Na odpowiedź nie ma limitu czasu.
- **Obróć figurę** — rotacja umysłowa: ta sama figura czy lustrzane odbicie (4, 5 lub 6 kratek,
  obroty co 90° lub co 45° na trudnym).

## Jak działa gra

- **Quiz na start** (5 pytań): wiek, czas dziennie, stosunek do łamigłówek, cel, motywacja.
  Ustawia profil (2 / 3 / 5 gier dziennie), poziom startowy i grupę wiekową do porównań.
- **Test startowy**: 8 gier, po jednej z każdej sekcji. Ponownie jako „przegląd” co 28 dni.
- **Profil umysłu**: wykres radarowy 8 sekcji na tle szacowanej średniej dla wieku (`AGE_NORMS`
  w `js/data.js` — pierwsze przybliżenie z literatury, do poprawy na danych). Oznaczenia
  „do wzmocnienia” (2 najsłabsze sekcje względem wieku) i „mocna strona”.
- **Trening dnia**: ok. 60% gier z 2 najsłabszych sekcji, reszta losowana wagami
  `W = 1 + 1,5 · max(0, (średnia − wynik)/100) + 0,2 · min(dni bez gry, 7) + 0,5 za cel z quizu`;
  sekcja nieużywana od 7 dni wchodzi zawsze; najsilniejsza sekcja rzadko (podtrzymanie).
  Po 2 słabych grach z rzędu następna gra jest z mocnej sekcji (ochrona przed frustracją).
- **Krótki trening**: przełącznik, który daje krótkie, łatwe wersje gier na słabszy dzień.
- **Wynik gry**: 100–900. Wynik sekcji to średnia jej gier, „Wynik NeuroMove” to średnia sekcji.
- **Punkty i poziom gracza**: gra w treningu lub teście daje pełne punkty, dodatkowa gra — połowę.
- Ustawienia: wielkość tekstu (A / A+ / A++), wygląd (jasny / ciemny / jak w telefonie), wysoki kontrast. Postępy zapisane tylko w telefonie
  (te same co po PR 4 — aktualizacja ich nie kasuje).

Pliki: `index.html`, `css/style.css`, `js/data.js` (sekcje, normy wiekowe, quiz, profile, opisy gier),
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
