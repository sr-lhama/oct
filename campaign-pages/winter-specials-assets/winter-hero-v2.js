(() => {
  'use strict';

  const menu = document.querySelector('[data-menu]');
  const menuToggle = document.querySelector('[data-menu-toggle]');
  if (menu && menuToggle) menuToggle.addEventListener('click', () => {
    menuToggle.setAttribute('aria-expanded', String(menu.classList.toggle('open')));
  });

  const video = document.getElementById('winter-video');
  if (video) {
    const controls = document.querySelector('.hero-controls');
    const soundStart = document.getElementById('winter-sound-start');
    const playButton = document.getElementById('winter-play');
    const muteButton = document.getElementById('winter-mute');
    const volume = document.getElementById('winter-volume');
    const playIcon = playButton.querySelector('.hero-control-icon');
    const playText = playButton.querySelector('.hero-control-text');
    const muteText = muteButton.querySelector('.hero-control-text');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const openingVolume = 0.35;
    const labels = {
      en: ['Play', 'Pause', 'Turn on sound', 'Mute', 'Video controls', 'Video volume', 'Introducing Orlando Custom Tees'],
      pt: ['Reproduzir', 'Pausar', 'Ativar som', 'Silenciar', 'Controles do vídeo', 'Volume do vídeo', 'Apresentação da Orlando Custom Tees'],
      es: ['Reproducir', 'Pausar', 'Activar sonido', 'Silenciar', 'Controles del video', 'Volumen del video', 'Presentación de Orlando Custom Tees']
    };

    function syncControls() {
      const copy = labels[document.documentElement.lang.slice(0, 2)] || labels.en;
      const paused = video.paused || video.ended;
      const muted = video.muted || video.volume === 0;
      playIcon.textContent = paused ? '▶︎' : 'Ⅱ';
      playText.textContent = copy[paused ? 0 : 1];
      muteText.textContent = copy[muted ? 2 : 3];
      controls.setAttribute('aria-label', copy[4]);
      volume.setAttribute('aria-label', copy[5]);
      video.setAttribute('aria-label', copy[6]);
      volume.value = muted ? 0 : Math.round(video.volume * 100);
    }

    function togglePlayback() {
      if (video.paused || video.ended) {
        video.play().catch(syncControls);
      } else {
        video.pause();
      }
    }

    soundStart.addEventListener('click', () => {
      if (video.volume === 0) video.volume = openingVolume;
      video.muted = false;
      video.play().catch(syncControls);
      if (document.activeElement === soundStart) playButton.focus({preventScroll: true});
    });
    video.addEventListener('play', () => { soundStart.hidden = true; });
    playButton.addEventListener('click', togglePlayback);
    video.addEventListener('click', togglePlayback);
    muteButton.addEventListener('click', () => {
      if (video.muted || video.volume === 0) {
        if (video.volume === 0) video.volume = openingVolume;
        video.muted = false;
        if (video.ended) video.play().catch(syncControls);
      } else {
        video.muted = true;
      }
      syncControls();
    });
    volume.addEventListener('input', () => {
      video.volume = Number(volume.value) / 100;
      video.muted = video.volume === 0;
    });
    for (const event of ['play', 'pause', 'ended', 'volumechange']) video.addEventListener(event, syncControls);
    new MutationObserver(syncControls).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    video.volume = openingVolume;
    if (video.volume === 1) volume.parentElement.hidden = true;
    video.controls = false;
    video.classList.add('is-interactive');
    controls.hidden = false;
    syncControls();

    if (reduceMotion) {
      soundStart.hidden = false;
    } else {
      video.play().catch(error => {
        if (error.name === 'NotAllowedError' && video.paused) soundStart.hidden = false;
      });
    }
  }

  window.setTimeout(() => {
    if (document.getElementById('oct-llama-widget')) return;
    const script = document.createElement('script');
    script.src = '/winter-specials-assets/winter-chat.js';
    document.head.append(script);
  }, Math.max(0, 30000 - performance.now()));
})();
