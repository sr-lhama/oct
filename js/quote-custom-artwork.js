(() => {
  'use strict';
  const form = document.querySelector('[data-quote-form]');
  const root = document.getElementById('oct-custom-artwork');
  const pickerRoot = document.getElementById('oct-product-picker');
  const productPicker = window.octProductPicker;
  if (!form || !root || !pickerRoot || !productPicker) return;

  const lang = document.documentElement.lang.slice(0, 2);
  const copy = {
    en: ['Search by model or brand', 'Add images', 'Front', 'Back', 'Left sleeve', 'Right sleeve',
      'Width (in)', 'Height (in)', 'Remove', 'Choose a color', 'Select a model', 'Choose a model and color to design it.',
      'Move the artwork and drag the corner to resize. The approximate print measurements update as you resize.',
      'Artwork must be a PNG or JPG. Add up to four files, 10 MB combined.', 'This model is temporarily unavailable.',
      'Loading model…', 'No matching models', 'Artwork', 'Original file', 'Choose a view'],
    pt: ['Buscar por modelo ou marca', 'Adicionar imagens', 'Frente', 'Costas', 'Manga esquerda', 'Manga direita',
      'Largura (pol.)', 'Altura (pol.)', 'Remover', 'Escolha uma cor', 'Escolha um modelo', 'Escolha um modelo e uma cor para personalizar.',
      'Posicione a arte e arraste o canto para redimensionar. As medidas aproximadas da estampa são atualizadas conforme o tamanho.',
      'Envie até quatro imagens PNG ou JPG, com até 10 MB no total.', 'Este modelo está temporariamente indisponível.',
      'Carregando modelo…', 'Nenhum modelo encontrado', 'Estampa', 'Arquivo original', 'Escolha a vista'],
    es: ['Buscar por modelo o marca', 'Agregar imágenes', 'Frente', 'Espalda', 'Manga izquierda', 'Manga derecha',
      'Ancho (pulg.)', 'Alto (pulg.)', 'Quitar', 'Elige un color', 'Elige un modelo', 'Elige un modelo y un color para personalizar.',
      'Coloca el diseño y arrastra la esquina para cambiar su tamaño. Las medidas aproximadas se actualizan al redimensionarlo.',
      'Añade hasta cuatro imágenes PNG o JPG, con un máximo de 10 MB en total.', 'Este modelo no está disponible en este momento.',
      'Cargando modelo…', 'No hay modelos que coincidan', 'Diseño', 'Archivo original', 'Elige una vista'],
  }[lang] || [];
  if (!copy.length) return;

  const endpoint = 'https://xemugzorxsmzmuuiidgu.supabase.co/functions/v1/oct-public-catalog';
  const { brands, safePhoto, title, typeOf } = productPicker;
  const sides = ['front', 'back', 'left-sleeve', 'right-sleeve'];
  const label = Object.fromEntries(sides.map((side, i) => [side, copy[i + 2]]));
  const offered = item => typeOf(item) || (Object.hasOwn(brands, item.brand) &&
    (/^Fleece - (?:Premium|Core) - Crew$/.test(item.category) ||
     /^T-Shirts(?:$| - )/.test(item.category)));
  const resizeLabel = ({en:'Resize artwork', pt:'Redimensionar estampa', es:'Cambiar tamaño del diseño'})[lang];
  const productField = form.elements.product;
  const quantities = document.getElementById('oct-custom-sizes');
  const legacySizes = [...form.querySelectorAll('input[name^="size-"]')];
  const photo = root.querySelector('[data-photo]');
  const photoStatus = root.querySelector('[data-photo-status]');
  const canvas = root.querySelector('[data-canvas]');
  const mask = root.querySelector('[data-mask]');
  const surface = root.querySelector('[data-surface]');
  const files = root.querySelector('[data-import]');
  const controls = root.querySelector('[data-layers]');
  const message = root.querySelector('[role="status"]');
  const view = root.querySelector('[data-view]');
  const editorTitle = root.querySelector('[data-editor-title]');
  const changeGarment = root.querySelector('[data-change-garment]');
  const url = new URL(location.href);
  if (url.searchParams.get('standard') === '1') return;
  const initialStyle = Number(url.searchParams.get('style'));
  let models = [], model, color, side = 'front', layers = [], request = 0, picked, active = false, availableColors = [];
  let requestController, picker, availableSides = [];
  let importing = false, displayedPhoto = '', photoReady = false;
  const photoAspects = new Map();
  const failedPhotos = new Set();
  const photoCopy = ({
    en: {loading:'Loading garment photo…', unavailable:'This view is unavailable for the selected color.'},
    pt: {loading:'Carregando foto da peça…', unavailable:'Esta vista está indisponível para a cor selecionada.'},
    es: {loading:'Cargando la foto de la prenda…', unavailable:'Esta vista no está disponible para el color seleccionado.'},
  })[lang];
  view.setAttribute('aria-label', copy[19]);
  files.setAttribute('aria-label', copy[1]);
  root.querySelector('[data-upload-label]').textContent = copy[1];
  root.querySelector('[data-editor-help]').textContent = copy[12];
  pickerRoot.querySelector('[data-standard-checkout]').textContent = ({
    en:'Use the standard quote form',pt:'Usar o formulário padrão',es:'Usar el formulario estándar',
  })[lang];
  const round = value => Math.floor(value * 100 + 1e-8) / 100;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const isSleeve = name => name.endsWith('-sleeve');
  const isGildan18500 = () => model?.brand === 'gildan' && model.model === '18500';
  const isTeam365TT11L = () => model?.brand === 'team-365' && model.model === 'TT11L';
  const isTeam365TT21 = () => model?.brand === 'team-365' && model.model === 'TT21';
  const isFlexfit110M5 = () => model?.brand === 'flexfit' && model.model === '110M5';
  const maskVersion = 3;

  // Coordinates in the fitted photograph, taken from the marked front, back and sleeve references.
  const shirtFrontMask = {left:.260, top:.177, width:.482, height:.718};
  const shirtBackMask = {left:.266, top:.141, width:.474, height:.760};
  const sleeveMask = {left:.446, top:.290, width:.207, height:.116};
  const modeledShortSleeveMask = {left:.688, top:.488, width:.100, height:.080};
  const modeledLongSleeveMask = {left:.686, top:.424, width:.095, height:.130};
  const angledSleeveMask = {left:.704, top:.405, width:.110, height:.115};
  const angledHoodieSleeveMask = {left:.802, top:.422, width:.087, height:.135};
  const hoodieFrontMask = {left:.253, top:.229, width:.516, height:.646};
  const hoodieBackMask = {left:.262, top:.254, width:.461, height:.642};
  const longShirtMasks = {
    front:{left:.250, top:.208, width:.518, height:.690},
    back:{left:.219, top:.113, width:.555, height:.798},
  };
  const poloMasks = {
    front:{left:.258, top:.288, width:.495, height:.594},
    back:{left:.240, top:.200, width:.523, height:.665},
  };
  const capFrontMask = {left:.130, top:.317, width:.747, height:.265};
  const longShirtSleeveMask = {
    left:.625, top:.398, width:.177, height:.552,
    rows: [
      [0, .397, .721], [.019, .382, .868], [.072, .353, .971], [.253, .353, .971],
      [.426, .353, .956], [.491, .324, .912], [.547, .324, .868], [.608, .324, .809],
      [.660, .294, .779], [.758, .294, .691], [.819, .279, .691], [.879, .162, .574],
      [.932, .044, .515], [.955, .029, .500], [.974, .059, .485], [.992, .206, .456],
      [1, .353, .456],
    ],
  };
  const hoodieSleeveMask = {
    left:.750, top:.235, width:.193, height:.634,
    // Each row gives the inside of the marked sleeve silhouette at that height.
    rows: [
      [0, .535, .555], [.063, .500, .566], [.102, .445, .580], [.141, .380, .635],
      [.191, .270, .689], [.240, .175, .715], [.289, .095, .728], [.349, .041, .817],
      [.395, .018, .852], [.454, .041, .864], [.516, .069, .905], [.582, .094, .946],
      [.651, .121, .974], [.721, .148, .974], [.790, .229, .974], [.849, .229, .974],
      [.902, .229, .932], [.944, .229, .878], [.974, .270, .839], [.990, .337, .755],
      [1, .375, .487],
    ],
  };
  const hoodieDirectSleeveMask = {
    left:.431, top:.174, width:.206, height:.722,
    rows: [
      [0, .492, .614], [.028, .455, .797], [.066, .401, .891], [.122, .290, .945],
      [.168, .135, .973], [.221, .054, .993], [.297, .020, .980], [.381, .020, .966],
      [.496, .047, .905], [.602, .060, .824], [.711, .081, .750], [.804, .094, .669],
      [.890, .101, .609], [.956, .108, .554], [.990, .122, .534], [1, .135, .493],
    ],
  };

  function candidatesForView(currentSide) {
    if (!color) return [];
    if (isSleeve(currentSide)) {
      return isGildan18500()
        ? [color.sideImage, color.directSideImage, color.onModelSideImage]
        : [color.directSideImage, color.sideImage, color.onModelSideImage];
    }
    if (currentSide === 'back') return [color.backImage];
    return [color.frontImage, model?.image];
  }
  function photoForView(currentSide) {
    return candidatesForView(currentSide).map(safePhoto).find(src => src && !failedPhotos.has(src)) || '';
  }
  function sleeveMaskForPhoto(src) {
    if (isGildan18500() && src && src === safePhoto(color?.directSideImage)) return hoodieDirectSleeveMask;
    if (src && src === safePhoto(color?.onModelSideImage)) {
      if (isTeam365TT11L()) return longShirtSleeveMask;
      return typeOf(model) === 'long' || model?.printKind === 'sweatshirt' ? modeledLongSleeveMask : modeledShortSleeveMask;
    }
    if (src && src === safePhoto(color?.sideImage) && src !== safePhoto(color?.directSideImage)) {
      if (isGildan18500()) return hoodieSleeveMask;
      return model?.printKind === 'sweatshirt' ? angledHoodieSleeveMask : angledSleeveMask;
    }
    return sleeveMask;
  }
  function bodyMask(currentSide) {
    const front = currentSide === 'front';
    if (isTeam365TT11L()) return longShirtMasks[currentSide];
    if (isTeam365TT21()) return poloMasks[currentSide];
    if (isFlexfit110M5() && front) return capFrontMask;
    if (isGildan18500()) return front ? hoodieFrontMask : hoodieBackMask;
    if (model?.printKind === 'shirt') return front ? shirtFrontMask : shirtBackMask;
  }
  function defaultBodyArea(cap) {
    return cap ? {left:.29, top:.36, w:.42, h:.24} : {left:.25, top:.25, w:.5, h:.5};
  }
  function fitMaskToPhoto(template, currentSide) {
    const aspect = photoAspects.get(photoForView(currentSide)) || .8;
    const fitWidth = Math.min(1, aspect);
    const fitHeight = Math.min(1, 1 / aspect);
    const right = currentSide === 'right-sleeve';
    const left = right ? 1 - template.left - template.width : template.left;
    const rows = right ? template.rows?.map(([y, start, end]) => [y, 1 - end, 1 - start]) : template.rows;
    return {
      left:(1 - fitWidth) / 2 + left * fitWidth,
      top:(1 - fitHeight) / 2 + template.top * fitHeight,
      w:template.width * fitWidth, h:template.height * fitHeight, rows,
    };
  }
  function workingArea(currentSide) {
    const sleeve = isSleeve(currentSide);
    const cap = model?.printKind === 'cap';
    const maxWidth = sleeve || cap ? 4 : 12;
    const maxHeight = cap ? 2 : sleeve ? 4 : 12;
    const template = sleeve ? sleeveMaskForPhoto(photoForView(currentSide)) : bodyMask(currentSide);
    if (!template) {
      return {width:maxWidth, height:maxHeight, maxWidth, maxHeight, ...defaultBodyArea(cap)};
    }
    const area = fitMaskToPhoto(template, currentSide);
    const maskAspect = area.w / area.h;
    // Use one proportional scale so the on-screen art and its measured aspect ratio match.
    // Per-artwork size limits still use the existing quote dimensions.
    const width = Math.max(maxWidth, maxHeight * maskAspect);
    return {
      width, height:width / maskAspect, maxWidth,
      maxHeight:area.rows ? Math.min(22, round(width / maskAspect)) : maxHeight,
      ...area,
    };
  }
  function notify() {
    form.dispatchEvent(new CustomEvent('oct:custom-quote-change', { bubbles:true }));
  }
  function removeAll() {
    for (const layer of layers) URL.revokeObjectURL(layer.url);
    layers = [];
    picked = null;
  }
  function showEditor(editing, focus = true) {
    if (editing && !color) return;
    form.toggleAttribute('data-oct-design-editing', editing);
    root.hidden = !editing;
    picker.showEditor(editing, focus);
    if (editing && focus) editorTitle.focus();
    notify();
  }
  function setView(name) {
    side = name;
    for (const control of view.children) control.setAttribute('aria-pressed', String(control.dataset.side === name));
    showCanvas();
  }
  function setProductValue(item) {
    const value = item ? title(item) : '';
    productField.replaceChildren(new Option(value, value, true, true));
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
  function sleeveEdgesAt(rows, y) {
    const next = rows.findIndex(row => row[0] >= y);
    if (next <= 0) return rows[next === 0 ? 0 : rows.length - 1].slice(1);
    const [startY, startLeft, startRight] = rows[next - 1];
    const [endY, endLeft, endRight] = rows[next];
    const distance = (y - startY) / (endY - startY);
    return [startLeft + (endLeft - startLeft) * distance, startRight + (endRight - startRight) * distance];
  }
  function sleevePlacement(area, w, h, x, y) {
    const topLimit = h / 2, bottomLimit = 1 - h / 2;
    if (topLimit > bottomLimit) return null;
    function placeAt(center) {
      const top = center - h / 2;
      const bottom = center + h / 2;
      const [topLeft, topRight] = sleeveEdgesAt(area.rows, top);
      const [bottomLeft, bottomRight] = sleeveEdgesAt(area.rows, bottom);
      let left = Math.max(topLeft, bottomLeft), right = Math.min(topRight, bottomRight);
      for (const [rowY, rowLeft, rowRight] of area.rows) {
        if (rowY > top && rowY < bottom) {
          left = Math.max(left, rowLeft);
          right = Math.min(right, rowRight);
        }
      }
      if (right - left < w) return null;
      return {x:clamp(x, left + w / 2, right - w / 2), y:center};
    }
    const requested = placeAt(clamp(y, topLimit, bottomLimit));
    if (requested) return requested;
    let closest = null, closestDistance = Infinity;
    // Nearby rows keep an image on the fabric when the shoulder or cuff is too narrow.
    for (let i = 0; i <= 96; i++) {
      const candidate = placeAt(topLimit + (bottomLimit - topLimit) * i / 96);
      if (!candidate) continue;
      const distance = ((candidate.x - x) * area.w) ** 2 + ((candidate.y - y) * area.h) ** 2;
      if (distance < closestDistance) {
        closest = candidate;
        closestDistance = distance;
      }
    }
    return closest;
  }
  function artworkBounds(layer) {
    const area = workingArea(layer.side);
    const w = layer.width / area.width, h = layer.height / area.height;
    const shaped = area.rows && sleevePlacement(area, w, h, layer.x, layer.y);
    return {w,h,x:shaped ? shaped.x : clamp(layer.x, w / 2, 1 - w / 2),
      y:shaped ? shaped.y : clamp(layer.y, h / 2, 1 - h / 2)};
  }
  function updateArtworkPosition(layer, image) {
    const {w,h,x,y} = artworkBounds(layer);
    layer.x = x;
    layer.y = y;
    image.style.width = w * 100 + '%';
    image.style.height = h * 100 + '%';
    image.style.left = layer.x * 100 + '%';
    image.style.top = layer.y * 100 + '%';
  }
  function restrictSize(layer, width) {
    const area = workingArea(layer.side);
    const minimum = Math.max(.25, .25 * layer.ratio);
    const maximum = Math.min(area.width, area.maxWidth, Math.min(area.height, area.maxHeight) * layer.ratio);
    if (minimum > maximum) return false;
    const heightFor = size => Math.max(.25, round(size / layer.ratio));
    let nextWidth = round(clamp(width, minimum, maximum));
    if (area.rows) {
      const fits = size => sleevePlacement(area, size / area.width, heightFor(size) / area.height, layer.x, layer.y);
      if (!fits(nextWidth)) {
        let low = Math.ceil(minimum * 100), high = Math.floor(nextWidth * 100);
        if (low > high || !fits(low / 100)) return false;
        while (low < high) {
          const trial = Math.ceil((low + high) / 2);
          if (fits(trial / 100)) low = trial;
          else high = trial - 1;
        }
        nextWidth = low / 100;
      }
    }
    layer.width = nextWidth;
    layer.height = heightFor(nextWidth);
    return true;
  }
  function drawMaskOutline(rows) {
    mask.toggleAttribute('data-contour', Boolean(rows));
    if (!rows) return;
    const points = rows.map(([y,left]) => [left,y])
      .concat(rows.slice().reverse().map(([y,,right]) => [right,y]));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const shape = document.createElementNS(svg.namespaceURI, 'polygon');
    shape.setAttribute('points', points.map(([x,y]) => (x*100)+','+(y*100)).join(' '));
    shape.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.append(shape);
    mask.append(svg);
  }
  function showCanvas() {
    surface.hidden = !color;
    if (!color) {
      displayedPhoto = '';
      photoReady = false;
      photo.removeAttribute('src');
      files.disabled = true;
      return;
    }

    const src = photoForView(side);
    if (src !== displayedPhoto) {
      displayedPhoto = src;
      if (src) photo.src = src;
      else photo.removeAttribute('src');
    }
    photoReady = Boolean(src && photo.complete && photo.naturalWidth && photo.currentSrc === src);
    photo.hidden = !photoReady;
    mask.hidden = !photoReady;
    canvas.dataset.photoState = photoReady ? 'ready' : src ? 'loading' : 'unavailable';
    photoStatus.hidden = photoReady;
    photoStatus.textContent = photoReady ? '' : src ? photoCopy.loading : photoCopy.unavailable;
    photo.classList.toggle('oct-photo-mirrored', side === 'right-sleeve');
    photo.alt = title(model) + ' · ' + color.name + ' · ' + label[side];
    canvas.dataset.side = side;
    files.disabled = !photoReady || importing || layers.length >= 4;
    if (!photoReady) return;

    photoAspects.set(src, photo.naturalWidth / photo.naturalHeight);
    const area = workingArea(side);
    Object.assign(mask.style, {left:area.left*100+'%',top:area.top*100+'%',width:area.w*100+'%',height:area.h*100+'%'});
    mask.replaceChildren();
    drawMaskOutline(area.rows);
    for (const layer of layers.filter(layer => layer.side === side)) {
      const frame = document.createElement('div');
      frame.className = 'oct-custom-image-layer';
      frame.classList.toggle('is-selected', layer === picked);

      const image = document.createElement('img');
      image.alt = layer.file.name;
      image.src = layer.url;
      image.tabIndex = 0;
      image.draggable = false;

      const resize = document.createElement('button');
      resize.type = 'button';
      resize.className = 'oct-custom-resize';
      resize.setAttribute('aria-label', resizeLabel + ' · ' + layer.file.name);
      const measure = document.createElement('span');
      measure.className = 'oct-custom-dimensions';
      frame.append(image, resize, measure);
      mask.append(frame);

      const mark = () => {
        picked = layer;
        for (const other of mask.querySelectorAll('.oct-custom-image-layer')) other.classList.toggle('is-selected', other === frame);
      };
      const paint = () => {
        updateArtworkPosition(layer, frame);
        measure.textContent = layer.width.toFixed(2) + ' × ' + layer.height.toFixed(2) + ' in';
      };
      const drag = (control, adjust, end) => {
        control.addEventListener('pointerdown', event => {
          if (event.button !== 0) return;
          event.preventDefault();
          mark();
          control.setPointerCapture(event.pointerId);
          const {width,height} = mask.getBoundingClientRect();
          const start = {x:event.clientX,y:event.clientY,nx:layer.x,ny:layer.y,width:layer.width,height:layer.height};
          control.onpointermove = move => {
            adjust((move.clientX - start.x) / width, (move.clientY - start.y) / height, start);
            paint();
          };
          const stop = () => {
            control.onpointermove = null;
            if (end) end();
            notify();
          };
          control.onpointerup = stop;
          control.onpointercancel = stop;
        });
      };
      drag(image, (dx,dy,start) => {layer.x = start.nx + dx; layer.y = start.ny + dy;});
      drag(resize, (dx,dy,start) => {
        const area = workingArea(layer.side);
        const offset = Math.abs(dx) >= Math.abs(dy) ? dx * area.width : dy * area.height * layer.ratio;
        if (restrictSize(layer, start.width + offset)) {
          layer.x = start.nx + (layer.width - start.width) / (2 * area.width);
          layer.y = start.ny + (layer.height - start.height) / (2 * area.height);
        }
      }, drawLayers);
      image.addEventListener('keydown', event => {
        const moves = {ArrowLeft:[-.02,0],ArrowRight:[.02,0],ArrowUp:[0,-.02],ArrowDown:[0,.02]};
        if (!Object.hasOwn(moves, event.key)) return;
        event.preventDefault();
        mark();
        const [dx,dy] = moves[event.key];
        layer.x += dx; layer.y += dy;
        paint();
        notify();
      });
      resize.addEventListener('keydown', event => {
        if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
        event.preventDefault();
        mark();
        const direction = ['ArrowRight','ArrowUp'].includes(event.key) ? 1 : -1;
        restrictSize(layer, layer.width + direction * .25);
        paint(); drawLayers(); notify();
      });
      paint();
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
      for (const name of availableSides) location.add(new Option(label[name], name));
      location.value = layer.side;
      location.addEventListener('change', () => {
        const previous = layer.side;
        layer.side = location.value;
        if (!restrictSize(layer, layer.width)) { layer.side = previous; location.value = previous; return; }
        picked = layer; setView(layer.side);
        showCanvas(); drawLayers(); notify();
      });
      const dimension = (caption, key) => {
        const wrapper = document.createElement('label');
        wrapper.textContent = caption;
        const number = document.createElement('input');
        const area = workingArea(layer.side);
        number.type = 'number'; number.step = '.01'; number.min = '.25';
        number.max = key === 'width' ? area.maxWidth : area.maxHeight; number.value = layer[key];
        number.addEventListener('change', () => {
          if (!Number.isFinite(number.valueAsNumber)) { number.value = layer[key]; return; }
          restrictSize(layer, key === 'width' ? number.valueAsNumber : number.valueAsNumber * layer.ratio);
          picked = layer; setView(layer.side);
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
    files.disabled = importing || !color || !photoReady || layers.length >= 4;
  }
  async function importArtwork(incoming) {
    if (importing || !photoReady) return;
    const size = layers.reduce((n, layer) => n + layer.file.size, 0);
    if (incoming.length + layers.length > 4 || !incoming.every(file => /^(image\/png|image\/jpeg)$/.test(file.type)) ||
      incoming.reduce((n, file) => n + file.size, size) > 10 * 1024 * 1024) {
      message.textContent = copy[13]; return;
    }
    const token = request, targetSide = side;
    importing = true;
    files.disabled = true;
    message.textContent = '';
    for (const file of incoming) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      try {
        await img.decode();
        if (!img.naturalWidth || !img.naturalHeight || token !== request) throw Error('Invalid image');
        const ratio = img.naturalWidth / img.naturalHeight;
        if (ratio < .03 || ratio > 30) throw Error('Invalid image aspect ratio');
        const layer = {file,url,ratio,side:targetSide,x:.5,y:.5,width:0,height:0};
        if (!restrictSize(layer, workingArea(targetSide).maxWidth * .55)) throw Error('Image does not fit the reference area');
        layers.push(layer); picked = layer;
      } catch {
        URL.revokeObjectURL(url);
        if (token === request) message.textContent = copy[13];
      }
    }
    importing = false;
    drawLayers(); showCanvas(); notify();
  }
  function selectColor(code) {
    const previous = currentSizes();
    color = availableColors.find(item => item.code === code);
    if (isGildan18500() || isTeam365TT11L() || isTeam365TT21() || isFlexfit110M5()) {
      for (const layer of layers) restrictSize(layer, layer.width);
    }
    form.elements.color.value = color?.name || '';
    if (color) editorTitle.textContent = picker.summarize(model, color);
    picker.showColors(availableColors, color);
    drawSizes(previous); showCanvas(); drawLayers(); notify();
  }
  async function loadModel(id, restore) {
    const token = ++request;
    requestController?.abort();
    requestController = new AbortController();
    removeAll(); model = models.find(item => item.id === id); color = undefined;
    setProductValue(model);
    form.elements.color.value = '';
    availableColors = [];
    availableSides = [];
    view.replaceChildren();
    picker.showModel(model, model ? copy[15] : '');
    drawSizes(); showCanvas(); drawLayers(); notify();
    if (!model) return;
    try {
      const response = await fetch(endpoint + '?' + new URLSearchParams({style:id}), {signal:requestController.signal});
      if (!response.ok) throw Error('Unavailable');
      const data = await response.json();
      if (token !== request) return;
      if (!data.style?.printKind || !data.colors?.length || data.style.id !== id) throw Error('Unavailable');
      model = {...model, ...data.style};
      availableColors = data.colors;
      const hasSleeves = ['shirt','sweatshirt'].includes(model.printKind) && typeOf(model) !== 'tank';
      availableSides = hasSleeves ? sides : sides.slice(0,2);
      for (const name of availableSides) {
        const control = document.createElement('button');
        control.type = 'button';
        control.dataset.side = name;
        control.textContent = label[name];
        control.addEventListener('click', () => setView(name));
        view.append(control);
      }
      setView('front');
      const preferred = data.colors.find(item => item.code === restore?.colorCode || item.name === restore?.colorName)
        || data.colors.find(item => /^(black|white)$/i.test(item.name)) || data.colors[0];
      selectColor(preferred.code);
      if (restore) drawSizes(restore.sizes);
      notify();
    } catch {
      if (token === request) picker.showModel(model, copy[14]);
    }
  }
  const snapshot = () => ({
    styleId: model?.id, colorCode: color?.code || '',
    items: Object.entries(currentSizes()).filter(([,qty]) => Number(qty) !== 0).map(([size,qty]) => ({size,qty:Number(qty)})),
    prints: layers.map(layer => {
      const {side,width,height} = layer;
      const {x,y} = artworkBounds(layer);
      return {side,width,height,x,y};
    }),
  });
  function prepare(data) {
    data.set('custom_quote', JSON.stringify(snapshot()));
    layers.forEach((layer, index) => data.set('customArtwork' + index, layer.file, layer.file.name));
  }
  function draft() {
    return {styleId:model?.id,colorCode:color?.code,maskVersion,sizes:currentSizes(),artwork:layers.map(layer => ({
      file: layer.file, side:layer.side, width:layer.width, ratio:layer.ratio, x:layer.x, y:layer.y,
    }))};
  }
  function legacyArea(currentSide, version, area) {
    const sleeve = isSleeve(currentSide);
    if (isGildan18500() && !version) {
      if (!sleeve) return defaultBodyArea(false);
      if (!area.rows) return;
      const direct = photoForView(currentSide) === safePhoto(color.directSideImage);
      return fitMaskToPhoto(direct ? sleeveMask : angledHoodieSleeveMask, currentSide);
    }
    if (version >= maskVersion) return;
    if (isTeam365TT11L()) {
      if (!sleeve) return fitMaskToPhoto(currentSide === 'front' ? shirtFrontMask : shirtBackMask, currentSide);
      if (area.rows) return fitMaskToPhoto(modeledLongSleeveMask, currentSide);
    }
    if (isTeam365TT21()) return defaultBodyArea(false);
    if (isFlexfit110M5() && currentSide === 'front') return defaultBodyArea(true);
  }
  async function restore(saved) {
    if (!active || !models.some(item => item.id === saved.styleId)) return false;
    model = models.find(item => item.id === saved.styleId);
    picker.chooseForModel(model);
    await loadModel(saved.styleId, saved);
    if (!color || color.code !== saved.colorCode) return false;
    for (const art of saved.artwork.slice(0,4)) {
      if (!(art.file instanceof Blob) || !availableSides.includes(art.side)) continue;
      const layer = {...art,url:URL.createObjectURL(art.file)};
      const area = workingArea(layer.side);
      const legacy = legacyArea(layer.side, saved.maskVersion || 0, area);
      if (legacy) {
        layer.x = (legacy.left + layer.x * legacy.w - area.left) / area.w;
        layer.y = (legacy.top + layer.y * legacy.h - area.top) / area.h;
      }
      if (restrictSize(layer, layer.width)) layers.push(layer);
      else URL.revokeObjectURL(layer.url);
    }
    drawLayers(); showCanvas();
    showEditor(Boolean(saved.artwork.length));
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
    picker = productPicker.create(pickerRoot, models, lang, {
      model: loadModel,
      color: selectColor,
      customize: () => showEditor(true),
    });
    changeGarment.textContent = '← ' + picker.editLabel;
    changeGarment.addEventListener('click', () => showEditor(false));
    for (const field of legacySizes) {
      field.disabled = true;
      field.removeAttribute('name');
      field.closest('.field').hidden = true;
    }
    form.querySelector('#octManualColor').disabled = true;
    if (initial) {
      picker.chooseForModel(initial);
      loadModel(initial.id, {colorName:url.searchParams.get('color')});
    } else loadModel(0);
  }

  photo.addEventListener('load', () => {
    showCanvas();
    drawLayers();
    notify();
  });
  photo.addEventListener('error', () => {
    if (displayedPhoto) failedPhotos.add(displayedPhoto);
    showCanvas();
  });
  files.addEventListener('change', () => {
    const incoming = [...files.files];
    files.value = '';
    void importArtwork(incoming);
  });
  form.addEventListener('reset', () => queueMicrotask(() => {
    if (active) {
      loadModel(0);
      picker.chooseForModel(null);
      showEditor(false, false);
    }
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
