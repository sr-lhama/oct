(() => {
  'use strict';
  const form=document.querySelector('[data-quote-form]');
  const box=document.getElementById('oct-public-pricing');
  if(!form||!box)return;
  const lang=(location.pathname.match(/^\/(pt|es)(?:\/|$)/)?.[1]||new URLSearchParams(location.search).get('lang')||document.documentElement.lang||'en').slice(0,2);
  const dictionary={
    en:{title:'Instant price estimate',sub:'Your estimate updates automatically as you choose your garment, printing and sizes.',button:'Retry price estimate',loading:'Checking availability and calculating your price…',unit:'Estimated price per piece',total:'Estimated subtotal',pieces:'pieces',note:'Sales tax and shipping are not included. Final pricing depends on artwork approval, garment availability and order details. No payment is collected here.',select:'Choose a supported garment and its color first.',qty:'Enter a total of 12–500 pieces for an instant estimate.',print:'Choose at least one print location.',manual:'This configuration needs a personalized estimate. You can still send your request below.',stock:'This color or size combination could not be confirmed. Please choose another option or send your request for a personalized estimate.',retry:'The pricing service is temporarily busy. Please try again in a moment or send your request.',changed:'Updating your estimate…',ready:'Your preliminary estimate is ready.',contact:'No login required · No payment required'},
    pt:{title:'Estimativa de preço instantânea',sub:'Seu preço é atualizado automaticamente conforme você escolhe a peça, estampas e tamanhos.',button:'Tentar calcular novamente',loading:'Verificando disponibilidade e calculando seu preço…',unit:'Preço estimado por peça',total:'Subtotal estimado',pieces:'peças',note:'Impostos e frete não estão incluídos. O preço final depende da aprovação da arte, disponibilidade e detalhes do pedido. Nenhum pagamento é coletado aqui.',select:'Escolha primeiro um modelo compatível e sua cor.',qty:'Informe de 12 a 500 peças para uma estimativa instantânea.',print:'Escolha pelo menos uma posição de estampa.',manual:'Esta configuração precisa de um orçamento personalizado. Você ainda pode enviar sua solicitação abaixo.',stock:'Não foi possível confirmar essa combinação de cor ou tamanho. Escolha outra opção ou solicite um orçamento personalizado.',retry:'A calculadora está temporariamente ocupada. Tente novamente em instantes ou envie sua solicitação.',changed:'Atualizando sua estimativa…',ready:'Sua estimativa está pronta.',contact:'Sem cadastro · Sem pagamento'},
    es:{title:'Estimación de precio instantánea',sub:'Tu precio se actualiza automáticamente al elegir la prenda, estampados y tallas.',button:'Reintentar estimación',loading:'Comprobando disponibilidad y calculando tu precio…',unit:'Precio estimado por prenda',total:'Subtotal estimado',pieces:'prendas',note:'No incluye impuestos ni envío. El precio final depende de la aprobación del arte, disponibilidad y detalles del pedido. No se cobra ningún pago aquí.',select:'Primero selecciona una prenda compatible y su color.',qty:'Introduce un total de 12 a 500 prendas para una estimación instantánea.',print:'Selecciona al menos una posición de impresión.',manual:'Esta configuración requiere una cotización personalizada. Puedes enviar tu solicitud abajo.',stock:'No se pudo confirmar esta combinación de color o talla. Elige otra opción o solicita una cotización personalizada.',retry:'La calculadora está temporalmente ocupada. Inténtalo de nuevo o envía tu solicitud.',changed:'Actualizando tu estimación…',ready:'Tu estimación está lista.',contact:'Sin registro · Sin pago'}
  };
  const t=dictionary[lang]||dictionary.en;
  const styles={'Gildan 64000 Softstyle':'64000','Next Level 6210 CVC':'6210','Team 365 TT11 Performance':'TT11','Team 365 TT11L Long Sleeve':'TT11L','Team 365 TT21 Polo':'TT21'};
  const sizes=['XS','S','M','L','XL','2XL','3XL','4XL','5XL','6XL'];
  const currency=new Intl.NumberFormat(lang==='pt'?'pt-BR':lang==='es'?'es-US':'en-US',{style:'currency',currency:'USD'});
  box.setAttribute('translate','no');
  box.innerHTML='<div class="oct-price-kicker">OCT SMART PRICING</div><h3 class="oct-price-heading"></h3><p class="oct-price-intro"></p><button id="oct-price-calculate" type="button" class="btn btn-outline btn-sm" hidden></button><div id="oct-price-message" role="status" aria-live="polite"></div><div class="oct-price-result" hidden><div><small class="oct-price-unit-label"></small><strong id="oct-price-unit"></strong></div><div><small class="oct-price-total-label"></small><strong id="oct-price-total"></strong><span id="oct-price-quantity"></span></div></div><p class="oct-price-note"></p><p class="oct-price-contact"></p>';
  const set=(selector,value)=>box.querySelector(selector).textContent=value;
  set('.oct-price-heading',t.title);set('.oct-price-intro',t.sub);set('#oct-price-calculate',t.button);
  set('.oct-price-unit-label',t.unit);set('.oct-price-total-label',t.total);
  set('.oct-price-note',t.note);set('.oct-price-contact',t.contact);
  const button=box.querySelector('#oct-price-calculate'),msg=box.querySelector('#oct-price-message'),result=box.querySelector('.oct-price-result');
  let revision=0,active=null,timer=null,lastKey='',lastStatus='';
  function selections(){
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
    const info=selections();
    if(!force&&info.key===lastKey)return;
    revision++;const seq=revision;
    clearTimeout(timer);if(active){active.abort();active=null;}
    lastKey=info.key;lastStatus='';result.hidden=true;button.hidden=true;button.disabled=false;button.textContent=t.button;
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
      set('#oct-price-unit',currency.format(data.unitPrice));
      set('#oct-price-total',currency.format(data.subtotal));
      set('#oct-price-quantity',info.qty+' '+t.pieces);
      msg.textContent=t.ready;lastStatus='ready';result.hidden=false;
    }catch{if(seq===revision)failure(t.retry,true);}
    finally{clearTimeout(timeout);if(seq===revision)active=null;}
  }
  const relevant=e=>e.target.name?.startsWith('size-')||['product','color','front','back','octManualColor'].includes(e.target.name)||e.target.id==='octManualColor';
  form.addEventListener('input',e=>{if(relevant(e))schedule();});
  form.addEventListener('change',e=>{if(relevant(e))schedule();});
  form.addEventListener('oct:colorchange',()=>schedule());
  form.addEventListener('oct:artwork-state',()=>schedule());
  form.addEventListener('reset',()=>queueMicrotask(()=>schedule(true)));
  button.addEventListener('click',()=>schedule(true));
  schedule();
})();
