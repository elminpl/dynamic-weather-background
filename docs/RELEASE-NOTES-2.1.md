# Dynamic Weather Background 2.1 — prostsza instalacja

Po pobraniu w Marketplace / HACS otwórz dowolny dashboard HA i odśwież przeglądarkę jako administrator. Przy pierwszym uruchomieniu pojawi się kreator PL/EN.

1. Wybierz encję pogody i Physical Sky albo Classic.
2. Kliknij „Utwórz i otwórz”. Powstanie dashboard Dynamic Weather Background z Ustawieniami, Podglądem i pozycją w menu bocznym.
3. W Ustawieniach zaznacz dashboardy, na których ma działać tło, i zapisz.

Kreator najpierw sprawdza istniejące konfiguracje. Przy ponownej instalacji wykorzystuje obecne ustawienia, również po zmianie nazwy dashboardu. Nie nadpisuje zajętej zawartości. Potrafi dokończyć pusty dashboard po przerwanym zapisie, a utrata odpowiedzi po zapisaniu nie powoduje kolejnej kopii. Błąd połączenia można ponowić.

„Później” odkłada kreator w bieżącej sesji. Otworzysz go ponownie z Ustawień lub kartą „Dynamic Weather Background · Setup / Instalacja” w selektorze kart. Nie musisz używać YAML. Bez encji pogody kreator podpowiada dodanie integracji, a konto bez praw administratora nie tworzy dashboardów.

Zapis następuje dopiero po kliknięciu użytkownika. Samo pobranie plików przez Marketplace nie uruchamia kodu w przeglądarce. Kreator wymaga otwarcia dashboardu i wczytania zasobu. Profile tła na innych dashboardach pozostają pod kontrolą użytkownika w Ustawieniach. Odinstalowanie pakietu nadal zachowuje dashboard i jego zawartość.

![Kreator PL](screenshots/v2-setup-pl.png)

## English

After installation, open any Home Assistant dashboard and refresh as an administrator. The PL/EN first-run wizard asks for a weather entity and Classic or Physical Sky. **Create and open** adds a sidebar dashboard with Settings and Preview. Then choose where backgrounds should run in Settings.

Reinstallation reuses an existing settings dashboard, including renamed ones. The wizard preserves unrelated content, resumes interrupted setup and prevents duplicate submissions. Writes happen only after a click. **Later** defers setup for the current browser session. Reopen it from Settings or the Setup card in the card picker, without YAML.

The wizard runs after the browser loads the dashboard resource, not when Marketplace downloads files in the background. Administrator rights and an existing weather entity are required. Uninstalling the package preserves the dashboard and its contents.

![Setup EN](screenshots/v2-setup-en.png)
