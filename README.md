# Dynamic Weather Background

[English](#available-now) · [Polski](#polski)

Animated weather backgrounds for Home Assistant dashboards. Choose **Physical Sky WebGL** or **Classic**, configure card appearance separately, and synchronize settings through your HA account.

[![Latest release](https://img.shields.io/github/v/release/elminpl/dynamic-weather-background)](https://github.com/elminpl/dynamic-weather-background/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

![Physical Sky 2.2.1 — hills and meadows / wzgórza i łąki](docs/screenshots/v22-physical-day.png)

**Source version:** 2.2.2 · **Interface languages:** English and Polish · **License:** MIT.

**Current stable release: [2.2.2](https://github.com/elminpl/dynamic-weather-background/releases/tag/v2.2.2).** Version 2.2 adds hills and meadows with photographic ground materials, 3D vegetation, moving cloud shadows and canopy shadows. Version 2.2.1 fixes the mobile Settings layout, including enlarged text. Version 2.2.2 adds a collapsible control panel in Home Assistant Preview. See [2.2 release notes](docs/RELEASE-NOTES-2.2.md) and the [changelog](CHANGELOG.md).

### Available now

- **Physical Sky:** observer-based Sun and Moon, lunar surface relief, stars and Milky Way, layered clouds, wind, precipitation, fog, lightning, rainbows and halos.
- **Hills and meadows:** local CC0 ground materials, 3D trees, groves, clearings, shrubs and grass; seasonal colours, measured ground snow and rain-driven wetting. Mountains are no longer selectable.
- **Classic:** a separate Canvas 2D option and fallback. It does not include Physical Sky’s 3D vegetation or photographic ground materials.
- **HA integration:** PL/EN setup wizard, Settings and Preview dashboard, per-user synchronization, whole-dashboard selection including future views, swipe and animated view transitions.
- **Independent card appearance:** Glass/Frosted effects, transparency, blur, shine, borders and shadows.
- **Auto quality:** GPU timing when supported, otherwise frame/fence signals; warm-up and cooldowns reduce profile oscillation. Touch devices start at Medium and may reach High/30; Auto does not select Cinema. P30 targets 15 FPS.

Weather entities provide conditions and supported measurements. Cloud shapes, terrain and city lights are simulated; the landscape is not a map of your surroundings. Hardware performance depends on the device.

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

Add `/local/dynamic-weather-background/dynamic-weather-background.js?v=2.2.2` as a JavaScript module resource. Companion modules load from that same directory. Remove previous inline copies before installing the file package, following [migration](docs/MIGRATION.md).

## First-run setup

After installation, **open any Home Assistant dashboard and refresh the browser**. Sign in as an administrator. The setup wizard appears automatically on a new installation.

1. Select your weather entity and Physical Sky or Classic.
2. Click **Create and open**. The wizard adds **Dynamic Weather Background** to the sidebar with Settings and Preview views.
3. In Settings, select the dashboards where the background should run and save.

An existing settings dashboard is reused on reinstallation. The wizard can also be opened from **Settings → Setup wizard**, or by adding **Dynamic Weather Background · Setup / Instalacja** through the card picker. Creating a dashboard always requires your click. Other dashboards are preserved.

| Setup in English | Kreator po polsku |
| --- | --- |
| ![Setup wizard EN](docs/screenshots/v22-setup-en.png) | ![Kreator instalacji PL](docs/screenshots/v22-setup-pl.png) |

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

Physical Sky uses HA location, time zone and weather data locally. Missing measurements use documented visual defaults; this is an approximate visualization, not a forecast of the exact appearance of the sky. See the [model and limitations](docs/PHYSICAL-SKY.md).

Transition and performance diagnostics, including the technical renderer status, are disabled by default. Open a dashboard with `?dwb_debug=1` and reload to enable local diagnostics. Reports are never sent automatically. [Testing instructions](docs/TESTING.md) distinguish browser emulation from hardware results.

## Screenshots / Zrzuty ekranu — 2.2.1

Current code from `dist`, rendered locally with sample data in Chromium (SwiftShader). Physical Sky uses High and a static frame so the software-rendering animation fallback does not substitute Classic. The header and weather card are example page content; these are not private HA screenshots or hardware benchmarks.

Bieżący kod `dist`, lokalne dane demonstracyjne i Chromium (SwiftShader). Physical Sky pokazano w High, w statycznej klatce, aby zastępczy Classic nie ukrył właściwego renderera. Nagłówek i karta pogody są treścią demonstracyjną. Zrzuty nie pochodzą z prywatnego HA i nie są benchmarkiem urządzenia.

| Physical Sky — day / dzień | Physical Sky — night / noc |
| --- | --- |
| ![Physical Sky 2.2.1: hills, meadows and 3D vegetation by day](docs/screenshots/v22-physical-day.png) | ![Physical Sky 2.2.1 at night](docs/screenshots/v22-physical-night.png) |

![Classic 2.2.1 — separate Canvas 2D landscape / osobny krajobraz Canvas 2D](docs/screenshots/v22-classic-day.png)

| Settings — English | Ustawienia — polski |
| --- | --- |
| ![Current Settings in English](docs/screenshots/v22-settings-en.png) | ![Aktualne Ustawienia po polsku](docs/screenshots/v22-settings-pl.png) |

<details>
<summary>Mobile Settings / Ustawienia na telefonie — 390 px</summary>

| English | Polski |
| --- | --- |
| ![Mobile Settings in English](docs/screenshots/v22-settings-en-mobile.png) | ![Mobilne Ustawienia po polsku](docs/screenshots/v22-settings-pl-mobile.png) |

</details>

## Documentation and development

- [Current 2.2 features and 2.2.1 mobile fix](docs/RELEASE-NOTES-2.2.md)
- [Standalone showcase](experimental/README.md)
- [Setup wizard in 2.1](docs/RELEASE-NOTES-2.1.md)
- [Detailed 2.0 release notes](docs/RELEASE-NOTES-2.0.md)
- [2.0 release preparation and verification](docs/RELEASE-2.0.md)
- [Configuration](docs/CONFIGURATION.md) and [migration](docs/MIGRATION.md)
- [Physical Sky model and limitations](docs/PHYSICAL-SKY.md)
- [Changelog](CHANGELOG.md) and [asset attribution](experimental/assets/README.md)

Build using `python3 scripts/build-sky.py`, verify using `python3 scripts/build-sky.py --check` and `python3 scripts/test-release-package.py`. No runtime CDN, telemetry or external data downloads are used. MIT notices from Fabio Scarparo and all asset attribution remain in the distribution. The release workflow publishes the modules only from `main`.

---

<a id="polski"></a>

# Dynamic Weather Background — po polsku

Animowane tło pogody dla dashboardów Home Assistant. Do wyboru **Physical Sky WebGL** i **Classic**, oddzielne efekty wyglądu kart oraz synchronizacja ustawień przez konto HA.

**Wersja źródłowa:** 2.2.2 · **Języki interfejsu:** polski i angielski · **Licencja:** MIT.

**Aktualne stabilne wydanie: [2.2.2](https://github.com/elminpl/dynamic-weather-background/releases/tag/v2.2.2).** Wersja 2.2 wprowadza wzgórza i łąki z materiałami fotograficznymi, roślinnością 3D oraz ruchomymi cieniami chmur i koron. Poprawka 2.2.1 naprawia mobilny układ Ustawień, również przy powiększonym tekście. W 2.2.2 panel sterowania w Podglądzie HA można zwinąć. Szczegóły: [opis 2.2](docs/RELEASE-NOTES-2.2.md) i [historia zmian](CHANGELOG.md).

### Dostępne funkcje

- **Physical Sky:** Słońce i Księżyc zależne od obserwatora, rzeźba powierzchni Księżyca, gwiazdy i Droga Mleczna, warstwy chmur, wiatr, opady, mgła, pioruny, tęcza i halo.
- **Wzgórza i łąki:** lokalne materiały CC0, drzewa 3D, zagajniki, polany, krzewy i trawa; sezonowa kolorystyka, zmierzona pokrywa śnieżna i zwilżenie od deszczu. Góry wycofano.
- **Classic:** osobny wariant Canvas 2D i renderer zastępczy. Nie obejmuje roślinności 3D ani fotograficznych materiałów gruntu Physical Sky.
- **Integracja HA:** kreator PL/EN, dashboard Ustawień i Podglądu, synchronizacja profilu konta, wybór całych dashboardów wraz z przyszłymi zakładkami, swipe i animowane przejścia.
- **Osobny wygląd kart:** Glass/Frosted, przezroczystość, rozmycie, połysk, obramowania i cienie.
- **Auto:** czas GPU, gdy jest dostępny, albo sygnały klatek/fence; rozgrzewka i blokady ograniczają częste zmiany profilu. Urządzenia dotykowe startują od Medium i mogą osiągnąć High/30. Auto nie wybiera Cinema. P30 celuje w 15 kl./s.

Encje pogody dostarczają stan i obsługiwane pomiary. Kształty chmur, teren i światła miast są symulowane; krajobraz nie jest mapą otoczenia. Wydajność zależy od urządzenia.

## Początki wersji WebGL

Punktem wyjścia do prac nad wersją WebGL był [Cielo Weather Card](https://github.com/fabioscarparo/cielo-weather-card) autorstwa **Fabio Scarparo**, udostępniony na licencji **MIT**. Z Cielo pochodzą początkowe moduły renderowania. W tym repozytorium rozwinięto na tej podstawie Physical Sky oraz opisane niżej obliczenia astronomiczne, atmosferę, pogodę i integrację z HA. Oryginalny Cielo nie jest już osobnym silnikiem do wyboru. W dystrybuowanym kodzie zachowano oryginalny copyright i treść licencji MIT. Projekt jest rozwijany niezależnie.

## Instalacja i ustawienia

W HACS / Marketplace dodaj `https://github.com/elminpl/dynamic-weather-background` jako własne repozytorium kategorii **Dashboard**. Pobierz Dynamic Weather Background i odśwież przeglądarkę. HACS pobiera cztery pliki JS z wydania. Jedynym rejestrowanym zasobem jest `dynamic-weather-background.js`.

Przy instalacji ręcznej skopiuj **wszystkie cztery pliki** z `dist` lub załączników wydania do `/config/www/dynamic-weather-background/`. Zarejestruj moduł `/local/dynamic-weather-background/dynamic-weather-background.js?v=2.2.2`. Trzy moduły towarzyszące są ładowane z tego samego katalogu. Poprzednie zasoby inline usuń zgodnie z [instrukcją migracji](docs/MIGRATION.md).

Po instalacji **otwórz dowolny dashboard HA i odśwież przeglądarkę** jako administrator. Przy pierwszym uruchomieniu pojawi się kreator.

1. Wybierz encję pogody i silnik Physical Sky lub Classic.
2. Kliknij **Utwórz i otwórz**. Kreator doda menu **Dynamic Weather Background** z Ustawieniami i Podglądem.
3. W Ustawieniach zaznacz dashboardy, na których ma działać tło, i zapisz.

Przy ponownej instalacji wykorzystany zostanie istniejący dashboard. Kreator można uruchomić ponownie przyciskiem **Kreator instalacji** w Ustawieniach lub kartą **Dynamic Weather Background · Setup / Instalacja** z selektora kart. Zapis dashboardu wymaga kliknięcia. Inne dashboardy pozostają zachowane.

### Konfiguracja ręczna (opcjonalna)

Dodaj kartę **Dynamic Weather Background · Classic / WebGL**. Przykład YAML powyżej wybiera Physical Sky i pełne tło zakładki. W osobnej zakładce ustawień umieść `custom:dwb-lab-settings` z własną encją `weather.*`.

Opcja **Cały dashboard — także nowe zakładki** obejmuje obecne i przyszłe zakładki. Można też wskazać pojedyncze zakładki. Zapisz profil w Home Assistant. Ustawienia są przypisane do konta HA i synchronizowane między urządzeniami. Zakładka ustawień nie otrzymuje automatycznie wstrzykiwanej karty tła. Dotychczasowe karty `custom:dynamic-weather-background` zachowują działanie Classic.

Physical Sky korzysta lokalnie z położenia, strefy czasowej i danych pogody HA. Brak pomiaru oznacza udokumentowane założenie wizualne. To przybliżona wizualizacja, nie prognoza dokładnego wyglądu nieba. Szczegóły opisuje [model i jego ograniczenia](docs/PHYSICAL-SKY.md).

Diagnostyka przejść, panel pomiaru wydajności i techniczny pasek renderera są domyślnie wyłączone. Dodaj do adresu `?dwb_debug=1` i przeładuj stronę, aby ją uruchomić. Raport pozostaje lokalny. [Instrukcja testów](docs/TESTING.md) oddziela emulację od wyników sprzętowych. Licencje i pochodzenie map oraz katalogu gwiazd opisano w [atrybucji zasobów](experimental/assets/README.md).
