// Treści zakładki „Rozwój”: systemy świata, zainteresowania, pojęcia na różnych przykładach,
// ścieżki i dylematy „Dwie strony”. Mechanika jest w js/growth.js.
//
// Zasady treści: fakty mają pokrycie w źródłach lub w prostym rachunku, dylematy nie mają
// „dobrej” odpowiedzi, a obie strony dostają równie mocne argumenty.

export const SYSTEMS = {
  pie: { name: "Pieniądze w czasie", icon: "🪙", color: "#9a4a0c", people: "Warren Buffett", info: "Jak czas zmienia małe kwoty w duże i dlaczego dług działa tak samo, tylko przeciwko Tobie." },
  dec: { name: "Decyzje i ryzyko", icon: "🎲", color: "#a13c62", people: "Daniel Kahneman, Abraham Wald", info: "Dlaczego pierwsza myśl bywa błędna i jak wybierać, gdy nie wiesz wszystkiego." },
  psy: { name: "Psychika i sens", icon: "🌱", color: "#2f6f5e", people: "Viktor Frankl, Maxwell Maltz, Carl Jung, Zygmunt Freud", info: "Jak przestać być dla siebie katem i skąd brać siłę do działania." },
  lud: { name: "Ludzie i wpływ", icon: "🤝", color: "#3659a8", people: "Robert Greene, Napoleon Hill", info: "Jak działa wpływ, jak go rozpoznać i jak rozmawiać, żeby się rozumieć." },
  wsz: { name: "Kosmos i nauka", icon: "🔭", color: "#1c6470", people: "Carl Sagan, John C. Lennox w debatach", info: "Skąd wiemy to, co wiemy o świecie, i jak wielkie są jego skale." },
  prz: { name: "Systemy i przyszłość", icon: "🕸️", color: "#51555e", people: "Donella Meadows, Philip Tetlock", info: "Jak widzieć całość zamiast kawałków i jak przewidywać, nie oszukując siebie." },
};

// adult: temat pomijany u osób do 17 lat.
export const INTERESTS = {
  spo: { name: "Sport", icon: "⚽" },
  mat: { name: "Matematyka", icon: "📐" },
  fiz: { name: "Fizyka i kosmos", icon: "🪐" },
  che: { name: "Chemia i kuchnia", icon: "🧪" },
  bio: { name: "Przyroda i zdrowie", icon: "🌿" },
  kas: { name: "Pieniądze i biznes", icon: "💼" },
  his: { name: "Historia", icon: "🏛️" },
  pol: { name: "Polityka i społeczeństwo", icon: "🗳️", adult: true },
  psy: { name: "Ludzie i psychologia", icon: "💬" },
  tec: { name: "Technologia i AI", icon: "🤖" },
};

// Cel wybiera sam użytkownik; sys to systemy, które dostają wtedy więcej kart.
export const GOALS = {
  pieniadze: { name: "Lepiej decydować o pieniądzach", icon: "🪙", sys: ["pie", "dec"] },
  wplyw: { name: "Nie dać się zmanipulować", icon: "🛡️", sys: ["lud", "dec"] },
  spokoj: { name: "Być dla siebie wsparciem, a nie katem", icon: "🌱", sys: ["psy", "lud"] },
  swiat: { name: "Rozumieć, jak działa świat", icon: "🔭", sys: ["wsz", "prz"] },
  plan: { name: "Lepiej planować i przewidywać", icon: "🧭", sys: ["prz", "dec"] },
  wszystko: { name: "Po trochu wszystkiego", icon: "🕸️", sys: [] },
};

// „Co otwierasz najpierw?” — wybór nagłówka zdradza zainteresowanie lepiej niż ankieta.
export const HEADLINES = [
  { spo: "Dlaczego mistrz po rekordzie często gra słabiej?", fiz: "Co by było, gdyby Słońce nagle zgasło?", kas: "Jak 100 zł zamienia się w 2000 zł?", psy: "Czemu pamiętamy przykrości dłużej niż pochwały?" },
  { mat: "Zagadka, na której myli się większość ludzi", che: "Dlaczego chleb rośnie, a ciasto opada?", pol: "Skąd państwo bierze pieniądze na emerytury?", tec: "Czy AI naprawdę rozumie, co mówi?" },
  { his: "Królowa, która żyła bliżej lotu na Księżyc niż piramid", bio: "Ile kilometrów naczyń krwionośnych masz w sobie?", spo: "Kto wymyślił spalonego i po co?", kas: "Sztuczka z ceną, na którą każdy się łapie" },
  { fiz: "Dlaczego nocne niebo jest ciemne?", psy: "Jak odmówić i nie mieć wyrzutów sumienia?", pol: "Dwie osoby, ten sam fakt, dwa wnioski. Jak to możliwe?", mat: "Kartka złożona tyle razy, że sięga Księżyca" },
  { tec: "Co telefon wie o Tobie, choć nic nie mówisz?", che: "Czemu mydło zmywa tłuszcz, a woda nie?", bio: "Zwierzę, które prawie się nie starzeje", his: "Jeden błąd na mapie, który zmienił historię" },
];

// Jedno pojęcie, trzy stopnie:
// 1. poznaj — v[zainteresowanie] to ta sama myśl na innym przykładzie,
// 2. zastosuj — use: decyzja lub działanie w nowej sytuacji,
// 3. połącz — join: ta sama myśl w innym systemie (to).
// hint pokazujemy po pierwszej błędnej odpowiedzi, zamiast od razu podawać rozwiązanie.
export const CONCEPTS = {
  wzrost: {
    sys: "pie", name: "wzrost, który przyspiesza", tip: "Gdy coś rośnie o procent, sprawdź, ile to da po wielu powtórzeniach, a nie po jednym.",
    v: {
      kas: { q: "Wpłacasz raz 100 zł na 8% rocznie i nie ruszasz przez 40 lat. Ile jest na koncie?", o: ["Około 420 zł", "Około 1200 zł", "Około 2170 zł"], a: 2, w: "420 zł byłoby, gdyby odsetki liczyć tylko od pierwszych 100 zł. Tu odsetki też zarabiają odsetki." },
      mat: { q: "Kartka ma 0,1 mm grubości. Ile razy trzeba by ją złożyć na pół, żeby sięgnęła Księżyca?", o: ["42 razy", "4200 razy", "4 miliony razy"], a: 0, w: "Każde złożenie podwaja grubość. Po 42 złożeniach wychodzi około 440 tys. km, a do Księżyca jest około 384 tys. km. W praktyce kartki nie da się tyle razy złożyć." },
      bio: { q: "Jedna bakteria dzieli się na dwie co 20 minut. Ile ich będzie po 10 godzinach w idealnych warunkach?", o: ["Około 60", "Około 1000", "Około miliarda"], a: 2, w: "To 30 podwojeń: 2, 4, 8, 16… Dlatego jedzenia lepiej nie zostawiać długo w cieple." },
      spo: { q: "Biegasz co tydzień dystans o 1% dłuższy niż w poprzednim. O ile dłuższy jest po roku?", o: ["O 12%", "O 52%", "O około 68%"], a: 2, w: "Każdy 1% liczy się od coraz dłuższego dystansu, więc wychodzi więcej niż 52 razy 1%." },
      fiz: { q: "Rozpad jednego atomu wywołuje rozpad dwóch następnych, i tak dalej. Ile atomów rozpada się w dziesiątym kroku po pierwszym?", o: ["20", "100", "Ponad 1000"], a: 2, w: "Dziesięć podwojeń daje 1024. Tak rusza reakcja łańcuchowa. W elektrowni pręty pochłaniają nadmiar neutronów, żeby liczba nie rosła." },
    },
    hint: "Nie dodawaj, tylko mnóż krok po kroku. Co rośnie i od czego?",
    use: [
      { i: "kas", q: "Masz 20 000 zł w szufladzie, a ceny rosną o 5% rocznie. Ile będą warte te pieniądze za 10 lat w dzisiejszych cenach?", o: ["20 000 zł", "Około 12 300 zł", "Około 2000 zł"], a: 1, w: "To procent składany, tylko działa przeciwko Tobie. Ceny rosną w 10 lat o około 63%, a banknotów nie przybywa. Te 5% to założenie do zadania." },
      { i: "tec", q: "Każda osoba przekazuje fałszywą wiadomość średnio 1,2 kolejnym. Co najskuteczniej ją zatrzyma?", o: ["Jednorazowe usunięcie połowy kopii", "Obniżenie średniej poniżej 1", "Czekanie przez tydzień"], a: 1, w: "Usunięcie połowy tylko cofa zegar, bo reszta dalej się mnoży. Poniżej 1 każda runda jest mniejsza od poprzedniej." },
    ],
    join: { to: "lud", i: "psy", q: "Im więcej niechęci, tym więcej kłótni, a im więcej kłótni, tym więcej niechęci. Co to ma wspólnego z procentem składanym?", o: ["Nic, uczuć nie da się policzyć", "Skutek zasila własną przyczynę", "Jedno i drugie trwa rok"], a: 1, w: "To sprzężenie zwrotne. Im wcześniej je przerwiesz, tym mniej to kosztuje. W dobrą stronę też działa: zaufanie buduje zaufanie." },
  },
  brak: {
    sys: "dec", name: "czego tu nie widać", tip: "Zapytaj: kogo lub czego brakuje w tym obrazku?",
    v: {
      his: { q: "Druga wojna światowa. Samoloty wracają z dziurami w skrzydłach i kadłubie, ale nie w silnikach. Gdzie dodać pancerz?", o: ["Tam, gdzie jest najwięcej dziur", "Na silnikach", "Wszędzie po równo"], a: 1, w: "Widać tylko te, które wróciły. Trafione w silnik spadły. Tak rozumował statystyk Abraham Wald." },
      spo: { q: "„Ten mistrz trenował od 4. roku życia, więc wczesny start daje mistrzostwo”. Kogo tu brakuje?", o: ["Jego trenera", "Dzieci, które zaczęły tak samo wcześnie i nie zostały mistrzami", "Innych mistrzów"], a: 1, w: "Bez nich nie wiesz, czy wczesny start pomaga, czy jest po prostu częsty." },
      kas: { q: "„Fundusze, które działają od 20 lat, zarabiały świetnie”. Co może zawyżać ten wynik?", o: ["Słabe fundusze zamknięto i nie ma ich na liście", "Fundusze mają drogie reklamy", "20 lat to za krótko"], a: 0, w: "Na liście zostali tylko ci, którzy przetrwali. Średnia ocalałych jest lepsza niż średnia wszystkich." },
      tec: { q: "Aplikacja ma ocenę 4,8. O kim ta ocena mówi najmniej?", o: ["O fanach", "O osobach, które ją odinstalowały i nic nie napisały", "O nowych użytkownikach"], a: 1, w: "Kto znika po cichu, nie zostawia gwiazdek. Dotyczy to też NeuroMove." },
      psy: { q: "W internecie wszyscy znajomi mają piękne życie. Czego nie widać?", o: ["Ich zwykłych i trudnych dni", "Ich wakacji", "Ich sukcesów"], a: 0, w: "Porównujesz swoje całe życie z wybranymi chwilami innych. To nieuczciwy pojedynek." },
    },
    hint: "Wyobraź sobie wszystkich, którzy byli na starcie. Kto zniknął po drodze?",
    use: [
      { i: "kas", q: "Chcesz otworzyć kawiarnię i pytasz o radę właścicieli, którym się udało. Kogo najbardziej brakuje w tym obrazie?", o: ["Bardziej znanych właścicieli", "Tych, którzy musieli zamknąć", "Dostawców kawy"], a: 1, w: "Możliwe, że robili to samo co zwycięzcy. Dopiero porównanie pokaże, co naprawdę robi różnicę." },
      { i: "bio", q: "W szpitalu A umiera więcej pacjentów niż w szpitalu B. Co sprawdzisz, zanim ocenisz lekarzy?", o: ["Czy A przyjmuje ciężej chorych", "Który budynek jest nowszy", "Co piszą w komentarzach"], a: 0, w: "Najlepszy szpital może dostawać najtrudniejsze przypadki. Sama liczba tego nie pokaże." },
    ],
    join: { to: "lud", i: "tec", q: "AI ma wybierać kandydatów do pracy. Uczy się na danych o osobach, które firma kiedyś zatrudniła. Czego w tych danych nie ma?", o: ["Jak poradziliby sobie odrzuceni", "Jak długo ktoś pracował", "Kto dostał awans"], a: 0, w: "Jeśli dawny wybór był niesprawiedliwy, program może go powtarzać, a wynik będzie wyglądał na obiektywny." },
  },
  przyczyna: {
    sys: "prz", name: "razem to nie znaczy przez to", tip: "Szukaj trzeciej przyczyny albo sprawdź, czy strzałka nie idzie w drugą stronę.",
    v: {
      bio: { q: "Gdy rośnie sprzedaż lodów, rośnie liczba utonięć. Co z tego wynika?", o: ["Lody są niebezpieczne", "Pewnie coś trzeciego wpływa na oba", "To na pewno przypadek"], a: 1, w: "Latem ludzie jedzą więcej lodów i częściej się kąpią." },
      spo: { q: "Biegacze w drogich butach mają lepsze czasy. Jaki wniosek jest najbezpieczniejszy?", o: ["Drogie buty dają szybkość", "Może to lepsi biegacze częściej kupują drogie buty", "Cena nie ma znaczenia"], a: 1, w: "Buty mogą pomagać, ale to porównanie tego nie pokazuje. Trzeba dać różne buty tym samym biegaczom." },
      pol: { q: "W miastach, gdzie jest więcej policjantów, jest więcej przestępstw. Co jest najprostszym wyjaśnieniem?", o: ["Policja zwiększa przestępczość", "Większe miasta mają więcej jednego i drugiego", "Statystyki są fałszywe"], a: 1, w: "Najpierw przelicz na mieszkańca. Ten sam wykres da się opowiedzieć na korzyść każdej partii." },
      che: { q: "Kto pije więcej kawy, ten krócej śpi. Co jeszcze jest możliwe?", o: ["Niewyspani sięgają po więcej kawy", "Kawa nie ma związku ze snem", "Sen jest niepotrzebny"], a: 0, w: "Strzałka może iść w obie strony naraz: mało snu, więcej kawy, jeszcze mniej snu." },
      mat: { q: "Gminy z większą liczbą bocianów mają więcej urodzeń. Co sprawdzisz najpierw?", o: ["Czy bociany przynoszą dzieci", "Wielkość gmin", "Kolor bocianów"], a: 1, w: "Większa gmina ma więcej wszystkiego: gniazd, domów i dzieci." },
    },
    hint: "Poszukaj trzeciej rzeczy, która wpływa na obie. Jakie porównanie by ją wykluczyło?",
    use: [
      { i: "tec", q: "Sklep dodał w grudniu nowy przycisk i sprzedaż wzrosła. Jak najlepiej sprawdzić, czy to dzięki niemu?", o: ["Porównać z listopadem", "Pokazać przycisk losowej połowie klientów", "Zapytać projektanta"], a: 1, w: "W grudniu i tak kupuje się więcej. Losowy podział sprawia, że grupy różnią się prawie tylko przyciskiem." },
      { i: "spo", q: "Drużyna po serii porażek zmienia trenera i zaczyna wygrywać. Z czym to porównasz?", o: ["Z zespołami w podobnym kryzysie, które trenera nie zmieniły", "Z pensją poprzedniego trenera", "Z nastrojem kibiców"], a: 0, w: "Po serii porażek wyniki często poprawiają się same. Bez porównania nie wiesz, ile dał nowy trener." },
    ],
    join: { to: "psy", i: "psy", q: "Osoby, które mają cel, częściej mówią, że są zadowolone z życia. Co wynika z samego tego zdania?", o: ["Cel daje szczęście", "Jedno idzie w parze z drugim, ale kierunek jest niejasny", "Szczęśliwi nie potrzebują celu"], a: 1, w: "Może cel pomaga, może zadowolonym łatwiej go znaleźć, a może jedno i drugie. Możesz to wypróbować na sobie." },
  },
  srednia: {
    sys: "dec", name: "powrót do średniej", tip: "Po wyjątkowym wyniku spodziewaj się zwykłego, i nie szukaj od razu winnych.",
    v: {
      spo: { q: "Zawodnik strzela 4 gole w jednym meczu. Czego najrozsądniej oczekiwać w następnym?", o: ["Znowu około 4", "Wyniku bliżej jego zwykłej średniej", "Zera, bo limit wyczerpany"], a: 1, w: "Rekord to umiejętność i szczęście. Umiejętność zostaje, szczęście rzadko się powtarza." },
      mat: { q: "W 10 rzutach monetą wypadło 9 orłów. Ilu spodziewasz się w następnych 10?", o: ["Około 9", "Około 5", "Około 1, dla wyrównania"], a: 1, w: "Moneta nie pamięta. Nie kontynuuje passy i jej nie wyrównuje." },
      psy: { q: "Instruktor mówi: „Po naganie uczniowie latają lepiej, po pochwale gorzej”. Co przeoczył?", o: ["Że nagany są skuteczne", "Że po bardzo złym locie zwykle i tak przychodzi lepszy", "Że pochwał było za mało"], a: 1, w: "Tę historię opisał Daniel Kahneman. Skrajne loty i tak wracają w stronę zwykłego poziomu." },
      bio: { q: "Ból pleców jest najgorszy od miesiąca, więc bierzesz nowy suplement. Po trzech dniach jest lepiej. Co wiesz?", o: ["Suplement działa", "Jeszcze niewiele, bo najgorszy ból często sam słabnie", "Suplement szkodzi"], a: 1, w: "Po pomoc sięgamy zwykle w najgorszym momencie, a potem często jest lżej. Dlatego badania mają grupę porównawczą. Z silnym lub długim bólem idź do lekarza." },
    },
    hint: "Ile w tym wyniku było stałej umiejętności, a ile szczęścia albo pecha?",
    use: [
      { i: "kas", q: "Fundusz był w zeszłym roku najlepszy ze stu. Co to mówi o tym roku?", o: ["Pewnie znów będzie pierwszy", "Niewiele, bo część wyniku to szczęście", "Na pewno będzie ostatni"], a: 1, w: "Ktoś ze stu zawsze jest pierwszy, nawet gdyby decydował los. Lepiej patrzeć na wiele lat i na opłaty." },
      { i: "psy", q: "Dziecko przynosi szóstkę, a potem swoją zwykłą czwórkę. Która myśl jest najrozsądniejsza?", o: ["„Przestało się starać”", "„Czwórka to jego zwykły poziom, a szóstka była wyjątkowa”", "„Pochwała je zepsuła”"], a: 1, w: "Jeden słabszy wynik po świetnym to jeszcze nie spadek. O zmianie mówi dopiero kilka wyników z rzędu." },
    ],
    join: { to: "prz", i: "mat", q: "Na skrzyżowaniu był rok z wyjątkowo dużą liczbą wypadków. Postawiono fotoradar i jest ich mniej. Jak uczciwie ocenić radar?", o: ["Na pewno zadziałał", "Porównać z podobnymi skrzyżowaniami bez radaru", "Na pewno nic nie dał"], a: 1, w: "Po wyjątkowo złym roku zwykle i tak przychodzi lepszy. Radar mógł pomóc, ale pokaże to dopiero porównanie." },
  },
  czesto: {
    sys: "prz", name: "jak często to się zdarza", tip: "Zanim ocenisz jeden przypadek, zapytaj o wszystkie podobne.",
    v: {
      bio: { q: "Chorobę ma 1 osoba na 1000. Test wykrywa 99% chorych, ale myli się u 5% zdrowych. Wynik jest dodatni. Jaka jest szansa choroby?", o: ["Około 99%", "Około 50%", "Około 2%"], a: 2, w: "Na 1000 osób jest 1 chora i około 50 zdrowych z błędnym wynikiem. Dlatego lekarz zleca kolejne badanie, a nie panikę." },
      tec: { q: "Oszustwem jest 1 przelew na 10 000. System wyłapuje 99% oszustw i myli się przy 1% zwykłych przelewów. Dzwoni alarm. Czy to oszustwo?", o: ["Prawie na pewno", "Pół na pół", "Raczej nie, szansa to około 1%"], a: 2, w: "Na 10 000 przelewów jest 1 oszustwo i około 100 fałszywych alarmów." },
      pol: { q: "W wiadomościach są dziś trzy historie o tym samym rodzaju przestępstwa. Skąd wiadomo, czy jest go więcej?", o: ["Z liczby historii", "Z porównania danych z kilku lat", "Z komentarzy"], a: 1, w: "Liczba historii mówi, co redakcja uznała za ważne. Dotyczy to mediów z każdej strony." },
      spo: { q: "Nowy zawodnik trafił 3 z 3 rzutów. Jak ocenić, ile będzie trafiał w sezonie?", o: ["100%", "Bliżej średniej zawodników na jego pozycji", "Nie da się nic powiedzieć"], a: 1, w: "Trzy rzuty to mało. Zacznij od średniej i poprawiaj ocenę z każdym meczem." },
    },
    hint: "Zacznij od wszystkich podobnych przypadków. Ile razy na sto kończą się tak samo?",
    use: [
      { i: "kas", q: "Znajomy otwiera restaurację i jest pewny sukcesu. Które pytanie da najlepszą pierwszą prognozę?", o: ["Jak mocno w to wierzy?", "Ile podobnych restauracji działa po 3 latach?", "Czy ma już logo?"], a: 1, w: "Zacznij od tego, jak idzie podobnym. Dopiero potem popraw ocenę o to, co wyjątkowe u znajomego." },
      { i: "mat", q: "Pięciu znajomym podobny remont zajął od 6 do 10 tygodni. Wykonawca obiecuje 3. Co wpisujesz do planu?", o: ["3 tygodnie", "Około 8 tygodni", "Rok, na wszelki wypadek"], a: 1, w: "Plan opisuje, jak powinno pójść. Podobne remonty mówią, jak zwykle idzie." },
    ],
    join: { to: "psy", i: "psy", q: "Po filmie o katastrofie boisz się lecieć samolotem. Co pomoże ocenić prawdziwe ryzyko?", o: ["Więcej takich filmów", "Sprawdzenie, ile lotów kończy się bezpiecznie", "Samo przeczucie"], a: 1, w: "Pamięć podsuwa to, co straszne, a nie to, co częste. Lęk jest prawdziwy, ale nie jest pomiarem." },
  },
  liczba: {
    sys: "lud", name: "ta sama liczba, inne wrażenie", tip: "Zamień procent na konkretną liczbę i zapytaj: procent od czego?",
    v: {
      kas: { q: "Cena 100 zł rośnie o 50%, a potem spada o 50%. Ile wynosi?", o: ["100 zł", "75 zł", "50 zł"], a: 1, w: "150 zł, a potem połowa z tego. Spadek liczy się od większej kwoty." },
      pol: { q: "„Bezrobocie wzrosło o 20%”. Wcześniej wynosiło 5%. Ile wynosi teraz?", o: ["25%", "6%", "20%"], a: 1, w: "O 20% z 5 to o 1 punkt procentowy. Kto chce przestraszyć, powie „o 20%”. Kto chce uspokoić, powie „o jeden punkt”. Obaj mówią prawdę." },
      bio: { q: "„Ryzyko rośnie o 100%!” Wcześniej chorowała 1 osoba na 10 000. Ile teraz?", o: ["2 na 10 000", "Połowa ludzi", "Wszyscy"], a: 0, w: "Dwa razy więcej niż bardzo mało to wciąż mało. Pytaj o liczby bezwzględne." },
      che: { q: "Jogurt „90% bez tłuszczu” i jogurt „zawiera 10% tłuszczu”. Który jest chudszy?", o: ["Pierwszy", "Drugi", "Oba są takie same"], a: 2, w: "To ten sam skład, tylko opowiedziany z dwóch stron." },
    },
    hint: "Zapisz obie liczby obok siebie i zapytaj: procent od czego?",
    use: [
      { i: "kas", q: "Sklep podnosi cenę ze 100 zł na 150 zł, a potem ogłasza „30% taniej”. Ile płacisz?", o: ["70 zł, świetna okazja", "105 zł, drożej niż na początku", "120 zł, mała okazja"], a: 1, w: "30% ze 150 zł to 45 zł. Rabat jest prawdziwy, ale liczony od podniesionej ceny." },
      { i: "bio", q: "Lek A „zmniejsza ryzyko o połowę”. Lek B „zmniejsza ryzyko z 2 do 1 na 1000”. Który działa lepiej?", o: ["Lek A", "Lek B", "Mogą działać tak samo"], a: 2, w: "Z 2 na 1 to właśnie połowa. Pierwsze zdanie robi większe wrażenie, drugie daje więcej informacji." },
    ],
    join: { to: "dec", i: "tec", q: "Słupek na wykresie wygląda na trzy razy wyższy, ale oś zaczyna się od 95, a nie od zera. Co robisz?", o: ["Zakładam trzykrotny wzrost", "Czytam liczby na osi", "Uznaję wykres za kłamstwo"], a: 1, w: "Liczby mogą być prawdziwe, a wrażenie mylące. Czasem ucięta oś jest potrzebna, np. przy temperaturze ciała." },
  },
  presja: {
    sys: "lud", name: "skąd ta presja", tip: "Gdy czujesz pośpiech albo wstyd, nazwij zagrywkę na głos. Traci wtedy moc.",
    v: {
      kas: { q: "„Zostały tylko 2 sztuki, 14 osób ogląda”. Na czym gra ta strona?", o: ["Na strachu, że coś stracisz", "Na jakości towaru", "Na Twojej wiedzy"], a: 0, w: "To niedobór. Zapytaj: czy chcę tę rzecz jutro, gdy licznik zniknie?" },
      pol: { q: "„Każdy rozsądny człowiek nas popiera”. Co to za zagrywka?", o: ["Dowód", "Nacisk grupy", "Obietnica"], a: 1, w: "Zdanie nie mówi, dlaczego mieliby mieć rację. Sprawdź, czy tak samo razi Cię u strony, którą lubisz." },
      che: { q: "Reklama: „Naukowcy potwierdzają skuteczność”. Czego brakuje?", o: ["Kto, ile osób zbadał i z czym porównał", "Zdjęcia laboratorium", "Nazwy pierwiastka"], a: 0, w: "Biały fartuch to jeszcze nie badanie." },
      psy: { q: "„Gdybyś naprawdę mnie lubił, zgodziłbyś się”. Co tu się dzieje?", o: ["Szczera prośba", "Wzbudzanie winy zamiast podania powodu", "Komplement"], a: 1, w: "Możesz kogoś lubić i odmówić. Prośba podaje powód, nacisk podaje cenę." },
      tec: { q: "Aplikacja: „Nie trać serii! Wróć natychmiast!” Na czym gra?", o: ["Na niechęci do straty", "Na ciekawości", "Na wiedzy"], a: 0, w: "Strata boli bardziej, niż cieszy taki sam zysk. Seria ma pomagać Tobie, a nie rządzić Tobą, także tutaj." },
    },
    hint: "Usuń z tego pośpiech, poczucie winy i tłum. Jaki powód zostaje?",
    use: [
      { i: "tec", q: "Dzwoni „pracownik banku”: ktoś okrada Twoje konto, działaj teraz i nikomu nie mów. Co robisz?", o: ["Podaję kod, bo liczy się czas", "Rozłączam się i dzwonię na numer z karty", "Proszę o telefon wieczorem"], a: 1, w: "Pośpiech i tajemnica razem to sygnał ostrzegawczy. Prawdziwy bank pozwoli Ci się rozłączyć i oddzwonić." },
      { i: "psy", q: "Ktoś daje Ci drobny prezent, a po chwili prosi o dużą przysługę. Które pytanie pomaga zdecydować?", o: ["Czy bez prezentu też chcę to zrobić?", "Czy wypada odmówić?", "Ile kosztował prezent?"], a: 0, w: "Prezent budzi chęć odwdzięczenia się. To miłe uczucie, ale nie jest powodem do każdej zgody." },
    ],
    join: { to: "psy", i: "kas", q: "Kiedy najłatwiej ulec napisowi „tylko dziś”?", o: ["Po spokojnym śniadaniu", "Po trudnym dniu, gdy chcesz szybko poczuć się lepiej", "Z listą zakupów w ręku"], a: 1, w: "Taka zagrywka działa mocniej, gdy trafia w potrzebę. Pomaga prosta zasada: większe zakupy dopiero jutro." },
  },
  fakt: {
    sys: "psy", name: "fakt czy wyrok na siebie", tip: "Gdy usłyszysz w głowie „zawsze” albo „nigdy”, zapytaj: ile razy naprawdę?",
    v: {
      psy: { q: "Które zdanie jest faktem, a nie wyrokiem?", o: ["„Nic mi nie wychodzi”", "„Jedno spotkanie wypadło mi dziś z głowy”", "„Wszyscy mają mnie dość”"], a: 1, w: "Fakt da się sprawdzić i naprawić. „Nic” i „wszyscy” prawie zawsze przesadzają." },
      spo: { q: "Trening poszedł słabo. Które zdanie pomaga wrócić jutro?", o: ["„Nie nadaję się do sportu”", "„Dziś było wolniej niż tydzień temu”", "„Trzeba było się bardziej ukarać”"], a: 1, w: "Opis dnia zostawia miejsce na następny dzień. Wyrok je zamyka." },
      mat: { q: "Zadanie nie wychodzi. Które zdanie jest prawdziwe?", o: ["„Nie mam głowy do liczb”", "„Tego typu zadań jeszcze nie umiem”", "„Inni robią to bez wysiłku”"], a: 1, w: "Słowo „jeszcze” jest dokładniejsze, bo umiejętność można zmienić." },
      tec: { q: "Wysyłasz wiadomość z błędem do całej grupy. Co jest faktem?", o: ["„Wszyscy się ze mnie śmieją”", "„W wiadomości jest literówka, wyślę poprawkę”", "„Już nikt nie weźmie mnie na poważnie”"], a: 1, w: "Fakt od razu podpowiada następny krok. Czytanie w cudzych myślach nie podpowiada nic." },
    },
    hint: "Które zdanie mogłaby nagrać kamera?",
    use: [
      { i: "psy", q: "Dostajesz wiadomość z pracy: „Musimy porozmawiać”. Co jest faktem?", o: ["„Czeka mnie zwolnienie”", "„Ktoś prosi mnie o rozmowę”", "„Na pewno coś jest źle”"], a: 1, w: "Reszta to domysły. Możesz odpisać: „Jasne, czego dotyczy rozmowa?”" },
      { i: "spo", q: "Kolega z drużyny się spóźnia. Które zdanie najłatwiej mu przyjąć?", o: ["„Nigdy Ci nie zależy”", "„Trzy ostatnie treningi zaczęły się bez Ciebie”", "„Jesteś niepoważny”"], a: 1, w: "Z faktem można coś zrobić. Przed wyrokiem trzeba się bronić." },
    ],
    join: { to: "lud", i: "his", q: "W sporze ktoś mówi: „Wy zawsze tacy byliście”. Które pytanie najlepiej uspokaja rozmowę?", o: ["„A wy to niby lepsi?”", "„O jakiej konkretnie sytuacji mówisz?”", "„Kto tak twierdzi?”"], a: 1, w: "Słowo „zawsze” zamienia zdarzenie w wyrok na całą grupę. Konkret pozwala wrócić do rozmowy." },
  },
  skala: {
    sys: "wsz", name: "wielkie skale", tip: "Wielkie liczby zamień na coś, co znasz: dni, kroki, szklanki.",
    v: {
      fiz: { q: "Kiedy wyruszyło ze Słońca światło, które widzisz teraz za oknem?", o: ["Dokładnie teraz", "Około 8 minut temu", "Wczoraj"], a: 1, w: "Słońce jest około 150 mln km stąd, a światło pokonuje 300 tys. km na sekundę. To mniej więcej 500 sekund." },
      his: { q: "Kleopatra żyła bliżej w czasie…", o: ["budowy Wielkiej Piramidy", "lądowania na Księżycu", "Tyle samo do obu"], a: 1, w: "Piramida powstała około 2500 lat przed nią, a na Księżycu wylądowano około 2000 lat po niej." },
      mat: { q: "Milion sekund to około 12 dni. Ile to miliard sekund?", o: ["Około 4 miesięcy", "Około 3 lat", "Około 32 lat"], a: 2, w: "Miliard to tysiąc milionów. Pamiętaj o tym, gdy w wiadomościach padają „miliony” i „miliardy”." },
      bio: { q: "Ściskamy historię Ziemi do jednej doby. Kiedy pojawia się nasz gatunek?", o: ["Około południa", "Około 20:00", "W ostatnich sekundach przed północą"], a: 2, w: "Ziemia ma około 4,5 mld lat, a człowiek rozumny około 300 tys. To mniej więcej 6 sekund doby." },
      che: { q: "Czego jest więcej: cząsteczek w szklance wody czy szklanek wody w oceanach?", o: ["Szklanek wody w oceanach", "Cząsteczek w jednej szklance", "Mniej więcej tyle samo"], a: 1, w: "Cząsteczek jest ponad tysiąc razy więcej. Tak małe są." },
    },
    hint: "Zapisz liczby na kartce i porównaj je ze sobą. Zera łatwo zgubić w głowie.",
    use: [
      { i: "kas", q: "Miasto wydaje 2 mln zł na plac zabaw. Mieszka w nim 500 tys. osób. Ile to na osobę?", o: ["4 zł", "40 zł", "400 zł"], a: 0, w: "Miliony brzmią ogromnie, dopóki nie podzielisz ich przez ludzi. Teraz łatwiej ocenić, czy to dużo." },
      { i: "fiz", q: "Gdyby Ziemia była ziarnkiem grochu, jak duże byłoby Słońce?", o: ["Jak piłka tenisowa", "Jak duża piłka do ćwiczeń", "Jak blok mieszkalny"], a: 1, w: "Słońce ma średnicę około 109 razy większą od Ziemi. Przy grochu 7 mm to kula około 76 cm, oddalona o jakieś 80 metrów." },
    ],
    join: { to: "pie", i: "kas", q: "Wydajesz 1000 zł dziennie. Milion starczy na niecałe 3 lata. Na ile starczy miliard?", o: ["Na około 30 lat", "Na około 270 lat", "Na około 2700 lat"], a: 2, w: "Miliard to tysiąc milionów, więc starczy na tysiąc razy dłużej. W budżetach te dwa słowa brzmią prawie tak samo." },
  },
  wanna: {
    sys: "prz", name: "ile wpływa, a ile wypływa", tip: "Pytaj zawsze o dwie rzeczy: ile przybywa i ile ubywa.",
    v: {
      fiz: { q: "Do wanny wpływa 10 litrów na minutę, a wypływa 8. Przykręcasz kran do 9. Co robi poziom wody?", o: ["Opada", "Rośnie, ale wolniej", "Stoi w miejscu"], a: 1, w: "Wciąż wpływa więcej, niż wypływa. Tak samo działa wiele systemów, od budżetu po klimat." },
      kas: { q: "Zarabiasz 4000 zł, wydajesz 4200 zł i pożyczasz różnicę. Tniesz wydatki do 4100 zł. Co z długiem?", o: ["Maleje", "Rośnie, ale wolniej", "Stoi"], a: 1, w: "Mniejsza dziura to wciąż dziura. Dług maleje dopiero, gdy wydajesz mniej, niż zarabiasz." },
      pol: { q: "Rząd ogłasza: „Zmniejszyliśmy deficyt”. Co dzieje się z długiem państwa?", o: ["Maleje", "Nadal rośnie, tylko wolniej", "Znika"], a: 1, w: "Deficyt to dziura z jednego roku, dług to suma dziur. Każda partia lubi mylić te słowa, gdy jej to pasuje." },
      tec: { q: "Dostajesz 50 maili dziennie, odpisujesz na 40. Od jutra odpisujesz na 45. Co ze skrzynką?", o: ["Pustoszeje", "Zapełnia się wolniej", "Bez zmian"], a: 1, w: "Większy wysiłek nie wystarczy, dopóki dopływ jest większy. Czasem lepiej przykręcić kran." },
    },
    hint: "Co jest teraz większe: dopływ czy odpływ?",
    use: [
      { i: "bio", q: "Jezioro zarasta, bo co roku spływa do niego nawóz. Gmina raz wyławia glony. Co będzie za kilka lat?", o: ["Jezioro zostanie czyste", "Glony wrócą, bo nawóz dalej spływa", "Nawóz sam zniknie"], a: 1, w: "Usunięto skutek, a dopływ został. Trwała zmiana zaczyna się od kranu." },
      { i: "psy", q: "W tygodniu śpisz za krótko, a w niedzielę odsypiasz. W środę znów padasz ze zmęczenia. Co zmieni najwięcej?", o: ["Jeszcze dłuższa niedziela", "Trochę więcej snu każdej nocy", "Więcej kawy"], a: 1, w: "Jednorazowe uzupełnienie nie wystarczy, gdy codziennie ubywa więcej, niż przybywa. Gdy zmęczenie trwa mimo snu, warto pójść do lekarza." },
    ],
    join: { to: "wsz", i: "fiz", q: "Świat wypuszcza trochę mniej CO₂ niż rok temu, ale wciąż więcej, niż pochłaniają lasy i oceany. Co z ilością CO₂ w powietrzu?", o: ["Spada", "Nadal rośnie, tylko wolniej", "Stoi w miejscu"], a: 1, w: "To ta sama wanna. Poziom zacznie opadać dopiero wtedy, gdy dopływ będzie mniejszy niż odpływ." },
  },
};

const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;

// Kroki ścieżek: q — pytanie z odpowiedzią, ch — wybór bez oceny, sim — suwak, prob — prognoza.
export const PATHS = {
  procent: {
    sys: "pie", name: "Procent składany", steps: [
      { t: "c", c: "wzrost", i: "kas" },
      { t: "sim", q: "Przesuń czas i zobacz, kiedy różnica robi się ogromna" },
      { t: "q", q: "Pożyczasz 1000 zł na 10% miesięcznie i przez rok nic nie spłacasz. Ile oddajesz?", o: ["1100 zł", "2200 zł", "Około 3140 zł"], a: 2, w: "To ten sam mechanizm, tylko pracuje dla pożyczkodawcy.", d: "Przy pożyczce sprawdź, czy procent jest roczny, czy miesięczny." },
      { t: "q", q: "Ania odkłada 200 zł miesięcznie od 25 do 35 roku życia i przestaje. Bartek odkłada tyle samo od 35 do 65. Kto ma więcej w wieku 65 lat przy 7% rocznie?", o: ["Bartek, wpłacał 3 razy dłużej", "Ania, zaczęła wcześniej", "Mają tyle samo"], a: 1, w: "Ania wpłaca 24 tys. zł i ma około 252 tys. Bartek wpłaca 72 tys. i ma około 227 tys. Te 7% to założenie do zadania, a nie obietnica. Pominięto inflację i podatki.", d: "Najcenniejszy jest czas, nawet przy małych kwotach." },
      { t: "q", q: "Masz 5000 zł oszczędności i 5000 zł długu na karcie na 20% rocznie. Co zwykle ma najwięcej sensu?", o: ["Zainwestować wszystko", "Spłacić większość długu i zostawić małą rezerwę", "Nic nie ruszać"], a: 1, w: "Spłata daje pewne 20% rocznie, bo tyle przestajesz tracić. Rezerwa chroni przed kolejnym długiem.", d: "Zanim zaczniesz pomnażać, zatrzymaj to, co rośnie przeciwko Tobie.", s: "To nauka, nie porada inwestycyjna." },
    ],
  },
  kat: {
    sys: "psy", name: "Wewnętrzny kat", steps: [
      { t: "ch", q: "Zawalasz ważny termin. Co słyszysz w głowie najczęściej?", o: ["„Zawsze wszystko psuję”", "„Nie udało się. Co mogę zrobić teraz?”", "„To przez innych”"], w: "Pierwsze zdanie ocenia całego człowieka. Drugie opisuje zdarzenie i szuka następnego ruchu. Trzecie oddaje ster komuś innemu." },
      { t: "c", c: "fakt", i: "psy" },
      { t: "q", q: "Która odpowiedź dla siebie najbardziej pomaga ruszyć dalej?", o: ["„Należy mi się kara”", "„To był błąd. Przepraszam i ustawiam przypomnienie”", "„Nie ma o czym mówić”"], a: 1, w: "Bierze odpowiedzialność i od razu daje następny krok. Przegląd 27 badań pokazał, że ćwiczenia życzliwości dla siebie umiarkowanie zmniejszają samokrytykę.", d: "Mów do siebie tak, jak do przyjaciela, który popełnił ten sam błąd.", s: link("https://link.springer.com/10.1007/s12671-019-01134-6", "M. Ferrari i in., 2019") + ". To ćwiczenie, nie terapia. Gdy takie myśli przytłaczają, warto porozmawiać z psychologiem." },
    ],
  },
  mysi: {
    sys: "psy", name: "Mysi raj", steps: [
      { t: "q", q: "Rok 1968. Osiem myszy dostaje raj: jedzenia i wody bez limitu, zero wrogów. Co dzieje się po kilku latach?", o: ["Żyją długo i szczęśliwie", "Kolonia rośnie do 2200, a potem wymiera", "Nic ciekawego, liczba jest stała"], a: 1, w: "Najpierw podwajała się co 55 dni. Potem zaczęły się walki, młode rzadko przeżywały, a część samców tylko jadła, spała i czyściła futro." },
      { t: "q", q: "Czego według badacza, Johna Calhouna, zabrakło?", o: ["Lepszego jedzenia", "Miejsca w grupie i roli do odegrania", "Surowszych zasad"], a: 1, w: "Myszy, które przegrały walkę o miejsce, nie mogły odejść i zacząć gdzie indziej. Zostały syte, ale bez roli.", d: "Zapytaj siebie: kto dziś na mnie liczy?", s: link("https://www.sciencehistory.org/stories/magazine/mouse-heaven-or-mouse-hell/", "Science History Institute") },
      { t: "q", q: "Czy to dowód, że dobrobyt zniszczy ludzi?", o: ["Tak, z nami będzie tak samo", "Nie, to dobre pytanie, ale nie dowód", "Nie, to badanie nie ma żadnej wartości"], a: 1, w: "To była jedna zamknięta kolonia myszy. My możemy wyjść z klatki, wymyślić sobie nową rolę i nauczyć się czegoś nowego.", d: "Mocna historia to początek myślenia, a nie koniec.", s: link("https://www.the-scientist.com/universe-25-1968-1973-69941", "The Scientist") },
      { t: "q", q: "Uczniowie ćwiczyli matematykę z AI, która podawała gotowe odpowiedzi. Jak wypadli, gdy ją zabrano?", o: ["Lepiej niż reszta", "O 17% gorzej niż uczniowie bez AI", "Tak samo"], a: 1, w: "Druga grupa miała AI, która dawała wskazówki zamiast rozwiązań. Tam ta strata prawie zniknęła.", d: "Najpierw spróbuj 2 minuty bez pomocy, potem zapytaj AI.", s: link("https://ideas.repec.org/a/nas/journl/v122y2025pe2422633122.html", "H. Bastani i in., PNAS 2025") },
      { t: "ch", q: "Co wybierasz na ten tydzień?", o: ["Nauczę się jednej nowej rzeczy", "Pomogę komuś w czymś, co umiem", "Raz dziennie policzę lub zapamiętam coś bez telefonu"], w: "Dobry wybór. Wygoda jest w porządku, dopóki zostawia Ci coś do zrobienia." },
    ],
  },
  prognoza: {
    sys: "prz", name: "Czy da się przewidzieć przyszłość?", steps: [
      { t: "q", q: "Ktoś w 1984 roku trafnie opisał część dzisiejszej techniki i zapowiedział przełom w 2033. Jak to ocenić?", o: ["Skoro coś trafił, reszta też się spełni", "Sprawdzić każdą część osobno, także pomyłki", "Wyśmiać, bo to było dawno"], a: 1, w: "Można trafić w jednym i mylić się w drugim. Trafienia pamiętamy, pudła znikają.", d: "Oceniaj zdania, nie osobę." },
      { t: "q", q: "Co najbardziej pomaga przewidywać trafniej?", o: ["Duża pewność siebie", "Pytanie, jak często coś takiego się zdarza", "Jedna teoria, która tłumaczy wszystko"], a: 1, w: "W czteroletnim turnieju prognoz trening krótszy niż godzina poprawiał trafność o około 6–12%.", d: "Zanim zgadniesz, zapytaj: jak często to się dotąd zdarzało?", s: link("https://www.cambridge.org/core/product/123EB18425391D05FA6581FDBB3F309F/core-reader", "turniej prognoz, Cambridge") },
      { t: "prob", q: "Twoja kolej: jaka jest szansa, że jutro będzie u Ciebie padać?", w: "Sprawdź jutro. Dobra prognoza 70% to taka, która sprawdza się 7 razy na 10, a nie za każdym razem." },
    ],
  },
};

// Misje: złożony problem bez jednej dobrej odpowiedzi. fx działa od razu, later po tylu latach (after).
// flow zmienia to, ile wody przybywa lub ubywa co roku. Liczby są wymyślone, mechanizmy prawdziwe.
export const MISSIONS = {
  woda: {
    sys: "prz", name: "Miasto bez wody", icon: "💧",
    intro: "Rządzisz miastem przez 5 lat. Zbiornik opada, bo co roku ubywa więcej wody, niż przybywa. Każda decyzja coś daje i coś zabiera, a część skutków przyjdzie dopiero później.",
    gauges: { woda: ["💧", "Woda"], kasa: ["🪙", "Pieniądze"], ludzie: ["🤝", "Zaufanie ludzi"], natura: ["🌿", "Przyroda"] },
    begin: { woda: 50, kasa: 60, ludzie: 60, natura: 60 },
    flow: -8,
    years: [
      { q: "Zbiornik jest w połowie pusty. Od czego zaczynasz?", o: [
        { t: "Głębsze studnie", fx: { woda: 22, kasa: -12 }, w: "Woda jest od razu i wszyscy oddychają z ulgą.", later: { after: 2, fx: { natura: -20, woda: -6 }, w: "Głębokie studnie obniżyły wodę pod ziemią. Wyschły stawy i płytkie studnie na wsi." } },
        { t: "Naprawa dziurawych rur", fx: { kasa: -18, woda: 4 }, w: "Drogo, rozkopane ulice, a efektu prawie nie widać.", later: { after: 1, flow: 4, fx: { ludzie: 4 }, w: "Rury przestały cieknąć. Od teraz co roku ubywa o połowę mniej wody." } },
        { t: "Prośba o oszczędzanie", fx: { woda: 10, ludzie: -2 }, w: "Większość pomaga i zużycie szybko spada.", later: { after: 2, fx: { woda: -6 }, w: "Zapał opadł. Część osób wróciła do starych nawyków." } },
      ] },
      { q: "To nie wystarcza. Kto dostanie mniej wody?", o: [
        { t: "Mniej dla rolników", fx: { woda: 14, ludzie: -6 }, w: "Pola zużywały najwięcej, więc oszczędność jest duża.", later: { after: 1, fx: { kasa: -8, ludzie: -4 }, w: "Zbiory były mniejsze i warzywa podrożały wszystkim." } },
        { t: "Mniej dla fabryki", fx: { woda: 12, kasa: -8 }, w: "Fabryka zwalnia, a do budżetu wpływa mniej podatków.", later: { after: 2, fx: { ludzie: -8, natura: 6 }, w: "Część osób straciła pracę. Rzeka obok fabryki jest za to czystsza." } },
        { t: "Wszyscy po równo", fx: { woda: 9, ludzie: -5 }, w: "Zasada jest prosta i łatwo ją wyjaśnić.", later: { after: 1, fx: { ludzie: -4 }, w: "Po równo nie znaczyło tak samo trudno. Szpital i dom seniora odczuły to najmocniej." } },
      ] },
      { q: "Co robisz z ceną wody?", o: [
        { t: "Wyższa dla wszystkich", fx: { woda: 12, kasa: 14, ludzie: -14 }, w: "Zużycie spada, w kasie przybywa, ale uboższym jest ciężko." },
        { t: "Tania do limitu, potem droga", fx: { woda: 8, kasa: 6, ludzie: -3 }, w: "Podstawowe potrzeby są tanie, a podlewanie trawnika drogie.", later: { after: 1, fx: { ludzie: -5 }, w: "Duże rodziny częściej przekraczały limit i czuły się ukarane." } },
        { t: "Bez zmian", fx: { ludzie: 6, kasa: -8 }, w: "Ludzie są zadowoleni, a miasto dopłaca do każdego litra.", later: { after: 1, fx: { woda: -7 }, w: "Tania woda nie zachęcała do oszczędzania." } },
      ] },
      { q: "Przychodzi deszczowy rok i zbiornik się podnosi. Co teraz?", event: { woda: 20 }, o: [
        { t: "Koniec ograniczeń", fx: { ludzie: 14 }, w: "Miasto świętuje, fontanny znowu działają.", later: { after: 1, fx: { woda: -16 }, w: "Deszcz się skończył, a duże zużycie zostało." } },
        { t: "Mokradła i zbiorniki na deszcz", fx: { kasa: -16, natura: 14 }, w: "Wielu pyta: po co wydawać, skoro właśnie pada?", later: { after: 1, flow: 3, fx: { woda: 8 }, w: "Mokradła zatrzymały deszcz jak gąbka i oddają go w suche miesiące." } },
        { t: "Ograniczenia zostają", fx: { kasa: 8, ludzie: -10 }, w: "Zapas rośnie, ale trudno wyjaśnić, czemu nadal trzeba oszczędzać." },
      ] },
      { q: "Sąsiednie miasto prosi o wodę. U nich jest gorzej niż u Ciebie.", o: [
        { t: "Dzielę się za darmo", fx: { woda: -12, ludzie: 4 }, w: "Jedni są dumni, inni pytają, czy wystarczy dla nich.", later: { after: 1, fx: { ludzie: 6, kasa: 6 }, w: "Sąsiedzi pomogli przy wspólnym wodociągu." } },
        { t: "Sprzedaję po wysokiej cenie", fx: { woda: -12, kasa: 16 }, w: "Kasa się napełnia, a sąsiedzi nie mają wyboru.", later: { after: 1, fx: { ludzie: -8 }, w: "Sąsiedzi zapamiętali tę cenę i zerwali wspólne plany." } },
        { t: "Odmawiam", fx: { ludzie: -4 }, w: "Własny zbiornik jest bezpieczny.", later: { after: 1, fx: { ludzie: -4, natura: -6 }, w: "Sąsiedzi zaczęli pompować wodę z tej samej rzeki, wyżej od Ciebie." } },
      ] },
    ],
    explain: { q: "Powiedz na głos, po swojemu: która decyzja zmieniła najwięcej i dlaczego?", w: "Większość decyzji dolewa wody raz. Naprawa rur i mokradła zmieniają to, ile jej ubywa <strong>co roku</strong>, dlatego na początku wyglądają słabo, a z czasem dają najwięcej. Donella Meadows uczyła, żeby w każdym systemie szukać takich miejsc. To nie znaczy, że zawsze są najlepsze: kosztują, gdy pieniędzy i cierpliwości jest najmniej." },
    tip: "Przy następnym problemie zapytaj: czy to dolewa wody raz, czy naprawia rurę?",
  },
};

// „Dwie strony”: a i b to ta sama zasada z zamienionymi rolami; opcje mają ten sam porządek.
// how — pytanie o mechanizm (bez oceny), sides — najmocniejsze argumenty obu stron.
export const DILEMMAS = {
  emerytury: {
    i: "pol", adult: true, name: "Pieniądze na dziś czy na jutro",
    a: { q: "W budżecie zostaje jedna wolna pula. Na co ją przeznaczasz?", o: ["Na dodatkową wypłatę dla dzisiejszych emerytów", "Na przyszłe emerytury dzisiejszych 20-latków"] },
    b: { q: "Mija 50 lat. To Ty żyjesz z emerytury, a o puli decydują młodzi. Co powinni wybrać?", o: ["Dodatkową wypłatę dla Ciebie i innych emerytów", "Odłożenie na własną przyszłość"] },
    how: { q: "Spróbuj wyjaśnić na głos: skąd biorą się pieniądze na dzisiejsze emerytury?", w: "Głównie ze składek osób, które dziś pracują, a brakującą część dopłaca budżet z podatków. Gdy na jednego emeryta przypada mniej pracujących, trzeba zmienić składki, podatki, wiek emerytalny albo wysokość świadczeń." },
    sides: [["Wypłata dziś", "Ci ludzie już przepracowali swoje i nie mogą dorobić. Rachunki za leki i ogrzewanie mają teraz, a nie za 40 lat."], ["Odkładanie", "Pracujących na jednego emeryta ubywa. Obietnica bez pokrycia uderzy w tych, którzy dziś nawet nie mają prawa głosu."]],
  },
  wiek: {
    i: "pol", adult: true, name: "Dłużej pracować czy mniej dostawać",
    a: { q: "Żyjemy dłużej, więc na emerytury brakuje pieniędzy. Urzędnik po 40 latach przy biurku ma…", o: ["pracować kilka lat dłużej", "dostać niższą emeryturę o czasie"] },
    b: { q: "Ta sama zasada, inna osoba: murarz po 40 latach na budowie ma…", o: ["pracować kilka lat dłużej", "dostać niższą emeryturę o czasie"] },
    how: { q: "Wyjaśnij na głos: dlaczego dłuższe życie w ogóle kosztuje system emerytalny?", w: "Ta sama suma składek musi wystarczyć na więcej lat wypłat. Zostają cztery pokrętła: dłuższa praca, wyższe składki lub podatki, niższe emerytury albo więcej pracujących." },
    sides: [["Dłuższa praca", "Emerytury zostają godne, a wielu ludzi po sześćdziesiątce ma siły i doświadczenie."], ["Emerytura o czasie", "Nie każde ciało wytrzyma dłużej. Wybór, kiedy odejść, należy się po dekadach pracy."]],
  },
  wpis: {
    i: "pol", adult: true, name: "Czyj wpis wolno usunąć",
    a: { q: "Portal usuwa ostry, ale zgodny z prawem wpis polityka, którego nie znosisz. Co o tym myślisz?", o: ["Dobrze, że usunęli", "Powinni zostawić"] },
    b: { q: "Portal usuwa równie ostry wpis polityka, którego popierasz. Co teraz?", o: ["Dobrze, że usunęli", "Powinni zostawić"] },
    how: { q: "Wyjaśnij na głos: kto miałby decydować, co jest „zbyt ostre”, i według jakiej zasady?", w: "Każda zasada trafi kiedyś w ręce kogoś, z kim się nie zgadzasz. To dobry test, czy jest uczciwa." },
    sides: [["Usuwać", "Ostre słowa potrafią zastraszyć i uciszyć innych. Prywatny portal może mieć regulamin."], ["Zostawiać", "Kto decyduje, co wolno mówić, ma ogromną władzę. Na złe słowa lepiej odpowiadać słowami."]],
  },
  spadek: {
    i: "kas", adult: true, name: "Podatek od dużego spadku",
    a: { q: "Ktoś obcy dostaje w spadku 10 milionów. Czy państwo powinno zabrać z tego dużą część?", o: ["Tak", "Nie"] },
    b: { q: "To Ty całe życie budujesz firmę wartą 10 milionów i chcesz ją zostawić dzieciom. Czy zasada jest ta sama?", o: ["Tak, państwo bierze dużą część", "Nie, wszystko dla dzieci"] },
    how: { q: "Wyjaśnij na głos: co stałoby się z firmą, gdyby podatek trzeba było zapłacić od razu gotówką?", w: "Zależy od szczegółów: progu, stawki i rozłożenia na raty. Spór o „tak” lub „nie” często znika, gdy zaczyna się rozmowa o progu." },
    sides: [["Podatek", "Dziecko nie zapracowało na te pieniądze. Wyrównuje to start i pozwala mniej opodatkować pracę."], ["Bez podatku", "Od tych pieniędzy zwykle już płacono podatki. Troska o dzieci to jeden z głównych powodów, żeby pracować i oszczędzać."]],
  },
  sedzia: {
    i: "spo", name: "Błąd sędziego",
    a: { q: "Finał. Sędzia myli się na niekorzyść Twojej drużyny i przegrywacie. Co powinno się stać?", o: ["Powtórzyć mecz", "Wynik zostaje"] },
    b: { q: "Ten sam błąd, ale na korzyść Twojej drużyny. Macie puchar. Co teraz?", o: ["Powtórzyć mecz", "Wynik zostaje"] },
    how: { q: "Wyjaśnij na głos: od jak dużego błędu trzeba by powtarzać mecz?", w: "Jeśli od każdego, sezon się nie skończy. Jeśli od żadnego, błąd może dać puchar. Każda granica kogoś zaboli." },
    sides: [["Powtórka", "Sport ma nagradzać lepszych, a nie szczęście do sędziego."], ["Wynik zostaje", "Błędy są częścią gry i zdarzają się obu stronom. Mecz musi się kiedyś skończyć."]],
  },
  elektrownia: {
    i: "fiz", name: "Elektrownia za oknem",
    a: { q: "Kraj potrzebuje prądu. Nowa elektrownia ma stanąć 300 km od Ciebie. Mieszkańcy tam protestują. Budować?", o: ["Budować", "Szukać innego miejsca"] },
    b: { q: "Zmiana planu: ta sama elektrownia stanie 5 km od Twojego domu. Budować?", o: ["Budować", "Szukać innego miejsca"] },
    how: { q: "Wyjaśnij na głos: co się dzieje, gdy każda gmina powie „tylko nie u nas”?", w: "Prąd nadal jest potrzebny, więc powstanie tam, gdzie opór jest najsłabszy, a nie tam, gdzie miejsce jest najlepsze." },
    sides: [["Budować", "Wszyscy korzystają z prądu, więc ktoś musi mieć elektrownię blisko. Można to uczciwie wynagrodzić."], ["Szukać dalej", "Ludzie mają prawo decydować o miejscu, w którym żyją. Koszt nie powinien spadać zawsze na tych samych."]],
  },
  cukier: {
    i: "che", name: "Podatek od przyjemności",
    a: { q: "Państwo podnosi cenę produktu, którego nie lubisz, bo szkodzi zdrowiu. W porządku?", o: ["Tak", "Nie, każdy decyduje sam"] },
    b: { q: "Teraz podnosi cenę Twojej ulubionej przyjemności, z tego samego powodu. W porządku?", o: ["Tak", "Nie, każdy decyduje sam"] },
    how: { q: "Wyjaśnij na głos: kto zapłaci najwięcej, gdy zdrożeje tani, popularny produkt?", w: "Wyższa cena mocniej uderza w osoby, które mniej zarabiają, ale to one mogą też najwięcej zyskać na zdrowiu. Oba zdania są prawdziwe naraz." },
    sides: [["Podatek", "Za leczenie płacimy wspólnie, więc wspólnie możemy zniechęcać do tego, co szkodzi."], ["Wolny wybór", "Dorosły człowiek ma prawo do swoich przyjemności, także niezdrowych. Gdzie byłaby granica?"]],
  },
  algorytm: {
    i: "tec", name: "Decyduje algorytm",
    a: { q: "Algorytm wybiera kandydatów do pracy. Średnio myli się rzadziej niż ludzie. Twoja firma go używa. Dobrze?", o: ["Dobrze", "Niech decyduje człowiek"] },
    b: { q: "Ten sam algorytm odrzuca Ciebie i nikt nie umie powiedzieć dlaczego. Dobrze?", o: ["Dobrze", "Niech decyduje człowiek"] },
    how: { q: "Wyjaśnij na głos: skąd algorytm wie, kto jest dobrym kandydatem?", w: "Uczy się na dawnych decyzjach. Jeśli były niesprawiedliwe, może je powtarzać. Człowiek też powtarza swoje błędy, tylko trudniej je policzyć." },
    sides: [["Algorytm", "Mniej pomyłek to więcej osób ocenionych właściwie. Nie ma złego humoru ani znajomych."], ["Człowiek", "Odrzucona osoba powinna usłyszeć powód i móc się odwołać."]],
  },
  natura: {
    i: "bio", name: "Wilk przy wsi",
    a: { q: "Wilki wracają w góry daleko od Ciebie i czasem zabijają owce. Co robić?", o: ["Chronić wilki, płacić za straty", "Pozwolić na odstrzał"] },
    b: { q: "Wilki pojawiają się tam, gdzie masz dom, psa i dzieci. Co robić?", o: ["Chronić wilki, płacić za straty", "Pozwolić na odstrzał"] },
    how: { q: "Wyjaśnij na głos: co zmienia się w lesie, gdy znika drapieżnik?", w: "Zwykle przybywa zwierząt, na które polował, a one zjadają młode drzewa. Skala zależy od miejsca." },
    sides: [["Ochrona", "Drapieżnik jest częścią lasu, a szkody da się ograniczyć ogrodzeniem, psami i odszkodowaniem."], ["Odstrzał", "Łatwo chronić wilka z daleka. Ryzyko ponoszą ci, którzy mieszkają obok."]],
  },
  prawda: {
    i: "psy", name: "Prawda czy spokój",
    a: { q: "Przyjaciel pokazuje Ci swój projekt i jest z niego dumny. Widzisz poważny błąd. Co robisz?", o: ["Mówię od razu", "Chwalę i nie psuję mu dnia"] },
    b: { q: "To Ty pokazujesz projekt, a przyjaciel widzi błąd. Czego od niego chcesz?", o: ["Żeby powiedział od razu", "Żeby pochwalił i nie psuł mi dnia"] },
    how: { q: "Powiedz na głos: jakimi słowami da się przekazać prawdę i nie zranić?", w: "Pomaga pytanie o zgodę: „Widzę jedną rzecz do poprawy. Chcesz teraz czy jutro?”. Wtedy nie trzeba wybierać między prawdą a spokojem." },
    sides: [["Prawda od razu", "Później błąd będzie droższy. Szacunek to też mówienie rzeczy trudnych."], ["Najpierw spokój", "Dobra chwila zmienia wszystko. Uwaga rzucona w złym momencie tylko zaboli."]],
  },
};

export const LIBRARY = [
  ["Zygmunt Freud", "Objaśnianie marzeń sennych", "https://www.gutenberg.org/ebooks/66048", "Cała książka za darmo, po angielsku"],
  ["Carl Gustav Jung", "Człowiek i jego symbole"],
  ["Viktor Frankl", "Wykład o wierze w ludzi, 1972", "https://www.ted.com/talks/viktor_frankl_why_believe_in_others", "Film"],
  ["Maxwell Maltz", "Psychocybernetyka"],
  ["Robert Greene", "48 praw władzy"],
  ["Napoleon Hill", "Myśl i bogać się"],
  ["Warren Buffett", "Zasady dla wspólników Berkshire", "https://berkshirehathaway.com/owners.html", "Tekst po angielsku"],
  ["John C. Lennox", "Debaty i wykłady", "https://www.johnlennox.org/videos", "Filmy po angielsku"],
  ["Donella Meadows", "Punkty dźwigni w systemach", "https://donellameadows.org/archives/leverage-points-places-to-intervene-in-a-system/", "Artykuł po angielsku"],
];
