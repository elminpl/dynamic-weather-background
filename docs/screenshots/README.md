# Zrzuty dokumentacji

## Aktualne kadry 2.2.1

Kadry rendererów i Ustawień `v22-*.png` wygenerowano poleceniem `python3 scripts/capture-release.py` z bieżących czterech modułów `dist`. Wersja nagłówka pochodzi z `VERSION` pliku wejściowego. Można ponowić pojedynczy kadr, np. `python3 scripts/capture-release.py --only v22-classic-day`.

- Physical Sky: High, WebGL2/SwiftShader, nieruchoma scena, lokalne materiały i roślinność 3D. Dzień: 21.06.2026 13:00 UTC, noc: 19.12.2026 20:00 UTC, przykładowy obserwator w Warszawie. Rozmiar strony 1440×900, bufor High 1037×648.
- Classic: rzeczywisty renderer Canvas 2D i osobny krajobraz, 1440×900.
- Kreator PL/EN: bieżący komponent na syntetycznym WebSocket HA, ekran 390 px. Odtworzenie: `DWB_CAPTURE_DIR=/tmp/dwb-setup python3 scripts/test-onboarding.py`, następnie skopiuj `v2-setup-*.png` jako `v22-setup-*.png`.
- Ustawienia: rzeczywisty komponent `dwb-lab-settings`, PL/EN, ekran 1000 px oraz mobilny 390 px. Kadr obejmuje całą kartę, dlatego jest wyższy od ekranu.

Dane HA są syntetyczne (`weather.demo`, przykładowy dashboard). Nagłówek i mała karta pogody są elementami strony demonstracyjnej. Nie zmieniano pikseli po zrzucie. Nie są to obrazy prywatnego HA ani pomiary wydajności urządzenia. Przy statycznym Physical Sky nie włącza się zastępczy Classic używany przez animację na programowym WebGL.

Starsze `v2-*.png` pozostają na potrzeby historycznych opisów wydań 2.0/2.1. Kreator z 2.1 jest nadal aktualnym komponentem; w 2.2.1 zmienił się formularz Ustawień.
