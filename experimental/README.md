# Weather Lab · Physical Sky i Classic

Standalone browser comparison, not a Home Assistant release. No live HA data is read. The simulated location is Warsaw and the date is 21 June 2026 (summer time). Thunderstorm lightning is enabled while animation is running; reduced motion disables it.

## Uruchomienie

```bash
git clone --branch feature/cielo-renderer --single-branch https://github.com/elminpl/dynamic-weather-background.git
cd dynamic-weather-background
python3 -m http.server 8787
```

Open http://localhost:8787/experimental/ in a browser. For LAN testing use the test host IP, on a trusted network only. Stop the server with Ctrl+C. Do not expose it to the Internet.

Compare both engines at identical settings, with cards visible and hidden, and on mobile devices. FPS counts draw calls, not GPU completion. Check browser console, WebGL context loss, reduced motion and CPU/GPU usage. The classic renderer is the fallback. No live dashboard changes are included.

Cielo rendering modules: Fabio Scarparo, 2026, MIT. Licencja i identyfikatory źródeł są w ha-cielo-lab.js. Osobny silnik Cielo został usunięty. Source: https://github.com/fabioscarparo/cielo-weather-card

## Odczytywanie wydajności

„kl./s zleceń” oznacza tempo wywoływania renderera, nie liczbę potwierdzonych prezentacji ani czas GPU. Obok widnieją P95 odstępu i limit aktywnego silnika. Harmonogram zachowuje fazę na ekranach 60/90/120 Hz. Przy programowym WebGL i animacji status jawnie wskazuje zastępczy Classic — zmiana wybranego profilu WebGL nie jest wtedy porównaniem jego sprzętowej wydajności. Wyłączenie animacji umożliwia statyczny podgląd WebGL. Porównanie kosztu zakończonych klatek wykonuje osobny test, z odczytem bufora i opisanymi ograniczeniami SwiftShadera.

## Pomiar GPU

Zaznacz „Pomiar GPU”, wybierz Physical Sky i high albo Cinema. Obok licznika zleceń zobaczysz medianę/P95 czasu GPU oraz liczbę próbek. Cinema rozdziela chmury i kompozycję. Pomiar raz na sekundę jest asynchroniczny; wyniki przychodzą z opóźnieniem. Zmiana ustawień zeruje zestaw. Brak rozszerzenia i zaburzone wyniki mają jawny opis. Przy aktywnym Classic lub fallback nie pokazujemy czasu GPU. Timer WebGL programowego jest oznaczony i nie zastępuje testu na telefonie/komputerze. Snapshot Cinema wykonuje osiem przebiegów chmur, animacja jeden — porównuj ten sam tryb. Czas GPU nie jest czasem prezentacji ekranu.

## Stabilne Auto

Wybierz Auto w polu Jakość. Kontroler potrzebuje około 30 sekund płynnej pracy i potwierdzonego zapasu GPU, a bez rozszerzenia pomiarowego około minuty, zanim spróbuje wyższego poziomu. Krótkie skoki są ignorowane. Po nieudanej próbie wraca niżej i blokuje ten poziom na pięć minut. Podgląd pokazuje „GPU + klatki/fence” albo „klatki/fence”. Wyłączenie „Pomiar GPU” pozostawia wariant oparty na klatkach. Ręczne high/Cinema nie są zmieniane przez Auto.

## UI i burza

Auto zachowuje szczegóły chmur przy rozpoznanych opóźnieniach UI. Powód ostatniego okna widać jako UI, GPU, klatki lub OK. Bez rozszerzenia GPU może korzystać z Long Tasks i sygnałów nawigacji; brak wszystkich tych sygnałów nie daje pewnej diagnozy przyczyny.

Wybierz Burza i pozostaw Animację włączoną. Physical Sky pokazuje pierwszy impuls po około 1,2 s czasu animacji, a następne nieregularnie. Classic korzysta z dotychczasowych odstępów i zasad profilu. Pauza oraz systemowe ograniczenie ruchu wyłączają błyskawice. Dodatkowego przełącznika nie ma.
