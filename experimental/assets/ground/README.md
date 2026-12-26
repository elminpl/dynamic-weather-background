# Materiały podłoża Physical Sky — CC0

Lokalne atlasy fotograficznych materiałów: trawa **Grass004** i runo **Ground037** (Lennart Demes, ambientCG), ziemia **brown_mud_dry** (Rob Tuytel, Poly Haven) i ściółka **forest_ground_04** (Rob Tuytel, Rico Cilliers, Poly Haven). Wszystkie źródła: **CC0-1.0**, https://creativecommons.org/publicdomain/zero/1.0/ . Licencja kodu MIT pozostaje osobna.

Paczki pochodzą z [ProceduralTerrains](https://github.com/ZyFou/ProceduralTerrains), commit `c3c3920fde535384630402187562c27f38deb8e5`, katalog `public/textures/terrain/pbr`. Oryginalny katalog projektu wskazuje autorów, CC0 i adresy dostawców. Dokładne ścieżki paczek, sumy SHA-256 i linki do materiałów zawiera `sources.json`. Nie dołączamy kodu silnika Three.js.

Odtworzenie: pobierz cztery wskazane paczki, zapisz pod nazwami `file` z manifestu, uruchom `python3 scripts/prepare-ground.py KATALOG`. Skrypt sprawdza sumy, rozpakowuje mipchain, redukuje pierwszy poziom, dodaje okresowe obrzeża i zapisuje WebP (Pillow). Do powtórzenia identycznych plików użyj tej samej wersji Pillow/libwebp (bieżące pliki: Pillow 13.0.0, libwebp 1.6.0). Deterministyczny build dystrybucyjny nie potrzebuje Pillow ani sieci — czyta zapisane atlasy.

`color.webp`: 512×512, cztery kafle 224×224 z obrzeżem 16 px, sRGB. `props.webp`: 256×256, kafle 112×112 z obrzeżem 8 px; R/G to składowe normalnej GL, B to szorstkość. Kolejność: trawa, runo, ziemia, ściółka. AO i wysokość oryginalnych paczek nie są używane. Normalne po redukcji i stratnym WebP są przybliżeniem; nie jest to pełny tor PBR źródłowego projektu.

Atlasy są osadzone w lokalnym `dwb-plants.js`, bez pobierania z CDN w runtime. Dekodowanie odbywa się raz na moduł, tekstury i mipmapy są własnością konkretnego kontekstu GL. Nie są to fotografie otoczenia użytkownika ani mapa jego lokalizacji.
