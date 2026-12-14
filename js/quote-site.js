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
    const params = new URLSearchParams(location.search);
    const product = quote.elements.product;
    const retiredProducts = new Set([
      'custom hoodie', 'custom cap', 'work uniforms', 'team workwear', 'not sure / need a recommendation',
    ]);
    window.octEnsureQuoteProductOption = name => {
      if (typeof name !== 'string' || !name.trim() || retiredProducts.has(name.trim().toLowerCase())) return false;
      if (![...product.options].some(option => option.value === name)) {
        product.add(new Option(name, name));
      }
      return true;
    };
    const requestedProduct = params.get('product');
    if (window.octEnsureQuoteProductOption(requestedProduct)) product.value = requestedProduct;
    const manufacturer=quote.querySelector('#octGarmentBrand');
    if (manufacturer) {
      const logo=manufacturer.querySelector('img');
      const brands=[
        [/^gildan\b/i, 'Gildan', 'gildan.webp'],
        [/^next\s+level\b/i, 'Next Level Apparel', 'next-level.webp'],
        [/^bella\s*\+\s*canvas\b/i, 'BELLA+CANVAS', 'bella-canvas.svg'],
        [/^team\s*365\b/i, 'Team 365', 'team-365.webp'],
        [/^core\s*365\b/i, 'Core 365', 'core-365.webp'],
        [/^flexfit\b/i, 'Flexfit', 'flexfit.webp'],
        [/^yupoong\b/i, 'Yupoong', 'yupoong.webp'],
        [/^valucap\b/i, 'Valucap', 'valucap.webp'],
      ];
      function showManufacturer() {
        const model=product.value.trim().replace(/^custom cap:\s*/i, '');
        const brand=brands.find(([prefix]) => prefix.test(model));
        manufacturer.hidden=!brand;
        if (!brand) {
          logo.removeAttribute('src');
          logo.alt='';
          return;
        }
        const [,name,asset]=brand;
        logo.alt=name;
        logo.src='/assets/apparel-brands/' + asset;
      }
      product.addEventListener('change',showManufacturer);
      quote.addEventListener('reset',() => queueMicrotask(showManufacturer));
      showManufacturer();
    }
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
    const currentSizes = () => [...quote.querySelectorAll('input[name^="size-"]:not(:disabled)')];
    const qty = () => currentSizes().reduce((n, field) => n + Number(field.value), 0);
    const updateTotal = () => { if (sum) sum.textContent = qty() + ' pieces'; };
    const placement = window.octQuotePositions;
    const getPosition = placement.setup(quote);
    const sizeLabel=()=>currentSizes().filter(field=>Number(field.value)>0).map(field=>field.name.slice(5)+': '+field.value).join(' / ');
    const escapeHtml=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const summary=document.getElementById('octLiveSummary');
    function updateSummary(){
      updateTotal();
      if(!summary)return;
      const product=quote.elements.product?.value||'Choose a garment';
      const color=quote.elements.color?.value||'Select a color';
      const delivery=quote.elements.delivery?.value==='shipping'?'Ship to my address':'Local pickup';
      const design = window.octCustomArtwork?.active() ? window.octCustomArtwork.snapshot() : null;
      const prints = design ? [['Artwork', design.prints.map(p => p.width + ' × ' + p.height + ' in').join(' · ') || 'Add artwork']]
        : [['Front print',quote.elements.front.value],['Back print',quote.elements.back.value]];
      const rows=[['Garment',product],['Color',color],...prints,['Quantity',qty()+' pieces'],['Sizes',sizeLabel()||'Select sizes'],['Fulfillment',delivery]];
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
    quote.addEventListener('oct:custom-quote-change', updateSummary);
    quote.addEventListener('input', event => {if(event.target.name?.startsWith('size-'))updateSummary();});
    quote.addEventListener('reset',()=>queueMicrotask(()=>{syncAddress();updatePositions()}));
    syncAddress();updatePositions();
    let requestKey = crypto.randomUUID();
    quote.addEventListener('submit', async event => {
      event.preventDefault();
      const checkout=window.octCheckout;
      if(checkout&&!checkout.acceptsSubmit()){checkout.advance();return;}
      if (submit.disabled || quote.elements.company_email.value) return;
      const show = (message, kind) => {
        result.className = 'form-result ' + kind;
        result.textContent = message;
      };
      if (!quote.elements.color.value) return show('Select a garment color.', 'error');
      if (qty() < 12 || qty() > 1000) return show('Enter a total of 12 to 1,000 pieces.', 'error');
      const customArtwork = window.octCustomArtwork?.active() ? window.octCustomArtwork : null;
      if (customArtwork ? !customArtwork.snapshot().prints.length : quote.elements.front.value === 'None' && quote.elements.back.value === 'None') return show('Add at least one print.', 'error');
      const artworkSize = ['frontArtwork', 'backArtwork'].reduce((total, name) => {
        const field = quote.elements[name];
        return total + (field.disabled ? 0 : (field.files[0]?.size || 0));
      }, 0);
      if (artworkSize > 10 * 1024 * 1024) return show('Combined artwork must be 10 MB or smaller.', 'error');
      quote.elements.address.value=buildAddress();
      const data = new FormData(quote);
      if (customArtwork) customArtwork.prepare(data);
      data.set('requestKey', requestKey);
      checkout?.setIntent(data,requestKey);
      checkout?.setBusy(true);
      submit.disabled = true;
      submit.textContent = data.has('checkout_method')?'Saving your order…':'Sending request…';
      show('', '');
      try {
        if(!customArtwork&&window.octDesignStudio)await window.octDesignStudio.prepare(data);
        const response = await fetch(quote.action, {method:'POST', body:data});
        const receipt = await response.json();
        if (!response.ok || !receipt.request_id) throw new Error(checkout?.error(receipt.code) || receipt.error || 'Please try again.');
        const processed=checkout?.handled(receipt,requestKey);
        requestKey = crypto.randomUUID();
        if (!receipt.existing) {
          if (processed) window.octAnalytics?.orderSaved();
          else if (receipt.request_id !== 'RECEIVED') window.octAnalytics?.lead('quote');
        }
        quote.dispatchEvent(new CustomEvent('oct:quote-submitted'));
        if(processed)return;
        quote.reset();
        checkout?.reset();
        show('Request ' + receipt.request_id + ' received. '+(receipt.email?.customer_sent?'A confirmation was sent to your email. ':'Your request is saved; no confirmation email has been sent yet. ')+'Our team will review your details and prepare the estimate. You can follow this request in My Account.', 'ok');
      } catch (error) {
        checkout?.submissionFailed?.(requestKey);
        show('Unable to send your request. ' + (error instanceof SyntaxError ? 'Please try again or contact info@orlandocustomtees.com.' : error.message), 'error');
      } finally {
        if(checkout)checkout.setBusy(false);
        else {submit.disabled=false;submit.innerHTML=label;}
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
  const pageLang=(document.documentElement.lang||'en').slice(0,2);
  const lang=location.pathname.startsWith('/pt/')?'pt':location.pathname.startsWith('/es/')?'es':['en','pt','es'].includes(chosen)?chosen:['en','pt','es'].includes(pageLang)?pageLang:'en';
  const all={
   en:{sub:'Your custom apparel assistant',hello:'Hi! I’m Sr. Lhama, your AI apparel assistant. 🦙 I can answer questions and help plan your order. You can ask for a human agent anytime.',open:'Chat with Sr. Lhama',close:'Close chat',input:'Ask Sr. Lhama…',send:'Send',privacy:'Messages are saved for support and may be processed by AI. Do not share card details, passwords or sensitive information.',link:'Privacy policy',actions:{quote:'Open live quote calculator',catalog:'Explore apparel',portal:'My Account',contact:'Contact our team',design:'Open quote & Design Studio'},pending:'Responding…',error:'Chat is temporarily unavailable. Please use our contact page.',limit:'The chat limit has been reached. Our team can still help.',newChat:'New chat',newConfirm:'Start a new conversation? You will no longer see this chat in this browser.',refresh:'Refresh replies',human:'Our team has been notified. Check back for a reply.',staff:'OCT team',humanBadge:'Human support',humanConnected:'You’re chatting with our team. Replies appear here automatically.',resolved:'This conversation was closed. Send a message to start again.',guide:'Guided support',ai:'AI assistant',greeting:'Hi, I’m Sr. Lhama!',intro:'The right apparel. The right answers.',start:'Let’s chat',home:'Home',messages:'Chat',help:'Help',choose:'How can I help you?',cards:[['quote','Get a free quote','Instant pricing for your team'],['catalog','Find the right apparel','Shirts, uniforms & more'],['design','Design Studio','Create your custom look'],['portal','My Account & orders','Secure order tracking'],['rush','Production & rush','Turnaround and deadlines'],['shipping','Shipping & pickup','Find delivery options'],['human','Talk to our team','Request personal support']],prompts:{catalog:'Find the right shirt',rush:'Production & rush',shipping:'Shipping',human:'Talk to a person'},support:'How can we help?',supportIntro:'Choose a topic or send a message to our team.',resume:'Open your conversation',closeShort:'Minimize',back:'Back to home',privacyShort:'Privacy & chat safety',welcome:'Need help with custom apparel?'},
   pt:{sub:'Seu assistente de vestuário personalizado',hello:'Olá! Sou o Sr. Lhama, seu assistente de inteligência artificial. 🦙 Posso tirar suas dúvidas e ajudar a montar o pedido ideal. Você pode pedir para falar com um atendente a qualquer momento.',open:'Conversar com Sr. Lhama',close:'Fechar chat',input:'Pergunte ao Sr. Lhama…',send:'Enviar',privacy:'As mensagens ficam salvas para atendimento e podem ser processadas por IA. Não envie dados de cartão, senhas ou informações sensíveis.',link:'Política de privacidade',actions:{quote:'Abrir calculadora de orçamento',catalog:'Explorar vestuário',portal:'Minha conta',contact:'Falar com nossa equipe',design:'Abrir orçamento e Design Studio'},pending:'Respondendo…',error:'Chat temporariamente indisponível. Use nossa página de contato.',limit:'Limite do chat atingido. Nossa equipe pode ajudar.',newChat:'Nova conversa',newConfirm:'Iniciar nova conversa? Você não verá mais este chat neste navegador.',refresh:'Atualizar respostas',human:'Nossa equipe recebeu a sinalização. Volte para conferir uma resposta.',staff:'Equipe OCT',humanBadge:'Atendimento humano',humanConnected:'Você está conversando com nossa equipe. As respostas aparecem aqui automaticamente.',resolved:'Este atendimento foi encerrado. Envie uma mensagem para começar novamente.',guide:'Atendimento guiado',ai:'Assistente IA',greeting:'Olá, sou o Sr. Lhama!',intro:'A peça certa. A resposta certa.',start:'Vamos conversar',home:'Início',messages:'Chat',help:'Ajuda',choose:'Como posso ajudar?',cards:[['quote','Orçamento grátis','Preço instantâneo para sua equipe'],['catalog','Encontre a peça ideal','Camisetas, uniformes e mais'],['design','Estúdio de design','Crie seu visual personalizado'],['portal','Minha conta e pedidos','Rastreamento seguro'],['rush','Produção e urgência','Prazos de produção'],['shipping','Frete e retirada','Opções de entrega'],['human','Fale com nossa equipe','Solicite atendimento humano']],prompts:{catalog:'Escolher camiseta',rush:'Prazo e urgência',shipping:'Frete',human:'Falar com atendente'},support:'Como podemos ajudar?',supportIntro:'Escolha um assunto ou envie uma mensagem para nossa equipe.',resume:'Abrir sua conversa',closeShort:'Minimizar',back:'Voltar ao início',privacyShort:'Privacidade e segurança',welcome:'Precisa de ajuda com suas camisetas?'},
   es:{sub:'Tu asistente de ropa personalizada',hello:'¡Hola! Soy Sr. Lhama, tu asistente de inteligencia artificial. 🦙 Puedo resolver tus dudas y ayudarte a preparar tu pedido. Puedes pedir hablar con un agente en cualquier momento.',open:'Chatear con Sr. Lhama',close:'Cerrar chat',input:'Pregunta a Sr. Lhama…',send:'Enviar',privacy:'Los mensajes se guardan para atención y pueden ser procesados por IA. No compartas datos de tarjeta, contraseñas ni información sensible.',link:'Política de privacidad',actions:{quote:'Abrir calculadora de presupuesto',catalog:'Explorar prendas',portal:'Mi cuenta',contact:'Contactar a nuestro equipo',design:'Abrir presupuesto y Design Studio'},pending:'Respondiendo…',error:'El chat no está disponible temporalmente. Utiliza nuestra página de contacto.',limit:'Se alcanzó el límite del chat. Nuestro equipo puede ayudarte.',newChat:'Nueva conversación',newConfirm:'¿Iniciar otra conversación? Ya no verás este chat en el navegador.',refresh:'Actualizar respuestas',human:'Nuestro equipo recibió la solicitud. Regresa para consultar una respuesta.',staff:'Equipo OCT',humanBadge:'Atención humana',humanConnected:'Estás conversando con nuestro equipo. Las respuestas aparecen aquí automáticamente.',resolved:'Esta conversación fue cerrada. Envía un mensaje para comenzar otra vez.',guide:'Atención guiada',ai:'Asistente IA',greeting:'¡Hola, soy Sr. Lhama!',intro:'La prenda correcta. La respuesta correcta.',start:'Hablemos',home:'Inicio',messages:'Chat',help:'Ayuda',choose:'¿Cómo puedo ayudarte?',cards:[['quote','Presupuesto gratis','Precio instantáneo para tu equipo'],['catalog','Encuentra la prenda ideal','Camisetas, uniformes y más'],['design','Estudio de diseño','Crea tu estilo personalizado'],['portal','Mi cuenta y pedidos','Seguimiento seguro'],['rush','Producción y urgencia','Plazos de producción'],['shipping','Envío y recogida','Opciones de entrega'],['human','Habla con nuestro equipo','Solicita atención humana']],prompts:{catalog:'Elegir camiseta',rush:'Plazos y urgencia',shipping:'Envío',human:'Hablar con una persona'},support:'¿Cómo podemos ayudarte?',supportIntro:'Elige un tema o envía un mensaje a nuestro equipo.',resume:'Abrir tu conversación',closeShort:'Minimizar',back:'Volver al inicio',privacyShort:'Privacidad y seguridad',welcome:'¿Necesitas ayuda con prendas personalizadas?'}
  };
  const life={
 en:{nameTitle:'What is your name?',nameHint:'Let us personalize your support.',nameLabel:'Your name',next:'Continue',emailGreeting:n=>'Nice to meet you, '+n+'!',emailHint:'Which email should we use if you request a copy of this chat?',emailLabel:'Email address',skip:'Skip email',saving:'Saving…',bad:'Please check your details and try again.',end:'End chat',endTitle:'Before you go…',endHint:'Thank you for chatting with us. Your feedback helps us improve.',phone:'Phone number (optional)',rating:'Rate your experience',score:['Choose a rating','1 – Poor','2 – Fair','3 – Good','4 – Very good','5 – Excellent'],copy:'Email me a copy of this conversation',finish:'Finish support',cancel:'Back to chat',thanks:'Thank you for your feedback!',saved:'Your conversation has been saved.',sent:'Your requested copy was accepted for email delivery.',failed:'Your conversation was saved, but the email could not be sent. Please contact our team.',pending:'Your copy is being processed.',new:'Start a new chat',waiting:'Waiting for our team to accept your chat.',accepted:'Our team accepted your chat. You can send your message now.',hello:n=>'Hi, '+n+'! Welcome to Orlando Custom Tees. I’m Sr. Lhama, your AI apparel assistant. I’m here to answer your questions and help you create the perfect custom apparel. If you prefer to speak with a person at any time, just ask for a human agent. What can I help you with today?',private:'We save these details for support. Email copies are sent only when you request them.'},
 pt:{nameTitle:'Qual é o seu nome?',nameHint:'Vamos personalizar seu atendimento.',nameLabel:'Seu nome',next:'Continuar',emailGreeting:n=>'Prazer, Sr(a). '+n+'!',emailHint:'Qual é o seu e-mail caso você queira receber uma cópia deste atendimento?',emailLabel:'Endereço de e-mail',skip:'Continuar sem e-mail',saving:'Salvando…',bad:'Confira os dados e tente novamente.',end:'Encerrar',endTitle:'Antes de encerrar…',endHint:'Obrigado por falar conosco! Sua avaliação nos ajuda a melhorar.',phone:'Telefone (opcional)',rating:'Avalie seu atendimento',score:['Selecione uma nota','1 – Ruim','2 – Regular','3 – Bom','4 – Muito bom','5 – Excelente'],copy:'Quero receber uma cópia do atendimento por e-mail',finish:'Finalizar atendimento',cancel:'Voltar ao chat',thanks:'Obrigado por sua avaliação!',saved:'Seu histórico foi salvo.',sent:'A cópia solicitada foi aceita para envio por e-mail.',failed:'Seu histórico foi salvo, mas não foi possível enviar o e-mail. Entre em contato com nossa equipe.',pending:'Sua cópia está sendo processada.',new:'Iniciar novo atendimento',waiting:'Aguardando nossa equipe aceitar seu atendimento.',accepted:'Nossa equipe aceitou seu atendimento. Pode enviar sua mensagem.',hello:n=>'Olá, '+n+'! Seja bem-vindo à Orlando Custom Tees. Sou o Sr. Lhama, seu assistente de inteligência artificial. Estou aqui para tirar suas dúvidas e ajudar a montar o pedido ideal. Se preferir falar com uma pessoa a qualquer momento, basta pedir para falar com um atendente. Como posso ajudar hoje?',private:'Salvamos esses dados para atendimento. A cópia por e-mail só é enviada quando você solicita.'},
 es:{nameTitle:'¿Cuál es tu nombre?',nameHint:'Personalicemos tu atención.',nameLabel:'Tu nombre',next:'Continuar',emailGreeting:n=>'¡Encantado de conocerte, '+n+'!',emailHint:'¿Qué correo debemos usar si solicitas una copia de este chat?',emailLabel:'Correo electrónico',skip:'Continuar sin correo',saving:'Guardando…',bad:'Verifica los datos e inténtalo nuevamente.',end:'Finalizar',endTitle:'Antes de irte…',endHint:'¡Gracias por conversar con nosotros! Tu opinión nos ayuda a mejorar.',phone:'Teléfono (opcional)',rating:'Califica la atención',score:['Selecciona una nota','1 – Mala','2 – Regular','3 – Buena','4 – Muy buena','5 – Excelente'],copy:'Envíame una copia de esta conversación por correo',finish:'Finalizar atención',cancel:'Volver al chat',thanks:'¡Gracias por tu valoración!',saved:'Tu conversación se guardó.',sent:'La copia solicitada fue aceptada para el envío por correo.',failed:'La conversación se guardó, pero no pudimos enviar el correo. Contacta a nuestro equipo.',pending:'Tu copia se está procesando.',new:'Iniciar una nueva conversación',waiting:'Esperando que nuestro equipo acepte tu conversación.',accepted:'Nuestro equipo aceptó tu conversación. Puedes enviar tu mensaje.',hello:n=>'¡Hola, '+n+'! Bienvenido a Orlando Custom Tees. Soy Sr. Lhama, tu asistente de inteligencia artificial. Estoy aquí para resolver tus dudas y ayudarte a crear el pedido ideal. Si prefieres hablar con una persona en cualquier momento, solo pide hablar con un agente. ¿Cómo puedo ayudarte hoy?',private:'Guardamos estos datos para atención. Solo enviamos una copia cuando la solicitas.'}
  }[lang]||null;
  const filesCopy={
   en:{attach:'Attach artwork or photo',types:'JPG, PNG, GIF, WEBP, PDF, SVG, AI, EPS, PSD, TIFF · up to 10 MB',sending:'Uploading your file…',bad:'File not supported, too large, or upload limit reached. Use a supported file up to 10 MB.',download:'Download attachment',downloadFailed:'Unable to download this file.',notification:'New reply from OCT',sound:'Enable chat sound',uploaded:'File received. Our team will review it.'},
   pt:{attach:'Anexar arte ou foto',types:'JPG, PNG, GIF, WEBP, PDF, SVG, AI, EPS, PSD, TIFF · até 10 MB',sending:'Enviando seu arquivo…',bad:'Arquivo não suportado, muito grande ou limite atingido. Use um formato permitido de até 10 MB.',download:'Baixar anexo',downloadFailed:'Não foi possível baixar o arquivo.',notification:'Nova resposta da OCT',sound:'Ativar som do chat',uploaded:'Arquivo recebido. Nossa equipe irá analisá-lo.'},
   es:{attach:'Adjuntar diseño o foto',types:'JPG, PNG, GIF, WEBP, PDF, SVG, AI, EPS, PSD, TIFF · hasta 10 MB',sending:'Enviando tu archivo…',bad:'Archivo no admitido, demasiado grande o límite alcanzado. Usa un formato permitido de hasta 10 MB.',download:'Descargar archivo',downloadFailed:'No se pudo descargar el archivo.',notification:'Nueva respuesta de OCT',sound:'Activar sonido del chat',uploaded:'Archivo recibido. Nuestro equipo lo revisará.'}
  }[lang];
  const copy=all[lang]||all.en,base=lang==='en'||!all[lang]?'/':'/'+lang+'/',key='oct-llama-chat-session-v1';
  let session;try{session=localStorage.getItem(key)}catch{}
  function getSession(){if(!session){session=crypto.randomUUID();try{localStorage.setItem(key,session)}catch{}}return session;}
  const el=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
  const button=(label,cls)=>{const e=el('button',cls,label);e.type='button';return e;};
  const icons={home:'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',messages:'M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l2-5a8.5 8.5 0 1 1 15-3.5z',help:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 4h.01',quote:'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5',catalog:'M8 3 3 6l-1 5 5 2v8h10v-8l5-2-1-5-5-3a4 4 0 0 1-8 0z',design:'M13 3 3 13v8h8L21 11l-8-8zM10 6l8 8M3 13l8 8',portal:'M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10M3 22v-3a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6v3',rush:'M13 2 4 13h7l-1 9 10-12h-8z',shipping:'M3 6h12v12H3zM15 10h4l3 4v4h-7zM7 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4',human:'M3 14v-3a9 9 0 0 1 18 0v3M3 12h3v6H3zM18 12h3v6h-3zM20 18c0 3-3 3-7 3',arrow:'M9 5l7 7-7 7',close:'M6 6l12 12M18 6 6 18',send:'M12 19V5m-6 6 6-6 6 6'};
  function icon(name){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.9');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('aria-hidden','true');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',icons[name]||icons.messages);s.append(p);return s;}
  const mascot=(cls)=>{const img=el('img',cls);img.src='/assets/images/sr-lhama-chat.webp';img.alt='';img.decoding='async';img.width=240;img.height=240;return img;};
  const choiceCopy=({en:{greeting:'Hi! I’m Sr. Lhama.',question:'How would you like to talk to me?',chat:'Live chat',voice:'Voice call',tap:'Chat or call',pause:'Pause mascot animation',play:'Play mascot animation'},pt:{greeting:'Olá! Eu sou o Sr. Lhama.',question:'Como você prefere falar comigo?',chat:'Chat por texto',voice:'Ligação por voz',tap:'Chat ou voz',pause:'Pausar animação',play:'Reproduzir animação'},es:{greeting:'¡Hola! Soy Sr. Lhama.',question:'¿Cómo prefieres hablar conmigo?',chat:'Chat en vivo',voice:'Llamada de voz',tap:'Chat o llamada',pause:'Pausar animación',play:'Reproducir animación'}})[lang];
  const root=el('div','oct-llama-widget');root.id='oct-llama-widget';
  const launcher=button('','oct-llama-launcher');launcher.setAttribute('aria-label',copy.open);launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-controls','oct-llama-panel');
  const launchCopy=el('span','oct-llama-launch-copy');launchCopy.append(el('strong','','Sr. Lhama'),el('small','',copy.welcome));
  const launchIcon=el('span','oct-llama-launch-bubble');launchIcon.append(icon('messages'));const unreadMark=el('span','oct-llama-unread','0');unreadMark.hidden=true;launcher.append(mascot('oct-llama-launch-mascot'),launchCopy,launchIcon,unreadMark);
  const panel=el('section','oct-llama-panel');panel.id='oct-llama-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label',copy.open);
  const header=el('header','oct-llama-head'),avatar=mascot('oct-llama-avatar'),title=el('div','oct-llama-titles');title.append(el('strong','','Sr. Lhama'),el('small','',copy.sub));
  const close=button('','oct-llama-close');close.setAttribute('aria-label',copy.close);close.append(icon('close'));header.append(avatar,title,close);
  const home=el('div','oct-llama-screen oct-llama-home'),hero=el('div','oct-llama-hero'),heroText=el('div','oct-llama-hero-text');
  heroText.append(el('span','oct-llama-kicker','ORLANDO CUSTOM TEES'),el('h2','',choiceCopy.greeting),el('p','',choiceCopy.question));
  const channelChoices=el('div','oct-llama-channel-choices');const start=button('','oct-llama-primary');start.append(icon('messages'),el('span','',choiceCopy.chat));channelChoices.append(start);heroText.append(channelChoices);hero.append(heroText,mascot('oct-llama-hero-mascot'));
  home.append(hero,el('h3','oct-llama-section-title',copy.choose));
  const cardList=el('div','oct-llama-card-list');home.append(cardList);
  const chat=el('div','oct-llama-screen oct-llama-conversation');chat.hidden=true;
  const toolbar=el('div','oct-llama-toolbar'),badge=el('span','oct-llama-badge',copy.guide),refresh=button('↻ '+copy.refresh,'oct-llama-tool'),restart=button(copy.newChat,'oct-llama-tool'),endChat=button(life?.end||'End chat','oct-llama-tool');const soundTool=button(lang==='pt'?'♫ Testar som':lang==='es'?'♫ Probar sonido':'♫ Test sound','oct-llama-tool oct-llama-sound');soundTool.setAttribute('aria-label',filesCopy.sound);soundTool.title=filesCopy.sound;toolbar.append(badge,soundTool,refresh,endChat,restart);
  const transcript=el('div','oct-llama-transcript');transcript.setAttribute('role','log');transcript.setAttribute('aria-live','polite');
  const status=el('p','oct-llama-status');status.setAttribute('role','status');
  const form=el('form','oct-llama-form'),input=el('textarea','oct-llama-input');input.placeholder=copy.input;input.maxLength=1000;input.rows=1;input.setAttribute('aria-label',copy.input);input.autocomplete='off';
  const sendButton=el('button','oct-llama-send');sendButton.type='submit';sendButton.setAttribute('aria-label',copy.send);sendButton.append(icon('send'));const attach=button('','oct-llama-attach');attach.setAttribute('aria-label',filesCopy.attach);attach.title=filesCopy.types;attach.append(document.createTextNode('📎'));const fileInput=el('input','oct-llama-file-input');fileInput.type='file';fileInput.accept='.jpg,.jpeg,.png,.gif,.webp,.pdf,.svg,.ai,.eps,.psd,.tiff,.tif';fileInput.hidden=true;attach.onclick=()=>{if(!busy)fileInput.click();};fileInput.addEventListener('change',()=>{const file=fileInput.files?.[0];fileInput.value='';if(file)uploadFile(file);});form.append(attach,fileInput,input,sendButton);
  const privacyLink=el('a','oct-llama-conversation-privacy',copy.link);privacyLink.href=base+'privacy.html';
  const privacy=el('p','oct-llama-privacy',copy.privacy+' ');privacy.append(privacyLink);
  const lifecycle=el('div','oct-llama-lifecycle');lifecycle.hidden=true;
  chat.append(toolbar,transcript,status,form,privacy,lifecycle);
  const help=el('div','oct-llama-screen oct-llama-help');help.hidden=true;help.append(el('h2','',copy.support),el('p','oct-llama-help-intro',copy.supportIntro));const helpCards=el('div','oct-llama-card-list');help.append(helpCards);
  const safety=el('div','oct-llama-safety');safety.append(el('strong','',copy.privacyShort),el('p','',copy.privacy));const safetyLink=el('a','',copy.link);safetyLink.href=base+'privacy.html';safety.append(safetyLink);help.append(safety);
  const nav=el('nav','oct-llama-nav');nav.setAttribute('aria-label',copy.open);
  const screens={home,chat,help},navButtons={};let activeScreen='home';
  for(const [view,label,glyph] of [['home',copy.home,'home'],['chat',copy.messages,'messages'],['help',copy.help,'help']]){const b=button('','oct-llama-nav-btn');b.append(icon(glyph),el('span','',label));b.onclick=()=>showScreen(view);navButtons[view]=b;nav.append(b);}
  panel.append(header,home,chat,help,nav);root.append(launcher,panel);document.body.append(root);
  const url='https://xemugzorxsmzmuuiidgu.supabase.co/functions/v1/oct-llama-chat';
  const anon="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhlbXVnem9yeHNtem11dWlpZGd1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTc2NDAsImV4cCI6MjExMDMzMzY0MH0.o0eJH0PI8UuEri7V4NAsSfy6eN1w3WMu8iu8wUEyuWo";
  let busy=false,timer=null,lastFingerprint='',readEpoch=0,returnFocus=null,humanMode=false,lastReadAt=0,profile={name:'',email:'',accepted:false,surveyCompleted:false},currentStatus='open',pendingPrompt=null,lifeView='',lifeBusy=false,loadedProfile=false,staffSession=null,lastStaff=null,unread=0,soundPending=false,audioContext=null,audioBuffer=null,audioLoad=null,readInFlight=false;
  function linkFor(action,product){const paths={quote:'quote.html',catalog:'apparel.html',portal:'customer.html',contact:'contact.html',design:'quote.html'};if(!paths[action])return null;let href=(action==='portal'?'/':base)+paths[action];if(action==='portal'&&lang!=='en')href+='?lang='+lang;if(product&&(action==='quote'||action==='design'))href+='?product='+encodeURIComponent(product);if(action==='design')href+='#quote-garment-preview';return href;}
  // Gemini Live: anonymous, native audio-to-audio, no typed transcript or browser TTS.
  const callCopy=({
   en:{title:'Call Sr. Lhama',desc:'Talk naturally, just like a phone call.',start:'Start voice call',micPending:'Waiting for microphone permission…',activateAudio:'Enable audio and continue',audioBlocked:'Tap below to enable audio and continue the call.',end:'End call',mute:'Mute mic',unmute:'Unmute mic',connect:'Connecting…',listen:'Listening',speak:'Sr. Lhama is speaking',ended:'Call ended',unavailable:'Voice call unavailable right now. Our text chat is ready to help.',permission:'Allow microphone access to make a call.',human:'Talk to our team',quote:'Get a quote',consent:'I am 18 or older, currently in the US, and agree to use voice only for general questions. I will not share names, contact information, addresses, order details or other personal information.',notice:'Google Gemini processes live audio on its free tier and may use it to improve its products, including human review. OCT does not store call audio or transcripts, only an anonymous call record. For personal or order details, use our chat or quote form.',next:'Choose how to continue below.',limit:'Calls are limited to 3 minutes.'},
   pt:{title:'Ligar para o Sr. Lhama',desc:'Converse naturalmente, como em uma ligação.',start:'Iniciar ligação',micPending:'Aguardando a permissão do microfone…',activateAudio:'Ativar áudio e continuar',audioBlocked:'Toque abaixo para ativar o áudio e continuar a ligação.',end:'Desligar',mute:'Silenciar microfone',unmute:'Ativar microfone',connect:'Conectando…',listen:'Ouvindo',speak:'Sr. Lhama está falando',ended:'Ligação encerrada',unavailable:'Ligação indisponível no momento. Nosso chat está pronto para ajudar.',permission:'Permita o acesso ao microfone para fazer a ligação.',human:'Falar com nossa equipe',quote:'Solicitar orçamento',consent:'Tenho 18 anos ou mais, estou nos EUA e concordo em usar a voz somente para perguntas gerais. Não informarei nomes, contatos, endereços, detalhes de pedidos ou outros dados pessoais.',notice:'O Google Gemini processa o áudio ao vivo no plano gratuito e pode utilizá-lo para melhorar seus produtos, inclusive com revisão humana. A OCT não guarda áudio nem transcrição, apenas um registro anônimo da ligação. Para dados pessoais ou pedidos, use o chat ou formulário de orçamento.',next:'Escolha abaixo como continuar.',limit:'Ligações limitadas a 3 minutos.'},
   es:{title:'Llamar a Sr. Lhama',desc:'Conversa naturalmente, como en una llamada.',start:'Iniciar llamada',micPending:'Esperando el permiso del micrófono…',activateAudio:'Activar audio y continuar',audioBlocked:'Toca abajo para activar el audio y continuar la llamada.',end:'Colgar',mute:'Silenciar micrófono',unmute:'Activar micrófono',connect:'Conectando…',listen:'Escuchando',speak:'Sr. Lhama está hablando',ended:'Llamada finalizada',unavailable:'Llamada no disponible ahora. Nuestro chat está listo para ayudarte.',permission:'Permite el acceso al micrófono para llamar.',human:'Hablar con nuestro equipo',quote:'Solicitar cotización',consent:'Tengo 18 años o más, estoy en EE. UU. y acepto usar la voz solo para preguntas generales. No compartiré nombres, contactos, direcciones, datos de pedidos ni otros datos personales.',notice:'Google Gemini procesa el audio en vivo en su plan gratuito y puede usarlo para mejorar sus productos, incluso con revisión humana. OCT no guarda audio ni transcripciones, solo un registro anónimo. Para datos personales o pedidos, usa el chat o el formulario de cotización.',next:'Elige cómo continuar abajo.',limit:'Llamadas limitadas a 3 minutos.'}
  })[lang]||{};
  const callPanel=el('div','oct-llama-screen oct-llama-call');callPanel.hidden=true;screens.call=callPanel;panel.insertBefore(callPanel,nav);
  const callHero=el('div','oct-live-hero');callHero.append(mascot('oct-live-avatar'),el('h2','',callCopy.title),el('p','',callCopy.desc));
  const callStatus=el('p','oct-live-status',callCopy.limit);callStatus.setAttribute('role','status');
  const wave=el('div','oct-live-wave');wave.setAttribute('aria-hidden','true');for(let i=0;i<7;i++)wave.append(el('i'));wave.hidden=true;
  const callTime=el('span','oct-live-timer','00:00');callTime.hidden=true;
  const disclaimer=el('div','oct-live-disclaimer');const policy=el('a','',copy.link);policy.href=base+'privacy.html';const agree=el('input');agree.type='checkbox';const agreeLabel=el('label','oct-live-agree');agreeLabel.append(agree,el('span','',callCopy.consent));disclaimer.append(el('p','',callCopy.notice),policy,agreeLabel);
  const callBegin=button('☎ '+callCopy.start,'oct-live-begin');callBegin.disabled=true;agree.onchange=()=>callBegin.disabled=!agree.checked;
  const callControls=el('div','oct-live-controls');callControls.hidden=true;const muteBtn=button(callCopy.mute,'oct-live-mute'),endBtn=button('☎ '+callCopy.end,'oct-live-end');callControls.append(muteBtn,endBtn);
  const callRoutes=el('div','oct-live-routes'),humanCall=button(callCopy.human,'oct-live-route'),quoteCall=el('a','oct-live-route',callCopy.quote);quoteCall.href=linkFor('quote');callRoutes.append(humanCall,quoteCall);
  callPanel.append(callHero,callStatus,wave,callTime,disclaimer,callBegin,callControls,callRoutes);
  const callOpen=button('','oct-llama-call-entry');callOpen.append(el('span','oct-llama-phone-symbol','☎'),el('span','',choiceCopy.voice));channelChoices.append(callOpen);callOpen.onclick=()=>showScreen('call');
  const callToolbar=button('☎ '+callCopy.title,'oct-llama-tool');toolbar.append(callToolbar);callToolbar.onclick=()=>showScreen('call');
  const liveUrl=url.replace('oct-llama-chat','oct-llama-live');
  let live=null;
  async function liveApi(body,keepalive=false){
   const controller=keepalive?null:new AbortController();
   const timeout=controller?setTimeout(()=>controller.abort(),25000):null;
   try{
    const response=await fetch(liveUrl,{method:'POST',headers:{'Content-Type':'application/json',apikey:anon,Authorization:'Bearer '+anon},body:JSON.stringify(body),keepalive,signal:controller?.signal});
    if(!response.ok)throw Error('live unavailable');
    return await response.json();
   }finally{clearTimeout(timeout);}
  }
  function stopPlayback(s){for(const src of s.sources){try{src.stop()}catch{}}s.sources.clear();s.next=0;}
  function finishLog(s,route){if(s.call&&!s.logged){s.logged=true;liveApi({type:'finish',call:s.call,duration:s.connectedAt?Math.round((Date.now()-s.connectedAt)/1000):0,route},true).catch(()=>{});}}
  function callStop(route='ended',message=callCopy.ended){const s=live;if(!s)return;live=null;clearTimeout(s.deadline);clearInterval(s.interval);try{s.ws?.close()}catch{};try{s.processor?.disconnect();s.mic?.disconnect();s.silent?.disconnect()}catch{};s.stream?.getTracks().forEach(t=>t.stop());stopPlayback(s);if(s.ctx?.state!=='closed')s.ctx?.close().catch(()=>{});finishLog(s,route);wave.hidden=true;callControls.hidden=true;callTime.hidden=true;disclaimer.hidden=false;callBegin.hidden=false;callBegin.textContent='☎ '+callCopy.start;agree.checked=false;callBegin.disabled=true;callStatus.textContent=message;callPanel.classList.remove('oct-live-active');humanCall.classList.toggle('recommended',route==='human');quoteCall.classList.toggle('recommended',route==='quote');}
  function sendLive(s,data){if(live===s&&s.ws?.readyState===WebSocket.OPEN)s.ws.send(JSON.stringify(data));}
  function audioBase64(samples,sourceRate){const n=Math.floor(samples.length*16000/sourceRate);const out=new Uint8Array(n*2),v=new DataView(out.buffer);for(let i=0;i<n;i++){const pos=i*sourceRate/16000,idx=Math.floor(pos),frac=pos-idx;const x=Math.max(-1,Math.min(1,samples[idx]*(1-frac)+(samples[Math.min(idx+1,samples.length-1)]||0)*frac));v.setInt16(i*2,x<0?x*32768:x*32767,true);}let b='';for(let i=0;i<out.length;i++)b+=String.fromCharCode(out[i]);return btoa(b);}
  function playLive(s,inline){if(live!==s||!inline?.data||!String(inline.mimeType||'').startsWith('audio/pcm'))return;const bytes=Uint8Array.from(atob(inline.data),c=>c.charCodeAt(0));if(bytes.length<4)return;const rate=Number(/rate=(\d+)/.exec(inline.mimeType)?.[1]||24000);const buffer=s.ctx.createBuffer(1,Math.floor(bytes.length/2),rate),a=buffer.getChannelData(0),v=new DataView(bytes.buffer);for(let i=0;i<a.length;i++)a[i]=v.getInt16(i*2,true)/32768;const src=s.ctx.createBufferSource();src.buffer=buffer;src.connect(s.ctx.destination);s.sources.add(src);const startAt=Math.max(s.ctx.currentTime+.035,s.next);s.next=startAt+buffer.duration;src.onended=()=>{s.sources.delete(src);if(live===s&&!s.sources.size)callStatus.textContent=callCopy.listen;};src.start(startAt);callStatus.textContent=callCopy.speak;}
  function onLiveMessage(s,m){if(live!==s)return;if(m.setupComplete!==undefined){s.connectedAt=Date.now();clearTimeout(s.deadline);s.ready=true;callStatus.textContent=callCopy.listen;callControls.hidden=false;wave.hidden=false;callTime.hidden=false;callPanel.classList.add('oct-live-active');sendLive(s,{realtimeInput:{text:'Begin this anonymous voice call with a short greeting in the requested language and ask what general apparel question you can help with.'}});s.interval=setInterval(()=>{const sec=Math.floor((Date.now()-s.connectedAt)/1000);callTime.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');if(sec>=180)callStop('ended',callCopy.ended);},250);return;}
   const content=m.serverContent;if(content?.interrupted)stopPlayback(s);for(const p of content?.modelTurn?.parts||[])if(p.inlineData)playLive(s,p.inlineData);
   if(m.toolCall?.functionCalls?.length){const call=m.toolCall.functionCalls.find(x=>x.name==='route_customer');if(call&&!s.route){s.route=call.args?.destination==='human'?'human':'quote';s.muted=true;s.stream?.getAudioTracks().forEach(t=>t.enabled=false);sendLive(s,{toolResponse:{functionResponses:[{id:call.id,name:call.name,response:{shown:true}}]}});humanCall.classList.toggle('recommended',s.route==='human');quoteCall.classList.toggle('recommended',s.route==='quote');setTimeout(()=>{if(live===s)callStop(s.route,callCopy.next)},12000);return;}}
   if(content?.turnComplete&&s.route){const wait=Math.max(0,(s.next-s.ctx.currentTime)*1000)+250;setTimeout(()=>{if(live===s)callStop(s.route,callCopy.next)},wait);}if(m.goAway)callStop('ended',callCopy.ended);
  }
  function resumeLiveAudio(ctx){
   return ctx.state==='running'?Promise.resolve():ctx.resume().catch(()=>{});
  }
  async function connectLive(s){
   if(live!==s||s.phase!=='audio'||s.checkingAudio||document.hidden)return;
   s.checkingAudio=true;
   callBegin.hidden=true;
   callStatus.textContent=callCopy.connect;
   try{
    if(s.ctx.state!=='running')await shortWait(resumeLiveAudio(s.ctx),1800).catch(()=>{});
    if(live!==s||document.hidden)return;
    if(s.ctx.state!=='running'){
     callBegin.textContent=callCopy.activateAudio;
     callBegin.hidden=false;
     callBegin.disabled=false;
     callStatus.textContent=callCopy.audioBlocked;
     return;
    }
    s.phase='connecting';
    s.deadline=setTimeout(()=>{if(live===s&&!s.ready)callStop('unavailable',callCopy.unavailable);},35000);
    const token=await liveApi({type:'start',consent:true,adult:true,us:true,language:lang});
    s.call=token.call;
    if(live!==s){finishLog(s,'ended');return;}
    const ws=new WebSocket('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.'+token.version+'.GenerativeService.BidiGenerateContentConstrained?access_token='+encodeURIComponent(token.token));
    s.ws=ws;
    ws.onopen=()=>sendLive(s,{setup:token.setup});
    let queue=Promise.resolve();
    ws.onmessage=e=>{queue=queue.then(async()=>{const data=typeof e.data==='string'?e.data:await e.data.text();onLiveMessage(s,JSON.parse(data));}).catch(()=>{if(live===s)callStop('unavailable',callCopy.unavailable);});};
    ws.onerror=ws.onclose=()=>{if(live===s)callStop('unavailable',callCopy.unavailable);};
    const {ctx}=s;
    s.mic=ctx.createMediaStreamSource(s.stream);
    s.processor=ctx.createScriptProcessor(2048,1,1);
    s.silent=ctx.createGain();
    s.silent.gain.value=0;
    s.mic.connect(s.processor);
    s.processor.connect(s.silent);
    s.silent.connect(ctx.destination);
    s.processor.onaudioprocess=e=>{
     if(live!==s||!s.ready||s.muted||ws.readyState!==WebSocket.OPEN||ws.bufferedAmount>524288)return;
     sendLive(s,{realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data:audioBase64(e.inputBuffer.getChannelData(0),ctx.sampleRate)}}});
    };
    muteBtn.disabled=false;
   }catch{if(live===s)callStop('unavailable',callCopy.unavailable);}
   finally{s.checkingAudio=false;}
  }
  async function beginLive(){
   if(live){
    if(live.phase==='audio')connectLive(live);
    return;
   }
   if(!agree.checked)return;
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio||!navigator.mediaDevices?.getUserMedia){callStatus.textContent=callCopy.permission;return;}
   let ctx;
   try{ctx=new Audio();}catch{callStatus.textContent=callCopy.unavailable;return;}
   const s={ctx,sources:new Set(),next:0,ready:false,muted:false,phase:'permission',checkingAudio:false};
   live=s;
   callStatus.textContent=callCopy.micPending;
   disclaimer.hidden=true;
   callBegin.hidden=true;
   callControls.hidden=false;
   muteBtn.disabled=true;
   muteBtn.textContent=callCopy.mute;
   muteBtn.setAttribute('aria-pressed','false');
   humanCall.classList.remove('recommended');
   quoteCall.classList.remove('recommended');
   try{
    // Start audio unlock and capture in the same button gesture. A native prompt can outlast that gesture.
    resumeLiveAudio(ctx);
    s.stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    if(live!==s){s.stream.getTracks().forEach(track=>track.stop());return;}
    s.phase='audio';
    await connectLive(s);
   }catch(e){if(live===s)callStop('unavailable',e?.name==='NotAllowedError'?callCopy.permission:callCopy.unavailable);}
  }
  callBegin.onclick=beginLive;endBtn.onclick=()=>callStop();muteBtn.onclick=()=>{const s=live;if(!s||s.route)return;s.muted=!s.muted;s.stream?.getAudioTracks().forEach(t=>t.enabled=!s.muted);if(s.muted)sendLive(s,{realtimeInput:{audioStreamEnd:true}});muteBtn.textContent=s.muted?callCopy.unmute:callCopy.mute;muteBtn.setAttribute('aria-pressed',String(s.muted));};
  humanCall.onclick=()=>{callStop('human');showScreen('chat');queueSend(copy.prompts.human);};quoteCall.addEventListener('click',()=>callStop('quote'));
  window.addEventListener('pagehide',()=>callStop());
  document.addEventListener('visibilitychange',()=>{
   if(!live)return;
   // Some mobile permission dialogs hide the tab. Stop connected calls when the visitor leaves.
   if(document.hidden){
    if(live.phase==='connecting')callStop();
   }else if(live.phase==='audio')connectLive(live);
  });
  function showScreen(view){if(view!=='call')callStop();activeScreen=view;if(view==='chat'){unread=0;updateUnread();}for(const [k,e] of Object.entries(screens)){e.hidden=k!==view;navButtons[k]?.setAttribute('aria-current',k===view?'page':'false');}if(view!=='chat'){input.blur();}else{requestAnimationFrame(()=>{transcript.scrollTop=transcript.scrollHeight;});}if(view==='chat'){if(!profile.name)showIdentity();read();}updateViewport();}
  function card([kind,name,description]){const href=['quote','design','portal'].includes(kind)?linkFor(kind):null;const c=href?el('a','oct-llama-card'):button('','oct-llama-card');if(href)c.href=href;else c.onclick=()=>{showScreen('chat');queueSend(copy.prompts[kind]);};const badge=el('span','oct-llama-card-icon '+kind);badge.append(icon(kind));const text=el('span','oct-llama-card-text');text.append(el('strong','',name),el('small','',description));const arrow=el('span','oct-llama-card-arrow');arrow.append(icon('arrow'));c.append(badge,text,arrow);return c;}
  for(const data of copy.cards){cardList.append(card(data));if(['portal','rush','shipping','human'].includes(data[0]))helpCards.append(card(data));}
  start.onclick=()=>showScreen('chat');showScreen('home');
  function bubble(role,content,action,product,attachment){
   const block=el('div','oct-llama-message '+(role==='user'?'oct-llama-user':'oct-llama-other'));
   if(role==='staff')block.append(el('small','oct-llama-staff',copy.staff));
   block.append(el('div','oct-llama-message-text',content));
   if(attachment?.attachment_name){const b=button('','oct-llama-file-action');b.append(el('span','','📎 '+attachment.attachment_name),el('small','',filesCopy.download+' · '+Math.max(1,Math.round((attachment.attachment_size||0)/1024))+' KB'));b.onclick=()=>downloadAttachment(attachment.id,b);block.append(b);}
   const href=linkFor(action,product);if(href){const a=el('a','oct-llama-action',copy.actions[action]+' →');a.href=href;block.append(a);}
   transcript.append(block);transcript.scrollTop=transcript.scrollHeight;
  }
  function showMessages(messages){const fingerprint=JSON.stringify([profile.name,messages.map(m=>[m.id,m.content,m.role,m.action,m.product,m.attachment_name,m.attachment_size])]);if(fingerprint===lastFingerprint&&transcript.childElementCount)return;lastFingerprint=fingerprint;transcript.replaceChildren();bubble('assistant',profile.name?life.hello(profile.name):copy.hello);for(const m of messages)bubble(m.role,m.content,m.action,m.product,m);}
  showMessages([]);
  async function api(body,token=getSession()){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',apikey:anon,Authorization:'Bearer '+anon},body:JSON.stringify({...body,session:token}),signal:AbortSignal.timeout(25000)});if(!r.ok){const e=new Error('Chat error');e.status=r.status;throw e;}return await r.json();}
  function updateUnread(){unreadMark.hidden=!unread;unreadMark.textContent=String(Math.min(99,unread));launcher.setAttribute('aria-label',unread?copy.open+' · '+filesCopy.notification:copy.open);}
  const soundUrl='/assets/audio/oct-chat-icq.mp3';
  const silentUrl='data:audio/wav;base64,UklGRmQBAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YUABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';
  const audioCopy={en:{test:'♫ Test sound',enable:'🔇 Enable sound',ready:'Chat sound enabled; tap to test.',blocked:'Tap to enable the chat sound. Check your device volume.'},pt:{test:'♫ Testar som',enable:'🔇 Ativar som',ready:'Som do chat ativado; toque para testar.',blocked:'Toque para ativar o som do chat. Confira o volume do aparelho.'},es:{test:'♫ Probar sonido',enable:'🔇 Activar sonido',ready:'Sonido del chat activo; toca para probarlo.',blocked:'Toca para activar el sonido del chat. Revisa el volumen del dispositivo.'}}[lang];
  let mediaAudio=null,mediaReady=false,mediaPriming=false,mediaEpoch=0,soundPlaying=false;
  const shortWait=(p,ms=1200)=>Promise.race([Promise.resolve(p),new Promise((_,reject)=>setTimeout(()=>reject(Error('audio timeout')),ms))]);
  function soundState(ready){soundTool.textContent=ready?audioCopy.test:audioCopy.enable;soundTool.title=ready?audioCopy.ready:audioCopy.blocked;soundTool.setAttribute('aria-label',soundTool.title);soundTool.classList.toggle('blocked',!ready);}
  function getMedia(){if(!mediaAudio&&typeof window.Audio==='function'){mediaAudio=new window.Audio();mediaAudio.preload='auto';mediaAudio.setAttribute?.('playsinline','');mediaAudio.setAttribute?.('webkit-playsinline','');mediaAudio.volume=.85;}return mediaAudio;}
  function context(){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return null;if(!audioContext||audioContext.state==='closed'){audioContext=new Audio();audioBuffer=null;audioLoad=null;}return audioContext;}
  function loadBuffer(ctx){if(audioBuffer)return Promise.resolve(audioBuffer);if(!audioLoad)audioLoad=fetch(soundUrl,{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).then(b=>audioBuffer=b).finally(()=>audioLoad=null);return audioLoad;}
  function primeContext(){
   try{const ctx=context();if(!ctx)return;
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
    // iOS requires the actual start() call during a trusted gesture, even for silence.
    if(typeof ctx.createBuffer==='function'){const b=ctx.createBuffer(1,1,Math.max(8000,ctx.sampleRate||44100)),src=ctx.createBufferSource();src.buffer=b;src.connect(ctx.destination);src.start(0);}
    loadBuffer(ctx).then(()=>{if(ctx.state==='running'){soundState(true);if(soundPending)playIcq();}}).catch(()=>{});
   }catch{}
  }
  function primeMedia(){
   const a=getMedia();if(!a||mediaReady||mediaPriming)return;
   mediaPriming=true;const epoch=++mediaEpoch;
   try{a.src=silentUrl;a.muted=false;const attempt=a.play();
    shortWait(attempt,2000).then(()=>{if(epoch!==mediaEpoch)return;a.pause();a.src=soundUrl;a.load();mediaReady=true;soundState(true);if(soundPending)playIcq();}).catch(()=>{}).finally(()=>{if(epoch===mediaEpoch)mediaPriming=false;});
   }catch{mediaPriming=false;}
  }
  // Call these synchronous entry points from the actual click gesture, not after awaiting a network request.
  function prepareAudio(){primeContext();primeMedia();}
  async function playWebAudio(){
   const ctx=context();if(!ctx)return false;
   try{if(ctx.state!=='running')await shortWait(ctx.resume(),800);if(ctx.state!=='running')return false;
    const buf=await shortWait(loadBuffer(ctx),2500);if(ctx.state!=='running')return false;
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buf;gain.gain.value=.9;source.connect(gain);gain.connect(ctx.destination);source.start(0);return true;
   }catch{return false;}
  }
  function startMedia(){
   const a=getMedia();if(!a)return Promise.resolve(false);
   try{
    // Retain the same element Safari has already authorized; explicit tests invalidate silent priming.
    mediaEpoch++;mediaPriming=false;a.pause();if(!a.src.endsWith(soundUrl)){a.src=soundUrl;a.load();}a.muted=false;try{a.currentTime=0}catch{}
    const p=a.play();return shortWait(p,1800).then(()=>{mediaReady=true;return true;}).catch(()=>{a.pause();return false;});
   }catch{return Promise.resolve(false);}
  }
  async function playIcq(test=false){
   if(soundPlaying&&!test){soundPending=true;return;}
   soundPlaying=true;soundPending=false;
   let played=false;try{
    if(test||mediaReady||(/iPhone|iPad|iPod/.test(navigator.userAgent)&&!mediaPriming))played=await startMedia();
    if(!played)played=await playWebAudio();
    if(!played&&!mediaPriming)played=await startMedia();
   }catch{}
   soundPlaying=false;if(!played){soundPending=true;soundState(false);}else soundState(true);
  }
  soundTool.onclick=()=>{primeContext();playIcq(true);};
  function observeStaff(messages,token){
   const latest=Math.max(0,...messages.filter(x=>x.role==='staff').map(x=>Number(x.id)||0));
   if(staffSession!==token){staffSession=token;lastStaff=null;try{const stored=localStorage.getItem('oct-llama-staff-'+token);if(stored!==null)lastStaff=Number(stored)||0}catch{}}
   if(lastStaff!==null&&latest>lastStaff){const fresh=messages.filter(x=>x.role==='staff'&&Number(x.id)>lastStaff).length;if(panel.hidden||activeScreen!=='chat'){unread+=fresh;updateUnread();}playIcq();}
   lastStaff=Math.max(lastStaff||0,latest);try{localStorage.setItem('oct-llama-staff-'+token,String(lastStaff))}catch{}
  }
  function triggerDownload(url){const a=el('a');a.href=url;a.rel='noopener noreferrer';a.download='';document.body.append(a);a.click();a.remove();}
  async function downloadAttachment(id,b){b.disabled=true;try{const r=await api({type:'attachment_download',message_id:String(id)});if(r.url)triggerDownload(r.url);else throw Error('download');}catch{status.textContent=filesCopy.downloadFailed;}finally{b.disabled=false;}}
  async function uploadFile(file){
   if(busy||lifeBusy||!profile.name||currentStatus==='resolved')return;
   if(file.size>10*1024*1024||!file.size||!/\.(jpe?g|png|gif|webp|pdf|svg|ai|eps|psd|tiff?)$/i.test(file.name)){status.textContent=filesCopy.bad;return;}
   busy=true;readEpoch++;attach.disabled=true;sendButton.disabled=true;status.textContent=filesCopy.sending;
   try{const data=new FormData();data.append('session',getSession());data.append('language',lang);data.append('consent','true');data.append('file',file,file.name);const response=await fetch(url,{method:'POST',headers:{apikey:anon,Authorization:'Bearer '+anon},body:data,signal:AbortSignal.timeout(60000)});if(!response.ok)throw Error('upload');const r=await response.json();applyHumanStatus(r.status);status.textContent=filesCopy.uploaded;busy=false;await read();}
   catch{status.textContent=filesCopy.bad;}finally{busy=false;attach.disabled=false;sendButton.disabled=false;}
  }
  function liveContent(visible){toolbar.hidden=!visible;transcript.hidden=!visible;status.hidden=!visible;form.hidden=!visible;privacy.hidden=!visible;lifecycle.hidden=visible;if(visible)lifeView='';}
  function field(label,type,max,value=''){const wrapper=el('label','oct-llama-life-field');wrapper.append(el('span','',label));const control=el('input','oct-llama-life-input');control.type=type;control.maxLength=max;control.value=value;wrapper.append(control);return {wrapper,control};}
  function lifeHeader(title,description){lifecycle.replaceChildren();const box=el('div','oct-llama-life-header');box.append(mascot('oct-llama-life-mascot'),el('h2','',title),el('p','',description));lifecycle.append(box);}
  function showIdentity(){
   if(profile.name||lifeBusy||lifeView==='email'||lifeView==='name')return;liveContent(false);lifeView='name';lifeHeader(life.nameTitle,life.nameHint);
   const f=el('form','oct-llama-life-form'),name=field(life.nameLabel,'text',100);name.control.required=true;name.control.autocomplete='name';const next=el('button','oct-llama-life-primary',life.next);next.type='submit';f.append(name.wrapper,next,el('small','oct-llama-life-note',life.private));f.onsubmit=ev=>{ev.preventDefault();const n=name.control.value.trim();if(n)showEmail(n);};lifecycle.append(f);
  }
  function showEmail(name){
   lifeView='email';lifeHeader(life.emailGreeting(name),life.emailHint);
   const f=el('form','oct-llama-life-form'),email=field(life.emailLabel,'email',254);email.control.autocomplete='email';const next=el('button','oct-llama-life-primary',life.next);next.type='submit';const skip=button(life.skip,'oct-llama-life-secondary'),error=el('p','oct-llama-life-error');error.setAttribute('role','status');
   async function saveIdentity(value){if(lifeBusy)return;lifeBusy=true;next.disabled=skip.disabled=true;error.textContent=life.saving;try{const r=await api({type:'profile',language:lang,name,email:value,consent:true});profile=r.profile||{name,email:value};loadedProfile=true;currentStatus=r.status||'open';lastFingerprint='';liveContent(true);await read();lifeBusy=false;if(pendingPrompt){const q=pendingPrompt;pendingPrompt=null;send(q);}}catch{error.textContent=life.bad;}finally{lifeBusy=false;next.disabled=skip.disabled=false;}}
   f.onsubmit=ev=>{ev.preventDefault();saveIdentity(email.control.value.trim());};skip.onclick=()=>saveIdentity('');f.append(email.wrapper,next,skip,error,el('small','oct-llama-life-note',life.private));lifecycle.append(f);
  }
  function queueSend(message){if(!profile.name){pendingPrompt=message;showIdentity();return;}send(message);}
  function showSurvey(){
   if(lifeBusy||lifeView==='survey'||lifeView==='done')return;liveContent(false);lifeView='survey';lifeHeader(life.endTitle,life.endHint);
   const f=el('form','oct-llama-life-form'),phone=field(life.phone,'tel',40);phone.control.autocomplete='tel';const ratingWrap=el('label','oct-llama-life-field');ratingWrap.append(el('span','',life.rating));const rating=el('select','oct-llama-life-input');life.score.forEach((label,i)=>{const o=el('option','',label);o.value=i?String(i):'';rating.append(o);});ratingWrap.append(rating);
   const want=el('input','');want.type='checkbox';const copyLabel=el('label','oct-llama-life-check');copyLabel.append(want,el('span','',life.copy));const email=field(life.emailLabel,'email',254,profile.email||'');email.wrapper.hidden=true;email.control.readOnly=!!profile.email;want.onchange=()=>{email.wrapper.hidden=!want.checked;email.control.required=want.checked;};
   const finish=el('button','oct-llama-life-primary',life.finish);finish.type='submit';const back=button(life.cancel,'oct-llama-life-secondary');back.hidden=currentStatus==='resolved';back.onclick=()=>{liveContent(true);applyHumanStatus(currentStatus,[]);};const error=el('p','oct-llama-life-error');error.setAttribute('role','status');f.append(phone.wrapper,ratingWrap,copyLabel,email.wrapper,finish,back,error);
   f.onsubmit=async ev=>{ev.preventDefault();if(lifeBusy)return;lifeBusy=true;finish.disabled=true;error.textContent=life.saving;try{const r=await api({type:'finish',language:lang,phone:phone.control.value.trim(),rating:rating.value?Number(rating.value):null,transcript:want.checked,email:email.control.value.trim(),consent:true});currentStatus='resolved';profile.surveyCompleted=true;profile.transcriptStatus=r.transcriptStatus;humanMode=false;showDone(r.transcriptStatus);}catch{error.textContent=life.bad;}finally{lifeBusy=false;finish.disabled=false;}};lifecycle.append(f);
  }
  function showDone(value){if(lifeView==='done'&&lifecycle.dataset.transcript===value)return;liveContent(false);lifeView='done';lifecycle.dataset.transcript=value||'';lifeHeader(life.thanks,life.saved);if(value==='sent'||value==='pending'||value==='failed'||value==='rate_limited')lifecycle.append(el('p','oct-llama-life-result',value==='sent'?life.sent:value==='pending'?life.pending:life.failed));const next=button(life.new,'oct-llama-life-primary');next.onclick=resetConversation;lifecycle.append(next);}
  function resetConversation(){if(busy||lifeBusy)return;session=null;humanMode=false;currentStatus='open';profile={name:'',email:'',accepted:false,surveyCompleted:false};loadedProfile=false;staffSession=null;lastStaff=null;unread=0;soundPending=false;updateUnread();pendingPrompt=null;readEpoch++;try{localStorage.removeItem(key)}catch{}status.textContent='';badge.textContent=copy.guide;lastFingerprint='';lifeView='';showMessages([]);showIdentity();}
  function applyHumanStatus(value,messages){
   const wasHuman=humanMode;currentStatus=value;humanMode=value==='human';
   if(humanMode){badge.textContent=copy.humanBadge;status.textContent=messages?.some(m=>m.role==='staff')?copy.humanConnected:profile.accepted?life.accepted:life.waiting;}
   else if(wasHuman||value==='resolved'){badge.textContent=copy.guide;status.textContent=value==='resolved'?copy.resolved:'';}
  }
  async function read(force=false){if(!session||busy||readInFlight||(!force&&panel.hidden&&!humanMode))return;readInFlight=true;lastReadAt=Date.now();const token=session,epoch=++readEpoch;try{const r=await api({type:'read'},token);if(!busy&&token===session&&epoch===readEpoch){observeStaff(r.messages||[],token);if(r.profile){profile=r.profile;loadedProfile=true;}showMessages(r.messages||[]);applyHumanStatus(r.status,r.messages||[]);
       if(profile.surveyCompleted&&r.status==='resolved'){showDone(profile.transcriptStatus);}else if(r.status==='resolved'&&profile.name&&!lifeBusy){showSurvey();}else if(profile.name&&['name','email'].includes(lifeView)&&!lifeBusy){liveContent(true);}else if(!profile.name&&!lifeView){showIdentity();}}}catch{/* Preserve visible transcript if network is unavailable. */}finally{readInFlight=false;}}
  function tickRead(){if(humanMode||(!panel.hidden&&!document.hidden&&Date.now()-lastReadAt>=15000))read();}
  async function send(value){
   const message=String(value||'').trim();if(!message||busy||lifeBusy)return;if(!profile.name){pendingPrompt=message;showIdentity();return;}if(currentStatus==='resolved'){showSurvey();return;}
   busy=true;readEpoch++;input.value='';sendButton.disabled=true;root.classList.add('oct-llama-busy');bubble('user',message);status.textContent=copy.pending;
   try{const r=await api({type:'message',language:lang,message,consent:true,human_chat_version:2});if(r.reply?.text)bubble('assistant',r.reply.text,r.reply.action,r.reply.product);badge.textContent=r.mode==='ai'?copy.ai:r.status==='human'?copy.humanBadge:copy.guide;status.textContent='';applyHumanStatus(r.status);}
   catch(e){bubble('assistant',e.status===429?copy.limit:copy.error,'contact');status.textContent='';}
   finally{busy=false;sendButton.disabled=false;root.classList.remove('oct-llama-busy');lastFingerprint='';transcript.scrollTop=transcript.scrollHeight;updateViewport();}
  }
  form.onsubmit=e=>{e.preventDefault();send(input.value)};
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(input.value)}});
  const mobile=matchMedia('(max-width: 700px), (hover: none) and (pointer: coarse) and (max-width: 1000px)'),vv=window.visualViewport;
  let blocked=[],locked=false,scrollY=0,scrollX=0,baselineHeight=0;
  function lockPage(){
   if(locked)return;locked=true;scrollY=window.scrollY;scrollX=window.scrollX;
   document.documentElement.classList.add('oct-llama-modal-open');document.body.classList.add('oct-llama-modal-open');document.body.style.setProperty('--oct-llama-scroll-y',(-scrollY)+'px');document.body.style.setProperty('--oct-llama-scroll-x',(-scrollX)+'px');
   for(const child of document.body.children){if(child!==root&&!child.inert&& !['SCRIPT','STYLE','LINK'].includes(child.tagName)){child.inert=true;blocked.push(child);}}
  }
  function unlockPage(){
   if(!locked)return;locked=false;for(const child of blocked)child.inert=false;blocked=[];
   document.documentElement.classList.remove('oct-llama-modal-open');document.body.classList.remove('oct-llama-modal-open');document.body.style.removeProperty('--oct-llama-scroll-y');document.body.style.removeProperty('--oct-llama-scroll-x');window.scrollTo(scrollX,scrollY);
  }
  function updateViewport(){
   if(panel.hidden)return;
   if(mobile.matches){lockPage();panel.setAttribute('aria-modal','true');root.classList.add('oct-llama-expanded');
    const h=vv?vv.height:window.innerHeight,w=vv?vv.width:window.innerWidth,top=vv?vv.offsetTop:0,left=vv?vv.offsetLeft:0;
    const typing=document.activeElement===input||(document.activeElement?.classList.contains('oct-llama-life-input')&&document.activeElement.tagName==='INPUT');if(!typing)baselineHeight=h;
    root.style.setProperty('--llama-vh',Math.round(h)+'px');root.style.setProperty('--llama-vw',Math.round(w)+'px');root.style.setProperty('--llama-top',Math.round(top)+'px');root.style.setProperty('--llama-left',Math.round(left)+'px');
    root.classList.toggle('oct-llama-keyboard',activeScreen==='chat'&&typing&&h<Math.max(baselineHeight,window.innerHeight,document.documentElement.clientHeight)-105);
    if(activeScreen==='chat'&&document.activeElement===input)transcript.scrollTop=transcript.scrollHeight;
   }else{unlockPage();panel.removeAttribute('aria-modal');root.classList.remove('oct-llama-expanded','oct-llama-keyboard');}
  }
  const compactLauncher=Boolean(document.querySelector('[data-quote-form], [data-contact-form]'));
  root.classList.toggle('oct-llama-compact',compactLauncher);
  root.hidden=true;
  let launcherRevealed=false,revealedAt=0,entranceSoundPlayed=false,entranceSoundPending=false;
  const initialScroll=window.scrollY;
  const scrollKeys=new Set(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' ']);
  let scrollIntent=false;

  function playEntranceChime() {
   if(compactLauncher||entranceSoundPlayed||entranceSoundPending||!launcherRevealed||
      document.hidden||!panel.hidden||performance.now()-revealedAt>6000)return;
   try{
    const ctx=context();if(!ctx)return;
    const ready=ctx.state==='running'?Promise.resolve():shortWait(ctx.resume(),700);
    entranceSoundPending=true;
    ready.then(()=>{
     if(ctx.state!=='running'||entranceSoundPlayed||document.hidden||!panel.hidden)return;
     const notes=[{pitch:587.33,delay:0},{pitch:880,delay:.075}];
     const when=ctx.currentTime+.012;
     for(const {pitch,delay} of notes){
      const oscillator=ctx.createOscillator(),gain=ctx.createGain(),start=when+delay;
      oscillator.type='sine';oscillator.frequency.value=pitch;
      gain.gain.setValueAtTime(.001,start);
      gain.gain.exponentialRampToValueAtTime(.075,start+.018);
      gain.gain.exponentialRampToValueAtTime(.001,start+.16);
      oscillator.connect(gain);gain.connect(ctx.destination);
      oscillator.start(start);oscillator.stop(start+.17);
     }
     entranceSoundPlayed=true;
    }).catch(()=>{}).finally(()=>{entranceSoundPending=false;});
   }catch{}
  }

  function detectScrollIntent() {
   if(!launcherRevealed){scrollIntent=true;revealLauncher();}
  }
  function revealLauncher() {
   if(launcherRevealed||!scrollIntent||Math.abs(window.scrollY-initialScroll)<64)return;
   launcherRevealed=true;revealedAt=performance.now();root.hidden=false;
   window.removeEventListener('scroll',revealLauncher);
   window.removeEventListener('wheel',detectScrollIntent);
   window.removeEventListener('touchmove',detectScrollIntent);
   resumeMascot();
   playEntranceChime();
  }
  window.addEventListener('scroll',revealLauncher,{passive:true});
  window.addEventListener('wheel',detectScrollIntent,{passive:true});
  window.addEventListener('touchmove',detectScrollIntent,{passive:true});
  window.addEventListener('pointerdown',event=>{
   if(event.clientX>=document.documentElement.clientWidth)detectScrollIntent();
  },{passive:true});
  function activateEntranceSound(event) {
   if(event.type==='keydown'&&scrollKeys.has(event.key)&&
      !event.target?.closest?.('input,textarea,select,button,[contenteditable]'))detectScrollIntent();
   if(compactLauncher||entranceSoundPlayed||!event.isTrusted)return;
   if(launcherRevealed)playEntranceChime();
   else try{context()?.resume().catch(()=>{});}catch{}
  }
  document.addEventListener('pointerup',activateEntranceSound,{passive:true});
  document.addEventListener('keydown',activateEntranceSound);
  // Transparent WebP scenes: one entrance per session, then a quiet seated loop.
  const animBase='/assets/images/sr-lhama-',animPoster=animBase+'seated-v1.webp',animIntro=animBase+'entrance-v1.webp',animIdle=animBase+'idle-v1.webp';
  const animImg=el('img','oct-llama-animated-mascot');animImg.alt='';animImg.decoding='async';animImg.width=512;animImg.height=288;animImg.setAttribute('aria-hidden','true');launcher.append(animImg);
  const animLabel=el('span','oct-llama-animated-label');animLabel.append(el('strong','','Sr. Lhama'),el('small','',choiceCopy.tap));launcher.append(animLabel);
  const animToggle=button('Ⅱ','oct-llama-animation-toggle');animToggle.hidden=true;animToggle.setAttribute('aria-label',choiceCopy.pause);animToggle.title=choiceCopy.pause;root.insertBefore(animToggle,panel);
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');let animMode='',animTimer=null,animPaused=false,animLoaded=false,animSeen=false,animEnabled=true;
  try{animSeen=sessionStorage.getItem('oct-llama-entrance-v1')==='1';animPaused=sessionStorage.getItem('oct-llama-animation-paused')==='1';}catch{}
  function rememberEntrance(){animSeen=true;try{sessionStorage.setItem('oct-llama-entrance-v1','1')}catch{}}
  function noMotion(){return reduceMotion.matches||navigator.connection?.saveData===true;}
  function animControls(){animToggle.hidden=!animLoaded||launcher.hidden||document.hidden||noMotion()||!animEnabled;animToggle.textContent=animPaused?'▶':'Ⅱ';animToggle.setAttribute('aria-pressed',String(animPaused));animToggle.setAttribute('aria-label',animPaused?choiceCopy.play:choiceCopy.pause);animToggle.title=animPaused?choiceCopy.play:choiceCopy.pause;}
  function setMascot(mode){
   if(!animEnabled)return;clearTimeout(animTimer);if(mode===animMode&&animImg.getAttribute('src')){animControls();return;}animMode=mode;launcher.classList.toggle('oct-llama-character-intro',mode==='intro');
   animImg.onload=()=>{if(animMode!==mode)return;animLoaded=true;launcher.classList.add('oct-llama-character-ready');animControls();if(mode==='intro'){rememberEntrance();animTimer=setTimeout(()=>setMascot(launcher.hidden||document.hidden||animPaused||noMotion()?'poster':'idle'),10000);}};
   animImg.onerror=()=>{if(animMode!==mode)return;if(mode!=='poster'){rememberEntrance();setMascot('poster');}else{animEnabled=false;animLoaded=false;launcher.classList.remove('oct-llama-character-ready','oct-llama-character-intro');animToggle.hidden=true;}};
   animImg.src=mode==='intro'?animIntro:mode==='idle'?animIdle:animPoster;
  }
  function pauseMascot(){if(compactLauncher||!launcherRevealed)return;if(animMode==='intro')rememberEntrance();setMascot('poster');animControls();}
  function resumeMascot(){if(compactLauncher||!launcherRevealed)return;if(launcher.hidden||document.hidden||animPaused||noMotion()){pauseMascot();return;}setMascot(animSeen?'idle':'intro');animControls();}
  animToggle.onclick=()=>{animPaused=!animPaused;try{sessionStorage.setItem('oct-llama-animation-paused',animPaused?'1':'0')}catch{};if(animPaused)pauseMascot();else resumeMascot();animControls();};
  reduceMotion.addEventListener?.('change',()=>resumeMascot());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseMascot();else resumeMascot();});
  function closeChat(){callStop();input.blur();panel.hidden=true;launcher.hidden=false;resumeMascot();launcher.setAttribute('aria-expanded','false');root.classList.remove('oct-llama-expanded','oct-llama-keyboard','oct-llama-visible');panel.removeAttribute('aria-modal');unlockPage();(returnFocus||launcher).focus({preventScroll:true});}
  launcher.onclick=()=>{prepareAudio();returnFocus=launcher;panel.hidden=false;launcher.hidden=true;pauseMascot();root.classList.add('oct-llama-visible');launcher.setAttribute('aria-expanded','true');showScreen('home');updateViewport();read();close.focus({preventScroll:true});};
  close.onclick=closeChat;panel.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;const target=new URL(a.href,location.href);if(target.pathname===location.pathname&&target.search===location.search&&target.hash){closeChat();}});panel.addEventListener('keydown',e=>{if(e.key==='Escape')closeChat();if(e.key==='Tab'&&mobile.matches){const f=[...panel.querySelectorAll('a[href],button,textarea')].filter(x=>!x.disabled&&!x.closest('[hidden]')&&x.getClientRects().length);if(f.length&&e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus();}else if(f.length&&!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus();}}});
  refresh.onclick=read;
  endChat.onclick=()=>{if(profile.name&&!busy)showSurvey();};
  restart.onclick=()=>{if(busy||lifeBusy)return;if(profile.name&&!profile.surveyCompleted){showSurvey();return;}if(confirm(copy.newConfirm))resetConversation();};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&session){if(audioContext&&audioContext.state!=='running')audioContext.resume().then(()=>{if(soundPending)playIcq()}).catch(()=>{});read(true);}});
  document.addEventListener('click',e=>{if(!panel.hidden&&e.target!==soundTool&&(!audioContext||audioContext.state!=='running'||!mediaReady||soundPending))prepareAudio();},true);
  timer=setInterval(tickRead,2000);if(session)read(true);
  mobile.addEventListener?.('change',updateViewport);window.addEventListener('resize',updateViewport);vv?.addEventListener('resize',updateViewport);vv?.addEventListener('scroll',updateViewport);input.addEventListener('focus',updateViewport);input.addEventListener('blur',updateViewport);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
