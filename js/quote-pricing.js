(() => {
  'use strict';
  const form=document.querySelector('[data-quote-form]');
  const box=document.getElementById('oct-public-pricing');
  if(!form||!box)return;
  const lang=(location.pathname.match(/^\/(pt|es)(?:\/|$)/)?.[1]||new URLSearchParams(location.search).get('lang')||document.documentElement.lang||'en').slice(0,2);
const OCTProduction=(()=>{
  const FEES=Object.freeze({1:50,2:45,3:35,4:25,5:20});
  const DAY=86400000;
  const iso=d=>d.toISOString().slice(0,10);
  const asDate=s=>{if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const d=new Date(s+"T12:00:00Z");return Number.isFinite(d.getTime())&&iso(d)===s?d:null;};
  const today=(now=new Date())=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now).filter(p=>["year","month","day"].includes(p.type)).reduce((o,p)=>(o[p.type]=p.value,o),{});
  const localDate=(now=new Date())=>{const p=today(now);return p.year+"-"+p.month+"-"+p.day};
  const date=(y,m,d)=>new Date(Date.UTC(y,m-1,d,12));
  const nth=(y,m,weekday,n)=>{const first=date(y,m,1);return date(y,m,1+(weekday-first.getUTCDay()+7)%7+(n-1)*7)};
  const last=(y,m,weekday)=>{const end=date(y,m+1,0);return new Date(end.getTime()-((end.getUTCDay()-weekday+7)%7)*DAY)};
  const holidayCache=new Map();
  function holidays(y){
    if(holidayCache.has(y))return holidayCache.get(y);
    const set=new Set();
    // Holiday dates and observed federal days; include adjacent year's observed New Year.
    for(const yr of [y-1,y,y+1]){
      for(const [m,d] of [[1,1],[6,19],[7,4],[11,11],[12,25]]){
        const x=date(yr,m,d);set.add(iso(x));
        if(x.getUTCDay()===0)set.add(iso(new Date(x.getTime()+DAY)));
        if(x.getUTCDay()===6)set.add(iso(new Date(x.getTime()-DAY)));
      }
      for(const d of [nth(yr,1,1,3),nth(yr,2,1,3),last(yr,5,1),nth(yr,9,1,1),nth(yr,10,1,2),nth(yr,11,4,4)])set.add(iso(d));
    }
    holidayCache.set(y,set);return set;
  }
  function isWork(s){const d=asDate(s);return !!d&&d.getUTCDay()!==0&&!holidays(d.getUTCFullYear()).has(s)}
  function addWork(start,n){const d=asDate(start);if(!d||!Number.isInteger(n)||n<0||n>60)return null;let left=n,at=d;while(left){at=new Date(at.getTime()+DAY);if(isWork(iso(at)))left--;}return iso(at)}
  function rushDays(start,end){for(let i=1;i<=5;i++)if(addWork(start,i)===end)return i;return null}
  function plan(qty,mode,wanted,start=localDate()){
    if(!Number.isInteger(qty)||qty<12)return {error:"QUANTITY"};
    if(qty>100)return {mode:"manual",date:null,days:null,fee:0};
    if(mode==="rush"){const days=rushDays(start,wanted);return days?{mode:"rush",date:wanted,days,fee:FEES[days]}:{error:"INVALID_RUSH_DATE"}}
    if(mode!=="standard")return {error:"INVALID_MODE"};
    return {mode:"standard",date:addWork(start,10),days:10,fee:0};
  }
  return {FEES,localDate,isWork,addWork,rushDays,plan};
})();
  const dictionary={
    en:{title:'Instant price estimate',sub:'Your estimate updates automatically as you choose your garment, printing and sizes.',button:'Retry price estimate',loading:'Checking availability and calculating your price…',unit:'Estimated price per piece',total:'Estimated subtotal',pieces:'pieces',note:'Sales tax (6.5% reference) and shipping are estimates, confirmed for your destination in the final quote. No payment is collected here.',select:'Choose a supported garment and its color first.',qty:'Enter a total of 12–500 pieces for an instant estimate.',print:'Choose at least one print location.',manual:'This configuration needs a personalized estimate. You can still send your request below.',stock:'This color or size combination could not be confirmed. Please choose another option or send your request for a personalized estimate.',retry:'The pricing service is temporarily busy. Please try again in a moment or send your request.',changed:'Updating your estimate…',ready:'Your preliminary estimate is ready.',contact:'No login required · No payment required'},
    pt:{title:'Estimativa de preço instantânea',sub:'Seu preço é atualizado automaticamente conforme você escolhe a peça, estampas e tamanhos.',button:'Tentar calcular novamente',loading:'Verificando disponibilidade e calculando seu preço…',unit:'Preço estimado por peça',total:'Subtotal estimado',pieces:'peças',note:'Imposto (referência de 6,5%) e frete estimados; confirmados conforme o destino no orçamento final. Nenhum pagamento nesta etapa.',select:'Escolha primeiro um modelo compatível e sua cor.',qty:'Informe de 12 a 500 peças para uma estimativa instantânea.',print:'Escolha pelo menos uma posição de estampa.',manual:'Esta configuração precisa de um orçamento personalizado. Você ainda pode enviar sua solicitação abaixo.',stock:'Não foi possível confirmar essa combinação de cor ou tamanho. Escolha outra opção ou solicite um orçamento personalizado.',retry:'A calculadora está temporariamente ocupada. Tente novamente em instantes ou envie sua solicitação.',changed:'Atualizando sua estimativa…',ready:'Sua estimativa está pronta.',contact:'Sem cadastro · Sem pagamento'},
    es:{title:'Estimación de precio instantánea',sub:'Tu precio se actualiza automáticamente al elegir la prenda, estampados y tallas.',button:'Reintentar estimación',loading:'Comprobando disponibilidad y calculando tu precio…',unit:'Precio estimado por prenda',total:'Subtotal estimado',pieces:'prendas',note:'Impuestos (referencia del 6,5%) y envío estimados; se confirman según destino en la cotización final. No se cobra ningún pago aquí.',select:'Primero selecciona una prenda compatible y su color.',qty:'Introduce un total de 12 a 500 prendas para una estimación instantánea.',print:'Selecciona al menos una posición de impresión.',manual:'Esta configuración requiere una cotización personalizada. Puedes enviar tu solicitud abajo.',stock:'No se pudo confirmar esta combinación de color o talla. Elige otra opción o solicita una cotización personalizada.',retry:'La calculadora está temporalmente ocupada. Inténtalo de nuevo o envía tu solicitud.',changed:'Actualizando tu estimación…',ready:'Tu estimación está lista.',contact:'Sin registro · Sin pago'}
  };
  const t=dictionary[lang]||dictionary.en;
  const productionText={
    en:{heading:'Estimated production completion',standard:'Standard · 10 working days',manual:'For orders over 100 pieces, our team will contact you to confirm the production deadline.',rush:'⚡ Need it sooner? Rush production',cancel:'Use standard production',date:'Choose your requested completion date',placeholder:'Select a date',business:'working day(s)',fee:'Rush fee (per order)',total:'Estimated total',summary:'Production',pending:'Select a rush date',confirm:'Special colors and models are subject to garment availability. Production completion is separate from shipping transit.',working:'Monday–Saturday, excluding Sundays and federal holidays.',upTo:'Rush production is available for up to 100 pieces.',standardShort:'Standard',rushShort:'Rush',agent:'Team will confirm',free:'No extra fee'},
    pt:{heading:'Previsão de conclusão da produção',standard:'Padrão · 10 dias úteis',manual:'Para pedidos acima de 100 peças, nossa equipe entrará em contato para confirmar o prazo de produção.',rush:'⚡ Precisa mais rápido? Rush Fee',cancel:'Usar produção padrão',date:'Escolha a data de conclusão desejada',placeholder:'Selecione uma data',business:'dia(s) útil(eis)',fee:'Rush Fee (por pedido)',total:'Total estimado',summary:'Produção',pending:'Escolha a data de urgência',confirm:'Modelos e cores especiais estão sujeitos à disponibilidade. A data de produção não inclui o prazo da transportadora.',working:'Segunda a sábado, exceto domingos e feriados federais.',upTo:'Rush Fee disponível para pedidos de até 100 peças.',standardShort:'Padrão',rushShort:'Rush',agent:'Equipe confirmará',free:'Sem taxa adicional'},
    es:{heading:'Fecha estimada de finalización de producción',standard:'Estándar · 10 días hábiles',manual:'Para pedidos de más de 100 prendas, nuestro equipo se comunicará contigo para confirmar el plazo de producción.',rush:'⚡ ¿Lo necesitas antes? Producción urgente',cancel:'Usar producción estándar',date:'Elige la fecha de finalización deseada',placeholder:'Selecciona una fecha',business:'día(s) hábil(es)',fee:'Cargo urgente (por pedido)',total:'Total estimado',summary:'Producción',pending:'Selecciona la fecha urgente',confirm:'Los modelos y colores especiales están sujetos a disponibilidad. La fecha de producción no incluye el plazo de transporte.',working:'Lunes a sábado, excepto domingos y festivos federales.',upTo:'Servicio urgente disponible para pedidos de hasta 100 prendas.',standardShort:'Estándar',rushShort:'Urgente',agent:'El equipo confirmará',free:'Sin cargo adicional'}
  }[lang]||{};
  const styles={'Gildan 64000 Softstyle':'64000','Next Level 6210 CVC':'6210','Team 365 TT11 Performance':'TT11','Team 365 TT11L Long Sleeve':'TT11L','Team 365 TT21 Polo':'TT21'};
  const sizes=['XS','S','M','L','XL','2XL','3XL','4XL','5XL','6XL'];
  const currency=new Intl.NumberFormat(lang==='pt'?'pt-BR':lang==='es'?'es-US':'en-US',{style:'currency',currency:'USD'});
  box.setAttribute('translate','no');
  box.innerHTML='<div id="oct-production-summary" class="oct-production-summary"><small></small><strong></strong></div><div id="oct-rush-summary-fee" class="oct-production-summary" hidden><small></small><strong></strong></div><button id="oct-price-calculate" type="button" class="btn btn-outline btn-sm" hidden></button><div id="oct-price-message" role="status" aria-live="polite"></div><div class="oct-price-result" hidden><div><small class="oct-price-unit-label"></small><strong id="oct-price-unit"></strong></div><div><small class="oct-price-total-label"></small><strong id="oct-price-total"></strong><span id="oct-price-quantity"></span></div><div id="oct-rush-row" hidden><small id="oct-rush-label"></small><strong id="oct-rush-fee"></strong></div><div id="oct-art-fee-row" hidden><small id="oct-art-fee-label"></small><strong id="oct-art-fee"></strong></div><div id="oct-tax-row" hidden><small id="oct-tax-label"></small><strong id="oct-tax-amount"></strong></div><div id="oct-shipping-row" hidden><small id="oct-shipping-label"></small><strong id="oct-shipping-amount"></strong></div><div id="oct-rush-total-row" hidden><small id="oct-rush-total-label"></small><strong id="oct-rush-total"></strong></div></div><div id="oct-shipping-status" class="oct-shipping-status" hidden><p role="status" aria-live="polite"></p><button type="button" class="oct-shipping-retry" hidden></button></div><div id="oct-volume-offer" class="oct-volume-offer" hidden><p id="oct-volume-suggestion" hidden></p><button type="button" class="oct-volume-open"></button></div><p class="oct-price-note"></p><p class="oct-price-contact"></p>';
  const set=(selector,value)=>box.querySelector(selector).textContent=value;
  set('#oct-price-calculate',t.button);
  set('.oct-price-unit-label',t.unit);set('.oct-price-total-label',t.total);
  set('.oct-price-note',t.note);set('.oct-price-contact',t.contact);
  const button=box.querySelector('#oct-price-calculate'),msg=box.querySelector('#oct-price-message'),result=box.querySelector('.oct-price-result');
  const pt=productionText.heading?productionText:productionTextFallback();
  function productionTextFallback(){return {heading:'Estimated production completion',standard:'Standard · 10 working days',manual:'Our team will confirm lead time for orders over 100 pieces.',rush:'⚡ Rush production',cancel:'Use standard production',date:'Choose completion date',placeholder:'Select a date',business:'working day(s)',fee:'Rush fee (per order)',total:'Estimated total',summary:'Production',pending:'Select a date',confirm:'Availability subject to confirmation. Shipping transit is separate.',working:'Monday–Saturday, excluding Sundays and federal holidays.',upTo:'Up to 100 pieces.',standardShort:'Standard',rushShort:'Rush',agent:'Team will confirm',free:'No extra fee'}}
  const productionBox=document.getElementById('oct-production'),controls=document.getElementById('oct-production-controls');
  const dateField=form.elements.need_by,modeField=form.elements.production_mode;
  const dateFormat=new Intl.DateTimeFormat(lang==='pt'?'pt-BR':lang==='es'?'es-US':'en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  const showDate=s=>s?dateFormat.format(new Date(s+'T12:00:00Z')):'';
  let rushOn=false,rushChoice='',productionPlan=null,baseEstimate=null,calendarStart='',checkoutTax=null;
  const shippingText={
    en:{label:'USPS Ground Advantage',total:'Estimated total',zip:'Enter your ZIP Code to estimate shipping.',choose:'Choose your garment, color and at least 12 pieces to estimate shipping.',manual:'Shipping will be confirmed by our team for this order.',loading:'Checking USPS shipping rates…',retry:'Retry shipping estimate',unavailable:'Shipping estimate unavailable. Our team will confirm it in your quote.',details:'Estimated postage; final packed weight and dimensions may change. Shipping transit is separate from production.',packages:'package(s)'},
    pt:{label:'Frete USPS Ground Advantage',total:'Total estimado',zip:'Informe seu ZIP Code para calcular o frete.',choose:'Escolha o modelo, a cor e pelo menos 12 peças para calcular o frete.',manual:'Nossa equipe confirmará o frete deste pedido.',loading:'Consultando tarifas da USPS…',retry:'Tentar calcular frete novamente',unavailable:'Não foi possível estimar o frete. Nossa equipe confirmará no orçamento.',details:'Frete estimado; o peso e as dimensões finais podem alterar o valor. Transporte após a produção.',packages:'volume(s)'},
    es:{label:'Envío USPS Ground Advantage',total:'Total estimado',zip:'Ingresa tu código postal para estimar el envío.',choose:'Elige la prenda, color y al menos 12 unidades para estimar el envío.',manual:'Nuestro equipo confirmará el envío de este pedido.',loading:'Consultando tarifas de USPS…',retry:'Reintentar estimación de envío',unavailable:'No se pudo estimar el envío. Nuestro equipo lo confirmará en la cotización.',details:'Envío estimado; el peso y las dimensiones finales pueden cambiar el precio. Transporte después de producción.',packages:'paquete(s)'}
  }[lang]||null;
  const st=shippingText||{label:'USPS Ground Advantage',total:'Estimated total',zip:'Enter your ZIP Code.',choose:'Select your garment and quantity.',manual:'Our team will confirm shipping.',loading:'Checking USPS rates…',retry:'Retry shipping',unavailable:'Shipping estimate unavailable.',details:'Estimated postage; final packaging may change the rate.',packages:'package(s)'};
  const shipStatus=box.querySelector('#oct-shipping-status'),shipRetry=shipStatus.querySelector('button');
  let shipEstimate=null,shipKey='',shipRevision=0,shipTimer=null,shipController=null;
  const shippingSelected=()=>form.elements.delivery?.value==='shipping';
  set('#oct-shipping-label',st.label);shipRetry.textContent=st.retry;
  function shippingMessage(message,retry=false){shipStatus.hidden=!shippingSelected();shipStatus.querySelector('p').textContent=message;shipRetry.hidden=!retry;}

  if(controls){
    controls.innerHTML='<h3 class="oct-production-title"></h3><div class="oct-production-current"><strong></strong><span></span></div><button type="button" class="btn btn-outline btn-sm oct-rush-toggle" aria-pressed="false"></button><div class="oct-rush-dates" hidden><label for="oct-rush-date"></label><select id="oct-rush-date" disabled></select><small class="oct-production-fee"></small></div><p class="oct-production-calendar-note"></p><p class="oct-production-stock-note"></p>';
    controls.querySelector('.oct-production-title').textContent=pt.heading;
    controls.querySelector('label[for="oct-rush-date"]').textContent=pt.date;
    controls.querySelector('.oct-production-calendar-note').textContent=pt.working;
    controls.querySelector('.oct-production-stock-note').textContent=pt.confirm;
    controls.querySelector('.oct-rush-toggle').addEventListener('click',()=>{rushOn=!rushOn;rushChoice='';updateProduction();});
    controls.querySelector('#oct-rush-date').addEventListener('change',e=>{rushChoice=e.target.value;updateProduction();});
  }
  set('#oct-rush-label',pt.fee);set('#oct-rush-total-label',pt.total);
  const summary=box.querySelector('#oct-production-summary');
  summary.querySelector('small').textContent=pt.summary;
  const fallbackFee=box.querySelector('#oct-rush-summary-fee');fallbackFee.querySelector('small').textContent=pt.fee;
  function currentQty(){return [...form.querySelectorAll('input[name^="size-"]')].reduce((n,f)=>n+(!f.disabled?Number(f.value||0):0),0)}
  function renderTotals(){
    const rush=productionPlan?.mode==='rush'&&productionPlan.fee>0;
    fallbackFee.hidden=!rush||!!baseEstimate;if(rush)fallbackFee.querySelector('strong').textContent=currency.format(productionPlan.fee);
    box.querySelector('#oct-rush-row').hidden=!rush;
    if(rush)set('#oct-rush-fee',currency.format(productionPlan.fee));
    const ship=shippingSelected(),quoted=ship&&!!shipEstimate;
    box.querySelector('#oct-shipping-row').hidden=!ship;
    set('#oct-shipping-amount',quoted?currency.format(shipEstimate.amount):'—');
    const art=form.elements.artwork_option?.value==='create'?25:0;
    const subtotal=baseEstimate?Math.round((baseEstimate.subtotal+(rush?productionPlan.fee:0)+art)*100)/100:0;
    const tax=checkoutTax===null?null:Math.round(subtotal*checkoutTax)/100;
    box.querySelector('#oct-art-fee-row').hidden=!art;set('#oct-art-fee-label',lang==='pt'?'Criação de arte':lang==='es'?'Diseño personalizado':'Custom artwork');set('#oct-art-fee',currency.format(art));
    box.querySelector('#oct-tax-row').hidden=!baseEstimate||tax===null;set('#oct-tax-label',lang==='pt'?'Imposto sobre vendas':lang==='es'?'Impuesto de venta':'Sales tax');set('#oct-tax-amount',tax===null?'—':currency.format(tax));
    const combined=!!baseEstimate&&tax!==null&&(!ship||quoted)&&productionPlan?.error!=='INVALID_RUSH_DATE';
    box.querySelector('#oct-rush-total-row').hidden=!combined;
    set('#oct-rush-total-label',st.total);
    const shipping=ship?(quoted?shipEstimate.amount:null):0;
    const total=combined?Math.round((subtotal+tax+shipping)*100)/100:null;
    if(combined)set('#oct-rush-total',currency.format(total));
    form.dispatchEvent(new CustomEvent('oct:checkout-pricing',{detail:{
      apparel:baseEstimate?.subtotal??null,subtotal:baseEstimate?subtotal:null,tax,shipping,total,
      rushFee:rush?productionPlan.fee:0,production:productionPlan,quantity:currentQty()
    }}));
  }
  function updateProduction(){
    if(!controls||!dateField||!modeField)return;
    const qty=currentQty(),start=OCTProduction.localDate(),large=qty>100;
    if(large){rushOn=false;rushChoice='';}
    const select=controls.querySelector('#oct-rush-date'),toggle=controls.querySelector('.oct-rush-toggle'),dateWrap=controls.querySelector('.oct-rush-dates');
    if(calendarStart!==start){
      calendarStart=start;
      select.replaceChildren(new Option(pt.placeholder,''));
      for(let days=1;days<=5;days++){const day=OCTProduction.addWork(start,days);select.add(new Option(showDate(day)+' · '+days+' '+pt.business+' · '+currency.format(OCTProduction.FEES[days]),day));}
      if(![...select.options].some(x=>x.value===rushChoice))rushChoice='';
    }
    select.value=rushChoice;toggle.hidden=large;toggle.textContent=rushOn?pt.cancel:pt.rush;toggle.setAttribute('aria-pressed',rushOn?'true':'false');
    dateWrap.hidden=!rushOn;select.disabled=!rushOn;select.required=rushOn;
    productionPlan=large?OCTProduction.plan(101,'standard','',start):rushOn?OCTProduction.plan(Math.max(12,Math.round(qty||0)),'rush',rushChoice,start):OCTProduction.plan(Math.max(12,Math.round(qty||0)),'standard','',start);
    modeField.value=large?'manual':rushOn?'rush':'standard';
    dateField.value=productionPlan.date||'';
    const current=controls.querySelector('.oct-production-current');
    current.querySelector('strong').textContent=large?pt.manual:rushOn?(productionPlan.date?showDate(productionPlan.date):pt.pending):showDate(productionPlan.date);
    current.querySelector('span').textContent=large?'':rushOn?(productionPlan.days?productionPlan.days+' '+pt.business:''):pt.standard+' · '+pt.free;
    controls.querySelector('.oct-production-fee').textContent=rushOn&&productionPlan.fee?pt.fee+': '+currency.format(productionPlan.fee):'';
    summary.querySelector('strong').textContent=large?pt.agent:rushOn?(productionPlan.date?pt.rushShort+' · '+showDate(productionPlan.date):pt.pending):pt.standardShort+' · '+showDate(productionPlan.date);
    renderTotals();
  }
  const volumeWords={
    en:{title:'Compare prices by quantity',open:'View quantity options',pieces:'pieces',each:'per piece',save:'Save',suggest:'Increase your order to',for:'for',qty:'Quantity / size mix',unit:'Unit price',total:'Subtotal',economy:'Savings per piece',current:'Current order',loading:'Checking prices and stock…',none:'No lower-price options are currently available.',note:'These are estimates using roughly the same size proportions. Your order and sizes are not changed automatically. Taxes, shipping and Rush fees are separate; our team confirms lead times over 100 pieces.',close:'Close'},
    pt:{title:'Compare preços por quantidade',open:'Ver opções por quantidade',pieces:'peças',each:'por peça',save:'Economize',suggest:'Aumente seu pedido para',for:'por',qty:'Quantidade / tamanhos',unit:'Preço unitário',total:'Subtotal',economy:'Economia por peça',current:'Pedido atual',loading:'Consultando preços e estoque…',none:'Não há opções com preço unitário menor disponíveis no momento.',note:'Simulação mantendo aproximadamente a proporção dos tamanhos. Seu pedido e tamanhos não são alterados automaticamente. Impostos, frete e Rush Fee são separados; acima de 100 peças, a equipe confirma o prazo.',close:'Fechar'},
    es:{title:'Compara precios por cantidad',open:'Ver opciones por cantidad',pieces:'prendas',each:'por prenda',save:'Ahorra',suggest:'Aumenta tu pedido a',for:'por',qty:'Cantidad / tallas',unit:'Precio unitario',total:'Subtotal',economy:'Ahorro por prenda',current:'Pedido actual',loading:'Consultando precios y existencias…',none:'No hay opciones de menor precio unitario disponibles en este momento.',note:'Simulación manteniendo aproximadamente las proporciones de tallas. Tu pedido y tallas no cambian automáticamente. Impuestos, envío y cargo urgente se calculan aparte; para más de 100 prendas, el equipo confirma el plazo.',close:'Cerrar'}
  };
  const vt=volumeWords[lang]||volumeWords.en,tiers=[24,50,75,100,250,500];
  const volumeOffer=box.querySelector('#oct-volume-offer'),volumeSuggestion=box.querySelector('#oct-volume-suggestion'),volumeOpen=volumeOffer.querySelector('.oct-volume-open');
  volumeOpen.textContent=vt.open;
  const volumeDialog=document.createElement('dialog');
  volumeDialog.className='oct-volume-dialog';volumeDialog.setAttribute('translate','no');volumeDialog.setAttribute('aria-labelledby','oct-volume-title');
  volumeDialog.innerHTML='<div class="oct-volume-dialog-head"><h3 id="oct-volume-title"></h3><button type="button" class="oct-volume-close" aria-label=""></button></div><div class="oct-volume-table-wrap"><table><thead><tr><th scope="col"></th><th scope="col"></th><th scope="col"></th><th scope="col"></th></tr></thead><tbody></tbody></table></div><p class="oct-volume-state" role="status" aria-live="polite"></p><p class="oct-volume-note"></p>';
  document.body.appendChild(volumeDialog);
  volumeDialog.querySelector('h3').textContent=vt.title;
  const volumeClose=volumeDialog.querySelector('.oct-volume-close');volumeClose.textContent='× '+vt.close;volumeClose.setAttribute('aria-label',vt.close);
  [...volumeDialog.querySelectorAll('th')].forEach((th,i)=>th.textContent=[vt.qty,vt.unit,vt.total,vt.economy][i]);
  volumeDialog.querySelector('.oct-volume-note').textContent=vt.note;
  const volumeBody=volumeDialog.querySelector('tbody'),volumeState=volumeDialog.querySelector('.oct-volume-state');
  const percent=new Intl.NumberFormat(lang==='pt'?'pt-BR':lang==='es'?'es-US':'en-US',{style:'percent',maximumFractionDigits:1});
  let volumeContext=null;
  function clearVolume(){
    if(volumeContext){for(const c of volumeContext.controllers)c.abort();}
    volumeContext=null;volumeOffer.hidden=true;volumeSuggestion.hidden=true;volumeSuggestion.textContent='';
    if(volumeDialog.open)volumeDialog.close();
  }
  function validVolume(data,target,ctx){
    return data?.currency==='USD'&&data.quantity===target&&Number.isFinite(data.unitPrice)&&data.unitPrice>0&&Number.isFinite(data.subtotal)&&Math.abs(data.unitPrice*target-data.subtotal)<.011&&Array.isArray(data.items)&&data.items.length===ctx.payload.items.length&&new Set(data.items.map(x=>x.size)).size===data.items.length&&data.items.every(x=>ctx.payload.items.some(y=>y.size===x.size&&Number.isInteger(x.qty)&&x.qty>=y.qty))&&data.items.reduce((n,x)=>n+x.qty,0)===target;
  }
  const cheaper=(row,ctx)=>row&&Math.round((ctx.base.unitPrice-row.unitPrice)*100)>0;
  async function loadVolume(ctx,target){
    if(ctx!==volumeContext)return null;
    if(ctx.cache.has(target))return ctx.cache.get(target);
    if(ctx.pending.has(target))return ctx.pending.get(target);
    const ctl=new AbortController();ctx.controllers.add(ctl);
    const timer=setTimeout(()=>ctl.abort(),30000);
    const work=(async()=>{
      try{
        const response=await fetch('https://xemugzorxsmzmuuiidgu.supabase.co/functions/v1/oct-public-pricing',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...ctx.payload,volumeTarget:target}),signal:ctl.signal});
        const data=await response.json();
        if(ctx!==volumeContext)return null;
        if(!response.ok||!validVolume(data,target,ctx)){if(response.status===409)ctx.cache.set(target,null);return null;}
        ctx.cache.set(target,data);return data;
      }catch{return null;}
      finally{clearTimeout(timer);ctx.controllers.delete(ctl);ctx.pending.delete(target);}
    })();
    ctx.pending.set(target,work);return work;
  }
  function showSuggestion(ctx,row){
    if(ctx!==volumeContext||!cheaper(row,ctx))return;
    const saving=(Math.round(ctx.base.unitPrice*100)-Math.round(row.unitPrice*100))/100;
    volumeSuggestion.textContent=vt.suggest+' '+row.quantity+' '+vt.pieces+' '+vt.for+' '+currency.format(row.unitPrice)+' '+vt.each+'. '+vt.save+' '+currency.format(saving)+' '+vt.each+'.';
    volumeSuggestion.hidden=false;
  }
  function startVolume(info,data){
    clearVolume();
    const targets=tiers.filter(n=>n>info.qty);if(!targets.length)return;
    const ctx={payload:info.payload,base:data,targets,controllers:new Set(),cache:new Map(),pending:new Map(),loading:false};
    volumeContext=ctx;volumeOffer.hidden=false;
    loadVolume(ctx,targets[0]).then(row=>showSuggestion(ctx,row));
  }
  function appendVolumeRow(row,ctx,current=false){
    const tr=document.createElement('tr');if(current)tr.className='oct-volume-current';
    const td=document.createElement('td'),strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=row.quantity+' '+vt.pieces;small.textContent=current?vt.current:row.items.map(x=>x.size+': '+x.qty).join(' · ');td.append(strong,small);tr.append(td);
    const saving=Math.round((ctx.base.unitPrice-row.unitPrice)*100)/100;
    for(const value of [currency.format(row.unitPrice),currency.format(row.subtotal),current?'—':currency.format(saving)+' ('+percent.format(saving/ctx.base.unitPrice)+')']){const cell=document.createElement('td');cell.textContent=value;tr.append(cell);}
    volumeBody.append(tr);
  }
  volumeOpen.addEventListener('click',async()=>{
    const ctx=volumeContext;if(!ctx)return;
    if(!volumeDialog.open)volumeDialog.showModal();
    if(ctx.loading)return;
    ctx.loading=true;volumeBody.replaceChildren();appendVolumeRow(ctx.base,ctx,true);volumeState.textContent=vt.loading;
    let count=0;
    try{
      for(const target of ctx.targets){
        const row=await loadVolume(ctx,target);
        if(ctx!==volumeContext||!volumeDialog.open)break;
        if(cheaper(row,ctx)){appendVolumeRow(row,ctx);count++;if(volumeSuggestion.hidden)showSuggestion(ctx,row);}
      }
      if(ctx===volumeContext&&volumeDialog.open)volumeState.textContent=count?'':vt.none;
    }finally{ctx.loading=false;}
  });
  volumeClose.addEventListener('click',()=>volumeDialog.close());
  volumeDialog.addEventListener('click',e=>{if(e.target===volumeDialog)volumeDialog.close()});
  let revision=0,active=null,timer=null,lastKey='',lastStatus='';
  function selections(){
    if (window.octCustomArtwork?.active()) {
      const payload = window.octCustomArtwork.snapshot();
      const qty = payload.items.reduce((total, row) => total + row.qty, 0);
      let error = '';
      if (!payload.styleId || !payload.colorCode) error = t.select;
      else if (payload.items.some(row => !Number.isInteger(row.qty) || row.qty < 1) || qty < 12 || qty > 500) error = t.qty;
      else if (!payload.prints.length) error = ({en:'Add artwork to see your price.',pt:'Adicione uma arte para ver o preço.',es:'Agrega un diseño para ver el precio.'})[lang] || t.print;
      // Dragging existing artwork does not change the cost of any transfer.
      const key = JSON.stringify([payload.styleId, payload.colorCode, payload.items, payload.prints.map(p => [p.side,p.width,p.height])]);
      return { payload, qty, error, key };
    }
    const product=form.elements.product?.value,style=styles[product],color=form.elements.color?.value?.trim();
    const front=form.elements.front?.value||'None',back=form.elements.back?.value||'None';
    const items=sizes.map(size=>({size,qty:Number(form.elements['size-'+size]?.value||0),disabled:form.elements['size-'+size]?.disabled})).filter(i=>!i.disabled&&i.qty!==0).map(({size,qty})=>({size,qty}));
    const qty=items.reduce((n,i)=>n+i.qty,0);
    let error='';
    if(!style)error=product?t.manual:t.select;
    else if(!color)error=t.select;
    else if(items.some(i=>!Number.isInteger(i.qty)||i.qty<1)||qty<12||qty>500)error=t.qty;
    else if(front==='None'&&back==='None')error=t.print;
    else if(back==='Custom back size')error=t.manual;
    return {payload:{style,color,items,front,back},qty,error,key:JSON.stringify([product,color,items,front,back])};
  }
  function schedule(force=false){
    updateProduction();
    const info=selections();
    if(!force&&info.key===lastKey)return;
    revision++;const seq=revision;
    clearTimeout(timer);if(active){active.abort();active=null;}
    lastKey=info.key;lastStatus='';baseEstimate=null;clearVolume();renderTotals();msg.classList.remove('oct-price-ready');result.hidden=true;button.hidden=true;button.disabled=false;button.textContent=t.button;
    if(info.error){msg.textContent=info.error;return;}
    msg.textContent=t.changed;timer=setTimeout(()=>calculate(info,seq),800);
  }
  async function calculate(info,seq){
    if(seq!==revision)return;
    const controller=new AbortController();active=controller;msg.textContent=t.loading;
    const timeout=setTimeout(()=>controller.abort(),32000);
    const failure=(message,retry=false)=>{msg.textContent=message;lastStatus='error';button.hidden=!retry;};
    try{
      const response=await fetch('https://xemugzorxsmzmuuiidgu.supabase.co/functions/v1/oct-public-pricing',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(info.payload),signal:controller.signal});
      const data=await response.json();
      if(seq!==revision)return;
      if(!response.ok){
        const known=({QUANTITY:t.qty,PRINT_REQUIRED:t.print,MANUAL_QUOTE:t.manual,STOCK_OR_COLOR:t.stock,INVALID_REQUEST:t.manual})[data.error];
        failure(known||t.retry,!known);return;
      }
      if(data.quantity!==info.qty||data.currency!=='USD'||!Number.isFinite(data.unitPrice)||data.unitPrice<=0||!Number.isFinite(data.subtotal)||Math.abs(data.subtotal-data.unitPrice*info.qty)>.011){failure(t.retry,true);return;}
      baseEstimate=data;renderTotals();
      set('#oct-price-unit',currency.format(data.unitPrice));
      set('#oct-price-total',currency.format(data.subtotal));
      set('#oct-price-quantity',info.qty+' '+t.pieces);
      msg.textContent=t.ready;msg.classList.add('oct-price-ready');lastStatus='ready';result.hidden=false;startVolume(info,data);
    }catch{if(seq===revision)failure(t.retry,true);}
    finally{clearTimeout(timeout);if(seq===revision)active=null;}
  }
  // Shipping is a separate, advisory quote. Never send personal address data, only a ZIP and garment selection.
  const shippingAnonKey="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhlbXVnem9yeHNtem11dWlpZGd1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTc2NDAsImV4cCI6MjExMDMzMzY0MH0.o0eJH0PI8UuEri7V4NAsSfy6eN1w3WMu8iu8wUEyuWo";
  function scheduleShipping(force=false){
    const info=selections(),zipValue=form.elements.shipping_zip?.value.trim()||'',zip=/^\d{5}(?:-\d{4})?$/.test(zipValue)?zipValue.slice(0,5):'',selected=shippingSelected();
    const { style, styleId, color, colorCode, items } = info.payload;
    const garment = styleId ? {styleId,colorCode,items} : {style,color,items};
    const key=JSON.stringify([selected,zipValue,garment]);
    if(!force&&key===shipKey)return;
    shipKey=key;const seq=++shipRevision;clearTimeout(shipTimer);shipController?.abort();shipController=null;shipEstimate=null;renderTotals();
    if(!selected){shippingMessage('');return;}
    if(!zip){shippingMessage(st.zip);return;}
    if(info.qty>100||(!style&&!styleId&&form.elements.product?.value)){shippingMessage(st.manual);return;}
    if((!(styleId&&colorCode)&&!(style&&color))||info.qty<12||items.some(i=>!Number.isInteger(i.qty)||i.qty<1)){shippingMessage(st.choose);return;}
    shippingMessage(st.loading);
    shipTimer=setTimeout(async()=>{
      const ctl=new AbortController();shipController=ctl;const timeout=setTimeout(()=>ctl.abort(),40000);
      try{
        const res=await fetch('https://xemugzorxsmzmuuiidgu.supabase.co/functions/v1/oct-public-shipping',{method:'POST',headers:{'Content-Type':'application/json',apikey:shippingAnonKey,Authorization:'Bearer '+shippingAnonKey},body:JSON.stringify({...garment,zip}),signal:ctl.signal});
        const data=await res.json();if(seq!==shipRevision)return;
        if(!res.ok){shippingMessage(data.error==='MANUAL_QUOTE'?st.manual:st.unavailable,data.error!=='MANUAL_QUOTE');return;}
        if(data.currency!=='USD'||data.service!=='USPS Ground Advantage'||data.destinationZIPCode!==zip||data.quantity!==info.qty||!Number.isFinite(data.amount)||data.amount<=0||!Number.isInteger(data.packages)||data.packages<1||data.estimated!==true){shippingMessage(st.unavailable,true);return;}
        shipEstimate=data;renderTotals();shippingMessage(data.packages+' '+st.packages+' · '+st.details);
      }catch{if(seq===shipRevision)shippingMessage(st.unavailable,true);}
      finally{clearTimeout(timeout);if(seq===shipRevision)shipController=null;}
    },950);
  }
  shipRetry.addEventListener('click',()=>scheduleShipping(true));
  const relevant=e=>e.target.name?.startsWith('size-')||['product','color','front','back','octManualColor'].includes(e.target.name)||e.target.id==='octManualColor';
  form.addEventListener('input',e=>{if(e.target.name==='artwork_option')renderTotals();if(relevant(e))schedule();if(relevant(e)||e.target.name==='shipping_zip'||e.target.name==='delivery')scheduleShipping();});
  form.addEventListener('change',e=>{if(e.target.name==='artwork_option')renderTotals();if(relevant(e))schedule();if(relevant(e)||e.target.name==='shipping_zip'||e.target.name==='delivery')scheduleShipping();});
  form.addEventListener('oct:colorchange',()=>{schedule();scheduleShipping()});
  form.addEventListener('oct:artwork-state',()=>{schedule();scheduleShipping()});
  form.addEventListener('oct:custom-quote-change',()=>{schedule();scheduleShipping()});
  form.addEventListener('oct:restore-production',e=>{
    const saved=e.detail||{};
    rushOn=saved.mode==='rush'&&currentQty()<=100;
    rushChoice=rushOn&&OCTProduction.rushDays(OCTProduction.localDate(),saved.date)?saved.date:'';
    updateProduction();schedule();scheduleShipping();
  });
  form.addEventListener('reset',()=>queueMicrotask(()=>{rushOn=false;rushChoice='';schedule(true);scheduleShipping(true)}));
  form.addEventListener('submit',()=>updateProduction(),true);
  window.addEventListener('focus',()=>updateProduction());
  button.addEventListener('click',()=>schedule(true));
  if(document.getElementById('octCheckoutStep')){
    const notes={en:'Shipping and applicable tax are calculated at checkout.',pt:'Frete e imposto aplicável serão calculados no checkout.',es:'El envío y los impuestos se calculan al finalizar el pedido.'};
    set('.oct-price-note',notes[lang]||notes.en);
    form.addEventListener('oct:checkout-tax',event=>{
      const next=event.detail;
      checkoutTax=typeof next==='number'&&Number.isFinite(next)&&next>=0&&next<=15?next:null;
      renderTotals();
    });
    form.addEventListener('oct:checkout-reprice',()=>{schedule(true);scheduleShipping(true);});
  }
  schedule();scheduleShipping();
})();
