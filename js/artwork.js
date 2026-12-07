(() => {
  const form = document.querySelector('[data-quote-form]');
  const count = document.querySelector('#artwork-count');
  const zoom = document.querySelector('#quote-preview-zoom');
  const gallery = document.querySelector('#octGarmentGallery');
  zoom.addEventListener('click', () => {
    const expanded = gallery.classList.toggle('is-enlarged');
    zoom.setAttribute('aria-expanded', String(expanded));
    zoom.textContent = expanded ? 'Reduce preview' : 'Enlarge preview';
  });
  const slots = [...form.querySelectorAll('[data-artwork-slot]')].map(slot => ({
    side: slot.dataset.artworkSlot,
    input: slot.querySelector('input'),
    status: slot.querySelector('[aria-live]'),
    preview: slot.querySelector('img'),
    remove: slot.querySelector('button'),
    view: slot.querySelector('[data-view-on-shirt]'),
    file: null,
    url: null,
    decoded: false,
    marker: form.querySelector('[data-marker=' + slot.dataset.artworkSlot + ']'),
    garment: form.querySelector('[data-oct-' + slot.dataset.artworkSlot + '-img]'),
  }));
  const limit = 10 * 1024 * 1024;
  const permitted = /\.(png|jpe?g|pdf)$/i;

  function refreshShirt(slot) {
    const garment = slot.garment;
    const hasPhoto = !garment.hidden && garment.complete && garment.naturalWidth > 0;
    if (hasPhoto) garment.parentElement.style.setProperty('--garment-ratio', garment.naturalWidth / garment.naturalHeight);
    const visible = hasPhoto && slot.decoded && !slot.marker.hidden;
    slot.marker.classList.toggle('has-artwork', visible);
    for (const print of slot.marker.querySelectorAll('[data-artwork-print]')) {
      print.hidden = !visible;
      if (visible) print.src = slot.url;
      else print.removeAttribute('src');
    }
    slot.view.hidden = !visible;
  }

  function render(slot, error) {
    const file = slot.input.files[0] ?? null;
    if (slot.file !== file) {
      if (slot.url) URL.revokeObjectURL(slot.url);
      slot.file = file;
      slot.url = null;
      slot.decoded = false;
      slot.preview.hidden = true;
      slot.preview.removeAttribute('src');
      if (file && /\.(png|jpe?g)$/i.test(file.name)) {
        slot.url = URL.createObjectURL(file);
        slot.preview.src = slot.url;
      }
    }
    slot.remove.hidden = !file;
    const side = slot.side === 'front' ? 'Front' : 'Back';
    slot.status.dataset.state = error ? 'error' : file ? 'attached' : 'empty';
    slot.status.textContent = error ?? (file
      ? side + ' file attached: ' + file.name + (/\.pdf$/i.test(file.name) ? ' · PDF saved with the request; shirt preview uses PNG or JPG.' : '')
      : slot.input.disabled ? 'Select a ' + slot.side + ' print placement to attach artwork.' : 'No ' + slot.side + ' file attached.');
    refreshShirt(slot);
  }

  function updateCount() {
    const attached = slots.filter(slot => slot.input.files.length);
    count.textContent = attached.length === 2 ? '2 files attached · Front and back'
      : attached.length === 1 ? '1 file attached · ' + (attached[0].side === 'front' ? 'Front only' : 'Back only')
      : '0 files attached';
  }

  for (const slot of slots) {
    slot.preview.addEventListener('load', () => {
      slot.decoded = true;
      slot.preview.hidden = false;
      refreshShirt(slot);
    });
    slot.preview.addEventListener('error', () => {
      if (!slot.url) return;
      slot.decoded = false;
      slot.preview.hidden = true;
      slot.status.textContent = 'File attached: ' + slot.file.name + ' · Image preview unavailable.';
      refreshShirt(slot);
    });
    slot.garment.addEventListener('load', () => refreshShirt(slot));
    slot.garment.addEventListener('error', () => refreshShirt(slot));
    slot.input.addEventListener('change', () => {
      const file = slot.input.files[0];
      let error;
      if (file && !permitted.test(file.name)) error = 'Choose a PNG, JPG, or PDF file.';
      else if (slots.reduce((total, entry) => total + (entry.input.files[0]?.size ?? 0), 0) > limit) {
        error = 'The two files must total 10 MB or less.';
      }
      if (error) slot.input.value = '';
      render(slot, error);
      updateCount();
    });
    slot.remove.addEventListener('click', () => {
      slot.input.value = '';
      render(slot);
      updateCount();
      slot.input.focus();
    });
  }

  function sync() {
    slots.forEach(slot => render(slot));
    updateCount();
  }
  form.addEventListener('oct:artwork-state', sync);
  form.addEventListener('oct:colorchange', () => slots.forEach(refreshShirt));
  form.addEventListener('reset', () => queueMicrotask(sync));
  sync();
})();

(()=>{
'use strict';
const form=document.querySelector('[data-quote-form]'),launch=document.getElementById('oct-design-launch');
if(!form||!launch||!window.octQuotePositions)return;
const hidden=form.elements.design_studio, lang=(location.pathname.match(/^\/(pt|es)(?:\/|$)/)?.[1]||document.documentElement.lang||'en').slice(0,2);
const copy={
 en:{open:'Customize my garment',title:'OCT Design Studio',sub:'Create your design preview · front & back',close:'Cancel',save:'Save customization',front:'Front',back:'Back',place:'Print position',upload:'Upload PNG or JPG',remove:'Remove artwork',scale:'Size',rotate:'Rotation',x:'Horizontal position',y:'Vertical position',center:'Center artwork',reset:'Reset placement',undo:'Undo',area:'Maximum print area',actual:'Artwork size (unrotated)',quality:'Image resolution',low:'Low resolution — our team may request a higher-quality file.',good:'Good resolution for the selected size.',fair:'Moderate resolution — subject to review.',none:'Select a print position and upload artwork.',choose:'Choose a garment and color with available photos first.',manual:'This print position uses manual review. Choose a standard single placement to edit.',pdf:'PDF is retained in the form for review; upload PNG/JPG for interactive preview.',limit:'Both original files must total 10 MB or less.',invalid:'Choose a valid PNG or JPG file.',loading:'Loading preview…',noPhoto:'Garment photo unavailable for this side.',saved:'Customization saved. Review your selections before submitting.',cancelConfirm:'Discard unsaved design changes?',note:'Preview only. Production placement and artwork are confirmed by our team. Pricing remains based on the selected print area.',drag:'Drag your artwork inside the dashed print area. Use the controls for precision.',dpi:'effective DPI',wait:'Please wait for the images to finish loading.',unsupported:'This browser could not transfer your original files. Please try another browser.',amount:'No changes to the form until you save.'},
 pt:{open:'Personalizar minha camiseta',title:'OCT Design Studio',sub:'Crie a sua prévia · frente e costas',close:'Cancelar',save:'Salvar personalização',front:'Frente',back:'Costas',place:'Posição de estampa',upload:'Enviar PNG ou JPG',remove:'Remover arte',scale:'Tamanho',rotate:'Rotação',x:'Posição horizontal',y:'Posição vertical',center:'Centralizar arte',reset:'Restaurar posição',undo:'Desfazer',area:'Área máxima de impressão',actual:'Tamanho da arte (sem rotação)',quality:'Resolução da imagem',low:'Resolução baixa — nossa equipe poderá solicitar um arquivo de melhor qualidade.',good:'Boa resolução para o tamanho escolhido.',fair:'Resolução intermediária — sujeita à revisão.',none:'Escolha uma posição e envie sua arte.',choose:'Escolha um modelo e uma cor com fotos disponíveis.',manual:'Esta posição exige análise manual. Escolha uma posição padrão individual para editar.',pdf:'O PDF será mantido no formulário para análise; envie PNG/JPG para editar a prévia.',limit:'Os dois arquivos originais devem somar até 10 MB.',invalid:'Escolha um arquivo PNG ou JPG válido.',loading:'Carregando prévia…',noPhoto:'Foto da peça indisponível deste lado.',saved:'Personalização salva. Confira os dados antes de enviar.',cancelConfirm:'Descartar as alterações ainda não salvas?',note:'Prévia ilustrativa. Nossa equipe confirma a posição e a arte para produção. O preço continua baseado na área de impressão escolhida.',drag:'Arraste a arte dentro da área tracejada. Use os controles para ajustes precisos.',dpi:'DPI efetivos',wait:'Aguarde o carregamento das imagens.',unsupported:'Este navegador não conseguiu transferir os arquivos originais. Tente outro navegador.',amount:'O formulário só muda quando você salvar.'},
 es:{open:'Personalizar mi camiseta',title:'OCT Design Studio',sub:'Crea tu vista previa · frente y espalda',close:'Cancelar',save:'Guardar personalización',front:'Frente',back:'Espalda',place:'Posición de impresión',upload:'Subir PNG o JPG',remove:'Quitar diseño',scale:'Tamaño',rotate:'Rotación',x:'Posición horizontal',y:'Posición vertical',center:'Centrar diseño',reset:'Restaurar posición',undo:'Deshacer',area:'Área máxima de impresión',actual:'Tamaño del diseño (sin rotación)',quality:'Resolución de la imagen',low:'Resolución baja — el equipo puede solicitar un archivo de mayor calidad.',good:'Buena resolución para el tamaño elegido.',fair:'Resolución intermedia — sujeta a revisión.',none:'Elige una posición y sube tu diseño.',choose:'Elige una prenda y color con fotos disponibles.',manual:'Esta posición requiere revisión manual. Elige una posición individual estándar para editar.',pdf:'El PDF se conserva para revisión; sube PNG/JPG para editar la vista previa.',limit:'Los dos archivos originales deben sumar hasta 10 MB.',invalid:'Elige un PNG o JPG válido.',loading:'Cargando vista previa…',noPhoto:'Foto no disponible para este lado.',saved:'Personalización guardada. Revisa tus datos antes de enviar.',cancelConfirm:'¿Descartar cambios sin guardar?',note:'Vista previa ilustrativa. Nuestro equipo confirma el diseño y la posición. El precio se basa en el área de impresión elegida.',drag:'Arrastra el diseño dentro del área punteada. Usa los controles para mayor precisión.',dpi:'DPI efectivos',wait:'Espera a que se carguen las imágenes.',unsupported:'Este navegador no pudo transferir los archivos. Prueba otro navegador.',amount:'El formulario solo cambia al guardar.'}
};
const t=copy[lang]||copy.en, sides=['front','back'], MAX=10*1024*1024;
launch.textContent='✦ '+t.open;launch.setAttribute('translate','no');
const status=document.getElementById('oct-design-status');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), rnd=x=>Math.round(x*10000)/10000;
const fileFor=side=>form.elements[side+'Artwork'].files[0]||null;
const imgFor=side=>form.querySelector('[data-oct-'+side+'-img]');
const product=()=>form.elements.product.value,color=()=>form.elements.color.value;
const position=(side,p)=>window.octQuotePositions.get(side,p);
const supported=p=>p?.inches&&!p.double&&p.name!=='Custom back size';
function parse(){try{const d=JSON.parse(hidden.value||'{}');return d&&typeof d==='object'&&!Array.isArray(d)?d:{}}catch{return {}}}
function clearSide(side){const d=parse();if(d[side]){delete d[side];hidden.value=JSON.stringify(d)}}
function validMeta(m,side){const p=position(side,form.elements[side].value);return m&&supported(p)&&m.product===product()&&m.color===color()&&m.position===p.name&&fileFor(side)&&/\.(png|jpe?g)$/i.test(fileFor(side).name)&&['x','y','scale','rotation','width','height'].every(k=>Number.isFinite(m[k]))}
function applyPreview(){
 const d=parse();for(const side of sides){const marker=form.querySelector('[data-marker="'+side+'"]'),m=d[side],img=marker.querySelector('[data-artwork-print]');
  if(!validMeta(m,side)){marker.classList.remove('oct-design-adjusted');img.style.removeProperty('width');img.style.removeProperty('height');img.style.removeProperty('left');img.style.removeProperty('top');img.style.removeProperty('transform');continue}
  const p=position(side,m.position);marker.classList.add('oct-design-adjusted');Object.assign(img.style,{width:(m.width/p.inches[0]*100)+'%',height:(m.height/p.inches[1]*100)+'%',left:(m.x*100)+'%',top:(m.y*100)+'%',transform:'translate(-50%,-50%) rotate('+m.rotation+'deg)'});
 }
}
let applying=false;
for(const side of sides){form.elements[side].addEventListener('change',()=>{if(!applying)clearSide(side);applyPreview()});form.elements[side+'Artwork'].addEventListener('change',()=>{if(!applying)clearSide(side);applyPreview()});form.querySelector('[data-artwork-slot="'+side+'"] [data-remove-artwork]')?.addEventListener('click',()=>{clearSide(side);applyPreview()})}
form.elements.product.addEventListener('change',()=>{if(!applying)hidden.value='{}';applyPreview()});
form.addEventListener('oct:colorchange',()=>{if(!applying){const d=parse();for(const side of sides)if(d[side]&&d[side].color!==color())clearSide(side)}applyPreview()});
form.addEventListener('oct:restore-design',()=>applyPreview());
form.addEventListener('oct:artwork-state',()=>applyPreview());
form.addEventListener('reset',()=>queueMicrotask(()=>{hidden.value='{}';applyPreview();status.textContent=''}));
const readImage=src=>new Promise((resolve,reject)=>{const i=new Image();const timer=setTimeout(()=>reject(Error('Image timeout')),8000);i.onload=()=>{clearTimeout(timer);resolve(i)};i.onerror=()=>{clearTimeout(timer);reject(Error('Image unavailable'))};i.src=src});
async function decodeFile(f){const url=URL.createObjectURL(f);try{return await readImage(url)}finally{URL.revokeObjectURL(url)}}
function areaOf(side,p,photo,canvas){
 if(!p?.inches||!photo)return null;
 const probe=document.createElement('div');window.octQuotePositions.apply(probe,p,product(),side);
 const s=k=>parseFloat(probe.style.getPropertyValue(k))/100;
 const factor=Math.min((canvas.width-40)/photo.naturalWidth,(canvas.height-40)/photo.naturalHeight),w=photo.naturalWidth*factor,h=photo.naturalHeight*factor,left=(canvas.width-w)/2,top=(canvas.height-h)/2;
 const z=side==='back'?1.22:1,aw=w*s('--print-w')*z,ah=w*s('--print-h')*z;
 return {left,top,w,h,x:left+w*s('--print-x')-aw/2,y:top+h*s('--print-y')-ah/2,aw,ah};
}
function geometry(p,img,state){
 const [W,H]=p.inches,ratio=img.naturalWidth/img.naturalHeight,angle=state.rotation*Math.PI/180,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
 const baseW=Math.min(W/(c+s/ratio),H/(s+c/ratio)),w=baseW*state.scale/100,h=w/ratio;
 const bw=w*c+h*s,bh=w*s+h*c, fx=bw/(2*W),fy=bh/(2*H);
 state.x=clamp(state.x,fx,1-fx);state.y=clamp(state.y,fy,1-fy);
 return {w,h,bw,bh,dpi:Math.floor(Math.min(img.naturalWidth/w,img.naturalHeight/h))};
}
function draw(canvas,side,p,photo,img,state,guide){
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
 if(!photo)return null;
 const scale=Math.min((canvas.width-40)/photo.naturalWidth,(canvas.height-40)/photo.naturalHeight),w=photo.naturalWidth*scale,h=photo.naturalHeight*scale;ctx.drawImage(photo,(canvas.width-w)/2,(canvas.height-h)/2,w,h);
 const a=areaOf(side,p,photo,canvas);if(!a)return null;
 if(img&&state){const g=geometry(p,img,state);ctx.save();ctx.beginPath();ctx.rect(a.x,a.y,a.aw,a.ah);ctx.clip();ctx.translate(a.x+state.x*a.aw,a.y+state.y*a.ah);ctx.rotate(state.rotation*Math.PI/180);const iw=a.aw*g.w/p.inches[0],ih=a.ah*g.h/p.inches[1];ctx.drawImage(img,-iw/2,-ih/2,iw,ih);ctx.restore()}
 if(img&&!state){
  const width=p.double?a.aw*.4:a.aw;
  const factor=Math.min(width/img.naturalWidth,a.ah/img.naturalHeight);
  const w=img.naturalWidth*factor,h=img.naturalHeight*factor;
  for(const left of p.double?[a.x,a.x+a.aw-width]:[a.x]){
   ctx.drawImage(img,left+(width-w)/2,a.y+(a.ah-h)/2,w,h);
  }
 }
 if(guide){ctx.save();ctx.strokeStyle='#08a8de';ctx.lineWidth=2;ctx.setLineDash([8,5]);ctx.strokeRect(a.x,a.y,a.aw,a.ah);ctx.restore()}
 return a;
}
const fresh=()=>({x:.5,y:.5,scale:100,rotation:0});
function open(){
 if(!product()||!color()||window.octQuotePositions.isCap(product())||!sides.some(s=>!imgFor(s).hidden&&imgFor(s).src)){status.textContent=t.choose;return}
 const prior=parse(),work={};for(const s of sides){const m=prior[s];work[s]={...fresh(),...(validMeta(m,s)?{x:m.x,y:m.y,scale:m.scale,rotation:m.rotation}:{}),pos:form.elements[s].value,file:fileFor(s),img:null,photo:null,history:[],loading:false};}
 let active='front',changed=false,closed=false,drag=null,pending=0;
 const dialog=document.createElement('dialog');dialog.className='oct-design-dialog';dialog.setAttribute('aria-labelledby','oct-design-title');dialog.setAttribute('translate','no');
 dialog.innerHTML='<div class="oct-design-shell"><header class="oct-design-head"><div><span class="oct-design-brand">ORLANDO CUSTOM TEES</span><h2 id="oct-design-title"></h2><p data-sub></p></div><div class="oct-design-product"><strong data-product></strong><span data-color></span></div><button type="button" data-close class="oct-design-secondary"></button></header><div class="oct-design-body"><aside class="oct-design-tools"><div class="oct-design-tabs"><button data-side="front" type="button"></button><button data-side="back" type="button"></button></div><label data-place-label></label><select data-position></select><label data-upload-label></label><input type="file" data-upload accept="image/png,image/jpeg,.png,.jpg,.jpeg"><small data-filename></small><button type="button" class="oct-design-secondary" data-remove></button><div data-ranges></div><div class="oct-design-tools-actions"><button type="button" data-center></button><button type="button" data-reset></button><button type="button" data-undo></button></div></aside><main class="oct-design-stage"><div class="oct-design-canvas-wrap"><canvas width="680" height="680" aria-label="Garment artwork preview"></canvas></div><p data-drag></p><p data-message role="status"></p></main><aside class="oct-design-inspector"><h3 data-area-label></h3><strong data-area>—</strong><h3 data-actual-label></h3><strong data-actual>—</strong><h3 data-quality-label></h3><strong data-quality>—</strong><p data-quality-msg></p><p data-note></p></aside></div><footer class="oct-design-footer"><span data-amount></span><button type="button" class="oct-design-primary" data-save></button></footer></div>';
 document.body.append(dialog);const $=q=>dialog.querySelector(q),put=(q,v)=>$(q).textContent=v;
 for(const [q,v] of [['#oct-design-title',t.title],['[data-sub]',t.sub],['[data-product]',product()],['[data-color]',color()],['[data-close]',t.close],['[data-save]',t.save],['[data-side=front]',t.front],['[data-side=back]',t.back],['[data-place-label]',t.place],['[data-upload-label]',t.upload],['[data-remove]',t.remove],['[data-center]',t.center],['[data-reset]',t.reset],['[data-undo]',t.undo],['[data-area-label]',t.area],['[data-actual-label]',t.actual],['[data-quality-label]',t.quality],['[data-note]',t.note],['[data-drag]',t.drag],['[data-amount]',t.amount]])put(q,v);
 const canvas=$('canvas'),sel=$('[data-position]'),upload=$('[data-upload]'),ranges=$('[data-ranges]');
 const rangeInfo=[['scale',t.scale,10,100,1],['rotation',t.rotate,-180,180,1],['x',t.x,0,100,1],['y',t.y,0,100,1]];
 for(const [key,label,min,max,step] of rangeInfo){const l=document.createElement('label');l.textContent=label;const output=document.createElement('output');output.dataset.out=key;l.append(output);const input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.step=step;input.dataset.range=key;l.append(input);ranges.append(l)}
 const msg=v=>put('[data-message]',v);
 const get=()=>work[active];
 function snapshot(w){return {x:w.x,y:w.y,scale:w.scale,rotation:w.rotation,pos:w.pos}}
 function remember(){const w=get();w.history.push(snapshot(w));if(w.history.length>30)w.history.shift();changed=true}
 function refresh(){
  if(closed)return;const w=get(),p=position(active,w.pos),valid=supported(p);
  draw(canvas,active,p,w.photo,w.img,w,true);
  for(const s of sides){const button=$('[data-side='+s+']');button.setAttribute('aria-pressed',String(s===active));button.classList.toggle('active',s===active)}
  put('[data-filename]',w.file?.name||'—');
  put('[data-area]',valid?p.inches.join(' × ')+' in':'—');
  let g=valid&&w.img?geometry(p,w.img,w):null;
  put('[data-actual]',g?g.w.toFixed(2)+' × '+g.h.toFixed(2)+' in':'—');put('[data-quality]',g?g.dpi+' '+t.dpi:'—');
  put('[data-quality-msg]',g?(g.dpi>=300?t.good:g.dpi>=150?t.fair:t.low):'');$('[data-quality-msg]').dataset.level=g?(g.dpi>=300?'good':g.dpi>=150?'fair':'low'):'';
  for(const [key] of rangeInfo){const v=key==='x'||key==='y'?Math.round(w[key]*100):w[key];$('[data-range='+key+']').value=v;put('[data-out='+key+']',v+(key==='rotation'?'°':'%'));$('[data-range='+key+']').disabled=!g}
  upload.disabled=!valid;for(const k of ['center','reset'])$('[data-'+k+']').disabled=!g;$('[data-undo]').disabled=!w.history.length;$('[data-remove]').disabled=!w.file;$('[data-save]').disabled=pending>0;
  msg(!w.photo?t.noPhoto:w.pos==='None'?t.none:!valid?t.manual:w.file&&/\.pdf$/i.test(w.file.name)?t.pdf:w.loading?t.loading:!w.img?t.none:'');
 }
 function fillOptions(){
  sel.replaceChildren();for(const op of form.elements[active].options){if(!op.disabled){const opt=new Option(op.textContent,op.value);sel.add(opt)}}sel.value=get().pos;upload.value='';refresh();
 }
 function changeSide(s){active=s;fillOptions()}
 for(const s of sides)$('[data-side='+s+']').onclick=()=>changeSide(s);
 sel.onchange=()=>{remember();Object.assign(get(),fresh(),{pos:sel.value});refresh()};
 async function loadArt(s,f,version){const w=work[s];if(!f||/\.pdf$/i.test(f.name))return;w.loading=true;pending++;refresh();try{const img=await decodeFile(f);if(!closed&&w.file===f&&w.version===version){w.img=img}}catch{if(w.file===f)msg(t.invalid)}finally{w.loading=false;pending--;refresh()}}
 upload.onchange=async()=>{const f=upload.files[0],w=get(),s=active;if(!f)return;if(!/\.(png|jpe?g)$/i.test(f.name)||!['image/png','image/jpeg'].includes(f.type)){msg(t.invalid);return}
  if(f.size+(work[s==='front'?'back':'front'].pos==='None'?0:work[s==='front'?'back':'front'].file?.size||0)>MAX){msg(t.limit);return}
  pending++;refresh();try{const img=await decodeFile(f);if(closed)return;w.version=(w.version||0)+1;w.file=f;w.img=img;w.history=[];Object.assign(w,fresh());changed=true;refresh()}catch{msg(t.invalid)}finally{pending--;refresh()}
 };
 $('[data-remove]').onclick=()=>{const w=get();w.version=(w.version||0)+1;w.file=null;w.img=null;w.history=[];Object.assign(w,fresh());upload.value='';changed=true;refresh()};
 for(const [key] of rangeInfo){const input=$('[data-range='+key+']');input.onpointerdown=remember;input.onkeydown=e=>{if(e.key.startsWith('Arrow')||e.key==='Home'||e.key==='End')remember()};input.oninput=()=>{changed=true;get()[key]=Number(input.value)/(key==='x'||key==='y'?100:1);refresh()}}
 $('[data-center]').onclick=()=>{remember();Object.assign(get(),{x:.5,y:.5});refresh()};$('[data-reset]').onclick=()=>{remember();Object.assign(get(),fresh());refresh()};$('[data-undo]').onclick=()=>{const w=get(),p=w.history.pop();if(p){Object.assign(w,p);sel.value=w.pos;refresh()}};
 function pointer(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}}
 canvas.onpointerdown=e=>{const w=get(),p=position(active,w.pos),a=areaOf(active,p,w.photo,canvas);if(!a||!w.img)return;const pos=pointer(e),g=geometry(p,w.img,w),cx=a.x+w.x*a.aw,cy=a.y+w.y*a.ah;if(Math.abs(pos.x-cx)>a.aw*g.bw/p.inches[0]/2+12||Math.abs(pos.y-cy)>a.ah*g.bh/p.inches[1]/2+12)return;remember();drag={s:active,a,dx:pos.x-cx,dy:pos.y-cy};canvas.setPointerCapture(e.pointerId);e.preventDefault()};
 canvas.onpointermove=e=>{if(!drag||drag.s!==active)return;const pos=pointer(e),w=get(),a=drag.a;w.x=(pos.x-drag.dx-a.x)/a.aw;w.y=(pos.y-drag.dy-a.y)/a.ah;refresh()};
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};
 function close(){closed=true;dialog.close()}
 $('[data-close]').onclick=()=>{if(!changed||confirm(t.cancelConfirm))close()};
 dialog.addEventListener('cancel',e=>{e.preventDefault();$('[data-close]').click()});dialog.addEventListener('close',()=>dialog.remove());
 $('[data-save]').onclick=()=>{
  if(pending){msg(t.wait);return}
  if(sides.reduce((n,s)=>n+(work[s].pos==='None'?0:work[s].file?.size||0),0)>MAX){msg(t.limit);return}
  try{
   const transfers={};for(const s of sides){const dt=new DataTransfer();if(work[s].file&&work[s].pos!=='None')dt.items.add(work[s].file);transfers[s]=dt}
   const d={};for(const s of sides){const w=work[s],p=position(s,w.pos);if(supported(p)&&w.img&&w.photo){const g=geometry(p,w.img,w);d[s]={product:product(),color:color(),position:p.name,x:rnd(w.x),y:rnd(w.y),scale:rnd(w.scale),rotation:rnd(w.rotation),width:rnd(g.w),height:rnd(g.h),dpi:g.dpi}}}
   applying=true;for(const s of sides){form.elements[s].value=work[s].pos;form.elements[s].dispatchEvent(new Event('change',{bubbles:true}));form.elements[s+'Artwork'].files=transfers[s].files;form.elements[s+'Artwork'].dispatchEvent(new Event('change',{bubbles:true}))}
   hidden.value=JSON.stringify(d);applyPreview();status.textContent=t.saved;close();
  }catch{msg(t.unsupported)}finally{applying=false}
 };
 dialog.showModal();fillOptions();
 for(const s of sides){const w=work[s],photo=imgFor(s);if(!photo.hidden&&photo.src){pending++;readImage(photo.src).then(i=>{w.photo=i}).catch(()=>{}).finally(()=>{pending--;refresh()})}if(w.file)loadArt(s,w.file,w.version)}
 refresh();
}
launch.onclick=open;
window.octDesignStudio={async prepare(data){
 const saved=parse(),clean={},snapshot=[];
 for(const side of sides){
  const metadata=validMeta(saved[side],side)?saved[side]:null;
  if(metadata)clean[side]=metadata;
  const file=data.get(side+'Artwork'),garment=imgFor(side);
  const printPosition=position(side,data.get(side));
  if((metadata||data.has('checkout_method'))&&printPosition?.inches&&file?.size&&
    ['image/png','image/jpeg'].includes(file.type)&&!garment.hidden&&garment.src){
   snapshot.push({side,metadata,printPosition,source:garment.src,file});
  }
 }
 data.set('design_studio',JSON.stringify(clean));
 await Promise.all(snapshot.map(async ({side,metadata,printPosition,source,file})=>{
  try {
   const [photo,art]=await Promise.all([readImage(source),decodeFile(file)]);
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=640;
   draw(canvas,side,printPosition,photo,art,metadata?{...metadata}:null,false);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.85));
   if(blob?.size&&blob.size<=1024*1024)data.set(side+'Mockup',blob,side+'-customer-preview.jpg');
  } catch {
   // Keep the original artwork and print placement if a preview cannot be rendered.
  }
 }));
}};
})();
