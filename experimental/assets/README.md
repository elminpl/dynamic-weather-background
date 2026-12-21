# Mapa powierzchni Księżyca

Źródło danych to [NASA/GSFC Scientific Visualization Studio, CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/), Ernie Wright, mapa barwna LROC, NASA/GSFC/Arizona State University. [Zasady NASA dotyczące mediów](https://www.nasa.gov/nasa-brand-center/images-and-media/). [Opis dystrybutora kopii](https://github.com/pnedyalkov91/advanced-weather-widget/blob/066a7816418ea5509ac66157cdcac523f17e67a0/README.md) wskazuje domenę publiczną. Licencja MIT kodu nie stanowi licencji mapy. Brak powiązania projektu z NASA.

Wykorzystano [kopię JPEG 512×256](https://raw.githubusercontent.com/pnedyalkov91/advanced-weather-widget/066a7816418ea5509ac66157cdcac523f17e67a0/contents/ui/components/vendor/moon.jpg) o SHA-256 a9cd31c39c08a0d57009c260c607a7ed1c657d1b423f7641df2f4c18d661873c. Serwer NASA zwrócił 403, więc identyfikacja i status prawny opierają się na opisie dystrybutora. Nie porównano kopii z oryginalnym TIFF.

Plik lroc-256x128.bin powstał przez konwersję ImageMagick `convert moon.jpg -colorspace Gray -resize 256x128! -depth 8 gray:lroc.raw`. Każdy bajt x przeliczono w Pythonie na min(15, max(0, round((x-48)/12))). Pierwszy piksel pary zajmuje starsze cztery bity. Północ u góry, południk zerowy w środku. Ten plik zachowano dla wcześniejszej wersji. Obecny atlas korzysta z JPEG opisanego wyżej. Mapa służy do wizualizacji kontrastu, nie jest kalibrowanym pomiarem albedo.

## Wysokości i atlas WebP

Źródło danych wysokościowych to NASA/GSFC LRO LOLA (dane naukowe NASA, domena publiczna w USA, [zasady NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/)). Wykorzystano [kopię height_4k.png](https://raw.githubusercontent.com/rohan-dg/spaceapps/0326530e19fc244d197e2fb972e90b45346878ab/public/moon/height_4k.png) i [metadane](https://github.com/rohan-dg/spaceapps/blob/0326530e19fc244d197e2fb972e90b45346878ab/public/moon/textures.json) z projektu rohan-dg/spaceapps. Pochodzenie według opisu dystrybutora. Nie porównano z oryginalnym pomiarem NASA.

Opcjonalne odtworzenie atlasu wymaga NumPy i Pillow oraz polecenia `python3 scripts/prepare-moon.py ścieżka/do/height_4k.png ścieżka/do/moon.jpg`. Skrypt weryfikuje sumę wejścia. Wysokość w metrach wynosi 4 × (256R + G) − 8982. Wycinamy długości ±112,5° i zapisujemy po redukcji do 256×256 z krokiem 48 m i ograniczeniem zakresu. Pierwsze 208 wierszy to LROC (wycinek ±112,5° z JPEG 512×256 zmniejszony do 256×208), kolejne 256 to LOLA. WebP jest stratny, wynik kodowania może zależeć od wersji biblioteki. Deterministyczny build bierze gotowy moon.webp z repozytorium i nie wymaga sieci.

## Katalog gwiazd

David Nash, [HYG v4.1](https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Przetworzony katalog hyg.bin i jego osadzona kopia Base64 są udostępniane na tej samej licencji. Kod renderera zachowuje osobną licencję MIT.

Aby odtworzyć dane, pobierz [hygdata_v41.csv](https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv) i uruchom `python3 scripts/prepare-stars.py ścieżka/do/hygdata_v41.csv`. Skrypt sprawdza SHA-256. Wybrano 1637 wpisów do 5 mag włącznie, bez Słońca. Każdy zajmuje pięć bajtów. Współrzędne J2000 mają po 16 bitów, jasność 5 bitów i wskaźnik barwy B−V 3 bity. Dla 10 brakujących kolorów przyjęto B−V = 0,5. Build używa lokalnego wyciągu. Droga Mleczna jest własnym modelem analitycznym, bez tekstury zewnętrznej.


## Demonstracyjny teren górski SRTM

`terrain.bin` to lokalny wyciąg rzeczywistych danych wysokościowych N44W072 (Góry Białe, New Hampshire). Źródło: [plik testowy SRTM.py, przypięty commit c6e91b7](https://github.com/tkrajina/srtm.py/blob/c6e91b7a2a064cf47fd52522e34da8ce0121494e/test_files/N44W072.hgt). [Opis dystrybutora](https://github.com/tkrajina/srtm.py/blob/c6e91b7a2a064cf47fd52522e34da8ce0121494e/README.md) wskazuje NASA/JPL Shuttle Radar Topography Mission. Dane pomiarowe SRTM są danymi publicznymi NASA/USGS; nie porównano kopii bajt w bajt z serwerem NASA. SHA-256 pobranego pliku: `893b68e241df5f8a8a89fe067c629b78591313f571c77ab610f65efe85b458fa`. Repozytorium źródłowe dystrybuuje kod na Apache-2.0; kopia jego licencji jest w SRTM-LICENSE.txt. Używamy pomiarów, a nie kodu biblioteki SRTM.py.

Odtworzenie: `python3 scripts/prepare-terrain.py /ścieżka/N44W072.hgt` (NumPy potrzebne tylko do przygotowania). Skrypt sprawdza sumę wejścia, próbkuje obszar około 32×32 km ze środkiem 44,22° N / 71,33° W i redukuje go do 80×80, z krokiem wysokości 16 m. Wiersze biegną od południa na północ. Wynik: 6400 B, SHA-256 `71fff169a7d340147c2b39087253f9fd7e3d5f620f346df375e0206079b4e860`. Build stdlib pakuje różnice przestrzenne i deflate, a oba moduły odtwarzają te same bajty lokalnie. Podczas działania nie ma pobierania danych.

To przykład układu grzbietów i dolin, nie mapa otoczenia użytkownika ani szczegółowy DEM nawigacyjny. Odstęp próbek około 405 m ogranicza małe żleby i urwiska. Pierwszy kilometr jest artystycznie spłaszczony, z przejściem do oryginalnego reliefu do 3,8 km. Roślinność, materiały i światło są modelem wizualnym. Lokalizacja HA nadal wyznacza astronomię i sezon, a nie wybór lokalnego terenu.
