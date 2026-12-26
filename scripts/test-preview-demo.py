"""Losowy pokaz na rzeczywistych kontrolkach podglądu, z kontrolowanym zegarem."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
 page=browser.new_page();page.set_content((root/'experimental/index.html').read_text().split('<script')[0])
 print(page.evaluate('''async source=>{
  const {mountPreviewDemo}=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
  const $=id=>document.getElementById(id),check=(v,s)=>{if(!v)throw Error(s)};let time=1000,changes=0,hidden=false,rolls=[];
  Object.defineProperty(document,'hidden',{get:()=>hidden,configurable:true});
  const demo=mountPreviewDemo({now:()=>time,random:()=>rolls.shift()??0,onChange:()=>changes++});
  check($('quality').value==='auto'&&$('demo').checked,'domyślne Auto i pokaz');
  const weather=$('weather').value,hour=$('hour').value;
  time=45999;demo.tick(time);check(changes===0,'przed terminem');
  time=46000;demo.tick(time);check(changes===1&&$('weather').value!==weather&&$('hour').value!==hour,'pogoda i pora');
  check($('quality').value==='auto'&&$('demoNext').textContent.includes('45 s'),'jakość i zegar');
  time=47000;$('weather').dispatchEvent(new Event('input'));check(!$('demo').checked,'ręczny wybór zatrzymuje');
  time=200000;demo.tick(time);check(changes===1,'brak nadpisania wyboru');
  // Przycisk losuje pojedynczo również przy zatrzymanym pokazie.
  const pool=[...$('weather').options].filter(o=>o.value!==$('weather').value),index=pool.findIndex(o=>o.value==='clear-night');
  rolls=[(index+.1)/pool.length,0];$('demoNow').click();
  check(changes===2&&!$('demo').checked&&$('weather').value==='clear-night'&&Number($('hour').value)<6,'pogodna noc');
  $('demo').checked=true;$('demo').dispatchEvent(new Event('change'));
  $('demoPeriod').value='30';$('demoPeriod').dispatchEvent(new Event('change'));
  time=229999;demo.tick(time);check(changes===2,'nowy odstęp');time=230000;demo.tick(time);check(changes===3,'30 sekund');
  hidden=true;document.dispatchEvent(new Event('visibilitychange'));time=900000;demo.tick(time);check(changes===3,'ukryta karta');
  hidden=false;document.dispatchEvent(new Event('visibilitychange'));demo.tick(time);check(changes===3,'bez nadrabiania');
  time+=30000;demo.tick(time);check(changes===4,'wznowienie');
  $('hour').dispatchEvent(new Event('input'));check(!$('demo').checked,'ręczna godzina');
  $('demo').checked=true;$('demo').dispatchEvent(new Event('change'));$('date').dispatchEvent(new Event('input'));check(!$('demo').checked,'ręczna data');
  demo.dispose();const saved=changes;$('demoNow').click();check(changes===saved,'dispose');
  return 'OK: Auto, 45/30 s, inna pogoda/godzina, noc, ręczne zatrzymanie, pojedyncze losowanie, ukrycie/wznowienie i dispose';
 }''',(root/'experimental/preview-demo.js').read_text()));browser.close()
