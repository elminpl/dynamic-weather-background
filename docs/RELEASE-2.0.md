# Przygotowanie wydania 2.0

Gałąź wydania to `feature/cielo-renderer`. Nie twórz tagu ani publicznego wydania przed przeglądem i zgodą na połączenie z main.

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

Bieżąca instancja używa trzech zasobów inline, więc każdy aktualizuje się osobno z kontrolą skrótu i odczytem po zapisie. Wejście inline pomija importy względne. Dashboard ustawień zachowuje adres `/weather-lab`, aby nie zmieniać zakładek, linków i profili użytkownika. Usunięto trzy tymczasowe zakładki testowe z dashboardu podglądu. Ich publiczny odpowiednik pozostaje w `examples/weather-lab-transitions.json` jako fixture do regresji.

Wycofanie wymaga odtworzenia trzech zasobów z poprzedniego commitu i przywrócenia nazwy dashboardu. Zapisany wybór całego dashboardu można zamienić na wybór zakładek w ustawieniach przed powrotem do starszej wersji. Nie cofaj całej konfiguracji HA.


## Ocena gotowości

Pakiet i instalacja przez jeden zasób przeszły test lokalny i CI dla przygotowania 2.0. Ostatnia korekta usuwa także panel wydajności i dane techniczne z normalnego interfejsu. Nadal wymagane są przegląd PR i decyzja o połączeniu z main, końcowa ocena na urządzeniach oraz potwierdzenie synchronizacji konta HA na dwóch rzeczywistych urządzeniach. Brak sprzętowego pomiaru P30 nie pozwala obiecać osiągnięcia 15 kl./s. Nie opublikowano jeszcze v2.0.0 ani zgłoszenia do katalogu domyślnego HACS.
