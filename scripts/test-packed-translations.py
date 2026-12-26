"""Porównaj cały słownik używany w przeglądarce z tekstami źródłowymi Classic."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
source=(root/'dist/dynamic-weather-background.js').read_text()
a=source.index('const TRANSLATIONS = ')+len('const TRANSLATIONS = ')
expected=json.loads(source[a:source.index(';\n',a)])
ui=(root/'experimental/ha-lab-ui.js').read_text()+'\nexport {TRANSLATIONS};'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    page=browser.new_page()
    actual=page.evaluate("""async source=>{
      const module=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
      return module.TRANSLATIONS;
    }""",ui)
    assert actual==expected,'Zmiana danych słownika PL/EN'
    print('PL/EN zgodne w całości:',sum(len(v) for v in actual.values()),'tekstów')
    browser.close()
