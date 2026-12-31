# Plan rozwoju — stan po 2.2.2

## Zrealizowane i wydane

- Physical Sky oraz Classic; oryginalny Cielo zachowany jako pochodzenie kodu, bez osobnego silnika do wyboru.
- Efemerydy, refrakcja i orientacja Księżyca, lokalne mapy powierzchni, katalog gwiazd, warstwy chmur, wiatr, opady, mgła, pioruny i optyka atmosferyczna.
- Wyłącznie wzgórza i łąki; w Physical Sky materiały CC0 i roślinność 3D, sezony, pokrywa śnieżna, zwilżenie oraz cienie chmur i koron. Wcześniejszy wariant górski wycofano.
- Auto z timerem GPU lub klatkami/fence, ochrona przed zakłóceniami UI, rozgrzewka i blokady zmian; zachowana jakość chmur high/Cinema.
- Kreator PL/EN, synchronizacja profili konta, wybór całych dashboardów i przyszłych zakładek, przejścia i swipe, oddzielne efekty kart. Poprawka mobilnych Ustawień w 2.2.1 i zwijany panel Podglądu HA w 2.2.2.
- Cztery moduły lokalne przez jeden zasób, stabilne wydanie GitHub i instalacja przez własne repozytorium HACS / Marketplace.

## Kolejne kroki

1. Potwierdzić formularz 2.2.1 na telefonie użytkownika i synchronizację profilu w rzeczywistym HA na dwóch urządzeniach.
2. Zmierzyć długotrwałą płynność, koszt GPU i nagrzewanie na telefonie/P30/PC, szczególnie High/Cinema i Auto; oddzielić czas zleceń od GPU i prezentacji.
3. Dalsze optymalizacje uzależnić od tych pomiarów, zachowując zaakceptowany wygląd wzgórz, roślin i chmur. Kontynuować walidację atmosfery oraz ograniczeń optyki/cieni.
4. Aktualne zrzuty 2.2 są w README; pozostaje osobne zgłoszenie do domyślnego katalogu HACS. Obecna instalacja jako własne repozytorium nie oznacza akceptacji w katalogu.

## Historia planu i wykonania

Poniższy zapis zachowuje kolejność prac. Dawne zapowiedzi, zakazy wdrożenia i zadania górskie są historią; nie zastępują bieżącej listy powyżej.

1. Najpierw odtworzyć build i testy aktualnego prototypu; sprawdzić kompletność źródeł i licencje, błędy konsoli, kompilację GLSL WebGL1/2, porównanie obrazów, regresje Classic.
2. Rozdzielić astronomię, atmosferę, pogodę, renderer, adapter HA i panel testowy; wspólny model stanu i deterministyczny build. Utrzymać porównanie Cielo/Physical Sky.
3. Dokładna astronomia: lokalizacja, czas UTC/strefa, topocentryczny Księżyc, odległości, refrakcja, poprawna projekcja, pozycje i fazy; walidacja względem niezależnych efemeryd. Tekstura Księżyca z wiarygodnego źródła i udokumentowaną licencją.
4. Atmosfera: kalibrowany Rayleigh/Mie/ozon, wielokrotne rozpraszanie przybliżone lub LUT, cień Ziemi, ekspozycja, airglow, światło miejskie, światło Księżyca; katalog gwiazd i galaktyka z licencją. Bez sztucznych plam.
5. Chmury: wielowarstwowość, zróżnicowane oświetlenie świtu, wilgotność, widoczność, opady, wiatr, mgła, opcjonalne halo i tęcza. Nie wymyślać danych; oznaczać założenia. Błyskawice opcjonalne z ograniczeniem błysków.
6. Auto jakość, budżety GPU, ograniczenie FPS, reduced motion, ukryta karta, context loss, ciągłość między widokami, fallback. Docelowo edytor wizualny PL/EN i efekty Glass/Frosted, swipe oraz przejścia Classic.
7. Test w Weather Lab, telefonie i P30; dopiero po akceptacji integracja z DOM i wydanie.


## Przygotowanie 2.0

Zrealizowano wybór całego dashboardu z przyszłymi zakładkami, zachowanie zgodności profili, nazwę Dynamic Weather Background oraz diagnostykę przejść uruchamianą na żądanie. Przygotowano dystrybucję trzech lokalnych modułów przez jeden zasób HACS i dokumentację migracji.

Przed publicznym wydaniem pozostają przegląd PR i decyzja o połączeniu z main, ocena wizualna na urządzeniach użytkownika, weryfikacja synchronizacji w rzeczywistym HA na dwóch urządzeniach oraz sprzętowe pomiary telefonu i P30. Model atmosfery nadal jest przybliżony. Publikacja w domyślnym katalogu HACS wymaga osobnego zgłoszenia i akceptacji utrzymujących.


## Krajobraz po 2.1 — gałąź feature

Do oceny przygotowano dwa wybierane krajobrazy: wzgórza/łąki i góry, ze wspólnym zapisem w profilu HA. Nowa powierzchnia i cieniowanie zastępują bliskie płaskie sylwetki w Physical Sky i Classic nowego panelu. Następny krok: akceptacja wyglądu w podglądzie oraz sprzętowa kontrola kosztu renderowania. Dopiero po akceptacji użytkownika połączenie z main i kolejne wydanie. Prywatne HA jest tymczasowo wyłączone; nie wdrażamy tam zmian.


Na feature dodano wspólną paletę sezonową i odrębny pomiar śniegu na gruncie (atrybuty weather lub czujnik), z kontrolą jednostek i braku danych. Podgląd bez HA pozwala zmieniać datę i symulowaną grubość pokrywy. Kolejne kroki nadal wymagają oceny wyglądu użytkownika i pomiarów sprzętowych. Lokalnych cieni chmur na terenie oraz modelu akumulacji/topnienia śniegu nie wdrożono.


Po kolejnej ocenie użytkownika wariant górski przebudowano na wspólny przykład rzeczywistego reliefu SRTM, a Classic otrzymał dokładniejsze próbkowanie powierzchni i cieniowanie. Uproszczone samocieniowanie gór jest wdrożone; cienie chmur pozostają do realizacji. Dotychczasowy profil wzgórz Physical Sky jest zachowany. Akceptacja wyglądu i pomiary na urządzeniach nadal poprzedzają main i wydanie.


Pierwszy etap optymalizacji po przebudowie terenu usuwa powtarzane obliczenia, bez obniżania jakości. Nowy test porównuje 36 buforów RGBA i czas wykonania. Sprzętowe pomiary P30 i komputera pozostają wymagane do wniosków o FPS na tych urządzeniach.


Drugi etap optymalizacji zachowuje pola szumu chmur Classic między zmianami pogody i bezstratnie pakuje słownik tłumaczeń, odzyskując miejsce w module ustawień. Wprowadzono też dokładne zakończenie sprawdzania cienia po pełnym zasłonięciu. Obrazy porównujemy z wersją 3e0b4ec; pomiary sprzętowe pozostają oddzielnym krokiem.


Kolejny etap optymalizacji chmur Physical Sky dodaje zachowawczy filtr pewnego zera bazowego pola gęstości, bez zmiany jakości. Kontrolujemy 45 kadrów wszystkich profili oraz ponad pół miliona surowych próbek. Największy zmierzony zysk dotyczy lite/low/medium w SwiftShaderze; high/Cinema i fizyczne GPU nie mają potwierdzonego dodatkowego przyspieszenia. Nie zmieniono Cinema ani budżetów próbek.


Dla high i Cinema ograniczono teraz powtarzane przesyłanie parametrów shaderów, bez zmian obrazu i liczby próbek. Podgląd rozróżnia tempo zlecania klatek od czasu GPU oraz pokazuje aktywny fallback. Pomiar sprzętowych FPS i dalsza optymalizacja kosztu samych chmur high/Cinema pozostają do weryfikacji na urządzeniach; mikrotest CPU nie zastępuje tego kroku.


Pomiar czasu GPU high/Cinema jest dostępny w podglądzie i uruchomionej diagnostyce, z jawnym brakiem wsparcia i odrzucaniem disjoint. Usunięto zbędne czyszczenie głównego bufora, bez zmiany shaderów. Przyspieszenia samych shaderów high/Cinema nadal nie potwierdzono; następny krok to wyniki sprzętowe poszczególnych przebiegów. Nie obniżono jakości, liczby próbek ani rozdzielczości.


Auto otrzymało dłuższe okna potwierdzenia, zapas GPU, osobne progi awansu/spadku i pięciominutową blokadę nieudanego poziomu. Brak rozszerzenia pomiarowego ma przetestowane sterowanie klatkami/fence. Podgląd używa tego samego kontrolera. Pozostaje ocena na fizycznych urządzeniach, szczególnie po dłuższej pracy i rozgrzaniu GPU; testy sterowanego zegara nie zastępują tej oceny.


Auto chroni teraz jakość przy rozpoznanym obciążeniu interfejsu, z priorytetem potwierdzonego przeciążenia GPU. Monitor działa pasywnie w przeglądarce; docelowe HA nie było zmieniane. Podgląd otrzymał działające pioruny Physical Sky i Classic. Następny krok nadal obejmuje ocenę na urządzeniach i w rzeczywistym interfejsie po udostępnieniu HA; testy Chromium i zegara nie zastępują tej oceny.


Dodano powierzchniową roślinność wzgórz i łąk w obu silnikach: trawę, zagajniki, polany i nieregularną granicę lasu. Bez dodatkowych próbek szumu i modeli drzew; szczegóły są filtrowane z odległością. Ocena kosztu na fizycznych GPU nadal wymaga pomiaru sprzętowego.


Prototyp roślinności 3D Physical Sky zastępuje eksperyment płaskich sylwetek: prawdziwe siatki, instancing, zagajniki i LOD z inspiracją ProceduralTerrains (MIT). Podgląd ma porównanie włącz/wyłącz. Classic i góry nie zmienione. Następne kroki: ocena wyglądu przez użytkownika, sprzętowy koszt GPU/P30 oraz ewentualne dopracowanie modeli i cieni rzucanych na teren. Nie uznano etapu fotorealizmu za zamknięty.


Naprawiono rozciąganie geometrii roślinności przez niebo przy brzegu pionowego kadru (m.in. 137°). Regresja obejmuje 18 kamer/kontekstów. Ocena i dopracowanie wyglądu zagajników pozostają otwarte; naprawa artefaktu nie oznacza zatwierdzenia prototypu.


Dopracowano prototyp Physical Sky: szersze korony, rozwidlenia, indywidualne proporcje i odcienie, filtrowane prześwity oraz nieregularne obrzeża zagajników. Budżet siatek jest niższy niż w pierwszym modelu 3D. Ocena wyglądu przez użytkownika i sprzętowego kosztu pozostaje otwarta; bez zmian Classic i chmur.


Dodano gęstsze wnętrza istniejących zagajników oraz piętro pośrednie krzewów i młodych drzew wyłącznie w Physical Sky. Zachowano dotychczasowe drzewa/trawę i polany. Instancing rozszerzono o jeden tani model krzewu, z filtrowaniem odległych detali. Ocena wyglądu i kosztu na urządzeniach nadal otwarta.

Na życzenie użytkownika priorytetem dalszego krajobrazu Physical Sky jest realizm przed kosztem GPU. Dodano lokalne materiały CC0, wspólne pokrycie terenu i obserwację z wysokości człowieka. Gęstość roślinności znacząco wzrosła. Następne kroki: ocena wyglądu w podglądzie, lepsza struktura listowia i rzeczywiste cienie roślin na gruncie; następnie pomiary sprzętowe i optymalizacja. Nie zmieniano Classic ani HA. Nie uznano realizmu za etap zakończony.

Dopracowano drobniejsze korony, zróżnicowane źdźbła, ciągłe mieszanie runa i trawy oraz kierunkowe cienie obwiedni roślin na gruncie. Cienie są gotowe od pierwszej klatki i zachowane między zakładkami. Następna ocena wizualna powinna uwzględnić zróżnicowanie gatunków i dalszą strukturę listowia; dokładniejsze cienie drobnej roślinności i dalekich koron pozostają otwarte. Zwiększony koszt geometrii/MSAA wymaga późniejszych pomiarów sprzętowych. Classic, main i HA pozostają poza zakresem.

Poprawiono zgłoszenie 203°: pełniejsze, niżej osadzone korony i połączone cieńsze gałęzie w obu modelach. Dalsze wzgórza otrzymały łagodny makrorelief poza lokalną łąką, a marsz terenu/zasłanianie ma gęstsze próbkowanie. Regresje obejmują widoczność trafień powyżej 3 km, zgodność wysokości CPU/GPU do 16 km oraz kamerę 203°. Ocena wyglądu i kosztu na urządzeniach pozostaje otwarta; bez zmian Classic, main i HA.

Dodano wspólne, ruchome cienie trzech pięter chmur na teren i roślinność Physical Sky, z właściwym polem 3D w Cinema. Uwzględniono wysokość powierzchni, dominujące światło, wiatr/rozwój chmur, pauzę, kamerę i odtworzenie kontekstu. Jakość nieba nie jest redukowana. Pozostaje ocena wizualna na urządzeniach, koszt dodatkowego przebiegu GPU, dokładniejsze próbkowanie głębi i penumbry oraz dalsza walidacja atmosferyczna. Classic, main i HA bez zmian.

Do osobnego sprawdzenia pozostaje precyzja pierwszego wiersza bardzo małego bufora z gruntem PBR (zaobserwowano różnice kilku kanałów do 3/255). Nie zmieniano materiałów ani tolerancji na potrzeby zaliczenia testu timera; ten test kontroluje dokładnie mapę transmisji i niebo oraz zakres pomiaru GPU.


Po akceptacji krajobrazu wykonano rozbicie kosztu na etapy oraz cache kątów/odległości roślin przy obrocie kamery. Selekcja CPU zachowuje identyczne instancje; kontrolowany mikrobenchmark wykazał około 33% krótszy czas jej wykonania, bez gwarancji wzrostu FPS. Próby skrótów GPU wycofano wobec dużego rozrzutu i braku rozstrzygającego zysku; shadery oraz zaakceptowany wygląd pozostają bez zmian. Przed kolejnymi zmianami GPU: rozpoznać drobne różnice PBR występujące także między identycznymi shaderami, zmierzyć sprzętowo koszt siatek i ich zasłaniania oraz szukać ograniczenia zbędnej pracy bez zmniejszania liczby roślin i jakości chmur. Classic, main i HA bez zmian.


Auto po zgłoszeniu płynnego Cinema: usunięto szybką kaskadę kolejnych obniżeń, wydłużono rozgrzewkę i rozdzielono potwierdzenie GPU od opóźnień interfejsu. Szybki GPU chroni chmury także bez hintu UI, a timer podglądu nie zależy od widoczności diagnostyki. Regresje obejmują Cinema → Auto, pojedyncze skoki, brak timera, trwałe przeciążenie i zachowanie High przy przejściu 60 → 30 FPS. Pozostaje sprzętowe sprawdzenie decyzji Auto na urządzeniu użytkownika; nie podnoszono limitów mobilnych ani nie włączano automatycznego Cinema. Shadery, Classic, main i HA bez zmian.


Po ponownym zgłoszeniu Low dodano historię decyzji wyłącznie w samodzielnym podglądzie, bez dalszej zmiany progów. Raport odróżnia start od spadku i ujawnia heurystykę pointer:coarse, limit oraz metryki użyte przez Auto. Test potwierdził dotykowy start Low, ale przyczyna na urządzeniu użytkownika wymaga jego raportu. Kolejny krok: analiza tego raportu przed zmianą klasyfikacji lub limitów; nie zakładać, że wejście dotykowe określa wydajność GPU. Classic, main i HA bez zmian.


Raport użytkownika potwierdził dotykowy START Low przy braku timera, zamiast rzeczywistego spadku. Zmieniono dotykowe Auto na start Medium i możliwość High/30, z właściwą prognozą kosztu 30 FPS. P30 i desktop zachowano. Regresje obejmują awans bez timera, GPU=5 ms i słaby sprzęt; raport auto-trace-2 pozwala rozpoznać aktualną wersję. Pozostaje ocena stabilizacji na urządzeniu użytkownika — nie zastępujemy jej programowym benchmarkiem. Bez zmian shaderów, Classic, main i HA.


Raport Medium z ciągłym OK ujawnił zbyt restrykcyjną, zerowaną serię awansu. Auto otrzymało tolerancję drobnych zakłóceń i łagodny spadek punktacji, zachowując reset przy przeciążeniu i prognozę kosztu. Rekonstrukcja pierwszych 30 agregatów raportu awansuje do High/30; nie jest to surowy replay GPU. Diagnostyka auto-trace-3 pokazuje postęp i prognozę. P30 zachowuje wcześniejszą ocenę stabilności; następny krok to ocena rzeczywistego awansu i ewentualnego cofnięcia na urządzeniu użytkownika. Classic, main i HA bez zmian.


Po potwierdzonym awansie na urządzeniu użytkownika uporządkowano diagnostykę szczytu jakości: auto-trace-4 pokazuje osiągnięty limit zamiast zbierać dalsze punkty i prognozować nieistniejący profil. Zachowano monitorowanie przeciążenia oraz powrót licznika po spadku. Nie skracano czasu awansu ani nie zmieniano budżetów, P30, Classic, main i HA.


Dodano konserwatywne pomijanie całych drzew/krzewów zasłoniętych przez wzgórza, bez zmiany widocznej roślinności i z pełną populacją mapy cieni. Walidacja obejmuje obwiednie, dolne granice, ponad 3 mln wierzchołków i 12 ścisłych natywnych A/B. W jednym widoku High etap roślinności był około 28,7% krótszy w programowym WebGL; nie jest to sprzętowy zysk FPS. Następny krok: obserwacja na telefonie, szczególnie obrót kamery i ewentualne brzegi koron, oraz sprzętowe pomiary, gdy będą dostępne. Zmiany geometrii/poruszania roślin, obserwatora lub marszu terenu wymagają przeglądu certyfikatu. Auto, Classic, main i HA bez zmian.


### Góry — wspólny poziom szczegółowości krajobrazu

W Physical Sky góry otrzymały materiały i populację roślin używaną na wzgórzach, osadzoną na SRTM, z ograniczeniem siedlisk przez nachylenie i wysokość. Działają istniejące sezony, śnieg, cienie chmur i koron; górne/strome partie zachowują skały. Testy CPU i natywnego programowego WebGL1/2 obejmują wysokości, zasłanianie, cienie i przełączanie świata bez restartu nieba. Następny krok: ocena wyglądu różnych azymutów na telefonie i komputerze oraz pomiary sprzętowe. Nie zmieniano Classic, Auto, main ani HA.


Dopracowano górskie światło materiałów: bump nie rozświetla odwróconego zbocza, a mokry połysk podlega cieniom terenu i koron. Dodano kontrolowane próby shaderów WebGL1/2 z dodatnimi kontrolami. Ocena wyglądu na urządzeniach oraz sprzętowe pomiary pozostają kolejnym krokiem.


## Zmiana zakresu: wyłącznie wzgórza i łąki

Na życzenie użytkownika wycofano góry z obu silników i podglądu. Wcześniejsze zadania SRTM/górskiej roślinności są zamknięte jako wycofane, nie są planem dalszego rozwoju. Pozostają wzgórza i łąki z istniejącymi materiałami, roślinnością, sezonem i śniegiem. Dalsza ocena wyglądu i pomiary wydajności dotyczą tego krajobrazu. Stare konfiguracje gór działają jako wzgórza; brak zmiany HA, main, wydania lub tagu.


Przeprowadzono audyt wzgórz w pełnym obrocie i przy trzech porach, w pionie i poziomie. Poprawiono kierunek odbicia mokrego gruntu względem zbocza i cień koron w połysku, zachowując istniejący krajobraz. Następny etap: sprzętowe pomiary kosztu roślinności High/Cinema i ocena na urządzeniu użytkownika. Nie zmieniano Classic, main ani HA.


Audyt sezonów i pogody obejmuje teraz pełny Physical Sky z gruntami fotograficznymi oraz modelami. Dodano łagodne zwilżenie materiałów roślin, spójne z deszczem na gruncie, bez zmian populacji i geometrii. Dalsza ocena na urządzeniu oraz sprzętowe pomiary High/Cinema pozostają otwarte. Classic, main i HA bez zmian.
