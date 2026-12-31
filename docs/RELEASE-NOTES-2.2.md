# Dynamic Weather Background 2.2

Aktualne stabilne wydanie / Current stable release: [v2.2.2](https://github.com/elminpl/dynamic-weather-background/releases/tag/v2.2.2).

## Poprawka 2.2.2 / Patch 2.2.2

W zakładce Podgląd Home Assistant można schować panel sterowania przyciskiem „Ukryj ustawienia” i przywrócić go przez „Ustawienia”. Zwinięcie zachowuje kontrolki, płótno i animację. Obsługiwane są kliknięcia, dotyk oraz Enter/Spacja; przyciski mają etykiety PL/EN. Zmiana trafia do wtyczki HA, nie tylko samodzielnej strony demo.

Home Assistant Preview now has “Hide settings” / “Settings” controls. Collapsing keeps the selected values, canvas and animation. Supports pointer, touch and Enter/Space with PL/EN labels. This changes the HA plugin, in addition to the standalone showcase.

## Poprawka 2.2.1 / Patch 2.2.1

Naprawiono mobilny układ Ustawień: listy wyboru są pod etykietami na wąskim ekranie, a checkboxy i suwaki mieszczą się w karcie. Sprawdzono 28 wariantów PL/EN, 320–1280 px i tekst do 200%.

Fixed the mobile Settings layout: selectors stack below labels on narrow screens, and checkboxes/sliders fit inside the card. Checked 28 PL/EN variants, 320–1280 px and text up to 200%.

## Polski

- Physical Sky: wzgórza i łąki z lokalnymi materiałami fotograficznymi CC0, drzewami, zagajnikami, polanami, podszytem i trawą 3D. Zachowano porównanie z silnikiem Classic.
- Materiały uwzględniają sezon, półkulę, zmierzoną pokrywę śnieżną i deszcz. Uproszczone zwilżenie kory/liści i poprawiony połysk mokrego gruntu.
- Ruchome cienie chmur korzystają z tych samych pól co niebo; cienie koron łączą roślinność z gruntem. Zachowano jakość chmur high/Cinema.
- Auto korzysta z czasu GPU, gdy jest dostępny, oraz klatek/fence; rozróżnia przeciążenie GPU i zakłócenia UI. Dodano rozgrzewkę, stabilniejszy awans i blokady szybkiego obniżania. Na dotyku startuje Medium i może awansować do High/30; profil P30 pozostaje osobny.
- Optymalizacja selekcji i obliczeń roślin ogranicza niewidoczną pracę bez usuwania widocznej populacji. Bezstratne pakowanie GLSL utrzymuje wszystkie cztery moduły w limicie HA.
- Wycofano wariant górski. Stare ustawienie mountains działa jak hills. Azymut, wybór dashboardów, profile konta, kreator PL/EN i ustawienia wyglądu kart pozostają dostępne.
- Pakiet instalacyjny obejmuje cztery pliki JS w jednym katalogu; rejestruje się wyłącznie dynamic-weather-background.js. Przy aktualizacji ręcznej trzeba zastąpić wszystkie cztery pliki.
- Samodzielna strona pokazowa: domyślne Auto, losowanie pogody/godziny, przejścia 6 s i czytelne etykiety FPS. Te kontrolki nie są automatycznie włączane w dashboardach HA.
- Testy obejmują instalację pakietu, stan sezonu/pokrywy, WebGL1/2, cienie, geometrię, zasłanianie, obrót 360°, przerwane przejścia i kontrolowane scenariusze Auto. Programowy WebGL nie zastępuje testu płynności/nagrzewania na docelowym urządzeniu.

## English

- Physical Sky: hills and meadows with local CC0 photographic ground materials, 3D trees, groves, clearings, shrubs and grass. Classic remains available.
- Materials respond to season, hemisphere, measured ground snow and rain. Added approximate plant wetting and corrected wet-ground reflections.
- Moving cloud shadows share the sky's density fields; canopy shadows connect plants to the ground. High/Cinema cloud detail is preserved.
- Auto uses GPU timing when available and frame/fence measurements otherwise, distinguishing GPU overload from UI disruption. Added warm-up, steadier promotion and downgrade cooldowns. Touch devices start at Medium and may reach High/30; P30 remains a separate profile.
- Conservative plant selection and cached calculations avoid invisible work while retaining visible populations. Lossless GLSL packing keeps all four modules within HA's size limit.
- Removed mountains. Existing mountains settings use hills. Azimuth, dashboard selection, account profiles, PL/EN onboarding and separate card-appearance settings remain available.
- Installation now includes four JavaScript files in one directory. Register only dynamic-weather-background.js; manual upgrades must replace all four files.
- Standalone showcase: Auto by default, random weather/time, six-second transitions and readable FPS labels. These showcase controls are not automatically enabled on HA dashboards.
- Validation covers package installation, season/snow state, WebGL1/2, shadows, geometry, occlusion, 360-degree views, interrupted transitions and controlled Auto scenarios. Software WebGL does not replace smoothness and thermal testing on the target device.

## Aktualizacja / Upgrade

W HACS pobierz aktualizację po opublikowaniu wydania i wykonaj pełne odświeżenie przeglądarek. W instalacji ręcznej skopiuj razem: `dynamic-weather-background.js`, `dwb-settings.js`, `dwb-physical-sky.js`, `dwb-plants.js`. Zachowaj jeden zasób modułu wskazujący plik wejściowy. Przed aktualizacją zachowaj poprzedni komplet plików i konfigurację. Nie usuwaj profili ani dashboardów.

After publication, update through HACS and fully refresh each browser. For manual installation replace all four files together and retain a single entry resource. Back up the previous files and configuration; keep existing profiles and dashboards.

Wydanie zachowuje pochodzenie WebGL z [Cielo Weather Card](https://github.com/fabioscarparo/cielo-weather-card) Fabio Scarparo (MIT); inspirację modeli i atrybucję materiałów opisano w repozytorium. Krajobraz jest wizualizacją proceduralną, nie mapą otoczenia HA.
