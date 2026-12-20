# Dynamic Weather Background 2.0

Opis funkcji i ograniczeń wydania 2.0.

[Galeria zrzutów PL/EN](../README.md#screenshots--zrzuty-ekranu).

## Początki wersji WebGL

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

### Integracja z HA

Classic i Physical Sky są dostępne do wyboru. Edytor PL/EN rozdziela pogodę od efektów Glass/Frosted. Profil konta HA synchronizuje ustawienia i wybór zakładek. Reguła całego dashboardu obejmuje też przyszłe zakładki. Stała warstwa renderowania zachowuje płótno, kontekst i czas animacji. Gesty i animacje treści działają niezależnie od rysowania nieba. Zachowano zgodność wcześniejszych kart Classic i kluczy profilu.

Diagnostyka przejść, test wydajności i techniczny pasek statusu są wyłączone w zwykłym interfejsie. Wymagają otwarcia strony z `?dwb_debug=1` i przeładowania. Błędy trybu awaryjnego nadal są pokazywane.

### Stan publikacji

Build i test instalacji HACS przez jeden zasób są zautomatyzowane. Pakiet zawiera trzy lokalne moduły JS. Wyniki testów SwiftShadera nie zastępują sprzętowych pomiarów telefonu i P30. Wydanie v2.0.0 opublikowano po przeglądzie PR i zgodzie na publikację. Instalację przez Marketplace zweryfikowano na rzeczywistym HA, w tym sumy trzech plików i pojedynczy zasób wejściowy. Ocena widoku po odświeżeniu, sprzętowych FPS i synchronizacji na dwóch urządzeniach HA pozostaje częścią testów na urządzeniach. Przyjęcie do domyślnego katalogu HACS wymaga osobnego zgłoszenia i akceptacji.

Pełne ograniczenia modelu opisano w [PHYSICAL-SKY.md](PHYSICAL-SKY.md), a źródła i licencje danych w [atrybucji zasobów](../experimental/assets/README.md).

---

# English release description

## Origins of the WebGL renderer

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
