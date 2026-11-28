(() => {
  'use strict';
  const form=document.querySelector('[data-quote-form]');
  const box=document.getElementById('oct-public-pricing');
  if(!form||!box)return;
  const lang=(location.pathname.match(/^\/(pt|es)(?:\/|$)/)?.[1]||new URLSearchParams(location.search).get('lang')||document.documentElement.lang||'en').slice(0,2);
  const dictionary={
    en:{title:'Instant price estimate',sub:'See your estimated price before sending your request. Select the garment, color, print locations and quantities above.',button:'Calculate my price',loading:'Checking availability and calculating your price…',unit:'Estimated price per piece',total:'Estimated subtotal',pieces:'pieces',note:'Sales tax and shipping are not included. Final pricing depends on artwork approval, garment availability and order details. No payment is collected here.',select:'Choose a supported garment and its color first.',qty:'Enter a total of 12–500 pieces for an instant estimate.',print:'Choose at least one print location.',manual:'This configuration needs a personalized estimate. You can still send your request below.',stock:'This color or size combination could not be confirmed. Please choose another option or send your request for a personalized estimate.',retry:'The pricing service is temporarily busy. Please try again in a moment or send your request.',changed:'Your selections changed. Calculate again to see the updated estimate.',ready:'Your preliminary estimate is ready. Complete the form and send your request for approval.',contact:'No login required · No payment required'},
    pt:{title:'Estimativa de preço instantânea',sub:'Consulte seu preço estimado antes de enviar a solicitação. Selecione acima a peça, cor, posições de estampa e quantidades.',button:'Calcular meu preço',loading:'Verificando disponibilidade e calculando seu preço…',unit:'Preço estimado por peça',total:'Subtotal estimado',pieces:'peças',note:'Impostos e frete não estão incluídos. O preço final depende da aprovação da arte, disponibilidade e detalhes do pedido. Nenhum pagamento é coletado aqui.',select:'Escolha primeiro um modelo compatível e sua cor.',qty:'Informe de 12 a 500 peças para uma estimativa instantânea.',print:'Escolha pelo menos uma posição de estampa.',manual:'Esta configuração precisa de um orçamento personalizado. Você ainda pode enviar sua solicitação abaixo.',stock:'Não foi possível confirmar essa combinação de cor ou tamanho. Escolha outra opção ou solicite um orçamento personalizado.',retry:'A calculadora está temporariamente ocupada. Tente novamente em instantes ou envie sua solicitação.',changed:'Suas escolhas mudaram. Calcule novamente para ver a estimativa atualizada.',ready:'Sua estimativa está pronta. Complete o formulário e envie sua solicitação para aprovação.',contact:'Sem cadastro · Sem pagamento'},
    es:{title:'Estimación de precio instantánea',sub:'Consulta el precio estimado antes de enviar tu solicitud. Selecciona arriba la prenda, color, posiciones de impresión y cantidades.',button:'Calcular mi precio',loading:'Comprobando disponibilidad y calculando tu precio…',unit:'Precio estimado por prenda',total:'Subtotal estimado',pieces:'prendas',note:'No incluye impuestos ni envío. El precio final depende de la aprobación del arte, disponibilidad y detalles del pedido. No se cobra ningún pago aquí.',select:'Primero selecciona una prenda compatible y su color.',qty:'Introduce un total de 12 a 500 prendas para una estimación instantánea.',print:'Selecciona al menos una posición de impresión.',manual:'Esta configuración requiere una cotización personalizada. Puedes enviar tu solicitud abajo.',stock:'No se pudo confirmar esta combinación de color o talla. Elige otra opción o solicita una cotización personalizada.',retry:'La calculadora está temporalmente ocupada. Inténtalo de nuevo o envía tu solicitud.',changed:'Tus selecciones cambiaron. Vuelve a calcular para actualizar la estimación.',ready:'Tu estimación está lista. Completa el formulario y envía tu solicitud para aprobación.',contact:'Sin registro · Sin pago'}
  };
  const t=dictionary[lang]||dictionary.en;
  const styles={'Gildan 64000 Softstyle':'64000','Next Level 6210 CVC':'6210','Team 365 TT11 Performance':'TT11','Team 365 TT11L Long Sleeve':'TT11L','Team 365 TT21 Polo':'TT21'};
  const sizes=['XS','S','M','L','XL','2XL','3XL','4XL','5XL','6XL'];
  const currency=new Intl.NumberFormat(lang==='pt'?'pt-BR':lang==='es'?'es-US':'en-US',{style:'currency',currency:'USD'});
  box.setAttribute('translate','no');
  box.innerHTML='<div class="oct-price-kicker">OCT SMART PRICING</div><h3 class="oct-price-heading"></h3><p class="oct-price-intro"></p><button id="oct-price-calculate" type="button" class="btn btn-pink"></button><div id="oct-price-message" role="status" aria-live="polite"></div><div class="oct-price-result" hidden><div><small class="oct-price-unit-label"></small><strong id="oct-price-unit"></strong></div><div><small class="oct-price-total-label"></small><strong id="oct-price-total"></strong><span id="oct-price-quantity"></span></div></div><p class="oct-price-note"></p><p class="oct-price-contact"></p>';
  const set=(selector,value)=>box.querySelector(selector).textContent=value;
  set('.oct-price-heading',t.title);set('.oct-price-intro',t.sub);set('#oct-price-calculate',t.button);
  set('.oct-price-unit-label',t.unit);set('.oct-price-total-label',t.total);
  set('.oct-price-note',t.note);set('.oct-price-contact',t.contact);
  const button=box.querySelector('#oct-price-calculate'),msg=box.querySelector('#oct-price-message'),result=box.querySelector('.oct-price-result');
  let revision=0,active=null,calculated=false;
  const invalidate=()=>{revision++;if(active){active.abort();active=null;}button.disabled=false;button.textContent=t.button;result.hidden=true;if(calculated){msg.textContent=t.changed;calculated=false;}else msg.textContent='';};
  form.addEventListener('input',e=>{if(e.target.name?.startsWith('size-')||['product','color','front','back','octManualColor'].includes(e.target.name)||e.target.id==='octManualColor')invalidate();});
  form.addEventListener('change',e=>{if(e.target.name?.startsWith('size-')||['product','color','front','back'].includes(e.target.name))invalidate();});
  form.addEventListener('oct:colorchange',invalidate);
  button.addEventListener('click',async()=>{
    const style=styles[form.elements.product?.value],color=form.elements.color?.value?.trim();
    const front=form.elements.front?.value||'None',back=form.elements.back?.value||'None';
    const items=sizes.map(size=>({size,qty:Number(form.elements['size-'+size]?.value||0),disabled:form.elements['size-'+size]?.disabled})).filter(i=>!i.disabled&&i.qty!==0).map(({size,qty})=>({size,qty}));
    const qty=items.reduce((n,i)=>n+i.qty,0);
    invalidate();const seq=revision;calculated=true;
    if(!style){msg.textContent=form.elements.product?.value?t.manual:t.select;return;}
    if(!color){msg.textContent=t.select;return;}
    if(items.some(i=>!Number.isInteger(i.qty)||i.qty<1)||qty<12||qty>500){msg.textContent=t.qty;return;}
    if(front==='None'&&back==='None'){msg.textContent=t.print;return;}
    if(back==='Custom back size'){msg.textContent=t.manual;return;}
    const controller=new AbortController();active=controller;button.disabled=true;button.textContent=t.loading;msg.textContent=t.loading;
    const timeout=setTimeout(()=>controller.abort(),32000);
    try{
      const response=await fetch('https://xemugzorxsmzmuuiidgu.supabase.co/functions/v1/oct-public-pricing',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({style,color,items,front,back}),signal:controller.signal});
      const data=await response.json();
      if(seq!==revision)return;
      if(!response.ok){msg.textContent=({QUANTITY:t.qty,PRINT_REQUIRED:t.print,MANUAL_QUOTE:t.manual,STOCK_OR_COLOR:t.stock,INVALID_REQUEST:t.manual})[data.error]||t.retry;return;}
      if(data.quantity!==qty||data.currency!=='USD'||!Number.isFinite(data.unitPrice)||data.unitPrice<=0||!Number.isFinite(data.subtotal)||Math.abs(data.subtotal-data.unitPrice*qty)>.011){msg.textContent=t.retry;return;}
      set('#oct-price-unit',currency.format(data.unitPrice));
      set('#oct-price-total',currency.format(data.subtotal));
      set('#oct-price-quantity',qty+' '+t.pieces);
      msg.textContent=t.ready;result.hidden=false;
    }catch{if(seq===revision)msg.textContent=t.retry;}
    finally{clearTimeout(timeout);if(seq===revision){button.disabled=false;button.textContent=t.button;active=null;}}
  });
})();
