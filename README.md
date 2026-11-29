# Dynamic Weather Background

Animated backgrounds for **Home Assistant Lovelace** views based on the current weather, cloud cover, and sun position.

[![Latest release](https://img.shields.io/github/v/release/elminpl/dynamic-weather-background?label=latest%20release)](https://github.com/elminpl/dynamic-weather-background/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**Source version:** 1.4.0 · **Interface languages:** English and Polish · **License:** MIT · **Dependencies:** none.

[Przejdź do wersji polskiej](#dynamic-weather-background-1)

> Version 1.0.0 is the project baseline, based on a working inline Lovelace resource.

## Features

- Each background applies to the view containing the card.
- Day, night, dawn, and dusk scenes based on `sun.sun`.
- Clouds, rain, snow, hail, fog, and thunderstorms from a `weather.*` entity. The `windy` and `windy-variant` states affect default cloud cover.
- Two animated cloud layers with adjustable speed and opacity.
- Card appearance effects: **none, glass, frosted, soft**.
- Performance modes (**high / balanced / battery**) and animation modes (**auto / reduced / off**).
- Visual editor, temporary weather preview, and live diagnostics.
- The controller card is hidden outside edit mode by default (`hide_card: true`).

## Dashboard transitions

Optional full-width directional slide and fade between tabs, including tabs without a weather card. Enable the global controller on one card per dashboard. See [configuration](docs/CONFIGURATION.md). The outgoing page is a temporary inert visual replica; some custom cards may not render identically during the transition. Normal HA navigation is not cancelled. Optional touchscreen swipes switch to adjacent visible tabs while preserving vertical scrolling. Enable `view_swipe: true` on the global controller. Transition snapshots retain the previous weather frame while the destination loads and match measured single-line text bounds.

## Screenshots

Dynamic Weather Background 1.1.0 running on a demo dashboard with sample data.

| Partly cloudy day | Rainy night |
| --- | --- |
| ![Partly cloudy day on the demo dashboard](docs/screenshots/day.png) | ![Rainy night on the demo dashboard](docs/screenshots/night.png) |

### Settings editor

![Card settings with animation, performance, and live diagnostics](docs/screenshots/settings.png)

## Install through Marketplace or HACS

1. Open **Marketplace** (**HACS** on older installations) and choose **⋮ → Custom repositories**.
2. Paste `https://github.com/elminpl/dynamic-weather-background`, select **Dashboard** (**Lovelace** or **Plugin** in older HACS versions), and add the repository.
3. Download **Dynamic Weather Background** from the catalog. Reload the browser page if needed.
4. Add **Dynamic Weather Background** to the chosen view through the card picker or YAML editor.
5. Select an existing `weather.*` entity and `sun.sun`.

Use one instance per view. If an inline version is already installed, follow the [migration guide](docs/MIGRATION.md) before adding another resource.

### Manual installation

Download `dynamic-weather-background.js` from **Assets** in the [latest release](https://github.com/elminpl/dynamic-weather-background/releases/latest) and copy it to `/config/www/dynamic-weather-background.js`. Add `/local/dynamic-weather-background.js` to your dashboard resources as a JavaScript module and reload the page. If you installed through Marketplace or HACS, use the resource it registers. For a manual update, replace the JavaScript file and change the version query string in the resource URL (for example, `/local/dynamic-weather-background.js?v=1.1.0`) to refresh cached copies.

### Minimal card

```yaml
type: custom:dynamic-weather-background
entity: weather.your_weather
sun_entity: sun.sun
hide_card: true
```

Replace `weather.your_weather` with your Home Assistant entity ID. Other options use their defaults.

## Documentation

- [Configuration reference](docs/CONFIGURATION.md)
- [Migrating from an inline resource](docs/MIGRATION.md)
- [Example configuration](examples/lovelace.yaml)
- [Changelog](CHANGELOG.md)

## Interface language

The card follows the language selected in your Home Assistant profile. English and Polish are supported. Other languages fall back to English. To add a language, add a dictionary to `TRANSLATIONS` in `dist/dynamic-weather-background.js`. Keep the keys and placeholders from the English dictionary. Missing translations fall back to English.

## How it works

The card reads existing Home Assistant entities. Weather update frequency depends on your weather integration. Animation runs locally in the browser. In `auto` mode, the system’s reduced-motion preference disables animation.

## Development and issue reporting

Use [GitHub Issues](https://github.com/elminpl/dynamic-weather-background/issues). Include your Home Assistant and card versions, browser, `animation` and `performance` settings, and a description of the problem. Keep tokens and private instance data out of reports.

## Releases

Add English notes under **Unreleased** and Polish notes under **Niewydane** in the [changelog](CHANGELOG.md). Before each release, review all Markdown files in English and Polish. Update the feature and installation descriptions, configuration options and defaults, migration steps, and screenshots where the release changes them. Run the **Wydanie wtyczki** workflow from `main` after that review. Choose `patch` for fixes, `minor` for backwards-compatible features, or `major` for breaking changes. The workflow updates the module version and the version labels in both languages in the README, configuration reference, and migration guide, moves the changelog entries under the new version, and publishes a tag and release with the JavaScript file.

## License

MIT. See [LICENSE](LICENSE).

---

# Dynamic Weather Background

Dynamiczne, animowane tło widoku **Home Assistant Lovelace**, reagujące na aktualną pogodę, zachmurzenie i położenie Słońca.

**Wersja źródłowa:** 1.4.0 · **Języki interfejsu:** angielski i polski · **Licencja:** MIT · **Zależności:** brak.

> Wersja 1.0.0 to punkt wyjścia projektu, odtworzony z działającego zasobu Lovelace Home Assistant.

## Możliwości

- Tło działa w widoku, w którym umieszczono kartę.
- Sceny dnia, nocy, świtu i zmierzchu na podstawie `sun.sun`.
- Reakcja na encję `weather.*`: chmury, deszcz, śnieg, grad, mgła i burze. Stany `windy` i `windy-variant` wpływają na domyślne zachmurzenie.
- Dwuwarstwowe animowane chmury i regulacja ich szybkości oraz widoczności.
- Efekty wyglądu innych kart: **none, glass, frosted, soft**.
- Ustawienia jakości (**high / balanced / battery**) i animacji (**auto / reduced / off**).
- Interaktywny edytor wizualny, symulacja pogody i panel diagnostyczny.
- Domyślnie ukryta karta sterująca (`hide_card: true`), widoczna podczas edycji.

## Zrzuty ekranu

Dynamic Weather Background 1.1.0 na przykładowym pulpicie z danymi demonstracyjnymi.

| Częściowe zachmurzenie w dzień | Deszczowa noc |
| --- | --- |
| ![Częściowe zachmurzenie w dzień na przykładowym pulpicie](docs/screenshots/day-pl.png) | ![Deszczowa noc na przykładowym pulpicie](docs/screenshots/night-pl.png) |

### Edytor ustawień

![Ustawienia karty z opcjami animacji, wydajności i diagnostyką na żywo](docs/screenshots/settings-pl.png)

## Instalacja przez Marketplace / HACS

1. Otwórz **Marketplace** (w starszych instalacjach **HACS**) i wybierz **⋮ → Własne repozytoria** (*Custom repositories*).
2. Wklej `https://github.com/elminpl/dynamic-weather-background`, wybierz kategorię **Dashboard** (w starszym HACS **Lovelace** lub **Plugin**) i dodaj repozytorium.
3. Otwórz **Dynamic Weather Background** w katalogu i pobierz wtyczkę. W razie potrzeby przeładuj stronę przeglądarki.
4. Dodaj nową kartę do wybranego widoku i wybierz **Dynamic Weather Background** lub użyj edytora YAML.
5. Wskaż istniejącą encję `weather.*` i `sun.sun`.

Nie dodawaj jednocześnie dwóch instancji tej karty w tym samym widoku. Jeżeli w HA masz już starszy zasób inline, zapoznaj się z [instrukcją migracji](docs/MIGRATION.md) **przed** instalacją kolejnej kopii.

### Ręczna instalacja

Pobierz `dynamic-weather-background.js` z sekcji **Assets** w [najnowszym wydaniu](https://github.com/elminpl/dynamic-weather-background/releases/latest) i skopiuj go do `/config/www/dynamic-weather-background.js`. W zasobach dashboardu dodaj moduł JavaScript o URL `/local/dynamic-weather-background.js` i odśwież stronę. Przy instalacji przez Marketplace lub HACS skorzystaj z zasobu zarejestrowanego przez ten katalog. Przy ręcznej aktualizacji zastąp plik JavaScript i zmień parametr wersji w adresie zasobu (np. `/local/dynamic-weather-background.js?v=1.1.0`), aby przeglądarka wczytała nową kopię.

### Minimalna karta

```yaml
type: custom:dynamic-weather-background
entity: weather.twoja_pogoda
sun_entity: sun.sun
hide_card: true
```

Zamień `weather.twoja_pogoda` na rzeczywiste `entity_id` z Home Assistant. Pozostałe opcje mają wartości domyślne.

## Dokumentacja

- [Wszystkie parametry](docs/CONFIGURATION.md)
- [Migracja z zasobu inline](docs/MIGRATION.md)
- [Przykład konfiguracji](examples/lovelace.yaml)
- [Historia zmian](CHANGELOG.md)

## Język interfejsu

Wtyczka używa języka ustawionego w profilu Home Assistant. Obsługuje angielski i polski, a dla pozostałych języków wyświetla angielski. Aby dodać kolejny język, dodaj słownik do `TRANSLATIONS` w pliku `dist/dynamic-weather-background.js`, zachowując klucze i parametry z angielskiego słownika. Brakujące tłumaczenia są pobierane z wersji angielskiej.

## Zasady działania

Wtyczka odczytuje istniejące encje Home Assistant — **nie odpytuje zewnętrznego serwisu pogody**. Częstotliwość aktualizacji informacji pogodowych zależy od zainstalowanej integracji pogodowej. Animacja działa lokalnie w przeglądarce. W trybie `auto` systemowa preferencja ograniczenia ruchu wyłącza animację.

## Rozwój i zgłoszenia

Zgłoszenia błędów: [GitHub Issues](https://github.com/elminpl/dynamic-weather-background/issues). Przy zgłoszeniu podaj wersję Home Assistant, wersję wtyczki, przeglądarkę, ustawienia `animation` i `performance` oraz opis problemu. Nie dołączaj tokenów ani prywatnych danych instancji.

## Wydania

Zmiany dopisujemy po angielsku w sekcji **Unreleased** i po polsku w sekcji **Niewydane** w [historii zmian](CHANGELOG.md). Przed każdym wydaniem przejrzyj wszystkie pliki Markdown po angielsku i po polsku. Zaktualizuj opis funkcji i instalacji, opcje i wartości domyślne, kroki migracji oraz zrzuty ekranu, jeśli wydanie ich dotyczy. Na GitHubie workflow **Wydanie wtyczki** uruchamia się ręcznie z gałęzi `main`. Wybierz `patch` dla poprawek, `minor` dla zgodnych wstecz nowych funkcji albo `major` dla zmian niezgodnych wstecz. Workflow aktualizuje numer wersji w module oraz w obu wersjach językowych README, opisu konfiguracji i instrukcji migracji, przenosi wpisy do nowej sekcji w changelogu oraz publikuje tag i wydanie z plikiem JavaScript.

## Licencja

MIT — zobacz [LICENSE](LICENSE).

## Globalne animacje zakładek

Włącz globalny kontroler przejść na jednej karcie w dashboardzie. Efekty działają także na zakładkach bez karty pogodowej. Dostępne są przesuwanie, przenikanie i oba efekty jednocześnie, z niezależnym czasem. Kopia wizualna starej strony może różnić się od oryginału dla niektórych kart. Opcja `view_swipe: true` na globalnym kontrolerze umożliwia przełączanie zakładek gestem palca, z zachowaniem przewijania pionowego. Poprawiono ciągłość tła i odwzorowanie tekstu podczas animacji. Szczegóły: [konfiguracja](docs/CONFIGURATION.md).
