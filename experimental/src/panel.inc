/*
MIT License

Copyright (c) 2026 Fabio Scarparo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
// Upstream source blobs: 20-util.js:b829dddd95c2fee73ff9906c3d05f7160b49521a, 30-astro.js:a190a6b38f0837590c37e19c5a7a93ea9da6c7ac, 40-sky-model.js:019fc24140b5f237681790a64e57c4c6f4131a1e, 50-shader.js:395e8edd286db27412555e5183e8eaf7ecef3805, 55-cinema.js:5f27b6a9c0656894feff1875c69cc7f32478d8e3, 60-renderer.js:f9347aa721e1fe69dd33046373134c02e5996d23
function setupLabPanel(card) {
  card.shadowRoot.innerHTML = `<style>:host{display:block}ha-card{position:relative;min-height:75vh;overflow:hidden;background:linear-gradient(#24466c,#94b4cc);color:white}[hidden]{display:none!important}canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.controls{position:relative;padding:12px;background:#102238dc;border-radius:16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center}select,input,button{font:inherit;max-width:100%}label{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap}p{position:relative;margin:8px;padding:12px;background:#102238aa;border-radius:12px;width:fit-content}#previewPanel>summary{position:sticky;top:0;z-index:2;width:fit-content;padding:12px;cursor:pointer;background:#102238dc;border:1px solid #ffffff40;border-radius:12px}#previewPanel>summary:focus-visible{outline:2px solid #8bdcff;outline-offset:2px}#previewPanel[open] .collapsed-label,#previewPanel:not([open]) .expanded-label{display:none}#previewPanel:not([open])>summary{margin-left:auto}#previewPanel[open]>summary{margin-bottom:6px}</style><ha-card><canvas></canvas><details id="previewPanel" open><summary><span id="panelExpandedLabel" class="expanded-label">Ukryj ustawienia</span><span id="panelCollapsedLabel" class="collapsed-label">Ustawienia</span></summary><div class="controls"><b>Dynamic Weather Background</b><label>Silnik <select id="engine"><option value="physical" selected>WebGL · Physical Sky</option><option value="classic">Classic · Canvas 2D</option></select></label><label>Pogoda <select id="cond"><option value="live">Na żywo</option><option value="sunny">Słonecznie</option><option value="sunshower">Deszcz ze słońcem</option><option value="cirrostratus">Chmury lodowe</option><option value="partlycloudy">Częściowe zachmurzenie</option><option value="cloudy">Pochmurno</option><option value="rainy">Deszcz</option><option value="pouring">Ulewa</option><option value="snowy">Śnieg</option><option value="snowy-rainy">Deszcz ze śniegiem</option><option value="hail">Grad</option><option value="fog">Mgła</option><option value="lightning">Burza</option><option value="lightning-rainy">Burza z deszczem</option><option value="clear-night">Pogodna noc</option><option value="windy">Wietrznie</option><option value="windy-variant">Wietrznie i pochmurno</option><option value="exceptional">Nietypowa pogoda</option></select></label><label>Tarcze Physical Sky <select id="scale"><option value="1">1×</option><option value="3">3×</option><option value="6" selected>6×</option><option value="12">12×</option></select></label><label>Jakość <select id="quality"><option value="auto" selected>Auto</option><option value="p30">P30</option><option>lite</option><option>low</option><option>medium</option><option>high</option><option>cinema</option></select></label><label>Pora <select id="period"><option value="auto">Automatyczna</option><option value="live">Aktualna</option><option value="dawn">Świt</option><option value="day">Dzień</option><option value="dusk">Zmierzch</option><option value="night">Noc</option><option value="custom">Własna data i godzina</option></select></label><label>Data <input id="date" type="date"></label><label>Godzina <input id="hour" type="time" value="12:00"></label><label><input id="motion" type="checkbox" checked> Animacja</label><button id="reset" type="button">Na żywo</button></div><p id="status">Inicjalizacja</p></details></ha-card>`;
  card.$ = id => card.shadowRoot.getElementById(id);
  card.canvas = card.shadowRoot.querySelector('canvas');
  setupCamera(card);
  for (const id of ['engine', 'scale', 'cond', 'quality', 'motion', 'period', 'date', 'hour']) {
    card.$(id).addEventListener('change', () => {
      if (id === 'period' && card.$('period').value === 'live') card.fixedDate = false;
      if (id === 'date') card.fixedDate = Boolean(card.$('date').value);
      if (id === 'hour' || (id === 'date' && ['auto', 'live'].includes(card.$('period').value))) {
        card.$('period').value = 'custom';
      }
      if (card.$('period').value === 'custom') card.fixedDate = Boolean(card.$('date').value);
      card.dirty = true;
    });
  }
  card.$('reset').addEventListener('click', () => {
    card.fixedDate = false;
    card.$('date').value = '';
    card.$('cond').value = 'live';
    card.$('period').value = 'auto';
    card.dirty = true;
  });
}
