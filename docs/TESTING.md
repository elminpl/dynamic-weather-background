# Testy i kryteria akceptacji

## Bieżący pakiet 2.2.2

Test instalacji z jednego zasobu to `python3 scripts/test-release-package.py`. Sprawdza cztery lokalne moduły z `dist`, rejestrację kart i domyślne wyłączenie panelu diagnostycznego. `python3 scripts/test-settings-layout.py` sprawdza responsywny formularz PL/EN (28 wariantów); build kontroluje `python3 scripts/build-sky.py --check`.

Dalsze sekcje zawierają również historyczne procedury prototypu Weather Lab. Nie są instrukcją wdrożenia do obecnego HA. Aktualna instalacja i migracja są opisane w [README](../README.md) i [MIGRATION](MIGRATION.md).

Diagnostyka przejść, panel pomiaru wydajności i techniczny status renderera wymagają teraz otwarcia strony z `?dwb_debug=1` i pełnego przeładowania. Dotychczasowe instrukcje Weather Lab poniżej odnoszą się do dashboardu o nowej nazwie Dynamic Weather Background, pod zachowanym adresem `/weather-lab`. Trzy tymczasowe zakładki próbne usunięto z HA, fixture w `examples/weather-lab-transitions.json` pozostaje do odtworzenia testów.

Test editor obejmuje utworzenie nowej zakładki po zapisaniu wyboru całego dashboardu. Test sync sprawdza wildcard między dwoma kontekstami przeglądarki i przejście na jawny wybór po odznaczeniu jednej zakładki. Testy regresji przejść nadal są utrzymywane. Ich usunięcie utrudniłoby wykrycie nawrotu mignięć.

- Automatycznie: składnia JS, build, deterministyczność, GLSL WebGL1/2 (w tym Cinema), brak NaN/Inf, testy jednostek, efemeryd, interpolacji, czasu/strefy/DST, dat i lokalizacji obu półkul.
- Referencja użytkownika: Warszawa 17.12.2026 17:52 CET: Księżyc 54,8%, azymut 180,76°, wysokość 40,52°, odległość 387300 km (zrzut timeanddate, niezależnie zweryfikować). Prototyp pokazywał 56,7% o 18:16; nie uznawać za dokładny. Sprawdzić również nów, pełnię, kwadry.
- Wizualnie: słoneczny letni dzień, świt/zmierzch 17.12.2026, noc bez chmur (bez plam), zachmurzenie, mgła, deszcz, śnieg, grad, burza; test wszystkich 17 opcji pogody i trybów czasu. Tarcze okrągłe w różnych proporcjach, brak sztucznej ziemi, ciemna część Księżyca zlewa się z jasnym niebem. Użytkownik chce panel na dole, bez kart zasłaniających niebo w laboratorium.
- Testy przeglądarkowe: zrzuty, konsola, context loss, zmiana rozmiaru, widoczność, reduced motion, przejścia około 8 s, brak restartu przy zmianie pogody. Rejestrować realne FPS i czas klatki, nie tylko liczbę wywołań. P30/telefon/PC: cele orientacyjne 15/30/60 FPS, bez przycinania UI; nie deklarować osiągnięcia bez pomiaru. Sprawdzić brak komunikacji zewnętrznej.
- Wdrożenie wymaga uzgodnionego zakresu. Użytkownik zatwierdził globalną naprawę kolizji kopii przejścia, również na DOM. Treść dashboardów i main pozostają bez zmian. Dokumentuj rollback i hash artefaktu.

## Lokalna kontrola prototypu HA

Edytuj fragmenty w `experimental/src`. Skrypt łączy je w ustalonej kolejności, zachowując jeden wspólny nagłówek MIT i identyfikatory źródeł Cielo. Fragmenty współdzielą zakres modułu, a część zawiera wnętrze literału GLSL. Wymagane są Python 3, pakiet playwright, Chromium w /usr/bin/chromium oraz Node 24.

```sh
python3 scripts/build-sky.py
python3 scripts/build-sky.py --check
node --check experimental/ha-cielo-lab.js
node --check dist/dynamic-weather-background.js
python3 scripts/test-sky.py
```

Test wypisuje skróty buforów RGBA do porównania w tym samym środowisku. SwiftShader najpierw sprawdza przejście Cinema do High, potem test wymusza Cinema na WebGL2 z EXT_color_buffer_float. Nie zmienia to ustawień adaptera. Aby wycofać poprawkę atmosfery, wykonaj `git revert f928c35`. Zasób inline w HA pozostaje bez zmian.

## Porównanie atmosfery

Uruchom `python3 scripts/test-atmosphere.py` po buildzie. WebGL2 zwraca wyniki funkcji GLSL przez transform feedback. Test porównuje je z całką metodą punktu środkowego (8192 przedziały do 30 wysokości skali). Próg błędu względnego wynosi 1% w każdej z 72 próbek dla elewacji 0–90°, wysokości obserwatora 0, 2 i 4 km oraz dwóch skal gęstości. Poprzedni wzór obliczany w Pythonie służy wyłącznie do porównania.

## Czas sceny

W scripts/test-sky.py sprawdzamy m.in. obie zmiany czasu dla Europe/Warsaw, półgodzinną zmianę na Lord Howe i dzień przestępny w strefie z przesunięciem o 5 h 45 min. Przy powtórzeniu godziny wybieramy wcześniejszy moment, a przy luce przesuwamy czas o jej długość.

W Weather Lab wybierz datę i przełączaj Świt, Dzień, Zmierzch i Noc. Sprawdź datę na pasku stanu. Noc oznacza lokalną północ. Przycisk „Na żywo” usuwa wybór daty. Wyznaczanie wschodu i zachodu obejmuje zakres między lokalnymi północami. Przy braku zdarzenia pozostają umowne godziny 06:00 i 18:00.

## Efemerydy Księżyca

W środowisku testowym z Node 24 i pakietem Python ephem==4.2.1 uruchom `python3 scripts/test-moon.py`. PyEphem służy wyłącznie do testów. Porównujemy separację kątową bez refrakcji, odległość geocentryczną i oświetlenie w 366 przypadkach z 2026 r. na obu półkulach i równiku. Progi wynoszą 0,05°, 150 km i 0,15 punktu procentowego. Test nie mierzy orientacji tekstury, odległości od obserwatora ani jakości projekcji.

Dla przybliżonego centrum Warszawy 17.12.2026 o 17:52 CET model dał 180,66° azymutu, 40,50° wysokości geometrycznej, 54,88% i 387 310 km. PyEphem dał ok. 180,66°, 40,50°, 54,89% i 387 301 km. Różnica względem zrzutu użytkownika pozostaje, dokładne miejsce obserwacji i sposób korekty refrakcji nie są potwierdzone.

## Projekcja tarczy

Uruchom `python3 scripts/test-disc.py`. Test zastępuje wyjście koloru maską Księżyca i mierzy położenie oraz średnicę w WebGL1 dla trzech proporcji i czterech skal. Sprawdza też wzór refrakcji i monotoniczność wysokości pozornej co 0,01° od −3° do 90°. W Weather Lab wybierz Physical Sky, pogodną noc i widoczny Księżyc. Przełącz 1×, 3×, 6× i 12×. Środek tarczy oraz odczyt średnicy w minutach łuku powinny pozostać stałe.

## Mapa Księżyca

Uruchom `python3 scripts/test-moon.py` z ephem 4.2.1 oraz `python3 scripts/test-lroc.py`. Pierwszy test porównuje również 122 pary kątów libracji geocentrycznej. Drugi renderuje powiększoną pełnię przy zerowej libracji, sprawdza kontrast Mare Crisium względem wyżyn i obrót o 180°. Opcjonalny argument to ścieżka do kontrolnego PNG. Test obrotu sprawdza shader, nie weryfikuje absolutnego kąta osi na niebie.

Test `python3 scripts/test-lroc.py pelnia.png kwadra.png` zapisuje dwa powiększone obrazy kontrolne i sprawdza widoczność Słońca w przekroju okolic Tycho przy niskim, wyższym i przeciwnym oświetleniu. Jest to test kierunku i zaniku cienia, bez porównania z obserwacją teleskopową.

## Nocne niebo

Uruchom `python3 scripts/test-stars.py zima.png lato.png` z PyEphem 4.2.1 i Playwright. Argumenty obrazów są opcjonalne. Test porównuje dziewięć gwiazd w czterech terminach dla trzech szerokości geograficznych z progiem 0,05° bez refrakcji. Sprawdza współrzędne przed rasteryzacją oraz różnicę obrazów. W Weather Lab wybierz Physical Sky, pogodną noc i skalę 1×. Porównaj lokalną północ 15 stycznia i 15 lipca, a potem zmień godzinę o dwie godziny.

## Kamera

Uruchom `python3 scripts/test-camera.py`. Test karty w Chromium sprawdza pośrednie stany animacji na kontrolowanej osi czasu, w tym 6× → 1× i obrót przez północ. Podczas serii kroków rejestruje stan przekazany do renderera, następnie odczytuje piksele rzeczywistej klatki z Polarną. Sprawdza też 12×, obecność krajobrazu w ustawieniach, ograniczenie ruchu oraz powrót do Auto. Test nie mierzy płynności sprzętowej. W Weather Lab porównaj świt i południe przy częściowym zachmurzeniu, a dla tarczy wybierz pogodną noc i kwadrę.

## Warstwy chmur

Uruchom `python3 scripts/test-clouds.py`. Test WebGL1 w profilu medium odczytuje osobno maski wysokiej i średniej warstwy. Weryfikuje ich nieobecność w Cielo, słoneczny dzień i pogodną noc, różnicę masek, reakcję na przesunięcie wiatru oraz ciągłość po okresie 4096 jednostek. Dopuszczalna średnia różnica po okresie to 0,5 poziomu w skali 0–255. Test końcowej kompozycji w pięciu profilach uruchamia `python3 scripts/test-sky.py`.

W Weather Lab wybierz częściowe zachmurzenie i porównaj świt z południem w tym samym kierunku. Włącz animację i obserwuj ruch włókien nad niższymi chmurami. Przy bezchmurnej nocy obie dodatkowe warstwy powinny zniknąć.

## Bezstratna kompresja shaderów Physical Sky

Build pakuje osiem statycznych fragmentów GLSL do jednego strumienia deflate i sprawdza odwracalność operacji. Przeglądarka musi obsługiwać `DecompressionStream("deflate")`. Moduł rozpakowuje kod raz przy ładowaniu, bez pobierania dodatkowych plików i bez eval. Testy diagnostyczne rozwijają shadery z wygenerowanego modułu przed dodaniem kodu pomiarowego.

Przed zmianą buildu zapisz wzorzec poleceniem `python3 scripts/test-sky.py --save /tmp/sky-ref`. Po zmianie w tym samym środowisku i na tym samym sterowniku uruchom `python3 scripts/build-sky.py --check` oraz `python3 scripts/test-sky.py --compare /tmp/sky-ref`. Porównanie obejmuje surowe bajty RGBA. Polecenie `python3 scripts/test-context.py` ładuje moduł z lokalnego adresu data URL i sprawdza obraz po utracie oraz przywróceniu kontekstu WebGL1 i WebGL2 w profilu medium.

Uruchom `python3 scripts/test-weather.py` dla jednostek HA, brakujących danych, opadów, kontrastu grzbietów i dodatkowego światła księżycowego. Test przełącza wyłącznie badany składnik światła w diagnostycznej kopii shadera. Test karty `python3 scripts/test-camera.py` sprawdza aktualizację pomiarów bez zmiany stanu pogody i niezależność scenariusza ręcznego.

Uruchom `python3 scripts/test-optics.py`. Test diagnostyczny mierzy maksima kanałów na pionowym przekroju przez środek łuków w WebGL1, przy syntetycznej wysokości źródła 10°. Sprawdza wygaszanie optyki oraz zmianę poświaty z wysokością, azymutem, zachmurzeniem i porą doby. Weryfikacja dotyczy geometrii i reakcji modelu, bez kalibracji jasności względem pomiarów terenowych.

## Budżet GPU i P30

Uruchom `python3 scripts/test-pacing.py`. Test oddziela symulację zegara 60/90/120 Hz i przeciążenia karty od pomiaru WebGL2 na SwiftShaderze. W drugiej części czeka na zakończenie poleceń GPU, pomija rozgrzewkę i wypisuje sześć czasów w ms. Obejmują one narzut przeglądarki oraz odpytywania. Nie są wynikiem z P30.

Na fizycznym P30 wybierz profil P30, włącz animację i sprawdź kolejno pogodną noc, deszcz i burzę. Po rozgrzewce obserwuj przez minutę liczbę klatek, odstęp w ms i rozmiar bufora, również podczas obrotu kamery. Porównaj z Auto i uzyskaj ślad prezentacji klatek w narzędziach wydajności przeglądarki. Sprawdź powrót po ukryciu strony i zmianie orientacji.

## Edytor i Classic

Uruchom `python3 scripts/test-editor.py` po zbudowaniu obu modułów. Test Chromium na syntetycznym widoku sprawdza zmianę języka, zdarzenie config-changed, zachowanie obcych pól, obraz Canvas 2D, przejście do WebGL, Glass/Frosted, wyłączenie tła, przywrócenie właściwości stylu oraz listę zakładek i zmianę użytkownika. Na urządzeniu HA sprawdź edytor w trybie edycji karty oraz powrót z Ustawień do zaznaczonej zakładki. Po zmianie modułów odśwież całą stronę.

Test `python3 scripts/test-sync.py` używa dwóch izolowanych kontekstów Chromium i symulacji WebSocket HA. Obejmuje synchronizację profilu, konflikt i błąd zapisu. Na fizycznych urządzeniach otwórz tę samą instancję i konto, zaznacz zakładkę testową w Weather Lab, zapisz i sprawdź odbiór bez przeładowania. Test pacing obejmuje również desktopowe Auto z krótkimi i długimi przeciążeniami.

Uruchom `python3 scripts/test-navigation.py`. Test Chromium używa syntetycznych zdarzeń dotykowych, widoku HA i rzeczywistych powierzchni Canvas 2D i WebGL na SwiftShaderze. Wymusza animację programową tylko w teście. Sprawdza granice listy, ukryte zakładki, subview, tryb edycji, suwak, gest pionowy, krawędź, ustawienie swipe, ograniczenie ruchu, animację układu, zachowanie kontekstu i zwolnienie zasobów. Na fizycznym urządzeniu zweryfikuj także gest szuflady HA, historię przeglądarki i szybkie przejścia Cielo WebGL → Klasyczny → Ustawienia → Klasyczny.

## Pomiar i rzeczywista wymiana elementów widoku

- `python3 scripts/test-tab-swap.py` klika zakładki w Chromium, usuwa poprzedni hui-view i po 80 ms montuje nowy lub poprzednio używany widok. Sprawdza przesunięcie i krycie obu warstw w 0, 400 i 800 ms oraz sprzątanie kopii.
- `python3 scripts/test-diagnostics.py` wykonuje pomiary deszczu w emulowanych oknach 360×780 (P30), 390×844 (Auto) i 1920×1080 (lite i Classic). Włączenie animacji programowego WebGL jest wymuszone wyłącznie w teście. To sprawdzenie instrumentacji, nie porównanie wydajności urządzeń.
- Na każdym fizycznym urządzeniu uruchom pomiar dla pogodnej nocy, deszczu i burzy. Zachowaj silnik, jakość, rozmiar bufora, FPS, P95 i liczbę opóźnień. Dla Auto powtórz po stabilizacji jakości. Ocenę przejść wykonaj oddzielnie przy kliknięciu i swipe, również z ograniczeniem ruchu.

### Raport przejść na urządzeniu
W Weather Lab rozwiń „Diagnostyka przejść” (Tab diagnostics) w prawym górnym rogu i wybierz „Wyczyść”. Bez odświeżania przejdź z Cielo WebGL do Klasycznego i z powrotem trzy razy. Za pierwszym razem odczekaj dwie sekundy po każdym kliknięciu, potem spróbuj szybkiego powrotu i swipe. Użyj „Kopiuj”. W razie braku dostępu do schowka skopiuj zaznaczony tekst ręcznie.

Czas w ms liczony jest od uruchomienia strony. Numer po # łączy wpisy danego przejścia. Porównaj click lub swipe, zdarzenia historii, snapshot (kopia treści), park i connect (cykl karty), wait (oczekiwanie na zgodny widok), start, sample (rzeczywisty styl i rozmiar elementu), layout replaced, cancel, finish oraz timeout. Anulowanie przy szybkiej zmianie jest oczekiwane. Samo finish nie gwarantuje widoczności na ekranie. Ostatnie 120 wpisów zostaje w pamięci strony do wyjścia z laboratorium lub przeładowania. Raport nie jest wysyłany automatycznie.

Test python3 scripts/test-landscape.py sprawdza zróżnicowanie kolorów Classic i różnicę między kadrami Physical Sky z terenem i bez niego. Opcjonalny argument to ścieżka PNG do porównania obu pasm krajobrazu.

### Obserwacja przejść na DOM
Panel diagnostyki z modułu Weather Lab mierzy położenie warstw i pierwszej znalezionej karty po 100, 390, 860 i 1400 ms. To planowane opóźnienia, rzeczywisty czas podaje początek wpisu. Wartości layout, card i exit podają położenie x,y, rozmiar i krycie własne elementu. Znak minus oznacza brak elementu. Komunikat outside profile oznacza pominięcie animacji przez moduł laboratorium, niezależnie od innych modułów. Przed przejściem na inny dashboard skopiuj wynik. Pomiar nie zmienia profilu, konfiguracji widoków ani trybu animacji.

- python3 scripts/test-cached-tabs.py sprawdza cztery przełączenia przy dwóch hui-view zachowanych w drzewie.
- python3 scripts/test-lab-regression.py sprawdza obserwację bez profilu, ruch i powtarzalność chmur oraz oba silniki lokalnego podglądu.

Test python3 scripts/test-tab-pixels.py w Chromium odtwarza kolejność 1 → 2 → 3 → 4 → 2 → 1 → 0 na stałym tle. Po rozpoczęciu animacji zatrzymuje ją w 400 ms i odczytuje kolory kart z obu stron zrzutu. Osobny przebieg na symulowanej ścieżce DOM sprawdza poprzednie krycie. Test tab-swap uwzględnia również sekcję ukrytą przez CSS bez odłączenia od strony.

### Widoczność stałej warstwy WebGL
Uruchom python3 scripts/test-layer-visibility.py. Test używa Chromium i programowego WebGL2. Odtwarza nieprzezroczyste tło aplikacji oraz hui-view-container z natywnym hui-view-background na poziomie -1. Sprawdza obraz Physical Sky, a następnie kontrolowane kolory klatek przez sześć przełączeń. Odczytuje piksele również w przerwie bez hui-view, sprawdza widoczność i klikanie kart oraz niezasłonięty nagłówek i panel boczny. Po wyjściu sprawdza usunięcie warstwy i cofnięcie zmian właściwości stylów. To test kompozycji obrazu w odtworzonej strukturze HA. Nie jest pomiarem fizycznego GPU ani bezpośrednim testem aplikacji użytkownika.

### Całe przejście
Test layer-visibility obserwuje każdą klatkę requestAnimationFrame przez 1,4 s na przejście. Dodatkowo rejestruje zmieniające się klatki kompozytora Chromium przez Page.startScreencast z everyNthFrame=1 i sprawdza ich piksele. W sześciu przejściach uwzględnia 100 ms ukrycia hui-view-container oraz jego odtworzenie podczas trzeciej zmiany. Sprawdza stan rodzica płótna, widoczność, kliknięcia kart i cofnięcie stylów natywnego tła po wyjściu.

W Weather Lab wpis canvas pokazuje kolejno widoczność według CSS, rozmiar bufora oraz położenie x i y. canvas audit podsumowuje wszystkie próbki RAF w czasie przejścia. hidden liczy wykryte ukrycia, resizes zmiany rozmiaru bufora, moved zmiany rodzica płótna, a max-gap najdłuższy odstęp próbek. Zerowe liczniki nie potwierdzają braku zasłonięcia innym elementem ani prezentacji każdej klatki przez ekran. Diagnostyka przeglądarki nie odczytuje bufora GPU.

### Wspólne zasoby Classic i Weather Lab
Uruchom python3 scripts/test-shared-navigation.py. Test ładuje produkcyjny moduł Classic oraz moduł interfejsu laboratorium w kolejności odpowiadającej zasobom HA. Odtwarza sześć przełączeń bez przeładowania. Sprawdza liczbę kopii starego widoku, piksel tła i położenie rzeczywistej karty w połowie ruchu. Powtarza scenariusze na symulowanej ścieżce DOM z profilem konta, własną konfiguracją Classic, wyłączonymi animacjami i brakiem konfiguracji. Kontrolny element inert innego komponentu pozostaje na stronie.

Przed poprawką drugie przejście tworzyło dwie kopie. Nieruchoma kopia Classic z czarnym tłem pozostawała nad animacją laboratorium do upływu 1900 ms. Wpis compat removed legacy replica oznacza usunięcie tej konkretnej kopii przez moduł Weather Lab. Nie oznacza restartu WebGL.


### Globalna poprawka przejść
Moduł Classic tworzy kopię starej zakładki tylko przy istniejącej konfiguracji przejścia. Przy braku konfiguracji lub opcji off usuwa własną pozostałą kopię. Współdziałanie obu modułów sprawdza test-shared-navigation w pięciu wariantach, po sześć zmian w każdym. Profil z modułu Weather Lab może sterować animacją również na dashboardzie DOM. Dashboard bez animacji pozostaje bez animacji.


### Ciągłość na dashboardzie objętym profilem
Uruchom python3 scripts/test-webgl-tabs.py dashboard-dom oraz python3 scripts/test-layer-visibility.py dashboard-dom. Pierwszy test sprawdza tożsamość obiektów WebGL i zachowanie ustawień sceny, drugi widoczność podczas wymiany widoku i kontenera HA. Dodatkowy argument legacy w teście layer-visibility odtwarza starszy układ z div#view. Pomiar kończy się po upływie co najmniej 1,4 s i zakończeniu bieżącej animacji, żeby objąć również dłuższe przejścia profilu DOM.


Test editor sprawdza brak przycisku testu wydajności, brak funkcji pomiarowej i ukryty status renderera w zwykłym trybie. Test diagnostics otwiera stronę z dwb_debug, aby świadomie włączyć pomiar. Tryb debugowania nie jest wymagany do działania automatycznego doboru jakości, który korzysta z własnych próbek czasu klatek.


## Kreator pierwszego uruchomienia

`python3 scripts/test-onboarding.py` odtwarza WebSocket HA i uruchamia prawdziwy formularz kreatora w Chromium. Sprawdza brak zapisu przed kliknięciem, PL/EN na telefonie, wybraną encję i silnik, utworzenie dashboardu z menu, ponowną instalację i dowolną nazwę istniejących ustawień, kolizję adresu, błąd zapisu, utratę odpowiedzi po zapisie, wznowienie pustego dashboardu, brak pogody, brak administratora, zmianę konta, limit czasu przy braku odpowiedzi, odłożenie i ręczny powrót. Zrzuty kreatora odtworzysz przez `DWB_CAPTURE_DIR=docs/screenshots python3 scripts/test-onboarding.py`.

Test nie tworzy dashboardów w prywatnym HA. Przed sprawdzeniem rzeczywistej pierwszej instalacji zachowaj istniejący dashboard albo użyj instancji testowej. Kontrola kreatora na koncie bez administratora nie powinna wykonać żadnego zapisu. Browser-only plugin może uruchomić kreator dopiero po otwarciu dashboardu i wczytaniu zasobu, a nie w chwili pobierania plików przez Marketplace.


## Warianty krajobrazu

`python3 scripts/test-landscape.py` sprawdza oba warianty Classic i Physical Sky, różnicę terenu od pustego kadru, przyciemnienie nocne Classic i ponowne wykorzystanie geometrii po zmianie światła. Testy `test-editor.py`, `test-sync.py` i `test-camera.py` obejmują wybór, zapis profilu, przekazanie do drugiej przeglądarki oraz scenery 1/2. `test-weather.py` nadal sprawdza spadek kontrastu terenu przy małej widoczności, a `test-context.py` identyczną klatkę po odtworzeniu WebGL1/2.

Ocena wyglądu jest osobnym krokiem: w `experimental/index.html` porównaj wzgórza i góry w obu silnikach, z wyłączonymi kartami, w dzień, o świcie, nocą i w deszczu. Na SwiftShaderze wyłącz „Animacja”, żeby obejrzeć rzeczywisty shader zamiast fallbacku Canvas 2D. Te przebiegi nie zastępują pomiarów sprzętowych telefonu i P30 ani akceptacji wizualnej użytkownika.


Test `test-lab-regression.py` steruje też suwakiem azymutu na stronie podglądu: porównuje piksele terenu przy 0°, 90° i 360° w obu silnikach. Sprawdza powrót do tego samego obrazu przy pełnym obrocie i zachowanie obiektu renderera WebGL. Działa na statycznych klatkach SwiftShadera, bez odtwarzania sprzętowych FPS.


Test landscape sprawdza dodatkowo profil górski w 32 kierunkach: małe różnice wysokości blisko obserwatora i większą średnią wysokość pasm w oddali. To test kompozycji proceduralnego terenu, nie walidacja rzeczywistej topografii. Oceniając światło, rozróżnij ciemne skupiska lasu od cieni — lokalne cienie chmur na gruncie nie są jeszcze wdrożone.


### Sezon i pomiar śniegu na podłożu

`python3 scripts/test-land-state.py` sprawdza konwersję mm/cm/m/in/ft, procenty, nieznane jednostki, braki, wartości ujemne, poprawne zero, priorytet czujnika i fallback weather. Testuje odwrócenie sezonów na półkulach, brak sztucznej zimy na równiku i brak automatycznej pokrywy od śnieżycy/mrozu. Odczytuje obrazy lata, zimy, jesieni i śniegu z rzeczywistych shaderów WebGL1/2 oraz Canvas 2D. Sprawdza różnice zieleni, rozjaśnienie przez pokrywę i brak malowania bufora Classic co klatkę tylko wskutek upływu 100 ms.

Test editor wybiera czujnik i w rzeczywistym Classic sprawdza zmianę obrazu po pomiarze zero. Test camera sprawdza aktualizację `weather.snow_depth` 10 → 0 w adapterze HA. Test sync przenosi wybór czujnika między dwoma magazynami przeglądarek. To odtworzenie API HA i programowy WebGL, bez prywatnych danych HA i bez walidacji meteorologicznej.


### Wspólny teren SRTM i Classic






### Porównanie kosztu i identyczności obrazu

`python3 scripts/test-render-cost.py --save work/reference` zapisuje 36 surowych buforów RGBA i próbki czasu. `--compare work/reference --report work/after.json` wymaga zgodności każdego bajtu, a następnie porównuje mediany czasu. Zestaw obejmuje WebGL1/2, góry/wzgórza, trzy pory dnia, dwa azymuty i pokrywę śnieżną nocą oraz Classic w trzech porach i obu wariantach. WebGL używa medium przy rozmiarze żądanym 384×240, a Classic 640×400. Skrypt nie zmienia jakości, aby uzyskać wynik.

Do odtworzenia wersji sprzed pierwszej optymalizacji pobierz przez `git show 147385c:experimental/ha-cielo-lab.js` i analogicznie ha-lab-ui.js do plików sky-before.js / ui-before.js w katalogu roboczym. Opcja `--source-dir` wczytuje te dwie kopie; `--save` tworzy z nich odniesienie dla bieżącego kodu.

Każdy przypadek jest rozgrzewany, a następnie mierzony pięć razy. Czas WebGL obejmuje synchroniczny odczyt piksela po zleceniu klatki, aby nie pomylić czasu samego wysłania polecenia z wykonaniem. Odczyt również ma koszt, więc nie jest to czysty timer GPU ani tempo prezentacji ekranu. Nie uruchamiaj równolegle innych testów. Wyniki poniżej rozdzielczości zegara są oznaczane zamiast dzielenia przez zero. SwiftShader sprawdza poprawność i względny koszt w środowisku testowym; pomiar GPU telefonu/P30 jest osobnym krokiem.


Opcja `--classic-only` pomija tworzenie kontekstów WebGL i pozwala zmierzyć CPU Classic bez pracy i zwalniania zasobów SwiftShadera w tle. Dla uczciwego porównania uruchom ją zarówno dla zapisu odniesienia, jak i dla `--compare`. W pomiarze CPU porównuj osobno tworzenie geometrii, kolorowanie po zmianie światła/pogody i używanie gotowego bufora. Oszczędności pierwszych dwóch operacji nie są równoznaczne ze wzrostem FPS każdej klatki animacji chmur.


### Cache chmur i dane tłumaczeń

`python3 scripts/test-cloud-cache.py --source work/ui-before.js --save work/cloud-reference` tworzy odniesienie z modułu przed optymalizacją (np. `git show 3e0b4ec:experimental/ha-lab-ui.js`). `--compare work/cloud-reference --report work/cloud-after.json` porównuje każdy bajt 36 tekstur: dwie warstwy, trzy zachmurzenia, dzień/świt/noc i burzę włączoną/wyłączoną. Test kontroluje też ponowne użycie tych samych pól przy zmianach parametrów i rozmiar cache, a następnie mierzy pięć próbek ponownego przygotowania tekstury po rozgrzaniu. Przed pomiarem wykonuje odczyt danych Canvas. Zysk dotyczy tej operacji, nie FPS całej animacji. Nie uruchamiaj równolegle innych testów wydajności.

`python3 scripts/test-packed-translations.py` importuje rzeczywisty moduł w Chromium i porównuje cały słownik z czytelnym źródłem Classic. Test release-package obejmuje też uruchomienie pakietu po odczycie spakowanych danych. `test-render-cost.py` nadal kontroluje 36 kadrów terenu po optymalizacji przerywania cieni.


### Koszt i dokładność chmur Physical Sky

Zachowaj moduł sprzed zmiany, np. `git show 1412ce1:experimental/ha-cielo-lab.js > work/cloud-before.js`. `python3 scripts/test-physical-cloud-cost.py --source work/cloud-before.js --save work/cloud-reference` zapisuje obrazy i czasy odniesienia. Bieżący kod sprawdzisz przez `--compare work/cloud-reference --report work/cloud-after.json`. Uruchamiaj pomiary kolejno, bez innych testów obciążających GPU.

Zestaw obejmuje 45 kadrów: WebGL1/2, profile lite/low/medium/high i Cinema, 45% i 65% zachmurzenia, pochmurną pogodę, nocną burzę z błyskiem oraz referencyjne Cielo. Różne pory i przesunięcia wiatru kontrolują zmianę kształtu chmur. Każdy przypadek jest rozgrzewany i mierzony trzy razy z wymuszonym odczytem piksela. Cinema korzysta z istniejących ośmiu próbek statycznych i tej samej kolejności historii w obu przebiegach. Porównanie wymaga zgodności każdego bajtu, bez tolerancji obrazu. Koszt obejmuje również odczyt, nie jest czystym timerem GPU.

`python3 scripts/test-cloud-density.py --reference work/cloud-before.js` kompiluje dotychczasowy i nowy sampler w jednym shaderze kontrolnym. Sprawdza dokładną równość surowych gęstości dla obu trybów detail, ośmiu zachmurzeń (w tym 74,999% i 75%), dwóch przesunięć/czasów i WebGL1/2. Ujemne znaczniki istnieją tylko w shaderze testowym i liczą pominięte próbki; przed porównaniem odpowiadają zeru. Test wymaga zarówno widocznej chmury, jak i rzeczywistego użycia filtra, więc nie przechodzi na pustym obrazie.

### Uniformy high/Cinema i zegar podglądu

Zapisz wersję odniesienia poleceniem git show a7beded:experimental/ha-cielo-lab.js do pliku work/uniform-before.js. Uruchom python3 scripts/test-uniform-cache.py --reference work/uniform-before.js --report work/uniforms.json. Test wywołuje dotychczasową i nową metodę na tym samym rzeczywistym programie GL (high/sky, cinema/sky, cinema/cloud), porównuje getUniform po zmianach parametrów i liczy wywołania. Sprawdza brak wysyłania niezmienionych wartości, nowe tablice z tymi samymi liczbami, mutację wektora, azymut i zmiany całego stanu. Po rozgrzaniu mierzy naprzemiennie obie metody, siedem razy po 2000 aktualizacji. Oddziela stabilną pogodę z ruchem od zmiany całego stanu. Mierzony jest koszt CPU wysyłania parametrów, nie GPU ani FPS sceny. Nie obciążaj równolegle maszyny innymi testami.

Polecenie node scripts/test-preview-timing.mjs kontroluje 15 kombinacji ekranów 60/90/120 Hz i limitów 12/20/24/30/60, spóźnione klatki i reset statystyki. Jest to test sterowanego zegara, nie pomiar sprzętu. Test-lab-regression otwiera rzeczywisty podgląd, sprawdza jego licznik, limit Classic i jawne przejście na ten silnik przy software WebGL. Test-context sprawdza odtworzenie identycznej klatki po utracie WebGL1/2.

Opcja --tiers high cinema testu test-physical-cloud-cost.py pozwala ograniczyć porównanie obrazów i kosztu do tych profili. Pełny test nadal obejmuje 45 kadrów. Nie interpretuj wahań czasu SwiftShadera jako gwarancji zmiany FPS fizycznego GPU; kod shaderów tego etapu pozostaje identyczny.

### Timer GPU i pełny zapis obrazu

Uruchom `node scripts/test-gpu-timing.mjs`. Kontrolowany backend WebGL1/2 sprawdza niedostępne i gotowe wyniki, brak odczytu przed gotowością, disjoint przed/po odczycie, limit ośmiu zapytań i 32 próbek, zmianę rozmiaru/programu, utratę/odtworzenie kontekstu, cudze aktywne zapytanie, zwalnianie zasobów i brak rozszerzenia. To test protokołu, nie pomiar sprzętu.

`python3 scripts/test-gpu-renderer.py` używa rzeczywistego WebGL1/2 w Chromium. Sprawdza kolejność sekcji high/Cinema i identyczny bufor RGBA z włączonym i wyłączonym timerem. Jeśli rozszerzenie jest dostępne, wymaga prawdziwego wyniku zapytania; w przeciwnym razie kontroluje jawny brak wsparcia bez wymyślonych milisekund. Zwraca oznaczenie software, które nie jest wynikiem pomiaru fizycznego GPU.

`python3 scripts/test-render-overwrite.py` sprawdza 10 kadrów high/Cinema, WebGL1/2, z zachowaniem i bez zachowania bufora, przy różnych nieparzystych rozmiarach. Wypełnia bufor kolorem kontrolnym, renderuje bez clear i wymaga zgodności każdego bajtu z kadrem odniesienia. Liczy też brak czyszczeń domyślnego framebufferu. Inicjalizacja historii Cinema pozostaje obowiązkowa.

Pełne 45 obrazów porównaj przez test-physical-cloud-cost z modułem odniesienia ea41d51. Test-lab-regression obejmuje przełącznik pomiaru GPU oraz opis braku pomiaru w Classic/fallback. Test-diagnostics obejmuje wynik GPU w raporcie panelu; napisy timera PL/EN sprawdza test protokołu. Uruchomienie z argumentem P30 symuluje jego ekran i cel, nie jego sprzęt. Nie wykonuj pomiarów wydajności równolegle. Do wniosków o FPS telefonu i komputera potrzebne są ich lokalne wyniki z tym samym profilem, rozmiarem i trybem animacji.

### Stabilne Auto i pakowanie danych

`node scripts/test-auto-stability.mjs` używa rzeczywistej klasy z wygenerowanego modułu i sterowanego zegara. Sprawdza dłuższy awans z/bez GPU, wymagany zapas, odrzucanie skoków i rozgrzewki, nieudany awans oraz pięciominutową blokadę, pauzę, ograniczenia mobilne i spadek wydajności bez fence. To symulacja czasu, nie test fizycznego telefonu.

`python3 scripts/test-auto-integration.py` otwiera rzeczywistą kartę i podgląd, kontrolując draw/fence i wejście GPU. Sprawdza jedną próbę awansu i wycofanie zamiast oscylacji, reakcję na GPU mimo płynnych odstępów, zachowanie renderera/czasu, współdzielony timer, brak rozszerzenia i powrót do ręcznego high. Renderowanie w tych scenariuszach jest celowo kontrolowane — wyniki nie oznaczają sprzętowych FPS.

`node scripts/test-gpu-timing.mjs` sprawdza także minimum próbek i świeżość liczoną od zlecenia, w tym stary wynik odebrany dopiero teraz. `python3 scripts/test-packed-orbit.py` porównuje wszystkie wyrazy tablic i bajty katalogu HYG po rzeczywistym rozpakowaniu w przeglądarce. `python3 scripts/test-moon.py` (PyEphem) kontroluje efemerydy i librację. W teście Node występują jawne atrapy HTMLElement/window/customElements, bez emulowania rendererów.

Po zmianach Auto uruchom też pacing, sky, context, lab-regression, release-package i webgl-tabs. Kontroluj zachowanie 12 dotychczasowych skrótów obrazów i dokładność źródeł shaderów. Pakowanie GLSL rozumie również poprzedni format modułu, aby porównania z wcześniejszymi wersjami pozostały możliwe.

### Ochrona UI i pioruny podglądu

`node scripts/test-ui-load.mjs` kontroluje Long Tasks, odjęcie własnego renderowania, zapas GPU, nawigację, brak API i zwalnianie obserwatorów. Rozszerzony test-auto-stability sprawdza słabe FPS przy zdrowym GPU, znane obciążenie UI bez timera, brak awansu podczas interakcji i pierwszeństwo rzeczywistego GPU. Test-auto-integration sprawdza połączenie tych wejść w karcie oraz rzeczywisty wpis Long Task w Chromium po kontrolowanym zadaniu CPU; nie jest to pomiar produkcyjnego HA.

`python3 scripts/test-storm-preview.py` otwiera rzeczywistą stronę, steruje zegarem i kontroluje parametry wysyłane do WebGL/Classic. Sprawdza burzę, inną pogodę, pauzę i reduced motion. Draw jest tam kontrolowane. `python3 scripts/test-storm-pixels.py` renderuje natywne bufory Chromium/SwiftShadera: WebGL1/2, Cinema w dzień i noc oraz Classic. Wymaga zauważalnego wzrostu jasności pikseli po impulsie i kanale. Nie oznacza to walidacji fizyki piorunów ani FPS telefonu.

Timer może zwracać obiekt callbacków również bez aktywnego zapytania GPU, aby mierzyć przedział własnego submit. Test-gpu-timing sprawdza wtedy brak nowych zapytań i brak wymyślonych wyników. Odczyty zapytań nadal czekają na dostępność i odrzucają disjoint.


### Roślinność wzgórz i łąk

`python3 scripts/test-landscape.py` wymaga obecności polan, przejść i gęstych zagajników, zmiennej faktury trawy, skończonych danych oraz zachowania rozmiaru i ponownego użycia cache. Testy land-state oraz lab-regression sprawdzają pory roku, śnieg i azymut obu silników.

Porównanie z wcześniejszym buildem: zapisz baseline przez `test-render-cost.py --save KATALOG`, a następnie uruchom `test-render-cost.py --compare KATALOG --hills-change`. Ten tryb dopuszcza i wymaga zmian łąk, ale wymaga identycznego nieba oraz wszystkich kadrów gór. Obejmuje 36 obrazów WebGL1/2 i Classic, dzień, świt, noc, śnieg i różne azymuty. Bez `--hills-change` nadal obowiązuje pełna identyczność RGBA. Mediany obejmują synchronizację odczytem; SwiftShader nie jest sprzętowym pomiarem GPU.


### Siatki roślinności Physical Sky

`python3 scripts/test-physical-plants.py` renderuje rzeczywiste siatki w WebGL1/2, porównuje osobno wyłączenie drzew i trawy, sprawdza poprawność GL oraz zwolnienie programów i buforów. `--capture PLIK.png` zapisuje kadr WebGL2 high; `--quick` ogranicza test do tego wariantu. W teście WebGL2 wymuszane jest Cinema, jeśli SwiftShader obsługuje bufor float; wynik pokazuje profil faktyczny. WebGL1 poprawnie przechodzi z Cinema na high. To walidacja oprogramowania, nie test fizycznej karty GPU.

`python3 scripts/test-hills-height.py` porównuje wysokości CPU z kodowanym 24-bitowo wynikiem GPU w 4096 punktach, osobno WebGL1/2. Test-context wymaga odtworzenia siatek i identycznej klatki po utracie kontekstu. Test-webgl-tabs używa wzgórz i wymaga zachowania także tego samego obiektu roślinności przez sześć przełączeń. Test-lab-regression sprawdza kamerę 0/90/360 oraz wyłączanie/włączanie roślinności bez tworzenia nowych zasobów.

`test-render-cost.py --compare KATALOG --physical-hills-change` dopuszcza wyłącznie zmiany łąk WebGL. Wszystkie obrazy Classic, góry i górna połowa kadru muszą pozostać identyczne. Test pakietu wymaga czterech plików JS i lokalnego załadowania fabryki roślinności przez jeden zasób wejściowy. Test-packed-orbit sprawdza teraz również każdy bajt HYG po nowym pakowaniu. Zachowaj test-sky z 12 referencyjnymi skrótami, build --check, node --check i diff --check.

W podglądzie do oceny sprzętowej wybierz stały profil, pogodę, godzinę i rozdzielczość; porównuj „Roślinność 3D (Physical)” przy włączonym pomiarze GPU. Nie porównuj różnych poziomów Auto ani rozdzielczości. Pierwszą kompilację i rozgrzewkę pomiń; podaj renderer, profil, rozmiar i liczbę próbek. Brak rozszerzenia pomiarowego lub wynik SwiftShadera nie potwierdza kosztu sprzętowego.


### Przycinanie siatek przy krawędzi kadru

`python3 scripts/test-plants-clipping.py` renderuje medium WebGL1/2 w dziewięciu ustawieniach: pionowe 137° oraz sąsiednie 136°/138°, poziome 137°, 0°/1°/180°/359°/360°. Rozmiary podane do resize są skalowane zgodnie z rzeczywistym profilem medium. Test porównuje roślinność włączoną/wyłączoną przy identycznym czasie i pogodzie. Na podstawie rzeczywistych wierzchołków modeli oraz wszystkich instancji wyznacza konserwatywną maksymalną wysokość ekranową roślinności. Powyżej tej granicy nie może zmienić się ani jeden piksel nieba; siatki muszą jednocześnie pozostawać widoczne w dolnej części kadru.

`--quick` odtwarza tylko pionowe 137° na WebGL2; `--capture PLIK.png` zapisuje kadr. `--source PLIK.js` umożliwia kontrolę wcześniejszego modułu bez zmieniania bieżącego buildu. Wersja z 2be0a3f odtwarza ukośny pas i zmienia 3487 pikseli powyżej granicy siatek w kadrze 252×476. Jest to test natywnego renderowania SwiftShaderem, a nie fizycznego telefonu. Po zmianie przycinania uruchom również physical-plants, context, lab-regression i release-package.


### Kształt i zróżnicowanie roślinności

`node scripts/test-plant-models.mjs` wymaga skończonych danych, poprawnych normalnych i kierunku trójkątów na koronie, pniu i rozwidleniach, a także limitu 334/122/42 trójkątów dla bliskiego/dalekiego modelu/trawy. Aktualne modele mają 324/118/42. To kontrola geometrii i światłocienia, nie ocena estetyczna.

Test-physical-plants ma dodatkowo `--yaw STOPNIE` oraz `--portrait`. Domyślnie ustawia teraz jawnie 0° (północ), zamiast domyślnej kamery astronomicznej skierowanej ku równikowi. Przykład kontroli telefonu: `python3 scripts/test-physical-plants.py --quick --yaw 137 --portrait --capture KADR.png`. Porównuj obrazy z tym samym jawnym azymutem, FOV, czasem i rozmiarem. Różnych skrótów z dawnej kamery południowej i bieżącej północnej nie należy traktować jako regresji.

Granica siatek w test-plants-clipping uwzględnia teraz maksymalne poszerzenie 1,3 oraz konserwatywny promień pochylenia 0,15 wysokości modelu. Po zróżnicowaniu drzew nadal wymaga zera zmian nieba ponad tą granicą we wszystkich 18 przypadkach. Nie należy usuwać tej regresji przy dalszej zmianie modeli.


### Podszyt i zachowanie istniejącego układu

Test-plant-models obejmuje teraz również krzew: 72 trójkąty, normalne i winding. Test-physical-plants renderuje cztery warianty masek, aby osobno wykazać widoczność drzew, trawy i krzewów; sprawdza też populację, najwyżej 712 instancji całej sceny i najwyżej cztery wywołania instancingu. Test-plants-clipping wyznacza granicę nieba również z modelu krzewu. Context, lab-regression i webgl-tabs muszą objąć czwarty model i jego bufory bez restartowania kompozycji.

Porównanie z wcześniejszym modułem powinno używać dwóch klas roślinności na identycznym głównym rendererze. Porównuj 8-elementowe rekordy instancji: wszystkie 196 starych drzew muszą wystąpić w nowym układzie, a rekordy 180 kęp trawy muszą być identyczne. Dopiero potem porównuj naprzemienne czasy z rozgrzewką, przy tym samym jawnym azymucie, FOV i rozmiarze. Mniejsza liczba trójkątów pojedynczego krzewu nie zastępuje pomiaru większej populacji.

### Fotograficzne materiały i ciągłe pokrycie Physical Sky

`python3 scripts/test-ground-materials.py` porównuje 256 punktów pola lasu CPU/GPU w WebGL1/2, sprawdza jego zakres, tekstury i fallback bez fabryki materiałów. Test nie pozwala na żądania HTTP. `test-context.py` sprawdza również utworzenie nowych tekstur po utracie kontekstu i ich zwolnienie. Dla filtrowanych mipmap dopuszcza najwyżej 1/255 różnicy kanału w mniej niż 0,1% bajtów, wyłącznie w dolnych 45% obrazu; alfa i niebo muszą być identyczne. Większa zmiana nadal powoduje błąd. W SwiftShader obserwowano różnice zaokrąglenia niewielu kanałów, dlatego nie należy deklarować zgodności całej klatki bajt w bajt.

Nowa kompozycja zastępuje układ 712 instancji: limit ochronny testu to 44000 instancji całego świata (wynika z maksymalnej liczby kandydatów), nadal cztery wywołania instancingu i cztery modele. Nie wymagamy już zachowania pozycji dawnych 196 drzew. Zachowujemy testy normalnych/winding, widoczności poszczególnych grup i braku artefaktów nad granicą siatek we wszystkich 18 kamerach WebGL1/2. Testy software nie potwierdzają płynności fizycznego telefonu.

Test-webgl-tabs zachowuje teraz także tożsamość obiektu materiałów i obu tekstur przez sześć kolejnych przejść; nie wystarcza już zachowanie samego programu i płótna.

### Cienie koron i wygładzanie geometrii

`python3 scripts/test-canopy-shadows.py` tworzy kontrolowaną pojedynczą koronę. W WebGL1/2 sprawdza przeniesienie cienia na drugą stronę po odwróceniu kierunku światła, brak cienia po stronie nasłonecznionej, przypadek światła pionowego, światła pod horyzontem i wyłączonej roślinności. Sprawdza też gotowość mapy i aktywnego uniformu już przy pierwszej klatce rzeczywistej sceny. Nie wykonuje żądań HTTP.

Testy kontekstu, materiałów, pakietu i przejść obejmują teraz trzy tekstury podłoża. Test przejść zachowuje ich tożsamość. Budżety modeli w teście normalnych i windingu zostały zwiększone dla świadomie gęstszej geometrii (rzeczywiste liczby: bliski 870, dalszy 322, trawa 144, krzew 168 trójkątów). Limit liczby instancji pozostaje 44000; nie zwiększamy populacji całego świata na potrzeby gęstszych źdźbeł w jednej kępie.

Test-physical-plants raportuje rzeczywiście przyznane `antialias`, zamiast zakładać wsparcie MSAA. Opcja `--hour GODZINA` zmienia godzinę UTC kadru kontrolnego. Przykład pionowej kontroli wieczornej: `python3 scripts/test-physical-plants.py --quick --hour 17 --yaw 137 --portrait --capture KADR.png`. Zachowano 18 kamer kontroli geometrii nad niebem oraz referencje shaderów nieba; MSAA nie zmienia budżetów ani algorytmu chmur.

Test cieni porównuje także bajtowo mapy dwóch nakładających się koron po odwróceniu kolejności wejścia. Łączenie musi być niezależne od kolejności; kwantyzacja wysokości dopiero po rasteryzacji całego pola zapobiega kumulowaniu błędów w obszarach nakładania.

### Regresja wzgórz i koron przy 203°

`python3 scripts/test-hills-background.py` używa znacznika odległości rzeczywistych trafień terenu. Przy 203°, medium, FOV 1,1 i obszarze CSS 504×951 (bufor 252×476 przy DPR 1) sprawdza w WebGL1/2, że nowy dalszy plan zwiększa liczbę widocznych trafień powyżej 3 km względem tej samej sceny z wyłączonym wyłącznie dalekim składnikiem wysokości. Przykładowe kolory obrazu nie zastępują tu pomiaru odległości. Roślinność jest wyłączona, by mierzyć sam teren.

Test-hills-height obejmuje obecnie obszary 3,2 i 16 km, aby porównać CPU/GPU również poza lokalnymi stanowiskami roślin. Test-plants-clipping ma dodatkowy pionowy przypadek 203°, łącznie 20 kamer/kontekstów. Model geometryczny nadal musi spełniać testy normalnych i windingu; bliski/dalszy model ma teraz 888/382 trójkąty.

Test-physical-plants ma opcje `--width` i `--height` dla poziomego kadru, zachowując domyślne 1440×900. Pozwalają sprawdzić pełne profile high/Cinema w mniejszym buforze funkcjonalnym. Taki przebieg nie jest porównaniem wydajności z dawnymi testami w innym rozmiarze; ocenę wyglądu wykonujemy osobno w rozdzielczości zgłoszenia.

### Regresje ruchomych cieni chmur

`python3 scripts/test-cloud-shadows.py` sprawdza medium/high w WebGL1/2 oraz rzeczywisty wymuszony Cinema WebGL2. Test kontroluje zakres transmisji, ruch osobno od wiatru i rozwoju w czasie, brak ponownego liczenia przy pauzie, identyczną mapę podczas obrotu oraz zgodność po ponownym jej wyliczeniu dla innej kamery. Punkty na jednym promieniu do światła muszą otrzymywać tę samą transmisję poniżej chmur; wyższy punkt wewnątrz warstwy nie może mieć mniejszej transmisji, a punkt nad wszystkimi piętrami ma być oświetlony. Sprawdzane są też góry, brak cienia niskiej warstwy przy pokryciu 0,005 i wyłączenie efektu przy bezchmurnym niebie.

W maksymalnie sześciu częściowo zacienionych punktach obu obszarów mapy wynik 32 próbek jest porównywany z 256 próbkami tych samych pól. To kontrola numeryczna wybranych promieni, nie globalna granica błędu ani fizyczna walidacja modelu. Test odtwarza mapę po utracie kontekstu medium w obu wersjach WebGL (najwyżej 1/255 różnicy kanału) i sprawdza zwolnienie tekstury, FBO i programu.

Testy kontekstu i przejść obejmują nowy obiekt cieni chmur oraz tożsamość jego tekstury. Test-physical-plants ma dodatkową opcję `--weather partlycloudy` do aktywnego sprawdzenia cieni na roślinności, z zachowaniem domyślnego `sunny`. Kontrole w mniejszych buforach nadal nie służą do porównywania sprzętowego FPS. Native porównanie włącz/wyłącz musi zachować identyczne piksele nieba i zmieniać jedynie powierzchnie.

`python3 scripts/test-gpu-renderer.py --cloud-shadows` wymusza ponowne liczenie mapy w każdym sprawdzanym przebiegu i potwierdza, że odbywa się ono wewnątrz pomiaru „sky”. Weryfikuje kolejność clouds/end/sky/end w Cinema, brak fikcyjnych czasów oraz identyczność pełnej mapy transmisji i kadru skierowanego nad grunt. Scena ma aktywny krajobraz, więc przebieg cieni rzeczywiście jest wykonywany, mimo kierunku kadru. Test bez tej opcji zachowuje wcześniejszy wariant.

Przy pierwszej próbie bardzo małego kadru 46×35 z widocznym teksturowanym gruntem odnotowano kilka różnic kanałów do 3/255 w pierwszym wierszu. Nie zwiększano tolerancji testu timera; oddzielono kontrolę jego danych i nieba od tego wrażliwego przypadku brzegowego. Przyczyny tej zmienności nie przesądzono. Pełne renderowanie PBR jest sprawdzane osobno przez testy kontekstu, sceny i natywne kadry.


### Koszt etapów bez zmiany zaakceptowanego krajobrazu

`node scripts/test-plant-culling.mjs` porównuje całą listę wysyłanych instancji z poprzednią selekcją, dla 123 kombinacji azymutu, pola widzenia i wysokości bufora. Kontroluje brak ponownego wysyłania przy tej samej kamerze. Pamięć kątów i odległości musi pochodzić z tych samych współrzędnych Float32; dodatkowe tablice Float64 nie zmieniają progów selekcji. Wypisywany mikrobenchmark dotyczy osobno niezmiennych obliczeń oraz 120 kolejnych selekcji kamery z mockiem GL (pięć serii, naprzemienna kolejność starej i nowej selekcji). Nie mierzy czasu GPU ani całej klatki.

`python3 scripts/test-physical-stage-cost.py --samples 5 --report /tmp/dwb-stage.json` mierzy osobno mapę cieni, niebo, teren bez siatek, roślinność i pełną scenę High/Cinema. Mierzy natywne zapytania GPU, jeśli rozszerzenie jest dostępne; w przeciwnym razie raportuje osobno czas ścienny z synchronizacją, a GPU pozostaje null. To kontrolowane buforowanie CSS 192×120, nie pomiar FPS interfejsu ani telefonu. Cinema jest wymuszone przy dostępności tekstur float; tryb snap resetuje historię. Etapów nie należy sumować: różnią się buforami i stanem pamięci podręcznej.

Opcja `--before /tmp/dwb-before` ładuje dodatkowo pliki `sky-before.js` i `plants-before.js`, np. zachowane przed zmianą z experimental/ha-cielo-lab.js i experimental/dwb-plants.js. Kolejność etapów i wersji jest przeplatana; raport zawiera wszystkie próbki, mediany oraz różnice pełnego RGBA i mapy transmisji. Sam benchmark raportuje różnice bez tolerancji i nie zastępuje testów regresji. Nie podmieniamy referencji obrazu, aby uzyskać korzystny wynik.


### Auto: ochrona jakości po Cinema i wolnym interfejsie

`node scripts/test-auto-stability.mjs` obejmuje szybki GPU bez hintu UI, długi start/kompilację, pojedynczy skok pomiaru, stałe przeciążenie GPU i brak timera. Pierwsze 4 s oraz 4 s po zmianie poziomu nie służą ocenie. Spadek wymaga trzech kolejnych okien przeciążenia GPU albo sześciu okien problemów klatek bez potwierdzenia GPU (okna około 2 s). Kolejne spadki dzieli co najmniej 20 s; awans daje 10 s ochrony przed natychmiastowym cofnięciem. Zachowano blokadę ponawiania nieudanego awansu przez pięć minut. Test przy 30 Hz na poziomie High/60 sprawdza pierwszą zmianę do High/30, bez utraty próbek chmur. Limity mobilne i tryb P30 pozostają osobne.

`python3 scripts/test-auto-integration.py` sprawdza prawdziwą kartę i stronę podglądu z kontrolowanym draw/fence/odczytem GPU, w tym ręczne Cinema → Auto z wolnymi callbackami i szybkim GPU bez hintu. Test podglądu serwuje również aktualny lokalny moduł roślinności; Auto musi mieć włączony timer przy odznaczonym polu diagnostyki. Kontrola Long Task korzysta z rzeczywistego PerformanceObserver. To test kontrolera w Chromium/SwiftShader, nie pomiar sprzętowej płynności Cinema. `python3 scripts/test-pacing.py` sprawdza dodatkowo kolejkę, docelowe tempo, reduced motion i rzeczywistą synchronizację WebGL2; zegar testowy uwzględnia dłuższą ochronę przed kolejnymi obniżeniami.


### Historia decyzji Auto w samodzielnym podglądzie

Panel „Diagnostyka Auto” zapisuje w RAM karty maksymalnie 80 wpisów i zachowuje opis startu ostatniej sesji Auto. Pokazuje osobno START, ROZGRZEWKA, SPADEK, AWANS oraz ocenę bez zmiany. START zawiera pointer:coarse, any-pointer:fine, maxTouchPoints, wybrany budżet oraz limit. Okno zawiera odczyt GPU faktycznie przekazany kontrolerowi, budżet ms, tempo callbacków, P95 odstępów, udział busy, sygnał UI, liczniki przed/po ocenie i blokady. GPU=— oznacza brak użytecznego odczytu, nigdy zastępcze 0 ms. Bieżący stan rozdziela rzeczywisty silnik i profil WebGL oraz pokazuje rozmiar bufora i stan timera. Pointer:coarse jest wskazówką wejścia, nie pomiarem wydajności ani dowodem, że to telefon.

Aby zgłosić problem: po aktualizacji odśwież podgląd, wybierz Auto, poczekaj na Low, rozwiń panel i wybierz „Kopiuj raport”. Skopiuj przed kolejnym odświeżeniem. Raport nie jest wysyłany automatycznie, nie korzysta z localStorage i nie obejmuje danych HA/lokalizacji. Przy niedostępnym schowku przycisk zaznacza tekst do ręcznego skopiowania.

`node scripts/test-auto-trace.mjs` porównuje cały stan kontrolera z diagnostyką i bez niej dla identycznych sekwencji: szybki GPU/UI, stałe przeciążenie, brak timera i dotykowy start Medium. Decyzje i liczniki muszą być identyczne; sprawdzany jest limit historii i zachowanie opisu START. `python3 scripts/test-auto-trace.py` uruchamia stronę Chromium z has_touch, kontrolowanym draw i brakiem rozszerzenia timera. Potwierdza Medium na starcie (bez SPADEK), limit High/30, aktywność Auto, kopiowanie i sekwencję High → Auto. Schowek jest kontrolowany w fixture; prawdziwa strona ma fallback do zaznaczenia tekstu. To test diagnostyki, nie benchmark urządzenia.


### Auto na dotyku po raporcie startowego Low

Dotykowe Auto zaczyna teraz od Medium (480000 pikseli, 30 FPS) i może awansować do High (950000 pikseli, nadal 30 FPS). Rodzaj wskaźnika nie jest już powodem limitu Medium. P30 zachowuje poziomy 1–2, startowy budżet 148000 pikseli i tempo 15 FPS. Desktop nie zmienia swoich budżetów. Bez timera awans nadal wymaga około minuty stabilnego tempa; samo wybranie Auto nie oznacza natychmiastowego High.

Test-auto-stability sprawdza start Medium, jeden awans do High przy callbackach 30 Hz bez timera, prognozę awansu GPU=5 ms z docelowym limitem 30 FPS, możliwość spadku przy stałych 10 Hz oraz niezmienny P30. Test-auto-trace.py sprawdza w przeglądarce raport auto-trace-2, START 3:medium i limit 4:high/30fps. Starszy raport auto-trace-1 ze startem 2:low oznacza poprzednią wersję lub pamięć podręczną.


### Awans Auto przy drobnych zakłóceniach zamiast idealnej serii

Auto kwalifikuje okno do awansu przy ponad 94% tempa docelowego, poniżej 8% busy, nie więcej niż 8% późnych odstępów (co najmniej jeden jest tolerowany) i P95 nie większym niż dwa okresy plus 0,5 ms. Nadal wymagane są brak rozpoznanego obciążenia UI/przeciążenia oraz zapas w prognozie GPU, jeśli timer jest dostępny. Dobre okno dodaje jeden punkt; małe zakłócenie poza tymi granicami odejmuje 0,25 zamiast kasować całą serię. Faktyczne przeciążenie albo brak prognozowanego zapasu zerują punkty. Awans może nastąpić wyłącznie w aktualnie dobrym oknie, z zachowaniem blokad czasowych, limitu i pięciominutowej ochrony przed ponawianiem nieudanego awansu. P30 zachowuje poprzednie wymagania i zerowanie serii.

`node scripts/test-auto-promotion-report.mjs` wykorzystuje 30 pierwszych anonimowych agregatów zgłoszenia Medium (FPS/P95/busy oraz czas okna). Lista odstępów jest syntetyczna, bo raport nie zawierał surowych klatek. Sprawdza blokadę poprzedniej reguły (najwyżej 11 punktów) oraz awans nowej do High/30 w ostatnim oknie, 74014 ms. Nie jest to dokładny replay GPU ani gwarancja czasu awansu na telefonie. Test kontroluje też częściowy spadek punktacji i zakaz awansu podczas UI lub przeciążenia mimo wcześniej zgromadzonych punktów. Diagnostyka auto-trace-3 pokazuje licznik `awans=przed→po/próg` oraz rzeczywistą prognozę kontrolera; bez timera pisze „brak timera”, nie sugeruje zmierzonego zapasu.


### Osiągnięty limit Auto

W auto-trace-4 bieżący stan i okna po osiągnięciu maksymalnego poziomu pokazują `awans=osiągnięto limit` oraz `prognoza=nie dotyczy (limit)`. Nie ma wtedy licznika punktów ani blokad kolejnego awansu/ponowienia. Pozostają metryki GPU/klatek, dowody przeciążenia i blokada spadku. Samo naliczanie stabilności na szczycie jest wyłączone wyłącznie w Auto; progi i wybór profili, czas pierwszego awansu i P30 nie zmieniają się. Po spadku wraca licznik poniżej limitu, a prognoza okna przejścia mówi `ocena po spadku`, zamiast wykorzystywać wcześniejszy brak następnego poziomu jako dowód zapasu.

Test-auto-trace.mjs sprawdza desktop i dotyk, z timerem i bez, zero punktów przez 90 s na maksymalnym poziomie, treść raportu oraz spadek i ponowne naliczanie poniżej limitu. Test-auto-trace.py w kontrolowanej przeglądarce ustawia osiągnięty poziom, sprawdza bieżący komunikat i raport kopiowany do schowka oraz wyzerowanie niewykorzystanego licznika. To test stanu i interfejsu; nie skracamy zegara awansu ani nie twierdzimy, że jest to sprzętowy pomiar 90 s.


### Selekcja całych roślin za terenem

`node scripts/test-plant-occlusion.mjs` porównuje populację, dane instancji i geometrię z wariantem bez wymaganej precyzji, sprawdza pełną populację mapy cieni i zerowe maski fallbacku. Kontroluje dolne granice na 54000 punktach oraz wszystkie ponad 3 mln wierzchołków 2782 zakwalifikowanych modeli: obwiednię, próbkę marszu położoną przed punktem i ponad 2 m zasłonięcia. To test numeryczny obecnego deterministycznego terenu i modeli, uzupełniający rozumowanie o obwiedni; nie zastępuje natywnego renderowania. Test modeli i dotychczasowej selekcji nadal obowiązują.

`python3 scripts/test-plant-occlusion.py --samples 3 --report /tmp/dwb-occlusion.json` porównuje każdy bajt warstwy siatek przy identycznym programie, parametrach, pełnych mapach cieni i tle. Wyłączenie selekcji polega tylko na neutralizacji świadków i ponownym wysłaniu widoku. Każdy wariant czyści to samo tło oraz głębię; nie dodajemy tolerancji obrazu. Rozdzielenie siatek od ponownego rysowania teksturowanego gruntu PBR unika wcześniejszego niezależnego przypadku zmienności kilku kanałów gruntu. Test nie zmienia materiałów ani referencji, aby go zaliczyć.

Zestaw obejmuje WebGL1 medium, WebGL2 high i wymuszone rzeczywiste Cinema, kierunki 0/137/203/359°, pionowy 137° i noc przy 359°. Bufory CSS 192×120 lub 120×192 służą poprawności oraz względnemu kosztowi. Trzy naprzemienne rozgrzane próbki GPU są zbierane dla High/0°; pozostałe przypadki weryfikują obraz. Raport rozdziela natywne zapytania GPU i zegar ścienny z odczytem. Brak rozszerzenia nie jest zastępowany fałszywym czasem GPU. SwiftShader nie jest sprzętowym benchmarkiem P30 i nie mierzy prezentacji ekranu. Nie uruchamiaj innych obciążających testów równolegle. `--quick --samples 1` ogranicza zestaw do High WebGL2 przy 0/203°, a `--samples 0` pomija właściwy benchmark.


Opcja `--bench` w teście Node wypisuje trzy naprzemienne czasy całego konstruktora z klasyfikacją włączoną/wyłączoną (fake GL i mapa cieni); nie należy ich traktować jako sprzętowego czasu startu. Opcja `--reference /tmp/dwb-before.js` porównuje z zachowanym pakietem roślinności geometrię, instancje i pełne wejście Float64 mapy cieni; jeśli referencja zawiera już świadków, porównuje także ich wszystkie bity. Można wskazać kilka referencji. Końcowy wariant nie oblicza zasłonięcia trawy; zgodność maski zerowej z poprzednim wariantem sprawdzono przed powtórzeniem quick A/B. Każdy pomiar GPU benchmarku obejmuje wysłanie instancji po wymuszonej zmianie selekcji widoku i rysowanie, nie samo zlecenie draw ani pomiar FPS całej sceny.

### Jeden krajobraz i zgodność starszych ustawień

Testy editor, sync i camera sprawdzają brak wyboru gór, zapis `hills` i tolerowanie starszego `mountains`. Test landscape porównuje starszy i bieżący wybór oraz buforowanie Classic. `python3 scripts/test-hills-classic-reference.py /tmp/ui-before.js` porównuje każdy bajt dziewięciu obrazów wzgórz Classic (trzy azymuty i trzy pory). Referencję należy zachować przed zmianą, nie nadpisywać w celu zaliczenia testu. Zachowano testy hills-height, plant-occlusion, culling, canopy-shadows, cloud-shadows, context i sky. Testy wycofanego DEM i wariantu górskiego usunięto. `test-shader-packing.py` nadal kontroluje bezstratne pakowanie GLSL. Testy Chromium/SwiftShader nie są pomiarami FPS sprzętu.


### Obrót 360° i odbicie od mokrego gruntu

`python3 scripts/test-hills-panorama.py --capture /tmp/hills-audit` rysuje scenę na rzeczywistym WebGL2/high w poziomie i pionie. Każdy wariant obejmuje 12 azymutów co 30° i zamknięcie obrotu oraz cztery azymuty rano i nocą: 21 klatek kontrolnych plus rozgrzewka. Sprawdza brak restartu renderera/programu/roślin, błąd GL, pełną alfę oraz średnią różnicę 0°/360° poniżej 0,1 kanału 8-bitowego. To tolerancja błędów numerycznych, nie dowód braku dowolnego artefaktu. Kontaktowe obrazy dolnej części kadru służą ocenie wzrokowej, nie są benchmarkiem telefonu.

`python3 scripts/test-ground-reflection.py` izoluje połysk rzeczywistego shadera na kontrolowanej polanie, przy stałej teksturze właściwości materiału. Sprawdza trzy różnice wysokości oka i zbocza wobec niezależnego obliczenia wektorów i wykładnika na CPU, z tolerancją 1,5 kanału 8-bitowego. Dodatnia kontrola bez korony i ten sam punkt pod koroną sprawdzają tłumienie połysku. Test wyłącza tylko składnik rozproszony i losową maskę ściółki, aby nie ukryły badanego efektu; nie zastępuje testu całej sceny. Oba API WebGL1/2 muszą przejść. Uzupełniają go dotychczasowe ground-materials i canopy-shadows.


### Sezony i pogoda z pełną roślinnością

`python3 scripts/test-land-weather.py --capture /tmp/land-weather` renderuje lato, jesień, pełną zmierzoną pokrywę przy braku opadu, mgłę o widoczności 150 m, ulewę 20 mm/h i pogodną noc. WebGL1/medium obejmuje 203°, a WebGL2/high 0° i 203°: razem 18 klatek. Sprawdza działającą roślinność, GL/alfę, ponowne użycie modeli/geometrii/programu, rozdzielenie pokrywy od opadu oraz niższą jasność nocy. Zapisane obrazy służą ocenie wyglądu; nie są pomiarami wydajności.

`python3 scripts/test-wet-plants.py` uruchamia rzeczywisty fragment materiału przed światłem, mgłą i opadami, aby nie ukryły zwilżenia. Sprawdza korę, liście, trawę i pozostałe listowie przy trzech stanach sezonu/pokrywy oraz dwóch intensywnościach deszczu. Dwa API dają 48 prób. Porównanie z suchym odczytem uwzględnia do 1,5 kanału 8-bitowego na kwantyzację dwóch obrazów. Dotychczasowy test land-state kontroluje jednostki pokrywy, zero/brak pomiaru, priorytet sensora, półkule, równik i rozdzielenie opadu od gruntu. Test modeli i bezstratnego pakowania pozostają obowiązujące.


### Losowy pokaz podglądu

`python3 scripts/test-preview-demo.py` używa rzeczywistych kontrolek z index.html i kontrolowanego zegara, bez renderowania GPU. Sprawdza start Auto/pokazu, terminy 45/30 s, zmianę pogody i godziny bez powtórki, noc dla clear-night, zachowanie jakości, ręczne zatrzymanie, pojedynczy przycisk, brak nadrabiania ukrytej karty oraz usunięcie listenerów. Nie przyspiesza ani nie zmienia produkcyjnego renderera. `node scripts/test-preview-timing.mjs` nadal sprawdza tempo zleceń i dodatkowo formatowanie granicznych wartości 29,999…/59,999… oraz błędnego odczytu.

Testy lab-regression i Auto wyłączają losowy pokaz, aby kontrolowane scenariusze nie zmieniały pogody w trakcie. Regresja podglądu potwierdza domyślne Auto, po czym wybiera medium dla istniejących porównań obrazów i fallbacku. Osobny test pokazu kontroluje automatyczne zmiany. Serwery testowe muszą udostępniać lokalny preview-demo.js; plik nie trafia do dist ani HA.


### Przejścia scen pokazowych

`node scripts/test-preview-transition.mjs` sprawdza sześciusekundowe easing, monotoniczne stany pośrednie, dokładny cel, niezmienność wejścia, kierunki jednostkowe również dla przeciwnych wektorów, krótkie kąty, przerwanie nowym celem, pauzę i reset.

`python3 scripts/test-preview-transition.py` porównuje rzeczywiste piksele Canvas 2D na początku, w połowie, na końcu i przy przerwaniu przenikania Classic. Sprawdza też zwolnienie kopii i pauzę. Następnie ładuje rzeczywistą stronę, przechwytując draw WebGL: pogoda/godzina oraz kolejne losowanie muszą przejść przez stan pośredni, dojść do celu i zachować renderer/zegar. Część WebGL ma kontrolowane draw i nie jest pomiarem GPU. Regresje storm-preview, preview-demo, preview-timing i lab-regression nadal obowiązują.


### Responsywne ustawienia

`python3 scripts/test-settings-layout.py` sprawdza rzeczywisty zbudowany moduł ustawień w Chromium, z syntetycznym HA. Obejmuje manager i edytor karty, PL/EN, szerokości 320, 390, 430, 768 i 1280 px oraz tekst 140% i 200% przy 390 px: łącznie 28 kombinacji. Długie nazwy encji, rozwinięte wybory dashboardów i aktywne suwaki Frosted nie mogą wychodzić poza host ani ekran. Pola ukrywane zależnie od konfiguracji nie mogą zajmować miejsca, również po wyłączeniu silnika. `--capture /tmp/settings-mobile.png` zapisuje syntetyczny widok mobilny PL. Test nie łączy się z prywatną instancją HA.


### Zwijanie panelu Podglądu HA

W karcie `custom:dwb-cielo-lab` z widocznymi kontrolkami kliknij „Ukryj ustawienia”, a następnie „Ustawienia”. Zwinięte kontrolki nie mogą zatrzymać sceny ani zmienić jakości, pogody, azymutu, płótna lub kontekstu. Sprawdź Classic i Physical Sky, szerokość telefonu/komputera, etykiety PL/EN oraz Enter/Spację. Nie jest to opcja `hide_controls`: ta nadal ukrywa cały panel w automatycznie wstrzykiwanym tle dashboardu.
