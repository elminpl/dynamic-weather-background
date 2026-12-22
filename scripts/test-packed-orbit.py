"""Bezstratne tablice efemeryd w rzeczywistym module przeglądarkowym."""
from pathlib import Path
import json,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
source=(root/'experimental/src/astronomy.inc').read_text()
names=['lunarOrbitTerms','lunarLatitudeTerms']
expected=[json.loads(re.search(r'const '+name+r' = (\[[\s\S]*?\n\]);',source)[1]) for name in names]
bundle=(root/'experimental/ha-cielo-lab.js').read_text()+'\nexport {lunarOrbitTerms,lunarLatitudeTerms,mountainDEM,starData};'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page()
    actual=page.evaluate("""async source=>{
      const m=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
      return {orbit:[m.lunarOrbitTerms,m.lunarLatitudeTerms],dem:Array.from(m.mountainDEM),stars:Array.from(m.starData,c=>c.charCodeAt(0))};
    }""",bundle)
    assert actual['orbit']==expected
    assert bytes(actual['dem'])==(root/'experimental/assets/terrain.bin').read_bytes()
    assert bytes(actual['stars'])==(root/'experimental/assets/hyg.bin').read_bytes()
    print('OK: wszystkie',sum(map(len,expected)),'wyrazów obu szeregów, 6400 bajtów DEM i 8185 bajtów HYG zgodne dokładnie')
    browser.close()
