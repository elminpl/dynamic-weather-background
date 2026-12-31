# Aktualny stan — 2.2.2

Stabilne [v2.2.2](https://github.com/elminpl/dynamic-weather-background/releases/tag/v2.2.2) opublikowano i zainstalowano przez Marketplace. Pakiet zawiera cztery lokalne moduły JS, rejestrowane przez jeden zasób wejściowy. Rozwój trwa na `feature/cielo-renderer`.

Dostępne są Physical Sky i Classic. Physical Sky obejmuje astronomię, warstwy chmur, opady i optykę oraz wzgórza i łąki z materiałami CC0, roślinnością 3D, sezonem, śniegiem i cieniami chmur/koron. Góry wycofano. Kreator PL/EN, profile konta, całe dashboardy wraz z nowymi zakładkami i osobny wygląd kart są wdrożone. W 2.2.1 naprawiono układ ustawień na telefonie.

Testy instalacji, renderowania i kontrolowanych scenariuszy Auto są udokumentowane w [TESTING](docs/TESTING.md). Walidacja programowego WebGL nie jest pomiarem fizycznego telefonu/P30. Ocena mobilnego formularza po aktualizacji oraz długotrwałej płynności/nagrzewania pozostaje po stronie urządzenia użytkownika. Samodzielny pokaz jest oddzielony od konfiguracji HA.

## Historia prac

Poniższe wpisy są zapisem kolejnych etapów. Wzmianki o brakujących funkcjach, górach, dawnych wersjach inline i ograniczeniach wdrożenia opisują stan w chwili wpisu, nie aktualny zakres. Aktualny plan znajduje się na początku [ROADMAP](ROADMAP.md).

# Stan przekazania — 17.12.2026
Aktualny zakres naprawy przejść. Użytkownik zezwolił na poprawkę globalnego modułu Classic i wdrożenie jej również w DOM. Zgoda obejmuje naprawę przejść i ciągłości tła. Treść widoków i gałąź main pozostają bez zmian.

Gałąź feature/cielo-renderer; punkt kodu przed dokumentacją: 0d16e75790ebab1f94e878021bb6e8c576693beb. Główny prototyp: experimental/ha-cielo-lab.js (samodzielny moduł HA, ~90 KB). experimental/cielo-engine.js i index.html to starsze demo, nie są synchronizowane z najnowszym adapterem. Produkcyjny dist pozostaje oddzielny. Weather Lab /weather-lab/cielo korzysta z inline resource, nie automatycznie z GitHub; wdrożenia wykonujemy osobno. Dashboard DOM ma pozostać nietknięty.

Potwierdzone zrzutami użytkownika: tło całego widoku, WebGL2 Cinema, panel na dole, symulacja czasu i pogody, wybór Cielo/Physical Sky, brak ziemi, bezchmurna noc po poprawce. Ostatnie uwagi: noc za pusta, chmury świtu zbyt jednolicie czerwone, Księżyc nadal sztuczny, niewielka różnica silników. Płynność przejść i wydajność nie zmierzone. Brak automatycznej walidacji shaderów po dotychczasowych zmianach.

Physical Sky alpha: analityczne pojedyncze rozpraszanie Rayleigh/Mie, przybliżony ozon, wilgotność jako proxy aerozoli, wysokość HA, uproszczone efemerydy, faza i kąt Księżyca, proceduralna powierzchnia, płynna interpolacja, wolumetryczne chmury Cielo. Nie jest pełną fizyką. Brak rzeczywistego katalogu gwiazd, tekstury NASA, dokładnej refrakcji, wielokrotnego rozpraszania, ekspozycji adaptacyjnej, ciągłości między widokami i Auto FPS. Błyskawice wyłączone w prototypie. Clear-night/sunny wymuszają zero chmur nawet przy atrybucie zachmurzenia; rozważyć odróżnienie trybu testowego od live z wiarygodnym pomiarem.

## Aktualizacja po przekazaniu

Build z experimental/src odtworzył prototyp adca8df bajt w bajt. Po korekcie Rayleigha i zmierzchu SHA-256 experimental/ha-cielo-lab.js wynosi 0b812fd3126bf8a2ce7dbc8a2d39af6214d095f54d66310320cbcd6dc63fcd55. Składnia modułu i Classic poprawna, dist bez zmian. Instrukcje i wycofanie w docs/TESTING.md.

Chromium ze SwiftShaderem przeszedł test 15 stanów pogody dla obu silników, bez błędów konsoli i żądań HTTP. Obrazy częściowego zachmurzenia obu silników różniły się w każdym profilu (WebGL1 lite–high, WebGL2 Cinema). Wszystkie 10 skrótów dla tej sceny na poziomie morza pozostało zgodnych z bazą. Dodatkowo wyrenderowano bezchmurną noc w medium. Do sprawdzenia pozostają wysokości górskie, referencyjna głębokość optyczna, efemerydy, pełne testy wizualne Classic i sprzętowe FPS. Panel i adapter nadal współdzielą jeden fragment. Bez wdrożenia.

## Panel i masa optyczna

Panel wydzielono do panel.inc. Testy wyboru własnej godziny i resetu oraz ponowny test WebGL1/2 ze SwiftShaderem przeszły. Po zmianie atmosfery zachowano skróty wszystkich sześciu obrazów Cielo i bezchmurnej nocy Physical Sky. Pięć dziennych obrazów Physical Sky zmieniło się. W 72 próbkach maksymalny błąd względny masy optycznej względem całkowania spadł z 14,289% do 0,646%. To nie jest walidacja całej symulacji. Następne prace obejmują wspólny model stanu, testy czasu i efemeryd oraz pomiary sprzętowe.

SHA-256 modułu po zmianach wynosi 65c573502b40873badea17e83d9f2396cbba0c4ff5a4a0402faa8a9a4dbfaf72. Aby wrócić do wersji sprzed wydzielenia panelu, pobierz moduł z commitu 85a9014. Bez wdrożenia do HA.

## Czas obserwatora w Weather Lab

Wdrożono moduł o SHA-256 16e418141b3a882e3a8f24bd3eae07fb34206bbe395b676e5b50c2532cc6767a i potwierdzono sumę po odczycie z HA. Powrót do poprzedniego podglądu wymaga przywrócenia zasobu inline z experimental/ha-cielo-lab.js z c19241c. Konfiguracja dashboardów bez zmian.

Przeszły testy czasu, resetu, 15 stanów pogody, WebGL1/2 (SwiftShader, Cinema wymuszone testowo) i 72 próbek atmosfery (maks. 0,646%). Wszystkie 12 skrótów kontrolnych obrazów zgodne z c19241c. Pozostaje ocena na urządzeniu, pomiary GPU i walidacja efemeryd Księżyca.

## Efemerydy Księżyca w Weather Lab

Wdrożono i odczytano SHA-256 ea4f946166046309f06f75a707468d0db2dad017e92ed3cc84fee2f8b471ea8c. Powrót przez przywrócenie zasobu inline z experimental/ha-cielo-lab.js w f969cff. Maksymalne odchylenia w 366 próbkach od PyEphem wyniosły po zaokrągleniu 0,01604°, 35,54 km i 0,02445 punktu procentowego. Przeszły testy buildu, składni, atmosfery, panelu i WebGL1/2 na SwiftShaderze. Zachowano wszystkie kontrolne skróty Cielo. Do sprawdzenia na urządzeniu pozostają orientacja tarczy i projekcja. Refrakcja i tekstura źródłowa są nadal w planie.

## Refrakcja i projekcja w Weather Lab

Wdrożono i odczytano SHA-256 ff4f1fcfb1966eec13eef70abd4e57ba91bf5dad1e72b4cac387d064bf78acb3. Powrót przez przywrócenie modułu inline z experimental/ha-cielo-lab.js z 19e5dfe. Dziewięć pomiarów maski dało różnicę osi do 1 px. Przeszły testy refrakcji, 366 porównań geometrycznych z PyEphem, 72 próbek atmosfery, panelu i WebGL1/2 na SwiftShaderze. Skróty Cielo bez zmian. Brak oceny na sprzęcie i pomiarów rzeczywistej refrakcji.

## Mapa LROC w Weather Lab

Wdrożono i odczytano SHA-256 aa1cc63830eac9b5af94c9b55e81a49bbaf37c283487870a0e1f44c32d005154. Powrót przez przywrócenie zasobu inline z experimental/ha-cielo-lab.js z 1c6709e. Dla 122 dat maksymalne różnice libracji względem PyEphem wyniosły 0,0483° w długości i 0,0645° w szerokości. Przeszły testy obrotu mapy, maski tarczy, efemeryd, atmosfery, panelu i WebGL1/2 na SwiftShaderze. Zachowano skróty obrazów Cielo. Pozostaje niezależna weryfikacja kąta bieguna i ocena na urządzeniu.

## Rzeźba terenu w Weather Lab

Wdrożono moduł 122 566 B i potwierdzono odczytem HA SHA-256 f868285c3d41b7024b142d953520ee0d63e14225c759a4a35d8cde19db979fc8. Powrót przez przywrócenie zasobu inline z experimental/ha-cielo-lab.js z abc01bc. Przeszły testy kierunku cienia w okolicy Tycho, obrotu mapy, maski tarczy, efemeryd, libracji, atmosfery, panelu i WebGL1/2 na SwiftShaderze. Zachowano skróty Cielo. Pozostaje ocena na sprzęcie i weryfikacja wyglądu w HA. Dekodowanie atlasu wymaga obsługi WebP i createImageBitmap.

## Gwiazdy HYG i Droga Mleczna

Wdrożono 123 668 B i potwierdzono odczytem HA SHA-256 58381c8645620f6fa19654bb3b3be701235f9737831ee08fb90a01bda5f8d371. Powrót przez przywrócenie zasobu inline z experimental/ha-cielo-lab.js z cb06631. Build pomija osobne linie komentarzy // po nagłówku, zachowuje MIT i atrybucję HYG. Maksymalne odchylenie w 108 porównaniach pozycji z PyEphem wyniosło 0,01271°. Obejrzano obrazy stycznia i lipca po korekcie kształtu gwiazd. Przeszły testy Księżyca, atmosfery, panelu i WebGL1/2 na SwiftShaderze. Skróty Cielo bez zmian. Do sprawdzenia na urządzeniu pozostają czytelność słabych gwiazd i koszt GPU.

## Kamera i oznaczenia

Wdrożono 126 447 B do Weather Lab i potwierdzono odczytem HA SHA-256 d8c192b9e5bea2f4e41d835b1371c7e96a8855c5063bb58ed712fabc9a235c72. Powrót przez przywrócenie zasobu inline z experimental/ha-cielo-lab.js z 5323a9f. Po odrzuceniu pierwszego pliku (128 464 B) build usuwa część wcięć i pilnuje limitu 128 000 B.

Przeszły testy kamery i Polarnej w Chromium, 108 porównań gwiazd, 366 efemeryd Księżyca, 122 libracji, maski i cieni tarczy, 72 próbek atmosfery oraz panelu i WebGL1/2 na SwiftShaderze. Skróty obrazów Auto i Cielo bez zmian. Do oceny na urządzeniu pozostają wygoda panelu i płynność suwaków.

## Płynna kamera, krajobraz i 12×

Weather Lab potwierdził odczytem moduł 125 308 B, SHA-256 84585407b45e710219e0f0fb1695a3c3a049afb6a1b82882f2ccc3ddd0e36bb2. Powrót przez przywrócenie zasobu inline z experimental/ha-cielo-lab.js z 17a961f. Przeszły testy kamery, 12 masek tarczy, cieni, gwiazd, libracji, efemeryd, atmosfery, panelu i WebGL1/2 na SwiftShaderze. Obrazy Cielo zachowały skróty. Obejrzano trzy lokalne obrazy Physical Sky (kwadra 12×, południe i świt). Płynność na urządzeniu użytkownika wymaga sprawdzenia.

## Wielowarstwowe chmury

Weather Lab potwierdził odczytem moduł 127 111 B, SHA-256 7e4e7187f64d6ddffa6f8b88ff7301dabd384d83a931802bb95f6a69815ea4c9. Do limitu inline pozostaje 889 B. Przywrócenie poprzedniego widoku wymaga przywrócenia zasobu inline z experimental/ha-cielo-lab.js z cb6f1e6.

Obejrzano lokalne obrazy świtu i południa przed i po zmianie. Test masek wykazał średnie różnice po pełnym okresie wiatru 0,013 i 0,004 w skali 0–255. Przeszły testy kamery, gwiazd, Księżyca, atmosfery, panelu i WebGL1/2 (SwiftShader, Cinema wymuszone testowo). Zachowano skróty Cielo i bezchmurnej nocy Physical Sky. Brak sprzętowego pomiaru FPS i oceny na urządzeniu HA.

## Zapas miejsca w module Weather Lab

Bezstratna kompresja GLSL zmniejszyła moduł ze 127 111 do 107 004 B. Pozostało 20 996 B z limitu 128 000 B. Rozpakowany moduł jest identyczny bajt w bajt z wersją be6fcd9. Przeglądarka musi obsługiwać DecompressionStream dla deflate.

W Chromium ze SwiftShaderem wszystkie 12 porównań RGBA dało identyczny obraz, także przy testowo wymuszonym Cinema. Po przywróceniu kontekstu WebGL1 i WebGL2 obraz również pozostał identyczny. Przeszły testy kamery, chmur, atmosfery, gwiazd, efemeryd, libracji, tekstury LROC i tarczy. Nie mierzono wydajności na sprzętowym GPU ani czasu startu na urządzeniu HA.

Po wdrożeniu odczyt zasobu Weather Lab potwierdził SHA-256 c20e84d24108eb756bd3104930b4c9cdf448705c3a008f126ba7692aadf9d905. Aby wycofać zmianę, przywróć w tym zasobie zawartość experimental/ha-cielo-lab.js z be6fcd9.

## Wiatr, panorama i pioruny

W Weather Lab potwierdzono odczytem moduł 277dce5 o rozmiarze 107 944 B (zapas 20 056 B), SHA-256 99036cc422f1c9b8dbe99d772616e300c98724123019c0e27d5906903224f22a. Powrót przez zasób inline z 0d5ed88.

Przeszły test-camera.py (wektor zachodniego wiatru, przesunięcie terenu przez północ, piksele kanału w obu burzach i blokady błysków), test-clouds.py, test-sky.py i test-context.py. Chromium ze SwiftShaderem, animacja wymuszona tylko w teście. Bez pomiarów sprzętowych ani kontroli wizualnej na urządzeniu HA.

## Opady, widoczność i światło Księżyca

Weather Lab ma moduł bda44b5 (110 740 B, zapas 17 260 B). Odczyt po zapisie potwierdził SHA-256 4e8fe7e41434f10f40c3ac8fc6d6515807fdc8c9078a197dc9df8e07fead238e. Powrót przez zasób inline z ca1661e. W chwili sprawdzenia encja podawała wilgotność, temperaturę i punkt rosy, bez liczbowej widoczności i natężenia opadów. Działają oszacowanie zamglenia i opad według stanu pogody.

Przeszły testy weather, camera, sky, clouds, context, atmosphere i disc oraz kontrola buildu i składni. W Chromium na SwiftShaderze suma pionowych różnic kanału czerwonego w dolnej części kadru spadła z 18 989 do 3064 przy zmianie widoczności z 30 do 0,3 km. Dodatkowe światło chmur nie zmieniło pikseli bezchmurnej nocy ani przy zerowej widoczności tarczy. Dane pomiarowe w testach były syntetyczne. Pozostaje ocena sprzętowa, w tym na telefonie i P30.

## Optyka atmosferyczna i krajobraz

Odczyt Weather Lab potwierdził wersję modułu 9b58348, 112 812 B, zapas 15 188 B, SHA-256 fa23b211d982945cdfc54447997ac4ed032c52e5aea616d252981651c1da93e5. Powrót przez zasób inline z eb5908a.

W diagnostycznym przekroju WebGL1 maksima halo słonecznego i księżycowego wyniosły 22,16° i 22,55°, a tęczy RGB 42,16°, 41,38° i 40,60°. Obejrzano cztery lokalne rendery z syntetycznym kierunkiem źródła. Przeszły testy optics, sky, camera, weather, clouds, context, atmosphere, disc i lroc oraz sprawdzenie buildu i składni. Chromium ze SwiftShaderem, bez oceny sprzętowej. Światła i teren są symulowane. Nadal potrzebne są pomiary GPU na urządzeniach docelowych.

## Auto i P30

Odczyt Weather Lab potwierdził moduł 956e135 (116 682 B, zapas 11 318 B), SHA-256 332742bfc9bf18aa423e12df90f84373b472ece68e412bc223d35fdb5baad480. Powrót przez zasób inline z bc6b59c.

Przeszły testy pacing, sky, camera, context, weather, optics i clouds. Wszystkie 12 referencyjnych buforów przy ręcznej jakości było zgodnych z bc6b59c. Zegar P30 wyznaczył 150 terminów w 10 s przy symulowanych 60, 90 i 120 Hz. W symulacji zajętego GPU bufor zmalał ze 147 456 do najwyżej 72 000 pikseli. W osobnym pomiarze WebGL2 na SwiftShaderze sześć klatek deszczu 180×390 po rozgrzewce zajęło 182, 196, 182, 195, 131 i 202 ms. Fizyczny P30 nie był dostępny. Cel 15 kl./s wymaga weryfikacji sprzętowej.

## Edytor, Classic i wygląd kart

Weather Lab ma trzy zakładki (cielo, classic, settings). W zakładce classic karta laboratorium używa silnika Classic i efektu Frosted z przezroczystością 50%. Pozostawiono prognozę i opis. Nie aktywowano lokalnych profili na innych dashboardach. Pozycja Weather Lab w menu bocznym zachowuje wymaganie administratora.

Wdrożenie f6c480e potwierdzono ponownym odczytem dashboardu i obu zasobów. SHA-256 modułu WebGL (118 491 B) fd3ffb25bfc19f7dece552371d2b1abfcf814a1df0a7496d80e182dc2e9e9fda. SHA-256 edytora i Classic (55 610 B) 557b60493b2d17d62f36bd0ed35c134bbafd4d15a04ce1a48703c1c33638d01b. Wycofanie w Weather Lab wymaga usunięcia zakładki settings, przywrócenia w classic typu custom:dynamic-weather-background bez pól engine, background, hide_controls, card_effect, card_background_transparency, glass_blur, odtworzenia ha-cielo-lab.js z 6672ceb i usunięcia dodatkowego zasobu edytora.

Przeszły testy editor, sky, camera, pacing i context oraz kontrola buildu i składni. Edytor i zakres sprawdzono w Chromium na syntetycznym widoku szerokości 390 px. Po demontażu nie pozostały aktywne właściwości stylu, w Chromium może pozostać pusty atrybut style. Weryfikacja HA obejmowała zasoby i konfigurację, bez oceny obrazu na rzeczywistym urządzeniu.

## Synchronizacja konta HA i desktopowe Auto

Weather Lab ma oba zasoby 8c4368f. Odczyt potwierdził SHA-256 WebGL e62ee755dd16fdb6c32ff26d90b6724c8c81590ebc10184ffe1d86bc81020424 (119 384 B) i edytora 5c2568eae78733c0702e724b2a020ed6d98108141ec8cd41ef74b747cb5e1c0c (59 244 B). Powrót przez oba moduły z afb38a1. Nie zapisano preferencji użytkownika w trakcie wdrożenia.

Przeszły testy sync, editor, pacing, sky, camera, context i weather. W symulacji 1956×1166 przy DPR 2 desktopowe Auto zaczęło od 2006×1196 i przy trwałym przeciążeniu osiągnęło 1099×655. Nie jest to pomiar na komputerze użytkownika. Synchronizację sprawdzono na symulowanym API HA w dwóch kontekstach Chromium. Pozostaje weryfikacja rzeczywistej subskrypcji na dwóch urządzeniach po pierwszym zapisie.

## Swipe i przejścia między zakładkami

Weather Lab ma oba zasoby 64692ac. Odczyt po zapisie potwierdził SHA-256 WebGL f88fb82133a51278d76dd333739bb504b49a75e48ef62302b57ee75446d7a298 i edytora 496e1a7e4e13c2837c73847dbaf4267c8826d774e2a7017def63ecf9f520ca5d. Powrót przez oba zasoby z 7d5d1ea.

Przeszły testy navigation, editor, sync, sky, camera, context i pacing. Na syntetycznym widoku w Chromium potwierdzono ponowne użycie Canvas 2D i WebGL, kontynuację czasu i wiatru, blokady gestów i zwolnienie renderera po zmianie dashboardu. Ocena płynności na fizycznym P30 i gestów w aplikacji HA pozostaje otwarta.

## Diagnostyka płynności i wymiana widoków HA

Wersja a162bfe wdrożona w Weather Lab. Odczyt po zapisie potwierdził SHA-256 WebGL 36acb3da3ecbd35da7c788b4c675eee40f1db26a80ae2a4af65d7b183079da0d i edytora 751b2464d6481d0be3a3f144382414f5045bce4f0794824267b777a4c8a0749b. Powrót przez oba moduły z 2f7a783.

Test tab-swap potwierdził zmianę krycia obu warstw w czterech punktach przejścia przy wymianie hui-view w obu kierunkach. Przeszły też navigation, editor, sync, sky, camera, pacing i context. Test diagnostyki w Chromium przy deszczu na programowym GPU dał następujące wyniki.

| Okno testowe | Tryb | FPS | P95 w ms |
| --- | --- | ---: | ---: |
| 360×780 | P30 | 9,5 | 150 |
| 390×844 | Auto | 8,2 | 166,7 |
| 1920×1080 | lite | 2,9 | 383,4 |
| 1920×1080 | Classic | 1,2 | 999,9 |

W desktopowym Auto zabrakło próbek do obliczenia P95. Wyniki służą sprawdzeniu diagnostyki w środowisku testowym. Wydajność fizycznych urządzeń oraz efekt przejścia w aplikacji HA wymagają osobnej weryfikacji.

## Płynność i nocny krajobraz

Auto i P30 w oknach dwusekundowych liczą P95 odstępów między zleceniami rysowania. Silne przeciążenie powoduje redukcję po jednym oknie, umiarkowane po dwóch. Powrót wymaga sześciu stabilnych okien i upływu 30 s od redukcji. Światła skupiają się w pasmach, z różną barwą i łagodnym wygaszaniem zależnym od rozdzielczości.

W tle pełnoekranowym płótna były ułożone pionowo. Teraz nakładają się, a zanikanie przez 480 ms rusza po narysowaniu nowej sceny. Test navigation mierzy położenie i krycie obu silników w obu kierunkach. Przeszły też tab-swap, pacing, sky, optics, context, editor i diagnostyka Telefon. Chromium ze SwiftShaderem w oknie 390×844 uzyskał 10,4 FPS, P95 133,4 ms i 56 pominięć GPU. Auto zmniejszyło bufor z 195×422 do 140×303. To test reakcji na obciążenie. Do sprawdzenia na sprzęcie pozostają wygląd świateł, przejścia w HA i płynność. Powrót przez oba moduły z 0be0f61.

## Przejście jak w Classic

Odczyt konfiguracji Weather Lab z HA potwierdził dwa widoki sections. Przywrócono pełną szerokość ruchu w 800 ms i niezależną zmianę krycia w 1300 ms. Test tab-swap w Chromium sprawdził oba kierunki i cztery punkty czasu. Test navigation potwierdził zachowanie kontekstu. Bezpośredni podgląd HA z chmury zatrzymał błąd połączenia ERR_TUNNEL_CONNECTION_FAILED. Zrzuty HA są wyłączone. Wycofanie przez moduł ha-lab-ui.js z aee4f11.

## Kolejne zmiany zakładek

W Chromium test z opóźnioną wymianą układu po zmianie indeksu przerywał się na drugim przejściu w wersji c552b48. Po zmianie animacja wejścia zachowuje czas startu po wymianie układu. Navigation API uzupełnia brakujące powiadomienia HA. Przeszło sześć przełączeń i cztery szybkie powroty w testowym układzie, a także navigation, editor, sync i kontrola buildu. Brak podglądu lokalnej sesji HA. Powrót przez ha-lab-ui.js z c552b48.

## Diagnostyka przejść i krajobraz

Po zgłoszeniu, że w HA przesuwa się tylko pierwsza zakładka, dodano niezależny panel z lokalną historią przejść. Instrukcja w docs/TESTING.md. Przyczyna w sesji użytkownika pozostaje do ustalenia. W Classic geometria wzgórz korzysta z pamięci podręcznej, w Physical Sky zmieniono wysokości grzbietów i korony drzew. Obejrzano próbkę dzienną w Chromium. Przeszły tab-swap (w tym odczyt, czyszczenie i zakres dziennika), navigation, editor, sync, sky, camera, landscape i kontrola buildu. WebGL testowano programowo. Powrót przez oba moduły z 41eb75a.

## Kolejne przesunięcia, Classic i wycofanie osobnego Cielo

Raport HA dla przejść 13 i 14 pokazał przesunięcia około +714 i −714 px po 380 ms i zakończenie obu animacji. Anulowanie zakończonego obiektu przy następnej nawigacji zniekształcało dziennik. Raport nie dowodzi, że ruszyły widoczne karty. W Chromium odtworzono brak powrotu przy dwóch zachowanych hui-view. Weather Lab szuka teraz widoku zgodnego z adresem i położeniem. Na DOM dodano za zgodą użytkownika wyłącznie pasywną obserwację. Do weryfikacji pozostaje ruch kart na urządzeniu.

Classic w laboratorium przesuwa dwie tekstury szumu o różnych skalach i prędkościach. Zastąpiono osobny silnik Cielo przez Physical Sky także w podglądzie lokalnym. Zostają identyfikatory karty i ścieżki HA oraz licencja współdzielonego kodu. Przeszły cached-tabs, tab-swap, navigation, editor, camera, sync, sky, landscape, lab-regression i kontrola buildu. WebGL sprawdzono programowo. Powrót przez dwa zasoby z ce8b008.

## Kolejne przesunięcia w Weather Lab

Raport DOM pokazał ruch karty i układu oraz zakończenie sześciu przejść. Przy 390 ms krycie wejścia wynosiło 26–29%. W Weather Lab tryb fade_slide używa teraz 80–100% krycia w ciągu 800 ms, w połowie obie warstwy mają 90%. Wersja 684da66 w teście z ukryciem poprzedniej sekcji przez CSS straciła animację przy czwartym przełączeniu. Teraz widoczna sekcja kontynuuje ruch. Raport nie potwierdza tego scenariusza na urządzeniu.

Przeszły tab-pixels, tab-swap, cached-tabs, navigation, lab-regression, editor, sync i kontrola buildu. W DOM zachowano poprzednie działanie i diagnostykę. Powrót przez ha-lab-ui.js z 684da66.

## Trzy zakładki jednego silnika

Dodano do Weather Lab Pogodę, Słońce i Historię z identycznym Physical Sky oraz przykładowymi kartami HA. Plik examples/weather-lab-transitions.json używa przykładowej encji weather.demo, przy wdrożeniu podstawiono istniejącą encję pogody. Specjalne zakładki zachowują ustalone ustawienia silnika także przy innym profilu konta.

Diagnostyka pokazuje identyfikatory renderera, kontekstu, płótna i programu, czas animacji, liczbę klatek, przerwy i zajętość GPU. Test webgl-tabs potwierdził sześć wymian hui-view przy zachowaniu tych samych czterech obiektów i rosnącym czasie animacji. Wymuszono ruch na programowym GPU wyłącznie w teście. Przeszły też navigation, tab-swap i kontrola buildu. Raport DOM potwierdza ruch kart, nie dowodzi restartu WebGL. Odczyt konfiguracji HA potwierdził trzy nowe ścieżki. Powrót przez usunięcie test-pogoda, test-slonce, test-historia oraz moduł ha-lab-ui.js z 6750fee.

## Ciągłość sceny w zakładkach testowych

Raport użytkownika potwierdza renderer=1, gl=2, canvas=3 i program=5 w kolejnych widokach. Między zakładkami Physical Sky przerwy wynoszą 33–50 ms, czas animacji rośnie. Przerwa 5183 ms dotyczy pobytu w Classic. Nie stwierdzono restartu kontekstu w raporcie.

Przenosimy teraz także ustawienia kamery, tarczy, pogody i czasu między widokami tego samego silnika w Weather Lab. Poprzednio nowe karty przywracały domyślne wartości kontrolek. Test sześciu przełączeń potwierdził zachowanie azymutu 90° i tarczy 12× oraz tych samych obiektów WebGL. Przeszły navigation, editor i kontrola buildu. Test GPU jest programowy. Efekt wizualny wymaga potwierdzenia na urządzeniu. Powrót przez ha-lab-ui.js z 176841a.

## Płótno podczas wymiany zakładki

Parkowanie odłączało płótno od strony do zamontowania kolejnego widoku. W Weather Lab utrzymujemy je teraz w tymczasowej warstwie dokumentu, usuwanej po wznowieniu lub zwolnieniu sesji. Test sześciu przełączeń sprawdza połączenie płótna i jego rozmiar podczas jednej klatki bez hui-view, zachowanie obiektów WebGL i usunięcie warstwy po wznowieniu. Przeszły też navigation, tab-swap, editor i kontrola buildu. Renderowanie sprawdzono na programowym GPU. Nie potwierdzono jeszcze braku mignięcia w aplikacji HA. Powrót przez ha-lab-ui.js z 74a5a5e.

## Zachowanie ostatniego obrazu WebGL

Nowy raport potwierdza połączenie płótna, zachowanie kontekstu i przerwy rysowania 33–50 ms. Samo isConnected nie sprawdza zawartości obrazu. W Weather Lab kontekst zachowuje teraz bufor po prezentacji przez preserveDrawingBuffer. Pozostałe użycia renderera mają dotychczasową wartość false. Może to zwiększyć koszt GPU. Test webgl-tabs po sześciu wymianach odczytuje niepuste piksele w tymczasowej warstwie przed kolejnym draw. Przeszedł również navigation. Programowy GPU nie zastępuje potwierdzenia efektu w aplikacji HA. Powrót przez ha-cielo-lab.js z 8a71dfe.

## Stała warstwa Weather Lab

Warstwa płótna jest montowana jako rodzeństwo hui-view w jego stałym kontenerze. Kolejne karty przejmują renderer i sterowanie bez zmiany rodzica płótna. Zrezygnowano z tymczasowej warstwy parkowania i zachowywania bufora w konfiguracji laboratorium. Po wyjściu z Weather Lab warstwa jest usuwana. W DOM dotychczasowe działanie pozostaje bez zmian.

Test webgl-tabs sprawdza połączenie, rozmiar i tożsamość rodzica płótna pomiędzy usunięciem a zamontowaniem sześciu widoków, tożsamość obiektów WebGL, ustawienia kamery oraz usunięcie warstwy po wyjściu. Testy wykonano na programowym GPU. Wygląd w aplikacji HA wymaga potwierdzenia. Powrót przez oba moduły z ee9b906.

## Regresja czarnego tła po wydzieleniu stałej warstwy

Na zrzucie użytkownika renderer działał, ale tło pozostawało czarne. Wersja c306054 umieszczała płótno jako rodzeństwo hui-view na poziomie -1 bez lokalnego kontekstu nakładania kontenera. Natywne tło Lovelace i nieprzezroczyste powierzchnie aplikacji mogły je przykrywać. Test z odtworzonym hui-view-container potwierdził błąd przed poprawką, odczytując piksel (17,17,17) zamiast klatki WebGL.

Kontener ma teraz isolation:isolate, płótno poziom 0, widok kart poziom 1. Dodano cofanie zmian stylów przy usunięciu warstwy, także przez wyłączenie tła w konfiguracji karty. Diagnostyka raportuje kolejność warstw. Test layer-visibility sprawdził obraz Physical Sky i sześć zmian kontrolowanych klatek z pomiarem pikseli przed wymianą, podczas braku hui-view i po wznowieniu. Potwierdził widoczność i klikanie kart, nagłówka i panelu bocznego oraz sprzątanie. Przeszły też webgl-tabs, navigation, editor, tab-swap, tab-pixels, lab-regression i sync. Użyto programowego GPU. Nie sprawdzono efektu w lokalnej sesji HA. Powrót przez dwa zasoby z c306054.

## Widoczność przez całe przejście

Warstwa nadal należała do hui-view-container. Ukrycie tego elementu ukrywało również płótno. Test z wersją 2c6a99d i 100 ms display:none na kontenerze odtworzył zanik obrazu. Płótno umieszczono poza tym kontenerem. Tymczasowo przezroczyste tło kontenera i ukryte hui-view-background przepuszczają scenę. Obserwator obsługuje odtworzenie tych elementów.

Nowy test sześciu pełnych przejść zebrał 516 próbek RAF i 319 klatek kompozytora. Wszystkie próbki miały widoczne płótno z tym samym rodzicem. Kontrolowany piksel pozostał niezmienny także w przerwie bez hui-view, podczas ukrycia kontenera i po jego wymianie. Raport laboratorium dodaje ograniczony do czasu przejścia pomiar każdej RAF, bez odczytów GPU. To test odtworzonego cyklu HA na programowym GPU, nie potwierdzenie efektu w aplikacji użytkownika. Powrót przez dwa zasoby z 2c6a99d.

## Przyczyna nieruchomej starej zakładki na czarnym tle

Nagranie użytkownika około 3,5–5 s pokazuje nieruchomą kopię Pogody z błędnym układem tekstu, mimo aktywnej zakładki Słońce. Raport laboratoryjny poprawnie rejestrował animację, która odbywała się pod dodatkową warstwą. W zasobach HA równocześnie działa starszy moduł Classic. Jego warunek n.config?.mode !== "off" przepuszcza brak konfiguracji. Moduł tworzy wtedy własną kopię z nieprzezroczystym bridge, po czym kończy obsługę bez animacji i pozostawia kopię na 1900 ms.

Test ze wspólnie załadowanymi modułami odtworzył objaw. Pierwsze przejście miało jedną kopię i widoczne tło, drugie dwie kopie i piksel (17,17,17). W Weather Lab dodatkowa kopia starszego modułu jest teraz usuwana po rozpoznaniu jej struktury. Własne kopie mają jawny znacznik. Po poprawce sześć przejść miało po jednej kopii, niezmienny piksel tła i właściwe położenie karty w połowie animacji. Sześć przejść kontrolnych na ścieżce DOM zachowało dotychczasowe działanie. Inne elementy inert pozostają nietknięte. Produkcyjnego zasobu ani dashboardu DOM nie zmieniono. Wcześniejsze testy nie ładowały obu modułów razem i pomijały tę kolizję. Powrót przez ha-lab-ui.js z 2cecffc.


## Globalna naprawa kolizji kopii przejścia

Za zgodą użytkownika przeniesiono naprawę do źródła błędu w dist/dynamic-weather-background.js. Moduł Classic wymaga teraz istniejącej konfiguracji przed przechwyceniem starego widoku, a przy braku ustawień lub opcji off usuwa własną zbędną kopię. Obejmuje to wszystkie dashboardy, w tym DOM korzystający z profilu WebGL. Dotychczasowe ustawienia wyboru dashboardów i zakładek pozostają zachowane.

Test na profilu DOM odtworzył błąd przed poprawką przy drugiej zmianie, z dwiema kopiami i czarnym tłem. Po zmianie przeszło sześć przejść dla każdego z pięciu wariantów. Test obejmuje Weather Lab, profil DOM, sterowanie Classic, opcję off i brak konfiguracji. Produkcyjny zasób HA otrzymuje wyłącznie dwie poprawki logiki. Zachowano jego dotychczasowe metadane wersji 1.3.9. Oczekiwany SHA-256 po zapisie wynosi 3785afd20f2472154f894d30b4c5cbf799c64f347882d90bf064afb6f501dcea. Hash pliku repozytorium z metadanymi 1.4.0 wynosi 48f6d33c4445d821d57de43cff157aad28a45271e25eb680accdc5ad5861df54.

Powrót przez odwrócenie dwóch zmian w produkcyjnym zasobie do wersji logiki z 3a589f2. Treść dashboardów pozostaje bez zmian. Nie publikowano wydania HACS. Test w odtworzonej przeglądarce nie zastępuje potwierdzenia na urządzeniu użytkownika.


## Drobne mrugnięcie DOM po usunięciu kolizji

Weather Lab zachowywał stałą warstwę płótna, a pozostałe dashboardy nadal odłączały ją przy wymianie karty. Test wersji f660c04 na profilu DOM wykrył odłączone płótno po usunięciu widoku. Mechanizm stałej warstwy obejmuje teraz zakładki wybrane w profilu konta. Zachowuje także ustawienia sceny przy tym samym silniku. Obsługiwany jest zarówno hui-view-container, jak i starszy kontener #view. Przed przejęciem sesji sprawdzany jest klucz użytkownika i dashboardu.

Test DOM sprawdził sześć przełączeń, zachowanie obiektów WebGL, rodzica płótna, kamery i tarczy oraz usunięcie warstwy po wyjściu poza profil. Pomiar widoczności DOM zebrał 500 klatek kompozytora bez zaniku kontrolowanego obrazu. Przeszły też analogiczne testy Weather Lab, edytor, synchronizacja i współdziałanie obu modułów. Testy wykorzystują programowy GPU. Nie sprawdzono efektu w lokalnej aplikacji użytkownika. Powrót przez dwa zasoby eksperymentalne z f660c04. Globalna poprawka Classic pozostaje bez zmian.


## Przygotowanie 2.0 i całe dashboardy

Na feature/cielo-renderer dodano regułę całego dashboardu obejmującą nowe zakładki, zgodną z dotychczasowym formatem profilu konta. Odznaczenie zakładki zamienia wildcard na jawny wybór istniejących zakładek. Nazwa interfejsu to Dynamic Weather Background. Adres /weather-lab i identyfikatory kart pozostają zgodne. Diagnostyka przejść wymaga parametru dwb_debug przy otwieraniu strony. Domyślnie nie uruchamia panelu ani dodatkowego pomiaru klatek.

Przygotowano wersję 2.0.0, trzy moduły w dist, importy z jednego zasobu HACS, workflow walidacji i publikację trzech modułów po późniejszym połączeniu z main. README, konfiguracja, migracja i notatki wydania opisują oba silniki. Zestaw testowy przejść pozostaje do regresji, trzy tymczasowe zakładki HA usunięto z dashboardu podglądu.

Przeszły testy release-package, editor, sync, tab-swap, lab-regression, navigation, shared-navigation, webgl-tabs, layer-visibility, sky, context i pacing. Test instalacji HTTP potwierdził trzy lokalne żądania modułów i brak domyślnego panelu diagnostyki. Test editor sprawdził nową zakładkę utworzoną po zapisaniu całego dashboardu. Test sync sprawdził regułę na dwóch izolowanych kontekstach. Test widoczności przeanalizował 318 klatek kompozytora podczas sześciu przejść. Chromium używał SwiftShadera. Nie są to pomiary fizycznego P30 ani ocena prywatnego HA na ekranie użytkownika.

Gałąź main pozostaje bez zmian. Publiczny tag, release i zgłoszenie do domyślnego katalogu HACS nie zostały wykonane. Kolejne kroki wydania opisano w docs/RELEASE-2.0.md.


Wdrożenie 2.0 do HA potwierdzono ponownym odczytem. Moduł wejściowy ma 77 509 B i SHA-256 5ee85340242de56eec35bbfe1668bf46e7c41aafb3d778ed153a7e7189672e09, Physical Sky 121 234 B i c876aa01d1c1c97a64d896b6859d44c83242b7bb7e91e9d1c8a512eaab73768c, ustawienia 101 297 B i 56de8baf52f4a0ad75c463819829e3fb922d1c74873e2c3ca5044441dc8f85cc. Dashboard Dynamic Weather Background ma widoki Physical Sky, Klasyczny i Ustawienia, zachowany adres /weather-lab i skrót konfiguracji 7d9c50ea92b544dc. Konfiguracja DOM zachowała skrót c0b25302086f0f91. Nie zmieniano profilu konta użytkownika ani treści DOM. Przeszły dodatkowe przebiegi webgl-tabs na ścieżce DOM i layer-visibility w starszym układzie DOM, obejmujące 497 klatek kompozytora.

Kopie sprzed wdrożenia zapisano w /workspace/work/dwb-2-release poza repozytorium. Wycofanie kodu jest też możliwe przez zasoby z 84a2fef, przy zachowaniu wcześniejszej metadanej wersji 1.3.9 w module produkcyjnym. Widoczną zmianę w prywatnym HA trzeba ocenić po pełnym odświeżeniu przeglądarki.


Pierwszy przebieg GitHub Actions potwierdził build i składnię, ale instalacja Chromium nie powiodła się. ubuntu-latest wskazuje obecnie Ubuntu 26.04, którego przypięty Playwright 1.58.0 nie obsługuje. Przypięto oba workflow do Ubuntu 24.04 i checkout v5 z konkretnym SHA. Kod wdrożony do HA pozostaje bez zmian.


## Korekta diagnostyki i opis wydania 2.0

Zgłoszenie użytkownika było zasadne. Poprzedni krok wyłączał panel przejść, ale pozostawiał widoczną diagnostykę wydajności i status renderera. Teraz zwykły interfejs nie tworzy panelu pomiarowego ani funkcji measure i ukrywa techniczny status. Edytor starszej karty Classic również nie dodaje panelu diagnostyki bez dwb_debug. Raport błędu trybu awaryjnego nadal może się pojawić. Nie wyłączono wewnętrznych pomiarów potrzebnych do Auto. Diagnostyka jest dostępna po otwarciu strony z parametrem dwb_debug i przeładowaniu.

README, changelog 2.0 i nowe docs/RELEASE-NOTES-2.0.md wskazują początek WebGL w Cielo Weather Card Fabio Scarparo, link do oryginału i licencję MIT. Repozytorium i licencję zweryfikowano przez GitHub API. Szczegółowy opis Physical Sky rozdziela wdrożone funkcje od przybliżeń i ograniczeń źródłowych map. Skorygowano stare zdania sugerujące konieczność ręcznego wyboru każdej nowej zakładki oraz dostępność osobnego Cielo dla użytkownika.

Przeszły testy editor, release-package, tab-swap, webgl-tabs i diagnostyki Telefon w trybie debug. Editor sprawdza brak panelu i funkcji pomiarowej oraz ukryty status w zwykłym trybie. Test pakietu sprawdza również brak diagnostyki w starym edytorze Classic. Przebieg Telefon na SwiftShaderze uzyskał 9,4 FPS i P95 150 ms. To sprawdzenie instrumentacji, nie pomiar sprzętu. Main pozostaje bez zmian. Publiczne wydanie wymaga jeszcze końcowego przeglądu i oceny na urządzeniach.


Korektę diagnostyki wdrożono do HA. Ponowny odczyt potwierdził skróty modułu wejściowego fb135b22f47b0e26c62a79facfe61d758c575f4c01759ce1f5cc8558dc42955e, Physical Sky 35183a63f4e0c517e6e1eedfca111866f3ee599e352c41474c082927425107cc i ustawień eb34f0a1eb1b93c02ff1f5060516fc27a28363d06220f14a73101900d6ea8fd8. Konfiguracje dashboardów nie były modyfikowane. Powrót przez trzy moduły z 9d94074. Przeglądarki wymagają pełnego odświeżenia, aby wczytać zmienione zasoby inline.


## Zgoda na publikację i zrzuty 2.0

Użytkownik zaakceptował wygląd, następnie zlecił publikację 2.0, dodanie zrzutów i test instalacji przez HACS/Marketplace. Ta zgoda obejmuje połączenie PR z main, publikację publicznego wydania i migrację zasobów inline do instalacji sklepowej. Ograniczenia wcześniejszych etapów dotyczące pozostawienia main bez zmian nie blokują tej jawnie zleconej publikacji. Pomiary sprzętowe P30 pozostają niepotwierdzone.

Dodano pięć zrzutów rzeczywistego kodu 2.0 na lokalnych danych demonstracyjnych, bez danych prywatnego HA. Skrypt scripts/capture-release.py odtwarza Physical Sky w dzień i nocą, Classic oraz ustawienia PL/EN z wyborem całego dashboardu i Frosted. Obrazy obejrzano. README i changelog obu języków zawierają galerię oraz wyjaśnienie pochodzenia zrzutów. Test instalacji z jednego zasobu przeszedł ponownie przed publikacją.


## Publikacja v2.0.0 i test instalacji Marketplace

PR #1 połączono z main jako 3570d6d66a6f954677c00c238e2cef52a83e1038 po zgodzie użytkownika na publikację. Workflow Wydanie wtyczki 50599231978 zakończył się powodzeniem. Publiczne wydanie https://github.com/elminpl/dynamic-weather-background/releases/tag/v2.0.0 ma trzy moduły JS, MIT i atrybucję zasobów. Odczyt notatek potwierdził sekcje English i Polski, szczegóły Physical Sky, pochodzenie Cielo i pięć obrazów. Zrzuty przedstawiają kod 2.0 na danych demonstracyjnych.

Pobrano trzy załączniki z publicznego wydania i porównano bajt w bajt z dist. Test przeglądarkowy uruchomiony na pobranych plikach przeszedł. Marketplace odświeżył dane i zainstalował v2.0.0 po osobnej, jawnej akceptacji ostrzeżenia sklepu przez użytkownika. Zweryfikowano pliki również w rzeczywistej instalacji HA, przez działający File editor i odczyt SHA-256. Sumy wszystkich trzech modułów są zgodne z wydaniem. Pliki mają 77 588, 101 359 i 121 264 B.

Marketplace zarejestrował jeden moduł wejściowy z katalogu /local/community/dynamic-weather-background/. Po wykonaniu kopii i kontroli poprzednich sum usunięto trzy wpisy inline tego projektu. Pozostałe 18 zasobów zachowano bez zmian. Końcowo jest 19 zasobów, w tym dokładnie jeden wpis Dynamic Weather Background. Marketplace raportuje installed_version v2.0.0 i brak oczekującej aktualizacji. Konfiguracje DOM i dashboardu ustawień zachowały skróty c0b25302086f0f91 oraz 7d9c50ea92b544dc. Nie zapisywano profili konta.

Test bezpośredniego HTTP prywatnego adresu HA z kontenera zatrzymał brak rozwiązywania nazwy DNS. Nie jest to błąd pobrania plików. Nie wykonano oceny wizualnej prywatnego HA po migracji. Użytkownik powinien odświeżyć przeglądarkę lub frontend aplikacji, a następnie sprawdzić oba silniki i przejścia. Sprzętowe FPS P30 i synchronizacja na dwóch rzeczywistych urządzeniach pozostają do oceny.

Kopie inline sprzed migracji są w /workspace/work/dwb-publish/inline-backup poza repozytorium. Aby cofnąć migrację, odtwórz trzy moduły inline z v2.0.0 lub 01bf307 i usuń jeden zasób sklepu, unikając równoczesnej rejestracji obu wariantów. Nie przywracaj całej konfiguracji HA.


## Kreator pierwszego uruchomienia 2.1

Dodano moduł onboarding.inc do deterministycznego buildu ustawień. Po wczytaniu zasobu przez dashboard administrator otrzymuje kreator PL/EN z wyborem encji pogody i silnika. Zapis po kliknięciu korzysta z natywnych lovelace/dashboards/create oraz lovelace/config/save. Schematy zweryfikowano w źródłach HA. Powstają Ustawienia i Podgląd oraz pozycja w menu bocznym. Gotowy dashboard jest wykorzystywany ponownie, pusty można dokończyć, zajęta zawartość nie jest nadpisywana. Własne nazwy dashboardów są rozpoznawane po karcie ustawień. Kreator można odłożyć lub otworzyć ponownie przyciskiem w ustawieniach i kartą z selektora.

Test onboarding sprawdza pierwszy start bez zapisu przed kliknięciem, PL/EN, telefon, wybór encji i silnika, podwójne kliknięcie, ponowną instalację, własną nazwę dashboardu, zajęty adres, błąd zapisu, utratę odpowiedzi po utworzeniu i zapisie, wznowienie pustego dashboardu, błąd odczytu, brak pogody, brak administratora, zmianę konta, Później i ręczny powrót. To symulacja API HA z prawdziwym interfejsem w Chromium. Przeszły też editor, sync, release-package i navigation. Test webgl-tabs jest kontrolą regresji ciągłości. Renderer i astronomia pozostają bez zmian, bez nowych pomiarów sprzętowych.

Odtworzono i obejrzano zrzuty kreatora PL/EN. UI mieści się w limicie 128 000 B, poniżej limitu inline. Przygotowano wersję 2.1.0, README i notatki PL/EN. Kontynuowany jest uzgodniony cykl publikacji i testowania instalacji przez Marketplace. Według odczytu HA użytkownik odinstalował pakiet do własnej próby. Nie instalujemy go ponownie za użytkownika i nie zmieniamy konfiguracji jego dashboardów.


Dodano limit 12 s na pojedyncze żądanie kreatora. Brak odpowiedzi API kończy się czytelnym ponowieniem zamiast trwałego zablokowania formularza. Test z kontrolowanym zegarem Chromium potwierdził timeout i brak zapisu. Test obejmuje również utratę odpowiedzi po utworzeniu metadanych dashboardu oraz kontrolę zmiany konta przed zapisem.


CI wykryło wyścig w sprawdzeniu końca testu kreatora. Zmiana URL jest synchroniczna, natywne zdarzenie close dialogu jest kolejkowane przez przeglądarkę. Test czeka teraz na odłączenie zamkniętego formularza zamiast odczytywać liczbę elementów natychmiast po zmianie adresu. Nie zmieniono logiki tworzenia dashboardu.


Wybrany w kreatorze silnik jest zapisywany zarówno w Podglądzie, jak i karcie Ustawień. Edytor używa tego wyboru jako ustawienia początkowego, zachowując pierwszeństwo wcześniej zapisanego profilu. Test montuje prawdziwą kartę ustawień utworzoną przez kreator i potwierdza, że wybór Classic nie wraca do Physical Sky.


## Krajobrazy do wyboru — prace na feature po 2.1

Użytkownik wybrał dwa warianty zamiast jednego: „Wzgórza i łąki” oraz „Góry”, przełączane w ustawieniach. Zmiany pozostają na feature/cielo-renderer do oceny w udostępnionym podglądzie. Nie zmieniono main, wersji 2.1.0, wydań ani prywatnego HA/DOM.

Dodano landscape do edytora PL/EN i profilu konta oraz do strony experimental/index.html. Domyślne są wzgórza. Physical Sky korzysta teraz z pola wysokości, przecięcia promienia, normalnych zboczy, materiału roślinności i odległości do powierzchni. Zachowano obrót z kamerą i reakcję kontrastu na dane widoczności. Dalekie pasma nadal są uproszczone. Classic nowego panelu używa nowego classic-landscape.inc: geometria i oświetlony obraz są buforowane, żeby animacja chmur nie przeliczała powierzchni w każdej klatce. Usunięto stare płaskie sylwetki bliskiego terenu i sztuczne punkty osad; poświata miejska nieba/chmur pozostaje. Starszy samodzielny moduł Classic zachowuje zgodność.

Przeszły: build --check, diff --check, landscape (oba warianty i silniki, noc, cache), camera (wybór, obrót panoramy, płynność sterowania), editor PL/EN, sync dwóch magazynów przeglądarek, weather, sky (WebGL1/2 i poziomy jakości), context (identyczna klatka po odtworzeniu), release-package, lab-regression i webgl-tabs (sześć zmian, ten sam renderer, płótno i program, rosnący czas). Kontrast terenu przy widoczności 30 km / 0,3 km wyniósł 12939 / 1560 w teście. To odtworzenie HA i software WebGL w Chromium/SwiftShaderze, nie test prywatnego HA ani pomiar FPS fizycznego GPU/P30.

Odtworzono i obejrzano kadry porównawcze obu wariantów i silników oraz Physical Sky w dzień i nocą. Podgląd HTTP 200 udostępnia selektor Krajobraz. Teren pozostaje proceduralny; akceptacja wyglądu i koszt na telefonie są oddzielnymi krokami przed main. Deterministyczny build: Physical Sky 122406 B (zapas 5594 B), ustawienia/Classic 116281 B, oba poniżej 128000 B. Skróty SHA-256: 83e0c5240e84528a500af2aa2a97351a32d2404ed589db9f7798a06ce1ded639 oraz 1271740fb8465e9e59d593f5b0f572ca198e0adff999b77506c1f08bbe918334. Zmiany można cofnąć jednym commitem na feature bez zmiany profili — nieznane pole landscape jest ignorowane przez poprzedni renderer.


## Azymut w podglądzie bez HA

Dodano suwak 0–360° i oznaczenie kierunku świata do experimental/index.html. Początkowy widok jest skierowany na północ. Physical Sky otrzymuje yaw w modelu sceny, więc obracają się jednocześnie teren i niebo. Obrót nie tworzy renderera ani nie zeruje czasu animacji. Classic otrzymuje landscape_azimuth i przelicza bufor terenu dla nowego kierunku; jego umowne niebo pozostaje niezależne od azymutu. Ustawienia działają także przy wyłączonej animacji.

Przeszły test-landscape i test-lab-regression. Drugi odczytuje piksele rzeczywistych płócien w podglądzie: 90° zmienia teren, a 360° przywraca obraz 0° w obu silnikach. Sprawdza też yaw π/2 i ten sam obiekt renderera WebGL. Kontrola build --check, diff --check i HTTP 200 podglądu przeszła. To Chromium/SwiftShader, bez pomiarów sprzętowych. Moduł ustawień/Classic ma 116421 B, SHA-256 5238e534bf4c36a2cafe143fb36557ba8565d2c594f344e92306bbff506b48a4; shader Physical Sky pozostał identyczny. Zmiany tylko na feature; brak publikacji i zmian HA/main.


## Łagodniejsze wzgórza i góry odsunięte od pierwszego planu

Po ocenie użytkownika zmniejszono amplitudę wzgórz z 0,45 do 0,38 (około 15,6%). W obu nowych silnikach wariant górski ma teraz łagodny pierwszy plan i większe pasma stopniowo pojawiające się w umownej odległości 1,8–7 km. Wysokość dalszego terenu pozostaje ograniczona. Obniżono też uproszczony daleki profil WebGL, żeby nie dominował nad właściwą powierzchnią. Zapisany wybór krajobrazu i azymutu zachowuje zgodność.

Wyjaśniono w dokumentacji zakres światła: WebGL uwzględnia nachylenie i kierunek światła oraz ogólne zachmurzenie, Classic porę dnia/pogodę. Lokalnych cieni chmur na gruncie ani samocieniowania zboczy jeszcze nie ma. Nie dodawano ich w ramach tej korekty kompozycji.

Przeszły landscape (w tym 32 kierunki profilu doliny i dalszych pasm), lab-regression (0/90/360° w obu silnikach i ciągłość renderera), weather (kontrast 10486 przy 30 km i 1522 przy 0,3 km), camera, context (WebGL1/2), build --check i diff --check. Obejrzano nowe kadry gór obu silników i spłaszczonych wzgórz Physical Sky. Podgląd HTTP 200 serwuje bajt w bajt aktualny moduł. To testy Chromium/SwiftShader, nie pomiar sprzętu ani test prywatnego HA.

Build: Physical Sky 122462 B, SHA-256 80679eb1bdcbf76fde55192803da2eadd3d3047160e58b036ee4fda66bb8e37b; Classic/ustawienia 116595 B, cde114e433e44e61fe81f76bf9f5a1829a043c9935e39dff7260f88af8b49db8. Main, wersja i HA/DOM pozostają bez zmian. Korekta trafia tylko na feature do dalszej oceny wyglądu.


## Sezonowa paleta i pomiary śniegu na podłożu

Dodano wspólny fragment landscape-state.inc do deterministycznego buildu obu nowych rendererów. Sezonowe, stonowane kolory roślinności wynikają z daty i szerokości geograficznej: półkula południowa ma przesunięcie półroczne, tropiki mniejszą sezonowość. Zimozielona część lasu zachowuje zieleń. Nie jest to pomiar lokalnej roślinności ani suszy.

Pokrywa jest oddzielona od bieżącego opadu i temperatury. landSnow odczytuje wspierane atrybuty weather (snow_depth z jednostką, snow_coverage, snow_cover z %) lub opcjonalny snow_depth_entity. Obsługuje długości mm/cm/m/in/ft i procent. Poprawne zero ma pierwszeństwo, braki i nieznane jednostki nie tworzą pokrywy. Czujnik można wybrać w edytorze PL/EN; wybór synchronizuje się w profilu HA. Poprawiono też przekazywanie skutecznych opcji profilu do odczytu obserwacji i wykrywania ich zmian.

WebGL korzysta z nowego wektora land, który interpoluje się z pogodą. Śnieg przykrywa grunt plamami zależnymi od intensywności i nachylenia, z częściowo widocznym lasem. Classic przechowuje materiał i normalne w dotychczasowym buforze geometrii, kolorując go po zmianie sezonu/pokrywy. Klucz koloru zaokrągla zmiany do 1/1024, więc płynący czas nie przelicza obrazu co klatkę. Nie modelujemy akumulacji, topnienia, lokalnego śniegu w górach ani cieni chmur.

W podglądzie bez HA dodano datę i symulowaną grubość śniegu niezależną od wybranej pogody. Czas Warszawy używa istniejącego skyClock, także zimą. Odtworzono i obejrzano kadry letnie, jesienne i zaśnieżone Physical Sky oraz zaśnieżony Classic. Podgląd HTTP 200 serwuje aktualne moduły i nowe pola. Zmiany pozostają na feature, bez publikacji, zmiany main i ingerencji w HA/DOM.

Przeszły test-land-state (jednostki, braki, priorytet, zero, półkule, równik, obraz obu WebGL i Classic oraz cache), landscape, editor PL/EN (w tym rzeczywista zmiana gruntu Classic po wyzerowaniu czujnika), sync, camera (snow_depth 10 → 0), weather, sky (wszystkie poziomy, również Cielo referencyjne bez zmian obrazów), context (WebGL1/2), release-package, lab-regression (data, pokrywa, powrót do zera, azymut), webgl-tabs (sześć zmian, te same zasoby, rosnący czas), node --check, build --check i diff --check. Weather zachował spadek kontrastu przy mniejszej widoczności: 9912 / 1517. To testy w Chromium/SwiftShaderze i odtworzenie HA, nie pomiar sprzętowych FPS ani sprawdzenie danych nieczynnego prywatnego HA.

Końcowy build Physical Sky 124437 B, SHA-256 895f9fea788ba181a4889ac998f1acf89284747fc52ac1c0272df09c4ff60eaf. Classic/ustawienia 119293 B, ef005ae2106209b484efd43ce74dae237eb04743590fd7292b7e80064e466e95. Oba mieszczą się w 128000 B. Cofnięcie commita przywraca poprzednią paletę; nieznane pole wyboru czujnika jest ignorowane przez poprzedni renderer.


## Przebudowa gór i próbkowania Classic po ocenie wyglądu

Użytkownik zaakceptował charakter wzgórz Physical Sky, ale odrzucił sztuczny wygląd Classic i obu wariantów gór. Zachowano pole wysokości wzgórz WebGL. Przeanalizowano rzeczywisty relief SRTM Gór Białych z przypiętej kopii N44W072 w tkrajina/srtm.py, przygotowano lokalny wyciąg 80×80 i dokumentację źródła, ograniczeń oraz odtworzenia. Nie użyto zdjęcia jako naklejki ani zewnętrznych żądań w runtime.

Góry w obu silnikach mają teraz ten sam rzeczywisty układ dolin i grzbietów, z umownie spłaszczonym pierwszym kilometrem i przejściem do 3,8 km. To demonstracyjny teren, nie mapa okolicy HA. Powyżej umownej granicy zalesienia odsłaniany jest materiał skalisty. Dodano uproszczone samocieniowanie gór z trzema próbkami w stronę światła; cienie chmur nadal są osobnym, niewdrożonym efektem. Zmniejszono nadmierne bazowe zamglenie gór. Budżet próbkowania WebGL jest wyższy dla medium/high/cinema, by nie pomijać wąskich grzbietów. Wydajność P30 wymaga pomiaru sprzętowego.

Classic oblicza przecięcie promienia osobno dla każdego wiersza zbocza. Usunięto rozciąganie jednej próbki wysokości i koloru na cały pionowy pas. Materiał i normalne są wyznaczane w rzeczywistym punkcie powierzchni, także dla wzgórz. Cache dwóch geometrii pozwala równocześnie rysować tło i mały podgląd bez ich wzajemnej przebudowy. Pełne przeliczenie geometrii jest droższe, lecz kolejne klatki chmur nadal korzystają z gotowego obrazu. Zachowano sezon, pokrywę śnieżną, azymut i ustawienia profilu.

W shaderze wykorzystano wolną część kanału B atlasu (wiersze 208–247, dwie części 80×40). Test odczytu tekstury potwierdził wszystkie 6400 wartości. Ręczne próbkowanie sąsiadów zgadza się z CPU w WebGL1 i 2, z maksymalną różnicą 0,5 jednostki ośmiobitowego koloru w teście. To precyzja odczytu GPU, nie deklaracja dokładności terenowej. LROC/LOLA i szum nie zostały zmienione. Budżet pliku utrzymano przez usunięcie wcięć JS w generowanych fragmentach renderer/adapter, bez skracania map czy utraty jakości danych.

Przeszły: przygotowanie DEM ze sprawdzonego wejścia, terrain, terrain-shadow (724/492/40 przyciemnionych składowych pikseli dla trzech kierunków światła), landscape (w tym osobne cache tła/podglądu), land-state, lroc, sky (dotychczasowe skróty obrazów referencyjnych), weather (kontrast 9076/1515 przy 30/0,3 km), camera, context, editor PL/EN, release-package, lab-regression i webgl-tabs (sześć przejść, te same renderer/płótno/program, rosnący czas). Przeszły też node --check, build --check, diff --check i odczyt HTTP 200 aktualnych modułów z podglądu. To Chromium/SwiftShader, nie test fizycznego GPU lub prywatnego HA. Obejrzano nowe kadry gór obu silników, świt oraz mapę reliefu odniesienia.

Build: Physical Sky 127490 B (zapas 510 B), SHA-256 d619876a89818efbc8ddf26b690cc9ac92f8c2c4401ef7d1e9c9ea7ae47aad4b; Classic/ustawienia 126234 B, 149d0839a73d29e0d7172094e2119073c9359a751a4e5b1c39273c3fdc5f67d6. Dane terrain.bin: 6400 B, SHA-256 71fff169a7d340147c2b39087253f9fd7e3d5f620f346df375e0206079b4e860. Zmiana trafia wyłącznie na feature do oceny, bez main, wydania i HA/DOM. Cofnięcie commita przywraca poprzedni teren bez zmian profilu.


## Pierwszy etap optymalizacji bez obniżania jakości

Zapisano moduły i bufory odniesienia z 147385c przed zmianami. Classic przechowuje stałą wysokość obserwatora i początkowy szum oraz pomija niepotrzebną mieszankę poza zakresem przejścia do DEM. Geometria przechowuje kierunki kolumn w Float64Array tylko dla gór; malowanie nie liczy trygonometrii osobno dla każdego piksela. Zachowano precyzję obliczeń JS. WebGL liczy środek DEM i stały szum raz na fragment, przekazując wartości do próbkowania promienia i cieni. Profile wzgórz są liczone tylko dla wzgórz. W obu silnikach pomija się cienie przy zerowej składowej światła bezpośredniego. Żadne dane, rozdzielczości, geometria ani budżety próbek nie zostały zmniejszone.

Nowy test-render-cost.py porównał 36 buforów RGBA z obu WebGL i Classic: wszystkie są zgodne bajt w bajt. Zestaw obejmuje góry/wzgórza, trzy pory dnia, dwa kierunki i nocny śnieg. Końcowy Classic po warunkowym przydziale tablic kierunków przeszedł dodatkowe porównanie 12 kadrów bajt w bajt. Odczyt piksela po draw/finish jest częścią pomiaru WebGL, ponieważ sam gl.finish w Chromium dawał myląco małe czasy wysyłania poleceń. Wstępny pomiar bez odczytu nie służy do wniosków o GPU. Współbieżny przebieg z innymi testami został wykluczony z pomiaru kosztu.

W odosobnionym przebiegu z odczytem: mediana czasu gór WebGL 99,60 → 70,85 ms (28,9% mniej), wzgórza 40,70 → 40,85 ms (brak istotnego zysku). Osobny przebieg --classic-only, bez wcześniejszego obciążania GPU: przygotowanie geometrii 44,15 → 30,95 ms (29,9% mniej), ponowne kolorowanie 25,10 → 20,15 ms (19,7% mniej). Użycie gotowego bufora było poniżej rozdzielczości zegara, więc nie podajemy procentu. Są to mediany z pięciu próbek na przypadek po rozgrzaniu w Chromium/SwiftShaderze; zawierają koszt synchronicznego odczytu przy WebGL. Wyniki nie są czystym timerem GPU, FPS ekranu ani pomiarem P30. Wahania czasu CPU pomiędzy przebiegami potwierdzają potrzebę pomiarów sprzętowych.

Przeszły też landscape, land-state, terrain-shadow (te same 724/492/40 przyciemnionych składowych), camera, release-package, node --check, build --check i diff --check. Przeszły także końcowe lab-regression i landscape po ograniczeniu tablic kierunków do wariantu górskiego. Bez zmian main, wersji i HA/DOM; gałąź feature pozostaje do akceptacji. Zapisane bufory i raporty robocze są poza repozytorium, a skrypt i instrukcja pozwalają odtworzyć porównanie.

Build Physical Sky 127570 B, SHA-256 681c0ec636423af4fbb7822e36e8574a4b4433f70aed5e88382e8d83f69ae91c; Classic/ustawienia 126500 B, 813af7fc6b4b1c885ce228f954eb2dc302acf2131a7c3594be4a5a538a78a1d8. Oba są poniżej 128000 B. Ograniczony zapas pozostaje tematem kolejnych prac nad budową pakietu, a nie powodem redukcji obecnej jakości.


## Drugi etap optymalizacji — wznowienie po przerwaniu limitu

Wznowiono zachowane zmiany na feature/cielo-renderer. Zweryfikowano, że kopie odniesienia są bajt w bajt zgodne z 3e0b4ec i że gałąź zdalna nie zawiera nowszych zmian. Nie rozpoczynano ponownie z main ani nie nadpisywano poprzedniej optymalizacji.

Classic rozdziela generowanie stałego pola szumu od kolorowania tekstury chmur. Dwa pola Float32 512×192 są tworzone leniwie raz na numer warstwy i ponownie używane przy zmianach zachmurzenia, pory dnia i burzy. Test kontroluje tożsamość pól i limit 786432 B (768 KiB). Pierwsza generacja nadal kosztuje; zysk dotyczy przygotowania tekstur po kolejnych zmianach parametrów. Dotychczasowy wybór nowego i starszego wariantu chmur na ścieżkach pozostaje bez zmian. W obu rendererach dodano dokładne zakończenie pętli cieniowania po uzyskaniu shadow=0; dalsze próbki nie mogłyby zmniejszyć wyniku.

Bezstratnie spakowano słownik Classic PL/EN przez zlib/Base64 w buildzie, z lokalnym JSON.parse/DecompressionStream, bez eval i sieci. Test przeglądarkowy potwierdził wszystkie 218 tekstów. Plik modułu ustawień zmniejszył się z 126500 do 120753 B względem 3e0b4ec, mimo dodania cache chmur. Pozostałe źródłowe teksty i moduł wejściowy Classic są niezmienione.

Odosobniony pomiar Chromium przed/po: przygotowanie tekstury warstwy 0 15,40 → 3,80 ms (75,3% mniej), warstwy 1 14,20 → 2,40 ms (83,1% mniej). Są to mediany pięciu próbek po rozgrzaniu, z odczytem Canvas. Wszystkie 36 tekstur są zgodne bajt w bajt. Osobne porównanie 36 kadrów WebGL1/2 i Classic również nie znalazło żadnej zmiany RGBA. Pomiar gór WebGL 83,30 → 82,70 ms nie potwierdza istotnego dodatkowego zysku GPU w tym etapie; pozostałe zmiany czasów mieszczą się w zmienności przebiegów, więc nie przypisujemy im gwarantowanego wzrostu FPS. P30 i fizyczne GPU pozostają niezmierzone.

Przeszły cloud-cache (obrazy, tożsamość i rozmiar pól), render-cost (36 kadrów), packed-translations (pełny słownik), editor PL/EN, release-package, terrain-shadow (niezmienione 724/492/40), lab-regression i webgl-tabs (sześć zmian, zachowane obiekty i rosnący czas). Przeszły build --check, node --check i diff --check. Obrazy porównano automatycznie z zapisanymi buforami; nie zmieniono geometrii, tekstur źródłowych ani budżetów jakości. To testy lokalne Chromium/SwiftShader, nie prywatnego HA.

Build Physical Sky 127578 B (zapas 422 B), SHA-256 e7326323817b626cf2b2ecefc2981a4eb3939fb2576174de7a991f448361f103. Ustawienia/Classic 120753 B (zapas 7247 B), ebb82f1235c3bd428f9413b2c193971e43fd38b51753cff3e941b9e392d418de. Odczyt HTTP podglądu sprawdza aktualne pliki. Zmiany tylko na feature, bez publikacji, main i HA/DOM. Cofnięcie commita usuwa dodatkowy cache i przywraca niepakowany słownik, bez migracji ustawień.


## Optymalizacja chmur Physical Sky bez redukcji jakości

Na feature zweryfikowano aktualność względem 1412ce1 i zapisano moduł odniesienia przed zmianami. Standardowy sampler dolnej warstwy korzysta teraz z górnej granicy pola po pierwszej i drugiej oktawie. Gdy granica gwarantuje zero przed erozją, pozostałe odczyty są pomijane. Dla próbek mogących zawierać chmurę zachowano wszystkie trzy oktawy, szczegóły i oryginalną kolejność ważenia. Filtr jest aktywny tylko dla Physical Sky, w wysokiej precyzji i przy zachmurzeniu poniżej 75%; konserwatywny margines chroni przed zaokrągleniami. Nie zmieniono rozdzielczości, kroków raymarchingu, próbek światła ani progów przezroczystości. Brak zmian w Classic i pakiecie ustawień.

Próba wcześniejszego zakończenia marszu światła nie dała dobrego wyniku Cinema i została wycofana. Kod Cinema pozostaje identyczny z 1412ce1. Dostarczona zmiana jest ograniczona do filtra pola gęstości w composite.inc.

Nowy test-physical-cloud-cost porównał 45 obrazów dla WebGL1/2, wszystkich profili lite/low/medium/high i Cinema, 45/65/95/100% zachmurzenia, różnych pór i przesunięć wiatru, nocnej burzy z błyskiem oraz referencyjnego Cielo. Wszystkie bufory RGBA są zgodne bajt w bajt z 1412ce1. Pomiary sekwencyjne po rozgrzaniu, po trzy próbki z synchronicznym odczytem piksela: lite 3,95 → 3,45 ms (12,7% mniej), low 8,55 → 7,40 ms (13,5%), medium 24,25 → 17,30 ms (28,7%), high 89,80 → 89,35 ms i Cinema 865,00 → 859,05 ms (te ostatnie różnice nie potwierdzają istotnego zysku). To SwiftShader i rozmiar żądany 192×120, nie pomiar sprzętowych FPS, P30 ani czasu prezentacji. Koszt obejmuje również odczyt. Różnice sprzętu i kompilatora mogą zmienić wynik.

Test-cloud-density dodatkowo skompilował dotychczasowy sampler jako niezależne odniesienie obok nowego w shaderze kontrolnym. Sprawdził dokładną równość 524288 surowych próbek, w tym 74,999/75% zachmurzenia, oba tryby detail, dwie fazy wiatru/czasu i oba WebGL. Każdy kontekst sprawdził 262144 próbek, z czego 130690 faktycznie skorzystało z filtra, a 65527 miało dodatnią gęstość. Nie ma różnic liczbowych w tym zestawie. Ujemne znaczniki liczące pominięcia występują wyłącznie w kodzie testu.

Przeszły też clouds (masy wysokie/średnie, ruch i szew wiatru), sky (dotychczasowe skróty wszystkich 12 obrazów), context WebGL1/2, weather (kontrast 9076/1515 oraz światło Księżyca), release-package i webgl-tabs (sześć zmian, te same renderer/płótno/program, rosnący czas). Przeszły build --check, node --check i diff --check. Dane źródłowe i grafika pozostają bez zmian. Nowe skrypty oraz instrukcje opisują odtworzenie testów z modułem 1412ce1.

Końcowy Physical Sky: 127678 B (zapas 322 B), SHA-256 51be63f083581f5d5e9858e5616a946d39d5c927106532c47c37430228f90711. Moduł ustawień/Classic niezmieniony: 120753 B, ebb82f1235c3bd428f9413b2c193971e43fd38b51753cff3e941b9e392d418de. Odczyt HTTP podglądu sprawdza aktualny moduł. Zmiany tylko na feature; main, wydania i prywatne HA/DOM pozostają bez zmian. Cofnięcie commita przywraca pełne próbkowanie bez migracji konfiguracji.

## High/Cinema — cache parametrów i uczciwy licznik podglądu

Przed zmianami potwierdzono feature/cielo-renderer na a7beded zgodnym z FETCH_HEAD. Zachowano moduł odniesienia. Próby rozwinięcia pętli światła high, filtrowania pewnego zera wysokościowego Cinema, współdzielenia parametrów profilu Cinema i skrócenia nasyconych próbek high zachowywały obraz, ale nie potwierdziły zysku i zostały w całości wycofane. Pliki composite.inc i cinema.inc pozostały identyczne z a7beded. Nie zmieniono próbek, rozdzielczości, erozji, światła ani akumulacji historii.

Dostarczona optymalizacja ogranicza CPU i wysyłanie uniformów. Cache jest przypisany do obiektu lokalizacji danego programu, zaczyna pusty po rekompilacji/odtworzeniu kontekstu i kopiuje składowe wektorów. Object.is zachowuje rozróżnienie znaku zera. Tablice cache są wykorzystywane ponownie przy zmianach. Parametry klatkowe historii Cinema nadal aktualizują się w swoich przebiegach. Rozmiar cache jest ograniczony stałym zestawem uniformów.

Test-uniform-cache używa tego samego rzeczywistego programu GL dla poprzedniej i nowej metody, porównuje getUniform po dziewięciu sekwencjach stanu i liczy wywołania. High/sky i cinema/sky: [59,59,59,59,59,59,59,59,59] → [59,0,0,2,0,2,0,54,0]; cinema/cloud: [28,28,28,28,28,28,28,28,28] → [28,0,0,2,0,1,0,26,0]. Stany GL są dokładnie zgodne, również po mutacji istniejącej tablicy, nowej równej tablicy, zmianach azymutu, całej pogody i kamery.

Po rozgrzaniu, siedem pomiarów w naprzemiennej kolejności, 2000 aktualizacji na próbkę: stabilna pogoda z ruchem high/sky 53,2 → 34,9 ms CPU (34,4% mniej), cinema/sky 37,2 → 17,6 ms (52,7%), cinema/cloud 26,0 → 19,5 ms (25%). Podczas zmiany wszystkich parametrów odpowiednio 48,2 → 49,4 ms, 42,3 → 46,7 ms i 32,9 → 35,3 ms: cache dodaje wtedy około 0,6 / 2,2 / 1,2 µs na aktualizację, zamiast oszczędzać wysyłanie. To mikrotest CPU, nie wzrost FPS sceny ani pomiar sprzętu.

Końcowy test 45 buforów RGBA wszystkich profili WebGL1/2, z Cinema, burzą, wiatrem i trybem odniesienia, przeszedł bajt w bajt. Pomiary całych zakończonych klatek SwiftShadera nie potwierdziły przyspieszenia GPU: high 103,0 → 100,3 ms, Cinema 791,75 → 898,2 ms w teście ośmioprzebiegowych snapshotów. Nie deklarujemy korzyści dla GPU ani P30; koszt samych shaderów high/Cinema pozostaje do dalszej optymalizacji i pomiarów sprzętowych. Kod shaderów w tej zmianie jest identyczny.

Podgląd wcześniej sprawdzał odstęp od ostatniego wywołania, co przy granicy okresu odświeżania pomijało terminy. PreviewTiming zachowuje fazę, nie nadrabia spóźnionych klatek seriami i zeruje pomiar po zmianie ustawień/limitu. Raportuje odstępy między zleceniami, P95 i limit aktywnego silnika; nie mierzy czasu GPU ani prezentacji. Przy software WebGL animacja korzysta z jawnie opisanego Classic i jego limitu, a nie pozornie z wybranego profilu WebGL. Kontrolowany test sprawdził 15 kombinacji ekranów 60/90/120 Hz oraz limitów 12/20/24/30/60, wolne klatki i reset.

Przeszły testy context WebGL1/2, sky (wszystkie 12 dotychczasowych skrótów), weather (kontrast 9076/1515, światło Księżyca 76108), pacing i lab-regression (azymut, sezon/śnieg oraz rzeczywisty licznik i fallback podglądu). Przeszedł release-package: jeden zasób i trzy lokalne moduły, diagnostyka domyślnie wyłączona. Przeszedł też webgl-tabs: sześć ponownych podłączeń, te same renderer/kontekst/płótno/program i rosnący czas. Build --check, node --check, py_compile i diff --check poprawne.

Końcowy moduł Physical Sky: 127958 B, zapas 42 B pod limitem 128000 B; SHA-256 836bd2a3421162bc170583891bfacee990ec7c6f97fb8242aac42791ebf729e5. Ustawienia/Classic niezmienione: 120753 B, ebb82f1235c3bd428f9413b2c193971e43fd38b51753cff3e941b9e392d418de. Odczyt HTTP potwierdził aktualne index.html, preview-timing.js i moduł Physical Sky. Nie zmieniono main, HA/DOM ani wydania. Cofnięcie commita usuwa cache i przywraca poprzedni zegar, bez migracji konfiguracji.

## Asynchroniczny timer GPU i bezpieczna optymalizacja przebiegu

Na początku potwierdzono feature/cielo-renderer na ea41d51 zgodnym z FETCH_HEAD. Nie zmieniono main ani prywatnego HA. Timer GPU w osobnym źródle gpu-timing.inc jest osadzany w istniejącym module ustawień; pakiet nadal ma trzy moduły, bez dodatkowych żądań sieciowych. Podgląd ma przełącznik „Pomiar GPU”, a test diagnostyczny PL/EN uruchamia pomiar tylko na czas próby.

EXT_disjoint_timer_query_webgl2 / EXT_disjoint_timer_query zwracają czas po dostępności zapytania. Próbkujemy raz na sekundę, najwyżej osiem zapytań i 32 próbki na sekcję, bez finish/readPixels w pomiarze runtime. Raport pokazuje medianę, P95 i n, oddzielnie niebo/kompozycję oraz chmury Cinema. Nie sumuje median jako całej klatki. Odrzuca disjoint przed/po odczycie, czyści wyniki po zmianie programu, jakości i rozmiaru, obsługuje utratę/odtworzenie kontekstu i zwalnia zapytania/obserwatory po wyłączeniu. Brak rozszerzenia i oczekiwanie są jawne, a Classic nie otrzymuje sztucznego czasu GPU. SwiftShader jest oznaczony jako programowy.

Zbadano pomijanie cienia średniej warstwy przy dokładnie zerowym kryciu oraz stałe framebuffer-y Cinema. Obraz pozostawał zgodny, lecz pomiary naprzemienne i osobny timer sekcji nie potwierdziły stabilnego przyspieszenia, a w części prób koszt rósł. Obie zmiany wycofano. Nie zostały w kodzie końcowym ani w testach funkcjonalnych wymagających tych wariantów. Wszystkie osiem osadzonych źródeł GLSL jest identycznych bajtowo z ea41d51. Dane chmur, liczba próbek, detale, rozdzielczości i algorytm historii są zachowane.

Pozostała optymalizacja usuwa clearColor/clear domyślnego framebufferu przed pełnoekranowym trójkątem zapisującym każde RGBA. Nie ma discard, blendingu, depth ani scissora. Inicjalizacja obu buforów historii Cinema nadal je zeruje. Oszczędzamy dwa wywołania WebGL na klatkę; nie deklarujemy wzrostu sprzętowych FPS. Test-render-overwrite porównał 10 całych buforów przy nieparzystych rozmiarach, WebGL1/2, z zachowaniem i bez zachowania bufora. Kolor kontrolny został wszędzie nadpisany, obrazy są zgodne bajtowo, liczba czyszczeń domyślnego framebufferu podczas rysowania: zero.

Test-gpu-timing sprawdził oba API na kontrolowanym backendzie: gotowość, brak wczesnego odczytu, disjoint przed/po wyniku, cudze aktywne zapytanie, limity, zmianę rozmiaru/programu, utratę/odtworzenie, zerowy wynik, usuwanie zasobów, brak rozszerzenia i teksty PL/EN. Test-gpu-renderer użył rzeczywistego Chromium/SwiftShadera z dostępnymi rozszerzeniami WebGL1/2: poprawna kolejność sekcji i identyczny obraz z timerem oraz bez. Odczyty dla małych kadrów: high WebGL1 10,23 ms, high WebGL2 10,64 ms; Cinema chmury 86,14 ms i kompozycja 3,93 ms. To programowy backend, nie GPU telefonu/komputera; snapshot Cinema obejmuje osiem przebiegów, animacja jeden.

Pełny test 45 obrazów przeszedł bajt w bajt z ea41d51. Czas zakończonych klatek SwiftShadera: high 91,4 → 94,5 ms, Cinema 857,6 → 878,65 ms, bez potwierdzonego zysku; tych odchyleń nie przedstawiamy jako przyspieszenia ani pomiaru sprzętowych FPS. Usunięcie jednoznacznie zbędnego czyszczenia i diagnostyka są dostarczonym wynikiem, a dalsza optymalizacja samych shaderów high/Cinema wymaga wyników na urządzeniach.

Przeszły context WebGL1/2, sky (wszystkie 12 wcześniejszych skrótów), lab-regression (krajobraz, azymut, licznik, brak pomiaru GPU w Classic i wyłączenie pomiaru), release-package i webgl-tabs (sześć kolejnych podłączeń, te same renderer/kontekst/płótno/program, rosnący czas). Przeszedł test-diagnostics P30 jako symulacja ekranu na SwiftShaderze: 7,8/15 zleceń FPS, GPU mediana 115,32 ms i P95 154,27 ms przy lite 129×280, n=14. W tym teście tylko programowo odblokowano animację, aby zweryfikować panel; to nie wynik Huawei P30. Przeszły też kontrolowany zegar podglądu, build --check, node --check, py_compile i diff --check.

Build pomija puste linie wybranych sekcji JS; zachowuje je w wielowierszowym tekście kamery oraz w shaderach. Physical Sky: 127881 B, zapas 119 B, SHA-256 d0dd4933c796e213f970fbf623e060c594c4c6a8d6fe2618dba385fabef61c92. Ustawienia/Classic z timerem: 125730 B, zapas 2270 B, d0e89f7a812a27a048c93b0e5e28b751a149901e0ad19ef8cf91fee9a4fbdf80. Odczyt HTTP potwierdza aktualny podgląd i oba moduły. Bez wydania i bez zmian HA/DOM; cofnięcie commita usuwa pomiar i przywraca poprzedni przebieg, bez migracji konfiguracji.

## Stabilniejsze Auto z danymi GPU i bez nich

Przed zmianami potwierdzono feature/cielo-renderer na 4317a09 zgodnym z FETCH_HEAD. Zrzuty użytkownika pokazują brak rozszerzenia timerów, więc wariant oparty na klatkach/fence jest pełnoprawną ścieżką. Nie wyprowadzamy fikcyjnych milisekund GPU z FPS. Nie zmieniono main ani prywatnego HA/DOM.

SkyPacing zachowuje dotychczasowe budżety obrazu, limity mobilne i brak automatycznego Cinema. Pomija 2 s rozgrzewki, ocenia okna 2 s, wymaga dwóch silnie lub trzech zwyczajnie przeciążonych okien do spadku. Awans wymaga około 30 s płynności z potwierdzonym zapasem GPU albo około 60 s bez timera. Zapas szacujemy zachowawczo z budżetu pikseli i zmiany profilu, do 80% okresu kolejnego poziomu. Po awansie minimum 30 s między próbami, po spadku 60 s stabilizacji, opuszczony poziom zablokowany na 300 s. Reset obserwacji po pauzie zachowuje poziom i blokady. Nie zmieniono ręcznych profili.

Auto wymaga co najmniej czterech świeżych próbek GPU, bierze P75 z maksymalnie ośmiu, z wiekiem poniżej 5 s od zlecenia zapytania. Późne odebranie nie odmładza wyniku. Disjoint, software, zmiana programu/rozmiaru i brak wsparcia wykluczają dane. Jeden timer na renderer jest współdzielony z diagnostyką; zatrzymanie testu go nie niszczy, jeżeli nadal używa go Auto. Ręczny tryb, Classic, wyłączone tło i dispose renderera kończą automatyczny timer. Opcjonalne wywołania w adapterze zachowują fallback także bez nowego API modułu ustawień.

Samodzielny podgląd ma opcję Auto i używa tej samej klasy SkyPacing, limitów rozmiaru oraz fence WebGL2. Pokazuje źródło „GPU + klatki/fence” albo „klatki/fence”. Wyłączenie pomiaru pozostawia fallback. Animacja zachowuje czas, renderer i płótno podczas zmiany poziomu; ustawienie ręcznego high/Cinema kończy sterowanie Auto.

Test-auto-stability z rzeczywistym modułem i sterowanym zegarem przeszedł: opóźniony awans, trwały zapas, obciążenie graniczne, rozgrzewka/skoki, pojedynczy nieudany awans i pięciominutowa blokada, pauza, WebGL1 i sufity P30/telefonu. Test-auto-integration w Chromium przeszedł sekwencję [4,3] w 150 s wirtualnego czasu zamiast ciągłych oscylacji, reakcję na wejście GPU mimo płynnych odstępów (poziom 1), wspólny timer i jego zwalnianie, brak rozszerzenia w rzeczywistym podglądzie oraz ręczny high. Draw/fence/GPU były w tych scenariuszach kontrolowane; nie są pomiarem fizycznego sprzętu. Rozszerzony test-gpu-timing sprawdził minimum/freshness, stare zapytania odebrane późno i wyłączenie software.

Limit modułu utrzymano bez zależności buildowych: tablice 48 wyrazów efemeryd są bezstratnym JSON/zlib, czytelne źródło astronomy.inc pozostaje nietknięte. Wspólna hoistowana funkcja deflate obsługuje szeregi, DEM i GLSL, bez eval i sieci. Test-packed-orbit odczytał rzeczywisty moduł w przeglądarce: wszystkie liczby i 6400 bajtów DEM zgodne. Wszystkie osiem źródeł shaderów pozostaje identycznych bajtowo z 4317a09. Rozpakowywanie testowe obsługuje także poprzedni format.

PyEphem 4.2 (zainstalowany wyłącznie w katalogu roboczym testów) zweryfikował 366 pozycji: maksymalna odległość kątowa 0,01604°, błąd odległości 35,54 km, fazy 0,02445 punktu procentowego. Libracja w 122 przypadkach: maksima 0,04825° i 0,06443°. Test Node wymagał uzupełnienia atrapy window; kod efemeryd i dane nie zostały zmienione.

Przeszły pacing (kontrolowany zegar i rzeczywiste zakończenia SwiftShadera), gpu-renderer, context WebGL1/2, sky z 12 niezmienionymi skrótami, lab-regression, release-package i webgl-tabs z sześcioma kolejnymi podłączeniami tych samych obiektów. Test surowej gęstości porównał 524288 próbek, dokładnie zgodnych, potwierdzając także zgodność rozpakowania ze starszą referencją. Node --check, py_compile, build --check i diff --check poprawne. Ocena zachowania po dłuższym rozgrzaniu fizycznych urządzeń pozostaje do wykonania; nie deklarujemy sprzętowych FPS na podstawie tych testów.

Physical Sky: 127959 B (zapas 41 B), SHA-256 f05b77b031bb9431643f06bf1ea4394cb697050f238cba5bed6767d4de80798a. Ustawienia/Classic: 126559 B (zapas 1441 B), 3f82104a67327107159696792689eaa06df02f50be44d6a9e4f6f6022987561d. Pakiet nadal ma trzy moduły. HTTP podglądu zwraca aktualne index.html i oba moduły. Bez wydania i bez wdrożenia do HA; cofnięcie commita przywraca poprzednie Auto i reprezentację danych, bez migracji ustawień.

## Rozpoznawanie obciążenia UI i pioruny samodzielnego podglądu

Przed zmianami potwierdzono feature/cielo-renderer na 7af575a zgodnym z FETCH_HEAD. Nie zmieniono main ani prywatnego HA. Dane GPU nadal nie są wyprowadzane z FPS.

Kontroler agreguje sygnały z całego dwusekundowego okna. Potwierdzony koszt GPU ponad 115% okresu klatki ma pierwszeństwo, również przy zajętym UI. Znane opóźnienie UI blokuje obniżenie jakości i awans; same wolne klatki przy świeżym dodatnim koszcie GPU poniżej 80% okresu i submit poniżej połowy okresu są traktowane jako prawdopodobna praca poza rendererem. Płynny renderer z takim zapasem nadal może awansować. Zerowy timer nie stanowi dowodu zapasu. Powód okna jest widoczny jako GPU, UI, klatki lub OK.

Pasywny monitor Long Tasks odejmuje zapisane przedziały własnego draw/submit. Co najmniej 40 ms poza nimi w długim zadaniu daje 3 s ochrony od końca zadania. Location-changed i popstate chronią podobnie podczas nawigacji HA. Flaga jest zachowywana do końca okna. Najwyżej 240 przedziałów; observer i dwa listenery są usuwane z timerem. Callbacki CPU działają także bez rozszerzenia GPU i przy wyłączonych zapytaniach w podglądzie, bez tworzenia fikcyjnych milisekund GPU. Brak obu API i sygnału nawigacji oznacza ostrożną dotychczasową histerezę dla nieznanego, trwałego przeciążenia. Nie jest to dokładny profiler konkretnych kart HA.

W podglądzie wcześniej celowo ustawiano lightning:false i zerowe flash/bolt. Teraz Physical Sky korzysta z istniejącego stormPulse (pierwszy impuls po 1,2 s animacji, potem 6–13 s), bez nowego generatora i shaderów. Classic otrzymuje właściwą konfigurację lightning i zachowuje zasady swojego profilu. Burza, animacja i brak reduced motion są wymagane. Pauza, inna pogoda i reduced motion zerują impuls. Kanał pozostaje związany ze sceną przy obrocie. Nie dodano przełącznika piorunów.

Test-ui-load sprawdził zewnętrzny Long Task, odjęcie własnego renderowania, zapas GPU, zerowy timer, nawigację, brak API i zwalnianie zasobów. Test-auto-stability sprawdził słabe klatki przy zdrowym GPU, znany koszt UI bez timerów, nieznane trwałe przeciążenie, prawdziwy GPU podczas zajętego UI i awans przy zdrowym rendererze. Poprzednie testy histerezy, powrotu po pauzie i blokady 5 min nadal przechodzą.

Test-auto-integration w rzeczywistej karcie z kontrolowanym draw/fence/GPU zwrócił changes=[4,3], gpuLevel=1, uiProtected=true, gpuWon=true, sharedTimer=true i manualPreserved=true. W samym Chromium kontrolowane zadanie CPU utworzyło rzeczywisty wpis Long Task i dało hint=2. To test przeglądarkowy/symulacja sygnałów, nie pomiar produkcyjnego HA ani hardware telefonu.

Test-storm-preview sprawdził rzeczywistą stronę ze sterowanym zegarem i kontrolowanym draw: impuls/kanał WebGL, konfigurację Classic, inną pogodę, pauzę i reduced motion. Test-storm-pixels renderował rzeczywisty SwiftShader: WebGL1 i WebGL2 medium rozjaśniły 4920 pikseli w nocy oraz 4764 w dzień; Cinema 19594/19095, Classic 92137. Wymagano różnicy jasności RGB ponad 10. Potwierdza to obecność efektu, nie fizyczną dokładność wyładowania.

Przeszły pacing, gpu-renderer, context WebGL1/2, sky z 12 niezmienionymi skrótami, lab-regression, release-package i webgl-tabs z sześcioma kolejnymi podłączeniami tych samych renderer/kontekst/płótno/program. Test-diagnostics P30 przeszedł jako symulacja ekranu na SwiftShaderze: dane GPU obecne, brak pomylenia z pomiarem Huawei P30. Przeszły node --check, py_compile, build --check i diff --check. Wszystkie osiem źródeł shaderów pozostaje identycznych bajtowo z 7af575a. Nie deklarujemy wzrostu sprzętowych FPS.

Lokalne nazwy statystyk kontrolera skrócono, a build usuwa wyłącznie wcięcia źródła gpu-timing.inc, aby utrzymać limit bez nowych zależności i bez strat danych. Physical Sky: 127941 B, zapas 59 B, SHA-256 fb07406cab968d1aae33f1fe08f99a3b3cfec9fc56c2d7396a92eacf4e9c49ed. Ustawienia/Classic: 127520 B, zapas 480 B, 633e7758629338755fc676ae036a8e2cd71a9fe5feb353020f127bb4296f971b. Pakiet nadal ma trzy moduły. HTTP podglądu potwierdził aktualną stronę i oba moduły. Bez wydania i bez wdrożenia do HA/DOM; cofnięcie commita przywraca poprzednią politykę i podgląd, bez migracji ustawień.


### Roślinność wzgórz i łąk — Physical Sky i Classic

Przed zmianami przełączono się na istniejącą feature/cielo-renderer i potwierdzono HEAD d58595b zgodny z FETCH_HEAD. Nie zmieniano main ani HA. Dodano powierzchniową fakturę trawy, zróżnicowane korony, nieregularne polany i zagajniki, modulując istniejące pola szumu. Brak nowych próbek szumu, marszu terenu, modeli, tekstur i przebiegów. To efekt powierzchniowy, nie obiekty 3D. Szczegóły zanikają z odległością/śladem piksela, są związane z azymutem świata i podlegają sezonowi, oświetleniu, mgle oraz śniegowi. Classic zachowuje osiem kanałów Float32 i cache geometrii oraz gotowego obrazu.

Obejrzano zestawienia przed/po obu silników. Test-render-cost --hills-change porównał 36 buforów: łąki zmienione, wszystkie góry oraz górna połowa kadru nieba identyczne bajtowo. Rozszerzony test-landscape sprawdził obecność polan, strefy brzegowej, gęstych zagajników, faktury trawy, poprawne dane, rozmiar i ponowne użycie cache. Przeszły land-state, lab-regression (azymut 0/90/360), sky (12 dotychczasowych skrótów), context WebGL1/2, release-package i webgl-tabs z sześcioma kolejnymi podłączeniami tego samego renderera, kontekstu, płótna i programu. Przeszły node --check, py_compile, deterministyczny build --check oraz diff --check.

Pierwszy pełny pomiar SwiftShadera ujawnił zbyt duży koszt dodatkowych progów; uproszczono shader do jednej gałęzi z prostym filtrowaniem i bez dodatkowych odczytów szumu. Finalna macierz: Classic geometria 38,95 → 34,20 ms, przemalowanie 21,25 → 22,05 ms, kopiowanie cache poniżej rozdzielczości zegara; WebGL góry 88,40 → 78,65 ms, łąki 54,50 → 60,75 ms. Zmiana czasu niezmienionych gór pokazuje rozrzut środowiska. Dlatego dodatkowo porównano naprzemiennie stary i nowy renderer w jednej karcie, po ośmiu klatkach rozgrzewki, po 20 próbek, odwracając kolejność w każdej parze i wymuszając odczyt po draw. Mediana medium 63,10 → 59,30 ms, high 113,40 → 117,30 ms (+3,4%). To koszt programowego WebGL wraz z synchronizacją, z dużym rozrzutem, a nie sprzętowy czas GPU ani gwarancja FPS telefonu. Liczba próbek i jakość chmur nie zmieniły się; pomiar sprzętowy pozostaje do wykonania.

Build dodatkowo pomija wcięcia sekcji panel (jej szablon HTML jest jednoliniowy) oraz Classic landscape (bez wieloliniowych literałów), zachowując źródła i licencje. Physical Sky 127977/128000 B (zapas 23 B), SHA-256 545720f2b22921005c27419e2b8d9cd11437c1c79ee657013f8e5ba9e17a57cf; UI/Classic 127259 B (zapas 741 B), 380669fc7baa09266ca10b0aaf956aa2409c63a46f717e1b9dada9e3102e13bc. HTTP na porcie 3000 działa przez loopback i adres interfejsu; strona i oba moduły odczytane bajtowo zgodne z aktualnym buildem. Bez wydania HACS, zmian main i wdrożenia do HA. Cofnięcie commita przywraca poprzedni krajobraz, bez migracji konfiguracji.


### Prototyp siatek roślinności 3D tylko dla Physical Sky

Punkt startowy feature/cielo-renderer: 69cfffc zgodny z FETCH_HEAD; zachowano niedokończoną pracę, ale usunięto z niej płaskie sylwetki. Nowa implementacja to samodzielny moduł dwb-plants.js, bez Three.js. Kierunek modeli bryłowych, instancingu i LOD inspirowany ProceduralTerrains/ZyFou (MIT); zachowano pełną licencję i copyright w źródle oraz obu kopiach dystrybucyjnych. Nie zmieniano Classic, main ani HA i nie opublikowano wydania.

Stałe skupiska rozmieszczone według pola terenu i nachylenia: 84 bliższe oraz 112 dalszych drzew, 180 kęp trawy. To liczby całej sceny, nie pojedynczych draw calls. Przykładowy kadr 1440×900 zgłaszał 42/28/65 widocznych instancji. Trzy wspólne modele: 1002, 366 i 126 wierzchołków (334, 122 i 42 trójkąty). Selekcja poza FOV oraz detali mniejszych od piksela działa na CPU i aktualizuje bufory wyłącznie po zmianie kamery/rozmiaru. Przy tym kadrze około 20 tys. widocznych trójkątów łącznie, najwyżej trzy wywołania instancingu. Nie są tworzone osobne programy ani draw calls dla każdego drzewa. Bliskie i dalekie modele mają te same trwałe pozycje w świecie.

Wysokości CPU korzystają z tych samych 65536 bajtów szumu, które trafiają do GPU. Test-hills-height sprawdził 4096 punktów w każdym z WebGL1/2: maksymalna różnica około 0,001722 m. Siatki zasłaniają się buforem głębokości, a teren zasłania fragmenty według dotychczasowego pola wysokości. Bufor głębokości jest nowym kosztem pamięci zależnym od rozdzielczości. Zasoby pozostają z rendererem pomiędzy zakładkami, odtwarzają się po context restore i są usuwane w dispose. Fragmenty roślinności wykorzystują wspólny kod pogody, ekspozycji i ditheringu, więc nie wycinają opadów. Pomiar GPU i fence obejmują nowy przebieg. Profil chmur, liczba próbek i rozdzielczość nie zostały zmienione.

Pełna macierz test-render-cost obejmowała 36 obrazów: wszystkie kadry Classic oraz gór i górna połowa kadru pozostały identyczne; zmiany są wyłącznie na łąkach WebGL. Początkowa gęstsza geometria dawała około 23–35% dodatkowego kosztu programowego renderowania. Po selekcji i uproszczeniu modeli finalne naprzemienne porównanie starego/nowego renderera, po ośmiu klatkach rozgrzewki, 20 próbek, odwracana kolejność w każdej parze i odczyt synchronizujący: medium 56,2 → 63,0 ms (+12,1%), high 108,6 → 118,6 ms (+9,2%). Rozrzut jest duży; SwiftShader wraz z synchronizacją nie jest pomiarem sprzętowego GPU ani Huawei P30. Nie uznano kosztu na urządzeniach za zweryfikowany. Podgląd ma przełącznik „Roślinność 3D (Physical)” do porównania na tej samej scenie bez restartu modeli i zeruje okno pomiarowe po zmianie.

Test-physical-plants: high WebGL1/2 zmienił zauważalnie 8027 pikseli po wyłączeniu drzew oraz 12 po wyłączeniu trawy; rzeczywisty wymuszony Cinema WebGL2 15489/35. WebGL1 z żądaniem Cinema prawidłowo raportuje fallback high. Test sprawdza realne programy, siatki, instancing, brak błędów GL i zwolnienie buforów/programu. Obejrzano natywne kadry prototypu. Trawa ma skalę 0,6–1,2 m i przy tej kamerze pozostaje drobnym detalem. To nadal prototyp, bez cieni drzew rzucanych na łąkę i bez deklaracji fotorealizmu.

Przeszły context (WebGL1/2 z roślinnością i identycznym obrazem po odtworzeniu), lab-regression (0/90/360, sezon/śnieg oraz porównanie on/off tego samego obiektu), release-package (cztery lokalne moduły przez jeden zasób), webgl-tabs (sześć przejść z tym samym obiektem roślinności), sky (12 dotychczasowych skrótów) i storm-preview (kontrolowany draw, dotychczasowe zasady animacji). Test-packed-orbit potwierdził 48 wierszy efemeryd, 6400 bajtów DEM i wszystkie 8185 bajtów HYG. Katalog gwiazd jest teraz bezstratnie pakowany deltą w pięciu płaszczyznach bajtów i deflate, z istniejącym dekoderem. Przeszły node --check, py_compile, build --check oraz diff --check.

Physical Sky: 126510/128000 B (zapas 1490 B), SHA-256 425774f1d04adc556902ba0b0d5ac5b404e8d20c90b965a336d7cdfe175d0521. Roślinność: 10656 B, 591fee11babc0991829807b32aae494213c4c88459ee6bacfdffdaf72a3c2885. UI/Classic pozostaje identyczny bajtowo: 127259 B, 380669fc7baa09266ca10b0aaf956aa2409c63a46f717e1b9dada9e3102e13bc. HTTP na porcie 3000 potwierdził stronę i wszystkie trzy moduły towarzyszące podglądu; odczyt zgodny bajtowo, również przez adres interfejsu. Pakiet feature ma cztery pliki JS, dotychczasowe opublikowane 2.1.0 miało trzy. Nie zmieniano wersji ani nie tworzono tagu. Cofnięcie commita usuwa nowy moduł i przywraca poprzedni renderer, bez migracji ustawień.


### Naprawa ukośnego pasa geometrii roślinności w pionowym kadrze

Punkt startowy feature/cielo-renderer: 2be0a3f zgodny z FETCH_HEAD. Odtworzono zgłoszony obraz: medium, pionowe proporcje 504×951 przekazane do resize (bufor 252×476), azymut 137°, zachmurzenie i stały czas. Przed poprawką ukośny pas przechodził przez niebo; test wykazał 3487 zmienionych pikseli powyżej konserwatywnej granicy wszystkich siatek. Przyczyną było nadpisywanie gl_Position pojedynczego wierzchołka punktem (2,2,2,1) przy abs(az)>0,6*FOV. Dla trójkąta częściowo przekraczającego lewą krawędź dawało to powierzchnię rozciągniętą w poprzek kadru.

Usunięto tę operację; zachowano ciągłą projekcję i pozostawiono przycinanie standardowemu clipperowi GPU. Selekcja całych instancji na CPU pozostaje bez zmian. Nie dodano próbek, geometrii ani przebiegów. Nie zmieniono modeli, chmur, Classic ani konfiguracji HA. Prototyp nie jest uznany za wizualnie zatwierdzony.

Nowy test-plants-clipping wyznacza granicę nieba na podstawie rzeczywistych wierzchołków modeli, wysokości i promieni instancji. Wymaga jednocześnie widocznej roślinności oraz identycznego nieba powyżej tej granicy po wyłączeniu modeli. Po zmianie wszystkie 18 przypadków (dziewięć kamer w WebGL1/2: pionowe 137/136/138, poziome 137 i 0/1/180/359/360) mają zero naruszonych pikseli nieba. Przy 137° pozostało 2045 prawidłowo zmienionych pikseli w obszarze terenu i drzew. Obejrzano kadry przed/po; pas zniknął. Są to rzeczywiste bufory SwiftShadera, nie pomiar sprzętowego telefonu.

Przeszły także physical-plants high, context WebGL1/2 z identycznym obrazem po odtworzeniu, lab-regression (kamera, sezon, śnieg, on/off bez restartu), release-package, node --check, py_compile, build --check i diff --check. Moduł roślinności ma 10686 B, SHA-256 b2b1b48fe862ad0c7e65296c1bb0749da0cc9d0a25286aa23f6108282dec2aea. Główny Physical Sky oraz UI/Classic pozostały identyczne bajtowo z 2be0a3f. HTTP podglądu potwierdził bieżący moduł i pozostałe zasoby. Bez zmian main, tagu, wydania ani wdrożenia do HA.


### Dopracowanie koron, pni i obrzeży zagajników Physical Sky

Przed zmianami potwierdzono feature/cielo-renderer na 2983284, zgodnym z FETCH_HEAD. Zmiany dotyczą tylko modułu roślinności i jego testów/dokumentacji; główny renderer, shadery chmur i UI/Classic pozostają identyczne bajtowo. Nie zmieniano main ani HA, nie tworzono wydania ani tagu.

Bliskie korony mają sześć niższych i szerszych skupisk, pień z trzema rozwidleniami oraz stożkowe przekroje gałęzi. Dalsze modele zachowują trzy główne skupiska. Normalne są dostosowane do spłaszczenia brył i skierowane na zewnątrz; test sprawdza również zgodność windingu. Każde drzewo ma trwałą szerokość w dwóch osiach, pochylenie i odcień z ziarna instancji. Normalne otrzymują odwrotne skalowanie i korektę dla ścinania. Nie dodano atrybutu instancji ani obliczeń sin/cos do zróżnicowania w vertex shaderze. Pnie mają bardziej neutralny odcień kory. Zagajniki są wyciągnięte i zakrzywione w różnych kierunkach, z niższymi drzewami na obrzeżach. Nadal 196 drzew (84 bliższe/112 dalszych) i 180 kęp, najwyżej trzy wywołania instancingu.

Ta sama jedna próbka szumu barwy listowia steruje teraz także drobnymi prześwitami tylko w koronach drzew. Prześwity oraz drobna zmienność koloru są filtrowane śladem piksela i zanikają w oddali. Puste fragmenty są odrzucane przed marszem zasłaniania przez teren. Instancing, wspólne efekty pogody, sezon i śnieg pozostają zachowane; nie dodano tekstur, buforów ani drugiej próbki szumu. Budżety blisko/daleko/trawa: 324/118/42 trójkąty wobec wcześniejszych 334/122/42, odpowiednio 972/354/126 wierzchołków.

Obejrzano natywne kadry poziome i pionowy high 137°, a także zestawienie przed/po medium 137° z identycznym czasem, pogodą i FOV. Nowe test-plant-models (Node) sprawdziły skończone dane, normalne, winding i limity geometrii. Test-plants-clipping ma konserwatywny promień uwzględniający maksymalne poszerzenie 1,3 oraz pochylenie 0,15 wysokości modelu; wszystkie 18 przypadków WebGL1/2 dały zero zmienionych pikseli nieba ponad granicą siatek. Pas geometrii nie wrócił. Przy medium 137° pozostało 1805 prawidłowo zmienionych pikseli roślinności/terenu.

Test-physical-plants ma jawne --yaw i --portrait; domyślnie ustawia północ, podczas gdy wcześniejszy test bez yaw używał astronomicznej kamery skierowanej na południe. Dlatego nie porównujemy ich dawnych liczników pikseli jako regresji wyglądu. W bieżącym północnym high WebGL1/2 wyłączenie drzew zmieniło 3263 piksele, trawy 38; w faktycznym wymuszonym Cinema WebGL2 6315/67. Pionowe high 137° dało 5079/11. Zachowane właściwe fallbacki, brak błędów GL i zwolnienie programów/buforów. Przeszły context (WebGL1/2, identyczny obraz po odtworzeniu), lab-regression (0/90/360, sezon/śnieg oraz on/off bez restartu), release-package (cztery lokalne moduły), webgl-tabs (sześć kolejnych przejść z tym samym rendererem i roślinnością) oraz kontrole node --check, py_compile, build --check i diff --check.

Naprzemienne porównanie starej i nowej klasy roślinności na tym samym głównym rendererze: po osiem klatek rozgrzewki, 20 próbek, odwracana kolejność w parze, odczyt synchronizujący. Rzeczywiste mediany obu środkowych próbek: medium 0° 71,20 → 67,35 ms, medium 137° 76,50 → 81,95 ms, high 0° 105,10 → 109,65 ms, high 137° 119,75 → 122,00 ms. Rozrzut jest duży (w tych przypadkach około -5,4% do +7,1% mediany); nie potwierdzono jednolitego przyspieszenia ani sprzętowego kosztu GPU. To SwiftShader wraz z synchronizacją, nie FPS P30. Zmniejszono geometrię, lecz szersze korony mogą pokrywać więcej pikseli. Nie deklarujemy zatwierdzonego fotorealizmu ani braku kosztu na urządzeniach.

Moduł roślinności: 12255 B, SHA-256 fd6e5fd01996899e3b6a0554987541c16bab1d30e60643ed1167ec15fe7f7c46. Physical Sky pozostał 126510 B / 425774f1d04adc556902ba0b0d5ac5b404e8d20c90b965a336d7cdfe175d0521, UI/Classic 127259 B / 380669fc7baa09266ca10b0aaf956aa2409c63a46f717e1b9dada9e3102e13bc. HTTP podglądu potwierdził aktualną stronę i moduły zgodne bajtowo. Dalsza ocena wyglądu, cieni na podłożu i kosztu sprzętowego pozostaje otwarta. Cofnięcie commita przywraca poprzedni model bez migracji ustawień.


### Gęstsze wnętrza i podszyt Physical Sky

Przed pracą potwierdzono feature/cielo-renderer na 15241dd zgodnym z FETCH_HEAD. Duże drzewa zwiększono z 196 do 280: po 20 zamiast 14 w każdym z 14 zagajników, z sześcioma dodatkowymi bliżej środka. Dodano 84 młode drzewa i 168 krzewów na obrzeżach tych samych wygiętych elips; otwarte polany nie otrzymują losowego zasiewu. Pozostawiono 180 kęp trawy. Łącznie najwyżej 712 instancji całej sceny, nie pojedynczego kadru. Wszystkie 196 pierwotnych 8-elementowych rekordów drzew występują w nowym układzie, a rekordy 180 kęp trawy są identyczne; sprawdzono to w czterech wariantach porównania starej i nowej klasy. Stałe strumienie zagajników oraz niezależny strumień podszytu/trawy zapobiegają przesuwaniu kompozycji po zmianie liczby roślin.

Krzew składa się z trzech niskich skupisk liści, ma 72 trójkąty. Młode drzewa współdzielą model i bufor dalszych drzew (118 trójkątów). Pozostałe modele są bez zmian: bliski 324, trawa 42. Dodano jeden model i dwa bufory; najwyżej cztery wywołania instancingu dla roślinności zamiast trzech. Nie dodano programu ani tekstury. Oba literały shaderów roślinności są identyczne bajtowo z wcześniejszą klasą. Główny renderer, shadery chmur i UI/Classic pozostały identyczne. Krzewy dalej niż 850 m albo mniejsze od 1,5 piksela są odrzucane na CPU; dla innych roślin pozostaje próg 0,7 piksela. Nominalne skale podszytu: krzewy około 1,5–4 m, młode drzewa 3,5–8 m. Wspólne światło, sezon, śnieg, mgła, opady, zasłanianie przez teren i depth test pozostają aktywne.

Test-physical-plants osobno wyłącza drzewa, trawę i krzewy, sprawdza górne limity 712 instancji i czterech wywołań, populacje, GL oraz zwolnienie ośmiu buforów i programu. High WebGL1/2: 3597 pikseli po wyłączeniu drzew, 38 trawy, 128 krzewów. Faktyczny wymuszony Cinema WebGL2: 6985/67/243. Pionowe high 137°: 5863/11/156. Test-plant-models potwierdził skończone dane, normalne, winding i budżety wszystkich czterech siatek. Test-plants-clipping obejmuje także krzewy i we wszystkich 18 przypadkach dał zero naruszonych pikseli nieba ponad granicą siatek. Przeszły context WebGL1/2 (identyczna klatka po odtworzeniu), lab-regression (kamera 0/90/360, sezon/śnieg oraz on/off bez restartu), release-package i webgl-tabs z sześcioma przejściami tych samych zasobów. Przeszły node --check, py_compile, build --check i diff --check. Obejrzano natywne kadry poziome i pionowy 137°.

Naprzemienne porównanie starej i nowej klasy na identycznym głównym rendererze: po osiem klatek rozgrzewki, 20 próbek, odwracana kolejność w parze, odczyt synchronizujący. Mediany: medium 0° 72,15 → 75,15 ms; medium 137° 72,90 → 80,85 ms; high 0° 107,30 → 113,55 ms; high 137° 153,35 → 158,70 ms. W tych warunkach około +3,5–10,9%, z dużym rozrzutem. To SwiftShader wraz z synchronizacją przy żądanym 384×240, nie sprzętowy czas GPU, wynik telefonu ani gwarancja FPS. Więcej roślin zwiększa łączną geometrię i pokrycie pikseli; nie deklarujemy zerowego kosztu. Do oceny na sprzęcie pozostaje porównanie przez istniejący przełącznik roślinności w podglądzie.

Moduł roślinności ma 13597 B, SHA-256 33bb7550420536b22428e7539f94eeaeab8d3833f5f6e81b3850ac395ad37b7a. Physical Sky: niezmienione 126510 B / 425774f1d04adc556902ba0b0d5ac5b404e8d20c90b965a336d7cdfe175d0521. UI/Classic: niezmienione 127259 B / 380669fc7baa09266ca10b0aaf956aa2409c63a46f717e1b9dada9e3102e13bc. Bez zmian main ani HA, tagu i wydania. Nadal prototyp do oceny wyglądu i kosztu; cofnięcie commita przywraca poprzednią gęstość bez migracji ustawień.

HTTP na porcie 3000 potwierdził bieżącą stronę i wszystkie moduły zgodne bajtowo z buildem, także przez adres interfejsu. Podgląd zawiera gęstszy wariant i podszyt.

### Materiały CC0 i ciągłe pokrycie łąk Physical Sky

Przed modyfikacjami potwierdzono feature/cielo-renderer na 8e7c6f1, równym FETCH_HEAD. Użytkownik zmienił priorytet na realizm przed wydajnością. Po jego zgodzie i zmianie konfiguracji domen potwierdzono dostęp do API Poly Haven (HTTP 200). Do lokalnych atlasów użyto przypiętych paczek CC0 projektu ProceduralTerrains: Grass004 i Ground037 (Lennart Demes), brown_mud_dry (Rob Tuytel), forest_ground_04 (Rob Tuytel, Rico Cilliers). Manifest zawiera oryginalne adresy, commit źródłowy, ścieżki i SHA-256. Skrypt odtwarzania sprawdza paczki; ponowne przygotowanie atlasów dało identyczne bajty (Pillow 13.0.0, libwebp 1.6.0).

Kolor, normalne i szorstkość pokrywają cały grunt, z dwiema skalami, mipmapami i okresowymi obrzeżami kafli. Sezon, śnieg i deszcz zmieniają materiał. Wspólne pole lasu steruje ściółką, maską śniegu i rozmieszczeniem roślin. Zastępuje wcześniejsze 14 małych wysp. Obserwator na łąkach znajduje się około 2,2 m nad gruntem zamiast 35 m; dostosowano początek marszu przecięcia oraz zasłaniania roślin. Góry i wariant awaryjny zachowują dawną wysokość oka. Drzewa mają zaburzoną siatkę 18 m do 1,6 km, bliska trawa około 5–80 m. Bieżąca deterministyczna scena: 7480 dużych drzew, 1438 młodych, 564 krzewy i 8830 kęp trawy, razem 18312; to populacja świata, nie liczba jednocześnie widoczna. Cztery modele i najwyżej cztery wywołania instancingu pozostają. Poprzedni układ 712 instancji jest wariantem awaryjnym bez materiałów.

Test-physical-plants przeszedł WebGL1/2 high oraz wymuszone prawdziwe Cinema WebGL2; WebGL1 Cinema poprawnie spadło do high. Wyłączenie drzew/trawy/krzewów zmieniło odpowiednio 22807/6228/93 piksele w high oraz 43996/12177/193 w Cinema. Nie było błędów GL, program i bufory zostały zwolnione. Obejrzano natywne kadry poziomy high i pionowy medium 137°. Test-plants-clipping: wszystkie 18 kamer WebGL1/2, zero zmian ponad konserwatywną granicą siatek; w pionowym 137° 10207 prawidłowo zmienionych pikseli roślinności. Test modeli potwierdził skończone dane, normalne, winding i niezmienione budżety siatek 324/118/42/72 trójkąty.

Test-ground-materials porównał 256 punktów CPU/GPU w każdym kontekście: maksymalna różnica 0,00195865, pełny zakres 0–1, poprawne tekstury i fallback, bez żądań HTTP. Test kontekstu obejmuje teraz również nowe tekstury po odtworzeniu i ich zwolnienie. W końcowym przebiegu obraz był identyczny w obu kontekstach; podczas rozwoju wystąpiły różnice zaokrąglenia niewielu kanałów, dlatego test ma jawny limit 1/255 dla mniej niż 0,1% bajtów, tylko w dolnych 45% obrazu, bez zmiany alfy i nieba. Nie deklarujemy bezwarunkowej zgodności bajt w bajt na wszystkich sterownikach.

Materiały są osadzone w istniejącym dwb-plants.js; brak nowego zasobu HACS, CDN i pobierania w runtime. Dwie tekstury należą do konkretnego renderera; obrazy dekodowane raz na moduł. Build: Physical Sky 126645 B (a7c65497559a57368da649259eb68a147f35a74396fad6eff7842de6f7a103b1), roślinność/materiały 107421 B (822d61a0ce0218503d8b776a0d49775025abbf0cef471b6baa5d304c5688fd48), UI/Classic niezmienione 127259 B (380669fc7baa09266ca10b0aaf956aa2409c63a46f717e1b9dada9e3102e13bc). Źródła Classic i oba jego pliki wynikowe porównano bajtowo z HEAD. HTTP 3000 na loopback i lokalnym interfejsie zwrócił stronę i moduły zgodne bajtowo z buildem.

Zgodnie z priorytetem użytkownika zwiększono koszt sceny; nie deklarujemy płynności P30 ani zerowego kosztu. To testy Chromium/SwiftShader, nie sprzętowy pomiar GPU. Korony, struktura źdźbeł i cienie roślin rzucane na grunt nadal wymagają dopracowania. Materiały fotograficzne nie oznaczają zatwierdzonego fotorealizmu. Bez zmian main i HA, bez wydania i tagu. Cofnięcie commita przywraca poprzedni krajobraz bez migracji ustawień.

Końcowo przeszły także lab-regression (roślinność on/off, azymut 0/90/360, sezon/śnieg, ciągłość), release-package (cztery lokalne moduły), webgl-tabs (sześć kolejnych przejść z tym samym rendererem, GL, canvas, programem, roślinnością i obiema teksturami podłoża), test-sky (12 referencji nieba), build --check, node --check, py_compile i diff --check. Wzrost kosztu roślinności nie był optymalizowany ani przedstawiany jako wynik wydajności sprzętowej.

### Drobniejsze listowie, źdźbła i kierunkowy cień koron

Przed modyfikacjami potwierdzono feature/cielo-renderer na e1574c4 zgodnym z FETCH_HEAD. Zachowano lokalne materiały CC0, całą kompozycję wzgórz, wysokość oka oraz algorytmy i budżety chmur. Usunięto progowe przełączanie trawy/runa, zastępując je ciągłym mieszaniem obu tekstur w dwóch skalach.

Korona bliska ma 19 mniejszych skupisk zamiast sześciu dużych brył; dalsza 13 zamiast trzech. Dodano drobniejsze rozgałęzienia, zwiększono prześwity i przybliżoną transmisję światła przez listowie. Skraj lasu ma więcej młodych drzew i mniejsze wysokości. Kępa trawy ma 24 cieńsze, wygięte źdźbła o różnych wysokościach zamiast siedmiu szerokich wstęg; pole szumu różnicuje wysokość całych kęp. Budżety bliski/dalszy/trawa/krzew: 870/322/144/168 trójkątów. Zachowano cztery modele, bufory i najwyżej cztery wywołania instancingu. Populacja świata: 7614 dużych drzew, 1304 młode, 564 krzewy i 8830 kęp trawy, razem nadal 18312.

Dodano kierunkowe cienie obwiedni koron. Trzecia tekstura podłoża, 1024×1024 RGBA, obejmuje ±1,8 km i zawiera górną/dolną wysokość koron oraz pokrycie. Mapa wynika z pozycji i wysokości tych samych instancji, jest niezależna od kamery i nie wymaga przebudowy przy zmianie pory lub azymutu. Łączenie koron odbywa się w Float32 przed kwantyzacją, żeby nakładanie nie wzmacniało błędu zaokrąglenia wysokości. To około 4 MiB dodatkowej pamięci tekstury i przejściowo około 16 MiB buforów CPU podczas tworzenia mapy. Rysowanie roślinności zostało rozdzielone od jej inicjalizacji: mapa powstaje przed pierwszym rysowaniem gruntu. Ukrycie roślinności wyłącza także cień.

Shader próbkuje 15 punktów promienia ku dominującemu światłu od 3 do około 180 m. Półcień poszerza się z długością promienia; zaciemnia bezpośrednią składową oświetlenia gruntu, pozostawiając światło rozproszone. Obsłużono także pionowy kierunek światła bez normalizacji zerowego wektora poziomego. Jest to przybliżenie obwiedni, nie cień pojedynczego liścia; małe krzewy i długie cienie przy horyzoncie są ograniczone rozdzielczością oraz zasięgiem. Renderer żąda MSAA dla wygładzenia krawędzi siatek, bez odtwarzania kontekstu przy zmianie profilu; wsparcie jest raportowane przez test, nie zakładane.

Build: Physical Sky 126676 B (cb68eac35de5ad599e24262c5c622575f8a518939be0b593ad41ec9b675f1bb3), roślinność/materiały 111924 B (730c2aa987bf795e8b2f17b0903392e32e4b8e9e9783619048bd35835b3201c6). UI/Classic pozostał 127259 B (380669fc7baa09266ca10b0aaf956aa2409c63a46f717e1b9dada9e3102e13bc). Nie dodano modułu, CDN, zależności runtime ani nowych materiałów zewnętrznych. Bez zmian Classic, main i HA; bez tagu, wydania i migracji ustawień. Więcej geometrii, próbek oraz MSAA zwiększa koszt — zgodnie z priorytetem użytkownika nie obniżano szczegółów chmur w ramach kompensacji. Sprzętowa wydajność i dalsza ocena realizmu pozostają otwarte.

Walidacja: test modeli potwierdził skończone dane, normalne, winding i budżety 870/322/144/168. Native high WebGL1/2 oraz wymuszone Cinema WebGL2 przeszły testy osobnej widoczności drzew, trawy i krzewów; WebGL1 Cinema poprawnie spadło do high. Konteksty zgłosiły rzeczywiste antialias=true. Test 18 kamer WebGL1/2 dał zero zmian ponad konserwatywną granicą siatek; w pionowym medium 137° 7937 pikseli roślinności/podłoża zmieniło się prawidłowo. Obejrzano natywne kadry poziomy high, pionowy medium z chmurami oraz pionowy wieczorny high 137° (UTC 17).

Test cieni w obu kontekstach: po odwróceniu kierunku światła cień przeszedł na przeciwną stronę, punkty nasłonecznione miały widoczność 1, zacienione około 0,149; obsłużono zenit, światło pod horyzontem oraz wyłączenie roślinności. Mapy dwóch nakładających się koron były identyczne bajtowo po odwróceniu kolejności wejścia. Test sprawdził też aktywność cienia już w pierwszej klatce rzeczywistej sceny. Test pola CPU/GPU ponownie dał maksymalnie 0,00195865 różnicy. Po utracie i odtworzeniu kontekstu: WebGL1 zero różnic, WebGL2 cztery kanały różniące się o 1/255 w dopuszczonym obszarze; tekstury zostały odtworzone i zwolnione poprawnie.

Przeszły lab-regression (roślinność, azymut/sezon/śnieg, ciągłość), release-package (cztery lokalne moduły) oraz webgl-tabs: sześć kolejnych przejść z tym samym rendererem, GL, canvas, programem, roślinnością i trzema teksturami podłoża, bez zerowania czasu. To Chromium/SwiftShader; dłuższe renderowanie testowe nie jest pomiarem fizycznego telefonu ani sprzętowego czasu GPU. Źródła i pliki wynikowe Classic porównano bajtowo z HEAD. HTTP 3000 na loopback i interfejsie lokalnym zwrócił aktualną stronę i moduły zgodne bajtowo z buildem.

Końcowo test-sky potwierdził wszystkie 12 niezmienionych referencji nieba, także high/Cinema. Przeszły build --check, node --check, py_compile i diff --check. Wyższy koszt nie został skompensowany pogorszeniem algorytmów ani budżetów chmur. Zmiany pozostają etapem do oceny wizualnej, a nie deklaracją zatwierdzonego fotorealizmu.

### Zgłoszenie 203°: rozwidlenia i brak dalszych wzgórz

Przed zmianami potwierdzono feature/cielo-renderer na d31c42b równym FETCH_HEAD. Odtworzono kadr ze zgłoszenia: azymut 203°, 21 czerwca 2026, 15:00 Warszawa, sunny, medium, FOV 1,1 i rzeczywisty bufor 504×951. W poprzednim modelu dolne skupiska liści zaczynały się wysoko, część grubych rozwidleń była odsłonięta, a dalszy model nie miał gałęzi łączących boczne skupiska z pniem. Korona została obniżona, wypełniona centralnym skupiskiem, a sześć cieńszych gałęzi kończy się teraz w rzeczywistych centrach liści obu modeli. Przyciemniono korę i zawężono nominalne wysokości: dojrzałe 12–21 m, młode 5–9 m, przed mnożnikiem obrzeża. Budżety bliski/dalszy/trawa/krzew: 888/382/144/168 trójkątów. Nie zwiększono populacji, liczby modeli ani wywołań instancingu. Obwiednię cieni dostosowano do niższej korony.

Po obniżeniu obserwatora do 2,2 m marsz zaczynał się od 3 m, ale dawny limit 22 kroków kończył rzeczywiste próbkowanie około 1,6 km. Nowe, szerokie grzbiety narastają płynnie dopiero poza 1,7 km, osiągając pełny udział przy 4,8 km. Zachowano bazowe wysokości lokalnej łąki i stanowisk roślin do 1,6 km. Marcher wzgórz i shader zasłaniania roślin używają teraz 40 kroków ze współczynnikiem 1,25; teren jest próbkowany do około 18 km. Pozostawiono bisekcję i atmosferyczną perspektywę. To dokładniejsze próbkowanie, nie gwarancja wykrycia każdej wąskiej przeszkody. Nie zmieniano modelu gór SRTM, wysokości oka ani shaderów/budżetów chmur.

Nowy test-hills-background mierzy rzeczywiste trafienia terenu powyżej 3 km. W przypadku 203°, medium i buforze 252×476 liczba takich pikseli wzrosła z 259 (wyłączony jedynie dalszy składnik wysokości) do 4627 w WebGL1 i WebGL2. Test-hills-height obejmuje teraz obszary 3,2 i 16 km: maksymalna różnica CPU/GPU odpowiednio około 0,001722 i 0,003341 m w obu kontekstach. Potwierdza to zgodność modelu obliczeniowego, nie zgodność terenu z rzeczywistą lokalizacją. Test modeli potwierdził normalne, winding, skończone dane i budżety 888/382/144/168.

Build: Physical Sky 126800 B (38d966b146dd1ece190042b6d6b73dfb0da21b59f617c507914b986de1a5c050), roślinność/materiały 112054 B (8e5452d418fd466d9e59a7c89c87f9810adaf65e7137132edaed7f8e05e00816); UI/Classic niezmienione 127259 B (380669fc7baa09266ca10b0aaf956aa2409c63a46f717e1b9dada9e3102e13bc). Dalszy krajobraz pozostaje syntetycznym polem wzgórz, a testy wykonywane są w Chromium/SwiftShader. Więcej próbek może zwiększyć koszt; nie podano nowych wyników sprzętowych ani gwarancji płynności telefonu. Bez zmian Classic, main i HA; bez tagu, wydania i migracji ustawień.

Przeszły testy high WebGL1/2 oraz wymuszonego Cinema WebGL2 w poziomym obszarze CSS 800×500; WebGL1 Cinema poprawnie korzystało z high. To mniejszy bufor funkcjonalny niż dawne 1440×900, więc nie porównujemy liczników pikseli ani czasu między tymi przebiegami. Osobno sprawdzano kadr zgłoszenia 504×951. Test-plants-clipping obejmuje teraz 20 przypadków, w tym 203° w obu kontekstach: wszystkie miały zero zmian ponad konserwatywną granicą siatek; w przypadku 203° poprawnie zmieniło się 6351 pikseli roślinności/podłoża. Test cieni ponownie potwierdził kierunek, zenit, wyłączenie, pierwszą klatkę i niezależność od kolejności koron. Po odtworzeniu kontekstu w każdej wersji WebGL różnił się jeden kanał o 1/255 w dopuszczonym obszarze; zasoby zostały poprawnie odtworzone i zwolnione.

Przeszły lab-regression (roślinność, azymut/sezon/śnieg, ciągłość) i release-package (cztery lokalne moduły). Źródła i pliki wynikowe Classic są identyczne bajtowo z HEAD. HTTP 3000 na loopback i lokalnym interfejsie zwrócił aktualną stronę i moduły zgodne bajtowo z buildem.

Końcowo przeszły webgl-tabs: sześć kolejnych przejść z tym samym rendererem, GL, canvas, programem, roślinnością i trzema teksturami podłoża, bez zerowania czasu. Test-sky potwierdził wszystkie 12 niezmienionych referencji nieba. Przeszły także build --check, node --check, py_compile i diff --check. Dane efemeryd, materiały CC0, ustawienia jakości chmur i Classic pozostają bez zmian. Poprawkę udostępnia wyłącznie podgląd rozwojowy, bez wdrożenia do HA.

Obejrzano końcowy kadr 203° w buforze 504×951 i porównano go z zapisanym obrazem d31c42b przy tych samych ustawieniach. Dalsze wzgórza są widoczne za lasem, a bliższa łąka zachowuje dotychczasowy układ. Odsłonięte rozwidlenia są cieńsze, ciemniejsze i lepiej osłonięte koroną. Ocena naturalności pozostaje wizualna; nie zadeklarowano usunięcia wszystkich ograniczeń proceduralnych modeli.

### Ruchome cienie z tego samego pola chmur co niebo

Pracę rozpoczęto na feature/cielo-renderer, HEAD d57ebe0 zgodnym z FETCH_HEAD. Zachowano Classic, geometrię terenu, roślinność, materiały CC0, efemerydy oraz parametry i algorytmy widocznych chmur. Dodano lokalny moduł źródłowy cloud-shadows.js, osadzany w istniejącym dwb-plants.js; pakiet nadal ma cztery pliki JS, bez CDN i pobierania w runtime.

Standardowe profile korzystają z funkcji density istniejącego shadera, a Cinema z własnego weather/coverage/shape/erode i już obecnych tekstur 3D. Cienie dwóch cienkich pięter również używają ich źródłowych pól i grubości optycznych. To nie jest osobny animowany szum podobny do chmur. Osobny przebieg całkuje 32 próbki warstwy 1–2,6 km do mapy transmisji 512×256 RGBA8: obszary o bokach 8 i 64 km, po 256×256, zajmują około 512 KiB. Kanały zawierają pełną i częściową transmisję cumulusów oraz osobne transmisje pięter 4,6 i 9 km. W Cinema LOD erozji odpowiada śladowi teksela mapy. Poniżej progu widoczności niskiej warstwy nie ma jej cienia.

Mapa jest zakotwiczona w świecie, z rzutowaniem wzdłuż dominującego światła i korektą wysokości względem oka. Uwzględnia wysokość gór i koron; wewnątrz cumulusów interpoluje grubość optyczną, a nad warstwami ich cień zanika. Przygasza bezpośrednią składową gruntu, mokre odbicia i bezpośrednie/przeświecające światło liści; zachowuje rozproszone światło nieba. Korzysta z tego samego kierunku lightDir co niebo, także przy przewadze Księżyca. Wiatr i czas wpływają na te same pola co chmury nad obserwatorem.

Zmiany czasu, wiatru, zachmurzenia, ciemności, kierunku światła i profilu odświeżają mapę; pauza oraz obrót/FOV/rozmiar kamery nie wymagają nowego przebiegu, jeśli pola są niezmienne. Światło jest przeliczane na współrzędne świata przed kluczem pamięci. Mapa jest gotowa przed pierwszym rysowaniem powierzchni i zachowuje teksturę przy zmianie jakości. Ma własny program/FBO i odtwarza zasoby po utracie kontekstu. Koszt jej liczenia jest uwzględniony w istniejącym pomiarze GPU nieba/kompozycji.

Nowy test-cloud-shadows przeszedł medium/high WebGL1/2 oraz rzeczywisty wymuszony Cinema WebGL2. W kontrolowanej scenie transmisja niskiej warstwy obejmowała zakres około 0,00784–1, w Cinema 0–1. W wybranych częściowo zacienionych punktach obu obszarów różnica wobec 256 próbek wyniosła maksymalnie około 0,00784 (standard) i 0,01961 (Cinema). To wybrane promienie, nie globalna granica błędu. Potwierdzono ruch osobno od wiatru i rozwoju w czasie, brak liczenia pauzy, brak zależności mapy od kamery, zgodność wysokości na tym samym promieniu, większą transmisję wewnątrz warstwy, światło nad wszystkimi piętrami, góry oraz wyłączenie przy sunny. Test odtworzył mapę medium po utracie WebGL1/2 (różnice nie większe niż 1/255) i sprawdził zwolnienie tekstury, FBO i programu.

Obejrzano natywne kadry high z włączonym i wyłączonym efektem dla tej samej sceny partlycloudy. Zmieniło się 100159 pikseli powierzchni, a górna połowa obrazu pozostała identyczna. Ocena siły i położenia cieni zależy od tego, czy chmura rzeczywiście znajduje się na promieniu do światła; nie wymuszamy plam cienia pod każdą chmurą widoczną przed kamerą.

Ograniczenia: są to cienie artystycznego, warstwowego modelu, a nie odtworzenie rzeczywistych chmur nad lokalizacją HA. Mapa przybliża penumbrę rozdzielczością 31,25/250 m i filtracją, przejście głębokości jest interpolowane, a przy samym horyzoncie i brzegu dalekiego obszaru efekt płynnie słabnie. Nie symulujemy pełnego transportu światła ani niezależnych wielu źródeł. Dodatkowy przebieg może zwiększać czas GPU; nie redukujemy w zamian detalu widocznych chmur. Testy Chromium/SwiftShader nie są pomiarem fizycznego P30 ani gwarancją FPS.

Build: Physical Sky 127259 B (cc9172c7901b8d2ede1d2e8907ef5e363c06a4da06e10cc05457983bad9b1d35), roślinność/materiały/cienie 121004 B (275beb94e5fab35fbee4e1543dd9af18a2473f36ec8876a9e5f8cf048bdc2132). UI/Classic niezmienione 127259 B (380669fc7baa09266ca10b0aaf956aa2409c63a46f717e1b9dada9e3102e13bc). Po ponownym uruchomieniu środowiska potwierdzono zachowanie zmian i zgodność deterministycznego builda. Bez zmian main ani HA, tagu i wydania.

Końcowa walidacja po ponownym uruchomieniu środowiska: test-cloud-shadows przeszedł ponownie wszystkie pięć wariantów. Dodatkowo wymuszono rzeczywiste ponowne liczenie po zmianie kamery (identyczna mapa), sprawdzono światło pod horyzontem oraz nocną scenę z dominującym Księżycem. Przeszły pełne testy roślinności przy aktywnym partlycloudy w high WebGL1/2 i Cinema WebGL2 (obszar CSS 800×500); WebGL1 Cinema użyło high. Quick test przycinania pionowego 137° dał zero zmian ponad granicą siatek. Geometria 888/382/144/168 i populacja pozostają bez zmian.

Przeszły context (nowy obiekt/mapa/program po odtworzeniu, zwolnienie zasobów; trzy/jeden kanał o 1/255 różnicy w dozwolonym obszarze), lab-regression, release-package i webgl-tabs: sześć kolejnych przejść z tą samą mapą cieni chmur, rendererem, GL, canvas, programem i roślinnością. Test-sky potwierdził wszystkie 12 niezmienionych referencji nieba. Rozszerzony test-gpu-renderer --cloud-shadows potwierdził, że aktualizacja mapy jest objęta „sky”, a kolejność w Cinema pozostaje clouds/end/sky/end. Pełna mapa transmisji i kadr skierowany nad grunt były identyczne z pomiarem i bez niego. Node test-gpu-timing potwierdził gotowość, disjoint, kolejkę, zmianę profilu oraz utratę/brak rozszerzenia. Wyniki z natywnego timera były oznaczone jako WebGL programowy; nie traktujemy ich jako sprzętowego benchmarku.

Pierwsza próba dodatkowego testu timera przy bardzo małym kadrze 46×35 z widocznym gruntem ujawniła kilka różnic kanałów pierwszego wiersza do 3/255. Nie zwiększano tolerancji, nie zmieniano materiałów i nie przesądzono przyczyny. Test timera rozdzielono od tego przypadku: kontroluje dokładnie pełną mapę danych oraz niebo i rzeczywisty zakres pomiaru, a sceny PBR mają osobne regresje. Przypadek brzegowy pozostaje zapisany do dalszej analizy.

Przeszły build --check, node --check, py_compile i diff --check. Źródła i pliki wynikowe Classic porównano bajtowo z HEAD. HTTP 3000 na loopback i lokalnym interfejsie zwrócił aktualną stronę oraz moduły zgodne bajtowo z buildem. Dokumentację i postępy uzupełniono po polsku. Zmiany pozostają eksperymentem do oceny wyglądu i kosztu na urządzeniach, bez zmian main i HA.


### Pomiar kosztu i cache selekcji roślin bez zmiany zaakceptowanego wyglądu

Rozpoczęto z czystego feature/cielo-renderer, HEAD i FETCH_HEAD 5a23f8b. Zgodnie z akceptacją wyglądu zachowano geometrię, materiały, gęstość roślinności, wszystkie shadery, parametry chmur i cieni. Classic, main i HA poza zakresem.

Dodano pamięć niezmiennych kątów i odległości instancji, liczonych raz z ich współrzędnych Float32. Float64 zachowuje wynik dotychczasowych atan2/hypot; kolejność i progi selekcji pozostają identyczne. Dodatkowe 16 B na instancję to 292992 B, około 286 KiB RAM dla obecnych 18312 roślin. Korzyść dotyczy zmian kamery, a nie nieruchomej sceny.

Nowy test-plant-culling porównał wszystkie wysyłane Float32 dla 123 kombinacji kamery, w tym przejście przez 0/360°, różne FOV i rozmiary. Sprawdził też brak ponownego wysyłania przy tej samej kamerze. Fixture CPU ma 14616 instancji na kontrolowanym, płaskim podłożu i zmiennym pokryciu; nie zastępuje populacji produkcyjnej. Pięć naprzemiennych serii po 120 obrotów, z mockiem GL: mediana starej selekcji 196,10 ms, nowej 131,12 ms, około 33% mniej czasu CPU (1,63 → 1,09 ms na selekcję). To mikrobenchmark selekcji, bez rzeczywistych uploadów i GPU, nie wzrost FPS całej sceny. Osobny fragment samych niezmiennych obliczeń zmniejszył się z 16,71 do 3,28 ms na 20 przejść populacji. Przeszedł test modeli: nadal 888/382/144/168 trójkątów.

Dodano test-physical-stage-cost: natywne zapytania GPU, osobno synchronizowany zegar ścienny, mediany i surowe próbki etapów shadow/sky/terrain/plants/full, profile High i wymuszony Cinema. Brak rozszerzenia pozostawia GPU null. Naprzemienne porównanie A/B i zmiana kolejności etapów ograniczają obciążenie kolejnością. Raport ma również różnice pełnego RGBA i mapy transmisji. Mały bufor CSS 192×120 oraz statyczne osiem przebiegów Cinema są jawne; programowy WebGL nie jest sprzętowym testem P30 ani pomiarem interfejsu HA.

Sprawdzono dwa eksperymentalne skróty GPU (zakończenie promienia ponad górną granicą wzgórz i stały obrót świata w shaderze mapy cieni), po czym oba wycofano. Trzy próbki na profil miały duży rozrzut i nie wykazały wiarygodnego zysku całej sceny. Mediany full wyniosły High 9096,80 → 9095,21 ms, Cinema 11622,24 → 11366,53 ms w SwiftShader. Dominowała roślinność (około 8,6–10,2 s); tych czasów nie przenosimy na GPU użytkownika. To wyniki odrzuconych wariantów GPU, a nie benchmark końcowego builda.

Mapy transmisji obu wariantów A/B były bajtowo identyczne. Pełny kadr High również; Cinema wykazał 16 różnic kanałów do 2/255. Dodatkowa diagnostyka pełnego marszu i skrótu w 14 scenach WebGL1/2 odnotowała pojedyncze różnice PBR do 3/255. Kontrola A/A z dwoma identycznymi shaderami również je ujawniła (m.in. 19 kanałów dla partlycloudy w WebGL1). Nie zwiększano tolerancji, nie zmieniano referencji ani materiałów; nie uznano pełnego testu zgodności GPU za zaliczony. Wycofanie zmian GPU pozostawia tę kwestię do osobnego rozpoznania. Końcowy plik Physical Sky jest znów dokładnie plikiem z HEAD 5a23f8b, 127259 B, SHA cc9172c7901b8d2ede1d2e8907ef5e363c06a4da06e10cc05457983bad9b1d35. UI/Classic również niezmienione: SHA 380669fc7baa09266ca10b0aaf956aa2409c63a46f717e1b9dada9e3102e13bc. Moduł roślinności zmienił wyłącznie CPU: 121348 B, SHA 52cc5bc9b80264f6b780dfa64ceec07b41f4a5956f5d5cf8bf7b6a00f239e079.


Końcowa walidacja: test-physical-plants --quick --width 800 --height 500 --weather partlycloudy przeszedł High WebGL2 z MSAA. Zachowana populacja 7614/1304/564/8830; usuwanie grup zmieniało odpowiednio 4628/619/26 pikseli, jak w poprzednim zaakceptowanym przebiegu. Najwyżej cztery draw calls i poprawne zwolnienie buforów/programu. Przeszły test-plant-culling, test-plant-models, build --check, node --check, py_compile i diff --check. Porównano bajtowo z HEAD źródła Classic, jego bundle, bundle Physical Sky i moduł cieni chmur. Podgląd HTTP 3000 na loopback i lokalnym interfejsie zwraca stronę oraz aktualne moduły zgodne bajtowo z buildem. Bez zmian main i HA; bez tagu ani wydania.


### Auto: ochrona jakości po płynnym Cinema

Rozpoczęto z czystego feature/cielo-renderer na d125ea9, zgodnym z FETCH_HEAD. Analiza wykazała, że poprzednie hold chroniło tylko awans; kolejne obniżenia mogły następować co kilka sekund. Dobry GPU chronił chmury dopiero przy dodatkowym hint UI, który nie zawsze jest dostępny. W podglądzie odznaczenie „Pomiar GPU” dodatkowo wyłączało odczyty używane przez Auto.

Dodano niezależny licznik kolejnych okien przeciążenia GPU i ochronę przy szybkim GPU mimo wolnych callbacków bez hintu. Rozgrzewka wynosi 4 s na start/zmianę poziomu. Spadek wymaga trzech okien GPU albo sześciu okien utrzymujących się problemów bez takiego potwierdzenia (około 6/12 s), a kolejne spadki dzieli co najmniej 20 s. Po awansie jest 10 s ochrony przed cofnięciem. Zachowano pięciominutową blokadę ponawiania nieudanego awansu, limity mobilne i P30 oraz dotychczasowe budżety. Desktop High/60 najpierw przechodzi do High/30, bez zmniejszania próbek chmur. Auto nie wybiera Cinema. Timer w podglądzie jest aktywny dla Auto także przy ukrytej diagnostyce.

Test-auto-stability przeszedł przypadki: szybki GPU bez hintu, rozgrzewka/11 s zajętego startu, pojedynczy skok, długie przeciążenie, odstępy 20 s, brak timera, awans i cofnięcie, ponowienie po pięciu minutach, limity mobilne oraz High/60 → High/30 na ekranie 30 Hz. Test-auto-integration przeszedł rzeczywistą kartę i stronę podglądu z kontrolowanym draw/fence/GPU. Sekwencja Cinema → Auto nie obniżyła High przy szybkim GPU i wolnych callbackach; potwierdzono ponowne utworzenie kontrolera zamiast dziedziczenia obniżonego poziomu. Przeszły także ukryta diagnostyka z aktywnym timerem Auto, brak rozszerzenia, współdzielony timer i rzeczywisty PerformanceObserver Long Task. Fixture serwuje teraz aktualny dwb-plants.js; wcześniejszy brak tej trasy powodował timeout startu strony, nie błąd renderera.

Test-pacing przeszedł desktopowy limit 2006×1196 i minimum 1099×655, P30, reduced motion, kontrolowaną kolejkę oraz rzeczywistą synchronizację WebGL2. Bufor testu wynosił 180×390, a sześć odczytów kolejki około 292–348 ms w SwiftShader. To programowy WebGL, nie test fizycznej płynności P30 ani komputera użytkownika. Test-gpu-timing przeszedł WebGL1/2, disjoint, gotowość, zmianę profilu, kolejkę, utratę/odtworzenie i brak rozszerzenia.

Zmiany dotyczą wyłącznie kontrolera Auto, jego użycia w podglądzie i regresji. Wszystkie shadery, dane chmur, roślinność, materiały oraz UI/Classic pozostają bajtowo niezmienione. Physical Sky 127416 B (zapas 584 B), SHA 78c3ba0a0ad5a4f1b4f69760e1e03aad612fcf410829fd220ab0fd98c9a86cca; UI/Classic 127259 B, roślinność 121348 B. Wolniejsza reakcja na rzeczywiste przeciążenie to świadomy kompromis; fence nadal chroni przed nadmiarem klatek w kolejce. Sprzętowa weryfikacja Auto na urządzeniu użytkownika pozostaje potrzebna. Main i HA bez zmian, bez tagu ani wydania.


### Diagnostyka decyzji Auto po ponownym zgłoszeniu Low

Rozpoczęto z czystego feature/cielo-renderer na 79cbef3, zgodnym z FETCH_HEAD. Nie zmieniano ponownie progów ani profili. Kod potwierdza, że Auto z pointer:coarse zaczyna od poziomu 2/Low i ma limit 3/Medium. To możliwa przyczyna obserwacji, a nie potwierdzona diagnoza urządzenia użytkownika; pointer:coarse sam w sobie nie mierzy mocy i nie dowodzi, że urządzenie jest telefonem.

Do samodzielnego podglądu dodano lokalny moduł preview-auto.js i panel „Diagnostyka Auto” z kopiowaniem raportu. START zawiera profil, budżet, limit, pointer:coarse, any-pointer:fine i maxTouchPoints. Historia odróżnia START/ROZGRZEWKA od SPADEK/AWANS i okien bez zmiany. Zapisuje odczyt GPU faktycznie użyty w decyzji, okres docelowy, FPS callbacków, P95, busy, sygnał UI w oknie, liczniki przed/po i blokady. Stan bieżący rozdziela rzeczywisty silnik i profil WebGL, rozmiar bufora, aktywność Auto, backend oraz timer. Brak użytecznego GPU to —, nie 0 ms. Maksymalnie 80 wpisów w RAM oraz zachowany opis startu ostatniej sesji; bez localStorage, automatycznego wysyłania i danych HA/lokalizacji. Przy niedostępnym schowku przycisk zaznacza tekst do ręcznego skopiowania. Odświeżenie kasuje raport.

Test-auto-trace.mjs porównał cały stan kontrolera z diagnostyką i bez niej w czterech sekwencjach: UI przy szybkim GPU, trwały przeciążony GPU, brak timera i start dotykowy z awansem. Decyzje oraz liczniki były identyczne; sprawdzono przyczynę, limit historii i zachowanie START. Test-auto-trace.py przeszedł rzeczywisty podgląd Chromium z dotykiem, kontrolowanym draw, brakiem timera i kontrolowanym schowkiem: Low jako START bez SPADEK, limit Medium, aktywne Auto, — zamiast fałszywego 0, kopiowanie i ponowne High → Auto. Test-auto-integration przeszedł ponownie kartę, podgląd, Cinema → Auto, wspólny timer, ukrytą diagnostykę oraz rzeczywisty Long Task. Test-auto-stability nadal przechodzi. To walidacja diagnostyki w Chromium/SwiftShader, nie sprzętowy pomiar użytkownika.

Uzupełniono lokalne trasy nowych modułów w fixture test-auto-integration, test-lab-regression i test-storm-preview. Wszystkie pakiety HA i źródła kontrolera, shaderów, roślinności oraz Classic pozostają bez zmian. Następny krok: skopiowany raport z urządzenia użytkownika, aby rozstrzygnąć między startowym profilem dotykowym, rzeczywistym obniżeniem, brakiem timera i fallbackiem. Main i HA poza zakresem.


Końcowo przeszedł test-lab-regression: włączanie/wyłączanie roślinności bez restartu, azymut 0/90/360° w Physical Sky i Classic, sezon/śnieg, ciągłość renderera, licznik oraz fallback programowego WebGL. Przeszły build --check, node --check, py_compile i diff --check. Pakiety HA i źródłowy kontroler porównano bajtowo z HEAD. HTTP 3000 na loopback i lokalnym interfejsie serwuje aktualny index.html, preview-auto.js i Physical Sky zgodne z plikami. Dokumentację uzupełniono po polsku; brak zmian main i HA.


### Raport potwierdził dotykowy start Low — Medium i High/30 w Auto

Rozpoczęto z czystego feature/cielo-renderer na a36772b, zgodnym z FETCH_HEAD. Zrzut użytkownika zawiera START 2:low, profil dotykowy, limit 3:medium, pointer:coarse=true, any-pointer:fine=true, touchPoints=5 oraz timer=unsupported. Widoczny status to około 30,2 kl./s zleceń, P95 33 ms i „klatki/fence · OK”. Nie widać wpisu SPADEK: potwierdzony problem to niska jakość wybrana na starcie, a nie reakcja na wykazane przeciążenie. Samo any-pointer:fine nie jest tu wiarygodnym powodem klasyfikacji jako desktop.

Dotykowe Auto zaczyna teraz od poziomu 3/Medium, 480000 pikseli i 30 FPS. Może awansować do poziomu 4/High, 950000 pikseli, nadal przy 30 FPS. Osobna tablica dotykowego Auto i getter budżetów są używane także w prognozie kosztu następnego poziomu; nie prognozujemy omyłkowo wymaganego tempa 60 FPS. P30 zachowuje poziomy, startowy budżet 148000 pikseli, limit poziomu 2 i 15 FPS. Desktop oraz ręczne profile nie zmieniają budżetów. Shadery, materiały i roślinność pozostają takie same. Diagnostyka ma wersję auto-trace-2, START 3:medium i limit 4:high/30fps.

Test-auto-stability przeszedł dotykowy awans przy 30 Hz bez timera (po około minucie stabilizacji), awans z GPU=5 ms, stałe przeciążenie 10 Hz z zejściem do minimum oraz dokładne niezmienne wartości P30. Dotychczasowe przypadki desktopu, rozgrzewki, UI, skoków i blokad nadal przechodzą. Test-auto-trace.mjs potwierdził identyczność decyzji z/bez diagnostyki dla nowych budżetów. Test-auto-trace.py przeszedł w rzeczywistym Chromium z dotykiem: raport wersji 2, start Medium, limit High/30, brak timera, kopiowanie i ponowne High → Auto. Test-auto-integration przeszedł dotychczasowe przypadki karty/podglądu, Cinema → Auto, wspólny timer oraz Long Task. Test-pacing przeszedł limity desktopu, zmianę poziomu dotykowego, P30, reduced motion i rzeczywistą synchronizację WebGL2; programowe czasy kolejki około 254–343 ms nie są pomiarem fizycznego telefonu.

Koszt startowy Auto na słabszym urządzeniu może być większy; zachowano potwierdzanie przeciążenia i możliwość zejścia do niższych poziomów. Awans bez timera nadal wymaga stabilnego tempa przez około minutę, nie następuje natychmiast po wyborze Auto. Nie obiecujemy High na każdym sprzęcie. Physical Sky 127517 B, zapas 483 B, SHA d5583bc96200ac3851ffde93992f45b5cec58e6e9c0fcd69c3f50a6210b664d5. UI/Classic 127259 B i moduł roślinności 121348 B bez zmian. Main i HA poza zakresem.


### Medium mimo OK: awans z tolerancją małych zakłóceń

Rozpoczęto z czystego feature/cielo-renderer na e8fbdfa, zgodnym z FETCH_HEAD. Raport auto-trace-2 potwierdzał brak timera, limit High/30 i brak blokad, lecz przy około 29–30 kl./s zleceń regularnie pojawiały się busy 1,7–5% i sporadyczne dłuższe odstępy. Poprzedni warunek awansu (ponad 97% tempa, busy poniżej 2%, najwyżej jeden późny odstęp) zerował całą serię nawet przy komunikacie OK. Samo czekanie minuty nie rozwiązywało tego przypadku.

Wyłącznie Auto ma teraz tolerancję awansu: ponad 94% tempa, busy poniżej 8%, najwyżej 8% późnych odstępów (co najmniej jeden jest tolerowany), P95 do dwóch okresów plus 0,5 ms. Dobre okno dodaje jeden punkt, małe zakłócenie odejmuje 0,25; rzeczywiste przeciążenie lub zbyt mały zapas w prognozie GPU zerują punktację. Awans wymaga również dobrego bieżącego okna i zapasu, więc nie następuje podczas UI/przeciążenia tylko dlatego, że wcześniej zgromadzono punkty. Zachowano progi 15/30 okien, blokady, cofnięcie i pięciominutową ochronę przed powtarzaniem nieudanego awansu. P30 ma poprzednią regułę oraz zerowanie serii. Diagnostyka auto-trace-3 pokazuje licznik awansu przed/po i prognozę używaną przez kontroler; brak timera jest jawny.

Test-auto-promotion-report zawiera 30 pierwszych anonimowych agregatów czasu/FPS/P95/busy z raportu. Odstępy odtworzono syntetycznie, bo raport nie zawierał surowych klatek. W tej rekonstrukcji poprzednia reguła zbierała najwyżej 11 z 30 punktów; nowa awansowała do High/30 w ostatnim oknie, 74014 ms. To regresja agregatów, nie dokładny replay GPU ani gwarancja identycznego czasu na telefonie. Test sprawdził też częściowy spadek punktacji oraz zakaz awansu podczas UI lub przeciążenia mimo dużej wcześniejszej punktacji.

Przeszły test-auto-stability i test-auto-trace (identyczny pełny stan z/bez diagnostyki), test-auto-trace.py z widocznym licznikiem/prognozą w rzeczywistym podglądzie, test-auto-integration z kartą/podglądem/Long Task/Cinema → Auto oraz test-pacing z reduced motion i rzeczywistą synchronizacją WebGL2. Programowe czasy kolejki wyniosły około 300–418 ms; to nie benchmark sprzętowego P30. Dodatkowo porównano całe stany P30 z HEAD przez 180 s syntetycznych callbacków, busy, odczytów i sygnałów UI: były identyczne po pominięciu nowej informacji diagnostycznej headroom. Budżety, shadery, Classic i roślinność pozostają bez zmian.

Build Physical Sky 127666 B, zapas 334 B, SHA 1160257d2eb86d48bfd3e0a5975e6cba86a8bf86eac21acee4187fa0e14bbcd1. UI/Classic 127259 B, roślinność 121348 B bez zmian. Przeszły build --check, node --check, py_compile i diff --check. Sprzętowy efekt awansu wymaga sprawdzenia na urządzeniu użytkownika; brak timera nie oznacza potwierdzonego zapasu GPU. Bez zmian main i HA.


### Diagnostyka po osiągnięciu maksymalnego poziomu

Rozpoczęto z czystego feature/cielo-renderer na efddc29, zgodnym z FETCH_HEAD. Raport użytkownika potwierdził awans do High około 68 s po wybraniu Auto. Nie zmieniano ponownie czasu obserwacji, progów, budżetów ani limitu jakości. Usunięto wyłącznie naliczanie niewykorzystanego postępu na maksymalnym poziomie Auto.

Auto-trace-4 pokazuje w stanie bieżącym i kolejnych oknach `awans=osiągnięto limit` oraz `prognoza=nie dotyczy (limit)`. Na szczycie pomija punkty, blokadę kolejnego awansu i ponowienia, pozostawiając metryki GPU/klatek, dowody przeciążenia i blokadę spadku. Po spadku przywraca zwykły licznik, a okno przejścia opisuje prognozę jako `ocena po spadku`, zamiast sugerować zapas na podstawie wcześniejszego braku następnego poziomu. P30 zachowuje poprzednie zachowanie, a ochrona przed przeciążeniem nadal działa.

Test-auto-trace.mjs przeszedł porównanie diagnostyki z czystym kontrolerem, przypadki desktop/dotyk z timerem i bez, zero punktów przez 90 s syntetycznego zegara na maksymalnym poziomie, treść raportu oraz spadek z limitu i ponowne naliczanie poniżej. Test-auto-trace.py przeszedł rzeczywistą stronę Chromium z kontrolowanym draw: bieżący komunikat limitu, wyzerowanie niewykorzystanego licznika, raport do kontrolowanego schowka i powrót High → Auto. Test-auto-integration przeszedł kartę/podgląd, Cinema → Auto, współdzielony timer i Long Task. Przeszły też test-auto-stability oraz regresja agregatów test-auto-promotion-report: awans nadal w 74014 ms rekonstrukcji. Testy są kontrolą logiki/UI na Chromium/SwiftShader, nie pomiarem fizycznej płynności telefonu.

Przeszły build --check, node --check, py_compile i diff --check. Physical Sky 127696 B, zapas 304 B, SHA 6baf78da96c6b67caf9e842909e741a5f3a96eafb8fa723fcf6857feba4da9f0. UI/Classic 127259 B i moduł roślinności 121348 B bez zmian. Renderer poza pacing oraz shadery, dane i materiały pozostają niezmienione. Bez zmian main i HA.


### Pomijanie całych drzew i krzewów zasłoniętych przez wzgórza

Rozpoczęto z czystego feature/cielo-renderer na 07dab94, zgodnym z FETCH_HEAD. Zmiany dotyczą tylko modułu roślinności Physical Sky, testów i dokumentacji. Zachowano wszystkie shadery, modele 888/382/144/168 trójkątów, populację 7614 dużych drzew / 1304 młodych / 564 krzewów / 8830 kęp trawy, materiały, chmury, Auto i Classic. Main i HA poza zakresem.

Dodano konserwatywną obwiednię całych modeli po skalowaniu, pochyleniu i obrocie. Roślina jest pomijana przed wysłaniem instancji do GPU tylko wtedy, gdy dolne oszacowanie wysokości terenu na wspólnej próbce istniejącego marszu przewyższa górną granicę wszystkich promieni do obwiedni o ponad 2 m. Zastosowano min/max odległości zależnie od znaku nachylenia, stożek obejmujący całe koło modelu, zapas UV/filtracji i zgodne kroki Float32. Wymagane co najmniej 23 bity highp obu shaderów; brak precyzji pozostawia wszystkie modele. Mapa cieni koron powstaje nadal z pełnych, nieprzefiltrowanych grup. W obecnym świecie zakwalifikowano 2782 instancje (9/2586/0/187 w grupach); w konkretnym widoku pomijany jest ich widoczny kątowo podzbiór. Nie zmniejszono gęstości ani detalu widocznych roślin.

Klasyfikacja powstaje raz, jest niezależna od kamery/pogody i odtwarzana z terenem po context loss. Trzy tymczasowe płaszczyzny wysokości zajmują około 768 KiB; zachowany świadek Float32 to około 72 KiB. Nie ma nowego programu/FBO ani odczytu pikseli GPU w runtime. Końcowy wariant pomija samo liczenie klasyfikacji trawy, zachowując ją w całości. Test porównał wszystkie maski z wariantem liczącym także trawę: identyczne. Jednorazowy koszt konstruktora przy włączonej klasyfikacji w próbce Node z fake GL/canopy wyniósł około 78–108 ms; trzy wartości bez klasyfikacji miały duży rozrzut około 45–133 ms. Nie wyprowadzamy z tego dokładnego kosztu startu na telefonie.

Test-plant-occlusion.mjs sprawdził 54000 punktów dolnych granic i wszystkie 3081780 wierzchołków kwalifikowanych modeli. Najmniejszy sprawdzony zapas rzeczywistej wysokości nad promieniem wyniósł około 5,542 m. Potwierdzono obwiednie, zgodność próbek, fallback niskiej precyzji oraz pełne dane cieni. Dwie referencje pakietu potwierdziły bajtowo geometrię/instancje i pełne wejście mapy cieni wobec wersji sprzed pracy oraz maski wobec wariantu liczącego wszystkie typy. Test modeli i 123 widoki test-plant-culling przeszły.

Natywny test-plant-occlusion.py porównał każdy bajt warstwy siatek na tym samym tle/programie, z pełnymi mapami cieni. Przeszło 12 wariantów: WebGL1 medium, WebGL2 high i rzeczywisty wymuszony Cinema; 0°, pionowy 137°, 203° i 359° nocą. Zero różnic i brak zmiany tolerancji lub referencji. Oddzielenie warstwy od ponownego PBR gruntu unika wcześniejszego niezależnego problemu zmienności kilku kanałów; nie zmienia materiałów ani shaderów. Po wyłączeniu obliczania maski trawy powtórzono quick 0/203°, również zero różnic, przy identycznych maskach i danych renderowania.

W High/0° (bufor 138×86) liczba wysyłanych instancji zmieniła się z 396/3015/891/0 do 395/1853/891/0. Trzy naprzemienne rozgrzane próbki natywnego timera GPU: bez selekcji 13232,02 / 12899,95 / 12688,15 ms; z selekcją 9550,40 / 9201,78 / 8519,87 ms. Mediany 12899,95 → 9201,78 ms: około 28,7% krótszy czas tego etapu w SwiftShader. Zegar ścienny z odczytem potwierdził mediany około 12907,30 → 9208,80 ms. To programowy WebGL, wybrany widok i etap wysyłania/rysowania instancji, nie zysk FPS całej sceny ani pomiar P30. Korzyść zależy od kierunku i zasłonięcia.

Przeszedł test-physical-plants --quick --width 800 --height 500 --weather partlycloudy: nadal 4628/619/26 zmienianych pikseli przy wyłączaniu grup, bez restartu i z poprawnym dispose. Test-context przeszedł WebGL1/2 (3/4 różnice kanałów w dotychczas dopuszczonym obszarze i tolerancji; nie podnoszono limitów). Przeszły build --check, node --check, py_compile i diff --check. Końcowy moduł roślinności 124729 B, SHA f66181b55b70087ff0fea43d31e4b94ea2e031ac3c058780fee0d953821cc985. Physical Sky 127696 B i UI/Classic 127259 B pozostają bajtowo niezmienione. Bez zmian main i HA; brak tagu ani wydania.


## Góry z materiałami i roślinnością Physical Sky

Rozszerzono wariant górski o fotograficzne materiały gruntu, drzewa, zagajniki, podszyt i trawę używane na wzgórzach. Zachowano przykład reliefu SRTM oraz jego bliskie przejście; rośliny osadzane są w tym samym polu wysokości co shader. Siedliska zanikają na stromych zboczach i między 1,3–1,7 km wysokości. To artystyczne przybliżenie granicy lasu, nie lokalna mapa roślinności. Skały pozostają na wysokich i stromych partiach. Materiały korzystają z istniejących sezonów, śniegu, wilgoci i oświetlenia.

Oko z materiałami gruntu znajduje się 2,2 m nad terenem; cienie chmur korzystają z tej samej wysokości. Mapa cieni koron koduje wysokości względem lokalnej podstawy, zamiast przepełniać zakres 0–500 m wysokości bezwzględnej. Przełączanie góry/wzgórza wymienia geometrię modeli, zachowując renderer, kontekst, płótno, program nieba i obiekty map cieni.

Przeszły testy modeli, selekcji i zasłaniania wzgórz oraz nowe testy gór: 18312 stanowisk, 54000 kontroli dolnych granic, 10 zasłoniętych modeli / 11460 wierzchołków, najmniejszy sprawdzony zapas 3,296 m. Ścisłe A/B warstwy siatek w pionowym WebGL1/2 dały zero różniących się bajtów przy pominięciu tych modeli. Maksymalna różnica wysokości CPU/GPU w próbkach gór wyniosła poniżej 0,35 mm. Sprawdzono rzeczywiste rysowanie medium/high, noc Cinema, cienie koron obu krajobrazów, cienie chmur, odtworzenie kontekstu i przełączanie świata. Zachowano wszystkie 12 skrótów kontrolnych nieba oraz wyniki kontrolne wzgórz. Chromium/SwiftShader służy poprawności, nie pomiarowi FPS telefonu. Obejrzano obrazy gór 0° i 203°; ocena na urządzeniu użytkownika pozostaje otwarta.

Bezstratnie spakowano statyczne GLSL modułu roślinności; test odtwarza bajt w bajt shadery, pozostały JS i licencję. Pakiet nadal zawiera cztery lokalne moduły, bez nowych żądań runtime. Build deterministyczny: Physical 127843 B (SHA-256 e2bd86467bc579f8a80a18048d27b33e606e1e076ea4b2802d7987f6f906afd1), roślinność 124272 B (09545c09deb61cc8e04adef1a7eb912f5d913750b9043ab15d2b13093ed49ec5); oba mieszczą się w 128000 B. UI/Classic pozostaje 127259 B. Bez zmian Auto, Classic, main i HA. Wycofanie: revert commitu tej zmiany wraz z wygenerowanymi pakietami.


## Oświetlenie materiałów górskich — korekta cienia

Usunięto dwa przypadki sztucznego rozjaśniania gruntu Physical Sky w górach: bump nie przywraca światła bezpośredniego na odwróconej od słońca powierzchni, a mokry połysk uwzględnia cień terenu i koron. Rozproszone oświetlenie nadal pozostaje w scenie. Transmisja koron jest liczona raz i współdzielona przez światło oraz połysk, bez kolejnego marszu mapy cieni. Wzgórza zachowują poprzednią ścieżkę oświetlenia; Classic, chmury, Auto, relief i populacja roślin są bez zmian.

Nowy test test-mountain-light.py izoluje materiał na kontrolowanej polanie i sprawdza rzeczywisty shader w WebGL1/2. Na odwróconej powierzchni wynik bezpośredni to 0/255, wobec 111/255 dodatniej kontroli starej ścieżki. Pozostałość po odjęciu oczekiwanego przyciemnienia mokrego gruntu w pełnym cieniu wynosi poniżej 1 kanału 8-bitowego; kontrola bez cienia daje około 44,92. Korona zmniejsza maksymalny składnik połysku do około 7,36. To kontrolowane próby oświetlenia, nie fizyczna kalibracja materiału ani pomiar FPS.

Moduł roślinności: 124304 B, SHA-256 732f2b826ea98027aeefe6072de0bf89d47084143f2fd84a27f48eaa0a43abfb. Rdzeń Physical, UI/Classic i ustawienia pozostają bajtowo niezmienione. Bez wdrożenia do HA, zmian main i wydania. Wycofanie przez revert tej poprawki.

Końcowa weryfikacja: przeszły test-mountain-light (po współdzieleniu transmisji), test-canopy-shadows dla czterech wariantów krajobraz/API, test-mountain-nature (0°/203°, pionowe A/B, zmiana świata i noc Cinema), CPU 54000 próbek, test Auto stability, pakowania GLSL, pakietu instalacyjnego oraz build --check, składnia i diff --check. Ścisłe A/B gór nadal daje zero różnic; populacja i świadkowie są zgodne z poprzednią wersją. Obejrzano kontrolny obraz 203°. Lokalny podgląd HTTP serwuje bajtowo aktualny moduł.


## Wycofanie gór — wzgórza i łąki jako jedyny krajobraz

Usunięto wariant górski Physical Sky i Classic, dane SRTM/DEM, ich pakowanie i przygotowanie oraz górskie shadery, siedliska i testy. Edytor PL/EN i podgląd pokazują wzgórza i łąki zamiast zbędnego selektora. Normalizacja i zapis edytora mapują dawne `landscape: mountains` na `hills`. Renderer toleruje również starszy dodatni kod scenery=1 jako wzgórza; adapter wysyła 2. Brak zmian wyboru silnika, azymutu, sezonu, śniegu, chmur i Auto.

Moduł roślinności wrócił do sprawdzonej wersji wzgórz, z zachowaniem bezstratnego pakowania GLSL. Geometria, dane instancji, pełne dane mapy koron i maski zasłaniania są zgodne z pakietem sprzed wycofania; test potwierdził 2782 świadków, 3081780 wierzchołków i 54000 kontroli granic. Dziewięć obrazów Classic (0°/137°/203°, dzień/świt/noc) pozostaje identycznych bajt w bajt. Przeszły testy edytora PL/EN, synchronizacji, kamery i migracji starszego wyboru oraz selekcji i Auto. Testy są programowe, nie potwierdzają FPS sprzętu.

Build: Physical Sky 121218 B (c853ff98411527abbb6c9e83325f3a49e268459715ebcdbf08a3a1d01b0d3309), UI/Classic 120396 B (d2c3c7f08a013c93ea862fc36b9a5da207b0229ac29947271b87edf3a0dec8f1), roślinność 120792 B (635c9bc104eee6a10a63665a8fedce8ac771bebe02f6d555ba23d2dca3c5f49f). Zapas rdzenia wzrósł do 6782 B. Main i HA pozostają nietknięte. Wycofanie przez revert commitu tej zmiany wraz z danymi i wygenerowanymi pakietami.

Końcowe testy przeszły: krajobraz/migracja, wysokości CPU/GPU WebGL1/2 (maks. 3,35 mm w próbkach), cienie koron, pięć wariantów ruchomych cieni chmur, pełna scena High z roślinami (4628/619/26 pikseli grup, jak poprzednio), odtworzenie kontekstu (1/0 różniących się kanałów w dotychczasowej tolerancji), tablice efemeryd i HYG, pakiet instalacyjny. Wszystkie 12 kontrolnych skrótów nieba zgodne z poprzednią wersją. Build --check, składnia Python/JS i diff --check poprawne. Podgląd HTTP serwuje aktualne pliki, bez selektora gór.


## Audyt wzgórz 360° i odbicie od mokrego gruntu

Przejrzano kadry Physical Sky high: poziome i pionowe, co 30° w dzień oraz cztery azymuty rano (UTC 04:00) i nocą. Test obejmuje 44 klatki z rozgrzewką, sprawdza tożsamość renderera/programu/roślin i pełną alfę. Nie zauważono dużych przerw w terenie ani nagłych zmian układu roślin. Zamknięcie 0°/360°: średnia różnica kanału 8-bitowego 0 w poziomie oraz 0,009852 w pionie (maksimum pojedynczego kanału 18, wynik lokalnych błędów numerycznych przy obrocie). Próg testu to średnia 0,1; kontrola nie stanowi dowodu braku dowolnego artefaktu.

Poprawiono połysk mokrego gruntu: kierunek do oka uwzględnia rzeczywistą wysokość powierzchni zbocza. Połysk tłumi także cień koron, liczony raz i współdzielony ze światłem bezpośrednim. Nie dodano tekstur, zasobów GL ani kolejnego marszu mapy. Geometria, roślinność, chmury, Auto oraz Classic pozostają bez zmian.

Test ground-reflection na WebGL1/2 porównał shader z niezależnym obliczeniem CPU dla trzech różnic wysokości. Przykładowy połysk bez korony 0,564706, pod koroną 0,086275; wynik dla punktu powyżej oka bliski zeru, zgodny z obliczeniem. Przeszły ground-materials, canopy-shadows, ponowny pełny audyt obrotu, pakowanie GLSL, pakiet instalacyjny, build --check, składnia i diff --check. Oba arkusze kontrolne suchego krajobrazu (40 kadrów bez powtórzonego 360°) są bajtowo identyczne przed i po poprawce. Obejrzano arkusze dzienne/poranne/nocne w obu proporcjach. SwiftShader sprawdza poprawność; nie wykonano pomiaru FPS telefonu.

Moduł roślinności: 120816 B, SHA-256 04bc05e6551a693e3adbbf906bb3fe774e1bd94aa8c92147b2aa5b9baaeae606. Rdzeń nieba, Classic/UI i ustawienia pozostają bajtowo zgodne z ddff87d. Podgląd korzysta z lokalnych aktualnych plików. Bez zmian main i HA. Wycofanie: revert tej poprawki wraz z wygenerowanym modułem.


## Sezony, pogoda i zwilżenie roślin Physical Sky

Przejrzano pełną scenę z fotograficznym gruntem i modelami: lato, jesień, śnieg na gruncie bez opadu, mgłę o widoczności 150 m, ulewę 20 mm/h i pogodną noc. WebGL1/medium przy 203° oraz WebGL2/high przy 0°/203° dają 18 kadrów. Program, modele i geometria pozostają zachowane między stanami. Obrazy wykazują sezonową zmianę barw, zmierzoną pokrywę niezależną od opadu, wygaszenie dalekiego krajobrazu we mgle i ciemniejszą noc. Obejrzano arkusze przed i po zmianie; ocena na urządzeniu pozostaje otwarta.

Dodano przyciemnienie mokrego materiału roślinności od istniejącego uRain: do 30% dla kory oraz 12% dla liści/trawy. Jest to wizualne przybliżenie bez pamięci wysychania, nie pomiar wilgotności. Jedno mnożenie materiału nie dodaje tekstur, przebiegów, obiektów GL ani zmian geometrii.

Przeszły testy wet-plants (48 prób shaderów na WebGL1/2, największy błąd względem suchego odczytu i oczekiwanego współczynnika 0,9 kanału 8-bitowego), land-state (jednostki, priorytet sensora, zero/brak, półkule, równik, śnieg/opad, sezon i Classic), pełny land-weather, modele, pakowanie GLSL i pakiet instalacyjny. Dwanaście zapisanych obrazów high porównano bajtowo: wszystkie dziesięć bez deszczu identyczne, ulewa zmieniła 1295 i 1694 piksele przy 0°/203°. Składnia Python/JS, build --check i diff --check poprawne. SwiftShader sprawdza poprawność; nie wykonano sprzętowych pomiarów FPS.

Roślinność 120836 B, SHA-256 47979eee3331b703b92930366f08abb291fe1c6cb9387af9361dd0b91bc2c82e. Rdzeń nieba, Classic/UI i ustawienia pozostają bajtowo zgodne z 1acbfa6. Lokalny podgląd serwuje aktualny moduł. Main i HA bez zmian, bez wydania i tagu. Wycofanie: revert tej poprawki wraz z wygenerowanym pakietem.


## Strona pokazowa: automatyczne scenariusze i czytelny limit FPS

Domyślna jakość strony experimental/index.html to Auto. Dodano włączony pokaz losowy co 45 s, odstępy 30/45/90 s, odliczanie, zatrzymanie i przycisk „Losuj teraz”. Każde losowanie wybiera inną pogodę i godzinę; sunny korzysta z godzin dziennych, clear-night z nocnych. Data, śnieg na gruncie, azymut, silnik i jakość nie są losowane. Ręczne sterowanie pogodą/datą/godziną zatrzymuje pokaz. Ukrycie karty wstrzymuje odliczanie; powrót uruchamia pełny odstęp bez nadrabiania.

Losowanie aktualizuje tylko cel sceny, bez zerowania zegara animacji, wiatru, renderera lub stanu jakości Auto. Etykieta limitu klatek jest zaokrąglana do najwyżej jednego miejsca, np. 1000/33,333… pokazuje 30. Zegary, budżety, Auto i zmierzony FPS nie zostały zaokrąglone ani zmienione. Nowy preview-demo.js jest lokalnym plikiem strony pokazowej, poza pakietem HA.

Testy kontrolek/zegara pokazu i PreviewTiming przeszły; test burzy podglądu również. Build --check, składnia i diff --check poprawne. Wszystkie cztery pliki dist pozostają bajtowo niezmienione. Main i HA bez zmian. Wycofanie: revert tej poprawki podglądu.

Końcowa regresja przeszła: lab-regression (renderowanie, 0°/90°/360°, sezon/śnieg, brak restartu i fallback), auto-trace (raport, start dotykowy, limit i kopiowanie) oraz auto-integration (wspólny timer, brak rozszerzenia i ochrona UI). W kontrolowanym teście Auto zamknięto rzeczywistą pracę GPU przez gl.finish przed etapem z atrapą draw, aby startowe High nie pozostawiało pracy software w pomiarze. Nie zmieniano progów ani timeoutów. Testy są programowe i nie stanowią pomiaru FPS urządzenia.


## Płynne przejścia w pokazie pogody

Strona pokazowa wcześniej przekazywała cały nowy cel wprost do WebGL. Dodano lokalny PreviewSkyTransition z sześciusekundowym smoothstep: światło, kolory, chmury, opady i pozostałe liczbowe parametry przechodzą przez stany pośrednie. Kierunki Słońca/Księżyca/światła są interpolowane po sferze, także przy przeciwnych wektorach; cykliczne kąty korzystają z krótszej drogi. To przejście wizualne między celami, nie ponowne liczenie astronomii dla przyspieszonego czasu. Zegar animacji, wiatr, Auto, renderer i płótno WebGL pozostają zachowane. Błyski burzy uwzględniają narastanie jej stanu.

Podgląd Classic przenika ostatni kadr z nowym przez ten sam okres. Kopia Canvas 2D jest tworzona tylko na czas zmiany, ponownie używana przy przerwaniu i zwalniana po zakończeniu. Nowa zmiana zaczyna od bieżącego obrazu. Nie kopiujemy WebGL ani nie dodajemy kolejnego kontekstu. Pauza i prefers-reduced-motion pomijają animowane przejście; pierwszy kadr oraz zmiana rozmiaru/silnika nie przenikają pustego obrazu.

Testy interpolacji Node, rzeczywistych pikseli Classic oraz podłączenia przejścia do strony WebGL przeszły. Przeszedł również test burzy, losowania i formatowania FPS. Zastosowano kontrolowany draw/zegar w testach podłączenia; nie jest to pomiar sprzętowej płynności. Wszystkie cztery pliki dist pozostają niezmienione; main i HA bez zmian. Wycofanie: revert tej poprawki podglądu.

Końcowa regresja lab-regression przeszła (rzeczywiste renderowanie, brak restartu i fallback). Po ponownym użyciu kopii Canvas 2D powtórzono test przenikania: początek, środek, koniec i przerwanie nadal poprawne. Build --check, składnia Python/JS i diff --check poprawne; lokalny HTTP podglądu serwuje aktualne pliki.


## Kandydat wydania 2.2.0

Na prośbę użytkownika podniesiono wersję źródłową z 2.1.0 do 2.2.0 na feature/cielo-renderer. Uporządkowano dwujęzyczny changelog wokół końcowej implementacji, dodano RELEASE-NOTES-2.2.md i instrukcję aktualizacji czterech modułów. Usunięto z aktualnej instrukcji instalacji nieaktualne odniesienia do trzech plików i v2.1.0. Dane profili i migracja mountains→hills pozostają zgodne. Samodzielny pokaz jest wyraźnie oddzielony od funkcji dashboardów HA.

Przeszedł test-release-package: jeden zasób wejściowy ładuje cztery lokalne moduły i rejestruje Classic/WebGL/ustawienia. Build deterministyczny: Physical 121218 B, ustawienia/Classic 120396 B, roślinność 120836 B. Silniki i shadery pozostają jak przed podbiciem; zmieniła się wersja wejścia i ustawień. Wcześniejsze testy funkcjonalne odnotowano wyżej; nie są pomiarami urządzeń HA. Main bez zmian, brak tagu, GitHub Release i wdrożenia do HA. Scalenie dist/CHANGELOG do main uruchomi workflow publikujący v2.2.0; wymaga osobnej zgody zgodnie z AGENTS.md. Wycofanie: revert commitu przygotowania wersji.


## Publikacja i aktualizacja 2.2.0 — 26.12.2026

Po wyraźnej zgodzie użytkownika scalono [PR #4](https://github.com/elminpl/dynamic-weather-background/pull/4) do main. Commit scalenia: 73ff4c86932773905e4dc54189197a72e5532c63. Obie kontrole pakietu GitHub przeszły, podobnie workflow publikacji. [v2.2.0](https://github.com/elminpl/dynamic-weather-background/releases/tag/v2.2.0) jest publicznym stabilnym wydaniem, z czterema plikami JS i opisem PL/EN. Pobrane załączniki porównano bajtowo z przygotowanym dist — wszystkie zgodne. Feature zsynchronizowano z opublikowanym main.

Marketplace odświeżył dane i zainstalował v2.2.0. Odczyt po zapisie potwierdził installed_version=latest_version=v2.2.0, in_progress=false i brak oczekującej aktualizacji. Pozostał jeden zasób wejściowy z zapytaniem wersji v2.2.0; pozostałe zasoby oraz konfiguracje dashboardów są niezmienione. Nie restartowano HA i nie zmieniano profili konta. Przed zmianą zachowano poprzednie pliki wydania 2.1.0 i odczyt konfiguracji poza repozytorium. Cofnięcie polega na pobraniu v2.1.0 tego samego repozytorium przez Marketplace i odświeżeniu przeglądarki; nie wymaga przywracania całego HA.

Weryfikacja obrazu pozostaje do potwierdzenia na urządzeniu użytkownika: funkcja zrzutów dashboardu HA jest wyłączona, a adres LAN jest nieosiągalny z chmury (ERR_TUNNEL_CONNECTION_FAILED). Nie deklarujemy sprawdzenia obrazu ani FPS na HA. Poproszono użytkownika o pełne odświeżenie i sprawdzenie Podglądu po aktualizacji.


## Układ ustawień na telefonie — 2.2.1

Użytkownik potwierdził, że błąd dotyczy wyłącznie formularza. Odtworzono przepełnienie: przy szerokości 320 px dokument miał 446 px. Przyczyną były minimalne szerokości siatki i natywnych list wyboru oraz szerokość uwzględniająca dodatkowy padding. Wprowadzono border-box, kolumny minmax(0,1fr) i osobny układ list wyboru, checkboxów oraz suwaków. Poniżej 600 px listy są pod etykietami. Zachowano ukrywanie nieaktywnych pól. Nie zmieniano renderowania, profili ani konfiguracji dashboardów.

Nowy test-settings-layout przeszedł 28 kombinacji: manager i edytor, PL/EN, 320–1280 px oraz tekst do 200%, długie encje, aktywne suwaki Frosted i ukrywanie pól po wyłączeniu silnika. Test wykrywał przepełnienie przed poprawką. Sprawdzono lokalny syntetyczny zrzut mobilny, bez prywatnych danych HA. Testy editor, sync i pakietu przeszły. To walidacja układu w Chromium, nie pomiar FPS ani weryfikacja obrazu na urządzeniu użytkownika. Przygotowano wersję naprawczą 2.2.1. Wycofanie: revert poprawki; po publikacji pobranie v2.2.0 przez Marketplace i odświeżenie przeglądarki.


## Publikacja poprawki 2.2.1

[PR #5](https://github.com/elminpl/dynamic-weather-background/pull/5) przeszedł obie kontrole pakietu, w tym nowy test układu w CI, i został scalony do main (0642d4c9e19fe3ca373d33d3096232ddaa12d102). Workflow 51963874818 opublikował stabilne [v2.2.1](https://github.com/elminpl/dynamic-weather-background/releases/tag/v2.2.1). Wszystkie cztery pobrane załączniki JS są bajtowo zgodne z przygotowanym dist. Feature zsynchronizowano z main.

Marketplace zainstalował v2.2.1, a odczyt potwierdził installed_version=available_version=v2.2.1 i pending_upgrade=false. Zapytanie wersji zasobu wejściowego zostało automatycznie podniesione do v2.2.1. Pozostałe 18 zasobów oraz skróty konfiguracji obu dashboardów pozostały niezmienione. Bez restartu HA i bez zapisu profili. Wygląd na telefonie po pełnym odświeżeniu pozostaje do potwierdzenia przez użytkownika; sprawdzony obraz lokalny jest syntetyczny.


## Aktualizacja opisów repozytorium

Ujednolicono README PL/EN, konfigurację, migrację i samodzielny podgląd z wydanym 2.2.1. Na początku STATUS i ROADMAP umieszczono bieżący stan i pozostałe zadania; zachowano historyczne wpisy z jawnym oznaczeniem. Doprecyzowano cztery moduły, wycofanie gór, różnice Classic/Physical Sky, aktualne Auto i ograniczenia pomiarów. Na głównej stronie zastąpiono zrzuty 2.0 dziewięcioma aktualnymi kadrami 2.2.1: dzień/noc Physical Sky, Classic, Ustawienia PL/EN na komputerze/telefonie i kreator PL/EN. Zrzuty pochodzą z rzeczywistych modułów dist w Chromium/SwiftShaderze na danych demonstracyjnych, bez obróbki obrazu. Opis pochodzenia Cielo i licencje zachowano. Jest to zmiana dokumentacji, bez nowej wersji, wdrożenia HA i modyfikacji kodu.


Zrzuty obejrzano po wygenerowaniu; skrypt nie zgłosił błędów strony ani GL. Sprawdzono lokalne odnośniki dokumentacji, poprawność dziewięciu PNG, składnię skryptu i deterministyczny build. Dystrybucja JS pozostała bajtowo niezmieniona. Aktualizacja krótkiego opisu About przez GitHub API została odrzucona kodem 403 (brak uprawnienia integracji); README nie ma tego ograniczenia.

Ponowiono także pełny test onboardingu, zapisując aktualne kadry kreatora PL/EN. Test pierwszej instalacji, ponownego użycia dashboardu, błędów i wznowienia przeszedł na syntetycznym HA.


## Zwijany panel samodzielnego podglądu

Na stronie demo dodano natywny panel details/summary. „Ukryj ustawienia” chowa kontrolki i przykładowe karty; pozostaje mały przycisk „Ustawienia”. Otwarcie przywraca formularz i wcześniejszy wybór opcji Karty. Elementy nie są usuwane, płótna nie są przenoszone, nie wywołujemy resetu renderera ani zmiany rozmiaru. Pokaz losowy i animacja działają przy zwinięciu.

Sprawdzono stronę z serwera podglądu w Chromium: szerokości 390/1440 px, 12 zwinięć, kliknięcia i Enter/Spacja, zachowanie jakości/azymutu/wyboru kart, tożsamość i rozmiary płócien oraz aktywne rysowanie Classic podczas zwinięcia. Obejrzano mobilny kadr. Test preview-demo i deterministyczny build przeszły; pliki dist są niezmienione. To test interfejsu, nie pomiar sprzętowej płynności WebGL. Podgląd HTTP serwuje aktualny plik. Main i HA bez zmian. Wycofanie: revert tej poprawki demo.


## Zwijany panel w Podglądzie HA — 2.2.2

Użytkownik doprecyzował, że chodzi o zakładkę Podgląd Home Assistant, nie samodzielny pokaz. Dodano native details/summary do rzeczywistej karty `custom:dwb-cielo-lab`: „Ukryj ustawienia” chowa kontrolki, kamerę, diagnostykę i status, zostawiając mały przycisk „Ustawienia”. Etykiety PL/EN są ustawiane według języka HA. Płótno leży poza zwijanym panelem, więc nie jest przenoszone ani usuwane. Nie wywołujemy resetu sceny i nie zapisujemy profilu. `hide_controls` nadal ukrywa cały panel na dashboardach.

Przeszedł test rzeczywistego pakietu na syntetycznym HA: Classic i Physical Sky, PL/EN, 390/1000 px, 16 zwinięć, Enter/Spacja, zachowane kontrolki oraz ciągłość zegara, renderera, kontekstu, programu, płótna i jego wymiarów. WebGL był programowy; ochronę przed animacją na software GPU wyłączono wyłącznie w teście. To nie pomiar sprzętowej płynności ani zrzut z prywatnego HA. Obejrzano mobilny kadr po zwinięciu. Testy editor i pakietu, składnia i deterministyczny build przeszły. Shadery i roślinność bez zmian; wzrósł wyłącznie kod panelu. Wszystkie cztery moduły mieszczą się w 128000 B. Przygotowano wersję 2.2.2 do instalacji przez Marketplace. Wycofanie: pobranie v2.2.1 tego samego repozytorium i pełne odświeżenie przeglądarki.


## Publikacja i instalacja 2.2.2

[PR #7](https://github.com/elminpl/dynamic-weather-background/pull/7) przeszedł obie kontrole pakietu i został scalony do main (3998641ffd3acfeeaa60c6b6db9d0f39b62073a9). Workflow 53052186068 opublikował stabilne [v2.2.2](https://github.com/elminpl/dynamic-weather-background/releases/tag/v2.2.2). Wszystkie cztery pobrane załączniki JS porównano bajtowo z przygotowanym dist — zgodne. Dodatkowy test camera także przeszedł.

Marketplace zainstalował v2.2.2; odczyt potwierdził installed_version=available_version=v2.2.2 i pending_upgrade=false. Automatycznie zmieniło się zapytanie wersji jednego zasobu wejściowego. Pozostałe 20 zasobów oraz skróty konfiguracji obu dashboardów są identyczne z odczytem bezpośrednio przed aktualizacją. Nie zapisano konfiguracji dashboardów ani profili i nie restartowano HA. Ocenę obrazu bezpośrednio na telefonie po pełnym odświeżeniu wykonuje użytkownik; lokalna walidacja odbyła się na syntetycznym HA. Feature zsynchronizowano z main.
