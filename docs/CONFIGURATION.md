# Configuration — Dynamic Weather Background

## Pakiet 2.2

W katalogu instalacji pozostaw cztery pliki JS, rejestrując wyłącznie `dynamic-weather-background.js`. Przy aktualizacji ręcznej zastąp cały komplet. Ustawienia konta i dashboardy pozostają zachowane; jedynym krajobrazem są wzgórza i łąki. Patrz [opis 2.2](RELEASE-NOTES-2.2.md).


## Panel Podglądu HA w 2.2.2

Przycisk „Ukryj ustawienia” zwija kontrolki karty `custom:dwb-cielo-lab`. Pozostaje mały przycisk „Ustawienia”, który przywraca panel z zachowanymi wartościami. Animacja działa dalej. Przyciski obsługują kliknięcie, dotyk i klawiaturę, z etykietami PL/EN. Nie trzeba zmieniać konfiguracji dashboardu. `hide_controls: true` nadal wyłącza cały panel w tle dashboardu.

## Kreator 2.1

Po instalacji przez Marketplace / HACS otwórz dowolny dashboard HA i odśwież stronę jako administrator. Wybierz encję pogody, silnik i „Utwórz i otwórz”. Powstaną Ustawienia i Podgląd w dashboardzie z własną pozycją w menu. Istniejący dashboard ustawień jest wykorzystywany ponownie, bez nadpisywania zawartości. Zapis następuje dopiero po kliknięciu. Kreator nie zmienia profilu tła na innych dashboardach. W Ustawieniach wskaż te, na których tło ma działać.

Przycisk „Później” odkłada kreator w bieżącej sesji przeglądarki. Wrócisz do niego przez „Kreator instalacji” w Ustawieniach albo kartę „Dynamic Weather Background · Setup / Instalacja” w selektorze kart. Nie musisz pisać YAML. Bez encji weather.* kreator poprosi najpierw o integrację pogody. Konto bez praw administratora nie tworzy dashboardów.


## Karty w bieżącym pakiecie

Pakiet 2.2.2 zawiera cztery lokalne moduły JS. Rejestruj tylko `dynamic-weather-background.js`, a trzy moduły towarzyszące pozostaw w tym samym katalogu. Szczegóły instalacji i przykłady kart są w [README](../README.md).

Karta `custom:dwb-cielo-lab` obsługuje `engine: physical` lub `classic`, `entity: weather.*`, `background: true`, `hide_controls: true`, `quality: auto/p30/lite/low/medium/high/cinema` i `motion: true/false`. Edytor oddziela wygląd kart od tła. `custom:dwb-lab-settings` zapisuje wybór dashboardów i zakładek w profilu konta HA. Cały dashboard zapisuje regułę `/<dashboard>/*`, która obejmuje nowe zakładki. Nie wyłącza jawnych kart tła w istniejących widokach.

Zachowano dotychczasowe karty Classic i klucze profilu. Przed przejściem z inline na pliki usuń poprzednie trzy zasoby modułów tego projektu, po zapisaniu ich kopii. Nie usuwaj zasobów innych kart. Zarejestruj jeden nowy zasób i wykonaj pełne odświeżenie. Pozostawienie inline i pakietu jednocześnie może dublować obsługę zdarzeń.

Poniższa szczegółowa dokumentacja dotyczy zgodnej karty Classic `custom:dynamic-weather-background`. Model Physical Sky i jego ograniczenia opisuje [PHYSICAL-SKY](PHYSICAL-SKY.md).


**Documented version:** 2.2.2

The tables list the defaults. You can also use the visual card editor in Home Assistant.

## Data sources and behavior

| Parameter | Default | Description |
|---|---|---|
| `entity` | `weather.forecast_dom` | Set this to a `weather.*` entity in your installation |
| `sun_entity` | `sun.sun` | Sun entity |
| `hide_card` | `true` | Hide the card outside edit mode |

## Clouds and effects

| Parameter | Default | Allowed values |
|---|---:|---|
| `clouds` | `true` | `true/false` |
| `cloud_speed` | `42` | 10–240 s |
| `cloud_speed_secondary` | `68` | 10–240 s |
| `cloud_opacity` | `80` | 0–100% |
| `effects_opacity` | `65` | 0–100% |
| `rain` | `true` | `true/false` |
| `snow` | `true` | `true/false` |
| `fog` | `true` | `true/false` |
| `hail` | `true` | `true/false` |
| `lightning` | `false` | `true/false` |
| `precipitation_intensity` | `100` | 0–200% |
| `precipitation_speed` | `100` | 10–200% |
| `lightning_strength` | `65` | 0–100% |
| `lightning_interval` | `14` | 6–60 s |

`cloud_speed` and `cloud_speed_secondary` set the movement timing for the first and second cloud layers. Lower numbers make clouds move faster.

## Card appearance

| Parameter | Default | Values |
|---|---:|---|
| `card_effect` | `none` | `none`, `glass`, `frosted`, `soft` |
| `card_background_transparency` | `0` | 0–100% |
| `fade_card_content` | `false` | `true/false` |
| `card_content_transparency` | `0` | 0–100% |
| `glass_blur` | `10` | 0–24 px |
| `glass_shine` | `35` | 0–100% |
| `card_border` | `true` | `true/false` |
| `card_shadow` | `35` | 0–100% |

With `card_effect: none`, the card keeps the dashboard’s standard appearance. Custom transparency, borders, and shadows are inactive. The `glass_blur` setting accepts 0–24 px, with an 8 px rendering cap on mobile.

## Animation, quality, and preview

| Parameter | Default | Values |
|---|---|---|
| `animation` | `auto` | `auto`, `reduced`, `off` |
| `performance` | `balanced` | `high`, `balanced`, `battery` |
| `preview_weather` | `off` | `off` or a weather condition listed below |
| `preview_time` | `auto` | `auto`, `day`, `night`, `dawn`, `dusk` |
| `preview_cloud_coverage` | `50` | 0–100% |

Supported conditions: `sunny`, `clear-night`, `partlycloudy`, `cloudy`, `rainy`, `pouring`, `snowy`, `snowy-rainy`, `fog`, `lightning`, `lightning-rainy`, `windy`, `windy-variant`, `hail`, `exceptional`.

For normal use, set `preview_weather: off` and `preview_time: auto`. The editor can preview scenes without changing entities.

## Diagnostics

Expand **Live diagnostics** in the card editor to see the data source, weather, scene, time of day, cloud cover, and sun position.

Configuration normalization removes the obsolete `target_path`, `target_paths`, and `glass_tint` options. The card applies to the view where you place it.

---

# Konfiguracja — Dynamic Weather Background

**Wersja opisana w dokumencie:** 2.2.2

Poniżej opisano wartości domyślne. Kartę można skonfigurować również wizualnie w interfejsie Home Assistant.

## Źródła danych i zachowanie

| Parametr | Domyślnie | Opis |
|---|---|---|
| `entity` | `weather.forecast_dom` | Wskaż encję `weather.*` dostępną w Twojej instalacji |
| `sun_entity` | `sun.sun` | Encja Słońca |
| `hide_card` | `true` | Ukryj panel karty poza edytorem |

## Chmury i efekty

| Parametr | Domyślnie | Dopuszczalne wartości |
|---|---:|---|
| `clouds` | `true` | `true/false` |
| `cloud_speed` | `42` | 10–240 s |
| `cloud_speed_secondary` | `68` | 10–240 s |
| `cloud_opacity` | `80` | 0–100% |
| `effects_opacity` | `65` | 0–100% |
| `rain` | `true` | `true/false` |
| `snow` | `true` | `true/false` |
| `fog` | `true` | `true/false` |
| `hail` | `true` | `true/false` |
| `lightning` | `false` | `true/false` |
| `precipitation_intensity` | `100` | 0–200% |
| `precipitation_speed` | `100` | 10–200% |
| `lightning_strength` | `65` | 0–100% |
| `lightning_interval` | `14` | 6–60 s |

`cloud_speed` i `cloud_speed_secondary` określają czas ruchu pierwszej i drugiej warstwy chmur. Niższa wartość przyspiesza przesuwanie.

## Wygląd kart

| Parametr | Domyślnie | Wartości |
|---|---:|---|
| `card_effect` | `none` | `none`, `glass`, `frosted`, `soft` |
| `card_background_transparency` | `0` | 0–100% |
| `fade_card_content` | `false` | `true/false` |
| `card_content_transparency` | `0` | 0–100% |
| `glass_blur` | `10` | 0–24 px |
| `glass_shine` | `35` | 0–100% |
| `card_border` | `true` | `true/false` |
| `card_shadow` | `35` | 0–100% |

Przy `card_effect: none` karty zachowują standardowy wygląd pulpitu. Własna przezroczystość, obramowanie i cienie są wyłączone. Ustawienie `glass_blur` przyjmuje 0–24 px, a na urządzeniach mobilnych rozmycie jest ograniczone do 8 px.

## Animacja, jakość i podgląd

| Parametr | Domyślnie | Wartości |
|---|---|---|
| `animation` | `auto` | `auto`, `reduced`, `off` |
| `performance` | `balanced` | `high`, `balanced`, `battery` |
| `preview_weather` | `off` | `off` lub kod pogody z listy poniżej |
| `preview_time` | `auto` | `auto`, `day`, `night`, `dawn`, `dusk` |
| `preview_cloud_coverage` | `50` | 0–100% |

Rozpoznawane stany: `sunny`, `clear-night`, `partlycloudy`, `cloudy`, `rainy`, `pouring`, `snowy`, `snowy-rainy`, `fog`, `lightning`, `lightning-rainy`, `windy`, `windy-variant`, `hail`, `exceptional`.

Do zwykłej pracy użyj `preview_weather: off` i `preview_time: auto`. Edytor udostępnia tymczasowy podgląd scen, bez potrzeby zmieniania encji.

## Diagnostyka

W edytorze karty rozwiń **Diagnostyka na żywo**. Wyświetlane są m.in. źródło danych, pogoda, scena, pora dnia, zachmurzenie i położenie Słońca.

Podczas normalizacji konfiguracji wtyczka usuwa przestarzałe pola `target_path`, `target_paths` i `glass_tint`. Karta działa w widoku, w którym ją umieszczono.

## Dashboard-wide tab transitions / Globalne przejścia zakładek

| Parameter / Parametr | Default / Domyślnie | Values / Wartości |
|---|---|---|
| `view_transition_global` | `false` | `true/false` |
| `view_swipe` | `false` | `true/false` |
| `view_transition` | `off` | `off`, `slide`, `fade`, `fade_slide` |
| `view_transition_ms` | `800` | 100–2000 ms |
| `view_fade_ms` | `1300` | 100–2500 ms |

Enable `view_transition_global: true` on only one weather card per dashboard. The selected card controls all tabs, including those without a weather card. Without an explicit controller, the first weather card supplies settings. Transitions respect the system reduced-motion preference. The outgoing view is an inert visual replica, not an interactive copy; appearance may vary for complex cards.

Włącz `view_transition_global: true` tylko na jednej karcie w dashboardzie. Ustawienia obowiązują również na zakładkach bez karty pogodowej. Bez jawnego kontrolera używana jest pierwsza karta pogodowa. Animacja respektuje systemowe ograniczenie ruchu. Stary widok to nieinteraktywna kopia wizualna, która może różnić się przy złożonych kartach.

```yaml
type: custom:dynamic-weather-background
entity: weather.forecast_dom
view_transition_global: true
view_swipe: true
view_transition: fade_slide
view_transition_ms: 800
view_fade_ms: 1300
```

### Touch navigation / Gesty dotykowe

Enable `view_swipe: true` on the global controller. Swipe left for the next visible tab or right for the previous one. There is no wraparound. Vertical scrolling, system edge gestures and sliders are protected; horizontal scrolling areas and interactive history charts are excluded. Reduced-motion preferences disable animations, not navigation. Gesture recognition can depend on the browser and the card's touch handling.

Włącz `view_swipe: true` na globalnym kontrolerze. Przesunięcie w lewo otwiera następną widoczną zakładkę, a w prawo poprzednią. Bez zapętlania. Zachowano przewijanie pionowe, gesty systemowe przy krawędzi i obsługę suwaków; pomijane są obszary przewijane poziomo oraz interaktywne wykresy historii. Systemowe ograniczenie ruchu wyłącza animację, nie nawigację. Rozpoznawanie gestów zależy również od przeglądarki i obsługi dotyku przez karty.
