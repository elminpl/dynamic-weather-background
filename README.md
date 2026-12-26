# Dynamic Weather Background

Animated weather backgrounds for Home Assistant dashboards. Choose **Physical Sky WebGL** or **Classic**, configure card appearance separately, and synchronize settings through your HA account.

[![Latest release](https://img.shields.io/github/v/release/elminpl/dynamic-weather-background)](https://github.com/elminpl/dynamic-weather-background/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**Source version:** 2.2.1 · **Interface languages:** English and Polish · **License:** MIT.

Version 2.2 adds detailed hills and meadows, 3D vegetation, ground and canopy shadows, and more stable Auto quality. PL/EN setup, Classic and synchronized dashboard profiles remain available. See [2.2 release notes](docs/RELEASE-NOTES-2.2.md).

## Origins of the WebGL renderer

Work on the WebGL version started from [Cielo Weather Card](https://github.com/fabioscarparo/cielo-weather-card) by **Fabio Scarparo**, distributed under the **MIT license**. Cielo provided the starting rendering modules. Physical Sky was then developed in this repository with the astronomical, atmospheric, weather and HA integration features described below. The original Cielo engine is no longer a separate selectable renderer. The original copyright and MIT notices are retained in the distributed code. This project is independently maintained.

## Installation

In HACS / Marketplace add `https://github.com/elminpl/dynamic-weather-background` as a custom **Dashboard** repository. Download Dynamic Weather Background and reload the browser. HACS downloads all required JavaScript files from the release. Register only `dynamic-weather-background.js` as a module.

For manual installation, copy **all files** from `dist` or the release assets into the same directory under `/config/www/dynamic-weather-background/`.

- `dynamic-weather-background.js` — entry module and legacy Classic compatibility
- `dwb-settings.js` — settings, profiles, Classic and transitions
- `dwb-physical-sky.js` — Physical Sky renderer
- `dwb-plants.js` — Physical Sky ground materials, shadows and 3D vegetation

**Package 2.2:** copy all four local modules from `dist/`. The plant module loads through the entry module; do not register it as another entry resource.

Add `/local/dynamic-weather-background/dynamic-weather-background.js?v=2.2.1` as a JavaScript module resource. Companion modules load from that same directory. Remove previous inline copies before installing the file package, following [migration](docs/MIGRATION.md).

## First-run setup

After installation, **open any Home Assistant dashboard and refresh the browser**. Sign in as an administrator. The setup wizard appears automatically on a new installation.

1. Select your weather entity and Physical Sky or Classic.
2. Click **Create and open**. The wizard adds **Dynamic Weather Background** to the sidebar with Settings and Preview views.
3. In Settings, select the dashboards where the background should run and save.

An existing settings dashboard is reused on reinstallation. The wizard can also be opened from **Settings → Setup wizard**, or by adding **Dynamic Weather Background · Setup / Instalacja** through the card picker. Creating a dashboard always requires your click. Other dashboards are preserved.

| Setup in English | Kreator po polsku |
| --- | --- |
| ![Setup wizard EN](docs/screenshots/v2-setup-en.png) | ![Kreator instalacji PL](docs/screenshots/v2-setup-pl.png) |

### Manual configuration (optional)

Add the **Dynamic Weather Background · Classic / WebGL** card using the card picker or YAML.

```yaml
type: custom:dwb-cielo-lab
entity: weather.your_weather
engine: physical
background: true
hide_controls: true
```

Create a settings view with this card.

```yaml
type: custom:dwb-lab-settings
entity: weather.your_weather
```

Select **Entire dashboard — including future views** to enable the background on existing and new views, or select individual views. Save to Home Assistant. The profile follows the signed-in HA user across devices. A settings view is excluded from automatic background injection. Existing `custom:dynamic-weather-background` cards retain their Classic behavior.

Physical Sky offers observer-based Sun/Moon positions, lunar relief, stars, layered clouds, precipitation, fog and atmospheric optics. Terrain and city light are procedural approximations. Auto adapts quality to measured frame timing, P30 targets 15 FPS. Hardware performance requires testing on the target device. Glass/Frosted effects are configured independently of the weather renderer.

Transition and performance diagnostics, including the technical renderer status, are disabled by default. Open a dashboard with `?dwb_debug=1` and reload to enable local diagnostics. Reports are never sent automatically. [Testing instructions](docs/TESTING.md) distinguish browser emulation from hardware results.

## Screenshots / Zrzuty ekranu

Actual 2.0 rendering and settings captured locally with sample data in Chromium (SwiftShader). The demonstration header and weather card are example page content, not a screenshot of a private HA instance.

Rzeczywisty renderer i ustawienia 2.0, lokalny podgląd z przykładowymi danymi w Chromium (SwiftShader). Nagłówek i karta pogody są treścią strony demonstracyjnej. Zrzuty nie pochodzą z prywatnej instancji HA.

| Physical Sky — day / dzień | Physical Sky — night / noc |
| --- | --- |
| ![Physical Sky day](docs/screenshots/v2-physical-day.png) | ![Physical Sky night](docs/screenshots/v2-physical-night.png) |

![Classic day / dzień](docs/screenshots/v2-classic-day.png)

| English settings | Ustawienia po polsku |
| --- | --- |
| ![English settings](docs/screenshots/v2-settings-en.png) | ![Ustawienia PL](docs/screenshots/v2-settings-pl.png) |

## Documentation and development

- [Setup wizard in 2.1](docs/RELEASE-NOTES-2.1.md)
- [Detailed 2.0 release notes](docs/RELEASE-NOTES-2.0.md)
- [2.0 release preparation and verification](docs/RELEASE-2.0.md)
- [Configuration](docs/CONFIGURATION.md) and [migration](docs/MIGRATION.md)
- [Physical Sky model and limitations](docs/PHYSICAL-SKY.md)
- [Changelog](CHANGELOG.md) and [asset attribution](experimental/assets/README.md)

Build using `python3 scripts/build-sky.py`, verify using `python3 scripts/build-sky.py --check` and `python3 scripts/test-release-package.py`. No runtime CDN, telemetry or external data downloads are used. MIT notices from Fabio Scarparo and all asset attribution remain in the distribution. The release workflow publishes the modules only from `main`.

---

# Dynamic Weather Background — po polsku

Animowane tło pogody dla dashboardów Home Assistant. Do wyboru **Physical Sky WebGL** i **Classic**, oddzielne efekty wyglądu kart oraz synchronizacja ustawień przez konto HA.

**Wersja źródłowa:** 2.2.1 · **Języki interfejsu:** polski i angielski · **Licencja:** MIT.

Wersja 2.2 dodaje szczegółowe wzgórza i łąki, roślinność 3D, cienie i stabilniejsze Auto. Kreator PL/EN, Classic i synchronizowane profile pozostają dostępne. Szczegóły: [opis wydania 2.2](docs/RELEASE-NOTES-2.2.md).

## Początki wersji WebGL

Punktem wyjścia do prac nad wersją WebGL był [Cielo Weather Card](https://github.com/fabioscarparo/cielo-weather-card) autorstwa **Fabio Scarparo**, udostępniony na licencji **MIT**. Z Cielo pochodzą początkowe moduły renderowania. W tym repozytorium rozwinięto na tej podstawie Physical Sky oraz opisane niżej obliczenia astronomiczne, atmosferę, pogodę i integrację z HA. Oryginalny Cielo nie jest już osobnym silnikiem do wyboru. W dystrybuowanym kodzie zachowano oryginalny copyright i treść licencji MIT. Projekt jest rozwijany niezależnie.

## Instalacja i ustawienia

W HACS / Marketplace dodaj `https://github.com/elminpl/dynamic-weather-background` jako własne repozytorium kategorii **Dashboard**. Pobierz Dynamic Weather Background i odśwież przeglądarkę. HACS pobiera cztery pliki JS z wydania. Jedynym rejestrowanym zasobem jest `dynamic-weather-background.js`.

Przy instalacji ręcznej skopiuj **wszystkie cztery pliki** z `dist` lub załączników wydania do `/config/www/dynamic-weather-background/`. Zarejestruj moduł `/local/dynamic-weather-background/dynamic-weather-background.js?v=2.2.1`. Trzy moduły towarzyszące są ładowane z tego samego katalogu. Poprzednie zasoby inline usuń zgodnie z [instrukcją migracji](docs/MIGRATION.md).

Po instalacji **otwórz dowolny dashboard HA i odśwież przeglądarkę** jako administrator. Przy pierwszym uruchomieniu pojawi się kreator.

1. Wybierz encję pogody i silnik Physical Sky lub Classic.
2. Kliknij **Utwórz i otwórz**. Kreator doda menu **Dynamic Weather Background** z Ustawieniami i Podglądem.
3. W Ustawieniach zaznacz dashboardy, na których ma działać tło, i zapisz.

Przy ponownej instalacji wykorzystany zostanie istniejący dashboard. Kreator można uruchomić ponownie przyciskiem **Kreator instalacji** w Ustawieniach lub kartą **Dynamic Weather Background · Setup / Instalacja** z selektora kart. Zapis dashboardu wymaga kliknięcia. Inne dashboardy pozostają zachowane.

### Konfiguracja ręczna (opcjonalna)

Dodaj kartę **Dynamic Weather Background · Classic / WebGL**. Przykład YAML powyżej wybiera Physical Sky i pełne tło zakładki. W osobnej zakładce ustawień umieść `custom:dwb-lab-settings` z własną encją `weather.*`.

Opcja **Cały dashboard — także nowe zakładki** obejmuje obecne i przyszłe zakładki. Można też wskazać pojedyncze zakładki. Zapisz profil w Home Assistant. Ustawienia są przypisane do konta HA i synchronizowane między urządzeniami. Zakładka ustawień nie otrzymuje automatycznie wstrzykiwanej karty tła. Dotychczasowe karty `custom:dynamic-weather-background` zachowują działanie Classic.

Physical Sky uwzględnia położenie obserwatora, Słońce, Księżyc, gwiazdy, warstwy chmur, opady, mgłę i optykę atmosferyczną. Krajobraz i światła miast są przybliżeniami proceduralnymi. Auto dostosowuje jakość do czasu klatek, a P30 celuje w 15 kl./s. Ocena wydajności wymaga pomiaru na docelowym urządzeniu. Efekty Glass/Frosted mają osobne ustawienia.

Diagnostyka przejść, panel pomiaru wydajności i techniczny pasek renderera są domyślnie wyłączone. Dodaj do adresu `?dwb_debug=1` i przeładuj stronę, aby ją uruchomić. Raport pozostaje lokalny. [Instrukcja testów](docs/TESTING.md) oddziela emulację od wyników sprzętowych. Licencje i pochodzenie map oraz katalogu gwiazd opisano w [atrybucji zasobów](experimental/assets/README.md).
