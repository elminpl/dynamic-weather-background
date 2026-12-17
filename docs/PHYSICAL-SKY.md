# Założenia Physical Sky
Obliczenia lokalne, bez obowiązkowych API. Oddziel dokładność efemeryd od kosztu grafiki. Dane HA: weather, sun, latitude/longitude/elevation/time_zone, dostępne atrybuty meteorologiczne wraz z jednostkami i walidacją. Brak danych oznacza jawny domyślny parametr, nie pomiar. Nie podwajaj korekty ciśnienia i wysokości. Model atmosfery powinien mieć spójne jednostki, dodatnią energię, rozdzielone rozpraszanie/absorpcję i ciągłość świtu/nocy. Porównaj analityczny model z referencyjnym całkowaniem optycznej głębokości; LUT dopiero po pomiarach. Chmury muszą korzystać z tego samego oświetlenia co niebo. Ciała niebieskie mają poprawną projekcję i proporcje, fazę, orientację względem obserwatora; ewentualne powiększenie tarcz jawnie konfigurowalne. Zanieczyszczenie światłem i aerozole konfigurowalne, bez udawania rzeczywistych lokalnych pomiarów. Gwiazdy i tekstura Księżyca lokalne, źródło i licencja w repo. Tryb Eco/Balanced/High/Cinema/Auto: budżety jakości niezależne od astronomii. Symulacja przybliżona, nie prognoza dokładnego wyglądu chmur.

## Masa optyczna nad obserwatorem

Dla promienia skierowanego nad horyzont przyjmujemy sferyczną atmosferę o gęstości względnej exp(−z/H). Funkcja atmosphereMass zwraca stosunek kolumny wzdłuż promienia do kolumny pionowej. Przy horyzoncie z ≈ s²/(2r), więc całka podzielona przez H dąży w przybliżeniu do √(πr/(2H)). Stąd współczynnik 8/π pod pierwiastkiem w mianowniku. Dla dużego sinusa elewacji współczynnik 4 przybliża pierwszą poprawkę od krzywizny. Przejście między nimi jest empiryczne. H i promień r podajemy w kilometrach.

Weryfikacja obejmuje geometrię kolumny dla H = 8 i 1,2 km. Nie ocenia profilu ozonu, jasności nieba, rozpraszania wielokrotnego ani promieni poniżej horyzontu.

## Księżyc w Physical Sky

Skrócone szeregi z rozdziału 47 książki J. Meeusa „Astronomical Algorithms” obejmują 30 wyrazów długości i promienia oraz 18 szerokości. Model odejmuje wektor obserwatora WGS84 z wysokością HA. Azymut jest liczony od północy zgodnie z ruchem wskazówek zegara. Wysokość jest geometryczna, bez refrakcji. Pole range zawiera odległość od obserwatora w km. Panel pokazuje odległość od środka Ziemi i geocentryczny procent oświetlenia. Kierunek jasnego brzegu korzysta z lokalnego kąta godzinnego. Przyjęto TT−UTC = 69,184 s i UT1 ≈ UTC. Pominięto nutację. Starszy model pozostaje w Cielo. Projekcja kamery nadal kompresuje kąty.

## Refrakcja i rozmiar tarczy

Physical Sky stosuje wzór Sæmundssona do geometrycznej wysokości środka Księżyca. Poprawka przy horyzoncie wynosi ok. 0,483° dla 10°C i 1010 hPa. Poniżej −1° wygasa do zera przy −2°. Ciśnienie szacujemy z wysokości tylko raz. Temperatura w trybie na żywo pochodzi z HA (°C lub °F), poza zakresem −90…60°C, bez danych i w symulacji przyjmujemy 10°C. Wysokość pozorna steruje kierunkiem i widocznością. Nie modelujemy spłaszczenia tarczy ani anomalnej refrakcji.

Promień Księżyca w radianach wynosi asin(1737,4 km / odległość od obserwatora). Słońce ma przybliżony promień 0,00465 rad. Obie tarcze używają tej samej skali stycznej przy horyzoncie i okrągłej maski w pikselach. 1× oznacza skalę odniesienia kamery, 6× to domyślne powiększenie dla czytelności. Położenie środka nadal podlega kompresji kadru. Panel pokazuje średnicę kątową przed powiększeniem.

## Orientacja powierzchni

Physical Sky oblicza optyczną librację z topocentrycznego kierunku Księżyca według rozdziału 53 Meeusa. Od kąta pozycyjnego bieguna odejmujemy kąt paralaktyczny. Obrót powierzchni jest niezależny od oświetlenia. Pominięto fizyczne drgania osi. Mapa 256×128 korzysta z kanału B atlasu szumu. Cielo zachowuje proceduralny wygląd. Źródło i warunki użycia opisuje [dokumentacja mapy](../experimental/assets/README.md).

## Cienie terenu Księżyca

Kanał alfa atlasu szumu zawiera wysokości LOLA. Shader obraca kierunek światła razem z mapą i mierzy nachylenie w przekroju skierowanym ku Słońcu. Przy granicy dnia i nocy sprawdza profil horyzontu w ośmiu krokach po 22 km z poprawką na krzywiznę Księżyca. Wygładzenie progu ogranicza ostre przejście cienia. To lokalne przybliżenie, szczególnie przy biegunach. Siatka ma około 27 × 21 km na równiku, więc małe kratery, szczegóły koron i dokładne długości cieni nie są rozdzielone. Kontur tarczy pozostaje kulisty.

## Gwiazdy i Droga Mleczna

Physical Sky przelicza lokalny czas gwiazdowy i osie obserwatora do J2000 z precesją IAU 1976. Pomijamy m.in. ruchy własne, aberrację i refrakcję gwiazd. Tabela 1024×512 RGBA przechowuje przesunięcie do pobliskiej gwiazdy, jasność i barwę. Rozmiar punktu liczymy w pikselach po projekcji. Bardzo bliskie pary mogą zlać się w jeden punkt. Minimalna skala wysokości kadru zapobiega powtarzaniu nieba za zenitem. Zmienia też wysokość tarcz w kadrze przy wysokim położeniu Słońca. Cielo zachowuje dotychczasową kamerę.

Orientacja pasa i kierunek centrum wynikają z osi galaktycznych ICRS. Rozkład światła, pyłu i tłumienie przez blask Księżyca są umowne. Księżyc zasłania tło gwiezdne. Jasność i barwy nie są kalibrowaną fotometrią. [Pochodzenie i licencja danych](../experimental/assets/README.md).

## Kamera i oznaczenia Weather Lab

Auto zachowuje kadr skierowany ku równikowi. Wybór N, NE, E, SE, S, SW, W, NW lub ruch suwaka włącza tryb ręczny. Azymut środka liczymy zgodnie z ruchem wskazówek zegara od północy (0° i 360°). FOV to poziomy zakres azymutów 20–160°. Wysokość środka 10–80° liczymy od horyzontu. Projekcja jest walcowa z pionową współrzędną tan(wysokość/2). Pionowy zakres zależy od proporcji ekranu i jest ograniczany symetrycznie, żeby uniknąć wyjścia poza horyzont lub zenit. To przybliżony widok nieba, bez kalibracji optyki konkretnego okna.

Siatka co 15° i nazwy 25 wybranych gwiazd są niezależnymi opcjami, domyślnie wyłączonymi. Podpisy wykorzystują współrzędne HYG i tę samą projekcję co gwiazdy. W dzień znikają, w nocy mogą wskazywać również obiekty przesłonięte przez chmury. Przy kolizjach część nazw jest pomijana. Cielo wyłącza ręczną kamerę i nakładkę.
