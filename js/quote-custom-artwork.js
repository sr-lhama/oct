(() => {
  'use strict';
  const form = document.querySelector('[data-quote-form]');
  const root = document.getElementById('oct-custom-artwork');
  if (!form || !root) return;

  const lang = document.documentElement.lang.slice(0, 2);
  const copy = {
    en: ['Search by model or brand', 'Add images', 'Front', 'Back', 'Left sleeve', 'Right sleeve',
      'Width (in)', 'Height (in)', 'Remove', 'Choose a color', 'Select a model', 'Choose a model and color to design it.',
      'Move artwork inside the highlighted area. Enter its print width in inches. Placement is confirmed before production.',
      'Artwork must be a PNG or JPG. Add up to four files, 10 MB combined.', 'This model is temporarily unavailable.',
      'Loading model…', 'No matching models', 'Artwork', 'Original file', 'Choose a view'],
    pt: ['Buscar por modelo ou marca', 'Adicionar imagens', 'Frente', 'Costas', 'Manga esquerda', 'Manga direita',
      'Largura (pol.)', 'Altura (pol.)', 'Remover', 'Escolha uma cor', 'Escolha um modelo', 'Escolha um modelo e uma cor para personalizar.',
      'Mova a arte dentro da área destacada. Digite a largura de impressão em polegadas. Confirmamos a aplicação antes da produção.',
      'Envie até quatro imagens PNG ou JPG, com até 10 MB no total.', 'Este modelo está temporariamente indisponível.',
      'Carregando modelo…', 'Nenhum modelo encontrado', 'Estampa', 'Arquivo original', 'Escolha a vista'],
    es: ['Buscar por modelo o marca', 'Agregar imágenes', 'Frente', 'Espalda', 'Manga izquierda', 'Manga derecha',
      'Ancho (pulg.)', 'Alto (pulg.)', 'Quitar', 'Elige un color', 'Elige un modelo', 'Elige un modelo y un color para personalizar.',
      'Mueve el diseño dentro del área marcada. Ingresa el ancho de impresión en pulgadas. Confirmamos la aplicación antes de producir.',
      'Añade hasta cuatro imágenes PNG o JPG, con un máximo de 10 MB en total.', 'Este modelo no está disponible en este momento.',
      'Cargando modelo…', 'No hay modelos que coincidan', 'Diseño', 'Archivo original', 'Elige una vista'],
  }[lang] || [];
  if (!copy.length) return;

  const endpoint = 'https://xemugzorxsmzmuuiidgu.supabase.co/functions/v1/oct-public-catalog';
  const brands = { gildan:'Gildan', 'next-level':'Next Level', 'bella-canvas':'BELLA+CANVAS',
    'team-365':'Team 365', 'core-365':'Core 365', flexfit:'Flexfit', yupoong:'Yupoong', valucap:'Valucap' };
  const sides = ['front', 'back', 'left-sleeve', 'right-sleeve'];
  const label = Object.fromEntries(sides.map((side, i) => [side, copy[i + 2]]));
  const offered = ({brand, category, title}) => Object.hasOwn(brands, brand) &&
    (/^(T-Shirts(?:$| - )|Fleece - (?:Premium|Core) - (?:Hood|Crew)$)/.test(category) || category === 'Polos' || (category === 'Headwear' && !/\b(?:beanie|visor|bucket)\b/i.test(title)));
  const featured = new Set([32, 3227, 13832, 13854, 13830, 395, 17017]);
  const productField = form.elements.product;
  const quantities = document.getElementById('oct-custom-sizes');
  const legacySizes = [...form.querySelectorAll('input[name^="size-"]')];
  const colorPicker = root.querySelector('[data-color]');
  const photo = root.querySelector('[data-photo]');
  const canvas = root.querySelector('[data-canvas]');
  const mask = root.querySelector('[data-mask]');
  const surface = root.querySelector('[data-surface]');
  const files = root.querySelector('[data-import]');
  const controls = root.querySelector('[data-layers]');
  const message = root.querySelector('[role="status"]');
  const view = root.querySelector('[data-view]');
  const search = document.getElementById('oct-model-search');
  const url = new URL(location.href);
  if (url.searchParams.get('standard') === '1') return;
  const initialStyle = Number(url.searchParams.get('style'));
  let models = [], model, color, side = 'front', layers = [], request = 0, picked, active = false, availableColors = [];
  let requestController;

  search.placeholder = copy[0];
  search.setAttribute('aria-label', copy[0]);
  files.setAttribute('aria-label', copy[1]);
  root.querySelector('[data-upload-label]').textContent = copy[1];
  root.querySelector('[data-editor-help]').textContent = copy[12];
  root.querySelector('[data-standard-checkout]').textContent = ({
    en:'Use the standard quote form',pt:'Usar o formulário padrão',es:'Usar el formulario estándar',
  })[lang];
  view.setAttribute('aria-label', copy[19]);
  colorPicker.setAttribute('aria-label', copy[9]);
  const round = value => Math.floor(value * 100) / 100;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const safePhoto = url => /^https:\/\/(?:cdn|www)\.ssactivewear\.com\/Images\/(?:Color|Style)\/[a-z0-9_.-]+\.(?:jpeg|jpg|png|webp)$/i.test(url || '') ? url : '';
  const title = item => brands[item.brand] + ' ' + item.model + ' · ' + item.title;
  const isSleeve = name => name.endsWith('-sleeve');

  // These are preview scales. The shop confirms the usable area on the physical garment.
  function workingArea(currentSide) {
    if (isSleeve(currentSide)) return {width:4, height:4, left:currentSide === 'left-sleeve' ? 68 : 12, top:28, w:20, h:23};
    if (model?.printKind === 'cap') return {width:4, height:2, left:29, top:36, w:42, h:24};
    return {width:12, height:12, left:25, top:25, w:50, h:50};
  }
  function notify() {
    form.dispatchEvent(new CustomEvent('oct:custom-quote-change', { bubbles:true }));
  }
  function removeAll() {
    for (const layer of layers) URL.revokeObjectURL(layer.url);
    layers = [];
    picked = null;
  }
  function drawModels() {
    const needle = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const results = models.filter(item => needle.every(word => title(item).toLowerCase().includes(word)));
    results.sort((a,b) => Number(featured.has(b.id)) - Number(featured.has(a.id)));
    const selected = model?.id || Number(productField.selectedOptions[0]?.dataset.styleId) || 0;
    if (selected && !results.some(item => item.id === selected)) {
      const item = models.find(item => item.id === selected);
      if (item) results.unshift(item);
    }
    productField.replaceChildren(new Option(results.length ? copy[10] : copy[16], ''));
    const groups = new Map();
    for (const item of results) {
      if (!groups.has(item.brand)) {
        const group = document.createElement('optgroup');
        group.label = brands[item.brand];
        productField.append(group);
        groups.set(item.brand, group);
      }
      const option = new Option(title(item), title(item));
      option.dataset.styleId = String(item.id);
      groups.get(item.brand).append(option);
      if (item.id === selected) option.selected = true;
    }
  }
  function drawSizes(previous = {}) {
    quantities.replaceChildren();
    for (const [index, size] of (color?.sizes || []).entries()) {
      const wrapper = document.createElement('div');
      wrapper.className = 'field';
      const input = document.createElement('input');
      input.type = 'number';
      input.name = 'size-' + size;
      input.id = 'oct-live-size-' + index;
      input.min = '0'; input.max = '500'; input.step = '1';
      input.value = previous[size] || '0';
      const heading = document.createElement('label');
      heading.htmlFor = input.id;
      heading.textContent = size;
      wrapper.append(heading, input);
      quantities.append(wrapper);
    }
  }
  function currentSizes() {
    return Object.fromEntries([...quantities.querySelectorAll('input')].map(input => [input.name.slice(5), input.value]));
  }
  function updateArtworkPosition(layer, image) {
    const area = workingArea(layer.side);
    const w = layer.width / area.width, h = layer.height / area.height;
    layer.x = clamp(layer.x, w / 2, 1 - w / 2);
    layer.y = clamp(layer.y, h / 2, 1 - h / 2);
    image.style.width = w * 100 + '%';
    image.style.height = h * 100 + '%';
    image.style.left = layer.x * 100 + '%';
    image.style.top = layer.y * 100 + '%';
  }
  function restrictSize(layer, width) {
    const area = workingArea(layer.side);
    const minimum = Math.max(.25, .25 * layer.ratio);
    const maximum = Math.min(area.width, area.height * layer.ratio);
    if (minimum > maximum) return false;
    layer.width = round(clamp(width, minimum, maximum));
    layer.height = round(layer.width / layer.ratio);
    layer.height = Math.max(.25, layer.height);
    return true;
  }
  function showCanvas() {
    surface.hidden = !color;
    if (!color) return;
    const area = workingArea(side);
    Object.assign(mask.style, {left:area.left+'%',top:area.top+'%',width:area.w+'%',height:area.h+'%'});
    const src = safePhoto(side === 'back' ? color.backImage : color.frontImage) || safePhoto(model.image);
    if (src) photo.src = src; else photo.removeAttribute('src');
    photo.hidden = !src;
    photo.alt = title(model) + ' · ' + color.name + ' · ' + label[side];
    canvas.dataset.side = side;
    mask.replaceChildren();
    for (const layer of layers.filter(layer => layer.side === side)) {
      const image = document.createElement('img');
      image.alt = layer.file.name;
      image.src = layer.url;
      image.tabIndex = 0;
      image.draggable = false;
      image.classList.toggle('is-selected', layer === picked);
      updateArtworkPosition(layer, image);
      image.addEventListener('pointerdown', event => {
        event.preventDefault();
        picked = layer;
        for (const other of mask.children) other.classList.toggle('is-selected', other === image);
        image.setPointerCapture(event.pointerId);
        const rect = mask.getBoundingClientRect();
        const start = {x:event.clientX, y:event.clientY, nx:layer.x, ny:layer.y};
        image.onpointermove = move => {
          layer.x = start.nx + (move.clientX - start.x) / rect.width;
          layer.y = start.ny + (move.clientY - start.y) / rect.height;
          updateArtworkPosition(layer, image);
        };
        const stop = () => { image.onpointermove = null; notify(); };
        image.onpointerup = stop;
        image.onpointercancel = stop;
      });
      image.addEventListener('keydown', event => {
        const moves = {ArrowLeft:[-.02,0],ArrowRight:[.02,0],ArrowUp:[0,-.02],ArrowDown:[0,.02]};
        if (!Object.hasOwn(moves, event.key)) return;
        event.preventDefault();
        const [dx,dy] = moves[event.key];
        layer.x += dx; layer.y += dy;
        updateArtworkPosition(layer, image);
        notify();
      });
      mask.append(image);
    }
  }
  function drawLayers() {
    controls.replaceChildren();
    layers.forEach((layer, index) => {
      const row = document.createElement('div');
      row.className = 'oct-custom-layer';
      const name = document.createElement('strong');
      name.textContent = copy[17] + ' ' + (index + 1) + ' · ' + layer.file.name;
      const location = document.createElement('select');
      location.setAttribute('aria-label', copy[19] + ' · ' + name.textContent);
      for (const section of view.options) location.add(new Option(section.text, section.value));
      location.value = layer.side;
      location.addEventListener('change', () => {
        const previous = layer.side;
        layer.side = location.value;
        if (!restrictSize(layer, layer.width)) { layer.side = previous; location.value = previous; return; }
        side = layer.side; view.value = side; picked = layer;
        showCanvas(); drawLayers(); notify();
      });
      const dimension = (caption, key) => {
        const wrapper = document.createElement('label');
        wrapper.textContent = caption;
        const number = document.createElement('input');
        const area = workingArea(layer.side);
        number.type = 'number'; number.step = '.01'; number.min = '.25';
        number.max = key === 'width' ? area.width : area.height; number.value = layer[key];
        number.addEventListener('change', () => {
          if (!Number.isFinite(number.valueAsNumber)) { number.value = layer[key]; return; }
          restrictSize(layer, key === 'width' ? number.valueAsNumber : number.valueAsNumber * layer.ratio);
          side = layer.side; view.value = side; picked = layer;
          showCanvas(); drawLayers(); notify();
        });
        wrapper.append(number);
        return wrapper;
      };
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'btn btn-outline btn-sm';
      remove.textContent = copy[8];
      remove.addEventListener('click', () => {
        layers.splice(index, 1);
        URL.revokeObjectURL(layer.url);
        drawLayers(); showCanvas(); notify();
      });
      row.append(name, location, dimension(copy[6], 'width'), dimension(copy[7], 'height'), remove);
      controls.append(row);
    });
    files.disabled = !color || layers.length >= 4;
  }
  async function importArtwork(incoming) {
    const size = layers.reduce((n, layer) => n + layer.file.size, 0);
    if (incoming.length + layers.length > 4 || !incoming.every(file => /^(image\/png|image\/jpeg)$/.test(file.type)) ||
      incoming.reduce((n, file) => n + file.size, size) > 10 * 1024 * 1024) {
      message.textContent = copy[13]; return;
    }
    const token = request;
    files.disabled = true;
    for (const file of incoming) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      try {
        await img.decode();
        if (!img.naturalWidth || !img.naturalHeight || token !== request) throw Error('Invalid image');
        const ratio = img.naturalWidth / img.naturalHeight;
        if (ratio < .03 || ratio > 30) throw Error('Invalid image aspect ratio');
        const layer = {file,url,ratio,side,x:.5,y:.5,width:0,height:0};
        if (!restrictSize(layer, workingArea(side).width * .55)) throw Error('Image does not fit the reference area');
        layers.push(layer); picked = layer;
      } catch {
        URL.revokeObjectURL(url);
        if (token === request) message.textContent = copy[13];
      }
    }
    drawLayers(); showCanvas(); notify();
  }
  function selectColor(code) {
    const previous = currentSizes();
    color = availableColors?.find(item => item.code === code);
    form.elements.color.value = color?.name || '';
    drawSizes(previous); showCanvas(); drawLayers(); notify();
  }
  async function loadModel(id, restore) {
    const token = ++request;
    requestController?.abort();
    requestController = new AbortController();
    removeAll(); model = models.find(item => item.id === id); color = undefined;
    form.elements.color.value = '';
    availableColors = [];
    colorPicker.replaceChildren(new Option(copy[9], ''));
    colorPicker.disabled = true;
    drawSizes(); showCanvas(); drawLayers(); notify();
    message.textContent = model ? copy[15] : copy[11];
    if (!model) return;
    try {
      const response = await fetch(endpoint + '?' + new URLSearchParams({style:id}), {signal:requestController.signal});
      if (!response.ok) throw Error('Unavailable');
      const data = await response.json();
      if (token !== request) return;
      if (!data.style?.printKind || !data.colors?.length || data.style.id !== id) throw Error('Unavailable');
      model = {...model, ...data.style};
      availableColors = data.colors;
      const availableSides = ['shirt','sweatshirt'].includes(model.printKind) ? sides : sides.slice(0,2);
      view.replaceChildren(...availableSides.map(name => new Option(label[name], name)));
      side = 'front'; view.value = side;
      colorPicker.append(...data.colors.map(item => new Option(item.name, item.code)));
      colorPicker.disabled = false;
      const preferred = data.colors.find(item => item.code === restore?.colorCode || item.name === restore?.colorName)
        || data.colors.find(item => /^(black|white)$/i.test(item.name)) || data.colors[0];
      colorPicker.value = preferred.code;
      message.textContent = '';
      selectColor(preferred.code);
      if (restore) drawSizes(restore.sizes);
      notify();
    } catch {
      if (token === request) message.textContent = copy[14];
    }
  }
  const snapshot = () => ({
    styleId: model?.id, colorCode: color?.code || '',
    items: Object.entries(currentSizes()).filter(([,qty]) => Number(qty) !== 0).map(([size,qty]) => ({size,qty:Number(qty)})),
    prints: layers.map(({side,width,height,x,y}) => ({side,width,height,x,y})),
  });
  function prepare(data) {
    data.set('custom_quote', JSON.stringify(snapshot()));
    layers.forEach((layer, index) => data.set('customArtwork' + index, layer.file, layer.file.name));
  }
  function draft() {
    return {styleId:model?.id,colorCode:color?.code,sizes:currentSizes(),artwork:layers.map(layer => ({
      file: layer.file, side:layer.side, width:layer.width, ratio:layer.ratio, x:layer.x, y:layer.y,
    }))};
  }
  async function restore(saved) {
    if (!active || !models.some(item => item.id === saved.styleId)) return false;
    model = models.find(item => item.id === saved.styleId);
    search.value = '';
    drawModels();
    await loadModel(saved.styleId, saved);
    if (!color || color.code !== saved.colorCode) return false;
    for (const art of saved.artwork.slice(0,4)) {
      if (!(art.file instanceof Blob) || ![...view.options].some(option => option.value === art.side)) continue;
      const layer = {...art,url:URL.createObjectURL(art.file)};
      if (restrictSize(layer, layer.width)) layers.push(layer);
      else URL.revokeObjectURL(layer.url);
    }
    drawLayers(); showCanvas(); notify();
    return layers.length === saved.artwork.length;
  }
  function start(catalog) {
    models = catalog.filter(offered);
    if (!models.length) return;
    active = true;
    form.dataset.octCustomQuote = 'yes';
    const previous = productField.value;
    const initial = models.find(item => item.id === initialStyle) ||
      models.filter(item => previous && previous.toLowerCase().includes((brands[item.brand] + ' ' + item.model).toLowerCase()))
        .sort((a,b) => b.model.length - a.model.length)[0];
    model = initial;
    root.hidden = false;
    search.hidden = false;
    for (const field of legacySizes) {
      field.disabled = true;
      field.removeAttribute('name');
      field.closest('.field').hidden = true;
    }
    form.querySelector('#octManualColor').disabled = true;
    drawModels();
    if (initial) loadModel(initial.id, {colorName:new URLSearchParams(location.search).get('color')});
    else loadModel(0);
  }

  productField.addEventListener('change', () => {
    if (active) loadModel(Number(productField.selectedOptions[0]?.dataset.styleId));
  });
  search.addEventListener('input', drawModels);
  colorPicker.addEventListener('change', () => selectColor(colorPicker.value));
  view.addEventListener('change', () => { side = view.value; showCanvas(); });
  files.addEventListener('change', () => {
    const incoming = [...files.files];
    files.value = '';
    void importArtwork(incoming);
  });
  form.addEventListener('reset', () => queueMicrotask(() => {
    if (active) { search.value = ''; loadModel(0); drawModels(); }
  }));
  window.octCustomArtwork = { active:() => active, snapshot, prepare, draft, restore };

  // Saved legacy drafts retain their original editor and selections.
  const draftRequest = new Promise(resolve => {
    const db = indexedDB.open('oct-quote-draft-v1', 1);
    db.onupgradeneeded = () => db.result.createObjectStore('drafts');
    db.onerror = () => resolve(null);
    db.onblocked = () => resolve(null);
    db.onsuccess = () => {
      const store = db.result.transaction('drafts').objectStore('drafts');
      const result = store.get('current');
      result.onsuccess = () => { db.result.close(); resolve(result.result); };
      result.onerror = () => { db.result.close(); resolve(null); };
    };
  }).catch(() => null);
  const load = async url => {
    const resp = await fetch(url, {signal:AbortSignal.timeout(8500)});
    if (!resp.ok) throw Error('Model catalog unavailable');
    return (await resp.json()).styles;
  };
  Promise.all([load(endpoint).catch(() => load('/assets/apparel-brands/catalog.json')), draftRequest])
    .then(([catalog, draft]) => {
      if (Array.isArray(catalog) && (!draft || draft.custom || Date.now() - draft.savedAt > 30 * 86400000)) start(catalog);
    }).catch(() => {});
})();
