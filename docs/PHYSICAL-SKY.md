# Założenia Physical Sky
Obliczenia lokalne, bez obowiązkowych API. Oddziel dokładność efemeryd od kosztu grafiki. Dane HA: weather, sun, latitude/longitude/elevation/time_zone, dostępne atrybuty meteorologiczne wraz z jednostkami i walidacją. Brak danych oznacza jawny domyślny parametr, nie pomiar. Nie podwajaj korekty ciśnienia i wysokości. Model atmosfery powinien mieć spójne jednostki, dodatnią energię, rozdzielone rozpraszanie/absorpcję i ciągłość świtu/nocy. Porównaj analityczny model z referencyjnym całkowaniem optycznej głębokości; LUT dopiero po pomiarach. Chmury muszą korzystać z tego samego oświetlenia co niebo. Ciała niebieskie mają poprawną projekcję i proporcje, fazę, orientację względem obserwatora; ewentualne powiększenie tarcz jawnie konfigurowalne. Zanieczyszczenie światłem i aerozole konfigurowalne, bez udawania rzeczywistych lokalnych pomiarów. Gwiazdy i tekstura Księżyca lokalne, źródło i licencja w repo. Tryb Eco/Balanced/High/Cinema/Auto: budżety jakości niezależne od astronomii. Symulacja przybliżona, nie prognoza dokładnego wyglądu chmur.

## Masa optyczna nad obserwatorem

Dla promienia skierowanego nad horyzont przyjmujemy sferyczną atmosferę o gęstości względnej exp(−z/H). Funkcja atmosphereMass zwraca stosunek kolumny wzdłuż promienia do kolumny pionowej. Przy horyzoncie z ≈ s²/(2r), więc całka podzielona przez H dąży w przybliżeniu do √(πr/(2H)). Stąd współczynnik 8/π pod pierwiastkiem w mianowniku. Dla dużego sinusa elewacji współczynnik 4 przybliża pierwszą poprawkę od krzywizny. Przejście między nimi jest empiryczne. H i promień r podajemy w kilometrach.

Weryfikacja obejmuje geometrię kolumny dla H = 8 i 1,2 km. Nie ocenia profilu ozonu, jasności nieba, rozpraszania wielokrotnego ani promieni poniżej horyzontu.

## Początki wersji WebGL

Punktem wyjścia do prac nad wersją WebGL był [Cielo Weather Card](https://github.com/fabioscarparo/cielo-weather-card) autorstwa **Fabio Scarparo**, udostępniony na licencji **MIT**. Z Cielo pochodzą początkowe moduły renderowania. W tym repozytorium rozwinięto na tej podstawie Physical Sky oraz opisane niżej obliczenia astronomiczne, atmosferę, pogodę i integrację z HA. Oryginalny Cielo nie jest już osobnym silnikiem do wyboru. W dystrybuowanym kodzie zachowano oryginalny copyright i treść licencji MIT. Projekt jest rozwijany niezależnie.

## Księżyc w Physical Sky

Skrócone szeregi z rozdziału 47 książki J. Meeusa „Astronomical Algorithms” obejmują 30 wyrazów długości i promienia oraz 18 szerokości. Model odejmuje wektor obserwatora WGS84 z wysokością HA. Azymut jest liczony od północy zgodnie z ruchem wskazówek zegara. Wysokość jest geometryczna, bez refrakcji. Pole range zawiera odległość od obserwatora w km. Panel pokazuje odległość od środka Ziemi i geocentryczny procent oświetlenia. Kierunek jasnego brzegu korzysta z lokalnego kąta godzinnego. Przyjęto TT−UTC = 69,184 s i UT1 ≈ UTC. Pominięto nutację. Starszy model Cielo pozostaje wyłącznie referencją testową. Projekcja kamery nadal kompresuje kąty.

## Refrakcja i rozmiar tarczy

Physical Sky stosuje wzór Sæmundssona do geometrycznej wysokości środka Księżyca. Poprawka przy horyzoncie wynosi ok. 0,483° dla 10°C i 1010 hPa. Poniżej −1° wygasa do zera przy −2°. Ciśnienie szacujemy z wysokości tylko raz. Temperatura w trybie na żywo pochodzi z HA (°C lub °F), poza zakresem −90…60°C, bez danych i w symulacji przyjmujemy 10°C. Wysokość pozorna steruje kierunkiem i widocznością. Nie modelujemy spłaszczenia tarczy ani anomalnej refrakcji.

Promień Księżyca w radianach wynosi asin(1737,4 km / odległość od obserwatora). Słońce ma przybliżony promień 0,00465 rad. Obie tarcze używają tej samej skali stycznej przy horyzoncie i okrągłej maski w pikselach. 1× oznacza skalę odniesienia kamery, 6× to domyślne powiększenie dla czytelności. Położenie środka nadal podlega kompresji kadru. Panel pokazuje średnicę kątową przed powiększeniem.

## Orientacja powierzchni

Physical Sky oblicza optyczną librację z topocentrycznego kierunku Księżyca według rozdziału 53 Meeusa. Od kąta pozycyjnego bieguna odejmujemy kąt paralaktyczny. Obrót powierzchni jest niezależny od oświetlenia. Pominięto fizyczne drgania osi. Mapa 256×208 korzysta z kanału B atlasu szumu. Źródło i warunki użycia opisuje [dokumentacja mapy](../experimental/assets/README.md).

## Cienie terenu Księżyca

Kanał alfa atlasu szumu zawiera wysokości LOLA. Shader obraca kierunek światła razem z mapą i mierzy nachylenie w przekroju skierowanym ku Słońcu. Przy granicy dnia i nocy sprawdza profil horyzontu w ośmiu krokach po 22 km z poprawką na krzywiznę Księżyca. Wygładzenie progu ogranicza ostre przejście cienia. To lokalne przybliżenie, szczególnie przy biegunach. Siatka ma około 27 × 21 km na równiku, więc małe kratery, szczegóły koron i dokładne długości cieni nie są rozdzielone. Kontur tarczy pozostaje kulisty.

## Gwiazdy i Droga Mleczna

Physical Sky przelicza lokalny czas gwiazdowy i osie obserwatora do J2000 z precesją IAU 1976. Pomijamy m.in. ruchy własne, aberrację i refrakcję gwiazd. Tabela 1024×512 RGBA przechowuje przesunięcie do pobliskiej gwiazdy, jasność i barwę. Rozmiar punktu liczymy w pikselach po projekcji. Bardzo bliskie pary mogą zlać się w jeden punkt. W laboratorium kierunki ciał niebieskich obracają się razem z kamerą.

Orientacja pasa i kierunek centrum wynikają z osi galaktycznych ICRS. Rozkład światła, pyłu i tłumienie przez blask Księżyca są umowne. Księżyc zasłania tło gwiezdne. Jasność i barwy nie są kalibrowaną fotometrią. [Pochodzenie i licencja danych](../experimental/assets/README.md).

## Kamera i oznaczenia Dynamic Weather Background

Auto kieruje widok ku równikowi. Wybór N, NE, E, SE, S, SW, W, NW lub ruch suwaka ustala azymut od północy zgodnie z ruchem wskazówek zegara. FOV zależy od proporcji ekranu (66–129°). Pionowa współrzędna tan(wysokość/2) mieści sylwetki gór i większość nieba. Teren jest proceduralny, bez danych o okolicy. Podpisy 25 gwiazd są opcjonalne i mogą wskazywać obiekty przesłonięte przez chmury.

Obrót do wybranego kierunku trwa od 0,8 do ok. 1,59 s i wybiera krótszy łuk. Suwak śledzi zmiany z wygładzeniem wykładniczym. Skala 1×, 3×, 6× lub 12× zmienia się przez 0,8 s przy nieruchomej kamerze. Wyłączenie pogody animowanej zachowuje krótkie przejścia, preferencja ograniczenia ruchu w systemie je wyłącza.

Chmury i teren obracają się wraz z kierunkiem obserwacji. Rozkład światła na chmurach zależy od wysokości w warstwie, głębokości optycznej i położenia Słońca. Przybliżone ścinanie zmienia kształt chmur wraz z wysokością. Powyżej 6× nachylenie powierzchni Księżyca jest stopniowo liczone z mniejszym odstępem próbek (11 zamiast 22 km przy 12×). Rozdzielczość danych wysokościowych pozostaje bez zmian.

## Trzy piętra chmur

W Physical Sky za niską warstwą wolumetryczną (1–2,6 km w skali modelu) znajdują się dwie cienkie powłoki. Warstwa średnia na 4,6 km tworzy ławice altocumulus, a wysoka na 9 km rozciągnięte włókna cirrus. Odległość do powłoki uwzględnia przybliżoną krzywiznę Ziemi. Shader nakłada je od najdalszej, tłumiąc światło tła i tarcz wykładniczo. Przy horyzoncie zmniejsza kontrast. Rozproszone światło i blask przy zmierzchu korzystają z parametrów nieba. Od medium dodatkowe próbki kształtują krawędzie oraz cieniowanie ławic po stronie źródła światła.

Wysokości, udział pięter i ścinanie wiatru są założeniami wizualnymi. HA nie dostarcza tu pionowego profilu atmosfery. Dwa wyższe piętra używają wspólnego zachmurzenia i odmiennych przekształceń wektora wiatru. Nie są pełnymi objętościami 3D i nie rzucają geometrycznych cieni na teren.

## Wiatr, panorama i burze

Kierunek HA oznacza stronę, z której wieje. Próbki szumu przesuwają się przeciwnie do widocznego ruchu chmur. Wiatr zachodni niesie niskie chmury na wschód, a górne piętra zachowują modelowane ścinanie. Przy 0 m/s ustaje dryf, pozostaje ewolucja kształtów. Przy braku danych przyjmujemy do wizualizacji zachód i 3 m/s (9 m/s dla wariantów wietrznych). Prędkość wizualna jest ograniczona przy 20 m/s.

Każdy grzbiet próbkuje szum na okręgu według azymutu świata. Błyskawice są symulowane w widocznym wycinku burzy po 1,2 s animacji, potem co 6–13 s. Zatrzymanie animacji lub systemowe ograniczenie ruchu wyłącza błyski.

## Opad i widoczność w trybie na żywo

Opcjonalne pola karty `visibility_entity` i `precipitation_rate_entity` wskazują czujniki z jednostką `unit_of_measurement`. Poprawne pomiary mają pierwszeństwo przed atrybutami encji pogody. Widoczność przyjmujemy w km, m, mi lub ft. Dla `precipitation_rate` i `precipitation` obsługujemy mm/h, mm/hr, in/h, in/hr i cm/h. Suma w mm oraz prawdopodobieństwo opadu nie wyznaczają natężenia. Zero wyłącza opad. Rodzaj cząstek wynika ze stanu pogody, przy dodatnim odczycie bez rodzaju przyjmujemy deszcz. Scenariusze ręczne pomijają te pomiary.

Przy widoczności V w km przyjmujemy współczynnik ekstynkcji 3/V (próg kontrastu 5%, dolna granica V wynosi 50 m). Kontrast grzbietów maleje wykładniczo na umownych dystansach 0,45, 2 i 6 km. Bez pomiaru szacujemy wygląd zamglenia ze stanu pogody, wilgotności, różnicy temperatury i punktu rosy, zachmurzenia i wiatru. Panel oznacza źródło efektu. Model nie wyznacza rzeczywistej widoczności z wilgotności.

Dodatkowe rozpraszanie księżycowe zależy od kierunku, widoczności i oświetlonej części tarczy. Najmocniej rozjaśnia półprzezroczyste chmury blisko Księżyca. To przybliżenie wizualne bez kalibracji fotometrycznej.

## Tęcza, halo i panorama nocna

Physical Sky odwraca pionową kompresję kamery przed pomiarem odległości kątowej na sferze. Powiększenie tarczy nie zmienia promienia halo. Na ekranie pierścienie podlegają projekcji nieba, dlatego mogą być spłaszczone.

- Wybierz „Deszcz ze słońcem”, ustaw niskie Słońce nad horyzontem i skieruj kamerę przeciwnie do Słońca. Łuk pierwotny ma pasy około 40–42° od punktu antysłonecznego. Gęste zachmurzenie i mgła tłumią efekt. W trybie na żywo przy deszczu uwzględniamy rzeczywisty udział chmur, jeśli jest dostępny.
- Wybierz „Chmury lodowe” i skieruj kamerę ku Słońcu albo jasnemu Księżycowi nocą. Halo około 22° zależy od kierunku, a nocą także od fazy. Bez informacji o kryształach lodu słabe halo przy częściowym zachmurzeniu to założenie wizualne. Preset wzmacnia efekt.
- Nocą dwa symulowane skupiska świateł leżą w okolicach azymutów 127° i 286°. Poświata maleje z wysokością i odbija się od podstaw chmur. Pole karty `city_glow` przyjmuje wartości od 0 do 1 (domyślnie 0,65). Zero wyłącza nowe źródła miejskie.
- Grzbiety mają proceduralne oświetlenie zboczy, iglaste zagajniki, domieszkę śniegu przy opadzie i fakturę łąki. Teren i światła obracają się z panoramą. Nie wykorzystują map miejsca obserwacji.

## Automatyczna jakość i P30

Domyślny tryb Auto startuje od low dla wskaźnika zgrubnego (np. dotyk) lub high przy 30 kl./s dla precyzyjnego wskaźnika. Na ekranie dotykowym dochodzi do medium. Osobny profil P30 wybiera się w polu jakości. Zaczyna od lite i celuje w 15 kl./s również po przejściu na low. Nie rozpoznajemy modelu urządzenia po nazwie. Cinema i stałe poziomy jakości pozostają do ręcznego wyboru.

Tabela dotyczy urządzeń dotykowych i P30.

| Poziom | Shader | Limit pikseli | Cel Auto w kl./s |
| --- | --- | ---: | ---: |
| 0 | lite ze skalą liniową zmniejszoną o 28% | 72 000 | 15 |
| 1 | lite | 148 000 | 15 |
| 2 | low | 245 000 | 30 |
| 3 | medium | 480 000 | 30 |
| 4 | high | 950 000 | 60 |

Na komputerze Auto używa osobnych limitów. Startuje z high i limitem 2,4 mln pikseli, po stabilizacji próbuje 60 kl./s. Przy spowolnieniu najpierw obniża tempo do 30 kl./s na high, potem wybiera medium (1,65 lub 1,1 mln pikseli) i ostatecznie low (720 tys. pikseli, 15 kl./s). Są to limity maksymalne zależne od rozmiaru okna i DPR. Rozmiar opadów Physical Sky uwzględnia wysokość w pikselach CSS.

Co około dwie sekundy kontroler sprawdza tempo zlecania klatek, opóźnienia i zajętość GPU. W WebGL2 pyta bez czekania o zakończenie poprzedniej klatki. W WebGL1 korzysta z zegara animacji. Spadek poniżej 82% celu, ponad 18% pominięć przez zajęte GPU lub częste opóźnienia obniżają poziom. Na komputerze wymagane są dwa kolejne przeciążone okna. Awans wymaga sześciu stabilnych okien oraz upływu 30 s od ostatniej redukcji. Zmiana budżetu zachowuje stan kamery i wiatru.

Przy programowym WebGL tryby Auto i P30 pokazują statyczną scenę. Ograniczenie ruchu zatrzymuje animację. Panel podaje aktywny shader, rozmiar bufora, tempo zlecania klatek i średni odstęp między nimi. Nie mierzy prezentacji obrazu przez ekran ani czasu wykonania samego shadera.

## Edytor i zakres Dynamic Weather Background

Build tworzy dwa lokalne moduły HA. `experimental/ha-cielo-lab.js` zawiera kartę i silniki WebGL. `experimental/ha-lab-ui.js` rejestruje edytor, panel ustawień oraz obsługę Canvas 2D i wyglądu kart. Oba zasoby mają typ module. Kod Classic i obsługa stylów pochodzą z dist, bez rejestracji drugiej kopii produkcyjnej karty Classic. Warstwa krajobrazu Classic jest budowana w module ustawień, a starszy samodzielny moduł Classic zachowuje zgodność.

W lewym menu otwórz Dynamic Weather Background → Ustawienia. W sekcji tła wybierz silnik i animację. Wygląd kart ma osobną sekcję z podglądem, przezroczystością, połyskiem, cieniem, obramowaniem i rozmyciem. „Tylko wygląd kart” wyłącza warstwę pogody. „Bez zmian” pozostawia wygląd kart pod kontrolą HA. Na urządzeniach dotykowych limit rozmycia wynosi 8 px.

Rozwiń dashboard, zaznacz zakładki i zapisz. Panel pobiera konfigurację zakładek przez połączenie HA tylko po rozwinięciu. Wspólny profil i lista ścieżek są zapisane na koncie HA. Wybór całego dashboardu obejmuje także przyszłe zakładki. Przy wyborze pojedynczych ścieżek nowe zakładki trzeba zaznaczyć osobno. Na widokach bez karty profil tworzy tymczasowe tło. Widoki ze starszą kartą dynamic-weather-background są pomijane, aby nie dublować kontrolerów. Odznaczenie i zapis usuwa nadpisanie profilu. Na zakładkach z kartą dwb-cielo-lab przywraca jej konfigurację. Rozpoznawanie widoku zależy od struktury hui-view w HA.

Do trwałego ustawienia osobnej karty w konfiguracji HA służy jej edytor wizualny PL/EN. Profil konta ma pierwszeństwo na zaznaczonych ścieżkach. Panel testowy scen w Dynamic Weather Background pozostaje polski.

### Synchronizacja przez Home Assistant

W Dynamic Weather Background → Ustawienia wybierz „Zapisz w Home Assistant” na urządzeniu z preferowaną konfiguracją. Stary profil lokalny jest zachowany do pierwszego zapisu. Na pozostałych urządzeniach tego samego konta profil z HA ma pierwszeństwo. Przełączniki testowe bieżącej sceny pozostają tymczasowe. Automatyczna jakość dostosowuje się do urządzenia, a ręczny wybór profilu jakości jest wspólny.

Moduł używa poleceń WebSocket frontend/get_user_data, frontend/set_user_data i frontend/subscribe_user_data z kluczem dwb_weather_lab_v1. Przy braku subskrypcji odpytywanie działa co 30 s na widocznej stronie. Pamięć lokalna przechowuje kopię. Zapis poprzedza kontrola konfliktu i kończy odczyt zwrotny. Jednoczesny zapis w dwóch klientach nie jest transakcją. Przy konflikcie „Wczytaj profil z HA” odrzuca niezapisane zmiany. Konfiguracje dashboardów nie są zapisywane tą drogą.

## Nawigacja i ciągłość tła

Dynamic Weather Background → Ustawienia → Nawigacja udostępnia gest poziomy oraz przejścia treści 480 ms (przesunięcie i zanikanie, samo zanikanie, samo przesunięcie lub wyłączenie). Domyślnie działa gest i przejście łączone. Zapis korzysta z profilu konta HA. Poza Dynamic Weather Background funkcje dotyczą zakładek objętych profilem. Gest działa od bieżącego widoku do sąsiedniej widocznej zakładki dashboardu, bez zawijania i podwidoków. Pomija tryb edycji, wielodotyk, pionowe przewijanie, pola formularzy, suwaki, elementy przewijane poziomo oraz 24 px przy bocznych krawędziach. Własny komponent może użyć atrybutu data-no-swipe.

Animujemy układ treści niezależnie od tła. Między pełnoekranowymi kartami laboratorium zachowujemy te same powierzchnie Canvas i WebGL, stan czasu, wiatru, kamery i budżetu GPU w obrębie konta i dashboardu. Przy zmianie silnika poprzednia powierzchnia zanika. Wyłączenie przejść lub systemowe ograniczenie ruchu pomija animację przejścia. Nieaktywna scena nie renderuje w tle. Gdy karta znika, przechowujemy jedną sesję przez maksymalnie 60 s na powrót z zakładki bez tła. Przeładowanie strony, wygaśnięcie sesji albo zmiana dashboardu nie gwarantują zachowania kontekstu.

## Diagnostyka wydajności

Otwórz zakładkę Physical Sky z `?dwb_debug=1`, przeładuj i rozwiń „Diagnostyka wydajności”. Możesz tam też wybrać silnik Classic. Włącz animację i ustaw scenę oraz jakość. Wybierz cel (P30 15 FPS, telefon 30 FPS, komputer 60 FPS) i naciśnij „Uruchom test”. Cel wyznacza próg oceny, jakość pozostaje pod kontrolą wybranego profilu. Wynik pozostaje w panelu i nie jest wysyłany do HA.

Po 2 s rozgrzewki test zbiera odstępy między zleceniami rysowania przez co najmniej 15 s. Podaje faktyczne rozmiary bufora, średnie tempo, medianę, P95 i maksimum odstępów. P95 to czas, którego nie przekroczyło 95% odstępów. Opóźniony odstęp przekracza 150% czasu przewidzianego przez cel. Liczba pominięć GPU dotyczy kontroli kolejki w adaptacyjnych trybach WebGL2. Zero przy ręcznej jakości, w Classic lub w WebGL1 nie potwierdza braku obciążenia GPU. Pomiar nie obejmuje prezentacji przez ekran. Przy zbyt małej liczbie próbek pojawia się komunikat. Zmiana sceny, wyjście z karty i ukrycie strony przerywają próbę.

Przy kliknięciu karty na pasku HA i przy swipe laboratorium tworzy chwilową nieaktywną kopię widocznej treści. Po zamontowaniu nowego układu oba widoki przenikają się. Kopia nie przejmuje zdarzeń ani nie zawiera drugiego kontrolera tła. Nie odtwarza wszystkich szczegółów niestandardowych kart i obrazów zewnętrznych. Przy nawigacji historią przeglądarki działa animacja wejścia.

## Kolejność warstw w Dynamic Weather Background

Stała powierzchnia WebGL leży obok hui-view-container lub starszego #view, poza kontenerem przebudowywanych widoków HA. Mechanizm obejmuje Dynamic Weather Background oraz zakładki wybrane w profilu konta na pozostałych dashboardach, w tym DOM. Ich wspólny element nadrzędny otrzymuje lokalny kontekst nakładania przez isolation:isolate. Płótno laboratorium ma poziom 0, a przezroczysty kontener z kartami poziom 1. Natywne hui-view-background jest ukryte tylko na czas działania tej warstwy. Obserwator aktualizuje te ustawienia po odtworzeniu kontenera lub natywnego tła. Nagłówek i panel boczny zachowują własną pozycję nad treścią. Modyfikacje właściwości stylów są cofane po zamknięciu sesji, z zachowaniem nowszych zmian innych komponentów.

## Zgodność z globalnym modułem Classic
Zasoby HA mogą ładować Classic równocześnie z Dynamic Weather Background. Starszy globalny moduł tworzy kopię starej zakładki także przy braku ustawień przejścia, a następnie pozostawia ją do upływu limitu czasu. Laboratorium oznacza własne kopie przez data-dwb-lab-transition i na ścieżkach Dynamic Weather Background usuwa kolidującą kopię o strukturze znanego starszego modułu. Rozpoznanie wymaga zgodności atrybutów warstwy oraz właściwości bridge i sheet. Obserwacja dotyczy bezpośrednich dzieci body i jest odłączana po opuszczeniu laboratorium. Globalny moduł Classic ma teraz również poprawkę przyczyny. Wymaga istniejącej konfiguracji przejścia i sprząta swoją kopię przy braku ustawień lub opcji off. Zabezpieczenie laboratoryjne pozostaje dla zgodności ze starszymi zasobami.


## Wybór dashboardu w 2.0

Zaznaczenie „Cały dashboard — także nowe zakładki” zapisuje regułę obejmującą nowe widoki. Lista pojedynczych zakładek pozostaje zgodna z dotychczasowym profilem. Odznaczenie zakładki przy aktywnej regule całego dashboardu zamienia ją na jawny wybór obecnych zakładek. Wygląd kart i ustawienia tła nadal mają osobne sekcje.

Przejścia można diagnozować po otwarciu strony z parametrem `?dwb_debug=1` i przeładowaniu. Domyślnie panele diagnostyczne, techniczny status renderera oraz dodatkowe pomiary klatek przejścia są wyłączone. Zachowano dawny adres `/weather-lab` i identyfikatory kart, aby istniejące profile i linki działały po zmianie nazwy.


## Krajobraz: wzgórza lub góry — rozwój na feature

Edytor PL/EN i ustawienia profilu mają pole **Krajobraz**: `landscape: hills` (domyślnie „Wzgórza i łąki”) albo `landscape: mountains` („Góry”). Wybór dotyczy Physical Sky i Classic obsługiwanego przez nowy panel. Jest częścią `options` profilu konta, więc synchronizuje się przez istniejący mechanizm HA i obowiązuje na wybranych dashboardach. Nie zmienia starego samodzielnego renderera Classic bez nowego panelu. Strona `experimental/index.html` ma ten sam wybór do porównania bez HA.

Physical Sky przecina promień widoku z proceduralnym polem wysokości, zamiast budować bliski teren z osobnych płaskich sylwetek. Współrzędne terenu są stałe przy obrocie kamery. Normalna zbocza steruje światłem Słońca/Księżyca, a odległość steruje perspektywą powietrzną i wygaszaniem kontrastu przy ograniczonej widoczności. Zalesienie, łąki i skaliste stoki korzystają z lokalnych współrzędnych powierzchni. Dalekie pasma nadal są uproszczonymi profilami. Wariant górski ma większą rzeźbę i ostrzejsze grzbiety.

Classic używa buforowanej projekcji pola wysokości w Canvas 2D. Geometria powstaje po zmianie wariantu lub rozmiaru; kolorowanie po zmianie pory/pogody. Klatki animowanych chmur korzystają z gotowego obrazu terenu. Światło Classic jest przybliżeniem związanym z porą dnia, nie pełnym modelem astronomicznym. Zastąpiono także dotychczasowe sztuczne punkty osad na powierzchni; regulowana poświata miejska nieba i chmur pozostaje.

Wzgórza są proceduralne; wariant górski korzysta z przykładowego DEM opisanego niżej. Nie odtwarzamy lokalnej roślinności ani pojedynczych drzew. Nie są rekonstrukcją okolicy współrzędnych HA. Wydajność nowej powierzchni na P30 wymaga pomiaru sprzętowego. Main i wydania pozostają bez zmian do akceptacji wyglądu.


W podglądzie bez HA suwak **Azymut** obraca widok: 0°/360° to północ, 90° wschód, 180° południe, 270° zachód. W Physical Sky zmienia wspólnie niebo i teren. W Classic obraca wyłącznie proceduralny teren, którego bufor uwzględnia teraz azymut; umowne niebo Classic nie stanowi widoku astronomicznego. Obrót nie zmienia lokalizacji, godziny ani czasu animacji. Dostępny w HA panel kamery Physical Sky zachowuje dotychczasowe sterowanie.


### Spokojniejszy pierwszy plan

Wzgórza mają zmniejszoną o około 15,6% amplitudę wysokości względem pierwszego wariantu pola wysokości. W krajobrazie górskim bliski teren jest łagodną doliną, a udział większych pasm płynnie rośnie w umownej odległości 1,8–7 km. Dalej wysokość nie rośnie bez ograniczenia: pozostaje zróżnicowana szumem, z perspektywą powietrzną. Zmiana dotyczy obu nowych rendererów i wszystkich azymutów.

Physical Sky uwzględnia nachylenie zboczy, kierunek światła Słońca/Księżyca i ogólną zmianę światła przy zachmurzeniu. Lokalne, przesuwające się cienie chmur na gruncie nadal nie są wdrożone. Góry mają uproszczone samocieniowanie opisane niżej. Classic nadal korzysta z umownego światła zależnego od pory dnia i pogody. Ciemniejsze skupiska roślinności są materiałem terenu, a nie cieniem chmury.


## Sezon i zmierzona pokrywa śnieżna

Oba nowe renderery mają wspólny model `landscape-state.inc`. Kolory łąk i liści zmieniają się płynnie w ciągu roku według daty sceny i szerokości geograficznej HA. Na półkuli południowej sezon jest przesunięty o pół roku; w tropikach kontrast sezonowy jest wygaszony. Zielenie są bardziej stonowane, jesień wnosi ochry i brązy, zima przygaszoną roślinność. Domieszka roślinności zimozielonej zachowuje zieleń lasu. To przybliżony cykl wegetacji strefy umiarkowanej, nie pomiar lokalnego biomu, suszy, fenologii ani linii śniegu w górach.

Pokrywa gruntu jest osobna od bieżącego opadu. Stan `snowy`, ujemna temperatura i zimowy miesiąc nie stanowią pomiaru leżącego śniegu. W trybie pogody na żywo obsługujemy:

- `snow_depth` z `snow_depth_unit` lub `snow_depth_unit_of_measurement`: mm, cm, m, in, ft. Wartość jest przeliczana do cm.
- `snow_coverage` jako 0–100%, opcjonalnie z `snow_coverage_unit: "%"`.
- `snow_cover` jako 0–100 przy jawnej jednostce `snow_cover_unit: "%"`.
- Opcjonalny czujnik wskazany w edytorze PL/EN jako „Pokrywa śnieżna · czujnik” (`snow_depth_entity`). Jednostka `unit_of_measurement` musi być jedną z jednostek długości powyżej albo `%`.

Poprawny czujnik ma pierwszeństwo, również gdy wskazuje zero. Przy braku poprawnego pomiaru czujnika używane są wspierane atrybuty encji pogody. Nieznana jednostka, wartość ujemna, brak danych i `unavailable` nie są pomiarem. Sumy opadów, prawdopodobieństwo, ilość świeżego opadu i ekwiwalent wodny nie są zamieniane na grubość pokrywy. Atrybuty śniegu nie należą do wspólnego standardu wszystkich integracji weather — dostawca może ich nie udostępniać.

Grubość jest mapowana na wizualną intensywność pokrycia przez `1 − exp(−cm / 2,5)`. Procent pokrycia jest wejściem intensywności bez tej konwersji. Grunt bieleje plamami, bardziej na łagodnych zboczach; las pozostaje częściowo widoczny. To wizualizacja pomiaru, nie symulacja akumulacji, topnienia, lawin, wysokości śniegu w geometrii ani kalibrowany procent pikseli kadru. Bez pomiaru pozostają kolory sezonowe i grunt bez dodanej pokrywy, a status debug Physical Sky informuje o braku danych. Nie przechowujemy wymyślonej pokrywy po zniknięciu pomiaru.

Wybór czujnika synchronizuje się w istniejącym profilu konta. Classic korzysta z bieżącej daty HA; Physical Sky również z daty podglądu sceny. Samodzielny podgląd bez HA ma datę oraz pole „Śnieg na gruncie (cm, symulacja)”, niezależne od listy pogody. Dzięki temu można obejrzeć bezchmurny dzień ze śniegiem albo śnieżycę bez zmierzonej pokrywy. Zmiany dotyczą nowego panelu Classic/WebGL, bez zmiany starszego samodzielnego renderera Classic.


Data i godzina samodzielnego podglądu dotyczą demonstracyjnej Warszawy; przeliczenie strefy Europe/Warsaw uwzględnia czas letni/zimowy. Docelowy adapter korzysta nadal z lokalizacji i strefy HA. Paleta jest sezonowym przybliżeniem, a nie odtworzeniem lokalnego krajobrazu ze zdjęcia lub mapy.


## Korekta geometrii gór i powierzchni Classic

Wariant górski używa teraz wspólnego, osadzonego wyciągu SRTM Gór Białych zamiast poprzedniego proceduralnego pierścienia pagórków. Źródło i odtworzenie opisano w `experimental/assets/README.md`. Oba silniki próbkują tę samą siatkę 80×80 na obszarze 32×32 km. Zachowano spokojny pierwszy plan; od 1 do 3,8 km płynnie pojawia się rzeczywista rzeźba. Niskie obszary pozostają dolinami także w oddali — nie każda dalsza próbka jest wyższa. Największe grzbiety nie otaczają obserwatora równym pierścieniem. Wzgórza Physical Sky zachowują dotychczasowe pole wysokości.

WebGL umieszcza dane w dotąd nieużywanej części niebieskiego kanału atlasu (wiersze 208–247, dwie części 80×40). Albedo Księżyca zajmuje wyłącznie wiersze 0–207; kanały szumu i wysokości LOLA pozostają bez zmian. Ręczne próbkowanie czterech sąsiadów obsługuje granicę części i daje zgodne wyniki z CPU. Gęstsze próbkowanie promienia w wariancie górskim ogranicza pomijanie wąskich grzbietów; profile lite/low mają mniejszy budżet niż medium/high/cinema. Niższa roślinność na wysokich partiach odsłania bardziej skaliste powierzchnie.

Classic przecina promień każdego wiersza z odcinkiem zbocza. Materiał i normalna są obliczane dla faktycznego punktu na powierzchni, zamiast rozciągania jednej próbki na pionowy pas. Poprawa dotyczy także wzgórz Classic. Ograniczony cache dwóch geometrii zapobiega wzajemnemu usuwaniu bufora tła i małego podglądu edytora. Kolor i sezon nadal korzystają z cache.

Góry mają uproszczone samocieniowanie: trzy próbki w stronę światła sprawdzają zasłonięcie bezpośredniego oświetlenia przez wyższy teren. Światło rozproszone pozostaje widoczne w cieniu. Classic używa umownego kierunku światła z pory dnia, a WebGL kierunku Słońca/Księżyca. Nie jest to pełny model transportu światła; lokalne cienie chmur na gruncie nadal nie są wdrożone. Uproszczony daleki profil zamyka brzeg wycinka DEM, a przy braku danych szczegółowa rzeźba poza nim nie jest rekonstruowana. Geometria ma ograniczoną rozdzielczość i wymaga oceny wizualnej, bez deklaracji fotorealizmu.


### Optymalizacja bez zmiany modelu

Classic przechowuje stałą wysokość obserwatora i początkową wartość szumu, zamiast liczyć je dla każdej próbki. Poza obszarem przejściowym zwraca bezpośrednio DEM. Kierunki promieni są przechowywane w Float64Array, zachowując precyzję liczb JavaScript. Kolorowanie korzysta z tych kierunków, a nie z powtarzanych funkcji trygonometrycznych dla każdego piksela. Kierunek światła jest normalizowany raz na malowanie.

WebGL wyznacza stałą wysokość środka DEM i wartość szumu raz na fragment, przekazując je do próbkowania promienia i cieni. Profile wzgórz są liczone tylko dla wzgórz. W obu silnikach samocieniowanie jest pomijane, gdy składowa bezpośrednia światła już wynosi zero. Rozdzielczości, dane źródłowe, kroki promienia, cienie, geometria i paleta pozostają takie same. Porównanie buforów testowych kontroluje zgodność obrazów, a osobny pomiar sprawdza koszty wykonania; nie jest to obietnica określonej liczby FPS na każdym urządzeniu.


### Cache pól chmur i pakowanie słownika

Proceduralne pola dwóch warstw chmur Classic zależą wyłącznie od stałego ziarna i numeru warstwy. `classicCloudField` oblicza je raz, zachowując dokładnie te same wartości Float32. Zmiana zachmurzenia, pory dnia lub burzy wymaga ponownego kolorowania tekstur, lecz nie generowania szumu od początku. Dwa pola 512×192 zajmują łącznie 786432 B (768 KiB), niezależnie od liczby zmian pogody. Pierwsze utworzenie pól nadal ma swój koszt. Optymalizacja dotyczy funkcji `classicClouds`; istniejący wybór nowego i starszego rysunku chmur na poszczególnych ścieżkach pozostaje bez zmian.

W obu silnikach samocieniowanie gór przerywa pętlę po uzyskaniu dokładnie zerowego współczynnika światła. Kolejne próbki nie mogłyby już zmniejszyć tej wartości, więc nie zmienia się wynik, rozdzielczość ani maksymalny budżet próbek. Nie zastosowano przybliżonego progu przezroczystości.

Słownik PL/EN w module ustawień jest pakowany przez stdlib zlib podczas buildu i odczytywany lokalnie przez DecompressionStream oraz JSON.parse. Nie korzysta z eval ani zapytań sieciowych. Teksty źródłowe pozostają czytelne w module wejściowym Classic; build sprawdza poprawność danych, a test przeglądarkowy porównuje cały słownik po odczycie. API DecompressionStream było już wymagane przez osadzone dane i shadery. Zysk dotyczy rozmiaru pakietu i zapasu pod limitem 128000 B, nie zmiany jakości renderowania.


### Filtr pewnego zera w gęstości chmur Physical Sky

Standardowe profile nadal korzystają z trzech oktaw bazowego szumu o wagach 0,52 / 0,30 / 0,18. Wynik każdej oktawy jest ograniczony zakresem znormalizowanej tekstury. Po pierwszym odczycie górna granica całego pola wynosi `0,52a + 0,48`, po drugim `0,52a + 0,30b + 0,18`. Jeśli ta granica jest poniżej progu, przy którym dotychczasowy kod zwracał zero przed erozją, można pominąć resztę odczytów.

Filtr działa wyłącznie w wysokiej precyzji fragmentów, dla Physical Sky i zachmurzenia poniżej 75%. Odejmowany margines 0,00001 sprawia, że test jest bardziej zachowawczy wobec zaokrągleń; nie jest progiem obcinania cienkich chmur. Każda próbka, która może mieć dodatnią gęstość, zachowuje wszystkie oktawy, erozję i drobne strzępy. W niskiej precyzji, przy gęstszym zachmurzeniu i w trybie referencyjnym pełne pole jest nadal obliczane. Nie zmieniono liczby kroków promienia, próbek oświetlenia, rozdzielczości, warstw, animacji ani dotychczasowych progów przezroczystości.

Cinema zachowuje dotychczasowy sampler 3D i algorytm marszu światła. Testy nie potwierdziły tu istotnego dodatkowego zysku, więc ta optymalizacja dotyczy standardowego samplera. Korzyści zależą od pogody, profilu i kompilatora GPU. Pomiary SwiftShadera nie określają FPS fizycznego urządzenia.

### Parametry programów high/Cinema i pomiary FPS

Wspólne wysyłanie uniformów zachowuje ostatnie wartości osobno przy obiekcie lokalizacji danego programu. Niezmienione skalary i składowe wektorów nie wymagają kolejnego uniform1f/2f/3f. Porównanie Object.is uwzględnia również znak zera. Wektory są kopiowane liczbowo do cache, więc zmiana istniejącej tablicy jest wykrywana. Nowe programy przy zmianie jakości i odtworzeniu kontekstu zaczynają z pustym cache. Parametry historii i jitter Cinema nadal aktualizują się w każdym wymaganym przebiegu.

To optymalizacja CPU i liczby wywołań WebGL. Shadery, liczba próbek, erozja, rozdzielczość i historia chmur są niezmienione. Przy stabilnej pogodzie pozostają m.in. aktualizacje czasu i wiatru; podczas interpolowania pogody trzeba przesyłać zmieniające się wartości, a sam cache ma niewielki dodatkowy koszt. Wyniku mikrotestu uniformów nie należy przeliczać na FPS całej sceny.

Podgląd samodzielny korzysta z zegara zachowującego fazę zamiast liczenia odstępu od ostatniej narysowanej klatki. Eliminuje to pomijanie terminów wskutek zaokrągleń na ekranach 60/90/120 Hz. Statystyka pokazuje rzeczywiste odstępy między zleceniami renderowania oraz P95 i limit aktywnego silnika. Nie potwierdza ukończenia GPU ani prezentacji klatki. Przy programowym WebGL i włączonej animacji działa zastępczy Classic, opisany w statusie; zmiana jakości nie jest wtedy sprzętowym testem profili WebGL.

### Asynchroniczny czas GPU

Osobny pomiar korzysta z EXT_disjoint_timer_query_webgl2 albo EXT_disjoint_timer_query. Nie używa zegara CPU jako zamiennika. Próbkuje najwyżej jedną klatkę na sekundę, utrzymuje najwyżej osiem zapytań i odczytuje czas dopiero po sygnale dostępności. Nie wywołuje finish ani readPixels. Sprawdza GPU_DISJOINT_EXT przed i po odczycie; po zaburzeniu odrzuca cały zestaw. Zmiana programu, jakości lub rozmiaru usuwa poprzednie próbki, a utrata/odtworzenie kontekstu ponownie inicjalizuje rozszerzenie. Wyłączenie pomiaru i zakończenie testu usuwają zapytania i obserwatory.

Raport zawiera medianę i P95 z ostatnich maksymalnie 32 próbek oraz ich liczbę. W high czas nieba obejmuje także chmury w tym samym shaderze. Cinema pokazuje oddzielnie chmury i niebo/kompozycję. Snapshot obejmuje wszystkie osiem przebiegów chmur, animacja jeden; porównuj ten sam tryb. Nie sumujemy median i P95 oddzielnych przebiegów jako czasu całej klatki. Timer nie mierzy czasu prezentacji ekranu, kompilacji shaderów ani przygotowania danych na CPU. Brak rozszerzenia, oczekiwanie i disjoint mają jawne opisy; Classic nie dostaje sztucznego czasu GPU. SwiftShader jest oznaczony jako WebGL programowy.

Pomiar działa po zaznaczeniu „Pomiar GPU” w podglądzie oraz podczas uruchomionego testu diagnostycznego w panelu. Diagnostyka odrzuca także próbki GPU z dwusekundowej rozgrzewki. Auto korzysta z jednego wspólnego timera, jeśli jest dostępny. Ręczne profile poza testem diagnostycznym nie tworzą zapytań.

### Usunięcie zbędnego czyszczenia

Główny przebieg zapisuje wszystkie RGBA pełnoekranowym trójkątem, bez blendingu, testu głębokości, scissora i discard w shaderze. Wcześniejsze clearColor/clear były zbędne i zostały usunięte. Nadal zerujemy oba bufory historii przy ich tworzeniu. Nie zmieniono shaderów ani treści chmur. To ograniczenie pracy i dwóch wywołań WebGL na klatkę, bez deklaracji wzrostu sprzętowych FPS. Próby skracania cieni chmur i stałych FBO Cinema nie potwierdziły stabilnej korzyści i nie trafiły do kodu końcowego.

### Stabilizacja Auto

Auto nadal wybiera istniejące poziomy lite/low/medium/high, bez automatycznego Cinema. Obserwuje dwusekundowe okna, pomijając dwie sekundy rozgrzewki po starcie, wznowieniu i zmianie poziomu. Obniżenie wymaga dwóch silnie przeciążonych lub trzech zwyczajnie przeciążonych okien. Pojedynczy gorszy odczyt nie zmienia poziomu.

Awans wymaga około 30 sekund płynności przy potwierdzonym zapasie GPU albo około 60 sekund bez danych GPU. Przy dostępnych danych przewidywany koszt kolejnego poziomu musi zmieścić się w 80% jego okresu. To zachowawcze oszacowanie na podstawie budżetu pikseli i zmiany profilu, nie dokładny model kosztu GPU. Po awansie kolejną próbę ogranicza 30 sekund przerwy; po obniżeniu obowiązuje 60 sekund stabilizacji, a opuszczony poziom nie jest ponownie próbowany przez pięć minut. Reset obserwacji po pauzie zachowuje poziom i te blokady.

Do decyzji GPU potrzeba co najmniej czterech próbek młodszych niż pięć sekund. Kontroler bierze P75 z maksymalnie ośmiu ostatnich odczytów głównego przebiegu, obejmującego w Auto całe niebo i chmury. Wiek liczymy od zlecenia zapytania, aby późno odebrany stary wynik nie wyglądał na świeży. Disjoint, zmiana programu/rozmiaru, software i brak rozszerzenia wykluczają te dane. Wtedy Auto korzysta z odstępów klatek i pominięć z powodu zajętości GPU, bez wymyślania czasu GPU.

Timer należy do renderera i jest współdzielony z testem diagnostycznym. Zakończenie testu nie wyłącza pomiaru potrzebnego przez Auto. Ręczny profil, Classic, wyłączone tło lub usunięcie renderera kończą automatyczny timer. Podgląd używa tej samej klasy SkyPacing, pokazuje źródło decyzji i pozwala wybrać Auto. Wyłączenie „Pomiar GPU” w podglądzie pozostawia sterowanie na podstawie klatek/fence.

Tablice 48 wyrazów efemeryd są bezstratnie pakowane jako JSON podczas buildu; czytelne źródło pozostaje w astronomy.inc. Dekoder deflate jest wspólny dla danych i GLSL, bez eval i nowych żądań. Dane DEM i wszystkie shadery pozostają identyczne; istniejące ustawienia nie wymagają migracji.

### Opóźnienia interfejsu a koszt GPU

Auto agreguje dowody z całego okna, zamiast uznawać każdy spadek FPS za zbyt ciężkie chmury. Świeży koszt GPU przekraczający 115% okresu klatki ma pierwszeństwo i pozwala obniżyć poziom nawet przy jednoczesnym obciążeniu UI. Przy prawdopodobnym koszcie poza rendererem okno nie zwiększa licznika przeciążenia i nie pozwala awansować.

Monitor Long Tasks odejmuje zapisane przedziały własnego draw/submit od czasu zadania. Co najmniej 40 ms pozostałej pracy w długim zadaniu chroni jakość przez trzy sekundy od jego końca. Location-changed i popstate dają podobną ochronę podczas nawigacji HA. Flaga jest zachowywana do końca dwusekundowego okna. Monitor przechowuje najwyżej 240 przedziałów i jest zwalniany razem z timerem.

Jeśli GPU mieści się w 80% okresu, a własny submit zajmuje mniej niż połowę okresu, same wolne klatki są traktowane jako prawdopodobne obciążenie poza rendererem. Płynne klatki nadal mogą prowadzić do awansu. Wolny własny submit nie dostaje tej ochrony. To rozpoznanie oparte na sygnałach, nie dokładne przypisanie każdego kosztu do konkretnej karty HA. Bez timerów/Long Tasks i bez sygnału nawigacji pozostaje dotychczasowa ostrożna histereza dla nieznanego, trwałego przeciążenia.

Powód okna w statystyce Auto: GPU oznacza przekroczony pomiar, UI — ochronę interfejsu/pracy poza rendererem, klatki — przeciążenie bez takiego dowodu, OK — brak przeciążenia. Monitor CPU działa również bez rozszerzenia timerów. Wyłączenie „Pomiar GPU” w podglądzie usuwa zapytania GPU, lecz Auto nadal może obserwować pracę głównego wątku. Ręczne profile nie są automatycznie obniżane.

### Burza w podglądzie

Podgląd Physical Sky używa tego samego stormPulse co karta: pierwszy impuls po około 1,2 s animacji, pojedynczy zanikający błysk i kanał, kolejne wyładowania co około 6–13 s. Kierunek kanału pozostaje związany ze sceną podczas obrotu. Classic korzysta z istniejącego generatora błyskawic i ograniczeń swojego profilu. Efekty są aktywne tylko dla burzy z włączoną animacją, bez reduced motion. Inna pogoda, pauza i ograniczenie ruchu wyłączają impuls. Nie dodano przełącznika piorunów ani nie zmieniono shaderów.


### Roślinność wzgórz i łąk

Oba silniki wykorzystują istniejące pola szumu terenu w trzech skalach: zasięg lasu, polany i drobne korony/trawa. Przebieg granicy lasu jest modulowany polanami i lokalnym detalem, zamiast jednolitego przejścia między dwoma kolorami. Wydłużona faktura trawy i zaokrąglona zmienność jasności koron są zakotwiczone w świecie, zatem obracają się z krajobrazem. To proceduralna roślinność powierzchniowa, nie osobne modele 3D ani pojedyncze źdźbła. Nie dodano próbek szumu, marszu promieni, przebiegów, tekstur ani zapytań sieciowych.

Drobne szczegóły są tłumione wraz ze śladem piksela i odległością. Sezonowe kolory liści/trawy, oświetlenie, mgła i maska śniegu pozostają aktywne. Góry nie korzystają z nowej roślinności. Classic zapisuje ją przy tworzeniu geometrii w istniejących ośmiu kanałach Float32, bez zwiększania rozmiaru cache; kolejna klatka kopiuje gotowy obraz. Wyliczenie geometrii i przemalowanie po zmianie pogody nadal mają jednorazowy koszt.


### Prototyp zagajników 3D — tylko Physical Sky

Roślinność jest osobnym lokalnym modułem `dwb-plants.js`. Powstaje wyłącznie dla wzgórz i łąk Physical Sky; Classic i góry zachowują poprzedni obraz. Nie wykorzystujemy płaskich sylwetek. Korony z kilku nieregularnych brył, pnie i zakrzywione źdźbła to trójkąty z normalnymi, przekształcane w przestrzeni świata i rysowane przez instancing. Dalsze drzewa mają mniej brył i trójkątów. Wspólne modele, stałe skupiska i lokalne polany nie zależą od azymutu kamery. Instancje spoza kadru oraz detale mniejsze od piksela są odrzucane na CPU; bufory aktualizują się tylko po zmianie kamery lub rozmiaru.

Rozmieszczanie pobiera wysokości z CPU na podstawie zachowanego atlasu szumu; odpowiada to temu samemu polu GPU. Odrzucane są zbyt strome stanowiska. Bufor głębokości rozstrzyga wzajemne zasłanianie siatek, a fragmenty zasłonięte przez wzgórza są odrzucane według istniejącego pola terenu. Nowy przebieg przywraca stan atrybutów, divisorów i depth test. Kontekst WebGL jest tworzony z buforem głębokości; zwiększa to pamięć zależnie od rozdzielczości. Atlas CPU zajmuje dodatkowo 64 KiB, geometria i instancje około kilkudziesięciu KiB.

Światłocień wynika z normalnych i wspólnego kierunku światła. Kolory korzystają z sezonu i pomiaru śniegu. Moduł ponownie wykorzystuje aktualny kod mgły, deszczu, śniegu, gradu, ekspozycji i ditheringu z głównego shadera, aby roślinność nie zasłaniała ekranowych opadów. Pomiar GPU przebiegu nieba obejmuje także roślinność; fence jest wystawiany po wszystkich wywołaniach. Zasoby pozostają przy rendererze podczas przełączania zakładek, odtwarzają się po utracie kontekstu i zwalniają przy dispose. WebGL1 wymaga ANGLE_instanced_arrays, WebGL2 używa instancingu natywnego; brak wsparcia pozostawia krajobraz bez siatek.

To prototyp do oceny wyglądu i kosztu, nie deklaracja fotorealizmu. Nie ma jeszcze cieni drzew rzucanych na łąkę, symulacji wiatru w koronach ani osobnych modeli bezlistnych zimą. Trawa ma skalę około 0,6–1,2 m i przy obecnej wysokości obserwatora jest subtelna. W podglądzie przełącznik „Roślinność 3D (Physical)” umożliwia porównanie przy tych samych warunkach i rozdzielczości; nie dodano ustawień do HA.

Punktem odniesienia są [ProceduralTerrains](https://github.com/ZyFou/ProceduralTerrains), szczególnie [modele roślin](https://raw.githubusercontent.com/ZyFou/ProceduralTerrains/master/src/engine/props/PropModels.js) i instancing w ProceduralPropsManager. Adaptacja działa bez Three.js, React, zewnętrznych modeli i pobierania danych w runtime. MIT i copyright ZyFou oraz Fabio Scarparo zachowano w module. Pakowanie pięciu płaszczyzn bajtów HYG z deltą/deflate odtwarza wszystkie 8185 bajtów katalogu; dane gwiazd nie zostały uproszczone.


Przycinanie przy brzegu kadru pozostawiamy standardowemu clipperowi GPU. Nie wolno przenosić pojedynczych wierzchołków do wspólnego punktu poza ekranem: pozostałe wierzchołki tego samego trójkąta mogą nadal tworzyć rozciągniętą, widoczną powierzchnię, szczególnie po lewej stronie pionowego kadru. Wstępna selekcja całych instancji na CPU pozostaje zachowawcza, a ich wierzchołki zachowują ciągłą projekcję aż do sprzętowego przycięcia.


### Zróżnicowanie koron i zagajników

Bliższy model drzewa ma sześć nieregularnych, spłaszczonych skupisk liści, niższy obrys korony i trzy rozwidlenia pnia. Dalszy zachowuje trzy główne skupiska. Zmiana podziału brył pozwala utrzymać 324/118 trójkątów zamiast 334/122; kępa trawy nadal ma 42. Pozycje i parametry instancji pozostają trwałe, a liczba modeli, wywołań instancingu i tekstur nie rośnie.

Każde drzewo otrzymuje deterministyczną szerokość w dwóch osiach, pochylenie i odcień z własnego ziarna. Wierzchołki i normalne przechodzą zgodne transformacje: odwrotne skalowanie normalnych oraz korektę dla ścinania. Zróżnicowanie nie wymaga dodatkowego atrybutu ani obliczeń trygonometrycznych w vertex shaderze. Pnie i gałęzie mają stożkowe przekroje, normalne skierowane na zewnątrz oraz bardziej neutralne odcienie kory. Zagajniki są wyciągnięte i lekko zakrzywione w różnych kierunkach; niższe drzewa na obrzeżu łagodzą granicę grupy.

Ta sama pojedyncza próbka szumu, wcześniej używana do koloru listowia, tworzy także drobne prześwity w koronie. Prześwity dotyczą tylko listowia drzew, nie kory i nie trawy. Przy wzroście śladu piksela wygasają, a drobny kolor uśrednia się, żeby ograniczyć migotanie w oddali. Odrzucenie pustego fragmentu następuje przed obliczaniem zasłaniania przez teren. Pozostałe efekty pogody, sezon i śnieg pozostają wspólne ze sceną. Prototyp nadal nie ma cieni drzew rzucanych na łąkę, symulacji wiatru ani modeli bezlistnych; wygląd nie jest uznany za docelowy fotorealizm.


### Gęstsze wnętrza i piętro pośrednie

W każdym z 14 zagajników jest teraz 20 dużych drzew zamiast 14. Dodatkowe sześć trafia głównie do wnętrza grupy; polany nie są losowo zalesiane. Pozycje, skale, obroty i ziarna pierwotnych 196 drzew pozostały identyczne. Osobne, trwałe stany generatora dla każdego zagajnika rozdzielają jego układ od liczby roślin. Również dotychczasowa trawa ma osobny strumień i nie przesuwa się przy zmianie gęstości. Są to parametry syntetycznej kompozycji, nie dane geograficzne.

Na obrzeżach tej samej wygiętej elipsy rozmieszczono po 12 krzewów i sześć młodych drzew. Łącznie: 280 dużych drzew, 84 młode drzewa, 168 krzewów i 180 kęp trawy. To liczby całej sceny, nie liczba obiektów widocznych jednocześnie. Nominalne skale wysokości podszytu to około 1,5–4 m dla krzewów oraz 3,5–8 m dla młodych drzew. Odrzucanie stromych stanowisk oraz zasłanianie przez teren obowiązują także dla nich.

Krzew składa się z trzech niskich skupisk liści, ma 72 trójkąty i nie tworzy wysokiego pnia. Młode drzewa współdzielą model i bufor instancji dalszych drzew (118 trójkątów). Pozostałe modele są bez zmian: bliski 324, trawa 42. Dodano jeden współdzielony model krzewu z dwoma buforami, bez nowego programu, tekstury ani shaderów. Roślinność wymaga najwyżej czterech wywołań instancingu zamiast trzech; łączna geometria i pokrycie pikseli rosną wraz z gęstością.

Krzewy dalej niż 0,85 km oraz niższe niż 1,5 piksela są pomijane przez dotychczasową selekcję CPU. Dla pozostałych roślin zachowano próg 0,7 piksela. Kamera nadal obraca się wokół stałego obserwatora, więc odległość samych obiektów nie zmienia się podczas obrotu. Wszystkie siatki pozostają w tej samej kompozycji światła, pogody, sezonu i śniegu. Kod obu shaderów roślinności jest identyczny z poprzednią wersją. Sprzętowy koszt większej liczby instancji wymaga porównania w podglądzie; niższy koszt pojedynczego modelu nie oznacza zerowego kosztu zagęszczenia.

### Materiały łąk i wspólne pokrycie terenu

Physical Sky otrzymał lokalny atlas czterech materiałów CC0: Grass004, Ground037, brown_mud_dry, forest_ground_04. Autorzy, źródła i sumy paczek są w `experimental/assets/ground`. Kolor sRGB jest przeliczany przybliżeniem gamma 2,2 na liniowy, normalne R/G zmieniają oświetlenie, a szorstkość ogranicza umowny mokry refleks. Materiał zawiera dwie skale tekstury, zmienność runa i ziemi oraz filtrację mipmapami. To przybliżony model wizualny, nie pełny fizyczny BRDF ani przeniesienie całego silnika ProceduralTerrains.

Jedno pole szumu zakotwiczone w świecie wyznacza ściółkę, otwarte łąki, granice zarośli i prawdopodobieństwo drzew. CPU używa tego samego atlasu szumu co GPU. Zastępuje to wcześniejszy układ 14 małych wysp. Drzewa są rozmieszczone na zaburzonej siatce 18 m do 1,6 km od obserwatora; młode drzewa i krzewy różnicują obrzeża. Trawa geometryczna znajduje się w pobliżu (około 5–80 m); materiał pokrywa także dalszy grunt. Pokrycie nie jest danymi geograficznymi ani wiernym modelem siedliska.

Pozycja oka na łąkach z materiałami: około 2,2 m zamiast 35 m. Marsz przecięcia i odrzucanie roślin zaczynają się od 3 m, co umożliwia oglądanie bliskiego gruntu bez rozbieżności projekcji. Góry i wariant awaryjny bez materiałów zachowują poprzednie parametry. Brak dekodera albo błąd obrazów uruchamia poprzedni proceduralny wariant. Przełącznik roślinności ukrywa siatki, pozostawiając materiał i punkt obserwacji, żeby porównanie nie zmieniało kamery.

Atlasy są osadzone w istniejącym module roślinności, bez piątego zasobu HA i bez żądań sieciowych runtime. Obrazy są dekodowane raz, każdy renderer otrzymuje własne dwie tekstury z mipmapami, odtwarzane po utracie kontekstu i zwalniane przy dispose. Nowe materiały nie zmieniają shaderów chmur. Classic pozostaje identyczny. Ocena realizmu koron, gęstości źdźbeł, cieni rzucanych na grunt i sprzętowego kosztu pozostaje otwarta — ten etap nie oznacza zatwierdzonego fotorealizmu.

### Drobniejsze korony i cienie roślin na gruncie

Duże drzewa mają obecnie 19 mniejszych skupisk listowia w modelu bliskim oraz 13 w dalszym. Dodatkowe gałęzie wspierają rozczłonkowaną koronę. Model bliski/dalszy/krzew/trawa: 870/322/168/144 trójkąty. Kępa ma 24 cieńsze, wygięte źdźbła zamiast siedmiu szerokich wstęg; wysokość źdźbeł oraz całych kęp jest zróżnicowana. Bliska trawa korzysta z zakotwiczonego w świecie pola zmienności. Proporcja młodych drzew wzrasta ku granicy lasu, a wysokość spada przy mniejszym pokryciu. To ciągle syntetyczna roślinność, bez identyfikacji rzeczywistych gatunków.

Listowie ma większe prześwity, zależność oświetlenia od kierunku normalnej i przybliżoną transmisję światła. Nie jest to fizyczna symulacja pojedynczych liści. Przejście między fotograficzną trawą a runem jest ciągłym mieszaniem obu materiałów, bez wcześniejszego progu 0,5. Kontekst WebGL żąda teraz MSAA; przeglądarka może przyznać kontekst bez niego. Nie wymusza to odtwarzania kontekstu podczas zmiany jakości ani zakładki.

Trzecia tekstura podłoża to generowana lokalnie mapa obwiedni koron 1024×1024, obejmująca ±1,8 km wokół stałego obserwatora (około 3,52 m/teksel). Przechowuje wysokość górnej i dolnej części korony oraz pokrycie. Powstaje z tych samych pozycji i wysokości co instancje drzew, młodych drzew i krzewów. Shader śledzi 15 próbek promienia ku dominującemu światłu, od 3 m, ze współczynnikiem 1,34, do około 180 m. Pozycja Słońca/Księżyca zmienia projekcję cienia bez przebudowy mapy. Półcień poszerza się z długością promienia; rozproszone światło nieba pozostaje obecne.

To przybliżenie obwiedni, nie mapa głębokości każdego liścia. Małe krzewy i bardzo długie cienie przy horyzoncie są ograniczone rozdzielczością i zasięgiem. Niezależne cienie źdźbeł nie są liczone. Nie deklarujemy fizycznie dokładnego cienia każdego modelu. Pozycje koron nie zależą od kamery; obroty azymutu, rozmiar i jakość nie powodują ponownego generowania tekstury.

Roślinność i mapa są przygotowywane przed pierwszym rysowaniem gruntu, żeby cień nie pojawiał się dopiero w drugiej klatce. Wyłączenie roślinności wyłącza też cień. Mapa jest własnością renderera, odtwarzana po utracie kontekstu i zwalniana z pozostałymi teksturami. Zachowano cztery modele i cztery wywołania instancingu; wzrosły liczba trójkątów, liczba próbek tekstur, pamięć o około 4 MiB na mapę oraz koszt MSAA, jeśli jest dostępne. Ocena wydajności na sprzęcie pozostaje do późniejszego etapu, zgodnie z priorytetem użytkownika.

### Widok 203° i głębia wzgórz

Odtworzono zgłoszenie przy azymucie 203°, FOV 1,1, medium i rzeczywistym obrazie 504×951. Rozwidlenia nie są już niezależnym zestawem grubych ramion: sześć cieńszych gałęzi kończy się w centrach dolnych skupisk liści w obu modelach odległości. Korona zaczyna się niżej, otrzymała centralne skupisko osłaniające górę pnia, a kora jest ciemniejsza. Bliski/dalszy model mają 20/14 skupisk i 888/382 trójkąty. Trawa i krzew pozostają 144/168. Zakresy nominalnej wysokości przed mnożnikiem obrzeża: dojrzałe 12–21 m, młode 5–9 m. To zmniejsza przypadkowe, bardzo wysokie pojedyncze korony nad młodym lasem. Obwiednie cieni dostosowano do niższej korony.

Funkcja wysokości zachowuje dotychczasowe wartości w promieniu 1,7 km. Dalej dodaje szerokie, łagodne grzbiety o dwóch skalach szumu, z płynnym narastaniem do 4,8 km. Nie podnosi łąki przy obserwatorze ani stanowisk drzew (do 1,6 km). Ten sam model jest obliczany na CPU i GPU. Góry SRTM nie korzystają z nowego składnika.

Po obniżeniu obserwatora do 2,2 m początek marszu wynosił 3 m, lecz stary limit 22 kroków kończył faktyczne próbkowanie już około 1,6 km — za mało, by przywrócić dalszy plan. Wzgórza mają teraz 40 kroków ze współczynnikiem 1,25, do około 18 km. Ten sam współczynnik i limit stosuje shader zasłaniania roślin przez teren. Pozostawiono bisekcję trafienia i atmosferyczne wygaszanie dalszych zboczy. To gęstsze próbkowanie, nie matematyczna gwarancja wykrycia każdej wąskiej przeszkody. Dalszy krajobraz nadal jest artystycznym polem wysokości, nie mapą otoczenia użytkownika.

### Ruchome cienie chmur

Renderer otrzymał wspólną mapę transmisji chmur dla gruntu, śniegu, wilgotnych refleksów i roślinności. Standardowe profile korzystają bezpośrednio z funkcji `density` z shadera nieba, z detalem kształtu i jego współczynnikiem ekstynkcji. Cinema korzysta z istniejących funkcji `weather`, `coverage`, `shape`, `erode` oraz tych samych tekstur Perlin–Worley/Worley 3D co przebieg chmur. Funkcje są wycinane ze źródła aktywnego shadera, zamiast utrzymywać osobny, podobny generator. Ten sam zabieg dotyczy pól i grubości optycznych altocumulusa oraz cirrusa. Nie zmieniono ich rysowania na niebie.

Mapa 512×256 RGBA8 zawiera dwa kwadratowe obszary po 256×256: bliski o boku 8 km i dalszy 64 km, zakotwiczone w świecie. Filtracja jest liniowa, z łagodnym przejściem między obszarami. Mapa zabiera około 512 KiB pamięci tekstury i ma własny FBO/program; nie dodano zależności sieciowych ani nowego pliku pakietu HA. Cinema ponownie wykorzystuje swoje objętości 3D, bez duplikacji danych.

Po promieniu ku dominującemu światłu całkowane są 32 próbki warstwy cumulusów 1–2,6 km w umownym układzie świata. W kanałach zapisano pełną transmisję tej warstwy, transmisję części powyżej 1,8 km oraz osobne transmisje pięter 4,6 i 9 km. Dwie wysokie warstwy są próbkowane na powłokach o promieniu Ziemi używanym przez model nieba. Beer–Lambert wykorzystuje gęstość, pokrycie, ciemność i wiatr istniejącego modelu. LOD erozji Cinema odpowiada rozmiarowi teksela mapy. Przy pokryciu do 0,01 niska warstwa nie rzuca cienia, zgodnie z jej progiem widoczności na niebie; cienkie piętra zachowują własne pola.

Pozycja powierzchni jest przeliczana względem punktu obserwacji i rzutowana na referencyjną płaszczyznę wzdłuż kierunku światła. Dzięki temu teren oraz liście na tym samym promieniu otrzymują zgodną transmisję. Wewnątrz niskiej warstwy interpolowana jest grubość optyczna; ponad nią jej cień zanika. Wyższe piętra przestają zacieniać powierzchnię ponad swoim poziomem. Dla gór stosowana jest właściwa wysokość oka SRTM, a dla łąk obecne 2,2 m nad lokalnym gruntem. Kamera i parallax zmieniają projekcję widoku, a nie położenie cienia w świecie.

Efekt osłabia bezpośrednie światło gruntu, przybliżone mokre odbicia oraz bezpośrednią i transmitowaną składową oświetlenia liści. Pozostawia światło rozproszone i emisyjne błyski. Dominujący kierunek odpowiada temu samemu `lightDir` co niebo, także przy przewadze światła Księżyca. To jeden kierunek modelu, nie osobne pełne całkowania dla każdego źródła światła.

Mapa jest odświeżana przy zmianie czasu animacji, wiatru, zachmurzenia, ciemności, kierunku światła lub profilu. Obrót/FOV/rozmiar kamery nie przesuwają mapy; przy pauzie i niezmienionych danych nie ma nowego przebiegu. Zmiana profilu zachowuje teksturę, a nowa transmisja jest gotowa przed rysowaniem gruntu. Ten sam warunek dotyczy pierwszej klatki i odtworzenia kontekstu. Koszt przebiegu jest uwzględniony w istniejącym pomiarze GPU „niebo/kompozycja”.

Ograniczenia: są to cienie artystycznego modelu chmur, nie pomiar ich rzeczywistych wysokości i geometrii nad HA. Podstawowe wysokości pozostają parametrami modelu. Rozdzielczość odpowiada około 31,25 m na bliskim i 250 m na dalekim tekselku; filtracja przybliża miękkie brzegi. Wygaszenie między 29 a 32 km płaszczyzny ogranicza brzeg mapy. Przy świetle bardzo blisko horyzontu efekt płynnie słabnie, a pionowa składowa użyta w projekcji jest ograniczona do 0,04. Interpolacja transmisji wewnątrz cumulusów, próbkowanie 32 punktów oraz model cienkich pięter są przybliżeniami. Nie ma gwarancji zgodności z pełnym transportem światła. Dodatkowy przebieg może zwiększać czas GPU; nie redukuje w zamian jakości widocznych chmur.


## Pamięć obliczeń roślin przy obrocie kamery

Kąty i odległości statycznych instancji roślin są obliczane raz ze współrzędnych Float32 i przechowywane jako Float64. Każdy obrót kamery zachowuje dotychczasowe progi oraz kolejność instancji; nie liczy ponownie stałego atan2/hypot. Koszt to dodatkowe 16 bajtów na instancję (około 286 KiB dla 18312 roślin), bez zmiany danych ani geometrii GPU. To optymalizacja CPU podczas zmiany kamery, nie obietnica wyższego FPS nieruchomej sceny.


## Auto: potwierdzenie przeciążenia zamiast kaskady obniżeń

Dobry odczyt GPU poniżej 80% budżetu przy słabym tempie callbacków chroni jakość chmur także bez rozpoznanego zdarzenia nawigacji/Long Task. Sam brak timera nie oznacza szybkiego GPU: nadal stosujemy ostrożne, dłuższe potwierdzenie problemów klatek. Trwałe przekroczenie 115% budżetu GPU ma pierwszeństwo przed sygnałem UI. Licznik kolejnych okien GPU jest niezależny od licznika opóźnień klatek, aby pojedynczy odczyt nie zastępował potwierdzenia.

Rozgrzewka trwa 4 s. Decyzja o spadku wymaga trzech kolejnych okien GPU lub sześciu okien utrzymujących się problemów bez takiego dowodu. Między obniżeniami jest co najmniej 20 s; po awansie 10 s ochrony. Oznacza to wolniejsze dochodzenie do minimalnej jakości na rzeczywiście przeciążonym urządzeniu. Kontrola fence nadal pomija klatkę zamiast powiększać kolejkę GPU. Desktop najpierw przechodzi High/60 → High/30, zachowując jakość chmur. Auto nadal nie wybiera Cinema; ręczny profil Cinema pozostaje dostępny. W podglądzie timer Auto działa również przy ukrytym pomiarze diagnostycznym.


### Start i limit dotykowego Auto

Po raporcie użytkownika z START 2:low, pointer:coarse=true, brakiem timera i płynnymi około 30 FPS zmieniono budżety dotykowego Auto: start Medium, dopuszczony High z limitem 30 FPS. Nie rozpoznajemy mocy urządzenia wyłącznie po wskaźniku. Awans opiera się na tej samej stabilizacji i prognozie kosztu, lecz prognoza używa teraz właściwego docelowego budżetu 30 FPS. P30 i desktop pozostają osobne. Większy budżet początkowy może zwiększyć koszt na słabszym urządzeniu; trwałe przeciążenie nadal pozwala zejść do niższych poziomów. Nie zmieniono shaderów ani ręcznych profili.


### Punktacja stabilności Auto

Wersja z wymogiem około minuty idealnych kolejnych okien blokowała awans przy raportowanych około 29–30 kl./s zleceń i sporadycznych busy 1,7–5%. Auto korzysta teraz z punktacji: +1 za dobre okno, −0,25 za drobne zakłócenie, wyzerowanie przy faktycznym przeciążeniu lub zbyt małym zapasie w prognozie GPU. Okno awansu wymaga ponad 94% tempa, busy poniżej 8%, najwyżej 8% późnych odstępów i P95 do dwóch okresów plus 0,5 ms. Ochrona UI i budżet następnego poziomu nadal obowiązują. Awans jest próbą wyższego profilu, nie dowodem, że sprzęt go utrzyma; dotychczasowe cofnięcie i blokada ponawiania zabezpieczają nieudaną próbę. Zmiana dotyczy Auto; P30 zachowuje poprzednią ocenę stabilności.


### Limit punktacji awansu

Na maksymalnym poziomie Auto nie zbiera dalszych punktów awansu. Diagnostyka pokazuje osiągnięty limit i pomija nieistniejącą prognozę następnego poziomu. Monitorowanie przeciążenia, cofnięcie i blokady pozostają aktywne. Poniżej limitu działa dotychczasowa punktacja; P30 zachowuje poprzednie zachowanie. Zmiana nie przyspiesza awansu ani nie dopuszcza profilu ponad ustalony limit.


## Pomijanie całych roślin zasłoniętych przez wzgórza

Selekcja Physical Sky poprzedza wysyłanie instancji do GPU. Nie usuwa drzew z populacji ani z mapy cieni koron. Dla każdej siatki wyznacza obwiednię wszystkich wierzchołków, maksymalnej skali 1,3, pochylenia i obrotu z VERTEX. Obwiednia w świecie ma dodatkowe 2 cm zapasu. Używa współrzędnych Float32 rzeczywiście wysyłanych do GPU; nie zakłada, że roślinę opisuje sam punkt pnia lub środek korony.

Dla całej obwiedni wyznaczana jest górna granica nachylenia promienia od oka. Gdy wierzchołek obwiedni znajduje się poniżej oka, do tego oszacowania służy dalszy koniec zakresu odległości, a nie bliższy. Stożek kierunków obejmujący koło rośliny daje prostokąt możliwych punktów przecięcia z każdym promieniem o danym zasięgu. Selekcja szuka wspólnej próbki istniejącego marszu, położonej przed całą siatką: początek 0,003 km z materiałami gruntu lub 0,035 km bez nich, mnożnik 1,25 i najwyżej 40 kroków. Wartości kroków są zaokrąglane do Float32. Roślina jest pomijana tylko wtedy, gdy dolne oszacowanie wysokości terenu przekracza najwyższy możliwy promień o ponad 2 m.

Dolne oszacowanie korzysta z tego samego atlasu szumu i trzech oktaw wzgórz. Trzy tymczasowe płaszczyzny 256×256 Float32 zawierają przekroje szumu przy stałych z=3,7/12,4/27,1; zaokrąglenie ich wartości nie może podwyższać granicy. Prostokąt jest dzielony na komórki interpolacji. Ponieważ smoothstep jest monotoniczny, a interpolacja wewnątrz komórki bilinearna, wystarcza minimum jej czterech narożników. Dodano zapas 0,001 komórki UV i 1/16 wag filtracji oraz margines pionowy 2 m. Nieujemny dalszy makrorelief jest pomijany w dolnej granicy, co jest konserwatywne. Optymalizacja wymaga co najmniej 23 bitów precyzji highp w obu shaderach; w przeciwnym razie pozostawia wszystkie instancje.

Oszacowanie dla drzew i krzewów powstaje raz przy tworzeniu roślinności. Trawa pozostaje bez redukcji i nie wymaga tego dodatkowego obliczenia. Obrót, FOV, proporcje ekranu, pogoda i oświetlenie nie zmieniają geometrii świata, więc nie wymagają ponownego liczenia. Odtworzenie kontekstu ponownie tworzy obwiednie z tego samego terenu. Trzy płaszczyzny zajmują około 768 KiB tylko podczas obliczenia; trwały świadek zasłonięcia Float32 to 4 bajty na instancję (około 72 KiB dla obecnej populacji). Nie dochodzi odczyt GPU w runtime ani nowy program/FBO. Mapa cieni koron nadal korzysta z pełnej populacji, a cienie chmur z tych samych pól co przed optymalizacją; shader fragmentów roślin zachowuje dotychczasowe zasłanianie terenem.

Powiązania wymagające przeglądu przy dalszych zmianach: transformacje i ewentualny ruch wierzchołków, położenie oka, atlas/interpolacja wysokości oraz sekwencja próbek marszu. Przy obecnej statycznej geometrii certyfikat dotyczy całej obwiedni, nie tylko wybranego azymutu. Testy CPU i natywne A/B w programowym WebGL sprawdzają tę implementację; nie stanowią fizycznej walidacji krajobrazu ani benchmarku telefonu.


## Materiały i roślinność na górach

Górski Physical Sky używa tych samych lokalnych materiałów fotograficznych i modeli drzew, podszytu i trawy co wzgórza. Zachowuje dotychczasowe przykładowe dane SRTM White Mountains oraz bliskie przejście proceduralne; nie pobiera terenu z lokalizacji HA. Stanowiska i shader współdzielą interpolację wysokości. Materiały gruntu obniżają oko do 2,2 m nad terenem również w górach, a cień chmur uwzględnia tę samą wysokość. Sezony, śnieg, wilgoć i kierunek światła działają przez dotychczasowy stan pogody.

Maska siedlisk wygasza zieleń przy wysokości 1,3–1,7 km i stromych normalnych (składowa pionowa 0,72–0,94). To ilustracyjna granica lasu, nie model konkretnego ekosystemu. Wysokie i strome skały zachowują wcześniejszy materiał oraz cień terenu. Modele wypełniają dotychczasowy lokalny obszar; dalekie zbocza otrzymują materiał, bez nieograniczonego mnożenia geometrii.

Górska mapa cieni koron ma podstawę i zakres wyznaczone z pełnej populacji, aby wysokość bezwzględna nie przepełniała dawnego zakresu 500 m. Światło bezpośrednie i przeświecanie liści podlegają tym samym cieniom chmur. Materiał zachowuje wcześniejsze samocieniowanie terenu. Zmiana krajobrazu zwalnia poprzednią geometrię roślin, zachowując kontekst/płótno WebGL, program nieba i tekstury map cieni.

Konserwatywne zasłanianie gór korzysta z 64 próbek marszu od 0,035 km, mnożnika 1,11, dolnej granicy interpolowanego DEM i bliskiego pola proceduralnego. Zapas pionowy wynosi nadal 2 m; warunek precyzji i pełna populacja cieni pozostają w mocy. Ten przebieg jest osobny od dotychczasowego przebiegu wzgórz. Zmiana geometrii, oka lub marszu wymaga ponownego sprawdzenia świadków.


### Cień mokrego górskiego gruntu

Dla powierzchni odwróconej od światła makroskopowa widoczność światła bezpośredniego wynosi zero również po dodaniu bump. Górski połysk mokrego gruntu mnoży się przez istniejącą widoczność terenu, transmisję koron oraz cień chmur. Światło rozproszone nie jest w ten sposób wyłączane. Transmisja koron jest współdzielona w materiale, bez dodatkowego próbkowania mapy. Korekta nie zmienia ścieżki wzgórz ani Classic.
