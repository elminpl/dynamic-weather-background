# Migrating from an inline resource

## Aktualizacja do 2.2

Pakiet zawiera cztery pliki: `dynamic-weather-background.js`, `dwb-settings.js`, `dwb-physical-sky.js` i `dwb-plants.js`. W HACS aktualizuj cały pakiet. Ręcznie zastąp wszystkie cztery pliki w tym samym katalogu, rejestrując tylko plik wejściowy. Odśwież każdą przeglądarkę. Profile i dashboardy pozostają zachowane; stare `landscape: mountains` jest traktowane jak `hills`. Zachowaj kopię wcześniejszego kompletu plików i konfiguracji przed testem. Szczegóły: [opis 2.2](RELEASE-NOTES-2.2.md).

## Kreator 2.1

Po instalacji przez Marketplace / HACS otwórz dowolny dashboard HA i odśwież stronę jako administrator. Wybierz encję pogody, silnik i „Utwórz i otwórz”. Powstaną Ustawienia i Podgląd w dashboardzie z własną pozycją w menu. Istniejący dashboard ustawień jest wykorzystywany ponownie, bez nadpisywania zawartości. Zapis następuje dopiero po kliknięciu. Kreator nie zmienia profilu tła na innych dashboardach. W Ustawieniach wskaż te, na których tło ma działać.

Przycisk „Później” odkłada kreator w bieżącej sesji przeglądarki. Wrócisz do niego przez „Kreator instalacji” w Ustawieniach albo kartę „Dynamic Weather Background · Setup / Instalacja” w selektorze kart. Nie musisz pisać YAML. Bez encji weather.* kreator poprosi najpierw o integrację pogody. Konto bez praw administratora nie tworzy dashboardów.


## Przejście z prototypu inline do bieżącego pakietu

Pakiet 2.2.1 zawiera cztery lokalne moduły JS. Rejestruj tylko `dynamic-weather-background.js`, a trzy moduły towarzyszące pozostaw w tym samym katalogu. Szczegóły instalacji i przykłady kart są w [README](../README.md).

Karta `custom:dwb-cielo-lab` obsługuje `engine: physical` lub `classic`, `entity: weather.*`, `background: true`, `hide_controls: true`, `quality: auto/p30/lite/low/medium/high/cinema` i `motion: true/false`. Edytor oddziela wygląd kart od tła. `custom:dwb-lab-settings` zapisuje wybór dashboardów i zakładek w profilu konta HA. Cały dashboard zapisuje regułę `/<dashboard>/*`, która obejmuje nowe zakładki. Nie wyłącza jawnych kart tła w istniejących widokach.

Zachowano dotychczasowe karty Classic i klucze profilu. Przed przejściem z inline na pliki usuń poprzednie trzy zasoby modułów tego projektu, po zapisaniu ich kopii. Nie usuwaj zasobów innych kart. Zarejestruj jeden nowy zasób i wykonaj pełne odświeżenie. Pozostawienie inline i pakietu jednocześnie może dublować obsługę zdarzeń.

Poniższa szczegółowa dokumentacja dotyczy zgodnej karty Classic `custom:dynamic-weather-background`. Model Physical Sky i jego ograniczenia opisuje [PHYSICAL-SKY](PHYSICAL-SKY.md).


**Documented version:** 2.2.1

The project originated from an inline Lovelace module.

1. Back up the dashboard configuration and card settings. Save a copy of the original inline JavaScript.
2. Verify that the existing card uses `custom:dynamic-weather-background` and works.
3. Follow the [installation guide](../README.md#installation) to obtain the module.
4. Once the new file is available, switch to the new resource and remove the old inline entry. If Marketplace or HACS has already registered the new resource, use that entry. Keep one active resource for the card.
5. Hard-refresh the browser, open the card editor, and check the diagnostics and background in the same view.
6. Use the temporary preview to test different weather conditions and times of day.

**Rollback.** Replace the new dashboard resource with the original inline module, then reload the page. Keep your weather and sun entities.

Publishing files on GitHub leaves your existing Home Assistant installation unchanged.

---

# Migracja z modułu inline

**Wersja opisana w dokumencie:** 2.2.1

Projekt powstał na podstawie modułu inline w zasobach Lovelace.

1. Zrób kopię konfiguracji dashboardu i ustawień karty. Zachowaj także kopię oryginalnego inline JavaScript.
2. Sprawdź, czy Twoja karta używa typu `custom:dynamic-weather-background` i działa poprawnie.
3. Pobierz moduł zgodnie z [instrukcją instalacji](../README.md#instalacja-i-ustawienia).
4. Gdy nowy plik będzie dostępny, przełącz zasób pulpitu i usuń stary wpis inline. Jeśli Marketplace lub HACS zarejestrował już nowy zasób, użyj tego wpisu. Zachowaj jeden aktywny zasób karty.
5. Odśwież przeglądarkę z pominięciem cache, otwórz edytor karty i sprawdź diagnostykę oraz tło w tym samym widoku.
6. Przetestuj zmianę pory dnia i warunków pogodowych przez tymczasowy podgląd.

**Powrót do poprzedniej wersji.** Zastąp nowy zasób oryginalnym modułem inline i odśwież przeglądarkę. Zachowaj encje pogody i Słońca.

Publikacja plików na GitHubie nie aktualizuje istniejącej instalacji Home Assistant.
