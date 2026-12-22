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
| 🧠 Pamięć | zapamiętywanie obrazków, miejsc, zdarzeń | Pary obrazków, Twarze i imiona |
| 🔁 Pamięć robocza | trzymanie i układanie informacji w głowie | Powtórz kolejność |
| 🎯 Uwaga | skupienie, wyszukiwanie szczegółów | Znajdź inny, Strzałki |
| ⚡ Szybkość | tempo przetwarzania tego, co widać | Błysk |
| 🛑 Kontrola | hamowanie odruchów, zmiana reguł | Kolor czy słowo, Zmiana reguł |
| 🧩 Logika i liczby | rozumowanie, wzory, rachunki, planowanie | Liczenie w pamięci, Dokończ ciąg, Wieża |
| 🔤 Słowa | słownictwo, litery | Ułóż słowo |
| 🧊 Przestrzeń | obracanie kształtów w wyobraźni | Obróć figurę |

Każda gra ma 5 poziomów: Łatwy, Średni, Trudny, Bardzo trudny, Legendarny. Poziom rośnie sam po grze
na 3 gwiazdki i spada po grze na 1 gwiazdkę; można go też wybrać ręcznie.

Nowe gry:
- **Błysk** — wzorowany na treningu szybkości z badania ACTIVE: pojazd w środku i gwiazdka na obrzeżu
  pokazane na ułamek sekundy. Czas pokazu zmienia się schodkowo (3 trafienia z rzędu = krócej,
  błąd = dłużej; do pierwszego błędu co 2 trafienia) i jest zapamiętywany między grami.
  Na odpowiedź nie ma limitu czasu.
- **Obróć figurę** — rotacja umysłowa: ta sama figura czy lustrzane odbicie (4, 5 lub 6 kratek,
  obroty co 90° lub co 45° na trudnym).

## Zakładka „Rozwój”

Druga zakładka (przycisk na dole albo przesunięcie w lewo). Uczy myślenia krytycznego na przykładach
z tego, co kogoś naprawdę wciąga. Treści: `js/growth-data.js`, mechanika: `js/growth.js`.

- **Co mnie wciąga?** Pięć wyborów „co otwierasz najpierw” ustala zainteresowania (sport, fizyka, chemia,
  pieniądze, polityka…). Można je zmienić ręcznie.
- **Karty na dziś**: 4 pojęcia i 1 dylemat. To samo pojęcie ma wersje dla różnych zainteresowań; jedna karta
  dziennie jest celowo spoza nich. Każda karta mówi, dlaczego się pojawiła.
- **Trzy stopnie pojęcia**: poznaj, zastosuj, połącz z innym systemem. Dobra powtórka w terminie podnosi stopień,
  błąd obniża go o jeden. Po pierwszej błędnej odpowiedzi jest wskazówka i druga próba, a nie gotowe rozwiązanie.
- **Cel i równowaga**: cel wybiera użytkownik i dostaje więcej kart z tych systemów, ale pierwszeństwo mają systemy,
  których w danym tygodniu jeszcze nie było.
- **Misje** (na razie „Miasto bez wody”): 5 lat decyzji, 4 wskaźniki, skutki z opóźnieniem, na końcu „wyjaśnij
  po swojemu”. Bez wyniku i bez zapisywania decyzji.
- **Ślepe plamki**: po odpowiedzi pytamy „na ile to wiesz?”. Pewna i błędna odpowiedź wraca następnego dnia
  na innym przykładzie. Pozostałe pojęcia wracają po 1, 7, 30 i 90 dniach.
- **Mapa 6 systemów** i ścieżki (procent składany, wewnętrzny kat, mysi raj, prognozy). Aplikacja poleca
  system z najniższą skutecznością odpowiedzi.
- **Dwie strony**: dylemat, zamiana ról, mechanizm, najmocniejszy argument każdej strony.

Zasady, których trzymamy się przy nowych treściach: dylematy nie mają „dobrej” odpowiedzi i obie strony
dostają równie mocne argumenty; wyborów w dylematach nie zapisujemy i nie zgadujemy poglądów politycznych;
tematy polityczne są ukryte do 17 lat; nie obiecujemy ochrony przed chorobami mózgu.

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
- **Wynik gry** („umiejętność”): 100–1500 (poziom trudności i gwiazdki). Wynik sekcji to średnia jej gier.
- **Poziomy rozwoju**: każda gra daje sekcji punkty rozwoju = wynik / 10. Poziom n wymaga
  20 · (n − 1)^1,5 pkt (poziom 10 ≈ 540 pkt, 100 ≈ 19 700 pkt), bez górnej granicy.
  „Poziom umysłu” to suma poziomów 8 sekcji. Wykres radarowy pokazuje poziomy, a jego skala
  (5, 10, 15, 20, 30 … 100, 150 …) rośnie razem z graczem. Linia przerywana: poziom przeciętnej
  osoby w tym wieku po tej samej liczbie gier. Starsze zapisy dostają punkty oszacowane z wyników.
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
