(() => {
  'use strict';

  const brands = {
    gildan: 'Gildan', 'next-level': 'Next Level', 'bella-canvas': 'BELLA+CANVAS',
    'team-365': 'Team 365', 'core-365': 'Core 365', flexfit: 'Flexfit', yupoong: 'Yupoong', valucap: 'Valucap',
  };
  const categories = ['tee', 'long', 'tank', 'polo', 'hoodie', 'cap'];
  const icons = {
    tee: 'M11 4 4 8l2.5 5 2.5-1v11h14V12l2.5 1L28 8l-7-4a5 5 0 0 1-10 0Z',
    long: 'M11 4 5 7 1.8 23l4.9 1.2L9 13v11h14V13l2.3 11.2 4.9-1.2L27 7l-6-3a5 5 0 0 1-10 0Z',
    tank: 'M11 4H7l-1 6c0 3 1 5 3 6v8h14v-8c2-1 3-3 3-6l-1-6h-4c-.2 3-2.2 5-5 5s-4.8-2-5-5Z',
    polo: 'M11 4 4 8l2.5 5 2.5-1v11h14V12l2.5 1L28 8l-7-4H11Zm0 0-1 6 6-1 6 1-1-6m-5 5v6',
    hoodie: 'M11 10 5 13 2 24l5 1 3-10v12h12V15l3 10 5-1-3-11-6-3M11 10c0-5 2-8 5-8s5 3 5 8l-5 3-5-3Zm1 10 2-2h4l2 2v3h-8v-3Z',
    cap: 'M4 19v-3a10 10 0 0 1 20 0v3M4 19h19c2 0 5 1.3 6 3.4-2.9 1.3-6.7 1.7-10 1.1L4 19Zm12-13c-3 2-4 5.5-4 9v4',
  };
  // Store recommendations. Every other available model remains selectable by brand.
  const recommendations = {
    gildan: ['64000','5400','2200','8800','18500'],
    'next-level': ['6210','3601','3633','9303'],
    'bella-canvas': ['3001','3501','3480','3719'],
    'team-365': ['TT11','TT11L','TT11WRC','TT21','TT96','TT801'],
    'core-365': ['CE10','CE10L','88181','CE001'],
    flexfit: ['110M5'], yupoong: ['6606'], valucap: ['VC300'],
  };
  const copy = {
    en: {
      category: 'What would you like to customize?', brand: 'Choose a brand',
      labels: ['T-Shirt','Long Sleeve','Tank Top','Polo','Hoodie','Cap'],
      featured: 'Recommended model', colors: 'Color', moreColors: 'Show all colors', fewerColors: 'Show fewer colors',
      models: 'Other models', search: 'Search models from this brand', none: 'No matching models.', more: 'Show more models',
      customize: 'Customize this garment', chooseOther: 'Change garment or color', empty: 'No colors are available for this model.',
    },
    pt: {
      category: 'Qual peça você quer personalizar?', brand: 'Escolha a marca',
      labels: ['Camiseta','Camiseta manga longa','Regata','Polo','Moletom com capuz','Boné'],
      featured: 'Modelo recomendado', colors: 'Cor', moreColors: 'Ver todas as cores', fewerColors: 'Ver menos cores',
      models: 'Outros modelos', search: 'Buscar modelos desta marca', none: 'Nenhum modelo encontrado.', more: 'Ver mais modelos',
      customize: 'Personalizar esta peça', chooseOther: 'Trocar peça ou cor', empty: 'Este modelo está sem cores disponíveis.',
    },
    es: {
      category: '¿Qué prenda quieres personalizar?', brand: 'Elige la marca',
      labels: ['Camiseta','Manga larga','Camiseta sin mangas','Polo','Sudadera con capucha','Gorra'],
      featured: 'Modelo recomendado', colors: 'Color', moreColors: 'Ver todos los colores', fewerColors: 'Ver menos colores',
      models: 'Otros modelos', search: 'Buscar modelos de esta marca', none: 'No se encontraron modelos.', more: 'Ver más modelos',
      customize: 'Personalizar esta prenda', chooseOther: 'Cambiar prenda o color', empty: 'Este modelo no tiene colores disponibles.',
    },
  };

  function typeOf(item) {
    if (!item || !Object.hasOwn(brands, item.brand)) return '';
    const title = item.title || '';
    if (item.category === 'Polos') return 'polo';
    if (item.category === 'Headwear') return /\b(?:beanie|visor|bucket)\b/i.test(title) ? '' : 'cap';
    if (/^Fleece - (?:Core|Premium) - Hood$/.test(item.category)) return 'hoodie';
    if (!/^T-Shirts(?:$| - )/.test(item.category) || /\bone[ -]piece\b/i.test(title)) return '';
    if (/\b(?:tank|sleeveless|racerback)\b/i.test(title)) return 'tank';
    return item.category === 'T-Shirts - Long Sleeve' || /\blong[ -]sleeve\b/i.test(title) ? 'long' : 'tee';
  }

  function safePhoto(url) {
    const match = /^https:\/\/(?:cdn|www)\.ssactivewear\.com(\/Images\/(?:Color|Style|ModelColor)\/[a-z0-9_.-]+\.(?:jpeg|jpg|png|webp))$/i.exec(url || '');
    return match ? 'https://cdn.ssactivewear.com' + match[1] : '';
  }
  const title = item => brands[item.brand] + ' ' + item.model + ' · ' + item.title;
  function button(text, className) {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = text;
    node.className = className;
    return node;
  }
  function setPhoto(image, src) {
    const safe = safePhoto(src);
    if (safe) image.src = safe;
    else image.removeAttribute('src');
    image.hidden = !safe;
  }

  function create(root, entries, lang, events) {
    const t = copy[lang] || copy.en;
    const typeOptions = root.querySelector('[data-types]');
    const brandSection = root.querySelector('[data-brand-section]');
    const brandOptions = root.querySelector('[data-brands]');
    const productSection = root.querySelector('[data-featured-model]');
    const titleNode = root.querySelector('[data-style-title]');
    const modelPhoto = root.querySelector('[data-style-photo]');
    const colorName = root.querySelector('[data-color-name]');
    const swatches = root.querySelector('[data-style-colors]');
    const toggleColors = root.querySelector('[data-toggle-colors]');
    const otherModels = root.querySelector('[data-other-models]');
    const modelSearch = root.querySelector('[data-model-search]');
    const modelResults = root.querySelector('[data-model-results]');
    const modelsMore = root.querySelector('[data-model-more]');
    const customize = root.querySelector('[data-customize]');
    const message = root.querySelector('[data-picker-status]');
    const badge = root.querySelector('[data-recommended]');
    const byCategory = new Map(categories.map(type => [type, entries.filter(item => typeOf(item) === type)]));
    let type = '', brand = '', model, color, variants = [], allColors = false, resultLimit = 8;

    root.querySelector('[data-type-heading]').textContent = t.category;
    root.querySelector('[data-brand-heading]').textContent = t.brand;
    root.querySelector('[data-other-models] summary').textContent = t.models;
    modelSearch.placeholder = t.search;
    modelSearch.setAttribute('aria-label', t.search);
    customize.textContent = t.customize + ' →';
    modelsMore.textContent = t.more;
    badge.textContent = t.featured;

    const currentModels = () => (byCategory.get(type) || []).filter(item => item.brand === brand);
    function recommended() {
      const items = currentModels();
      return recommendations[brand]?.map(code => items.find(item => item.model === code)).find(Boolean)
        || items.find(item => /\b(?:unisex|adult)\b/i.test(item.title)) || items[0];
    }
    function paintTypes() {
      for (const control of typeOptions.children) control.setAttribute('aria-pressed', String(control.dataset.type === type));
    }
    function paintBrands() {
      brandSection.hidden = !type;
      const offered = new Set((byCategory.get(type) || []).map(item => item.brand));
      brandOptions.replaceChildren();
      for (const [slug, brandName] of Object.entries(brands)) {
        if (!offered.has(slug)) continue;
        const control = button('', 'oct-picker-brand');
        control.dataset.brand = slug;
        control.setAttribute('aria-label', brandName);
        control.setAttribute('aria-pressed', String(slug === brand));
        control.title = brandName;
        const image = document.createElement('img');
        image.src = '/assets/apparel-brands/' + slug + (slug === 'bella-canvas' ? '.svg' : '.webp');
        image.alt = brandName;
        image.addEventListener('error', () => { control.textContent = brandName; }, {once:true});
        control.append(image);
        control.addEventListener('click', () => chooseBrand(slug));
        brandOptions.append(control);
      }
    }
    function paintModels() {
      const words = modelSearch.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
      const matches = currentModels().filter(item => item.id !== model?.id &&
        words.every(word => title(item).toLocaleLowerCase().includes(word)));
      modelResults.replaceChildren();
      for (const item of matches.slice(0, resultLimit)) {
        const control = button(item.model + ' · ' + item.title, 'oct-picker-model-option');
        control.addEventListener('click', () => {
          otherModels.open = false;
          events.model(item.id);
          titleNode.focus();
        });
        modelResults.append(control);
      }
      if (!matches.length) modelResults.textContent = t.none;
      modelsMore.hidden = matches.length <= resultLimit;
    }
    function paintColors() {
      const thumb = color?.frontImage || model?.image;
      setPhoto(modelPhoto, thumb);
      modelPhoto.alt = model ? title(model) + (color ? ' · ' + color.name : '') : '';
      colorName.textContent = color ? t.colors + ' · ' + color.name : '';
      swatches.setAttribute('aria-label', t.colors);
      swatches.replaceChildren();
      const shown = variants.slice(0, allColors ? variants.length : 8);
      if (color && !shown.some(item => item.code === color.code)) shown[shown.length - 1] = color;
      for (const item of shown) {
        const control = button('', 'oct-picker-swatch');
        control.setAttribute('aria-label', item.name);
        control.setAttribute('aria-pressed', String(item.code === color?.code));
        control.title = item.name;
        const thumb = document.createElement('img');
        thumb.alt = '';
        thumb.loading = 'lazy';
        if (safePhoto(item.frontImage)) setPhoto(thumb, item.frontImage);
        const initials = document.createElement('span');
        initials.textContent = item.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
        thumb.addEventListener('error', () => { thumb.hidden = true; }, {once:true});
        control.append(initials, thumb);
        control.addEventListener('click', () => {
          events.color(item.code);
          [...swatches.children].find(node => node.getAttribute('aria-label') === item.name)?.focus();
        });
        swatches.append(control);
      }
      toggleColors.hidden = variants.length <= 8;
      toggleColors.textContent = (allColors ? t.fewerColors : t.moreColors) + ' (' + variants.length + ')';
      toggleColors.setAttribute('aria-expanded', String(allColors));
      customize.disabled = !color;
    }
    function showModel(next, status = '') {
      model = next;
      variants = [];
      color = undefined;
      allColors = false;
      productSection.hidden = !model;
      if (model) {
        titleNode.textContent = model.model + ' · ' + model.title;
        badge.hidden = recommended()?.id !== model.id;
        otherModels.hidden = currentModels().length <= 1;
        paintModels();
      }
      message.textContent = status;
      paintColors();
    }
    function chooseType(next) {
      if (type === next) return;
      type = next;
      brand = '';
      paintTypes();
      paintBrands();
      events.model(0);
      if (window.matchMedia('(max-width: 720px)').matches) brandSection.scrollIntoView({block:'nearest'});
    }
    function chooseBrand(next) {
      if (brand === next) return;
      brand = next;
      modelSearch.value = '';
      resultLimit = 8;
      otherModels.open = false;
      paintBrands();
      brandOptions.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      const first = recommended();
      if (first) {
        events.model(first.id);
        if (window.matchMedia('(max-width: 720px)').matches) productSection.scrollIntoView({block:'start'});
      }
    }

    for (const [index, key] of categories.entries()) {
      const control = button('', 'oct-picker-type');
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 32 32');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute('d', icons[key]);
      svg.append(path);
      const label = document.createElement('span');
      label.textContent = t.labels[index];
      control.dataset.type = key;
      control.disabled = !byCategory.get(key).length;
      control.append(svg, label);
      control.addEventListener('click', () => chooseType(key));
      typeOptions.append(control);
    }
    paintTypes();
    toggleColors.addEventListener('click', () => { allColors = !allColors; paintColors(); });
    modelSearch.addEventListener('input', () => { resultLimit = 8; paintModels(); });
    modelsMore.addEventListener('click', () => { resultLimit += 8; paintModels(); });
    customize.addEventListener('click', () => events.customize());
    root.hidden = false;

    return {
      showModel,
      chooseForModel(item) {
        type = typeOf(item);
        brand = item?.brand || '';
        modelSearch.value = '';
        resultLimit = 8;
        otherModels.open = false;
        paintTypes();
        paintBrands();
      },
      showColors(colors, selected) {
        variants = colors;
        color = selected;
        message.textContent = variants.length ? '' : t.empty;
        paintColors();
      },
      showEditor(editing, focus) {
        root.hidden = editing;
        if (!editing && focus) (model ? customize : typeOptions.querySelector('button:not(:disabled)'))?.focus();
      },
      summarize(item, selected) {
        return title(item) + ' · ' + selected.name;
      },
      editLabel: t.chooseOther,
      typeOf,
    };
  }

  window.octProductPicker = { brands, create, safePhoto, title, typeOf };
})();
