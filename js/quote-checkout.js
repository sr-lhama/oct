(() => {
  "use strict";
  const form = document.getElementById("octQuoteForm");
  if (!form) return;
  const byId = id => document.getElementById(id);
  const lang = (location.pathname.match(/^\/(pt|es)(?:\/|$)/)?.[1] ||
    new URLSearchParams(location.search).get("lang") || document.documentElement.lang || "en").slice(0, 2);
  const translations = {
    en: {
      design:"Customize your apparel", checkout:"Contact & delivery", next:"Continue to contact & delivery", nextSmall:"Continue", quoteReady:"Request pricing on the next step",
      quote:"Request my quote", pay:"Place order & pay", bank:"Place order with Zelle", option:"Estimated subtotal",
      select:"Choose a shirt, color, print placement and 12 or more pieces.", fit:"Some sizes need a valid quantity.",
      artwork:"Add a PNG or JPG for each print side to order online. You can send your project for a quote without it.",
      project:"Our team will review special instructions, custom artwork and orders outside standard production options.",
      checking:"Checking your order total…", confirm:"Full payment is required before production. Confirm your preview and total below.",
      review:"Our team will confirm price, delivery and availability for this project.",
      address:"Enter a complete delivery address to calculate the tax and total.",
      awaiting:"Your order is awaiting payment", preparing:"Preparing payment", paid:"Payment confirmed",
      paypal:"Open PayPal in a new tab", receipt:"Order", total:"Total", recipient:"Zelle recipient",
      cancelled:"This order was cancelled", closed:"Payment is closed for this order. Contact us if you’d like to place it again.",
      loadingOrder:"Loading your order…", missing:"We couldn’t open this order. Check the link in your email or contact us for help.",
      check:"Check payment or retry",
      send:"Send the exact total through your bank’s Zelle service and include your order number in the memo. We’ll begin processing after we confirm the funds in our account.",
      unpaid:"Your order is saved. You can pay in a new tab or return using the link in your confirmation email.",
      retry:"Your order is saved. Check again in a moment to open its payment link.",
      done:"We received your payment. You can follow your order in My Account.",
      fail:"The payment status is temporarily unavailable. Your order remains saved.",
      changed:"The final price changed. Please check the updated total before continuing.",
      fileReview:"This artwork needs a review before payment. You can request a quote for the same project.",
      optionalShipping:"Shipping, applicable tax and rush options are calculated at checkout.",
    },
    pt: {
      design:"Personalize suas peças", checkout:"Contato e entrega", next:"Avançar para contato e entrega", nextSmall:"Avançar", quoteReady:"Peça o orçamento na próxima etapa",
      quote:"Solicitar orçamento", pay:"Fazer pedido e pagar", bank:"Fazer pedido com Zelle", option:"Subtotal estimado",
      select:"Escolha o modelo, a cor, a posição da estampa e pelo menos 12 peças.", fit:"Confira as quantidades por tamanho.",
      artwork:"Adicione uma arte PNG ou JPG para cada lado estampado para comprar on-line. Você também pode pedir um orçamento.",
      project:"Nossa equipe analisa instruções especiais, criação de arte e projetos fora das opções padrão.",
      checking:"Calculando o total do seu pedido…", confirm:"O pagamento integral é necessário antes da produção. Confira o preview e o total abaixo.",
      review:"Nossa equipe vai confirmar preço, entrega e disponibilidade para este projeto.",
      address:"Informe o endereço completo de entrega para calcular o imposto e o total.",
      awaiting:"Seu pedido aguarda pagamento", preparing:"Preparando o pagamento", paid:"Pagamento confirmado",
      paypal:"Abrir PayPal em outra aba", receipt:"Pedido", total:"Total", recipient:"Destinatário do Zelle",
      cancelled:"Este pedido foi cancelado", closed:"O pagamento deste pedido foi encerrado. Fale com a gente se quiser fazer um novo pedido.",
      loadingOrder:"Carregando seu pedido…", missing:"Não conseguimos abrir este pedido. Confira o link no seu e-mail ou fale com a gente.",
      check:"Consultar pagamento ou tentar novamente",
      send:"Envie o valor exato pelo Zelle do seu banco e inclua o número do pedido no memo. Vamos processar o pedido assim que confirmarmos o crédito na conta.",
      unpaid:"Seu pedido foi salvo. Você pode pagar em outra aba ou retornar pelo link do e-mail de confirmação.",
      retry:"Seu pedido foi salvo. Consulte novamente em instantes para abrir o link de pagamento.",
      done:"Recebemos o pagamento. Acompanhe seu pedido em Minha Conta.",
      fail:"O status do pagamento está temporariamente indisponível. Seu pedido está salvo.",
      changed:"O valor final mudou. Confira o total atualizado antes de continuar.",
      fileReview:"Essa arte precisa de uma análise antes do pagamento. Você pode solicitar o orçamento para o mesmo projeto.",
      optionalShipping:"Frete, imposto aplicável e urgência são calculados no checkout.",
    },
    es: {
      design:"Personaliza tus prendas", checkout:"Contacto y entrega", next:"Continuar a contacto y entrega", nextSmall:"Continuar", quoteReady:"Pide el presupuesto en el siguiente paso",
      quote:"Pedir presupuesto", pay:"Hacer pedido y pagar", bank:"Hacer pedido con Zelle", option:"Subtotal estimado",
      select:"Elige modelo, color, ubicación y al menos 12 prendas.", fit:"Revisa las cantidades de cada talla.",
      artwork:"Adjunta una imagen PNG o JPG para cada lado impreso para comprar en línea. También puedes pedir un presupuesto.",
      project:"Revisaremos los pedidos especiales, la creación de diseños y las solicitudes fuera de las opciones estándar.",
      checking:"Calculando el total…", confirm:"Se requiere el pago completo antes de producir. Confirma la vista previa y el total.",
      review:"Nuestro equipo confirmará el precio, la entrega y la disponibilidad.",
      address:"Completa la dirección de entrega para calcular el impuesto y el total.",
      awaiting:"Tu pedido está pendiente de pago", preparing:"Preparando el pago", paid:"Pago confirmado",
      paypal:"Abrir PayPal en otra pestaña", receipt:"Pedido", total:"Total", recipient:"Destinatario de Zelle",
      cancelled:"Este pedido fue cancelado", closed:"El pago de este pedido está cerrado. Contáctanos si deseas hacer un nuevo pedido.",
      loadingOrder:"Cargando tu pedido…", missing:"No pudimos abrir este pedido. Revisa el enlace de tu correo o contáctanos.",
      check:"Consultar el pago o reintentar",
      send:"Envía el importe exacto con Zelle desde tu banco e incluye el número de pedido en la nota. Procesaremos el pedido al confirmar el depósito.",
      unpaid:"Tu pedido está guardado. Puedes pagar en otra pestaña o regresar desde tu correo de confirmación.",
      retry:"Tu pedido está guardado. Vuelve a consultar en unos segundos para abrir el enlace de pago.",
      done:"Recibimos tu pago. Sigue el pedido en Mi cuenta.",
      fail:"El estado del pago no está disponible. Tu pedido sigue guardado.",
      changed:"El precio final cambió. Revisa el total actualizado antes de seguir.",
      fileReview:"El diseño necesita revisión antes del pago. Puedes solicitar un presupuesto para este proyecto.",
      optionalShipping:"El envío, el impuesto y la urgencia se calculan al finalizar.",
    },
  };
  const t=translations[lang]||translations.en;
  const phone = form.elements.phone;
  const phoneTranslations = {
    pt: {
      selectedCountryAriaLabel: "Alterar o país do telefone. Selecionado: ${countryName} (${dialCode})",
      noCountrySelected: "Selecionar o país do telefone",
      countryListAriaLabel: "Lista de países",
      searchPlaceholder: "Buscar país ou código",
      clearSearchAriaLabel: "Limpar busca",
      closeCountrySelectorAriaLabel: "Fechar",
      searchEmptyState: "Nenhum país encontrado",
      searchSummaryAria: count => `${count} países encontrados`,
    },
    es: {
      selectedCountryAriaLabel: "Cambiar el país del teléfono. Seleccionado: ${countryName} (${dialCode})",
      noCountrySelected: "Seleccionar el país del teléfono",
      countryListAriaLabel: "Lista de países",
      searchPlaceholder: "Buscar país o código",
      clearSearchAriaLabel: "Borrar búsqueda",
      closeCountrySelectorAriaLabel: "Cerrar",
      searchEmptyState: "No se encontraron países",
      searchSummaryAria: count => `${count} países encontrados`,
    },
  };
  const phoneInput = window.intlTelInput?.(phone, {
    initialCountry: "us",
    separateDialCode: true,
    strictMode: false,
    placeholderNumberPolicy: "AGGRESSIVE",
    customPlaceholder: (example, country) => country?.dialCode === "1" ? "(407) 555-0123" : example,
    countryNameLocale: lang,
    uiTranslations: phoneTranslations[lang] || {},
  });

  if (phoneInput) {
    function formatLocalPhone() {
      if (phoneInput.getSelectedCountry()?.dialCode !== "1" || !/^[0-9().\s-]+$/.test(phone.value)) return;
      const digits = phone.value.replace(/\D/g, "");
      const hasPrefix = digits.length === 11 && digits.startsWith("1");
      const number = hasPrefix ? digits.slice(1) : digits;
      if (number.length > 10) return;
      const areaCode = number.slice(0, 3);
      const lineNumber = number.slice(3, 6);
      const lastDigits = number.slice(6);
      const formatted = lineNumber ? `(${areaCode}) ${lineNumber}${lastDigits ? "-" + lastDigits : ""}` : areaCode;
      if (phone.value === formatted) return;
      const digitsBeforeCaret = phone.value.slice(0, phone.selectionStart).replace(/\D/g, "").length - Number(hasPrefix);
      phone.value = formatted;
      if (document.activeElement !== phone) return;
      let caret = 0, digitsSeen = 0;
      while (caret < formatted.length && digitsSeen < digitsBeforeCaret) {
        if (/\d/.test(formatted[caret])) digitsSeen++;
        caret++;
      }
      phone.setSelectionRange(caret, caret);
    }

    phone.addEventListener("input", formatLocalPhone);
    phone.addEventListener("change", formatLocalPhone);
    form.addEventListener("formdata", event => {
      const number = event.formData.get("phone")?.trim();
      const dialCode = phoneInput.getSelectedCountry()?.dialCode;
      if (!number || !dialCode || number.startsWith("+")) return;
      const international = dialCode === "1" ? `+1 ${number}` : phoneInput.getNumber("INTERNATIONAL");
      event.formData.set("phone", international.startsWith("+") ? international : `+${dialCode} ${number}`);
    });
    form.addEventListener("reset", () => queueMicrotask(() => {
      phoneInput.setSelectedCountry("us");
      formatLocalPhone();
    }));
    formatLocalPhone();
  }

  const money = new Intl.NumberFormat(lang === "pt" ? "pt-BR" : lang === "es" ? "es-US" : "en-US",
    { style:"currency", currency:"USD" });
  const availableStyles = new Set(["Gildan 64000 Softstyle","Next Level 6210 CVC","Team 365 TT11 Performance","Team 365 TT11L Long Sleeve"]);
  const design = byId("octDesignStep"), contact = byId("octCheckoutStep"), submit = byId("octQuoteSubmit");
  const designActions = byId("octDesignActions"), checkoutActions = byId("octCheckoutActions");
  const mobile = byId("octMobileQuote"), note = byId("octCheckoutNote"), approval = byId("octPreviewConsent");
  const payment = byId("octPaymentOptions"), zelle = byId("octZelleOption");
  const receipt = byId("octPaymentReceipt"), receiptText = byId("octPaymentDescription"), retry = byId("octPaymentRetry");
  const pendingKey = "oct-active-checkout-v1";
  const checkoutKeyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const names = ["shipping_street","shipping_unit","shipping_city","shipping_state","shipping_zip"];
  let step = 1, advanced = false, price, taxContext, contextKey, contextTimer, contextRevision = 0, contextAbort, pending;
  const trackedSteps = new Set();
  let busy = false, needsFileReview = false;
  let paymentUnavailable = false, loadedOrder = false, checkingPayment = false, preparingFor = null;
  let paymentTab, purchaseReceipt;
  const value = name => form.elements[name]?.value.trim() ?? "";
  const validAddress = () => names.filter(name=>name!=="shipping_unit").every(name=>value(name)) &&
    /^\d{5}(?:-\d{4})?$/.test(value("shipping_zip"));
  const integerPrice = value => typeof value === "number" && Number.isFinite(value);
  const quantity = () => [...form.elements].filter(el=>!el.disabled&&el.name?.startsWith("size-"))
    .reduce((sum,el)=>sum+Number(el.value || "0"),0);
  const printSides = () => ["front","back"].filter(side=>value(side)&&value(side)!=="None");
  const designComplete = () => Boolean(value("product") && value("color") && quantity() >= 12 &&
    (window.octCustomArtwork?.active() ? form.hasAttribute("data-oct-design-editing") && window.octCustomArtwork.snapshot().prints.length : printSides().length));
  function hasArtwork() {
    return !needsFileReview && value("artwork_option")==="ready" && printSides().length > 0 &&
      printSides().every(side=>["image/png","image/jpeg"].includes(form.elements[side+"Artwork"].files[0]?.type));
  }
  function standardProject() {
    return !window.octCustomArtwork?.active() && availableStyles.has(value("product")) && quantity()<=100 && value("back")!=="Custom back size" &&
      value("notes")==="" && value("production_mode")!=="manual";
  }
  function eligible() {
    return !paymentUnavailable && standardProject() && hasArtwork() && taxContext?.enabled === true &&
      integerPrice(price?.total) && price.quantity===quantity() && !price.production?.error;
  }
  async function api(action, fields, signal) {
    const res = await fetch(form.action,{
      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,...fields}),signal
    });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  }
  function draw() {
    const valid = step===2 && eligible(), shipping = value("delivery")==="shipping";
    const method = value("payment_method");
    payment.hidden = !valid;
    zelle.hidden = !taxContext?.zelle;
    zelle.querySelector("input").disabled = !valid || !taxContext?.zelle;
    if (method==="zelle" && !taxContext?.zelle) payment.querySelector('[value="paypal"]').checked = true;
    approval.hidden = !valid;
    approval.querySelector("input").disabled = !valid;
    approval.querySelector("input").required = valid;
    form.elements.phone.required=valid;
    const calculating=step===2&&standardProject()&&hasArtwork()&&taxContext?.loading;
    if (!busy) submit.textContent = calculating?t.checking:valid?(value("payment_method")==="zelle"?t.bank:t.pay):t.quote;
    submit.disabled = step!==2 || busy || calculating;
    if(step===2) {
      note.textContent = valid?t.confirm:needsFileReview?t.fileReview:!standardProject()?t.project:!hasArtwork()?t.artwork:
        shipping&&!validAddress()?t.address:taxContext?.loading||taxContext?.enabled?t.checking:t.review;
    }
    const hasPrice = integerPrice(price?.apparel);
    mobile.hidden = step !== 1 || (!hasPrice && !designComplete());
    document.body.classList.toggle("oct-quote-with-mobile-price",!mobile.hidden);
    if (!mobile.hidden) {
      byId("octMobilePriceLabel").textContent = hasPrice ? t.option : t.quoteReady;
      byId("octMobilePrice").textContent = hasPrice ? money.format(price.apparel) : "";
    }
  }
  function estimateTax() {
    if(step!==2)return;
    const shipping=value("delivery")==="shipping";
    const address=shipping?Object.fromEntries(names.map(name=>[name,value(name)])):{};
    const key=JSON.stringify([shipping,address]);
    if(key===contextKey)return;
    contextKey=key;
    clearTimeout(contextTimer);
    contextAbort?.abort();
    const rev=++contextRevision;
    taxContext=null;
    form.dispatchEvent(new CustomEvent("oct:checkout-tax",{detail:null}));
    if(shipping&&!validAddress()){draw();return;}
    taxContext={loading:true};
    draw();
    contextTimer=setTimeout(async()=>{
      const signal=new AbortController();
      contextAbort=signal;
      const timeout=setTimeout(()=>signal.abort(),14000);
      try {
        const context=await api("checkout-context",{delivery:shipping?"shipping":"local",...address},signal.signal);
        if(rev!==contextRevision)return;
        taxContext=context;
        form.dispatchEvent(new CustomEvent("oct:checkout-tax",{detail:context.taxRate}));
      } catch {
        if(rev===contextRevision){taxContext=null;contextKey=undefined;draw();}
      } finally { clearTimeout(timeout); }
    },shipping?650:0);
  }
  function setStep(next, focus = true) {
    step=next;
    design.hidden=next!==1;
    contact.hidden=next!==2;
    contact.disabled=next!==2;
    designActions.hidden=next!==1;
    checkoutActions.hidden=next!==2;
    form.elements.consent.disabled=next!==2;
    byId("octStepCheckout").disabled=!advanced;
    for(const [id,n] of [["octStepDesign",1],["octStepCheckout",2]]) {
      if(n===next)byId(id).setAttribute("aria-current","step");else byId(id).removeAttribute("aria-current");
    }
    if(next===1)approval.querySelector("input").checked=false;
    if(next===2)estimateTax();
    draw();
    if(focus)(next===1?byId("estimate-start"):byId("octCheckoutTitle")).focus();
  }
  function trackContactStep() {
    const canOrder = standardProject() && hasArtwork() && integerPrice(price?.apparel);
    const kind = canOrder ? "checkout" : "quote";
    if (trackedSteps.has(kind)) return;
    const tracked = canOrder ? window.octAnalytics?.beginCheckout(price.apparel, value("product"), quantity())
      : window.octAnalytics?.quoteDetails();
    if (tracked) trackedSteps.add(kind);
  }
  function advance() {
    if (step===2) return;
    const message=byId("octDesignMessage");
    const amount=quantity();
    if(!designComplete()){
      message.textContent=t.select;
      message.scrollIntoView({block:"nearest"});
      return;
    }
    if(!Number.isInteger(amount)||[...design.querySelectorAll('input[name^="size-"]:not(:disabled)')].some(el=>!el.validity.valid)){
      message.textContent=t.fit;
      return;
    }
    message.textContent="";
    advanced=true;
    trackContactStep();
    setStep(2);
  }
  function savePending(requestKey) {
    pending=requestKey;
    try{sessionStorage.setItem(pendingKey,requestKey);}catch{}
  }
  function openPaymentTab(requestKey) {
    try {
      const tab=window.open("about:blank","_blank");
      if(!tab)return;
      paymentTab={requestKey,tab};
      tab.opener=null;
      tab.document.documentElement.lang=lang;
      tab.document.title="Orlando Custom Tees";
      const message=tab.document.createElement("p");
      message.textContent=t.preparing+"…";
      message.style.cssText="font:600 18px system-ui;color:#123b61;margin:32px";
      tab.document.body.append(message);
    }catch{
      // The payment button on the saved order remains available if a browser blocks the tab.
    }
  }
  function finishPaymentTab(requestKey) {
    if(paymentTab?.requestKey!==requestKey)return;
    const {tab}=paymentTab;
    paymentTab=null;
    if(tab.closed)return;
    const link=byId("octPaymentLink");
    if(link.hidden||!link.href)tab.close();
    else tab.location.replace(link.href);
  }
  function revealReceipt() {
    receipt.hidden=false;
    document.querySelector("[data-oct-checkout-layout]").hidden=true;
    document.querySelector(".oct-quote-progress").hidden=true;
    mobile.hidden=true;
    document.body.classList.remove("oct-quote-with-mobile-price");
  }
  function showReceipt(record, focus=false) {
    loadedOrder=true;
    revealReceipt();
    const closed=record.status==="cancelled";
    byId("octPaymentTitle").textContent=record.paid?t.paid:closed?t.cancelled:t.awaiting;
    receiptText.textContent=record.paid?t.done:closed?t.closed:record.payment_method==="zelle"&&record.zelle?t.send:record.pending?t.retry:t.unpaid;
    const details=byId("octPaymentDetails");
    details.replaceChildren();
    for(const [label,value] of [[t.receipt,record.order_number],[t.total,integerPrice(record.total)?money.format(record.total):""],
      [t.recipient,record.zelle?.name&&record.zelle?.recipient?record.zelle.name+" · "+record.zelle.recipient:""]]){
      if(!value)continue;
      const term=document.createElement("dt"),description=document.createElement("dd");
      term.textContent=label;description.textContent=value;details.append(term,description);
    }
    const payLink=byId("octPaymentLink");
    payLink.hidden=true;
    payLink.removeAttribute("href");
    if(record.payment_url&&!record.paid&&!closed){
      try{
        const url=new URL(record.payment_url);
        if(url.protocol==="https:"&&!url.username&&!url.password&&["www.paypal.com","paypal.com"].includes(url.host)){
          payLink.href=url.href;payLink.hidden=false;payLink.textContent=t.paypal;
        }
      }catch{}
    }
    retry.hidden=record.paid||closed;
    purchaseReceipt = record.paid === true && !closed ? record : null;
    if (purchaseReceipt) window.octAnalytics?.purchase(record.order_number, record.purchase);
    if(focus)byId("octPaymentTitle").focus();
  }
  async function resume(requestKey, finish=false, focus=false) {
    if(checkingPayment)return;
    checkingPayment=true;
    retry.disabled=true;
    try{
      const result=await api("checkout-status",{requestKey,finish},AbortSignal.timeout(50000));
      if(pending!==requestKey||!result.checkout)return;
      showReceipt(result.checkout,focus);
      return result.checkout;
    }catch(error){
      if(pending!==requestKey)return;
      if(error.message==="404"&&!loadedOrder){
        if(receipt.hidden){pending=null;try{sessionStorage.removeItem(pendingKey);}catch{}}
        else{receiptText.textContent=t.missing;retry.hidden=true;}
      }else if(!receipt.hidden)receiptText.textContent=t.fail;
    }finally{retry.disabled=false;checkingPayment=false;}
  }
  function preparePayment(requestKey, record){
    if(record?.pending&&record.payment_method==="paypal"&&preparingFor!==requestKey){
      preparingFor=requestKey;
      void resume(requestKey,true).finally(()=>finishPaymentTab(requestKey));
    }else finishPaymentTab(requestKey);
  }
  byId("estimate-start").textContent=t.design;
  byId("octCheckoutTitle").textContent=t.checkout;
  byId("octContinue").textContent=t.next+" →";
  byId("octMobileContinue").textContent=t.nextSmall;
  byId("octMobilePriceLabel").textContent=t.option;
  document.querySelector(".oct-step-footnote").textContent=t.optionalShipping;
  byId("octContinue").onclick=byId("octMobileContinue").onclick=byId("octStepCheckout").onclick=advance;
  byId("octStepDesign").onclick=()=>setStep(1);
  byId("octStartNewQuote").onclick=()=>{
    if(paymentTab){paymentTab.tab.close();paymentTab=null;}
    pending=null;loadedOrder=false;preparingFor=null;
    try{sessionStorage.removeItem(pendingKey);}catch{}
    receipt.hidden=true;
    document.querySelector("[data-oct-checkout-layout]").hidden=false;
    document.querySelector(".oct-quote-progress").hidden=false;
    form.reset();
    advanced=false;purchaseReceipt=null;trackedSteps.clear();
    setStep(1);
  };
  retry.textContent=t.check;
  retry.onclick=()=>{if(pending)resume(pending,true);};
  form.addEventListener("oct:checkout-pricing",event=>{price=event.detail;draw();});
  for(const type of ["input","change"])form.addEventListener(type,event=>{
    if(event.target?.type==="file")needsFileReview=false;
    if(step===2&&["delivery",...names].includes(event.target?.name))estimateTax();
    draw();
  });
  form.addEventListener("oct:artwork-state",draw);
  form.addEventListener("oct:custom-quote-change",draw);
  setStep(1,false);
  try{pending=sessionStorage.getItem(pendingKey);}catch{}
  const emailKey=new URLSearchParams(location.hash.slice(1)).get("checkout");
  if(checkoutKeyPattern.test(emailKey||"")){
    savePending(emailKey);
    history.replaceState(null,"",location.pathname+location.search);
    revealReceipt();
    byId("octPaymentTitle").textContent=t.loadingOrder;
  }
  if(pending){
    const key=pending;
    void resume(key).then(record=>preparePayment(key,record));
  }
  document.addEventListener("visibilitychange",()=>{
    if(document.visibilityState==="visible"&&loadedOrder&&pending&&!retry.hidden)void resume(pending);
  });
  document.addEventListener("oct:analytics-consent",()=>{
    if (purchaseReceipt) window.octAnalytics?.purchase(purchaseReceipt.order_number, purchaseReceipt.purchase);
    else if (step === 2 && !loadedOrder) trackContactStep();
  });
  addEventListener("pageshow",event=>{if(event.persisted&&pending)resume(pending);});
  window.octCheckout={
    advance, acceptsSubmit:()=>step===2, isDirect:eligible,
    setBusy(value){busy=value;draw();},
    setIntent(data,requestKey){
      if(!eligible())return;
      data.set("checkout_method",value("payment_method"));
      data.set("checkout_language",lang);
      savePending(requestKey);
      if(value("payment_method")==="paypal")openPaymentTab(requestKey);
      for(const [name,amount] of Object.entries({apparel:price.apparel,rush:price.rushFee,tax:price.tax,shipping:price.shipping,total:price.total})){
        data.set("checkout_"+name,amount.toFixed(2));
      }
    },
    handled(received,key){
      if(!received.checkout){finishPaymentTab(key);return false;}
      savePending(key);
      showReceipt(received.checkout,true);
      preparePayment(key,received.checkout);
      return true;
    },
    submissionFailed(key){
      if(paymentTab?.requestKey===key){paymentTab.tab.close();paymentTab=null;}
    },
    error(code){
      if(code==="PRICE_CHANGED"){
        contextKey=undefined;estimateTax();form.dispatchEvent(new Event("oct:checkout-reprice"));
        approval.querySelector("input").checked=false;
        return t.changed;
      }
      if(code==="ARTWORK_REVIEW"){needsFileReview=true;draw();return t.fileReview;}
      if(code==="CHECKOUT_UNAVAILABLE"){paymentUnavailable=true;draw();return t.review;}
      return "";
    },
    reset(){advanced=false;trackedSteps.clear();needsFileReview=false;paymentUnavailable=false;setStep(1);},
  };
})();
