# Changelog

## Unreleased

- Podgląd: sześciusekundowe, łagodne przejścia pogody i pory dnia, także przy kolejnym losowaniu w trakcie zmiany. Physical Sky interpoluje stan na tym samym płótnie; kierunki światła pozostają jednostkowe, a kąty korzystają z krótszej drogi. Classic przenika poprzedni kadr z nowym. Pauza animacji i ograniczenie ruchu pomijają przejście. Bez zmian modułów HA.

- Strona pokazowa: domyślnie jakość Auto i losowa zmiana pogody/godziny co 45 s, wybór odstępu 30/45/90 s, zatrzymanie i przycisk pojedynczego losowania. Ręczna zmiana pogody/daty/godziny zatrzymuje pokaz, a powrót z ukrytej karty nie nadrabia zmian. Losowanie zachowuje zegar animacji i stan Auto. Zaokrąglono wyłącznie etykietę limitu klatek, bez zmiany pomiarów i budżetów. Bez zmian modułów HA.

- Physical Sky: roślinność delikatnie ciemnieje po zwilżeniu deszczem, spójnie z reakcją gruntu; kora reaguje mocniej od liści i trawy. Dodano pełne kadry sezonu/pogody z materiałami fotograficznymi i modelami oraz testy materiału dla lata, jesieni i śniegu na WebGL1/2. Bez zmian geometrii, rozmieszczenia, chmur, Auto i Classic.

- Physical Sky: mokry grunt uwzględnia rzeczywisty kierunek do obserwatora nad zboczem oraz cień koron. Transmisja koron jest liczona raz i współdzielona ze światłem bezpośrednim. Dodano porównanie z niezależnym obliczeniem połysku oraz audyt pełnego obrotu w pionie/poziomie, przy świetle dnia, świtu i nocy. Bez zmian geometrii, populacji roślin, chmur, Auto i Classic.

- Wycofano całkowicie krajobraz górski. Physical Sky i Classic pozostawiają wzgórza i łąki; starsze ustawienie `mountains` przechodzi na `hills`. Usunięto wybór z edytora/podglądu, dane DEM, górskie shadery, modele siedlisk i testy wycofanego wariantu. Zachowano roślinność, materiały, cienie i azymut wzgórz.



- Build: bezstratne pakowanie statycznego GLSL roślinności z kontrolą odtworzenia źródła i zachowaniem licencji.

- Physical Sky: konserwatywna selekcja całych roślin zasłoniętych przez wzgórza przed wysłaniem ich do GPU. Zachowano pełną populację, geometrię, widoczne rośliny i mapę cieni koron. Obwiednie uwzględniają całą koronę, skalę i pochylenie; brak wystarczającej precyzji wyłącza skrót. Bez zmian shaderów, chmur, Auto i Classic. Dodano testy granic, wierzchołków i ścisłe A/B WebGL1/2.

- Auto: po osiągnięciu maksymalnego poziomu nie nalicza dalszych punktów awansu. Diagnostyka auto-trace-4 pokazuje „osiągnięto limit”, pomija nieistniejącą prognozę i blokady kolejnego awansu, zachowując kontrolę przeciążenia oraz spadku. Po obniżeniu profilu wraca zwykły licznik. Bez zmian progów, budżetów, P30, shaderów i Classic.

- Physical Sky / Auto: drobne zakłócenia około docelowych 30 FPS nie zerują już całego postępu awansu. Dodano łagodny spadek punktacji, zachowując reset przy przeciążeniu, prognozę GPU i blokady. Awans wymaga dobrego bieżącego okna. Diagnostyka auto-trace-3 pokazuje postęp i prognozę; regresja agregatów raportu sprawdza awans Medium → High/30. P30 i shadery bez zmian.

- Physical Sky / Auto na urządzeniach dotykowych: start Medium zamiast Low oraz możliwość awansu do High przy limicie 30 FPS. Poprawiono również budżet używany do prognozy awansu. Dotychczasowy P30 i budżety desktopu pozostają bez zmian. Diagnostyka auto-trace-2 pokazuje nowe poziomy; testy obejmują awans bez timera i rzeczywiste przeciążenie.

- Podgląd Physical Sky: lokalna „Diagnostyka Auto” z kopiowaniem historii decyzji, rozróżnieniem startowego Low i późniejszego spadku, rodzajem wejścia, limitem profilu, odczytem GPU, FPS/P95, busy i blokadami. Diagnostyka nie zmienia progów ani decyzji Auto; bez telemetrii, zmian Classic i pakietów HA.

- Physical Sky / Auto: ochrona jakości przy szybkim GPU i wolnym interfejsie również bez hintu UI, 4 s rozgrzewki, osobne potwierdzenie trwałego przeciążenia GPU i 20 s między kolejnymi obniżeniami. Usunięto możliwość szybkiej kaskady do niskich profili. Podgląd zbiera odczyty potrzebne Auto także przy odznaczonym pomiarze diagnostycznym. Rozszerzono regresje Cinema → Auto, braku timera, skoków obciążenia i redukcji 60 → 30 FPS z zachowaniem High. Bez zmian shaderów, roślinności i Classic.

- Physical Sky: pamięć niezmiennych kątów i odległości roślin ogranicza koszt CPU podczas obrotu kamery. Bez zmiany selekcji, geometrii, shaderów i jakości chmur. Dodano porównania instancji dla 123 ustawień kamery oraz benchmark etapów High/Cinema, oddzielający pomiary programowego WebGL od sprzętowych. Classic bez zmian.

- Physical Sky: dodano ruchome cienie chmur na wzgórza, góry oraz roślinność. Transmisja pochodzi z tych samych funkcji gęstości i warstw co niebo; Cinema używa własnych istniejących tekstur chmur 3D. Cienie uwzględniają kierunek dominującego światła, wiatr, rozwój chmur i wysokość powierzchni. Przygaszają światło bezpośrednie i przeświecanie liści, zachowując rozproszone światło nieba.
- Mapa cieni jest wspólna dla terenu i roślin, niezależna od kamery, zachowywana między zakładkami i odtwarzana po utracie WebGL. Pauza przy niezmienionych danych pomija jej ponowne liczenie; bezchmurne niebo wyłącza efekt. Zachowano algorytmy i szczegółowość chmur na niebie, cztery moduły pakietu oraz Classic. Bez wdrożenia do HA i zmian main.

- Physical Sky: poprawiono zgłoszony widok 203° — niższe i pełniejsze korony, cieńsze ciemniejsze pnie oraz gałęzie kończące się wewnątrz skupisk liści, także w modelu dalszym. Zawężono skrajne wysokości drzew na granicy lasu.
- Przywrócono widoczne dalsze wzgórza: łagodne podniesienie terenu dopiero poza 1,7 km, z płynnym przejściem do 4,8 km, oraz dokładniejsze próbkowanie do około 18 km. Pierwszy plan, wysokość oka i stanowiska roślin pozostają bez podnoszenia. Sprawdzanie zasłaniania roślin korzysta z tego samego współczynnika kroku co teren. Bez zmian Classic, gór, main ani HA.

- Physical Sky: korony z drobniejszych skupisk listowia i większą liczbą gałęzi, prześwity i przybliżone rozpraszanie światła przez liście; niższa roślinność na skraju lasu. Kępa trawy ma 24 cieńsze, wygięte źdźbła o różnych wysokościach. Zniknęło progowe przełączanie materiałów trawy i runa.
- Dodano kierunkowe, miękkie cienie koron na podłożu, korzystające z lokalnej mapy obwiedni roślin. Mapa powstaje przed pierwszym rysowaniem gruntu, jest niezależna od kamery i zachowywana między zakładkami. Cień obejmuje bezpośrednią składową światła; nie zastępuje otoczenia czernią. Włączono żądanie wygładzania krawędzi MSAA dla WebGL. Priorytet realizmu; zwiększono koszt geometrii i pamięci, bez zmian Classic i HA.

- Physical Sky / wzgórza i łąki: lokalne materiały CC0 trawy, runa, ziemi i ściółki (ambientCG / Poly Haven), normalne i szorstkość, dwie skale detalu, reakcja na sezon, śnieg i deszcz. Jedno pole pokrycia terenu steruje materiałem lasu i rozmieszczeniem roślin. Obserwator około 2,2 m nad gruntem; roślinność zajmuje ciągłe obszary zamiast 14 osobnych wysp. Priorytet realizmu; zwiększono populację, bez gwarancji wydajności telefonu. Bez zmian Classic, main i HA. Atrybucja i odtwarzanie atlasów: experimental/assets/ground/README.md.

- Physical Sky: zagęszczono wnętrza istniejących zagajników do 280 dużych drzew (wcześniej 196) oraz dodano 84 młode drzewa i 168 krzewów na obrzeżach. Zachowano otwarte polany, dotychczasowe drzewa i trawę na tych samych miejscach. Układ zagajników jest niezależny od liczby roślin.
- Podszyt korzysta ze wspólnego materiału i instancingu: krzew ma 72 trójkąty, młode drzewa używają uproszczonego modelu. Najwyżej cztery wywołania instancingu dla roślinności. Krzewy zbyt małe na ekranie lub dalej niż 850 m są pomijane. Bez zmian Classic, głównego renderera i shaderów chmur.

- Physical Sky: szersze, nieregularne korony z sześciu skupisk, rozwidlenia pni, różne proporcje, pochylenia i odcienie drzew. Zagajniki mają niesymetryczne granice i niższe drzewa na obrzeżach. Drobne prześwity listowia wygasają z odległością/śladem piksela; instancing i dotychczasowe przycinanie pozostają zachowane.
- Budżet siatek zmniejszono do 324 trójkątów blisko i 118 daleko (poprzednio 334/122), bez zwiększania liczby instancji i próbek szumu. Testy obejmują winding, normalne, limity geometrii oraz pionowe kadry z wybranym azymutem. To nadal prototyp roślinności wyłącznie Physical Sky.

- Physical Sky: naprawiono ukośne pasy geometrii nad krajobrazem przy obrocie kamery, m.in. w pionowym widoku 137°. Trójkąty roślinności są teraz przycinane przez GPU bez przenoszenia pojedynczych wierzchołków poza kadr. Dodano regresję dla krawędzi kadru i azymutu 0/360 w WebGL1/2. Modele nadal pozostają prototypem do dalszego dopracowania.

- Physical Sky: prototyp rzeczywistej roślinności 3D na wzgórzach i łąkach. Wspólne modele koron, pni i kęp trawy, instancing, zagajniki, LOD według odległości, zasłanianie przez teren i selekcja poza kadrem. Wspólne światło, sezon, śnieg, mgła i efekty opadów. Bez zmian Classic i chmur.
- Dodano lokalny moduł `dwb-plants.js` oraz porównanie włącz/wyłącz w podglądzie. Pakiet rozwojowy zawiera cztery pliki JS; nadal rejestruje się tylko jeden zasób wejściowy. Rozwiązanie inspirowane ProceduralTerrains (ZyFou, MIT), bez Three.js i bez CDN. Katalog gwiazd jest pakowany bezstratnie.

- Wzgórza i łąki w Physical Sky i Classic: drobna faktura trawy, nieregularne zagajniki, polany i zróżnicowane korony. Granica lasu wykorzystuje kilka skal istniejących pól terenu, a szczegóły zanikają wraz z odległością i rozmiarem piksela. Zachowano sezonowość, śnieg, azymut i buforowanie Classic; bez nowych modeli, tekstur i próbek szumu.

- Auto odróżnia potwierdzony koszt GPU od opóźnień poza rendererem. Przy rozpoznanym obciążeniu UI chroni jakość chmur i wstrzymuje awans; rzeczywiste przeciążenie GPU nadal ma pierwszeństwo. Wykorzystuje Long Tasks z odjęciem własnego draw/submit, krótką ochronę nawigacji i dostępny zapas GPU.
- Przywrócono błyski i kanały piorunów w burzy samodzielnego podglądu Physical Sky oraz błyskawice Classic. Pauza animacji i reduced motion je wyłączają; dodatkowego przełącznika piorunów nie dodano.

- Auto wymaga teraz dłuższego potwierdzenia płynności i zapasu wydajności, ignoruje rozgrzewkę oraz pojedyncze skoki. Nieudany poziom jest blokowany na pięć minut; obniżenie jakości ma osobny czas stabilizacji. Bez rozszerzenia GPU pozostają rzeczywiste odstępy klatek i sygnał zajętości WebGL2.
- Auto wykorzystuje świeże próbki GPU i współdzieli timer z diagnostyką. Dodano ten sam kontroler do samodzielnego podglądu; ręczne high/Cinema pozostają ręczne. Bezstratne pakowanie tablic efemeryd i wspólny dekoder pozwalają zachować limit modułu bez zmiany danych ani shaderów.

- Dodano asynchroniczny pomiar czasu GPU przez EXT_disjoint_timer_query (WebGL1/2), osobno dla nieba/kompozycji i chmur Cinema. Podgląd ma przełącznik pomiaru, a diagnostyka PL/EN pokazuje medianę, P95, liczbę próbek i brak wsparcia. Wyniki disjoint są odrzucane; software WebGL jest oznaczony.
- Usunięto zbędne czyszczenie bufora przed pełnoekranowym rysowaniem. Zachowano inicjalizację historii Cinema oraz wszystkie shadery, szczegóły chmur i budżety jakości. Build pomija puste linie wybranych sekcji JS, mieszcząc pomiar w trzech modułach HA.

- Physical Sky: ograniczono wysyłanie niezmienionych parametrów shaderów, również w high i obu przebiegach Cinema. Osobny cache programu uwzględnia zmiany składowych wektorów i odtworzenie kontekstu; chmury i budżety jakości pozostają bez zmian.
- Podgląd: poprawiono harmonogram klatek, aby nie gubił tempa na granicy odświeżania. Licznik pokazuje tempo zleceń, limit i P95, a tryb zastępczy Classic jest jawny. Wynik nie jest pomiarem czasu GPU ani prezentacji ekranu.

## 2.1.0 (2026-12-20)

![First-run setup](https://raw.githubusercontent.com/elminpl/dynamic-weather-background/v2.1.0/docs/screenshots/v2-setup-en.png)

- Added an automatic PL/EN first-run setup wizard for administrators. Choose a weather entity and Classic or Physical Sky, then create a sidebar dashboard with Settings and Preview in one click.
- Reuse existing settings dashboards on reinstallation, including renamed ones. Preserve unrelated dashboards, resume an interrupted setup and prevent duplicate submissions.
- Added a Setup card in the card picker and a setup button in Settings for reopening the wizard. Configuration is written only after an explicit click.
- Open any HA dashboard and refresh after installing to launch setup. The plugin cannot run the browser wizard while its frontend resource is not loaded.

## 2.0.0 (2026-12-20)

### Screenshots

Local demo captures with sample data, including the actual Physical Sky and Classic renderers and PL/EN settings. The demo page is not the user's private HA dashboard.

![Physical Sky day](https://raw.githubusercontent.com/elminpl/dynamic-weather-background/v2.0.0/docs/screenshots/v2-physical-day.png)
![Physical Sky night](https://raw.githubusercontent.com/elminpl/dynamic-weather-background/v2.0.0/docs/screenshots/v2-physical-night.png)
![English settings](https://raw.githubusercontent.com/elminpl/dynamic-weather-background/v2.0.0/docs/screenshots/v2-settings-en.png)

### Origins of the WebGL renderer

Work on the WebGL version started from [Cielo Weather Card](https://github.com/fabioscarparo/cielo-weather-card) by **Fabio Scarparo**, distributed under the **MIT license**. Cielo provided the starting rendering modules. Physical Sky was then developed in this repository with the astronomical, atmospheric, weather and HA integration features described below. The original Cielo engine is no longer a separate selectable renderer. The original copyright and MIT notices are retained in the distributed code. This project is independently maintained.

### Physical Sky

- Observer location, elevation and time zone come from HA. The scene supports local dates, daylight-saving changes, live time and temporary dawn/day/dusk/night scenarios.
- Sun and Moon directions follow the observer. The Moon uses truncated Meeus series, WGS84 topocentric correction, phase, distance and illuminated-limb geometry.
- Lunar atmospheric refraction includes temperature and estimated pressure from elevation. The apparent altitude controls visibility. It does not simulate anomalous refraction or a flattened lunar disc.
- Lunar angular size uses observer distance. Disc scales 1×, 3×, 6× and 12× interpolate smoothly without moving the centre. Magnification does not add source-map detail.
- Embedded LROC imagery and LOLA height data provide lunar surface contrast, optical libration, pole orientation, slope shading and approximate shadows of large craters. Small craters are limited by map resolution.
- The sky contains 1,637 stars from HYG 4.1, with brightness, colour and observer-dependent positions including precession. The Milky Way is an analytic visual model. Selected star names are optional.
- Approximate Rayleigh/Mie scattering, ozone absorption and spherical atmospheric mass shape day, twilight and night. This is not a calibrated multiple-scattering atmosphere.
- Low volumetric clouds, middle altocumulus and high cirrus have different shapes and motion. Their lighting follows the Sun and includes approximate moonlight scattering.
- Cloud drift follows HA wind speed and bearing, with conversions between supported units and modelled shear between cloud layers. Missing data use documented visual defaults.
- Rain, heavy rain, snow, sleet and hail follow the weather state. Optional precipitation-rate and visibility sensors take priority over weather attributes when valid, including unit conversion. Fog and terrain contrast respond to visibility. Estimated haze is distinguished from measured visibility.
- Animated storms include automatic lightning. Paused animation and reduced-motion preferences disable flashes.
- A primary rainbow and approximately 22° solar/lunar halos depend on viewing direction and scene conditions. The ice-cloud and sunshower scenarios are visual presets, not detected atmospheric measurements.
- The procedural landscape turns with the camera and includes layered hills, trees and ground shading. Night-time city glow is configurable and lights the cloud bases. Terrain and settlements do not represent maps of the observer's surroundings.
- Direction presets and continuous azimuth controls use smooth transitions, including crossing north. Field of view adapts to screen proportions. Camera and disc settings survive selected-view changes.
- Auto quality reacts to frame-time diagnostics and GPU backlog. Manual profiles and P30 pacing remain available. Context-loss recovery, hidden-page handling, reduced motion and a persistent background layer protect continuity. P30's 15 FPS is a target requiring hardware verification.
- Shaders, lunar assets and the star catalogue are bundled locally. No runtime CDN, telemetry or external sky-data service is required. HYG-derived data retain CC BY-SA 4.0 attribution separately from the MIT code.

### Dashboard integration

- Added Physical Sky WebGL alongside the compatible Classic renderer, with offline shaders, HYG stars and embedded lunar maps.
- Added observer-based Sun/Moon geometry, lunar orientation and relief, layered clouds, wind, precipitation, fog, atmospheric optics and landscape.
- Added automatic quality, P30 pacing, context recovery and opt-in local performance measurements.
- Added PL/EN settings, separate Glass/Frosted card effects and HA account synchronization.
- Added entire-dashboard selection that includes future views, while retaining individual-view selection.
- Preserved background renderer, scene time and canvas parent across selected views. Fixed duplicate outgoing replicas shared with legacy Classic.
- Renamed the settings dashboard to Dynamic Weather Background. Transition and performance instrumentation and the renderer status are opt-in with `?dwb_debug=1`.
- Packaged the entry module and both companion modules for HACS/Marketplace. Existing Classic cards and saved profiles remain compatible.

## 1.4.0 (2026-11-29)

- Added optional dashboard-wide touchscreen swipe navigation, respecting visible tabs and protecting vertical scrolling and sliders.
- Improved gesture sensitivity and diagonal tolerance; ordinary taps remain available.
- Retain the previous weather frame while the next view loads to reduce black flashes.
- Match actual single-line text bounds in outgoing replicas to reduce mobile font-size changes.

## 1.3.4 (2026-11-29)

- Added dashboard-wide directional full-width slide and fade transitions with independent durations and an optional global controller.
- Preserve normal Home Assistant navigation and respect reduced motion. Outgoing views use an inert visual replica; custom card rendering may vary.

- Added release and license badges and localized screenshots of the demo dashboard and settings editor.
- Updated manual installation, migration, and configuration documentation.

## 1.1.0 (2026-11-21)

- Added English and Polish translations that follow the Home Assistant profile language. English is the fallback.
- Added English versions of the Markdown documentation.

## 1.0.1 (2026-11-20)

- Reduced unnecessary background redraws during Home Assistant updates and while animation is disabled.
- Added a manually triggered release workflow that updates the version and documentation.

## 1.0.0 — first stable release (2026-11-18)

- First stable version of Dynamic Weather Background, based on code used in Home Assistant.
- Weather animation engine, visual editor, live diagnostics, and card appearance effects.
- Installation, configuration, and migration documentation with a YAML example.
- HACS / Marketplace manifest and MIT license.
- Renumbered the earlier development build to 1.0.0 with the same functionality.

Earlier versions, including the internal 1.7.1, were development builds.

---

# Historia zmian

## Niewydane

- Zoptymalizowano pustą przestrzeń dolnej warstwy chmur Physical Sky: w wysokiej precyzji shader pomija pozostałe odczyty szumu, gdy górna granica gęstości gwarantuje wynik zero. Zachowano wszystkie oktawy, szczegóły i budżety jakości dla próbek mogących zawierać chmurę.
- Dodano porównanie obrazów i kosztu dla wszystkich profili WebGL1/2 oraz Cinema i test surowej gęstości, również przy granicy filtra i dla różnych przesunięć wiatru. Cinema pozostaje na dotychczasowym algorytmie.

- Classic ponownie wykorzystuje stałe pola dwóch warstw chmur przy zmianie pogody i oświetlenia. Kolory i alfa pozostają identyczne; dodatkowy cache ma ograniczone 768 KiB.
- Cieniowanie gór kończy dalsze sprawdzanie przesłonięcia po osiągnięciu dokładnie zerowego światła, bez przybliżeń i zmiany obrazu.
- Bezstratnie spakowano słownik PL/EN używany przez Classic. Moduł ustawień jest o około 5,7 kB mniejszy niż w poprzednim etapie optymalizacji, z zachowaniem wszystkich tekstów.

- Zoptymalizowano obliczenia terenu bez zmiany rozdzielczości, geometrii, map i liczby próbek: ponowne użycie stałych i kierunków w Classic oraz stałych odczytów i warunkowych obliczeń cieni w WebGL. Dodano porównanie obrazów RGBA i czasu wykonania.

- Przebudowano góry na podstawie lokalnego wyciągu SRTM Gór Białych: wspólne doliny i nieregularne grzbiety w obu silnikach, z zachowaniem łagodnego pierwszego planu. Dodano źródło, atrybucję i skrypt odtworzenia danych.
- Classic próbkuje każdy wiersz zbocza osobno, ograniczając pionowe pasy i sztuczne cieniowanie. Cache obejmuje tło i podgląd edytora. Pole wysokości wzgórz Physical Sky pozostaje bez zmian.
- Dodano uproszczone cienie grzbietów na powierzchni gór i odsłonięte skaliste partie. Zachowano sezon, pomiary śniegu, mgłę i obrót. Teren jest przykładowym krajobrazem, nie mapą okolicy HA.

- Dodano naturalniejsze, sezonowe kolory łąk i lasów w obu nowych silnikach, z datą sceny, uwzględnieniem półkuli i mniejszą sezonowością w tropikach.
- Pokrywa śnieżna jest osobna od opadu. Obsługiwane atrybuty weather i opcjonalny czujnik pokrywy dostarczają grubość lub procent; poprawne zero usuwa śnieg. Sam mróz lub stan snowy nie bieli już powierzchni. Brak pomiaru oznacza sezonowy grunt bez dodatkowej pokrywy.
- Dodano wybór czujnika w edytorze PL/EN i profilu HA oraz datę i symulowaną grubość śniegu w podglądzie bez HA. Zachowano buforowanie krajobrazu Classic.

- Delikatnie spłaszczono wzgórza w obu silnikach. W krajobrazie górskim obniżono pierwszy plan i odsunięto większe pasma w dal, z płynnym przejściem od doliny i zachowaniem zamglenia.

- Podgląd bez HA ma suwak azymutu 0–360° z kierunkami świata: obrót nieba i terenu Physical Sky oraz terenu Classic, bez restartu renderera WebGL.

- Dodano wybór krajobrazu „Wzgórza i łąki” / „Góry” w edytorze PL/EN, profilu HA i podglądzie bez HA; domyślnie wzgórza. Wybór synchronizuje się razem z pozostałymi ustawieniami.
- Physical Sky: ciągła powierzchnia bliskiego terenu, światło zależne od zboczy, zalesienie i łąki związane z podłożem oraz zamglenie zależne od odległości i widoczności. Dalekie pasma pozostają przybliżeniem.
- Classic w nowym panelu: buforowane pole wysokości, cieniowanie i perspektywa powietrzna zamiast płaskich wycinanych sylwetek. Usunięto sztuczne punkty osad; zachowano poświatę miejską nieba.
- Krajobraz pozostaje proceduralny. Zmiany oczekują oceny wizualnej na feature, bez publikacji kolejnego wydania i bez zmian prywatnego HA.

## 2.1.0 (2026-12-20)

![Kreator pierwszego uruchomienia](https://raw.githubusercontent.com/elminpl/dynamic-weather-background/v2.1.0/docs/screenshots/v2-setup-pl.png)

- Dodano automatyczny kreator pierwszego uruchomienia PL/EN dla administratora. Wybierz encję pogody i Classic lub Physical Sky, aby jednym kliknięciem utworzyć dashboard z Ustawieniami, Podglądem i pozycją w menu bocznym.
- Ponowna instalacja wykorzystuje istniejący dashboard ustawień, także po zmianie nazwy. Kreator zachowuje obcą zawartość, pozwala dokończyć przerwaną instalację i blokuje wielokrotne wysłanie formularza.
- Dodano kartę Instalacja w selektorze kart i przycisk kreatora w Ustawieniach. Zapis konfiguracji następuje dopiero po świadomym kliknięciu użytkownika.
- Po instalacji otwórz dowolny dashboard HA i odśwież przeglądarkę. Kreator nie uruchomi się przed wczytaniem zasobu frontendu.

## 2.0.0 (2026-12-20)

### Zrzuty ekranu

Lokalne zrzuty demonstracyjne z przykładowymi danymi, rzeczywistymi rendererami Physical Sky i Classic oraz ustawieniami PL/EN. Strona demonstracyjna nie jest prywatnym dashboardem użytkownika.

![Classic w dzień](https://raw.githubusercontent.com/elminpl/dynamic-weather-background/v2.0.0/docs/screenshots/v2-classic-day.png)
![Ustawienia po polsku](https://raw.githubusercontent.com/elminpl/dynamic-weather-background/v2.0.0/docs/screenshots/v2-settings-pl.png)

### Początki wersji WebGL

Punktem wyjścia do prac nad wersją WebGL był [Cielo Weather Card](https://github.com/fabioscarparo/cielo-weather-card) autorstwa **Fabio Scarparo**, udostępniony na licencji **MIT**. Z Cielo pochodzą początkowe moduły renderowania. W tym repozytorium rozwinięto na tej podstawie Physical Sky oraz opisane niżej obliczenia astronomiczne, atmosferę, pogodę i integrację z HA. Oryginalny Cielo nie jest już osobnym silnikiem do wyboru. W dystrybuowanym kodzie zachowano oryginalny copyright i treść licencji MIT. Projekt jest rozwijany niezależnie.

### Physical Sky

- Położenie obserwatora, wysokość i strefa czasowa pochodzą z HA. Scena obsługuje daty lokalne, zmianę czasu, czas na żywo oraz tymczasowe scenariusze świtu, dnia, zmierzchu i nocy.
- Kierunki Słońca i Księżyca zależą od obserwatora. Księżyc korzysta ze skróconych szeregów Meeusa, poprawki topocentrycznej WGS84, fazy, odległości i geometrii jasnego brzegu.
- Refrakcja Księżyca uwzględnia temperaturę i ciśnienie szacowane z wysokości. Wysokość pozorna steruje widocznością. Nie modeluje anomalnej refrakcji ani spłaszczenia tarczy.
- Rozmiar kątowy Księżyca wynika z odległości od obserwatora. Skale tarcz 1×, 3×, 6× i 12× zmieniają się płynnie bez przesuwania środka. Powiększenie nie dodaje szczegółów do danych źródłowych.
- Osadzone mapy LROC i wysokości LOLA zapewniają kontrast powierzchni, librację optyczną, orientację bieguna, cieniowanie zboczy i przybliżone cienie dużych kraterów. Małe kratery ogranicza rozdzielczość mapy.
- Niebo zawiera 1637 gwiazd z HYG 4.1, z jasnością, barwą i pozycjami zależnymi od obserwatora, z uwzględnieniem precesji. Droga Mleczna jest analitycznym modelem wizualnym. Nazwy wybranych gwiazd są opcjonalne.
- Przybliżone rozpraszanie Rayleigha/Miego, absorpcja ozonu i masa sferycznej atmosfery kształtują dzień, zmierzch i noc. Nie jest to skalibrowany model wielokrotnego rozpraszania.
- Niskie chmury wolumetryczne, średnie altocumulus i wysokie cirrus mają odmienne kształty i ruch. Oświetlenie zależy od Słońca, z dodatkowym przybliżonym rozpraszaniem światła Księżyca.
- Dryf chmur korzysta z kierunku i prędkości wiatru HA, konwersji obsługiwanych jednostek oraz modelowanego ścinania między piętrami. Brak danych oznacza opisane wartości domyślne wizualizacji.
- Deszcz, ulewa, śnieg, deszcz ze śniegiem i grad wynikają ze stanu pogody. Poprawne opcjonalne czujniki natężenia opadów i widoczności mają pierwszeństwo przed atrybutami pogody, z konwersją jednostek. Widoczność wpływa na mgłę i kontrast terenu. Szacowane zamglenie jest odróżniane od pomiaru widoczności.
- Animowane burze mają automatyczne błyskawice. Pauza animacji i systemowe ograniczenie ruchu wyłączają błyski.
- Tęcza pierwotna i halo słoneczne lub księżycowe około 22° zależą od kierunku patrzenia i warunków sceny. Scenariusze chmur lodowych i deszczu ze słońcem są ustawieniami wizualnymi, a nie wykrytym pomiarem atmosfery.
- Proceduralny krajobraz obraca się z kamerą i zawiera warstwy wzgórz, drzewa oraz cieniowanie gruntu. Nocna poświata miejska jest regulowana i rozjaśnia podstawy chmur. Teren i osady nie odtwarzają map okolicy obserwatora.
- Kierunki z kompasu i ciągła regulacja azymutu mają płynne przejścia, również przez północ. Pole widzenia dostosowuje się do proporcji ekranu. Kamera i skala tarcz zachowują ustawienia między wybranymi zakładkami.
- Auto reaguje na czasy klatek i zaległe zadania GPU. Pozostawiono profile ręczne i tempo P30. Przywracanie kontekstu, obsługa ukrytej strony, ograniczenia ruchu i stała warstwa tła chronią ciągłość. 15 kl./s profilu P30 jest celem wymagającym pomiaru na sprzęcie.
- Shadery, mapy Księżyca i katalog gwiazd są lokalne. Nie wymagają CDN, telemetrii ani zewnętrznego serwisu danych nieba w czasie działania. Dane pochodne HYG zachowują atrybucję CC BY-SA 4.0 oddzielnie od kodu MIT.

### Integracja dashboardów

- Dodano Physical Sky WebGL obok zgodnego silnika Classic, z lokalnymi shaderami, katalogiem HYG i osadzonymi mapami Księżyca.
- Dodano geometrię Słońca i Księżyca względem obserwatora, orientację i rzeźbę tarczy, wielowarstwowe chmury, wiatr, opady, mgłę, optykę atmosferyczną i krajobraz.
- Dodano Auto, profil P30, przywracanie kontekstu i lokalne pomiary wydajności uruchamiane na żądanie.
- Dodano ustawienia PL/EN, oddzielne efekty kart Glass/Frosted i synchronizację przez konto HA.
- Dodano wybór całego dashboardu obejmujący przyszłe zakładki oraz zachowano wybór pojedynczych zakładek.
- Zachowano renderer, czas sceny i rodzica płótna między wybranymi zakładkami. Usunięto kolizję kopii przejścia ze starszym Classic.
- Zmieniono nazwę dashboardu ustawień na Dynamic Weather Background. Diagnostyka przejść, panel wydajności i techniczny pasek renderera wymagają `?dwb_debug=1`.
- Przygotowano moduł wejściowy i dwa moduły towarzyszące dla HACS/Marketplace. Zachowano zgodność kart Classic i zapisanych profili.

## 1.4.0 (2026-11-29)

- Dodano opcjonalną globalną obsługę gestów dotykowych z uwzględnieniem widocznych zakładek oraz ochroną przewijania pionowego i suwaków.
- Zwiększono czułość gestów i tolerancję ruchu po skosie, zachowując zwykłe dotknięcia.
- Zachowano ostatnią klatkę tła podczas ładowania następnego widoku, aby ograniczyć czarne mignięcia.
- Dopasowano rzeczywiste wymiary tekstu jednowierszowego w kopii starej strony, ograniczając zmianę wielkości czcionek.

## 1.3.4 (2026-11-29)

- Dodano globalne animacje zakładek: pełne przesuwanie kierunkowe i przenikanie z niezależnym czasem.
- Zachowano standardową nawigację HA i systemowe ograniczenie ruchu. Tymczasowa kopia starej strony może różnić się dla niektórych kart.

- Dodano odznaki wydania i licencji oraz zrzuty przykładowego pulpitu i edytora w obu językach.
- Zaktualizowano instrukcje ręcznej instalacji, migracji i konfiguracji.

## 1.1.0 (2026-11-21)

- Dodano tłumaczenia angielskie i polskie wybierane według języka profilu Home Assistant. Językiem zapasowym jest angielski.
- Dodano angielską wersję dokumentacji Markdown.

## 1.0.1 (2026-11-20)

- Ograniczono ponowne rysowanie tła przy aktualizacjach Home Assistant i w trybie bez animacji.
- Dodano ręcznie uruchamiany proces wydania z automatyczną aktualizacją wersji i dokumentacji.

## 1.0.0 — pierwsze stabilne wydanie (2026-11-18)

- Pierwsza stabilna wersja Dynamic Weather Background, zbudowana na kodzie sprawdzonym w Home Assistant.
- Pełny silnik animacji pogody, edytor wizualny, diagnostyka i efekty wyglądu kart.
- Dokumentacja konfiguracji, instalacji, migracji i przykład YAML.
- Manifest HACS / Marketplace i licencja MIT.
- Zmiana oznaczenia wersji wcześniejszego kodu rozwojowego na 1.0.0; bez zmian funkcjonalnych.

Wcześniejsze wersje (w tym wewnętrzna 1.7.1) były iteracjami rozwojowymi/alpha/beta i nie stanowią stabilnych wydań.
