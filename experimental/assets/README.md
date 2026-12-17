# Mapa powierzchni Księżyca

Źródło danych to [NASA/GSFC Scientific Visualization Studio, CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/), Ernie Wright, mapa barwna LROC, NASA/GSFC/Arizona State University. [Zasady NASA dotyczące mediów](https://www.nasa.gov/nasa-brand-center/images-and-media/). [Opis dystrybutora kopii](https://github.com/pnedyalkov91/advanced-weather-widget/blob/066a7816418ea5509ac66157cdcac523f17e67a0/README.md) wskazuje domenę publiczną. Licencja MIT kodu nie stanowi licencji mapy. Brak powiązania projektu z NASA.

Wykorzystano [kopię JPEG 512×256](https://raw.githubusercontent.com/pnedyalkov91/advanced-weather-widget/066a7816418ea5509ac66157cdcac523f17e67a0/contents/ui/components/vendor/moon.jpg) o SHA-256 a9cd31c39c08a0d57009c260c607a7ed1c657d1b423f7641df2f4c18d661873c. Serwer NASA zwrócił 403, więc identyfikacja i status prawny opierają się na opisie dystrybutora. Nie porównano kopii z oryginalnym TIFF.

Plik lroc-256x128.bin powstał przez konwersję ImageMagick `convert moon.jpg -colorspace Gray -resize 256x128! -depth 8 gray:lroc.raw`. Każdy bajt x przeliczono w Pythonie na min(15, max(0, round((x-48)/12))). Pierwszy piksel pary zajmuje starsze cztery bity. Północ u góry, południk zerowy w środku. Build osadza dane lokalnie w JS. Mapa służy do wizualizacji kontrastu, nie jest kalibrowanym pomiarem albedo.
