// Pierwsze uruchomienie. Zapis dashboardu następuje dopiero po kliknięciu użytkownika.
const setupTitle='Dynamic Weather Background';
function hasSetupSettings(value){
  return !!value&&typeof value==='object'&&(value.type==='custom:dwb-lab-settings'||Object.values(value).some(hasSetupSettings));
}
async function setupCall(h,message){
  let timer;
  try{return await Promise.race([Promise.resolve().then(()=>h.callWS(message)),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('setup_timeout')),12000)})])}
  finally{clearTimeout(timer)}
}
const emptySetupConfig=c=>!c||Object.keys(c).every(k=>['views','title'].includes(k))&&(!c.views||Array.isArray(c.views)&&c.views.length===0);
async function readSetupConfig(h,path){
  try{return await setupCall(h,{type:'lovelace/config',url_path:path})}
  catch(e){if(e.code==='config_not_found')return null;throw e}
}
async function inspectSetup(h){
  const dashboards=await setupCall(h,{type:'lovelace/dashboards/list'});
  if(!Array.isArray(dashboards))throw Error('dashboard_list');
  let empty;
  const candidate=d=>['weather-lab','dynamic-weather-background'].includes(d.url_path)||d.title===setupTitle;
  const ordered=[...dashboards.filter(candidate),...dashboards.filter(d=>!candidate(d))];
  for(const dashboard of ordered){
    if(dashboard.mode==='yaml')continue;
    const config=await readSetupConfig(h,dashboard.url_path);
    const index=config?.views?.findIndex(hasSetupSettings)??-1;
    if(index>=0)return {ready:dashboard,view:String(config.views[index].path??index)};
    if(!empty&&candidate(dashboard)&&emptySetupConfig(config))empty=dashboard;
  }
  let path='dynamic-weather-background',suffix=2;
  while(dashboards.some(d=>d.url_path===path))path='dynamic-weather-background-'+suffix++;
  return {empty,path};
}
function setupConfig(entity,engine,en){
  return {views:[
    {title:en?'Settings':'Ustawienia',path:'settings',icon:'mdi:tune-variant',type:'masonry',cards:[{type:'custom:dwb-lab-settings',entity,engine}]},
    {title:en?'Preview':'Podgląd',path:'preview',icon:'mdi:weather-partly-cloudy',type:'sections',max_columns:3,
      sections:[{type:'grid',cards:[{type:'custom:dwb-cielo-lab',entity,engine,quality:'auto',background:true,motion:true}]}]}
  ]};
}
function setupNavigate(path,view='settings'){
  history.pushState(null,'','/'+path+'/'+view);
  window.dispatchEvent(new CustomEvent('location-changed'));
}
let setupDialog,setupTimer,setupChecks=0,setupFound=false;
const setupSkip=h=>'dwb.setup.skip.'+VERSION+'.'+h.user.id;
class DwbSetupWizard extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'})}
  connectedCallback(){this.render();this.shadowRoot.querySelector('dialog').showModal()}
  render(){
    const h=this.h,en=english(h),t=(pl,us)=>en?us:pl;
    const root=this.shadowRoot;
    root.innerHTML=`<style>
      dialog{box-sizing:border-box;width:min(560px,calc(100vw - 32px));max-height:90vh;overflow:auto;border:1px solid var(--divider-color,#ccd6df);border-radius:20px;padding:24px;color:var(--primary-text-color,#203448);background:var(--card-background-color,#fff);font:16px/1.5 system-ui}
      dialog::backdrop{background:#081322a6}h2{font-size:23px;margin:0 0 12px}p{margin:12px 0}label{display:grid;gap:6px;margin:16px 0}
      select,button{box-sizing:border-box;min-height:44px;padding:10px 12px;border:1px solid #8797a8;border-radius:10px;color:inherit;background:var(--secondary-background-color,#edf3f8);font:inherit}
      select{width:100%}button{cursor:pointer}.primary{background:var(--primary-color,#176e96);color:var(--text-primary-color,#fff);border:0}button:disabled{opacity:.55;cursor:default}
      footer{display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;margin-top:20px}[role=status]{min-height:1.5em;color:var(--error-color,#b00020)}[hidden]{display:none!important}
    </style><dialog aria-labelledby="setup-title"><h2 id="setup-title">${setupTitle}</h2><p class="intro"></p><form>
      <div class="fields"><label>${t('Encja pogody','Weather entity')}<select name="weather" required></select></label>
      <label>${t('Silnik tła','Background renderer')}<select name="engine"><option value="physical">Physical Sky · WebGL</option><option value="classic">Classic · Canvas 2D</option></select></label></div>
      <p class="destination"></p><p role="status" aria-live="polite"></p>
      <footer><button type="button" class="later">${t('Później','Later')}</button><button type="submit" class="primary"></button></footer></form></dialog>`;
    const dialog=root.querySelector('dialog'),form=root.querySelector('form'),weather=form.elements.weather;
    const intro=root.querySelector('.intro'),destination=root.querySelector('.destination'),note=root.querySelector('[role=status]'),button=root.querySelector('.primary');
    for(const [id,state] of Object.entries(h.states||{}))if(id.startsWith('weather.'))weather.add(new Option(state.attributes?.friendly_name?state.attributes.friendly_name+' · '+id:id,id));
    const ready=this.state?.ready;
    root.querySelector('.fields').hidden=!!ready||!!this.error;
    weather.required=!ready&&!this.error;
    intro.textContent=ready?t('Instalacja jest już gotowa. Otwórz istniejące ustawienia.','Setup is already complete. Open your existing settings.'):
      t('Wybierz pogodę. Kreator doda menu z ustawieniami i podglądem tła.','Choose your weather entity. The wizard adds a sidebar dashboard with settings and a background preview.');
    destination.textContent=ready?ready.title:this.state?.empty?
      t('Dokończymy pusty dashboard: ','Complete the empty dashboard: ')+this.state.empty.title:
      t('Utworzymy dashboard „Dynamic Weather Background”. W ustawieniach zaznaczysz, gdzie ma działać tło.','Create the “Dynamic Weather Background” dashboard. In Settings, choose where the background should appear.');
    button.textContent=ready?t('Otwórz ustawienia','Open settings'):this.state?.empty?t('Dokończ i otwórz','Finish and open'):t('Utwórz i otwórz','Create and open');
    if(this.error){note.textContent=t('Nie udało się sprawdzić dashboardów. Spróbuj ponownie.','Could not check dashboards. Please retry.');button.textContent=t('Spróbuj ponownie','Retry')}
    else if(!ready&&!weather.options.length){note.textContent=t('Najpierw dodaj integrację pogody w Ustawienia → Urządzenia i usługi.','First add a weather integration in Settings → Devices & services.');button.disabled=true}
    dialog.addEventListener('close',()=>{this.remove();if(setupDialog===this)setupDialog=null},{once:true});
    const dismiss=()=>{try{sessionStorage.setItem(setupSkip(h),'1')}catch{}};
    dialog.addEventListener('cancel',event=>{if(this.busy)event.preventDefault();else dismiss()});
    root.querySelector('.later').onclick=()=>{dismiss();dialog.close()};
    form.onsubmit=async event=>{
      event.preventDefault();if(this.busy)return;
      if(!h.user?.is_admin||document.querySelector('home-assistant')?.hass?.user?.id!==h.user.id){note.textContent=t('Instalację musi wykonać administrator tego konta.','Setup requires the current administrator account.');return}
      this.busy=true;button.disabled=true;root.querySelector('.later').disabled=true;weather.disabled=form.elements.engine.disabled=true;note.textContent='';
      try{
        const state=await inspectSetup(h);
        if(state.ready){setupFound=true;dialog.close();setupNavigate(state.ready.url_path,state.view);return}
        // Błąd odczytu wymaga ponownego pokazania konkretnego zakresu, przed zapisem.
        if(this.error){dialog.addEventListener('close',()=>showDwbSetup(h),{once:true});dialog.close();return}
        if(document.querySelector('home-assistant')?.hass?.user?.id!==h.user.id)throw Error('account_changed');
        let target=this.created||this.state?.empty||(this.pendingPath===state.empty?.url_path?state.empty:null);
        if(target){
          const config=await readSetupConfig(h,target.url_path);
          if(!emptySetupConfig(config))throw Error('dashboard_changed');
        }else{
          // Zachowaj wybór pokazany użytkownikowi. Nie omijaj konfliktu przez tworzenie kopii.
          const path=this.state.path;
          if(path!==state.path)throw Error('dashboard_changed');
          this.pendingPath=path;
          target=await setupCall(h,{type:'lovelace/dashboards/create',url_path:path,title:setupTitle,icon:'mdi:weather-partly-cloudy',show_in_sidebar:true,require_admin:true,mode:'storage'});
          if(target?.url_path!==path)throw Error('create_unconfirmed');
          this.created=target;
        }
        if(document.querySelector('home-assistant')?.hass?.user?.id!==h.user.id)throw Error('account_changed');
        await setupCall(h,{type:'lovelace/config/save',url_path:target.url_path,config:setupConfig(weather.value,form.elements.engine.value,en)});
        const saved=await readSetupConfig(h,target.url_path);
        if(!saved?.views?.some(hasSetupSettings))throw Error('save_unconfirmed');
        setupFound=true;dialog.close();setupNavigate(target.url_path);
      }catch(e){note.textContent=e.message==='dashboard_changed'?
        t('Lista dashboardów zmieniła się. Zamknij kreator i uruchom go ponownie. Niczego nie nadpisano.','Dashboards changed. Close and reopen setup. Nothing was overwritten.'):
        t('Nie udało się dokończyć instalacji. Sprawdź połączenie i spróbuj ponownie.','Setup could not finish. Check your connection and retry.')}
      finally{this.busy=false;button.disabled=false;root.querySelector('.later').disabled=false;weather.disabled=form.elements.engine.disabled=false}
    };
  }
}
async function showDwbSetup(h,automatic=false){
  if(!h?.user?.is_admin||!h.callWS||setupDialog)return;
  // Rezerwuj miejsce także na czas odczytu, aby kilka zdarzeń nie otworzyło kilku okien.
  const marker={};setupDialog=marker;
  let state,error;
  try{state=await inspectSetup(h)}catch(e){error=e}
  if(setupDialog!==marker)return;
  if(automatic&&state?.ready){setupFound=true;setupDialog=null;return}
  if(document.querySelector('home-assistant')?.hass?.user?.id!==h.user.id){setupDialog=null;return}
  const wizard=document.createElement('dwb-setup-wizard');wizard.h=h;wizard.state=state;wizard.error=error;
  setupDialog=wizard;document.body.append(wizard);
}
function checkDwbSetup(){
  clearTimeout(setupTimer);
  if(setupFound||setupDialog)return;
  const h=document.querySelector('home-assistant')?.hass;
  if(!h?.user){if(++setupChecks<60)setupTimer=setTimeout(checkDwbSetup,1000);return}
  if(!h.user.is_admin)return;
  try{if(sessionStorage.getItem(setupSkip(h)))return}catch{}
  showDwbSetup(h,true);
}
class DwbSetupCard extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'})}
  setConfig(){this.render()}
  set hass(h){this.h=h;this.render()}
  getCardSize(){return 2}
  static getStubConfig(){return {}}
  render(){
    if(!this.h)return;
    const en=english(this.h);
    this.shadowRoot.innerHTML=`<style>ha-card{display:block;padding:20px;font:16px/1.5 system-ui}button{padding:10px 16px;font:inherit;cursor:pointer}</style><ha-card><b>${setupTitle}</b><p></p><button></button></ha-card>`;
    const button=this.shadowRoot.querySelector('button');
    this.shadowRoot.querySelector('p').textContent=this.h.user?.is_admin?(en?'Create or open the settings dashboard.':'Utwórz lub otwórz dashboard ustawień.'):(en?'Ask an administrator to complete setup.':'Poproś administratora o dokończenie instalacji.');
    button.textContent=en?'Open setup wizard':'Otwórz kreator instalacji';button.disabled=!this.h.user?.is_admin;button.onclick=()=>showDwbSetup(this.h);
  }
}
if(!customElements.get('dwb-setup-wizard')){
  customElements.define('dwb-setup-wizard',DwbSetupWizard);
  customElements.define('dwb-setup',DwbSetupCard);
  window.customCards=window.customCards||[];
  window.customCards.push({type:'dwb-setup',name:'Dynamic Weather Background · Setup / Instalacja',preview:false});
  window.addEventListener('location-changed',checkDwbSetup);
  setupTimer=setTimeout(checkDwbSetup,300);
}
