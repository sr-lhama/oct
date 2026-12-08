(() => {
  'use strict';

  const end = Date.parse(document.currentScript.dataset.octSnowUntil);
  if (!Number.isFinite(end) || Date.now() >= end) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;

  canvas.className = 'oct-winter-snow';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', zIndex: '54',
  });

  const margin = 26;
  const turn = Math.PI * 2;
  const spriteSize = 24;
  const random = (min, max) => min + Math.random() * (max - min);
  let flakes = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let previous = 0;

  function makeSprite(crystal, radius) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = spriteSize * 2;
    const pen = sprite.getContext('2d');
    pen.setTransform(2, 0, 0, 2, spriteSize, spriteSize);

    if (crystal) {
      pen.lineCap = 'round';
      pen.beginPath();
      for (let arm = 0; arm < 6; arm += 1) {
        pen.moveTo(0, 0);
        pen.lineTo(0, -radius);
        pen.moveTo(-radius * 0.27, -radius * 0.77);
        pen.lineTo(0, -radius * 0.53);
        pen.lineTo(radius * 0.27, -radius * 0.77);
        pen.rotate(turn / 6);
      }
      pen.strokeStyle = '#6998bb';
      pen.lineWidth = 2.1;
      pen.stroke();
      pen.strokeStyle = '#d1edff';
      pen.lineWidth = 1.05;
      pen.stroke();
    } else {
      const halo = pen.createRadialGradient(0, 0, radius * 0.45, 0, 0, radius + 1.35);
      halo.addColorStop(0, '#e3e8ef');
      halo.addColorStop(0.53, '#a1aebb');
      halo.addColorStop(1, 'rgba(129, 143, 157, 0)');
      pen.fillStyle = halo;
      pen.fillRect(-5, -5, 10, 10);
    }
    return sprite;
  }

  function makeFlake(crystal) {
    return {
      crystal,
      sprite: makeSprite(crystal, crystal ? random(4, 7.5) : random(0.85, 3.1)),
      x: random(0, width),
      y: random(0, height),
      speed: random(14, 40),
      sway: random(10, 28),
      phase: random(0, turn),
      angle: random(0, turn),
      rotation: random(-0.3, 0.3),
      opacity: crystal ? random(0.62, 0.88) : random(0.48, 0.78),
    };
  }

  function resize() {
    if (!canvas.isConnected) return;
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(nextWidth * scale);
    canvas.height = Math.round(nextHeight * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);

    for (const flake of flakes) {
      flake.x *= nextWidth / width;
      flake.y *= nextHeight / height;
    }
    width = nextWidth;
    height = nextHeight;
    const count = Math.min(70, Math.round(width * height / 16000));
    if (flakes.length !== count) {
      const crystals = Math.round(count * 0.18);
      flakes = Array.from({ length: count }, (_, index) => makeFlake(index < crystals));
    }
  }

  function draw(now) {
    if (Date.now() >= end) {
      sync();
      return;
    }
    const elapsed = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
    previous = now;
    context.clearRect(0, 0, width, height);
    for (const flake of flakes) {
      flake.y += elapsed * flake.speed;
      if (flake.y > height + margin) {
        flake.x = random(0, width);
        flake.y = -margin;
      }
      const x = flake.x + Math.sin(now * 0.0006 + flake.phase) * flake.sway;
      context.save();
      context.globalAlpha = flake.opacity;
      context.translate(x, flake.y);
      if (flake.crystal) {
        flake.angle += flake.rotation * elapsed;
        context.rotate(flake.angle);
      }
      context.drawImage(flake.sprite, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
      context.restore();
    }
    frame = window.requestAnimationFrame(draw);
  }

  function sync() {
    const disabled = reducedMotion.matches || Date.now() >= end;
    if (disabled || document.hidden) {
      window.cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      if (disabled) canvas.remove();
      return;
    }
    if (!canvas.isConnected) {
      document.body.append(canvas);
      resize();
    }
    if (!frame) frame = window.requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', sync);
  reducedMotion.addEventListener('change', sync);
  sync();
})();
