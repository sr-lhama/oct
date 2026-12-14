(() => {
  'use strict';
  const form=document.querySelector('[data-quote-form]'),actions=document.getElementById('oct-draft-actions'),banner=document.getElementById('oct-draft-resume');
  if(!form||!actions||!banner)return;
  const lang=(location.pathname.match(/^\/(pt|es)(?:\/|$)/)?.[1]||new URLSearchParams(location.search).get('lang')||document.documentElement.lang||'en').slice(0,2);
  const messages={
    en:{save:'Save and continue later',resume:'Continue saved quote',discard:'Discard saved draft',title:'You have a saved quote',savedAt:'Saved on',help:'Saved on this browser for 30 days, including your details and artwork. No request is sent. Avoid shared devices.',saved:'Draft saved. Return to this page on this browser to continue.',restored:'Draft restored. Review the updated estimate before sending.',missing:'Some choices or artwork could not be restored. Review your selections and reattach any missing files.',rush:'Your previous rush date is no longer available. Choose a new date.',discarded:'Saved draft discarded.',confirm:'Discard the quote saved on this browser?',storage:'Could not save or open the draft on this browser. Please check browser storage settings.',loading:'Opening draft…',catalog:'The garment catalog is still loading. Try continuing again in a moment.',files:'Artwork must be PNG, JPG or PDF and total no more than 10 MB.'},
    pt:{save:'Salvar e continuar depois',resume:'Continuar orçamento salvo',discard:'Excluir rascunho salvo',title:'Você tem um orçamento salvo',savedAt:'Salvo em',help:'Salvo neste navegador por 30 dias, incluindo seus dados e artes. Nenhuma solicitação é enviada. Evite dispositivos compartilhados.',saved:'Rascunho salvo. Volte a esta página neste navegador para continuar.',restored:'Rascunho restaurado. Confira o orçamento atualizado antes de enviar.',missing:'Algumas escolhas ou artes não puderam ser restauradas. Confira as opções e anexe os arquivos faltantes.',rush:'A data de urgência anterior não está mais disponível. Escolha uma nova data.',discarded:'Rascunho salvo excluído.',confirm:'Excluir o orçamento salvo neste navegador?',storage:'Não foi possível salvar ou abrir o rascunho neste navegador. Confira as configurações de armazenamento.',loading:'Abrindo rascunho…',catalog:'O catálogo ainda está carregando. Tente continuar novamente em instantes.',files:'As artes precisam ser PNG, JPG ou PDF e totalizar até 10 MB.'},
    es:{save:'Guardar y continuar después',resume:'Continuar cotización guardada',discard:'Eliminar borrador guardado',title:'Tienes una cotización guardada',savedAt:'Guardado el',help:'Guardado en este navegador durante 30 días, incluidos tus datos y diseños. No se envía ninguna solicitud. Evita dispositivos compartidos.',saved:'Borrador guardado. Regresa a esta página en este navegador para continuar.',restored:'Borrador restaurado. Revisa la cotización actualizada antes de enviarla.',missing:'No se pudieron restaurar algunas opciones o diseños. Revisa las selecciones y adjunta los archivos faltantes.',rush:'La fecha urgente anterior ya no está disponible. Elige una nueva.',discarded:'Borrador guardado eliminado.',confirm:'¿Eliminar la cotización guardada en este navegador?',storage:'No se pudo guardar o abrir el borrador en este navegador. Comprueba la configuración de almacenamiento.',loading:'Abriendo borrador…',catalog:'El catálogo todavía se está cargando. Intenta continuar en un momento.',files:'Los diseños deben ser PNG, JPG o PDF y sumar hasta 10 MB.'}
  };
  const t=messages[lang]||messages.en;
  const fields=['name','company','email','phone','product','color','front','back','artwork_option','delivery','shipping_street','shipping_unit','shipping_city','shipping_state','shipping_zip','notes','production_mode','need_by','design_studio',...['XS','S','M','L','XL','2XL','3XL','4XL','5XL','6XL','One Size'].map(s=>'size-'+s)];
  const fileNames=['frontArtwork','backArtwork'];
  const DB='oct-quote-draft-v1',STORE='drafts',KEY='current',TTL=30*86400000,MAX=10*1024*1024;
  let record=null,busy=false,activeDraft=false,ready=false;
  actions.innerHTML='<button type="button" class="btn btn-outline oct-draft-save"></button><button type="button" class="btn btn-outline btn-sm oct-draft-quick-resume" hidden></button><p class="oct-draft-help"></p><p class="oct-draft-status" role="status" aria-live="polite"></p>';
  banner.innerHTML='<strong></strong><p></p><div class="oct-draft-buttons"><button type="button" class="btn btn-pink btn-sm oct-draft-continue"></button><button type="button" class="oct-draft-discard"></button></div>';
  const save=actions.querySelector('.oct-draft-save'),quick=actions.querySelector('.oct-draft-quick-resume'),status=actions.querySelector('.oct-draft-status'),resume=banner.querySelector('.oct-draft-continue'),discard=banner.querySelector('.oct-draft-discard');
  save.textContent=t.save;quick.textContent=t.resume;actions.querySelector('.oct-draft-help').textContent=t.help;banner.querySelector('strong').textContent=t.title;resume.textContent=t.resume;discard.textContent=t.discard;
  function say(message,state=''){status.textContent=message;status.dataset.state=state;}
  function controls(){save.disabled=busy||!ready;resume.disabled=busy;quick.disabled=busy;discard.disabled=busy;}
  function display(){const found=!!record;banner.hidden=!found;quick.hidden=!found||activeDraft;if(found){const when=new Intl.DateTimeFormat(lang==='pt'?'pt-BR':lang==='es'?'es-US':'en-US',{dateStyle:'medium',timeStyle:'short'}).format(new Date(record.savedAt));banner.querySelector('p').textContent=t.savedAt+' '+when;}}
  function dbOpen(){return new Promise((resolve,reject)=>{if(!window.indexedDB)return reject(Error('Storage unavailable'));const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Storage blocked'));});}
  async function access(mode,operation){const db=await dbOpen();return new Promise((resolve,reject)=>{let result;const tx=db.transaction(STORE,mode);tx.oncomplete=()=>{db.close();resolve(result)};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('Storage transaction failed'))};try{const req=operation(tx.objectStore(STORE));req.onsuccess=()=>{result=req.result};}catch(e){db.close();reject(e)}});}
  const read=()=>access('readonly',store=>store.get(KEY));
  const write=value=>access('readwrite',store=>store.put(value,KEY));
  const erase=()=>access('readwrite',store=>store.delete(KEY));
  const valid=d=>d&&d.version===1&&Number.isFinite(d.savedAt)&&Date.now()-d.savedAt<=TTL&&d.savedAt<=Date.now()+60000&&d.fields&&typeof d.fields==='object';
  function snapshot(){
    const values={};for(const name of fields){const el=form.elements[name];if(el&&typeof el.value==='string')values[name]=el.disabled?'':el.value.slice(0,4000);}
    const phoneInput=window.intlTelInput?.getInstance(form.elements.phone);
    if(phoneInput)values.phone_country=phoneInput.getSelectedCountry()?.iso2||'';
    const files={};let total=0;
    for(const name of fileNames){const f=form.elements[name]?.files?.[0];if(!f||form.elements[name].disabled)continue;
      if(!/\.(png|jpe?g|pdf)$/i.test(f.name))throw Error('FILES');
      total+=f.size;files[name]={name:f.name,type:f.type,lastModified:f.lastModified,blob:f};
    }
    if(total>MAX)throw Error('FILES');
    const custom = window.octCustomArtwork?.active() ? window.octCustomArtwork.draft() : null;
    return {version:1,savedAt:Date.now(),fields:values,files,custom};
  }
  const change=(el,event='change')=>el.dispatchEvent(new Event(event,{bubbles:true}));
  function assign(name,value,trigger=''){const el=form.elements[name];if(!el||typeof value!=='string')return false;
    if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===value&&!o.disabled))return false;
    el.value=value;if(trigger)change(el,trigger);return el.value===value;}
  function catalogReady(){if(form.dataset.octCatalogReady==='yes')return Promise.resolve(true);return new Promise(resolve=>{const done=()=>{clearTimeout(timer);form.removeEventListener('oct:catalog-ready',done);resolve(true)};const timer=setTimeout(()=>{form.removeEventListener('oct:catalog-ready',done);resolve(false)},7000);form.addEventListener('oct:catalog-ready',done,{once:true});if(form.dataset.octCatalogReady==='yes')done();});}
  async function restore(){
    if(busy||!record)return;busy=true;controls();say(t.loading);
    try{
      if(!await catalogReady()){say(t.catalog,'error');return;}
      if(!valid(record)){await erase();record=null;display();say(t.discarded);return;}
      const v=record.fields;let missing=false;
      // Contact, product and delivery first; catalogue and placement listeners rebuild dependent controls.
      for(const name of ['name','company','email','notes'])assign(name,v[name]||'');
      const phone=form.elements.phone,phoneInput=window.intlTelInput?.getInstance(phone);
      if(phoneInput) {
        if(/^[a-z]{2}$/.test(v.phone_country))phoneInput.setSelectedCountry(v.phone_country);
        phoneInput.setNumber(v.phone||'');
      } else {
        assign('phone',v.phone||'');
      }
      if (record.custom) {
        if (!await window.octCustomArtwork?.restore(record.custom)) missing = true;
      } else {
        const savedProduct = window.octEnsureQuoteProductOption(v.product) ? v.product : '';
        if (v.product && !savedProduct) missing = true;
        assign('product', savedProduct, 'change');
        form.dispatchEvent(new CustomEvent('oct:restore-color',{detail:{color:v.color||''}}));
        if(v.color&&form.elements.color.value!==v.color)missing=true;
        for(const name of ['front','back'])if(!assign(name,v[name]||'None','change')){assign(name,'None','change');missing=true;}
        assign('artwork_option',v.artwork_option||'','change');
        for(const name of fields.filter(x=>x.startsWith('size-'))){
          const el=form.elements[name],value=v[name]||'0';if(!el)continue;
          if(el.disabled){if(Number(value)>0)missing=true;el.value='0';}else{el.value=value;change(el,'input');}
        }
      }
      assign('delivery',v.delivery||'local','change');
      for(const name of ['shipping_street','shipping_unit','shipping_city','shipping_state','shipping_zip'])assign(name,v[name]||'');
      form.dispatchEvent(new CustomEvent('oct:restore-production',{detail:{mode:v.production_mode,date:v.need_by}}));
      const rushChanged=v.production_mode==='rush'&&(form.elements.production_mode.value!=='rush'||form.elements.need_by.value!==v.need_by);
      for(const name of fileNames){const input=form.elements[name],saved=record.files?.[name];if(!input)continue;
        input.value='';change(input);
        if(!saved)continue;
        if(input.disabled||!(saved.blob instanceof Blob)||saved.blob.size>MAX){missing=true;continue;}
        try{const file=new File([saved.blob],saved.name,{type:saved.type,lastModified:saved.lastModified});const dt=new DataTransfer();dt.items.add(file);input.files=dt.files;change(input);if(!input.files.length)missing=true;}catch{missing=true;}
      }
      if(form.elements.design_studio){form.elements.design_studio.value=v.design_studio||'{}';form.dispatchEvent(new CustomEvent('oct:restore-design'));}
      if(form.elements.consent)form.elements.consent.checked=false;
      activeDraft=true;banner.hidden=true;quick.hidden=true;
      say([t.restored,missing?t.missing:'',rushChanged?t.rush:''].filter(Boolean).join(' '),missing||rushChanged?'error':'ok');
    }catch{say(t.storage,'error');}finally{busy=false;controls();}
  }
  save.addEventListener('click',async()=>{if(busy||!ready)return;busy=true;controls();try{const next=snapshot();await write(next);record=next;activeDraft=true;display();say(t.saved,'ok');}catch(e){say(e?.message==='FILES'?t.files:t.storage,'error');}finally{busy=false;controls();}});
  resume.addEventListener('click',restore);quick.addEventListener('click',restore);
  discard.addEventListener('click',async()=>{if(busy||!record||!window.confirm(t.confirm))return;busy=true;controls();try{await erase();record=null;activeDraft=false;display();say(t.discarded,'ok');}catch{say(t.storage,'error');}finally{busy=false;controls();}});
  form.addEventListener('oct:quote-submitted',async()=>{if(!activeDraft)return;try{await erase();record=null;activeDraft=false;display();say('');}catch{say(t.storage,'error')}});
  controls();
  (async()=>{try{const d=await read();if(d&&!valid(d))await erase();else record=d||null;ready=true;display();}catch{say(t.storage,'error')}finally{controls()}})();
})();
