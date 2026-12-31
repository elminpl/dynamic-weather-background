# Changelog

## Unreleased

## 2.2.2 (2026-12-31)

- Home Assistant Preview: collapse the control panel with “Hide settings” and reopen with “Settings”. The scene keeps running and selected values are retained. PL/EN labels and keyboard support.

- Standalone showcase: collapse Settings and sample cards to view the full background; reopen without changing controls or restarting the animation.

- Updated the PL/EN project overview, installation and showcase descriptions for 2.2.1; separated historical work from the current scope and remaining validation. Replaced homepage screenshots with nine current renderer, setup and PL/EN desktop/mobile Settings captures. No runtime changes.

## 2.2.1 (2026-12-26)

- Fixed overflowing Settings controls on phones. Selectors stack below labels on narrow screens; checkboxes and appearance sliders fit inside the card, including long entity names and enlarged text.
- Preserved conditional field visibility and existing configuration values. Added 28 PL/EN layout checks for Settings and the card editor at 320–1280 px and text up to 200%.

## 2.2.0 (2026-12-26)

- Physical Sky: hills and meadows with local CC0 photographic ground materials, 3D trees, groves, clearings, shrubs and grass. Classic remains available.
- Materials respond to season, hemisphere, measured ground snow and rain. Added approximate plant wetting and corrected wet-ground reflections.
- Moving cloud shadows share the sky's density fields; canopy shadows connect plants to the ground. High/Cinema cloud detail is preserved.
- Auto uses GPU timing when available and frame/fence measurements otherwise, distinguishing GPU overload from UI disruption. Added warm-up, steadier promotion and downgrade cooldowns. Touch devices start at Medium and may reach High/30; P30 remains a separate profile.
- Conservative plant selection and cached calculations avoid invisible work while retaining visible populations. Lossless GLSL packing keeps all four modules within HA's size limit.
- Removed mountains. Existing mountains settings use hills. Azimuth, dashboard selection, account profiles, PL/EN onboarding and separate card-appearance settings remain available.
- Installation now includes four JavaScript files in one directory. Register only dynamic-weather-background.js; manual upgrades must replace all four files.
- Standalone showcase: Auto by default, random weather/time, six-second transitions and readable FPS labels. These showcase controls are not automatically enabled on HA dashboards.
- Validation covers package installation, season/snow state, WebGL1/2, shadows, geometry, occlusion, 360-degree views, interrupted transitions and controlled Auto scenarios. Software WebGL does not replace smoothness and thermal testing on the target device.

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

## 2.2.2 (2026-12-31)

- Podgląd w Home Assistant: „Ukryj ustawienia” zwija panel, a „Ustawienia” otwiera go ponownie. Scena działa dalej i zachowuje wybrane wartości. Etykiety PL/EN i obsługa klawiaturą.

- Samodzielny podgląd: zwijanie Ustawień i przykładowych kart odsłania całe tło; ponowne otwarcie zachowuje kontrolki i ciągłość animacji.

- Uaktualniono opisy projektu PL/EN, instalacji i podglądu do 2.2.1; oddzielono historię prac od obecnego zakresu i dalszej walidacji. Zastąpiono zrzuty głównej strony dziewięcioma aktualnymi kadrami rendererów, kreatora i Ustawień PL/EN na komputerze/telefonie. Bez zmian działania programu.

## 2.2.1 (2026-12-26)

- Naprawiono wychodzenie kontrolek Ustawień poza kartę na telefonach. Na wąskim ekranie listy wyboru są pod etykietami, a checkboxy i suwaki wyglądu mieszczą się w karcie, także przy długich nazwach encji i powiększonym tekście.
- Zachowano warunkowe ukrywanie pól i istniejące wartości konfiguracji. Dodano 28 testów układu PL/EN dla Ustawień i edytora karty: 320–1280 px oraz tekst do 200%.

## 2.2.0 (2026-12-26)

- Physical Sky: wzgórza i łąki z lokalnymi materiałami fotograficznymi CC0, drzewami, zagajnikami, polanami, podszytem i trawą 3D. Zachowano porównanie z silnikiem Classic.
- Materiały uwzględniają sezon, półkulę, zmierzoną pokrywę śnieżną i deszcz. Uproszczone zwilżenie kory/liści i poprawiony połysk mokrego gruntu.
- Ruchome cienie chmur korzystają z tych samych pól co niebo; cienie koron łączą roślinność z gruntem. Zachowano jakość chmur high/Cinema.
- Auto korzysta z czasu GPU, gdy jest dostępny, oraz klatek/fence; rozróżnia przeciążenie GPU i zakłócenia UI. Dodano rozgrzewkę, stabilniejszy awans i blokady szybkiego obniżania. Na dotyku startuje Medium i może awansować do High/30; profil P30 pozostaje osobny.
- Optymalizacja selekcji i obliczeń roślin ogranicza niewidoczną pracę bez usuwania widocznej populacji. Bezstratne pakowanie GLSL utrzymuje wszystkie cztery moduły w limicie HA.
- Wycofano wariant górski. Stare ustawienie mountains działa jak hills. Azymut, wybór dashboardów, profile konta, kreator PL/EN i ustawienia wyglądu kart pozostają dostępne.
- Pakiet instalacyjny obejmuje cztery pliki JS w jednym katalogu; rejestruje się wyłącznie dynamic-weather-background.js. Przy aktualizacji ręcznej trzeba zastąpić wszystkie cztery pliki.
- Samodzielna strona pokazowa: domyślne Auto, losowanie pogody/godziny, przejścia 6 s i czytelne etykiety FPS. Te kontrolki nie są automatycznie włączane w dashboardach HA.
- Testy obejmują instalację pakietu, stan sezonu/pokrywy, WebGL1/2, cienie, geometrię, zasłanianie, obrót 360°, przerwane przejścia i kontrolowane scenariusze Auto. Programowy WebGL nie zastępuje testu płynności/nagrzewania na docelowym urządzeniu.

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
