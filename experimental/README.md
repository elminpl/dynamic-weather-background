# Weather Lab · Physical Sky i Classic

Standalone browser comparison, not a Home Assistant release. No live HA data is read. The simulated location is Warsaw and the date is 21 June 2026 (summer time). Lightning flashes are intentionally disabled.

## Uruchomienie

```bash
git clone --branch feature/cielo-renderer --single-branch https://github.com/elminpl/dynamic-weather-background.git
cd dynamic-weather-background
python3 -m http.server 8787
```

Open http://localhost:8787/experimental/ in a browser. For LAN testing use the test host IP, on a trusted network only. Stop the server with Ctrl+C. Do not expose it to the Internet.

Compare both engines at identical settings, with cards visible and hidden, and on mobile devices. FPS counts draw calls, not GPU completion. Check browser console, WebGL context loss, reduced motion and CPU/GPU usage. The classic renderer is the fallback. No live dashboard changes are included.

Cielo rendering modules: Fabio Scarparo, 2026, MIT. Licencja i identyfikatory źródeł są w ha-cielo-lab.js. Osobny silnik Cielo został usunięty. Source: https://github.com/fabioscarparo/cielo-weather-card
