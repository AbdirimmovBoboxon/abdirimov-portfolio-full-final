/* Shared runtime for page pets: riding canvas, rAF loop, page surfaces + BFS routing,
   mouse tracker, cursor bridge (with 6s hold safety net), state/plan plumbing, particles, and debug hook. */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const FONT = '"Space Grotesk", system-ui, sans-serif';
  const MONO = '"JetBrains Mono", ui-monospace, monospace';
  const REST_SEL = 'main h1, main h2, .telemetry, .shot, .chips';
  const STEP_SEL = 'main h1, main h2, main h3, main p, .telemetry, .shot, .chips, .pill-btn, .stat, .entry';

  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const ease = u => u * u * (3 - 2 * u);
  const chance = p => Math.random() < p;
  const pickW = list => {
    let sum = 0;
    for (const [, w] of list) sum += w;
    let r = Math.random() * sum;
    for (const [v, w] of list) if ((r -= w) <= 0) return v;
    return list[list.length - 1][0];
  };
  const disc = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- the visit: which pet is this person's own, and what the loader decided for this page ---------- */
  const BOOT = window.__petBoot || (window.__petBoot = { ids: [], home: null, forcedHome: false, role: 'stay', entry: null });
  const MEM_KEY = 'pets.mem', SESS_KEY = 'pets.sess';
  /* on someone else's site (the browser extension, extension/boot.js) the pet keeps nothing in that site's storage,
     perches on what any page has, and stays above the site's own sticky bars */
  const SITE = BOOT.site || null;
  let VISIT = null;
  function visit() {
    if (VISIT) return VISIT;
    const now = Date.now(), q = location.search;
    let rec = null, ok = false, sess = 0;
    if (BOOT.noStore) {
      /* nothing read or written: always the same quiet visit, no greeting and no "first meeting" */
      rec = { v: 1, n: 0, last: 0, prev: '', pets: {} };
      VISIT = { rec, ok: false, now, gap: 0, same: true, forced: false, fg: null, fa: null, total: 0, lastPet: '', write() {}, counted: {} };
      return VISIT;
    }
    try { rec = JSON.parse(localStorage.getItem(MEM_KEY) || 'null'); ok = true; } catch (e) { rec = null; }
    try { sess = +sessionStorage.getItem(SESS_KEY) || 0; } catch (e) { sess = 0; }
    if (!rec || rec.v !== 1 || !rec.pets || typeof rec.pets !== 'object') rec = { v: 1, n: 0, last: 0, prev: '', pets: {} };
    const gap = rec.last ? now - rec.last : Infinity;
    /* a reload soon after, or a tab that stayed open, is still the same visit: no new count, no greeting */
    const same = gap < 30 * 60e3 || (sess > 0 && now - sess < 6 * 36e5);
    const fg = q.match(/[?&]greet=(\d+(?:\.\d+)?)/), fa = q.match(/[?&]away=(\d+(?:\.\d+)?)([dhm]?)/);
    const forced = !!fg;
    const total = +rec.n || 0, lastPet = rec.prev || '';
    const write = () => { if (!ok || forced || BOOT.forcedHome) return; try { localStorage.setItem(MEM_KEY, JSON.stringify(rec)); } catch (e) {} };
    if (!same && !forced) rec.n = total + 1;
    if (!forced) { rec.last = now; try { sessionStorage.setItem(SESS_KEY, String(now)); } catch (e) {} }
    VISIT = { rec, ok, now, gap, same, forced, fg, fa, total, lastPet, write, counted: {} };
    return VISIT;
  }

  /* a hard reload (Ctrl/Cmd+Shift+R, Ctrl+F5) forgets everything: the next pet met becomes the new friend */
  addEventListener('keydown', e => {
    const k = (e.key || '').toLowerCase();
    if (BOOT.noStore) return;
    if (((e.ctrlKey || e.metaKey) && e.shiftKey && k === 'r') || (e.ctrlKey && k === 'f5')) {
      try { localStorage.removeItem(MEM_KEY); sessionStorage.removeItem(SESS_KEY); } catch (err) {}
    }
  }, true);

  /* ---------- what the animals say: their own sound first, then an "AI" translation into English ---------- */
  /* the site speaks English, so the "AI" translates into English; every animal says it in its own character */
  const WORDS = {
    names: { cat: 'Cat', fox: 'Fox', dog: 'Dog', hedgehog: 'Hedgehog', owl: 'Owl' },
    /* aloof, loves you on its own terms */
    cat: {
      hello: 'Oh. You again. Good.', missed: 'Took you long enough.', long: 'Where were you? Hmph.',
      friend: 'My favourite human.', meet: 'You may pet me. Later.', call: "{name}! Your human's here."
    },
    /* a corgi: all joy, no brakes */
    dog: {
      hello: "You're back! You're back!", missed: 'I missed you SO much!', long: 'You came back! Best day ever!',
      friend: 'Best friend! Best friend!', meet: 'Hi! Wanna be friends?', call: '{name}! Your friend is here!!'
    },
    /* shy and clever, slowly tamed */
    fox: {
      hello: "Oh... it's you.", missed: 'I kept your spot warm.', long: 'I almost forgot your scent.',
      friend: 'You tamed me, you know.', meet: "I'll watch you from here.", call: '{name}, your human came.'
    },
    /* grumpy, secretly soft */
    hedgehog: {
      hello: 'Hmph. Fine. Hello.', missed: 'Not that I missed you.', long: 'Where have you been?!',
      friend: 'You may boop me.', meet: "Don't poke. Okay, hi.", call: '{name}! Your human. Go.'
    },
    /* calm, dignified, a little wise */
    owl: {
      hello: 'Ah, you return.', missed: 'The nights were long.', long: 'Long time no see.',
      friend: 'My wise old friend.', meet: 'Who? Ah. Welcome.', call: '{name}, your friend awaits.'
    },
    any: {
      hello: "You're back!", missed: 'Missed you!', long: 'Long time no see!', friend: 'My best friend!',
      meet: "Hi, I'm yours!", call: '{name}, your friend is here!'
    }
  };
  const VOICE = { cat: 'Mrrau', fox: 'Yip-yip', dog: 'Woof-woof', hedgehog: 'Snff-snff', owl: 'Hoo-hoo' };
  function phrase(key, homeId, petId) {
    const own = WORDS[petId] || WORDS.any;
    const t = own[key] || WORDS.any[key] || key;
    return t.replace('{name}', WORDS.names[homeId] || homeId || '');
  }

  /* one small one-line bubble shared by every pet of the page: its sound, then a spinning AI mark, then the words, in one place */
  const SAY = { el: null, txt: null, ai: null, owner: null, t0: 0, sound: '', text: '', hold: 2.6, shown: '', stage: -1, x: 0, y: 0, w: 0, h: 0 };
  function sayEl() {
    if (SAY.el) return SAY.el;
    const css = document.createElement('style');
    css.textContent = '@keyframes pet-say-spin{to{transform:rotate(360deg)}}';
    const el = document.createElement('div');
    /* on someone else's site the words live in a shadow root, out of reach of that site's span and div rules */
    const root = SITE ? el.attachShadow({ mode: 'closed' }) : el;
    (SITE ? root : document.head).appendChild(css);
    el.className = 'pet-say';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = (SITE ? `all:initial;z-index:${SITE.z + 1};` : 'z-index:60;') + 'position:fixed;left:0;top:0;pointer-events:none;opacity:0;will-change:transform,opacity;' +
      'padding:4px 9px 5px;border-radius:10px;background:rgba(16,18,23,.94);border:1px solid rgba(201,239,92,.3);' +
      'color:#eef0f4;font:500 12px/1.2 "Space Grotesk",system-ui,sans-serif;white-space:nowrap;transition:opacity .2s';
    const txt = document.createElement('span');
    const ai = document.createElement('span');
    ai.style.cssText = 'display:none;align-items:center;gap:3px;color:#c9ef5c;font:600 10px/1.2 "JetBrains Mono",ui-monospace,monospace';
    const star = document.createElement('span');
    star.textContent = '✦';
    star.style.cssText = 'display:inline-block;font-size:12px;animation:pet-say-spin .7s linear infinite';
    ai.append(star, document.createTextNode('AI'));
    const tail = document.createElement('span');
    tail.style.cssText = 'position:absolute;left:50%;bottom:-5px;width:8px;height:8px;margin-left:-4px;transform:rotate(45deg);' +
      'background:rgba(16,18,23,.94);border-right:1px solid rgba(201,239,92,.3);border-bottom:1px solid rgba(201,239,92,.3)';
    root.append(txt, ai, tail);
    (SITE ? document.documentElement : document.body).appendChild(el);
    SAY.el = el; SAY.txt = txt; SAY.ai = ai;
    return el;
  }
  function sayHide(owner) {
    if (!SAY.el || (owner && SAY.owner !== owner)) return;
    SAY.owner = null; SAY.stage = -1;
    SAY.el.style.opacity = '0';
  }

  function start(spec) {
    if (reduced) return null;
    /* a pet file that arrives after the visitor chose another one gives way to it */
    if (BOOT.want) {
      const w = BOOT.want;
      BOOT.want = null;
      if (w !== (spec.id || spec.className)) { BOOT.role = 'stay'; if (window.__petLoad) window.__petLoad(w); return null; }
    }
    const ac = new AbortController();
    const sig = { passive: true, signal: ac.signal };
    let dead = false, mo = null;
    const me = {}; /* this pet's identity for the shared speech bubble */

    const fxBtn = document.querySelector('[data-fx]');
    /* off while effects are off, or while the browser extension has switched the pet off for this site */
    const allowed = () => !BOOT.out && (!fxBtn || fxBtn.getAttribute('aria-pressed') !== 'false');

    const BW = spec.width || 280;
    const BH = spec.height || 260;
    const OX = spec.ox != null ? spec.ox : BW / 2;
    const OY = spec.oy != null ? spec.oy : BH - 40;
    const canClimb = spec.canClimb !== false;
    const canFly = !!spec.canFly;
    const canWalk = spec.canWalk !== false;
    const jumpUp = spec.jumpUp != null ? spec.jumpUp : 230;
    const jumpDown = spec.jumpDown != null ? spec.jumpDown : 280;
    const jumpGap = spec.jumpGap != null ? spec.jumpGap : 320;
    const dropDown = spec.dropDown != null ? spec.dropDown : 270;
    const dropThreshold = spec.dropThreshold != null ? spec.dropThreshold : 240;
    const dropGap = spec.dropGap != null ? spec.dropGap : 340;
    const restSel = SITE ? SITE.rest : spec.restSel || REST_SEL;
    const stepSel = SITE ? SITE.step : spec.stepSel || STEP_SEL;
    const surfaceWeight = spec.surfaceWeight || (s => (/^H/.test(s.el.tagName) ? 3 : 1));
    const floorWeight = spec.floorWeight != null ? spec.floorWeight : 0.3;
    const defaultSpeed = spec.defaultSpeed != null ? spec.defaultSpeed : 46;
    const enterSpeed = spec.enterSpeed != null ? spec.enterSpeed : 70;
    const walkState = spec.walkState || (canWalk ? 'walk' : 'hop');
    const flightStates = spec.flightStates || new Set(['jump', 'fly']);
    const moveStates = spec.moveStates || new Set([walkState]);
    const sleepStates = spec.sleepStates || new Set(['sleep']);
    const offscreenStates = spec.offscreenStates || null;
    const uiCol = Object.assign({ ink: '238,240,244', lime: '#c9ef5c', heart: '#ff8aa0' }, spec.colors);
    const purrText = spec.purrText != null ? spec.purrText : 'prr';

    /* a small canvas that rides with the pet; the page underneath is never repainted */
    const cv = document.createElement('canvas');
    cv.className = spec.className || 'pet';
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = `position:fixed;left:0;top:0;width:${BW}px;height:${BH}px;z-index:${SITE ? SITE.z : 59};pointer-events:none;opacity:0;will-change:transform`;
    /* outside the site's body, so a transformed body cannot pull the fixed canvas along */
    (SITE ? document.documentElement : document.body).appendChild(cv);
    const ctx = cv.getContext('2d');
    const DPR = Math.min(devicePixelRatio || 1, 2);
    cv.width = BW * DPR; cv.height = BH * DPR;

    let SCALE = 1, headerB = 64;
    const cache = new Map();
    const boxCache = new Map();
    let boxGen = 0;
    function measure() {
      SCALE = innerWidth < 640 ? 0.85 : fine ? 1.15 : 1;
      const top = SITE ? null : document.querySelector('.top');
      headerB = SITE ? 0 : top ? top.getBoundingClientRect().bottom : 64;
      for (const s of cache.values()) s.dirty = true;
      boxGen++;
    }
    if (spec.trackBoxes || canFly) {
      addEventListener('scroll', () => { boxGen++; }, sig);
    }
    function box(el) {
      if (!el || !el.isConnected) return null;
      let b = boxCache.get(el);
      if (!b || b.gen !== boxGen) {
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) return null;
        if (!b) { b = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, gen: 0 }; boxCache.set(el, b); }
        b.left = r.left; b.top = r.top; b.right = r.right; b.bottom = r.bottom;
        b.width = r.width; b.height = r.height; b.gen = boxGen;
      }
      return b;
    }
    function clipOutside(rect, left, top) {
      if (!rect) return;
      const rx = rect.left - left, ry = rect.top - top;
      const rw = rect.right - rect.left, rh = rect.bottom - rect.top;
      if (rw <= 0 || rh <= 0) return;
      ctx.beginPath();
      ctx.rect(0, 0, BW, BH);
      ctx.rect(rx, ry, rw, rh);
      ctx.clip('evenodd');
    }

    /* ---------- surfaces: the floor (bottom of the window) and the tops of things on the page ---------- */
    const FLOOR = { floor: true, rect: () => ({ x0: 18, x1: innerWidth - 18, y: innerHeight - 4 }) };
    function surf(el) {
      let s = cache.get(el);
      if (!s) { s = { el, dirty: true, ox0: 0, ox1: 0, oy: 0, rect: () => elRect(s) }; cache.set(el, s); }
      return s;
    }
    /* headings: the top of the first line of text, not the block, so the pet sits on the letters */
    function elRect(s) {
      const el = s.el;
      if (!el.isConnected) return null;
      const b = el.getBoundingClientRect();
      if (!b.width && !b.height) return null;
      if (s.dirty) {
        s.dirty = false;
        let L = b.left, R = b.right, T = b.top;
        if (/^H[1-3]$/.test(el.tagName) || el.tagName === 'P') {
          const rg = document.createRange();
          rg.selectNodeContents(el);
          const rs = Array.from(rg.getClientRects()).filter(q => q.width > 1);
          if (rs.length) {
            const top = Math.min(...rs.map(q => q.top));
            const line = rs.filter(q => q.top < top + 6);
            L = Math.min(...line.map(q => q.left)); R = Math.max(...line.map(q => q.right));
            T = top + parseFloat(getComputedStyle(el).fontSize) * (el.tagName === 'P' ? 0.2 : 0.14);
          }
        }
        s.ox0 = L - b.left + 14; s.ox1 = R - b.left - 14; s.oy = T - b.top;
      }
      return { x0: b.left + s.ox0, x1: b.left + Math.max(s.ox0, s.ox1), y: b.top + s.oy };
    }
    const _rideRect = { x0: 0, x1: 0, y: 0 };
    /* cached surface rect: uses boxCache (invalidated on scroll/resize) with zero per-frame DOM reads or allocations */
    function surfRect(s, out) {
      if (!s) return null;
      const dst = out || { x0: 0, x1: 0, y: 0 };
      if (s.floor) {
        dst.x0 = 18; dst.x1 = innerWidth - 18; dst.y = innerHeight - 4;
        return dst;
      }
      if (!s.el || !s.el.isConnected) return null;
      if (s.dirty) {
        const r = elRect(s);
        if (!r) return null;
        dst.x0 = r.x0; dst.x1 = r.x1; dst.y = r.y;
        return dst;
      }
      const b = box(s.el);
      if (!b) return null;
      dst.x0 = b.left + s.ox0;
      dst.x1 = b.left + Math.max(s.ox0, s.ox1);
      dst.y = b.top + s.oy;
      return dst;
    }
    /* is this spot really on top, not under the next scene sliding over it */
    function clear(s, x) {
      if (s.floor) return true;
      const r = s.rect();
      if (!r || r.y < 0 || r.y > innerHeight - 6) return false;
      const e = document.elementFromPoint(clamp(x, r.x0, r.x1), r.y + 5);
      return !!e && (e === s.el || s.el.contains(e));
    }
    function visible(sel) {
      const out = [], H = innerHeight, W = innerWidth;
      for (const el of document.querySelectorAll(sel)) {
        const s = surf(el), r = s.rect();
        if (!r || r.x1 - r.x0 < 60 || r.y < headerB + 70 || r.y > H - 30 || r.x1 < 30 || r.x0 > W - 30) continue;
        if (!clear(s, (r.x0 + r.x1) / 2)) continue;
        out.push(s);
      }
      return out;
    }
    function onScreen(s) {
      if (s.floor) return true;
      const r = s.rect();
      return !!r && r.y > headerB + 30 && r.y < innerHeight - 4;
    }
    function canJump(A, B) {
      const a = A.rect(), b = B.rect();
      if (!a || !b) return false;
      if (canFly) return true;
      if (!canClimb) return A === B;
      const up = a.y - b.y, gap = Math.max(0, b.x0 - a.x1, a.x0 - b.x1);
      /* cap downward hops too so high perches step down ledge-by-ledge instead of diving straight to the floor */
      return up <= jumpUp * SCALE && -up <= jumpDown * SCALE && gap <= jumpGap;
    }
    /* breadth-first over the visible surfaces, so a pet on the floor climbs from line to line */
    function path(from, to) {
      if (canFly) return from === to ? [from] : to.rect() ? [from, to] : null;
      if (!canClimb) return from === to ? [from] : null;
      const nodes = [FLOOR, ...visible(stepSel)];
      if (!nodes.includes(from)) nodes.push(from);
      if (!nodes.includes(to)) nodes.push(to);
      const prev = new Map([[from, null]]), q = [from];
      while (q.length) {
        const a = q.shift();
        if (a === to) break;
        for (const b of nodes) if (!prev.has(b) && canJump(a, b)) { prev.set(b, a); q.push(b); }
      }
      if (!prev.has(to)) return null;
      const out = [];
      for (let s = to; s; s = prev.get(s)) out.unshift(s);
      return out;
    }

    let pet = null;
    let impl = null;

    function route(to, tx, spd) {
      if (canFly) {
        if (to === pet.surf) return [{ t: 'walk', x: tx, spd }];
        return to.rect() ? [{ t: 'fly', s: to, x: tx, spd }] : null;
      }
      if (!canClimb) {
        if (to !== pet.surf) return null;
        return [{ t: 'walk', x: tx, spd }];
      }
      const P = path(pet.surf, to);
      if (!P) return null;
      const steps = [];
      let x = pet.x;
      for (let i = 0; i < P.length - 1; i++) {
        const A = P[i].rect(), B = P[i + 1].rect();
        const lx = clamp(clamp(x, B.x0, B.x1), A.x0, A.x1), ax = clamp(lx, B.x0, B.x1);
        if (Math.abs(lx - x) > 3) steps.push({ t: 'walk', x: lx, spd });
        steps.push({ t: 'jump', s: P[i + 1], x: ax });
        x = ax;
      }
      steps.push({ t: 'walk', x: tx, spd });
      return steps;
    }

    /* ---------- mouse tracker and cursor bridge ---------- */
    const M = { x: -1e4, y: -1e4, has: false, spd: 0, t: 0, lastMove: 0, ldx: 0, ldy: 0 };
    const CUR = () => window.__cursor;
    const HOLD_MAX = 6000;
    let curNow = 0, holdStart = 0, holdLockUntil = 0;
    function curPos() {
      const c = CUR();
      if (c) { const p = c.pos(); if (p.shown) return p; }
      return M.has ? { x: M.x, y: M.y, shown: true } : null;
    }
    const cursor = {
      pos: curPos,
      raw: CUR,
      busy() { const c = CUR(); return !!(c && c.busy()); },
      /* grip: how far the visitor must pull the mouse to win it back (default a small tug) */
      hold(x, y, grip) {
        const c = CUR();
        if (!c) return;
        const now = curNow || performance.now();
        if (holdLockUntil && now < holdLockUntil) return;
        if (!holdStart || now < holdStart) holdStart = now;
        if (now - holdStart > HOLD_MAX) {
          c.release();
          holdStart = 0;
          holdLockUntil = now + 1500;
          return;
        }
        c.hold(x, y, grip);
      },
      /* 0 = the visitor lets the pet have it, 1 = they pull it free */
      tug() { const c = CUR(); return c && c.tug ? c.tug() : 0; },
      /* put the cursor away: buried with its top in sight at a floor point, or tucked behind a box's edge
         (rect in viewport px: {x0, y0, x1, y1}); call once, it stays until unstash(), a tug, or 16 s */
      bury(x, y) { holdStart = 0; const c = CUR(); if (c && c.bury) c.bury(x, y); },
      hide(x, y, rect) { holdStart = 0; const c = CUR(); if (c && c.hide) c.hide(x, y, rect); },
      stashed() { const c = CUR(); return !!(c && c.stashed && c.stashed()); },
      unstash() { holdStart = 0; const c = CUR(); if (c) c.release(true); },
      bat(vx, vy) {
        holdStart = 0;
        const c = CUR();
        if (c) c.bat(vx, vy);
      },
      release() {
        holdStart = 0;
        const c = CUR();
        if (c) c.release();
      }
    };
    function checkHoldSafety(now) {
      if (!holdStart) return;
      const c = CUR();
      if (!c || !c.busy()) { holdStart = 0; return; }
      if (now < holdStart) { holdStart = now; return; }
      if (now - holdStart > HOLD_MAX) {
        c.release();
        holdStart = 0;
        holdLockUntil = now + 1500;
      }
    }

    /* ---------- particles ---------- */
    const parts = [];
    function puff(k, x, y, life) { if (parts.length < 24) parts.push({ k, x, y, t: 0, life, d: rnd(-1, 1) }); }
    function drawParts(left, top, s) {
      for (const p of parts) {
        const a = 1 - p.t / p.life, x = p.x - left + Math.sin(p.t * 2 + p.d) * 4, y = p.y - top - p.t * (p.k === 'z' ? 16 : 22);
        ctx.textAlign = 'center';
        if (p.k === 'z') { ctx.font = `600 ${(10 + p.t * 4) * s}px ${FONT}`; ctx.fillStyle = `rgba(${uiCol.ink},${a * 0.75})`; ctx.fillText('z', x + p.t * 6, y); }
        else if (p.k === '!') { ctx.font = `700 ${16 * s}px ${FONT}`; ctx.fillStyle = uiCol.lime; ctx.globalAlpha = a; ctx.fillText('!', x, y + p.t * 18); ctx.globalAlpha = 1; }
        else if (p.k === 'h') { ctx.font = `600 ${13 * s}px ${FONT}`; ctx.fillStyle = uiCol.heart; ctx.globalAlpha = a; ctx.fillText('♥', x, y); ctx.globalAlpha = 1; }
        else { ctx.font = `500 ${8.5 * s}px ${MONO}`; ctx.fillStyle = `rgba(${uiCol.ink},${a * 0.6})`; ctx.fillText(p.k === 'p' ? purrText : p.k, x, y); }
      }
    }

    /* ---------- state machine & locomotion helpers ---------- */
    function createPet(extra) {
      return Object.assign({
        x: -100, y: innerHeight, gy: innerHeight, air: 0, f: 1, dir: 1, vx: 0, wx: 0, spd: defaultSpeed, phase: 0, walk: 0, bob: 0, br: 0,
        surf: FLOOR, state: 'away', st: 0, dur: 2.2, plan: [], j: null, hop: null, lock: 0,
        look: null, lookT: 0, checkAt: 0, thinkAt: 0
      }, extra);
    }
    function set(s, d = 0) {
      pet.state = s; pet.st = 0; pet.dur = d;
      if (!moveStates.has(s)) pet.vx = 0;
    }
    function next() {
      const step = pet.plan.shift();
      if (!step) return impl.decide();
      if (step.t === 'walk') { pet.wx = step.x; pet.spd = (step.spd || defaultSpeed) * SCALE; set(walkState); return; }
      if (step.t === 'jump') {
        if (!step.s.rect()) return next();
        pet.j = { s: step.s, x1: step.x };
        if (Math.abs(step.x - pet.x) > 3) pet.dir = Math.sign(step.x - pet.x);
        set('prejump');
        return;
      }
      if (step.t === 'fly') {
        if (!step.s.rect()) return next();
        pet.j = { s: step.s, x1: step.x, spd: step.spd };
        if (Math.abs(step.x - pet.x) > 3) pet.dir = Math.sign(step.x - pet.x);
        if (impl.onFly) impl.onFly(step);
        else set('fly');
        return;
      }
      if (step.t === 'do') { set(step.s, step.d); if (step.then) step.then(); return; }
      if (impl.onStep) impl.onStep(step);
    }
    function trip(spd) {
      if (!canClimb && !canFly) {
        const D = FLOOR.rect();
        pet.plan = [{ t: 'walk', x: rnd(D.x0, D.x1), spd }];
        if (pet.n) pet.n.bored = 0;
        next();
        return true;
      }
      const list = visible(restSel).filter(s => s !== pet.surf).map(s => [s, surfaceWeight(s)]);
      if (!pet.surf.floor && floorWeight > 0) list.push([FLOOR, floorWeight]);
      for (let tries = 0; tries < 4 && list.length; tries++) {
        const dest = pickW(list), D = dest.rect();
        if (dest === FLOOR && !canFly && D && D.y - pet.y > 260 * SCALE) { if (pet.n) pet.n.bored = 0; dropToFloor(); return true; }
        const steps = D && route(dest, rnd(D.x0, D.x1), spd);
        if (steps) { pet.plan = steps; if (pet.n) pet.n.bored = 0; next(); return true; }
        list.splice(list.findIndex(([s]) => s === dest), 1);
      }
      return false;
    }
    function goAway(t) { pet.plan = []; set('away', t); }
    function enter() {
      if (impl.enter) { impl.enter(); return; }
      const left = entry && entry.from ? entry.from === 'left' : chance(0.5), F = FLOOR.rect();
      pet.surf = FLOOR; pet.x = left ? -60 : innerWidth + 60; pet.y = pet.gy = F.y; pet.air = 0;
      pet.dir = pet.f = left ? 1 : -1;
      if (impl.onEnter) impl.onEnter(left);
      pet.plan = [{ t: 'walk', x: left ? rnd(F.x0 + 60, innerWidth * 0.4) : rnd(innerWidth * 0.6, F.x1 - 60), spd: enterSpeed }];
      next();
    }
    function dropToFloor() {
      const F = FLOOR.rect();
      if (canFly) {
        pet.plan = [{ t: 'fly', s: FLOOR, x: clamp(pet.x + pet.dir * 30, F.x0, F.x1) }];
        next();
        return;
      }
      /* climb down stair-by-stair through visible ledges below, ending on the floor */
      const steps = [];
      let x = pet.x, y = pet.y;
      const pool = visible(stepSel).filter(s => s !== pet.surf);
      for (let hop = 0; hop < 4 && F.y - y > dropThreshold * SCALE; hop++) {
        let best = null, bestScore = 1e9;
        for (const s of pool) {
          const r = s.rect();
          if (!r) continue;
          const dy = r.y - y;
          if (dy < 65 || dy > dropDown * SCALE || r.y > F.y - 50) continue;
          const gap = Math.max(0, r.x0 - x, x - r.x1);
          if (gap > dropGap) continue;
          const score = gap + Math.abs(dy - 150) * 0.8;
          if (score < bestScore) { bestScore = score; best = { s, r }; }
        }
        if (!best) break;
        const nx = clamp(x + pet.dir * 24, best.r.x0, best.r.x1);
        steps.push({ t: 'jump', s: best.s, x: nx });
        const wx = clamp(nx + (nx < (best.r.x0 + best.r.x1) / 2 ? 28 : -28), best.r.x0, best.r.x1);
        if (Math.abs(wx - nx) > 10) steps.push({ t: 'walk', x: wx, spd: 52 });
        x = wx; y = best.r.y;
        pool.splice(pool.indexOf(best.s), 1);
      }
      steps.push({ t: 'jump', s: FLOOR, x: clamp(x + pet.dir * 30, F.x0, F.x1) });
      pet.plan = steps;
      next();
    }
    /* the spot it is on scrolled off or got covered: an awake pet leaves, a sleeping one stays put */
    function watchSurface() {
      const s = pet.surf;
      if (s.floor || pet.state === 'away' || flightStates.has(pet.state) || pet.state === 'prejump') {
        if (s.floor && pet.state !== 'away' && !(offscreenStates && offscreenStates.has(pet.state))) { const F = FLOOR.rect(); pet.x = clamp(pet.x, F.x0 - 80, F.x1 + 80); }
        return;
      }
      const r = s.rect();
      const covered = !r || (r.y > 0 && r.y < innerHeight && !clear(s, pet.x));
      const off = !r || r.y < headerB + 30 || r.y > innerHeight - 6;
      if (sleepStates.has(pet.state) && !covered) return;
      if (!covered && !off) return;
      if (impl.onSurfaceLost && impl.onSurfaceLost(r, covered, off)) return;
      /* far out of view: it wanders off and comes back in from a side, rather than falling a whole screen */
      if (!r || r.y < -150 || r.y > innerHeight + 150) goAway(rnd(1, 3));
      else dropToFloor();
    }
    function launch() {
      const j = pet.j, b = j.s.rect();
      if (!b) return next();
      const up = pet.y - b.y, dx = Math.abs(j.x1 - pet.x), dist = Math.hypot(dx, up);
      j.x0 = pet.x; j.y0 = pet.y; j.u = 0; j.down = up < 0;
      j.A = up >= 0 ? 26 + dx * 0.12 + up * 0.15 : 16 + dx * 0.06;
      j.T = up >= 0 ? 0.34 + dist / 1500 : 0.52 + Math.sqrt(-up + dx * 0.5) / 21;
      set('jump');
    }
    function stepArc(dt) {
      const j = pet.j, b = j.s.rect(), y1 = b ? b.y : j.y0;
      j.u = Math.min(1, j.u + dt / j.T);
      const u = j.u;
      pet.x = lerp(j.x0, j.x1, u);
      /* downward jump lifts gently off the ledge then eases down under gravity instead of diving abruptly */
      pet.y = j.down
        ? j.y0 + (y1 - j.y0) * u * u - j.A * 4 * u * (1 - u)
        : lerp(j.y0, y1, u) - j.A * 4 * u * (1 - u);
      pet.gy = pet.y; pet.air = 0;
      return y1;
    }
    function stepWalk(dt, ready = 1) {
      const d = pet.wx - pet.x;
      if (Math.abs(d) < 2.5) { pet.vx = 0; next(); return true; }
      pet.dir = Math.sign(d);
      pet.vx = damp(pet.vx, pet.dir * Math.min(pet.spd, Math.abs(d) * 3 + 8) * ready, 6, dt);
      pet.x += pet.vx * dt;
      if (Math.sign(pet.wx - pet.x) !== Math.sign(d)) pet.x = pet.wx;
      return false;
    }
    /* follow the surface as the page scrolls */
    function ride() {
      if (pet.state === 'away' || flightStates.has(pet.state)) return;
      const r = canFly ? surfRect(pet.surf, _rideRect) : pet.surf.rect();
      if (r) pet.gy = r.y;
      pet.y = pet.gy - pet.air;
    }

    let scrollSpd = 0, scrollDir = 1, lastScrollY = 0, lastScrollT = 0;
    if (spec.trackScroll) {
      lastScrollY = scrollY;
      addEventListener('scroll', () => {
        const now = performance.now(), dt = Math.max(8, now - lastScrollT);
        const sy = scrollY, sp = Math.abs(sy - lastScrollY) / dt * 1000;
        if (sy !== lastScrollY) scrollDir = sy > lastScrollY ? 1 : -1;
        scrollSpd = scrollSpd * 0.6 + sp * 0.4;
        lastScrollY = sy; lastScrollT = now;
      }, sig);
    }

    const carry = {
      active: false,
      hadBusy: false,
      startAt: 0,
      maxMs: 5400,
      anchor: null,
      grip: 0,
      start(anchorFn, maxSec = 5.4, grip = 0) {
        this.active = true;
        this.anchor = anchorFn;
        this.grip = grip;
        this.startAt = curNow || performance.now();
        this.maxMs = Math.min(maxSec * 1000, HOLD_MAX - 400);
        const p = anchorFn();
        if (p) cursor.hold(p.x, p.y, grip);
        this.hadBusy = cursor.busy();
      },
      update(now) {
        if (!this.active || !this.anchor) return 'idle';
        const t = now != null ? now : (curNow || performance.now());
        if (t < this.startAt) this.startAt = t;
        if (this.hadBusy && !cursor.busy()) {
          this.active = false;
          this.anchor = null;
          return 'stolen';
        }
        if (t - this.startAt >= this.maxMs) {
          this.drop();
          return 'timeout';
        }
        const p = this.anchor();
        if (p) {
          cursor.hold(p.x, p.y, this.grip);
          if (cursor.busy()) this.hadBusy = true;
        }
        return 'carrying';
      },
      elapsed(now) {
        if (!this.active) return 0;
        const t = now != null ? now : (curNow || performance.now());
        return Math.max(0, (t - this.startAt) / 1000);
      },
      drop() {
        if (this.active) cursor.release();
        this.active = false;
        this.hadBusy = false;
        this.anchor = null;
      }
    };

    /* ---------- reusable flight module (used by the owl and any future flyer) ---------- */
    const _fRect = { x0: 0, x1: 0, y: 0 };
    const _fPt = { x: 0, y: 0 };
    function computeFlightControls() {
      const sc = SCALE;
      const x0 = flight._x0, y0 = flight._y0;
      const x1 = flight.targetX, y1 = flight.targetY;
      const dx = x1 - x0, dy = y1 - y0;
      const dist = Math.hypot(dx, dy);
      const mTop = flight._marginTop;
      const mBot = innerHeight - 16 * sc;
      const mSide = flight._marginSide;
      const arc = flight._arc != null
        ? flight._arc
        : clamp((flight.style === 'glide' ? 28 : 38) + dist * (flight.style === 'glide' ? 0.12 : 0.16), 30, 145) * sc;

      let c1x, c1y, c2x, c2y;
      if (flight.style === 'swoop' && dy > 18 * sc) {
        c1x = lerp(x0, x1, 0.36);
        c1y = lerp(y0, y1, 0.14) - arc * 0.22;
        c2x = lerp(x0, x1, 0.74);
        c2y = y1 - Math.min(34 * sc, Math.abs(dy) * 0.28 + 10 * sc);
      } else if (flight.style === 'swoop' && dy < -18 * sc) {
        c1x = lerp(x0, x1, 0.30);
        c1y = y0 - Math.min(48 * sc, Math.abs(dy) * 0.35 + 16 * sc);
        c2x = lerp(x0, x1, 0.72);
        c2y = y1 - arc * 0.55;
      } else {
        const peakY = Math.min(y0, y1) - arc;
        c1x = lerp(x0, x1, 0.28);
        c1y = Math.min(y0 - 20 * sc, peakY);
        c2x = lerp(x0, x1, 0.74);
        c2y = Math.min(y1 - 16 * sc, peakY);
      }

      flight._c1x = clamp(c1x, mSide, innerWidth - mSide);
      flight._c1y = clamp(c1y, mTop, mBot);
      flight._c2x = clamp(c2x, mSide, innerWidth - mSide);
      flight._c2y = clamp(c2y, mTop, mBot);
    }

    const flight = {
      active: false,
      u: 0,
      progress: 0,
      t: 0,
      dur: 0.6,
      vx: 0,
      vy: 0,
      speed: 0,
      heading: 0,
      dir: 1,
      phase: 'idle',
      style: 'flap',
      flapPhase: 0,
      flapAmp: 0,
      gliding: false,
      targetSurf: null,
      targetX: 0,
      targetY: 0,
      retargeted: false,
      _x0: 0, _y0: 0, _c1x: 0, _c1y: 0, _c2x: 0, _c2y: 0,
      _frac: 0.5, _pad: 14, _arc: null, _speed: 390,
      _minDur: 0.34, _maxDur: 1.25, _flapRate: 14,
      _retarget: true, _retargetSel: restSel, _allowFloor: true,
      _marginTop: 90, _marginSide: 24, _pointFn: null, _glideT: 0,

      pickPerch(opts) {
        const o = opts || {};
        boxGen++;
        const sel = o.sel || restSel;
        const exclude = o.exclude !== undefined ? o.exclude : pet.surf;
        const mode = o.mode || 'weighted';
        const fx = o.fromX != null ? o.fromX : pet.x;
        const fy = o.fromY != null ? o.fromY : pet.y;
        const pad = o.pad != null ? o.pad : 16;
        const wFn = o.weightFn || surfaceWeight;
        const filt = o.filter || null;

        const raw = visible(sel);
        const cands = [];
        for (let i = 0; i < raw.length; i++) {
          const s = raw[i];
          if (exclude && s === exclude) continue;
          const r = surfRect(s, _fRect);
          if (!r) continue;
          if (filt && !filt(s, r)) continue;
          cands.push({ s, x0: r.x0, x1: r.x1, y: r.y, w: Math.max(0.05, wFn(s, r)) });
        }

        if (!cands.length) {
          if (o.allowFloor === false) return null;
          const fr = surfRect(FLOOR, _fRect);
          const tx = mode === 'farthest'
            ? (fx < innerWidth * 0.5 ? fr.x1 - pad * 2 : fr.x0 + pad * 2)
            : clamp(fx + rnd(-120, 120), fr.x0 + pad, fr.x1 - pad);
          return { surf: FLOOR, x: clamp(tx, fr.x0 + pad, fr.x1 - pad), y: fr.y };
        }

        let chosen = null;
        if (mode === 'farthest') {
          let bestD = -1;
          for (let i = 0; i < cands.length; i++) {
            const c = cands[i];
            const d = Math.hypot((c.x0 + c.x1) * 0.5 - fx, c.y - fy);
            if (d > bestD) { bestD = d; chosen = c; }
          }
        } else if (mode === 'nearest') {
          let bestD = 1e9;
          for (let i = 0; i < cands.length; i++) {
            const c = cands[i];
            const d = Math.hypot(clamp(fx, c.x0, c.x1) - fx, c.y - fy);
            if (d < bestD) { bestD = d; chosen = c; }
          }
        } else if (mode === 'highest') {
          cands.sort((a, b) => a.y - b.y);
          chosen = cands[Math.floor(rnd(0, Math.min(3, cands.length)))];
        } else {
          let sum = 0;
          for (let i = 0; i < cands.length; i++) sum += cands[i].w;
          let r = Math.random() * sum;
          chosen = cands[cands.length - 1];
          for (let i = 0; i < cands.length; i++) { if ((r -= cands[i].w) <= 0) { chosen = cands[i]; break; } }
        }

        const mid = (chosen.x0 + chosen.x1) * 0.5;
        const lo = Math.min(chosen.x0 + pad, mid);
        const hi = Math.max(chosen.x1 - pad, mid);
        let tx;
        if (mode === 'edge') {
          const leftEdge = o.edge === 'left' ? true : o.edge === 'right' ? false : (Math.abs(fx - lo) < Math.abs(fx - hi));
          tx = leftEdge ? lerp(lo, hi, rnd(0.04, 0.16)) : lerp(lo, hi, rnd(0.84, 0.96));
        } else if (mode === 'farthest') {
          tx = fx < mid ? lerp(lo, hi, rnd(0.55, 0.9)) : lerp(lo, hi, rnd(0.1, 0.45));
        } else if (mode === 'nearest') {
          tx = clamp(fx + rnd(-40, 40), lo, hi);
        } else {
          tx = rnd(lo, hi);
        }
        return { surf: chosen.s, x: clamp(tx, lo, hi), y: chosen.y };
      },

      start(target, opts) {
        if (!target) return false;
        const o = opts || {};
        const sc = SCALE;
        boxGen++;
        const style = o.style || 'flap';
        const mTop = o.marginTop != null ? o.marginTop : (headerB + 28 * sc);
        const mSide = o.marginSide != null ? o.marginSide : (22 * sc);
        const tSurf = target.surf || target.s || null;
        const pFn = typeof target.point === 'function' ? target.point : null;

        let tx, ty, frac = 0.5, pad = o.pad != null ? o.pad : 14;
        if (tSurf) {
          const r = surfRect(tSurf, _fRect);
          if (!r) return false;
          const span = r.x1 - r.x0;
          pad = clamp(pad, 0, Math.max(0, span * 0.45));
          const rawX = target.x != null ? target.x : clamp(pet.x, r.x0 + pad, r.x1 - pad);
          tx = clamp(rawX, r.x0 + pad, r.x1 - pad);
          ty = r.y;
          frac = span > 1 ? clamp((tx - r.x0) / span, 0, 1) : 0.5;
        } else if (pFn) {
          const p = pFn(_fPt) || _fPt;
          if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
          tx = clamp(p.x, mSide, innerWidth - mSide);
          ty = clamp(p.y, mTop, innerHeight - 8);
        } else if (Number.isFinite(target.x) && Number.isFinite(target.y)) {
          tx = clamp(target.x, mSide, innerWidth - mSide);
          ty = clamp(target.y, mTop, innerHeight - 8);
        } else {
          return false;
        }

        const spd = o.speed != null ? o.speed : (style === 'glide' ? 280 : style === 'swoop' ? 320 : 390);
        const minDur = o.minDur != null ? o.minDur : 0.34;
        const maxDur = o.maxDur != null ? o.maxDur : 1.25;
        const dist = Math.hypot(tx - pet.x, ty - pet.y);
        const dur = o.dur != null ? Math.max(0.08, o.dur) : clamp(dist / (spd * sc) + 0.14, minDur, maxDur);

        this.active = true;
        this.u = 0;
        this.progress = 0;
        this.t = 0;
        this.dur = dur;
        this.phase = 'takeoff';
        this.style = style;
        this.flapAmp = 0.95;
        this.gliding = false;
        this.targetSurf = tSurf;
        this.targetX = tx;
        this.targetY = ty;
        this.retargeted = false;
        this._x0 = pet.x;
        this._y0 = pet.y;
        this._frac = frac;
        this._pad = pad;
        this._arc = o.arc != null ? o.arc : null;
        this._speed = spd;
        this._minDur = minDur;
        this._maxDur = maxDur;
        this._flapRate = o.flapRate != null ? o.flapRate : (style === 'glide' ? 4.8 : style === 'swoop' ? 5.6 : 14);
        this._retarget = o.retarget !== false && !!tSurf;
        this._retargetSel = o.retargetSel || restSel;
        this._allowFloor = o.allowFloor !== false;
        this._marginTop = mTop;
        this._marginSide = mSide;
        this._pointFn = pFn;
        this._glideT = 0;

        this.dir = Math.abs(tx - pet.x) > 4 ? Math.sign(tx - pet.x) : (pet.dir || 1);
        pet.dir = this.dir;

        computeFlightControls();

        const k0 = 0.28 / dur;
        this.vx = 3 * (this._c1x - this._x0) * k0;
        this.vy = 3 * (this._c1y - this._y0) * k0;
        this.speed = Math.hypot(this.vx, this.vy);
        if (this.speed > 1) this.heading = Math.atan2(this.vy, this.vx);
        return true;
      },

      step(dt) {
        if (!this.active) return true;
        const sc = SCALE;

        if (this.targetSurf) {
          const r = surfRect(this.targetSurf, _fRect);
          const off = this._retarget && !this.targetSurf.floor
            && (!r || r.y < headerB + 26 || r.y > innerHeight - 6 || r.x1 < 20 || r.x0 > innerWidth - 20);
          if (off) {
            const alt = this.pickPerch({
              sel: this._retargetSel,
              exclude: this.targetSurf,
              mode: 'nearest',
              fromX: pet.x,
              fromY: pet.y,
              allowFloor: this._allowFloor
            });
            const nextSurf = alt ? alt.surf : FLOOR;
            const ar = surfRect(nextSurf, _fRect);
            const nx = alt ? alt.x : clamp(pet.x, ar.x0 + 20, ar.x1 - 20);
            const ny = alt ? alt.y : ar.y;
            this._x0 = pet.x;
            this._y0 = pet.y;
            this.targetSurf = nextSurf;
            this._frac = (ar && ar.x1 - ar.x0 > 1) ? clamp((nx - ar.x0) / (ar.x1 - ar.x0), 0, 1) : 0.5;
            this.targetX = nx;
            this.targetY = ny;
            const rem = Math.hypot(nx - pet.x, ny - pet.y);
            this.dur = clamp(rem / (this._speed * sc) + 0.12, 0.28, this._maxDur);
            this.t = 0;
            this.u = 0;
            this.retargeted = true;
            computeFlightControls();
          } else if (r) {
            const span = r.x1 - r.x0;
            const pad = clamp(this._pad, 0, Math.max(0, span * 0.45));
            this.targetX = clamp(r.x0 + this._frac * span, r.x0 + pad, r.x1 - pad);
            this.targetY = r.y;
            computeFlightControls();
          }
        } else if (this._pointFn) {
          const p = this._pointFn(_fPt) || _fPt;
          if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
            this.targetX = clamp(p.x, this._marginSide, innerWidth - this._marginSide);
            this.targetY = clamp(p.y, this._marginTop, innerHeight - 8);
            computeFlightControls();
          }
        }

        this.t += dt;
        const u = clamp(this.t / this.dur, 0, 1);
        this.u = u;
        const s = lerp(u, u * u * (3 - 2 * u), 0.72);
        const dsdu = lerp(1, 6 * u * (1 - u), 0.72);
        this.progress = s;

        const omt = 1 - s;
        const omt2 = omt * omt, s2 = s * s;
        const x0 = this._x0, y0 = this._y0;
        const c1x = this._c1x, c1y = this._c1y;
        const c2x = this._c2x, c2y = this._c2y;
        const x1 = this.targetX, y1 = this.targetY;

        const px = omt2 * omt * x0 + 3 * omt2 * s * c1x + 3 * omt * s2 * c2x + s2 * s * x1;
        const py = omt2 * omt * y0 + 3 * omt2 * s * c1y + 3 * omt * s2 * c2y + s2 * s * y1;

        const dxdS = 3 * omt2 * (c1x - x0) + 6 * omt * s * (c2x - c1x) + 3 * s2 * (x1 - c2x);
        const dydS = 3 * omt2 * (c1y - y0) + 6 * omt * s * (c2y - c1y) + 3 * s2 * (y1 - c2y);
        const kVel = dsdu / this.dur;
        this.vx = dxdS * kVel;
        this.vy = dydS * kVel;
        this.speed = Math.hypot(this.vx, this.vy);
        if (this.speed > 4) this.heading = Math.atan2(this.vy, this.vx);
        if (Math.abs(this.vx) > 12) {
          this.dir = Math.sign(this.vx);
          pet.dir = this.dir;
        }

        pet.x = px;
        pet.y = py;
        pet.gy = py;
        pet.air = 0;

        if (u >= 1) {
          this.phase = 'landed';
          this.active = false;
          this.gliding = false;
          this.flapAmp = 0;
          pet.x = x1;
          pet.y = pet.gy = y1;
          pet.air = 0;
          if (this.targetSurf) pet.surf = this.targetSurf;
          return true;
        }

        this.phase = u < 0.22 ? 'takeoff' : u < 0.78 ? 'cruise' : 'flare';
        const baseRate = this._flapRate * TAU;
        let rateMul = 1;
        let ampTarget = 1;
        let isGlide = false;

        if (this.style === 'glide') {
          if (this.phase === 'takeoff') {
            rateMul = 1.05; ampTarget = 0.95; isGlide = false;
          } else if (this.phase === 'cruise') {
            if (this.vy < -95 * sc) { rateMul = 0.85; ampTarget = 0.75; isGlide = false; }
            else { rateMul = 0.15; ampTarget = 0.06; isGlide = true; }
          } else {
            rateMul = 0.45; ampTarget = 0.28; isGlide = true;
          }
        } else if (this.style === 'swoop') {
          if (this.phase === 'takeoff') {
            rateMul = 1.0; ampTarget = 0.85; isGlide = false;
          } else if (this.phase === 'cruise') {
            if (this.vy > 10 * sc) { rateMul = 0.1; ampTarget = 0.04; isGlide = true; }
            else { rateMul = 0.95; ampTarget = 0.88; isGlide = false; }
          } else {
            rateMul = 0.55; ampTarget = 0.36; isGlide = true;
          }
        } else {
          if (this.phase === 'takeoff') {
            rateMul = 1.25; ampTarget = 1.0; isGlide = false;
          } else if (this.phase === 'flare') {
            rateMul = 1.15; ampTarget = 0.9; isGlide = false;
          } else {
            this._glideT += dt;
            const bound = this.dur > 0.65 && this.vy > -35 * sc && (this._glideT % 0.42) > 0.30;
            isGlide = bound;
            rateMul = bound ? 0.2 : 1.0;
            ampTarget = bound ? 0.16 : 0.96;
          }
        }

        this.gliding = isGlide;
        this.flapAmp = damp(this.flapAmp, ampTarget, 14, dt);
        this.flapPhase = (this.flapPhase + dt * baseRate * rateMul) % (TAU * 100);
        return false;
      },

      cancel() {
        this.active = false;
        this.phase = 'idle';
        this.gliding = false;
        this.flapAmp = 0;
        this._pointFn = null;
      }
    };

    /* ---------- memory: has it met you before? one small record, read and written once per page, never per frame ---------- */
    const id = spec.id || spec.className || 'pet';
    const role = BOOT.role === 'messenger' && BOOT.home && BOOT.home !== id ? 'messenger' : 'stay';
    const entry = role === 'stay' ? BOOT.entry : null;
    const memory = (() => {
      const V = visit(), rec = V.rec, now = V.now, DAY = 864e5;
      const mine = rec.pets[id] && typeof rec.pets[id] === 'object' ? rec.pets[id] : { n: 0, last: 0 };
      let seen = +mine.n || 0, total = V.total;
      if (V.counted[id]) seen = Math.max(0, seen - 1);
      let away = mine.last ? now - mine.last : V.gap;
      if (V.counted[id] && V.counted[id].away != null) away = V.counted[id].away;
      if (V.forced) {
        seen = total = +V.fg[1];
        away = V.fa ? +V.fa[1] * (V.fa[2] === 'h' ? 36e5 : V.fa[2] === 'm' ? 60e3 : DAY) : DAY;
      }
      const returning = V.forced ? total > 0 : !V.same && total > 0;
      /* the house knows you: other animals' visits count a little, so a return is felt even with one of several pets */
      const fam = V.forced ? seen : seen + 0.35 * (total - seen);
      const tier = !returning ? 0 : fam < 1.5 ? 1 : fam < 5 ? 2 : 3;
      const awayDays = isFinite(away) ? away / DAY : 0;
      const longing = !returning ? 'none' : awayDays < 3 ? 'short' : awayDays < 14 ? 'medium' : 'long';
      const first = !V.same && total === 0 && (!V.forced || +V.fg[1] === 0);
      const meta = mine.m && typeof mine.m === 'object' ? mine.m : {};
      if (!V.same && !V.forced && !V.counted[id]) {
        V.counted[id] = { away };
        if (role === 'stay') rec.prev = id;
        mine.n = seen + 1; mine.last = now; rec.pets[id] = mine;
      }
      /* the first animal you ever met is yours; later ones only come to fetch it */
      if (!V.forced && !BOOT.forcedHome) {
        if (BOOT.home && rec.home !== BOOT.home) rec.home = BOOT.home;
        else if (!rec.home && role === 'stay') rec.home = id;
      }
      if (!BOOT.home && role === 'stay') BOOT.home = id;
      V.write();
      return {
        ok: V.ok, id, returning, tier, fam, seen, total, awayDays, longing, lastPet: V.lastPet, meta, first,
        home: BOOT.home || id, role,
        /* tiny per-animal keepsakes (a nest's twigs, a hedgehog's cargo); call on a state change, never per frame */
        save(patch) { Object.assign(meta, patch); mine.m = meta; rec.pets[id] = mine; V.write(); }
      };
    })();

    /* ---------- the moment it sees you: once per visit, only for someone it remembers ---------- */
    let tap = null;
    addEventListener('pointerdown', e => { tap = { x: e.clientX, y: e.clientY, t: performance.now() }; }, sig);
    const greet = {
      /* 'friend' greets someone it knows; 'messenger' calls this person's own pet; 'fetched' just arrived because it was called */
      kind: role === 'messenger' ? 'messenger' : entry && entry.handoff ? 'fetched' : 'friend',
      pending: memory.returning || role === 'messenger' || !!(entry && entry.handoff),
      since: 0,
      /* ask when the pet is settled where it can be seen; returns where to look ({x, y, src}) once it has seen you */
      sight() {
        if (!this.pending || document.hidden || !pet || pet.state === 'away') return null;
        const now = curNow || performance.now();
        const seenNow = pet.x > 16 && pet.x < innerWidth - 16 && pet.y > headerB + 30 * SCALE && pet.y < innerHeight - 2;
        if (!seenNow) { this.since = 0; return null; }
        if (!this.since) this.since = now;
        if (now - this.since > 30000) { this.pending = false; return null; }
        const cp = curPos();
        if (cp && (M.lastMove > this.since || now - this.since > 250)) return { x: cp.x, y: cp.y, src: 'cursor' };
        if (tap && tap.t > this.since) return { x: tap.x, y: tap.y, src: 'tap' };
        if (now - this.since > (fine ? 1800 : 1000)) return { x: pet.x, y: Math.max(headerB + 40, pet.y - 160 * SCALE), src: 'viewer' };
        return null;
      },
      done() { this.pending = false; }
    };

    /* first visit ever: once the new friend has seen you, it says so (the pet itself does nothing special) */
    const meet = { pending: memory.first && role === 'stay' && !(entry && entry.handoff), since: 0 };
    function lookMeet(now) {
      if (!meet.pending || document.hidden || !pet || pet.state === 'away') return;
      const vis = pet.x > 16 && pet.x < innerWidth - 16 && pet.y > headerB + 30 * SCALE && pet.y < innerHeight - 2;
      if (!vis) { meet.since = 0; return; }
      if (!meet.since) meet.since = now;
      if (now - meet.since > 30000) { meet.pending = false; return; }
      if ((M.has && M.lastMove > meet.since && now - meet.since > 900) || (tap && tap.t > meet.since) || now - meet.since > (fine ? 2600 : 1600)) {
        meet.pending = false;
        if (!(SAY.owner && SAY.owner !== me)) say('meet');
      }
    }

    /* the pet's own word, then the translation; a 'sound' alone (prr, huff, boop) stays the pet's own business */
    const voice = spec.voice || VOICE[id] || '…';
    const sayLift = spec.sayY != null ? spec.sayY : 74;
    let sayY = sayLift, sayNow = 0;
    function say(key, opts) {
      if (dead) return 0;
      const o = opts || {};
      sayEl();
      SAY.owner = me; SAY.t0 = curNow || performance.now(); SAY.stage = -1; SAY.shown = ''; SAY.shownAt = 0;
      SAY.sound = String(o.sound || voice).replace(/[!.…\s]+$/, '');
      SAY.text = o.text || phrase(key, memory.home, id);
      SAY.hold = o.hold != null ? o.hold : 2.6;
      sayY = o.y != null ? o.y : sayLift;
      SAY.txt.style.display = ''; SAY.txt.style.fontStyle = 'italic'; SAY.txt.textContent = '';
      SAY.ai.style.display = 'none';
      SAY.w = 0;
      return 1.4 + SAY.text.length * 0.035 + SAY.hold + 0.3;
    }
    /* the greeting words for someone it knows, by how long they were away and how close they are */
    function line() {
      if (role === 'messenger') return 'call';
      if (memory.longing === 'long') return 'long';
      if (memory.longing === 'medium') return 'missed';
      if (memory.tier >= 3) return 'friend';
      return 'hello';
    }
    function drawSay(left, top) {
      if (SAY.owner !== me || !SAY.el) return;
      const now = curNow || performance.now(), t = (now - SAY.t0) / 1000;
      const typeT = SAY.text.length * 0.035, end = 1.4 + typeT + SAY.hold;
      if (t > end + 0.3) { sayHide(me); return; }
      const stage = t < 0.85 ? 0 : t < 1.4 ? 1 : t < end ? 2 : 3;
      if (stage !== SAY.stage) {
        SAY.stage = stage;
        SAY.ai.style.display = stage === 1 ? 'inline-flex' : 'none';
        SAY.txt.style.display = stage === 1 ? 'none' : '';
        SAY.txt.style.fontStyle = stage === 0 ? 'italic' : 'normal';
        SAY.el.style.opacity = stage === 3 ? '0' : '1';
        SAY.shown = ''; SAY.w = 0;
      }
      /* its own word with a few trailing dots, then the translation written in quickly */
      let text = '';
      if (stage === 0) text = SAY.sound + '...'.slice(0, Math.min(3, Math.floor(t / 0.22)));
      else if (stage >= 2) text = SAY.text.slice(0, Math.max(1, Math.ceil((t - 1.4) / 0.035)));
      /* size it once per stage, on the stage's full text, so typing in never forces a layout;
         the bubble is centred and lifted by CSS (translate -50%, -100%), the width only keeps it on screen */
      if (!SAY.w) {
        if (stage !== 1) SAY.txt.textContent = stage === 0 ? SAY.sound + '...' : SAY.text;
        SAY.w = SAY.el.offsetWidth || 80; SAY.h = SAY.el.offsetHeight || 22;
        SAY.shown = null;
      }
      if (stage !== 1 && text !== SAY.shown) { SAY.txt.textContent = text; SAY.shown = text; }
      const w = SAY.w, h = SAY.h;
      const x = clamp(pet.x, w / 2 + 8, innerWidth - w / 2 - 8);
      const y = clamp(pet.y - sayY * SCALE - 6, headerB + 6 + h, innerHeight - 8);
      if (Math.abs(x - SAY.x) > 0.4 || Math.abs(y - SAY.y) > 0.4 || !SAY.shownAt) {
        SAY.x = x; SAY.y = y; SAY.shownAt = 1;
        SAY.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-100%)`;
      }
      sayNow = now;
    }

    /* ---------- the hand-over: a messenger leaves by one side and this person's own pet comes in from there ---------- */
    let calledAt = 0;
    const bornAt = performance.now();
    function handoff(side) {
      if (dead) return;
      dead = true;
      pickRelease();
      try { cursor.unstash(); } catch (e) {}
      if (impl && impl.destroy) { try { impl.destroy(); } catch (e) {} }
      ac.abort();
      if (mo) mo.disconnect();
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      cv.remove();
      if (SAY.owner === me && SAY.stage < 3) sayHide(me);
      const from = side === 'left' || side === 'right' ? side : pet.x < innerWidth / 2 ? 'left' : 'right';
      BOOT.role = 'stay';
      BOOT.entry = { from, handoff: true, messenger: id };
      const home = BOOT.home;
      if (window.__petSwitch === switchTo) window.__petSwitch = null;
      if (!home || home === id) return;
      loadPet(home);
    }
    function loadPet(next) {
      if (window.__petLoad) { window.__petLoad(next); return; }
      const meta = document.querySelector('meta[name="build"]');
      const s = document.createElement('script');
      s.src = `pets/${next}.js${meta && meta.content ? `?v=${encodeURIComponent(meta.content)}` : ''}`;
      s.async = false;
      s.onload = s.onerror = () => s.remove();
      (document.head || document.documentElement).appendChild(s);
    }
    /* the visitor picked another friend (the corner picker, or typing its name): this one slips out by the
       nearer side and the chosen one comes in from there; the new one's memory makes it this visitor's own */
    let switching = 0, sadUntil = 0;
    function switchTo(next) {
      if (dead || retired || !allowed() || BOOT.ids.indexOf(next) < 0) return false;
      BOOT.home = next;
      const V = visit();
      if (!V.forced && !BOOT.forcedHome) { V.rec.home = next; V.write(); }
      /* chosen again while it was walking off sad: it stays after all, and cheers up */
      if (switching && sadUntil && next === id && role === 'stay') {
        clearTimeout(switching); switching = 0; sadUntil = 0; leaving = false;
        if (impl && impl.cheer) { try { impl.cheer(); } catch (e) {} }
        return true;
      }
      /* already leaving: the last choice is the one that comes */
      if (switching) return true;
      if (next === id && role === 'stay') return true;
      pickRelease();
      /* a pet that has a sad goodbye walks off with it first (its loop still running), then fades as before */
      let sad = 0;
      /* (only this visitor's own pet: a messenger just hands over, as before) */
      if (impl && impl.sadLeave && role === 'stay' && pet.state !== 'away') { try { sad = clamp(+impl.sadLeave(next) || 0, 0, 3); } catch (e) { sad = 0; } }
      if (sad > 0) {
        leaving = true;
        sadUntil = performance.now() + sad * 1000;
        if (SAY.owner === me) sayHide(me);
        try { cursor.unstash(); } catch (e) {}
        carry.drop();
        switching = setTimeout(() => { switching = 0; sadUntil = 0; if (!dead && !retired) leaveNow(); }, sad * 1000);
        return true;
      }
      leaveNow();
      return true;
    }
    function leaveNow() {
      /* leaving now: nothing of it listens or holds the cursor during the short fade */
      const side = pet.x < innerWidth / 2 ? 'left' : 'right';
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      try { cursor.unstash(); } catch (e) {}
      if (impl && impl.destroy) { try { impl.destroy(); } catch (e) {} }
      ac.abort();
      if (mo) mo.disconnect();
      if (SAY.owner === me) sayHide(me);
      cv.style.transition = 'opacity .22s';
      cv.style.opacity = '0';
      switching = setTimeout(() => {
        dead = true;
        cv.remove();
        if (window.__petSwitch === switchTo) window.__petSwitch = null;
        BOOT.role = 'stay';
        /* effects turned off meanwhile: the chosen one comes when they are turned back on */
        if (!allowed()) { BOOT.entry = null; BOOT.pending = true; return; }
        BOOT.entry = { from: side, handoff: true, messenger: id };
        loadPet(BOOT.home);
      }, 240);
    }
    /* the picker in the hero's corner, as this pet sees it (loader.js): a pet can try to get itself chosen.
       held: keep it opened out whole while the pet is on it; guard(fn): fn(id) is asked about each mouse click
       on a button and returns true to catch it (be fair: catch one click, then let the visitor have their way) */
    let leaving = false;
    const pickApi = () => (BOOT.pick && !dead ? BOOT.pick : null);
    const picker = {
      mine: id,
      get leaving() { return leaving; },
      get open() { const p = pickApi(); return !!(p && p.open) && !leaving; },
      get hover() { const p = pickApi(); return p && p.open && !leaving ? p.hover : null; },
      rect(k) { const p = pickApi(); return p ? p.rect(k) : null; },
      panelRect() { const p = pickApi(); return p ? p.panelRect() : null; },
      hold(on) { const p = pickApi(); if (p) p.hold(on && !leaving); },
      guard(fn) { const p = pickApi(); if (p) p.guard = fn || null; }
    };
    function pickRelease() {
      const p = BOOT.pick;
      if (!p) return;
      if (p.held) p.hold(false);
      p.guard = null;
    }
    /* a messenger that got stuck still hands over: once it is out of sight, or after a long while */
    function messengerSafety(now) {
      if (role !== 'messenger' || dead) return;
      if (!calledAt && SAY.owner === me) calledAt = now;
      const off = pet.state === 'away' || pet.x < -40 || pet.x > innerWidth + 40;
      if (calledAt && now - calledAt > 3000 && off) { handoff(pet.x < innerWidth / 2 ? 'left' : 'right'); return; }
      if ((calledAt && now - calledAt > 16000) || now - bornAt > 60000) handoff(pet.x < innerWidth / 2 ? 'left' : 'right');
    }

    const core = {
      cv, ctx, DPR, BW, BH, OX, OY,
      memory, greet, say, line, handoff, role, entry,
      /* true while this pet's bubble is up: it should be facing and looking at the visitor */
      get talking() { return SAY.owner === me && SAY.stage !== 3; },
      get homeName() { return WORDS.names[memory.home] || memory.home; },
      signal: ac.signal,
      get scale() { return SCALE; },
      get headerB() { return headerB; },
      get scrollSpd() { return scrollSpd; },
      get scrollDir() { return scrollDir; },
      fine, allowed, measure,
      FLOOR, surf, surfRect, clear, visible, onScreen, canJump, path, route,
      box, clipOutside, carry, flight, picker,
      createPet, set, next, trip, goAway, enter, dropToFloor, watchSurface, launch, stepArc, stepWalk, ride,
      M, cursor, parts, puff,
      disc: (x, y, r) => disc(ctx, x, y, r),
      scene: () => document.body.dataset.mode || 'hero',
      hour: () => new Date().getHours()
    };

    impl = spec.setup ? spec.setup(core) : spec;
    pet = impl.pet || createPet(spec.state);

    /* ---------- senses and the loop ---------- */
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || !allowed()) return;
      const now = performance.now(), dt = Math.max(8, now - M.t);
      const dx = e.clientX - M.x, dy = e.clientY - M.y, step = Math.hypot(dx, dy);
      const sp = step / dt * 1000;
      M.spd = M.has ? M.spd * 0.7 + sp * 0.3 : 0;
      if (impl.onPointerMove) impl.onPointerMove(e, now, dx, dy, step, sp);
      M.x = e.clientX; M.y = e.clientY; M.t = now; M.has = true; M.lastMove = now;
    }, sig);
    document.addEventListener('mouseout', e => { if (!e.relatedTarget) M.has = false; }, { signal: ac.signal });
    if (impl.onPointerDown) {
      addEventListener('pointerdown', e => { if (allowed()) impl.onPointerDown(e); }, sig);
    }
    addEventListener('resize', () => { measure(); pet.checkAt = 0; if (impl.onResize) impl.onResize(); }, sig);
    /* the web fonts arrive after the first paint and move the headings it perches on */
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { measure(); pet.checkAt = 0; }, sig);

    /* ---------- letters typed into the page rain from the top (play.js keeps them in window.__petRain);
       one about to land on the pet is told to it once, through impl.onRain({ x, eta, away, ch }) ---------- */
    const rainTold = new WeakSet(), simRain = [];
    const rainTop = () => pet.y - (spec.rainTop != null ? spec.rainTop : sayLift - 16) * SCALE;
    function senseRain(dt) {
      if (simRain.length) for (let i = simRain.length - 1; i >= 0; i--) { const f = simRain[i]; f.y += f.v * 60 * dt; if (f.y > innerHeight + 400) simRain.splice(i, 1); }
      if (!impl.onRain || pet.state === 'away' || !onScreenNow()) return;
      const list = window.__petRain;
      if (list && list.length) senseList(list);
      if (simRain.length) senseList(simRain);
    }
    function onScreenNow() { return pet.x > 0 && pet.x < innerWidth && pet.y > headerB && pet.y < innerHeight + 40; }
    function senseList(list) {
      const top = rainTop(), half = (spec.rainHalf != null ? spec.rainHalf : 40) * SCALE;
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        if (rainTold.has(f) || f.y > top + 8 || Math.abs(f.x - pet.x) > half) continue;
        /* worst case: it is already at full speed, so the warning comes a little early, never late */
        const eta = (top - f.y) / (f.v * 60);
        if (eta > 0.7) continue;
        let away = pet.x >= f.x ? 1 : -1;
        const room = away > 0 ? innerWidth - pet.x : pet.x;
        if (room < 140 * SCALE) away = -away;
        /* a pet that cannot react right now (mid-jump) returns false, and the letter is looked at again next frame */
        if (impl.onRain({ x: f.x, eta: Math.max(0, eta), away, ch: f.ch || '' }) !== false) rainTold.add(f);
        return;
      }
    }

    function stepThink(dt, now) {
      curNow = now;
      if (now - M.lastMove > 80) M.spd *= Math.exp(-dt * 10);
      if (spec.trackScroll && now - lastScrollT > 80) scrollSpd *= Math.exp(-dt * 10);
      impl.think(dt, now);
      if (dead) return;
      senseRain(dt);
      if (dead) return;
      checkHoldSafety(now);
      lookMeet(now);
      messengerSafety(now);
    }
    function stepAnim(dt, now) {
      curNow = now;
      impl.animate(dt, now);
      for (let i = parts.length - 1; i >= 0; i--) if ((parts[i].t += dt) > parts[i].life) parts.splice(i, 1);
    }
    let lastOp = '';
    function render() {
      const s = SCALE;
      const left = pet.x - OX, top = pet.y - OY;
      const fade = clamp((pet.y - headerB - 20 * s) / (40 * s), 0, 1);
      const hidden = pet.state === 'away' || top > innerHeight || pet.y < -20 || fade === 0 || left > innerWidth || left + BW < 0;
      const op = hidden ? '0' : fade.toFixed(2);
      if (op !== lastOp) { lastOp = op; cv.style.opacity = op; }
      if (SAY.owner === me) { if (hidden) { if (SAY.el) SAY.el.style.opacity = '0'; SAY.stage = -1; } else drawSay(left, top); }
      if (hidden) return;
      cv.style.transform = `translate3d(${left.toFixed(1)}px,${top.toFixed(1)}px,0)`;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, BW, BH);
      impl.draw(ctx, s, left, top);
      drawParts(left, top, s);
    }

    let raf = 0, last = 0;
    /* a guard for weak phones: when frames keep taking over 45 ms for a few seconds, the pet first draws
       every other frame, and if the page is still struggling it quietly leaves for this visit */
    let slowT = 0, lite = 0, odd = false, retired = false;
    function pace(raw) {
      if (now0() - bornAt < 4000) return;
      if (raw > 0.045) slowT += raw; else slowT = Math.max(0, slowT - raw / 2);
      if (slowT < 3) return;
      slowT = 0;
      if (++lite < 2) return;
      /* gone for this visit, like a hand-over: nothing of it keeps listening or drawing */
      retired = true;
      BOOT.retired = true;
      if (window.__petSwitch === switchTo) window.__petSwitch = null;
      if (BOOT.syncPicker) BOOT.syncPicker();
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      pickRelease();
      try { cursor.unstash(); } catch (e) {}
      if (impl && impl.destroy) { try { impl.destroy(); } catch (e) {} }
      ac.abort();
      if (mo) mo.disconnect();
      cv.hidden = true;
      if (SAY.owner === me) sayHide(me);
    }
    const now0 = () => performance.now();
    function frame(now) {
      if (dead || retired) { raf = 0; return; }
      raf = requestAnimationFrame(frame);
      const raw = (now - last) / 1000;
      if (last && raw < 0.5) pace(raw);
      if (retired) return;
      const dt = Math.min(0.05, raw || 0.016);
      last = now;
      stepThink(dt, now);
      if (dead) return;
      ride();
      stepAnim(dt, now);
      if (lite === 0 || (odd = !odd)) render();
    }
    function sync() {
      if (dead || retired) return;
      const on = allowed() && !document.hidden;
      cv.hidden = !allowed();
      if (!allowed() && SAY.owner === me) sayHide(me);
      /* paused (effects off, tab hidden, switched off): it is not there to hold the picker or catch a click */
      if (!on) pickRelease();
      if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    measure();
    if (fxBtn) { mo = new MutationObserver(sync); mo.observe(fxBtn, { attributes: true, attributeFilter: ['aria-pressed'] }); }
    document.addEventListener('visibilitychange', sync, { signal: ac.signal });
    /* switched off by the browser extension (extension/boot.js): it lets go of everything and is gone from the page;
       once the window closes it comes back in from a side, the way it arrives on a new visit */
    let wasOut = !!BOOT.out;
    addEventListener('pets:out', () => {
      if (dead || retired || wasOut === !!BOOT.out) return;
      wasOut = !!BOOT.out;
      carry.drop();
      try { cursor.release(); } catch (e) {}
      flight.cancel();
      if (!wasOut && !BOOT.hidden && !BOOT.preserveOnOut) goAway(rnd(0.4, 0.9));
      sync();
    }, sig);
    sync();

    if (/[?&](?:cat=debug|debug=pet)\b/.test(location.search)) {
      const D = Object.assign({
        pet, M, set, trip, dropToFloor, surf, FLOOR, memory, greet, say, line, handoff, role, entry,
        get dead() { return dead; },
        /* bench: drop a pretend letter dx px beside the pet, high px above its head (not drawn) */
        rain(dx = 0, high = 300, v = 9) { const f = { x: pet.x + dx, y: rainTop() - high, v, ch: 'A' }; simRain.push(f); return f; },
        decide: impl.decide,
        vt: 0,
        tick(n = 1, dt = 1 / 60) {
          if (!D.vt) D.vt = performance.now();
          for (let i = 0; i < n && !dead; i++) {
            D.vt += dt * 1000;
            stepThink(dt, D.vt);
            if (dead) break;
            ride();
            stepAnim(dt, D.vt);
          }
          render();
        },
        hold(n = 60, dt = 1 / 60) {
          const t0 = performance.now();
          for (let i = 0; i < n; i++) {
            ride();
            stepAnim(dt, t0 + i * dt * 1000);
          }
          render();
        },
        cv
      }, impl.debug);
      window.__pet = D;
      if (spec.id === 'cat') window.__cat = D;
    }

    window.__petSwitch = switchTo;
    return core;
  }

  window.PetCore = {
    TAU, FONT, MONO, REST_SEL, STEP_SEL,
    fine, reduced,
    rnd, clamp, lerp, damp, ease, chance, pickW, disc,
    start
  };
})();
