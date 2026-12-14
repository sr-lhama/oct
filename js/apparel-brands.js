(() => {
  "use strict";
  const section = document.getElementById("apparel-catalog");
  const tiles = [...document.querySelectorAll(".oct-brand-tile[data-brand]")];
  const results = document.getElementById("oct-brand-results");
  const heading = document.getElementById("oct-brand-result-title");
  const status = document.getElementById("oct-brand-status");
  const cards = document.getElementById("oct-brand-products");
  const featured = section.querySelector("[data-featured-catalog]");
  const query = document.getElementById("oct-brand-query");
  const more = document.getElementById("oct-brand-more");
  const back = results.querySelector("[data-brand-clear]");
  const lang = location.pathname.match(/^\/(pt|es)(?:\/|$)/)?.[1] || "en";
  const copy = {
    en: {
      find:"Find a style or model", show:"Show more", back:"← All apparel", quote:"Customize & get a quote",
      loading:"Loading styles from S&S Activewear…", error:"The brand catalog is temporarily unavailable.",
      cached:"Showing the latest saved catalog.", empty:"No styles match your search.",
      count:(shown,total)=>`Showing ${shown} of ${total} styles`, image:"Product photo unavailable",
    },
    pt: {
      find:"Buscar peça ou modelo", show:"Ver mais peças", back:"← Todas as peças", quote:"Personalizar e pedir orçamento",
      loading:"Carregando modelos da S&S Activewear…", error:"O catálogo por marca está temporariamente indisponível.",
      cached:"Exibindo a última versão salva do catálogo.", empty:"Nenhuma peça corresponde à busca.",
      count:(shown,total)=>`Exibindo ${shown} de ${total} peças`, image:"Foto da peça indisponível",
    },
    es: {
      find:"Buscar prenda o modelo", show:"Ver más prendas", back:"← Todas las prendas", quote:"Personalizar y pedir presupuesto",
      loading:"Cargando modelos de S&S Activewear…", error:"El catálogo por marca no está disponible en este momento.",
      cached:"Mostrando la última versión guardada del catálogo.", empty:"No hay prendas que coincidan con tu búsqueda.",
      count:(shown,total)=>`Mostrando ${shown} de ${total} prendas`, image:"Foto de la prenda no disponible",
    },
  }[lang];
  const liveCatalog = "https://xemugzorxsmzmuuiidgu.supabase.co/functions/v1/oct-public-catalog";
  const savedCatalog = "/assets/apparel-brands/catalog.json";
  const standardModels = new Map(Object.entries({
    "gildan:64000":"Gildan 64000 Softstyle",
    "gildan:18500":"Gildan 18500 Hoodie",
    "next-level:6210":"Next Level 6210 CVC",
    "team-365:TT11":"Team 365 TT11 Performance",
    "team-365:TT11L":"Team 365 TT11L Long Sleeve",
    "team-365:TT21":"Team 365 TT21 Polo",
    "flexfit:110M5":"Flexfit 110M5",
  }));
  const topModels = new Set(["64000","5000","5400","18500","6210","3001","TT11","TT11L","TT21","88181","78181","110M5","6511","6606","VC300"]);
  const localPhotoFolders = {gildan:"Gildan", "next-level":"Next_Level", "team-365":"Team_365", flexfit:"Flexfit"};
  const brandNames = new Map(tiles.map(tile => [tile.dataset.brand,tile.getAttribute("aria-label")]));
  const pageSize = 16;
  let selected = "", catalog, retrieval, version = 0, shown = 0, matching = [], fallback = false;
  const make = (tag,className,text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  query.previousElementSibling.textContent = copy.find;
  query.placeholder = "64000, TT21…";
  back.textContent = copy.back;
  more.textContent = copy.show;

  async function retrieve(url) {
    const response = await fetch(url,{signal:AbortSignal.timeout(8500)});
    if (!response.ok) throw Error("Catalog unavailable");
    const data = await response.json();
    if (!Array.isArray(data.styles) || !data.styles.length) throw Error("Empty catalog");
    return data.styles;
  }
  function load() {
    if (!retrieval) retrieval = retrieve(liveCatalog).catch(async () => {
      const saved = await retrieve(savedCatalog);
      fallback = true;
      return saved;
    }).then(styles => catalog = styles).catch(error => { retrieval = null; throw error; });
    return retrieval;
  }
  function productCard(style) {
    const brand = brandNames.get(style.brand);
    const modelKey = style.brand + ":" + style.model;
    const article = make("article","oct-brand-product");
    const photo = make("div","oct-brand-photo");
    const unavailable = () => photo.replaceChildren(make("small","",copy.image));
    const supplierImage = /^https:\/\/(?:www|cdn)\.ssactivewear\.com(\/Images\/Style\/[A-Za-z0-9_.-]+\.(?:jpe?g|png|webp))$/i.exec(style.image);
    const localFolder = localPhotoFolders[style.brand];
    const localPhoto = standardModels.has(modelKey) && localFolder
      ? "/assets/catalog/Fotos/" + localFolder + "/" + style.model + "/" + localFolder + "_" + style.model + "_White_Front_High.webp"
      : "";
    if (supplierImage || localPhoto) {
      const img = make("img");
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 420;
      img.height = 420;
      img.addEventListener("error",()=>{
        if (localPhoto && img.getAttribute("src") !== localPhoto) img.src = localPhoto;
        else unavailable();
      });
      img.src = supplierImage ? "https://cdn.ssactivewear.com" + supplierImage[1] : localPhoto;
      photo.append(img);
    } else unavailable();
    const details = make("div","oct-brand-details");
    const action = make("a","btn btn-outline btn-sm",copy.quote);
    const supplierModel = (style.category === "Headwear" ? "Custom Cap: " : "") + brand + " " + style.model + " " + style.title;
    const model = standardModels.get(modelKey) || supplierModel.slice(0,120);
    const prefix = lang === "en" ? "" : "/" + lang;
    action.href = prefix + "/quote.html?" + new URLSearchParams({product:model,style:String(style.id)}) + "#estimate-start";
    action.dataset.octCta = "manufacturer_catalog";
    details.append(make("p","",brand + " · " + style.model),make("h3","",style.title),action);
    article.append(photo,details);
    return article;
  }
  function appendPage() {
    const batch = matching.slice(shown, shown + pageSize);
    cards.append(...batch.map(productCard));
    shown += batch.length;
    more.hidden = shown >= matching.length;
    status.textContent = (matching.length ? copy.count(shown, matching.length) : copy.empty) + (fallback ? " " + copy.cached : "");
  }
  function render() {
    const term = query.value.trim().toLowerCase();
    matching = (catalog || []).filter(style => style.brand === selected &&
      (!term || (style.model + " " + style.title + " " + style.category).toLowerCase().includes(term)));
    matching.sort((a,b) => Number(topModels.has(b.model)) - Number(topModels.has(a.model)));
    shown = 0;
    cards.replaceChildren();
    appendPage();
  }
  function setUrl(brand) {
    const url = new URL(location.href);
    if (brand) {
      url.searchParams.set("brand",brand);
      if (!url.hash || url.hash === "#apparel-catalog-title") url.hash = "apparel-catalog";
    } else url.searchParams.delete("brand");
    if (url.href !== location.href) history.pushState(null,"",url);
  }
  async function select(brand, interactive = false) {
    selected = brandNames.has(brand) ? brand : "";
    const request = ++version;
    for (const tile of tiles) tile.setAttribute("aria-pressed",String(tile.dataset.brand === selected));
    section.toggleAttribute("data-brand-selected",Boolean(selected));
    results.hidden = !selected;
    featured.hidden = Boolean(selected);
    if (interactive) setUrl(selected);
    if (!selected) return;
    heading.textContent = brandNames.get(selected);
    query.value = "";
    query.disabled = true;
    status.textContent = copy.loading;
    cards.replaceChildren();
    more.hidden = true;
    if (interactive && heading.getBoundingClientRect().top > window.innerHeight - 120) {
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:"start"});
    }
    try {
      await load();
      if (request !== version) return;
      query.disabled = false;
      render();
    } catch {
      if (request === version) status.textContent = copy.error;
    }
  }
  for (const tile of tiles) {
    tile.addEventListener("click",() => select(tile.dataset.brand,true));
    const img = tile.querySelector("img");
    const showName = () => { img.hidden = true; tile.classList.add("oct-brand-missing"); };
    img.addEventListener("error", showName, {once:true});
    if (img.complete && !img.naturalWidth) showName();
  }
  for (const clear of document.querySelectorAll("[data-brand-clear]")) clear.addEventListener("click",() => {
    if (!selected) return;
    select("",true);
    if (clear === back) document.getElementById("apparel-brands-title").scrollIntoView({block:"start"});
  });
  query.addEventListener("input",render);
  more.addEventListener("click",appendPage);
  const restore = () => select(new URLSearchParams(location.search).get("brand") || "");
  window.addEventListener("popstate",restore);
  restore();
})();
