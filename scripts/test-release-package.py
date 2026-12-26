"""Instalacja 2.0 przez jeden zasób HTTP, bez wcześniejszego rejestrowania modułów."""
from pathlib import Path
import json
import os
import re
import subprocess
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
subprocess.run(['python3', 'scripts/build-sky.py', '--check'], cwd=root, check=True)
version = re.search(r'export const VERSION = "([0-9.]+)";', (root/'dist/dynamic-weather-background.js').read_text())[1]
manifest = json.loads((root / 'hacs.json').read_text())
assert 'filename' not in manifest, 'HACS musi pobrać wszystkie moduły JS'
assert set(p.name for p in (root / 'dist').glob('*.js')) == {
    'dynamic-weather-background.js', 'dwb-settings.js', 'dwb-plants.js', 'dwb-physical-sky.js'}
assert 'Fabio Scarparo' in (root / 'dist/dwb-physical-sky.js').read_text()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('DWB_CHROMIUM', '/usr/bin/chromium'),
        args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page()
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    def serve(route):
        url = route.request.url
        requests.append(url)
        assert url.startswith('http://package.test/'), url
        name = url.split('?')[0].split('/')[-1]
        if name.endswith('.js'):
            route.fulfill(content_type='text/javascript', body=(root / 'dist' / name).read_bytes())
        else:
            route.fulfill(content_type='text/html', body='''<home-assistant></home-assistant>
              <script>document.querySelector('home-assistant').hass={user:{id:'test'},language:'en',states:{}};</script>
              <script type="module" src="/dynamic-weather-background.js?v=PACKAGE_VERSION"></script>'''.replace('PACKAGE_VERSION',version))
    page.route('**/*', serve)
    page.goto('http://package.test/weather-lab/cielo')
    page.wait_for_function("['dynamic-weather-background','dwb-lab-settings','dwb-cielo-lab','dwb-setup'].every(k=>customElements.get(k))")
    assert len([r for r in requests if '.js' in r]) == 4, requests
    assert all('?v='+version in r for r in requests if '.js' in r)
    assert page.locator('#dwb-transition-log').count() == 0
    assert page.evaluate("customElements.get('dynamic-weather-background').getStubConfig({states:{'weather.example':{}}}).entity") == 'weather.example'
    assert page.evaluate("""()=>{
      const editor=document.createElement('dynamic-weather-background-editor');
      editor.hass={language:'en',states:{}};editor.setConfig({entity:'weather.example'});
      document.body.append(editor);
      return !editor.shadowRoot.querySelector('#weather-diagnostics');
    }""")
    assert page.evaluate("typeof globalThis.DWBPhysicalPlants==='function'")
    assert not errors, errors
    print('OK: jeden zasób HACS ładuje cztery lokalne moduły, rejestracja Classic/WebGL/ustawień, diagnostyka domyślnie wyłączona')
    browser.close()
