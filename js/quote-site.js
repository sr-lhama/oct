(function(){
  'use strict';
  const menu=document.querySelector('[data-menu]');
  const toggle=document.querySelector('[data-menu-toggle]');
  if(toggle && menu){toggle.addEventListener('click',()=>{const show=!menu.classList.contains('open');menu.classList.toggle('open',show);toggle.setAttribute('aria-expanded',String(show));});}
  // Two calendar-driven seasonal banner slots with tasteful evergreen fallbacks.
  const slots=Array.from(document.querySelectorAll('[data-campaign-slide]'));
  if(slots.length){
    const today=new Date(), iso=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
    const active=(window.OCT_CAMPAIGNS||[]).filter(c=>c.start<=iso&&c.end>=iso).slice(0,2);
    slots.forEach((slide,i)=>{
      const box=slide.querySelector('.campaign-slide'),img=slide.querySelector('img'),source=slide.querySelector('source'),overlay=slide.querySelector('.evergreen-layer');
      const promo=active[i];
      if(promo){img.src=promo.desktop;img.alt=promo.name+' custom apparel campaign for Orlando Custom Tees';source.srcset=promo.mobile;box.classList.remove('is-evergreen');overlay.hidden=true;}
      else {const fallback=i===0?'assets/images/dtf-production.webp':'assets/images/hero-llama-showroom.webp';img.src=fallback;img.alt='Orlando Custom Tees branded apparel and DTF production';source.srcset=fallback;box.classList.add('is-evergreen');overlay.hidden=false;}
    });
  }
  const slides=Array.from(document.querySelectorAll('[data-slide]'));
  let slide=0, timer=null;
  if(slides.length>1){
    const dots=document.querySelector('[data-slider-dots]');
    slides.forEach((s,i)=>{let b=document.createElement('button');b.className='slider-dot'+(i===0?' active':'');b.setAttribute('aria-label','Go to banner '+(i+1));b.addEventListener('click',()=>go(i));dots.appendChild(b);});
    function go(i){slides[slide].classList.remove('active');slide=(i+slides.length)%slides.length;slides[slide].classList.add('active');dots.querySelectorAll('button').forEach((b,j)=>b.classList.toggle('active',j===slide));reset();}
    function reset(){if(timer)clearInterval(timer);if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(()=>go(slide+1),7500);}
    document.querySelectorAll('[data-slide-arrow]').forEach(b=>b.addEventListener('click',()=>go(slide+(b.dataset.slideArrow==='next'?1:-1))));
    const car=document.querySelector('[data-carousel]');if(car){car.addEventListener('mouseenter',()=>clearInterval(timer));car.addEventListener('mouseleave',reset);car.addEventListener('focusin',()=>clearInterval(timer));car.addEventListener('focusout',reset);}
    reset();
  }
  // Gentle scroll parallax on the active hero scene, without impairing reduced-motion users.
  const semanticCarousel=document.querySelector('.oct-v6-carousel');
  if(semanticCarousel && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    let frame=0;
    const updateHeroOffset=()=>{
      if(frame)return;
      frame=window.requestAnimationFrame(()=>{
        frame=0;
        const rect=semanticCarousel.getBoundingClientRect();
        if(rect.bottom<0 || rect.top>window.innerHeight)return;
        const scrollDrift=Math.max(-18,Math.min(18,(window.innerHeight*.5-(rect.top+rect.height*.5))*.045));
        semanticCarousel.style.setProperty('--oct-scroll-shift',scrollDrift.toFixed(1)+'px');
      });
    };
    window.addEventListener('scroll',updateHeroOffset,{passive:true});
    window.addEventListener('resize',updateHeroOffset,{passive:true});
    updateHeroOffset();
  }
  const filters=document.querySelectorAll('[data-filter]');
  if(filters.length){filters.forEach(b=>b.addEventListener('click',()=>{filters.forEach(x=>x.classList.toggle('active',x===b));const category=b.dataset.filter;document.querySelectorAll('[data-card-category]').forEach(card=>{card.hidden=category!=='all'&&card.dataset.cardCategory!==category;});}));}
  if(location.hash){const key=location.hash.slice(1);const chosen=document.querySelector('[data-filter="'+key+'"]');if(chosen){chosen.click();document.querySelector('.filters')?.scrollIntoView({block:'start'});}}
  const productMap={
    'gildan-64000':{name:'Gildan 64000 Softstyle',subtitle:'Softstyle crewneck T-shirt',description:'Comfortable everyday team apparel and promotional T-shirts with a soft feel, ready for detailed DTF customization.',type:'Custom T-Shirts',material:'Softstyle cotton construction',colors:[['#111827','Black'],['#fff','White'],['#304f83','Navy'],['#bd2229','Red']]},
    'next-level-6210':{name:'Next Level 6210 CVC',subtitle:'Premium CVC T-shirt',description:'A polished, modern-feeling option for branded workwear, event apparel and company merchandise.',type:'Custom T-Shirts',material:'CVC cotton/poly blend',colors:[['#444e5f','Heather charcoal'],['#111827','Black'],['#eef0f4','Light heather'],['#244781','Heather navy']]},
    'team365-tt11':{name:'Team 365 TT11 Performance',subtitle:'Moisture-managing active T-shirt',description:'Made for active teams and warm days with a comfortable performance-focused feel.',type:'Performance Apparel',material:'Performance polyester',colors:[['#0575c8','Royal'],['#111827','Black'],['#f7f7f7','White'],['#d11d2e','Red']]},
    'team365-tt11l':{name:'Team 365 TT11L Long Sleeve',subtitle:'Long-sleeve performance T-shirt',description:'Lightweight performance apparel suitable for outdoor crews and long-sleeve team uniforms.',type:'Performance Apparel',material:'Long-sleeve performance polyester',colors:[['#fafafa','White'],['#111827','Black'],['#123d77','Navy'],['#19b6f2','Sport blue']]},
    'team365-tt21':{name:'Team 365 TT21 Polo',subtitle:'Professional performance polo',description:'A clean, durable professional appearance for sales teams, restaurants and company uniforms.',type:'Custom Polos',material:'Performance pique polyester',colors:[['#fff','White'],['#162b51','Navy'],['#111827','Black'],['#117ad9','Royal']]},
    'premium-hoodie':{name:'Custom Hoodie',subtitle:'Comfortable branded layers',description:'Versatile sweatshirts and hoodies for work crews, teams, events and branded merchandise. Model quoted by request.',type:'Hoodies & Sweatshirts',material:'Fabric varies by selected model',colors:[['#111827','Black'],['#777f90','Grey'],['#fff','White']]},
    'custom-cap':{name:'Custom Cap',subtitle:'Branded hats and caps',description:'Personalized headwear for businesses and events. Decoration and suitable cap styles are confirmed per project.',type:'Hats & Caps',material:'Varies by cap style',colors:[['#111827','Black'],['#fff','White'],['#172b63','Navy']]},
    'workwear':{name:'Team Workwear',subtitle:'Visible, functional uniforms',description:'Practical garment options for service crews, outdoor teams, and businesses. Availability varies by product.',type:'Work Uniforms',material:'Varies by style',colors:[['#e6fc1a','Safety yellow'],['#fa7115','Safety orange'],['#162b63','Navy']]}
  };
  const productNode=document.querySelector('[data-product-page]');
  if(productNode){const params=new URLSearchParams(location.search);const id=params.get('id')||'gildan-64000';const d=productMap[id]||productMap['gildan-64000'];
    document.title=d.name+' | Orlando Custom Tees';
    for(let k of ['name','subtitle','description','type','material'])document.querySelectorAll('[data-product-'+k+']').forEach(el=>el.textContent=d[k]);
    document.querySelectorAll('[data-product-image]').forEach(el=>{el.src='assets/products/'+(productMap[id]?id:'gildan-64000')+'.webp';el.alt='Illustrated example of '+d.name;});
    document.querySelectorAll('[data-product-link]').forEach(el=>el.href='quote.html?product='+encodeURIComponent(d.name));
    const sw=document.querySelector('[data-product-swatches]');if(sw){d.colors.forEach(([color,label],i)=>{const b=document.createElement('button');b.className='swatch'+(i===0?' selected':'');b.style.background=color;b.setAttribute('aria-label',label);b.title=label;b.addEventListener('click',()=>{sw.querySelectorAll('button').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');const t=document.querySelector('[data-color-label]');if(t)t.textContent=label;});sw.appendChild(b)});const t=document.querySelector('[data-color-label]');if(t)t.textContent=d.colors[0][1];}
  }
  const quote=document.querySelector('[data-quote-form]');
  if(quote){
    const params=new URLSearchParams(location.search);if(params.has('product')){const sel=quote.querySelector('[name="product"]');if(sel){const wanted=params.get('product');const match=Array.from(sel.options).find(o=>o.value===wanted);if(match)sel.value=wanted;else{const op=document.createElement('option');op.value=wanted;op.textContent=wanted;op.selected=true;sel.append(op);}}}
    const designTemplates = {"OCT-SC-01":"School Pride","OCT-SC-02":"Spirit Squad","OCT-SC-03":"Field Trip Crew","OCT-SC-04":"Teacher Crew","OCT-SC-05":"School Club","OCT-SC-06":"House Pride","OCT-SC-07":"School Family","OCT-SC-08":"PTA / PTO Team","OCT-GR-01":"Class of 2027","OCT-GR-02":"Senior 2027","OCT-GR-03":"Kindergarten Graduate","OCT-GR-04":"5th Grade Graduation","OCT-GR-05":"8th Grade Graduation","OCT-GR-06":"Proud Grad Family","OCT-GR-07":"Senior Squad","OCT-GR-08":"Signature Class","OCT-SP-01":"Basketball Team","OCT-SP-02":"Soccer Team","OCT-SP-03":"Football Team","OCT-SP-04":"Baseball Team","OCT-SP-05":"Volleyball Team","OCT-SP-06":"Cheer Squad","OCT-SP-07":"Game Day Fan","OCT-SP-08":"Proud Sports Parent"};
    const designCode = params.get('design');
    const notesField = quote.querySelector('[name="notes"]');
    if (notesField && designCode && Object.prototype.hasOwnProperty.call(designTemplates, designCode) && !notesField.value.trim()) {
      notesField.value = 'Selected school design: ' + designCode + ' — ' + designTemplates[designCode] + '\nSchool/team name: \nPreferred design colors: \nCustomization (names/numbers/year): ';
    }
    const result = document.querySelector('.oct-request-actions [data-form-result]');
    const submit = document.getElementById('octQuoteSubmit');
    const label = submit.innerHTML;
    const sizes = [...quote.querySelectorAll('input[name^="size-"]')];
    for (const field of sizes) {
      const count = Number(params.get(field.name));
      if (Number.isInteger(count) && count > 0 && count <= 1000) field.value = count;
    }
    const sum = document.querySelector('[data-quantity-summary]');
    const qty = () => sizes.reduce((n, field) => n + (field.disabled ? 0 : Number(field.value)), 0);
    const updateTotal = () => { if (sum) sum.textContent = qty() + ' pieces'; };
    const placement = window.octQuotePositions;
    const getPosition = placement.setup(quote);
    const sizeLabel=()=>sizes.filter(field=>!field.disabled && Number(field.value)>0).map(field=>field.name.slice(5)+': '+field.value).join(' / ');
    const escapeHtml=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const summary=document.getElementById('octLiveSummary');
    function updateSummary(){
      updateTotal();
      if(!summary)return;
      const product=quote.elements.product?.value||'Choose a garment';
      const color=quote.elements.color?.value||'Select a color';
      const delivery=quote.elements.delivery?.value==='shipping'?'Ship to my address':'Local pickup';
      const rows=[['Garment',product],['Color',color],['Front print',quote.elements.front.value],['Back print',quote.elements.back.value],['Quantity',qty()+' pieces'],['Sizes',sizeLabel()||'Select sizes'],['Fulfillment',delivery]];
      summary.innerHTML='<ul class="oct-summary-list">'+rows.map(([name,val])=>'<li><span>'+escapeHtml(name)+'</span><strong>'+escapeHtml(val)+'</strong></li>').join('')+'</ul>';
    }
    function updatePositions(){
      const product = quote.elements.product.value;
      const cap = placement.isCap(product);
      quote.querySelector('#print-placement-guide').hidden = cap;
      quote.querySelector('[data-apparel-preview-help]').hidden = cap;
      quote.querySelector('[data-cap-preview-help]').hidden = !cap;
      for(const side of ['front','back']){
        const choice=quote.elements[side];
        for (const option of choice.options) {
          if (option.value !== 'None') {
            option.disabled = placement.isCapPosition(getPosition(side, option.value)) !== cap;
            option.hidden = option.disabled;
          }
        }
        if (choice.selectedOptions[0]?.disabled) choice.value = 'None';
        const position = getPosition(side, choice.value);
        const artwork = quote.elements[side + 'Artwork'];
        artwork.disabled = !position;
        if (!position) artwork.value = '';
        quote.elements[side + 'W'].value = position?.inches?.[0] ?? '';
        quote.elements[side + 'H'].value = position?.inches?.[1] ?? '';
        const marker = quote.querySelector('[data-marker="' + side + '"]');
        placement.apply(marker, position, product, side);
        const caption = quote.querySelector('[data-oct-' + side + '-caption]');
        caption.textContent = position?.inches ? position.name + ' · ' + placement.dimensions(position) : position?.name ?? 'No print selected';
      }
      updateSummary();
      quote.dispatchEvent(new Event('oct:artwork-state'));
    }
    const stateSelect=quote.elements.shipping_state;
    const states=['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC'];
    if(stateSelect&&stateSelect.options.length===1){
      states.forEach(code=>stateSelect.add(new Option(code,code)));
    }
    const delivery=quote.elements.delivery;
    const addressPanel=quote.querySelector('[data-shipping-address]');
    const shippingFields=['shipping_street','shipping_unit','shipping_city','shipping_state','shipping_zip'];
    function syncAddress(){
      const shipping=delivery.value==='shipping';
      addressPanel.hidden=!shipping;
      for(const name of shippingFields){
        const el=quote.elements[name];if(!el)continue;
        el.disabled=!shipping;
        el.required=shipping&&name!=='shipping_unit';
      }
      updateSummary();
    }
    const buildAddress=()=>{
      if(delivery.value!=='shipping')return '';
      return [
       quote.elements.shipping_street.value.trim(),
       quote.elements.shipping_unit.value.trim(),
       quote.elements.shipping_city.value.trim()+', '+quote.elements.shipping_state.value.trim()+' '+quote.elements.shipping_zip.value.trim(),
       'United States'
      ].filter(Boolean).join('\n');
    };
    ['front','back'].forEach(side=>quote.elements[side].addEventListener('change',updatePositions));
    delivery.addEventListener('change',syncAddress);
    quote.elements.product.addEventListener('change',updatePositions);
    quote.elements.color.addEventListener('change',updateSummary);
    quote.addEventListener('oct:colorchange',updateSummary);
    sizes.forEach(field=>field.addEventListener('input',updateSummary));
    quote.addEventListener('reset',()=>queueMicrotask(()=>{syncAddress();updatePositions()}));
    syncAddress();updatePositions();
    let requestKey = crypto.randomUUID();
    quote.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled || quote.elements.company_email.value) return;
      const show = (message, kind) => {
        result.className = 'form-result ' + kind;
        result.textContent = message;
      };
      if (!quote.elements.color.value) return show('Select a garment color.', 'error');
      if (qty() < 12 || qty() > 1000) return show('Enter a total of 12 to 1,000 pieces.', 'error');
      if (quote.elements.front.value === 'None' && quote.elements.back.value === 'None') return show('Select a front or back print placement.', 'error');
      const artworkSize = ['frontArtwork', 'backArtwork'].reduce((total, name) => {
        const field = quote.elements[name];
        return total + (field.disabled ? 0 : (field.files[0]?.size || 0));
      }, 0);
      if (artworkSize > 10 * 1024 * 1024) return show('Combined artwork must be 10 MB or smaller.', 'error');
      quote.elements.address.value=buildAddress();
      const data = new FormData(quote);
      data.set('requestKey', requestKey);
      submit.disabled = true;
      submit.textContent = 'Sending request…';
      show('', '');
      try {
        if(window.octDesignStudio)await window.octDesignStudio.prepare(data);
        const response = await fetch(quote.action, {method:'POST', body:data});
        const receipt = await response.json();
        if (!response.ok || !receipt.request_id) throw new Error(receipt.error || 'Please try again.');
        requestKey = crypto.randomUUID();
        if (!receipt.existing) window.octAnalytics?.lead('quote');
        quote.dispatchEvent(new CustomEvent('oct:quote-submitted'));
        quote.reset();
        show('Request ' + receipt.request_id + ' received. '+(receipt.email?.customer_sent?'A confirmation was sent to your email. ':'Your request is saved; no confirmation email has been sent yet. ')+'Our team will review your details and prepare the estimate. You can follow this request in My Account.', 'ok');
      } catch (error) {
        show('Unable to send your request. ' + (error instanceof SyntaxError ? 'Please try again or contact info@orlandocustomtees.com.' : error.message), 'error');
      } finally {
        submit.disabled = false;
        submit.innerHTML = label;
      }
    });
  }
})();

/* OCT Sr. Lhama — customer sales chat, isolated from checkout and pricing. */
(function(){
 'use strict';
 function init(){
  if(document.getElementById('oct-llama-widget'))return;
  const chosen=new URLSearchParams(location.search).get('lang');
  const lang=location.pathname.startsWith('/pt/')?'pt':location.pathname.startsWith('/es/')?'es':['en','pt','es'].includes(chosen)?chosen:(document.documentElement.lang||'en').slice(0,2);
  const copy={
   en:{name:'Sr. Lhama',sub:'Virtual apparel guide',hello:'Hi! I’m Sr. Lhama. 🦙 Let’s find the right custom apparel for your team. What can I help you with?',open:'Chat with Sr. Lhama',close:'Close chat',input:'Type your question…',send:'Send',privacy:'Messages are saved for support and may be processed by AI. Do not share card details, passwords or sensitive information.',link:'Privacy policy',quick:['Get a quote','Find the right shirt','Production & rush','Shipping','Talk to a person'],actions:{quote:'Open live quote calculator',catalog:'Explore apparel',portal:'My Account',contact:'Contact our team',design:'Open quote & Design Studio'},pending:'Thinking…',error:'Chat is temporarily unavailable. Please use our contact page.',limit:'The chat limit has been reached. Our team can still help.',newChat:'New conversation',newConfirm:'Start a new conversation? You will no longer see this chat in this browser.',refresh:'Refresh replies',human:'Our team has been notified in the dashboard. Check back for a reply.',staff:'OCT team',guide:'Guided support',ai:'AI assistant'},
   pt:{name:'Sr. Lhama',sub:'Assistente virtual de vestuário',hello:'Olá! Eu sou o Sr. Lhama. 🦙 Vamos encontrar a peça ideal para sua equipe? Como posso ajudar?',open:'Conversar com Sr. Lhama',close:'Fechar chat',input:'Digite sua pergunta…',send:'Enviar',privacy:'As mensagens ficam salvas para atendimento e podem ser processadas por IA. Não envie dados de cartão, senhas ou informações sensíveis.',link:'Política de privacidade',quick:['Fazer orçamento','Escolher camiseta','Prazo e urgência','Frete','Falar com atendente'],actions:{quote:'Abrir calculadora de orçamento',catalog:'Explorar vestuário',portal:'Minha conta',contact:'Falar com nossa equipe',design:'Abrir orçamento e Design Studio'},pending:'Respondendo…',error:'Chat temporariamente indisponível. Use nossa página de contato.',limit:'Limite do chat atingido. Nossa equipe pode ajudar.',newChat:'Nova conversa',newConfirm:'Iniciar nova conversa? Você não verá mais este chat neste navegador.',refresh:'Atualizar respostas',human:'Nossa equipe recebeu a sinalização no painel. Volte para conferir uma resposta.',staff:'Equipe OCT',guide:'Atendimento guiado',ai:'Assistente IA'},
   es:{name:'Sr. Lhama',sub:'Asistente virtual de prendas',hello:'¡Hola! Soy el Sr. Lhama. 🦙 Busquemos la prenda ideal para tu equipo. ¿Cómo puedo ayudarte?',open:'Chatear con Sr. Lhama',close:'Cerrar chat',input:'Escribe tu pregunta…',send:'Enviar',privacy:'Los mensajes se guardan para atención y pueden ser procesados por IA. No compartas datos de tarjeta, contraseñas ni información sensible.',link:'Política de privacidad',quick:['Solicitar presupuesto','Elegir camiseta','Plazos y urgencia','Envío','Hablar con una persona'],actions:{quote:'Abrir calculadora de presupuesto',catalog:'Explorar prendas',portal:'Mi cuenta',contact:'Contactar a nuestro equipo',design:'Abrir presupuesto y Design Studio'},pending:'Respondiendo…',error:'El chat no está disponible temporalmente. Utiliza nuestra página de contacto.',limit:'Se alcanzó el límite del chat. Nuestro equipo puede ayudarte.',newChat:'Nueva conversación',newConfirm:'¿Iniciar otra conversación? Ya no verás este chat en el navegador.',refresh:'Actualizar respuestas',human:'Nuestro equipo recibió la solicitud en el panel. Regresa para consultar una respuesta.',staff:'Equipo OCT',guide:'Atención guiada',ai:'Asistente IA'}
  }[lang]||null;
  if(!copy)return;
  const base=lang==='en'?'/':'/'+lang+'/',key='oct-llama-chat-session-v1';
  let session;try{session=localStorage.getItem(key)}catch{}
  function getSession(){if(!session){session=crypto.randomUUID();try{localStorage.setItem(key,session)}catch{}}return session;}
  const el=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
  const button=(label,cls)=>{const e=el('button',cls,label);e.type='button';return e;};
  const root=el('div','oct-llama-widget');root.id='oct-llama-widget';
  const launcher=button('','oct-llama-launcher');launcher.setAttribute('aria-label',copy.open);launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-controls','oct-llama-panel');
  const avatar=()=>{const img=el('img','oct-llama-avatar');img.src='/assets/images/hero-llama-showroom.webp';img.alt='';img.width=56;img.height=56;return img;};
  launcher.append(avatar(),el('span','oct-llama-launch-text',copy.name),el('span','oct-llama-launch-bubble','✦'));
  const panel=el('section','oct-llama-panel');panel.id='oct-llama-panel';panel.hidden=true;panel.setAttribute('aria-label',copy.open);
  const head=el('div','oct-llama-head'),titles=el('div','oct-llama-titles');titles.append(el('strong','',copy.name),el('small','',copy.sub));head.append(avatar(),titles);
  const close=button('×','oct-llama-close');close.setAttribute('aria-label',copy.close);head.append(close);
  const toolbar=el('div','oct-llama-toolbar'),badge=el('span','oct-llama-badge',copy.guide),refresh=button('↻ '+copy.refresh,'oct-llama-tool'),restart=button(copy.newChat,'oct-llama-tool');toolbar.append(badge,refresh,restart);
  const transcript=el('div','oct-llama-transcript');transcript.setAttribute('role','log');transcript.setAttribute('aria-live','polite');
  const chips=el('div','oct-llama-chips');copy.quick.forEach(q=>{const b=button(q,'oct-llama-chip');b.onclick=()=>send(q);chips.append(b);});
  const status=el('p','oct-llama-status');status.setAttribute('role','status');
  const form=el('form','oct-llama-form'),input=el('textarea','oct-llama-input');input.placeholder=copy.input;input.maxLength=1000;input.rows=2;input.setAttribute('aria-label',copy.input);
  const sendButton=el('button','oct-llama-send','➤');sendButton.type='submit';sendButton.setAttribute('aria-label',copy.send);form.append(input,sendButton);
  const privacy=el('p','oct-llama-privacy',copy.privacy+' '),privacyLink=el('a','',copy.link);privacyLink.href=base+'privacy.html';privacy.append(privacyLink);
  panel.append(head,toolbar,transcript,chips,status,form,privacy);root.append(launcher,panel);document.body.append(root);
  const url='https://xemugzorxsmzmuuiidgu.supabase.co/functions/v1/oct-llama-chat';
  const anon="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhlbXVnem9yeHNtem11dWlpZGd1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTc2NDAsImV4cCI6MjExMDMzMzY0MH0.o0eJH0PI8UuEri7V4NAsSfy6eN1w3WMu8iu8wUEyuWo";
  let busy=false,timer=null,lastFingerprint='';
  function linkFor(action,product){const paths={quote:'quote.html',catalog:'apparel.html',portal:'customer.html',contact:'contact.html',design:'quote.html'};if(!paths[action])return null;let href=(action==='portal'?'/':base)+paths[action];if(action==='portal'&&lang!=='en')href+='?lang='+lang;if(product&&(action==='quote'||action==='design'))href+='?product='+encodeURIComponent(product);return href;}
  function bubble(role,content,action,product){
   const block=el('div','oct-llama-message '+(role==='user'?'oct-llama-user':'oct-llama-other'));
   if(role==='staff')block.append(el('small','oct-llama-staff',copy.staff));
   block.append(el('div','oct-llama-message-text',content));
   const href=linkFor(action,product);if(href){const a=el('a','oct-llama-action',copy.actions[action]+' →');a.href=href;block.append(a);}
   transcript.append(block);transcript.scrollTop=transcript.scrollHeight;
  }
  function showMessages(messages){const fingerprint=JSON.stringify(messages.map(m=>[m.id,m.content]));if(fingerprint===lastFingerprint&&transcript.childElementCount)return;lastFingerprint=fingerprint;transcript.replaceChildren();bubble('assistant',copy.hello);for(const m of messages)bubble(m.role,m.content,m.action,m.product);}
  showMessages([]);
  async function api(body){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',apikey:anon,Authorization:'Bearer '+anon},body:JSON.stringify({...body,session:getSession()}),signal:AbortSignal.timeout(25000)});if(!r.ok){const e=new Error('Chat error');e.status=r.status;throw e;}return await r.json();}
  async function read(){if(!session||busy||panel.hidden)return;try{const r=await api({type:'read'});if(!busy&&!panel.hidden){showMessages(r.messages||[]);if(r.status==='human')status.textContent=copy.human;}}catch{/* Preserve visible transcript if network is unavailable. */}}
  async function send(value){
   const message=String(value||'').trim();if(!message||busy)return;
   busy=true;input.value='';sendButton.disabled=true;chips.querySelectorAll('button').forEach(b=>b.disabled=true);bubble('user',message);status.textContent=copy.pending;
   try{const r=await api({type:'message',language:lang,message,consent:true});bubble('assistant',r.reply.text,r.reply.action,r.reply.product);badge.textContent=r.mode==='ai'?copy.ai:copy.guide;status.textContent=r.status==='human'?copy.human:'';}
   catch(e){bubble('assistant',e.status===429?copy.limit:copy.error,'contact');status.textContent='';}
   finally{busy=false;sendButton.disabled=false;chips.querySelectorAll('button').forEach(b=>b.disabled=false);lastFingerprint='';input.focus();}
  }
  form.onsubmit=e=>{e.preventDefault();send(input.value)};
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(input.value)}});
  function closeChat(){panel.hidden=true;launcher.hidden=false;launcher.setAttribute('aria-expanded','false');clearInterval(timer);timer=null;launcher.focus();}
  launcher.onclick=()=>{panel.hidden=false;launcher.hidden=true;launcher.setAttribute('aria-expanded','true');read();timer=setInterval(read,20000);input.focus()};
  close.onclick=closeChat;panel.addEventListener('keydown',e=>{if(e.key==='Escape')closeChat()});
  refresh.onclick=read;
  restart.onclick=()=>{if(busy||!confirm(copy.newConfirm))return;session=null;try{localStorage.removeItem(key)}catch{}status.textContent='';badge.textContent=copy.guide;lastFingerprint='';showMessages([]);input.focus()};
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
