# Changelog

## Unreleased

## 2.0.0 (2026-12-20)

- Added Physical Sky WebGL alongside the compatible Classic renderer, with offline shaders, HYG stars and embedded lunar maps.
- Added observer-based Sun/Moon geometry, lunar orientation and relief, layered clouds, wind, precipitation, fog, atmospheric optics and landscape.
- Added automatic quality, P30 pacing, context recovery and opt-in local performance measurements.
- Added PL/EN settings, separate Glass/Frosted card effects and HA account synchronization.
- Added entire-dashboard selection that includes future views, while retaining individual-view selection.
- Preserved background renderer, scene time and canvas parent across selected views. Fixed duplicate outgoing replicas shared with legacy Classic.
- Renamed the settings dashboard to Dynamic Weather Background. Transition instrumentation is opt-in with `?dwb_debug=1`.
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

## 2.0.0 (2026-12-20)

- Dodano Physical Sky WebGL obok zgodnego silnika Classic, z lokalnymi shaderami, katalogiem HYG i osadzonymi mapami Księżyca.
- Dodano geometrię Słońca i Księżyca względem obserwatora, orientację i rzeźbę tarczy, wielowarstwowe chmury, wiatr, opady, mgłę, optykę atmosferyczną i krajobraz.
- Dodano Auto, profil P30, przywracanie kontekstu i lokalne pomiary wydajności uruchamiane na żądanie.
- Dodano ustawienia PL/EN, oddzielne efekty kart Glass/Frosted i synchronizację przez konto HA.
- Dodano wybór całego dashboardu obejmujący przyszłe zakładki oraz zachowano wybór pojedynczych zakładek.
- Zachowano renderer, czas sceny i rodzica płótna między wybranymi zakładkami. Usunięto kolizję kopii przejścia ze starszym Classic.
- Zmieniono nazwę dashboardu ustawień na Dynamic Weather Background. Diagnostyka przejść wymaga `?dwb_debug=1`.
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
