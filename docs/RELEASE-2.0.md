# Wydanie 2.0 — publikacja i instalacja

Wydanie [v2.0.0](https://github.com/elminpl/dynamic-weather-background/releases/tag/v2.0.0) opublikowano po przeglądzie PR #1 i zgodzie użytkownika. Tag wskazuje połączenie przygotowanej gałęzi z main. Poniżej opisano strukturę pakietu i procedurę weryfikacji.

Szczegółowy opis funkcji oraz pochodzenie WebGL od Cielo są w [notatkach wydania](RELEASE-NOTES-2.0.md).

## Pakiet HACS / Marketplace

Repozytorium ma kategorię Dashboard. `hacs.json` nie ogranicza pobierania do jednego pliku. Zgodnie z [wymaganiami HACS](https://www.hacs.xyz/docs/publish/plugin/) wszystkie trzy pliki JS są w `dist` i w załącznikach wydania. ZIP nie jest wymagany dla wtyczki Dashboard. Rejestruje się tylko plik o nazwie repozytorium, który importuje dwa pliki towarzyszące z tego samego katalogu z parametrem wersji.

Build `python3 scripts/build-sky.py` generuje pliki dystrybucyjne i zgodne zasoby inline do testowej instalacji HA. Tryb `--check` wymaga zgodności bajt w bajt. Wersję podbija `scripts/prepare-release.py`, następnie trzeba ponownie zbudować pakiet.

Zachowano identyfikatory `dwb-cielo-lab`, `dwb-lab-settings`, klucz profilu `dwb_weather_lab_v1` i dotychczasowe adresy dashboardu. Widoczna nazwa to Dynamic Weather Background. Reguła `/<dashboard>/*` obejmuje przyszłe zakładki bez migracji zapisanych profili z jawnymi ścieżkami. Odznaczenie zakładki w takim dashboardzie przełącza wybór na listę istniejących zakładek.

## Weryfikacja przed połączeniem

1. Sprawdź build, składnię trzech modułów, licencje oraz test instalacji przez jeden zasób `test-release-package.py`.
2. Uruchom testy editor i sync, w tym przyszłą zakładkę i synchronizację całego dashboardu.
3. Uruchom regresje nawigacji, zachowania WebGL i widoczności warstw. Diagnostyka przejść, panel pomiaru wydajności i techniczny status renderera działają wyłącznie po otwarciu strony z `?dwb_debug=1`.
4. Sprawdź shader WebGL1/2, odtworzenie kontekstu i reakcję Auto. Wynik SwiftShadera nie jest pomiarem sprzętowego GPU ani telefonu P30.
5. W HA sprawdź zapis profilu oraz nowe zakładki na dwóch urządzeniach i ocenę płynności przez użytkownika. Bezpośredni podgląd prywatnego HA z chmury może być niedostępny.
6. Przejrzyj PR, dopiero potem połącz z main. Workflow wydania uruchamia się wyłącznie na main. Publikuje trzy moduły z zachowanymi licencjami. Repozytorium własne HACS nie oznacza przyjęcia do domyślnego katalogu, które wymaga osobnego zgłoszenia.

## Wdrożenie i wycofanie w bieżącym HA

Bieżącą instancję przeniesiono z trzech zasobów inline do v2.0.0 z Marketplace. Sklep pobrał trzy moduły i zarejestrował jeden zasób wejściowy. Po kontroli plików i zapisaniu kopii usunięto stare wpisy inline. Profile kont i konfiguracje dashboardów pozostały bez zmian. Wariant inline pozostaje narzędziem deweloperskim i wymaga trzech osobnych zasobów. Dashboard ustawień zachowuje adres `/weather-lab`, aby nie zmieniać zakładek, linków i profili użytkownika. Usunięto trzy tymczasowe zakładki testowe z dashboardu podglądu. Ich publiczny odpowiednik pozostaje w `examples/weather-lab-transitions.json` jako fixture do regresji.

Wycofanie wymaga odtworzenia trzech zasobów z poprzedniego commitu i przywrócenia nazwy dashboardu. Zapisany wybór całego dashboardu można zamienić na wybór zakładek w ustawieniach przed powrotem do starszej wersji. Nie cofaj całej konfiguracji HA.


## Wyniki instalacji

Publiczne załączniki JS są zgodne bajt w bajt z dist, a uruchomiony na nich test instalacji przez jeden zasób przeszedł w Chromium. Marketplace zgłasza zainstalowane v2.0.0 i brak oczekującej aktualizacji. Wszystkie trzy pliki w HA mają zgodne sumy SHA-256, a lista zasobów zawiera jeden wpis projektu. Nie zmieniono pozostałych zasobów ani treści dashboardów.

Po migracji wymagane jest pełne odświeżenie przeglądarki, a w Companion wyczyszczenie pamięci podręcznej frontendu, jeżeli trzyma starszy moduł. Nie trzeba restartować HA. Ocena prywatnego widoku po migracji, sprzętowych FPS P30 i rzeczywistej synchronizacji na dwóch urządzeniach pozostaje po stronie testów na urządzeniach. Pomiary SwiftShadera tego nie zastępują.

Repozytorium jest dostępne jako własne repozytorium Marketplace / HACS. Nie oznacza to przyjęcia do domyślnego katalogu, które wymaga osobnego zgłoszenia i akceptacji.
