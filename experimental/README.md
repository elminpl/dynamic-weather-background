# Dynamic Weather Background · samodzielny podgląd

Lokalna strona porównuje **Physical Sky** i **Classic**, bez połączenia z HA. Nie jest instalatorem ani dashboardem produkcyjnym. Wykorzystuje przykładowe dane dla Warszawy, domyślnie 21 czerwca 2026 r. Zmiany kontrolek nie zapisują profilu HA. Bieżące wydanie i instalację opisuje [README projektu](../README.md).

## Uruchomienie

```bash
git clone --branch feature/cielo-renderer --single-branch https://github.com/elminpl/dynamic-weather-background.git
cd dynamic-weather-background
python3 scripts/build-sky.py --check
python3 -m http.server 8787 --bind 127.0.0.1
```

Otwórz `http://localhost:8787/experimental/`. Serwer zatrzymasz przez Ctrl+C. Do testów w zaufanej sieci lokalnej można jawnie wybrać adres nasłuchu hosta; nie publikuj serwera deweloperskiego bez kontroli dostępu.

## Scena i pokaz

Przycisk „Ukryj ustawienia” zwija panel i przykładowe karty, odsłaniając całe tło. „Ustawienia” otwiera je ponownie, zachowując wybrane wartości i stan opcji „Karty”. Animacja i losowy pokaz działają także przy schowanym panelu. Przycisk obsługuje kliknięcie, dotyk oraz Enter/Spację.

Domyślnie działają Auto, animacja, roślinność 3D i pokaz losowy. Pokaz co 45 s zmienia pogodę i godzinę; dostępne są też 30 i 90 s oraz „Losuj teraz”. Ręczna zmiana pogody, daty lub godziny zatrzymuje pokaz. Zmiana sceny trwa 6 s: Physical Sky interpoluje parametry, Classic przenika obrazy. Pauza i systemowe ograniczenie ruchu pomijają animowane przejście. To wizualne przejście między scenariuszami, nie przyspieszony przebieg rzeczywistej pogody.

Jedynym krajobrazem są wzgórza i łąki. Physical Sky ma materiały fotograficzne CC0, drzewa, zagajniki, krzewy i trawę 3D oraz cienie chmur/koron. Classic korzysta z osobnego krajobrazu Canvas 2D. Azymut obraca widok, data wpływa na sezon, a pole śniegu symuluje zmierzoną pokrywę na gruncie. Nie jest to mapa okolicy.

## Odczyty wydajności

„kl./s zleceń” oznacza tempo wywoływania renderera, nie potwierdzone prezentacje ekranu. P95 jest odstępem między zleceniami, a limit to cel harmonogramu. Porównuj te same ustawienia, pogodę, rozmiar i tryb animacji. Zrzut statyczny Cinema wykonuje osiem przebiegów chmur, animacja jeden.

„Pomiar GPU” pokazuje medianę/P95 asynchronicznych próbek oraz ich liczbę; Cinema rozdziela chmury i kompozycję. Brak rozszerzenia i odrzucenie zaburzonych wyników są opisane jawnie. Brak odczytu nie oznacza 0 ms. Classic nie ma tego pomiaru. Czas GPU nie obejmuje prezentacji ekranu. W Auto timer działa także przy ukrytym odczycie diagnostycznym.

Przy programowym WebGL i aktywnej animacji strona przechodzi na Classic i wskazuje przyczynę w statusie. Ręczna zmiana profilu WebGL nie staje się wtedy pomiarem tego profilu. Wyłączenie animacji umożliwia statyczny podgląd WebGL. SwiftShader nie zastępuje testu na fizycznym telefonie lub komputerze.

## Auto

Auto korzysta z czasu GPU, gdy jest dostępny, albo z sygnałów klatek/fence, z ochroną przed rozpoznanymi zakłóceniami UI. Rozgrzewka trwa 4 s; awans wymaga dłuższej obserwacji, zwykle około 30 s z timerem lub około minuty bez niego, a zakłócenia mogą ten czas wydłużyć. Nieudana próba blokuje wyższy poziom na 5 min. Ręczne profile pozostają ręczne.

Na urządzeniach dotykowych Auto startuje Medium i może osiągnąć High/30; P30 ma osobne budżety. Auto nie wybiera Cinema. „Diagnostyka Auto” pozwala skopiować lokalny raport startu, limitu, kolejnych decyzji i metryk. Brak timera nie pozwala niezawodnie rozpoznać każdego przeciążenia GPU.

## Burza

Wybierz „Burza” i pozostaw animację włączoną. Physical Sky ma pierwszy impuls po około 1,2 s czasu animacji, potem nieregularne odstępy. Classic zachowuje zasady swojego profilu. Pauza i systemowe ograniczenie ruchu wyłączają błyski. Osobnego przełącznika piorunów nie ma.

## Źródła i ograniczenia

WebGL wywodzi się z [Cielo Weather Card](https://github.com/fabioscarparo/cielo-weather-card) Fabio Scarparo (MIT); oryginalny silnik Cielo nie jest już osobną opcją. Zachowano copyright i licencję. Pochodzenie lokalnych atlasów, map i katalogu gwiazd opisano w [atrybucji zasobów](assets/README.md). Podgląd nie pobiera danych ani materiałów z zewnętrznych usług w runtime. Model i procedury testów: [Physical Sky](../docs/PHYSICAL-SKY.md), [TESTING](../docs/TESTING.md).
