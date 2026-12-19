# Changelog

## Unreleased

- Stała warstwa tła również na dashboardach objętych profilem, w tym DOM. Płótno zachowuje rodzica i ustawienia sceny podczas przejść.

- Przejścia na wszystkich dashboardach. Globalny moduł Classic nie tworzy zbędnej kopii bez konfiguracji animacji, także przy profilu WebGL w DOM.

- Weather Lab. Usunięto kolizję kopii przejścia ze starszym globalnym modułem Classic.
- Weather Lab. Płótno poza kontenerem przebudowywanych widoków oraz diagnostyka widoczności przez całe przejście.
- Weather Lab. Naprawiono zasłanianie stałego płótna przez natywne tło HA. Dodano test widoczności pikseli i przywracanie stylów warstw.
- Weather Lab. Stała warstwa płótna poza hui-view, bez przenoszenia między zakładkami.
- Weather Lab. Zachowanie bufora obrazu WebGL podczas przenoszenia płótna.
- Weather Lab. Płótno pozostaje w dokumencie podczas wymiany zakładek.
- Weather Lab. Zachowanie ustawień sceny i kamery między zakładkami tego samego silnika.
- Weather Lab. Trzy zakładki Physical Sky z kartami HA i diagnostyką ponownego użycia WebGL.
- Weather Lab. Przeniesienie ruchu na nową sekcję po ukryciu starej przez CSS i większe krycie kart w trakcie przesuwania.
- Weather Lab. Wybór widoku według adresu i indeksu, pasywne pomiary kart na DOM, dwie warstwy chmur Classic oraz migracja z osobnego Cielo do Physical Sky.
- Weather Lab. Lokalna diagnostyka przejść z kopiowaniem raportu, łagodniejszy teren Physical Sky i nieregularne wzgórza Classic.
- Weather Lab. Trwające przesunięcie przechodzi na nowy układ po opóźnionej wymianie zawartości zakładki.
- Weather Lab. Przywrócono ruch o szerokość widoku przez 800 ms i liniowe przenikanie przez 1300 ms z Classic.
- Weather Lab. Auto uwzględnia P95 i pominięcia GPU. Classic i WebGL przenikają się po pierwszej klatce. Światła w dolinach są drobniejsze i mniej jednolite.
Weather Lab mierzy płynność sceny w Classic i WebGL. Przejście między zakładkami obejmuje znikającą treść i widok docelowy.
Weather Lab obsługuje gesty poziome i animowane przejścia między zakładkami. Classic i WebGL zachowują czas animacji i powierzchnie renderowania przy zmianie widoku.
Weather Lab synchronizuje profil i wybór zakładek przez konto HA. Desktopowe Auto utrzymuje wyższy budżet obrazu, a rozmiar opadów uwzględnia wysokość ekranu.
Weather Lab udostępnia edytor PL/EN, profil zakładek w przeglądarce, oddzielne ustawienia wyglądu kart Glass/Frosted i wybór Classic lub WebGL. Classic w laboratorium ma nowe światło i warstwy terenu.
Weather Lab domyślnie dobiera jakość automatycznie. Profil P30 ogranicza tempo do 15 kl./s. Panel pokazuje rozmiar bufora i tempo renderowania.
Physical Sky pokazuje tęczę, halo słoneczne i księżycowe, nocną poświatę i bardziej szczegółowy teren. W Weather Lab dodano scenariusze „Deszcz ze słońcem” i „Chmury lodowe”.
Physical Sky reaguje na widoczność i natężenie opadów z HA, pokazuje zamglenie przy gruncie i rozjaśnia chmury światłem Księżyca. Błyskawice działają automatycznie podczas animowanej burzy.
Physical Sky uwzględnia wiatr z HA, obraca panoramę 360° i pokazuje opcjonalne błyskawice w obu wariantach burzy.
Moduł Weather Lab zajmuje o 20 107 B mniej dzięki bezstratnej kompresji shaderów Physical Sky. Wymaga obsługi DecompressionStream w przeglądarce.
Physical Sky renderuje ławice altocumulus i smugi cirrus nad niskimi chmurami. Każde piętro porusza się inaczej.
Physical Sky płynnie zmienia kierunek i skalę tarcz do 12×. Przywrócono krajobraz, poprawiono oświetlenie chmur i uproszczono panel kamery.
Weather Lab udostępnia ręczną kamerę Physical Sky, siatkę azymutu i wysokości oraz nazwy wybranych gwiazd.
Physical Sky wyświetla 1637 gwiazd z HYG 4.1 i model Drogi Mlecznej zależny od miejsca i czasu obserwacji.
Physical Sky wykorzystuje wysokości LOLA do cieniowania zboczy i wyznaczania cieni dużych kraterów.
Physical Sky korzysta z lokalnej mapy LROC i uwzględnia librację optyczną oraz obrót tarczy względem obserwatora.
Physical Sky pokazuje wysokość pozorną Księżyca i średnicę kątową. Skala tarcz 1×, 3× lub 6× jest wspólna dla Słońca i Księżyca.
Physical Sky oblicza położenie Księżyca względem obserwatora. Panel pokazuje azymut, wysokość geometryczną i odległość od środka Ziemi.
Weather Lab zachowuje datę przy zmianie pory dnia i uwzględnia zmianę czasu w strefie HA.
Eksperyment Physical Sky — odtwarzalny build z fragmentów JS/GLSL, testy WebGL i korekta rozpraszania Rayleigha oraz zmierzchu.
Wydzielono panel laboratorium. Poprawiono przybliżenie masy optycznej przy horyzoncie i dodano test z całkowaniem referencyjnym.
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
