(() => {
  'use strict';

  const video = document.getElementById('winter-video');
  if (video) {
    const controls = document.querySelector('.hero-controls');
    const playButton = document.getElementById('winter-play');
    const muteButton = document.getElementById('winter-mute');
    const volume = document.getElementById('winter-volume');
    const playIcon = playButton.querySelector('.hero-control-icon');
    const playText = playButton.querySelector('.hero-control-text');
    const muteText = muteButton.querySelector('.hero-control-text');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let manuallyControlled = false;

    function syncControls() {
      const pt = document.documentElement.lang.startsWith('pt');
      const paused = video.paused || video.ended;
      const muted = video.muted || video.volume === 0;
      playIcon.textContent = paused ? '▶' : 'Ⅱ';
      playText.textContent = paused ? (pt ? 'Reproduzir' : 'Play') : (pt ? 'Pausar' : 'Pause');
      muteText.textContent = muted ? (pt ? 'Ativar som' : 'Turn on sound') : (pt ? 'Silenciar' : 'Mute');
      controls.setAttribute('aria-label', pt ? 'Controles do vídeo' : 'Video controls');
      volume.setAttribute('aria-label', pt ? 'Volume do vídeo' : 'Video volume');
      video.setAttribute('aria-label', pt ? 'Apresentação da Orlando Custom Tees' : 'Introducing Orlando Custom Tees');
      volume.value = muted ? 0 : Math.round(video.volume * 100);
    }

    function togglePlayback() {
      manuallyControlled = true;
      if (video.paused || video.ended) {
        video.play().catch(syncControls);
      } else {
        video.pause();
      }
    }

    playButton.addEventListener('click', togglePlayback);
    video.addEventListener('click', togglePlayback);
    muteButton.addEventListener('click', () => {
      manuallyControlled = true;
      if (video.muted || video.volume === 0) {
        if (video.volume === 0) video.volume = 0.8;
        video.muted = false;
        if (video.ended) video.play().catch(syncControls);
      } else {
        video.muted = true;
      }
      syncControls();
    });
    volume.addEventListener('input', () => {
      manuallyControlled = true;
      video.volume = Number(volume.value) / 100;
      video.muted = video.volume === 0;
    });
    for (const event of ['play', 'pause', 'ended', 'volumechange']) video.addEventListener(event, syncControls);
    new MutationObserver(syncControls).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    video.volume = 0.8;
    if (video.volume === 1) volume.parentElement.hidden = true;
    video.controls = false;
    video.classList.add('is-interactive');
    controls.hidden = false;
    syncControls();

    if (reduceMotion) {
      video.autoplay = false;
      video.pause();
    } else {
      video.play().catch(error => {
        if (manuallyControlled || error.name !== 'NotAllowedError') return;
        video.muted = true;
        video.play().catch(syncControls);
      });
    }
  }

  window.setTimeout(() => {
    if (document.getElementById('oct-llama-widget')) return;
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/winter-specials-assets/winter-chat.css';
    style.addEventListener('load', () => {
      const script = document.createElement('script');
      script.src = '/winter-specials-assets/winter-chat.js';
      document.head.append(script);
    }, { once: true });
    document.head.append(style);
  }, Math.max(0, 30000 - performance.now()));
})();
