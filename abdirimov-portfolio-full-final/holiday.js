(() => {
  'use strict';

  const page = document.documentElement;
  const trigger = document.getElementById('holiday-trigger');
  const panel = document.getElementById('holiday-panel');
  const effects = document.getElementById('holiday-effects');
  const canvas = effects && effects.querySelector('.holiday-effects__canvas');
  if (!trigger || !panel || !effects || !canvas) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const modes = ['code-tree', 'pixel-snow', 'lights', 'frost', 'fireworks', 'random', 'off'];
  const accents = ['frost', 'code-tree', 'fireworks'];
  const tracks = [
    { name: 'Jingle Bells', notes: [659.25, 659.25, 659.25, 659.25, 659.25, 659.25, 659.25, 783.99, 523.25, 587.33, 659.25] },
    { name: 'Winter Chimes', notes: [783.99, 698.46, 587.33, 659.25, 523.25, 587.33, 659.25, 783.99] },
  ];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const safeRead = (key) => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const safeWrite = (key, value) => {
    try { localStorage.setItem(key, String(value)); } catch { /* Storage may be unavailable. */ }
  };
  const randomFrom = (list) => list[Math.floor(Math.random() * list.length)];
  const parseNumber = (value, fallback, min, max) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
  };

  let mode = modes.includes(safeRead('abdirimov-newyear-mode'))
    ? safeRead('abdirimov-newyear-mode')
    : 'random';
  let accent = accents.includes(safeRead('abdirimov-newyear-accent'))
    ? safeRead('abdirimov-newyear-accent')
    : randomFrom(accents);
  let surprises = safeRead('abdirimov-newyear-surprises') !== 'false';
  let intervalMinutes = parseNumber(safeRead('abdirimov-newyear-interval'), 30, 30, 120);
  if (![30, 60, 120].includes(intervalMinutes)) intervalMinutes = 30;
  let lastSurpriseAt = parseNumber(safeRead('abdirimov-newyear-last-surprise'), Date.now(), 0, Number.MAX_SAFE_INTEGER);
  let intensity = parseNumber(safeRead('abdirimov-newyear-intensity'), 45, 0, 100);
  let soundEnabled = safeRead('abdirimov-newyear-sound') === 'true';
  let musicEnabled = safeRead('abdirimov-newyear-music') === 'true';
  let musicVolume = parseNumber(safeRead('abdirimov-newyear-music-volume'), 30, 0, 100);
  let trackIndex = parseNumber(safeRead('abdirimov-newyear-track'), 0, 0, tracks.length - 1);

  const modeButtons = [...panel.querySelectorAll('[data-holiday-mode]')];
  const surpriseButton = panel.querySelector('[data-holiday-surprises]');
  const intervalButtons = [...panel.querySelectorAll('[data-holiday-interval]')];
  const soundButton = panel.querySelector('[data-holiday-sound]');
  const musicButton = panel.querySelector('[data-holiday-music]');
  const intensityInput = panel.querySelector('[data-holiday-intensity]');
  const intensityOutput = panel.querySelector('[data-holiday-intensity-output]');
  const musicInput = panel.querySelector('[data-holiday-music-volume]');
  const musicOutput = panel.querySelector('[data-holiday-music-output]');
  const trackName = panel.querySelector('[data-holiday-track-name]');
  let closeTimer = 0;

  trigger.addEventListener('click', () => {
    const open = trigger.getAttribute('aria-expanded') !== 'true';
    trigger.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    if (open) panel.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  });

  document.addEventListener('pointerdown', (event) => {
    if (panel.hidden || panel.contains(event.target) || trigger.contains(event.target)) return;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || panel.hidden) return;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus({ preventScroll: true });
  });

  const setMode = (nextMode, playClickSound = true) => {
    if (!modes.includes(nextMode)) return;
    mode = nextMode;
    safeWrite('abdirimov-newyear-mode', mode);
    page.dataset.holidayMode = mode;
    modeButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.holidayMode === mode)));
    snowflakes.forEach((flake) => Object.assign(flake, makeSnowflake(true)));
    if (playClickSound) playChime();
    ensureAnimation();
  };

  const setSurprises = (value) => {
    surprises = Boolean(value);
    surpriseButton?.setAttribute('aria-checked', String(surprises));
    safeWrite('abdirimov-newyear-surprises', surprises);
    if (surprises) {
      lastSurpriseAt = Date.now();
      safeWrite('abdirimov-newyear-last-surprise', lastSurpriseAt);
    }
  };

  modeButtons.forEach((button) => button.addEventListener('click', () => setMode(button.dataset.holidayMode)));
  surpriseButton?.addEventListener('click', () => setSurprises(surpriseButton.getAttribute('aria-checked') !== 'true'));
  intervalButtons.forEach((button) => button.addEventListener('click', () => {
    intervalMinutes = Number(button.dataset.holidayInterval);
    safeWrite('abdirimov-newyear-interval', intervalMinutes);
    intervalButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    setSurprises(surprises);
  }));
  intensityInput?.addEventListener('input', () => {
    intensity = Number(intensityInput.value);
    if (intensityOutput) intensityOutput.value = `${intensity}%`;
    safeWrite('abdirimov-newyear-intensity', intensity);
    resizeCanvas();
  });

  let audioContext = null;
  let musicTimer = 0;
  const getAudio = () => {
    if (!audioContext) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      try { audioContext = new AudioCtor(); } catch { return null; }
    }
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
  };
  const playBell = (frequency, startAt, gainValue, duration = 0.48) => {
    const audio = getAudio();
    if (!audio || gainValue <= 0) return;
    const oscillator = audio.createOscillator();
    const overtone = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = 'sine';
    overtone.type = 'sine';
    oscillator.frequency.value = frequency;
    overtone.frequency.value = frequency * 2.01;
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(gain);
    overtone.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(startAt);
    overtone.start(startAt);
    oscillator.stop(startAt + duration + 0.04);
    overtone.stop(startAt + duration + 0.04);
    oscillator.onended = () => { oscillator.disconnect(); overtone.disconnect(); gain.disconnect(); };
  };
  const playChime = () => {
    if (!soundEnabled) return;
    const audio = getAudio();
    if (!audio) return;
    const volume = Math.min(0.11, 0.11 * (intensity / 100));
    playBell(880, audio.currentTime, volume, 0.36);
    playBell(1174.66, audio.currentTime + 0.08, volume * 0.5, 0.52);
  };
  const playTrack = () => {
    if (!musicEnabled) return;
    const audio = getAudio();
    if (!audio) return;
    const melody = tracks[trackIndex].notes;
    const volume = 0.055 * (musicVolume / 100);
    const startAt = audio.currentTime + 0.04;
    melody.forEach((frequency, index) => playBell(frequency, startAt + index * 0.24, volume, 0.38));
  };
  const setMusic = (on) => {
    musicEnabled = Boolean(on);
    musicButton?.setAttribute('aria-checked', String(musicEnabled));
    safeWrite('abdirimov-newyear-music', musicEnabled);
    window.clearInterval(musicTimer);
    musicTimer = 0;
    if (musicEnabled) {
      getAudio();
      playTrack();
      musicTimer = window.setInterval(playTrack, 5200);
    }
  };
  soundButton?.addEventListener('click', () => {
    soundEnabled = soundButton.getAttribute('aria-checked') !== 'true';
    soundButton.setAttribute('aria-checked', String(soundEnabled));
    safeWrite('abdirimov-newyear-sound', soundEnabled);
    if (soundEnabled) playChime();
  });
  musicButton?.addEventListener('click', () => setMusic(musicButton.getAttribute('aria-checked') !== 'true'));
  musicInput?.addEventListener('input', () => {
    musicVolume = Number(musicInput.value);
    if (musicOutput) musicOutput.value = `${musicVolume}%`;
    safeWrite('abdirimov-newyear-music-volume', musicVolume);
  });
  panel.querySelectorAll('[data-holiday-track-step]').forEach((button) => button.addEventListener('click', () => {
    const step = Number(button.dataset.holidayTrackStep) || 0;
    trackIndex = (trackIndex + step + tracks.length) % tracks.length;
    if (trackName) trackName.textContent = tracks[trackIndex].name;
    safeWrite('abdirimov-newyear-track', trackIndex);
    if (musicEnabled) playTrack();
  }));

  const garland = effects.querySelector('.holiday-garland');
  const bulbColors = ['#f6d88a', '#9ad9e8', '#f6d88a', '#91caa4', '#9ad9e8', '#f6d88a', '#91caa4'];
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const buildGarland = () => {
    if (!garland) return;
    garland.replaceChildren();
    const viewportWidth = window.innerWidth;
    const wireHeight = Math.round(window.innerHeight * 0.8);
    const compact = viewportWidth < 600;
    const segmentCount = Math.max(1, Math.round(viewportWidth / (compact ? 205 : 310)));
    const segmentWidth = 100 / segmentCount;
    const bulbsPerSegment = Math.max(3, Math.round((viewportWidth / segmentCount) / (compact ? 35 : 45)));
    for (let segment = 0; segment < segmentCount; segment += 1) {
      const strand = document.createElementNS(svgNamespace, 'svg');
      strand.classList.add('holiday-garland__strand');
      strand.setAttribute('viewBox', '0 0 100 100');
      strand.setAttribute('preserveAspectRatio', 'none');
      strand.setAttribute('aria-hidden', 'true');
      strand.style.left = `${segment * segmentWidth}%`;
      strand.style.width = `${segmentWidth}%`;
      strand.style.setProperty('--strand-height', `${wireHeight}px`);
      const wire = document.createElementNS(svgNamespace, 'path');
      wire.setAttribute('d', 'M 0 0 Q 50 100 100 0');
      strand.appendChild(wire);
      garland.appendChild(strand);

      for (let index = 0; index < bulbsPerSegment; index += 1) {
        const position = (index + 0.5) / bulbsPerSegment;
        const bulb = document.createElement('i');
        bulb.className = 'holiday-bulb';
        bulb.style.left = `${(segment + position) * segmentWidth}%`;
        bulb.style.top = `${wireHeight * 2 * position * (1 - position) - 2 * position * position + 1.5}px`;
        bulb.style.setProperty('--bulb', bulbColors[(segment * bulbsPerSegment + index) % bulbColors.length]);
        bulb.style.setProperty('--delay', `${-Math.random() * 1.8}s`);
        garland.appendChild(bulb);
      }
    }
  };
  buildGarland();
  let garlandResizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(garlandResizeTimer);
    garlandResizeTimer = window.setTimeout(buildGarland, 150);
  }, { passive: true });

  const snowflakes = [];
  const bursts = [];
  const fireworkSites = [[0.19, 0.32], [0.75, 0.26], [0.65, 0.62], [0.29, 0.63], [0.47, 0.27], [0.83, 0.5]];
  const fireworkKinds = ['willow', 'bloom', 'ring'];
  let fireworkCursor = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let width = 0;
  let height = 0;
  let raf = 0;
  let lastFrame = 0;
  let nextBurstAt = 0;
  let isVisible = !document.hidden;

  const hasSnow = () => mode === 'random' || mode === 'pixel-snow';
  const hasFireworks = () => mode === 'fireworks' || (mode === 'random' && accent === 'fireworks');
  const hasMotion = () => mode !== 'off' && (hasSnow() || hasFireworks());
  const makeSnowflake = (initial = false) => ({
    x: Math.random() * width,
    y: initial ? Math.random() * height : -8 - Math.random() * 24,
    radius: Math.random() < 0.1 ? 4.2 + Math.random() * 2.8 : 1.8 + Math.random() * 3.2,
    speed: 22 + Math.random() * 52,
    drift: (Math.random() - 0.5) * 18,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.42 + Math.random() * 0.53,
    kind: (() => {
      const roll = Math.random();
      const pixelChance = mode === 'pixel-snow' ? 0.48 : 0.2;
      const flakeChance = mode === 'pixel-snow' ? 0.36 : 0.4;
      return roll < pixelChance ? 'pixel' : roll < pixelChance + flakeChance ? 'flake' : 'dot';
    })(),
  });
  const resizeCanvas = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const density = Math.min(108, Math.max(29, Math.round((width * height) / 13000)));
    const count = Math.min(108, Math.round(density * (0.8 + intensity / 225)));
    while (snowflakes.length < count) snowflakes.push(makeSnowflake(true));
    if (snowflakes.length > count) snowflakes.length = count;
    if (raf) drawFrame(performance.now(), true);
  };
  const addBurst = () => {
    const site = fireworkSites[fireworkCursor % fireworkSites.length];
    const maxSize = Math.min(145, width * 0.185, height * 0.205);
    const burst = {
      x: width * site[0],
      y: height * site[1],
      age: 0,
      launch: 0.3 + Math.random() * 0.18,
      life: 1.45 + Math.random() * 0.7,
      hue: [43, 187, 151][fireworkCursor % 3],
      size: maxSize * (fireworkCursor % 3 === 0 ? 1 : fireworkCursor % 3 === 1 ? 0.81 : 0.69),
      rays: [25, 24, 22][fireworkCursor % 3],
      kind: fireworkKinds[fireworkCursor % fireworkKinds.length],
    };
    fireworkCursor += 1;
    bursts.push(burst);
  };
  const paintSnow = (dt, now, staticOnly) => {
    if (!hasSnow()) return;
    const speedScale = 0.4 + intensity / 100;
    for (const flake of snowflakes) {
      if (!staticOnly) {
        flake.y += flake.speed * speedScale * dt;
        flake.x += (flake.drift + Math.sin(now / 1300 + flake.phase) * 8) * dt;
        if (flake.y > height + 8) Object.assign(flake, makeSnowflake());
        if (flake.x < -8) flake.x = width + 8;
        if (flake.x > width + 8) flake.x = -8;
      }
      ctx.globalAlpha = flake.alpha;
      ctx.fillStyle = '#dff8ff';
      if (flake.kind === 'pixel') {
        const unit = Math.max(1.1, flake.radius * 0.38);
        const pixels = [[0, -2], [0, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [0, 1], [0, 2]];
        for (const [px, py] of pixels) {
          ctx.fillRect(Math.round(flake.x + px * unit), Math.round(flake.y + py * unit), unit, unit);
        }
      } else if (flake.kind === 'flake') {
        const arm = flake.radius * 1.35;
        ctx.strokeStyle = '#dff8ff';
        ctx.lineWidth = Math.max(0.8, flake.radius * 0.28);
        ctx.beginPath();
        for (let ray = 0; ray < 3; ray += 1) {
          const angle = ray * Math.PI / 3;
          ctx.moveTo(flake.x - Math.cos(angle) * arm, flake.y - Math.sin(angle) * arm);
          ctx.lineTo(flake.x + Math.cos(angle) * arm, flake.y + Math.sin(angle) * arm);
        }
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  };
  const paintFireworks = (dt, now) => {
    if (!hasFireworks()) { bursts.length = 0; return; }
    if (now >= nextBurstAt) {
      addBurst();
      nextBurstAt = now + 850 + Math.random() * 1450;
    }
    for (let index = bursts.length - 1; index >= 0; index -= 1) {
      const burst = bursts[index];
      burst.age += dt;
      if (burst.age < burst.launch) {
        const lift = burst.age / burst.launch;
        const easedLift = lift * (2 - lift);
        const rocketY = height + 12 + (burst.y - height - 12) * easedLift;
        ctx.globalAlpha = 0.78 * (1 - lift * 0.25);
        ctx.strokeStyle = `hsl(${burst.hue} 86% 78%)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(burst.x, rocketY + 18);
        ctx.lineTo(burst.x, rocketY);
        ctx.stroke();
        ctx.fillStyle = '#fff4cf';
        ctx.beginPath();
        ctx.arc(burst.x, rocketY, 2.7, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      const progress = (burst.age - burst.launch) / burst.life;
      if (progress >= 1) { bursts.splice(index, 1); continue; }
      const radius = burst.size * Math.min(1, progress * 3);
      const alpha = (1 - progress) * 0.82;
      const ring = burst.kind === 'ring';
      const willow = burst.kind === 'willow';
      for (let ray = 0; ray < burst.rays; ray += 1) {
        const angle = (ray / burst.rays) * Math.PI * 2;
        const outer = radius * (ring ? 0.9 + ((ray % 3) * 0.055) : 0.7 + ((ray % 5) * 0.075));
        const inner = outer * (ring ? 0.84 : 0.08);
        const drop = willow ? progress * progress * 19 : 0;
        const startX = burst.x + Math.cos(angle) * inner;
        const startY = burst.y + Math.sin(angle) * inner;
        const endX = burst.x + Math.cos(angle) * outer;
        const endY = burst.y + Math.sin(angle) * outer + drop;
        ctx.globalAlpha = alpha * (willow ? 0.74 : 0.92);
        ctx.strokeStyle = `hsl(${burst.hue + (ray % 4) * 2} 78% ${willow ? 72 : 79}%)`;
        ctx.lineWidth = ray % 6 === 0 ? 2.1 : 1.4;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.fillStyle = `hsl(${burst.hue} 82% 84%)`;
        ctx.beginPath();
        ctx.arc(endX, endY, ray % 5 === 0 ? 2.3 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  };
  function drawFrame(timestamp, staticOnly = false) {
    if (!ctx) return;
    if (!staticOnly && (!isVisible || !hasMotion())) { raf = 0; return; }
    const dt = staticOnly ? 0 : Math.min(0.05, Math.max(0, (timestamp - (lastFrame || timestamp)) / 1000));
    lastFrame = timestamp;
    ctx.clearRect(0, 0, width, height);
    paintSnow(dt, timestamp, staticOnly || reducedMotion);
    if (!reducedMotion) paintFireworks(dt, timestamp);
    else bursts.length = 0;
    if (!staticOnly && hasMotion()) raf = requestAnimationFrame(drawFrame);
    else raf = 0;
  }
  const ensureAnimation = () => {
    if (!hasMotion()) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      ctx.clearRect(0, 0, width, height);
      bursts.length = 0;
      return;
    }
    if (reducedMotion) { drawFrame(performance.now(), true); return; }
    if (!raf && isVisible) {
      lastFrame = performance.now();
      raf = requestAnimationFrame(drawFrame);
    }
  };

  const setAccent = (nextAccent) => {
    if (!accents.includes(nextAccent)) return;
    accent = nextAccent;
    page.dataset.holidayAccent = accent;
    safeWrite('abdirimov-newyear-accent', accent);
    if (mode === 'random') ensureAnimation();
  };
  const checkSurprise = () => {
    if (mode !== 'random' || !surprises) return;
    const now = Date.now();
    if (now - lastSurpriseAt < intervalMinutes * 60_000) return;
    const options = accents.filter((item) => item !== accent);
    setAccent(randomFrom(options));
    lastSurpriseAt = now;
    safeWrite('abdirimov-newyear-last-surprise', now);
  };

  window.addEventListener('resize', resizeCanvas, { passive: true });
  document.addEventListener('visibilitychange', () => {
    isVisible = !document.hidden;
    if (isVisible) ensureAnimation();
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  });
  window.setInterval(checkSurprise, 60_000);

  if (intensityInput) intensityInput.value = String(intensity);
  if (intensityOutput) intensityOutput.value = `${intensity}%`;
  if (musicInput) musicInput.value = String(musicVolume);
  if (musicOutput) musicOutput.value = `${musicVolume}%`;
  if (trackName) trackName.textContent = tracks[trackIndex].name;
  surpriseButton?.setAttribute('aria-checked', String(surprises));
  soundButton?.setAttribute('aria-checked', String(soundEnabled));
  musicButton?.setAttribute('aria-checked', String(musicEnabled));
  intervalButtons.forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.holidayInterval) === intervalMinutes)));
  resizeCanvas();
  setAccent(accent);
  setMode(mode, false);
  setSurprises(surprises);
  if (musicEnabled && !reducedMotion) setMusic(true);
  ensureAnimation();
})();
