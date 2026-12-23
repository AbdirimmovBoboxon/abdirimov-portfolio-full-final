/* Mushuk: a ginger cat that lives on the page. A small game brain of needs and habits, all local, no network.
   It walks slowly to a place it likes and lies down there. It follows a calm cursor with its eyes and ignores
   a fast one. A creeping cursor is prey: it crouches, wiggles and pounces. Slow strokes make it purr; too many
   and it swats and walks off. It sleeps when tired, and stays asleep where you left it when you scroll away. */
(() => {
  'use strict';
  const PC = window.PetCore;
  if (!PC || PC.reduced) return;

  const { TAU, rnd, clamp, lerp, damp, ease, chance, pickW } = PC;

  const COL = {
    fur: '#e8a05a', far: '#b9733d', stripe: '#c97f42', cream: '#f4e4c8', creamFar: '#cfb99c', earIn: '#d8908c',
    eye: '#c9ef5c', pupil: '#121419', nose: '#d9868a', collar: '#2f7d76', bell: '#f2c94c',
    shadow: 'rgba(0,0,0,0.32)', ink: '238,240,244', lime: '#c9ef5c', heart: '#ff8aa0'
  };
  /* a different cat now and then: each visit picks one coat and one eye colour (?coat=grey picks one by name) */
  /* patches are what makes a calico or a tortie: body ones sit along the spine (t: hips 0 to shoulders 1,
     n: belly -1 to back 1, w/h: size), head ones are points on the skull, tail is the tail's own colour */
  const COATS = {
    ginger: { fur: '#e8a05a', far: '#b9733d', stripe: '#c97f42', cream: '#f4e4c8', creamFar: '#cfb99c', collar: '#2f7d76', bell: '#f2c94c' },
    grey:   { fur: '#a3a8b0', far: '#747a83', stripe: '#7f858e', cream: '#eeebe6', creamFar: '#c2beb8', collar: '#c85258', bell: '#f5d36b' },
    brown:  { fur: '#a9825a', far: '#76583a', stripe: '#77583b', cream: '#f1e4ce', creamFar: '#cbbba0', collar: '#3e7d63', bell: '#f2c94c' },
    smoke:  { fur: '#5d6069', far: '#41444b', stripe: '#4b4e56', cream: '#eceae6', creamFar: '#b9b6b1', collar: '#d4823a', bell: '#fae08c' },
    calico: { fur: '#f4eee5', far: '#d3cbbf', stripe: '#f4eee5', cream: '#fbf8f3', creamFar: '#d9d3ca', tail: '#45424a', collar: '#3b6ea5', bell: '#f2c94c',
      patches: [{ c: '#e59a55', t: 0.22, n: 0.6, w: 0.3, h: 0.75 }, { c: '#45424a', t: 0.7, n: 0.75, w: 0.24, h: 0.6 }],
      head: [{ c: '#e59a55', x: -4.5, y: -5.5, r: 5.6 }, { c: '#45424a', x: 4.8, y: -6.2, r: 4.4 }] },
    tortie: { fur: '#45403d', far: '#2f2a27', stripe: '#45403d', cream: '#d9a26a', creamFar: '#a8784a', collar: '#2f8078', bell: '#f2c94c',
      patches: [{ c: '#c97a3c', t: 0.3, n: 0.5, w: 0.26, h: 0.7 }, { c: '#e0a35f', t: 0.74, n: 0.25, w: 0.18, h: 0.55 }],
      head: [{ c: '#c97a3c', x: 3.8, y: -4.5, r: 5 }] },
    tuxedo: { fur: '#3b3c43', far: '#27282e', stripe: '#3b3c43', cream: '#f6f4f0', creamFar: '#c9c6c0', collar: '#c9444c', bell: '#f5d36b',
      patches: [{ c: '#f6f4f0', t: 0.62, n: -0.75, w: 0.36, h: 0.55 }] },
    bicolor: { fur: '#f5efe6', far: '#d6cdc0', stripe: '#c97f42', cream: '#fbf8f3', creamFar: '#d9d3ca', tail: '#e8a05a', collar: '#3d7668', bell: '#f2c94c',
      patches: [{ c: '#e8a05a', t: 0.5, n: 0.85, w: 0.52, h: 0.75 }],
      head: [{ c: '#e8a05a', x: 0, y: -7.5, r: 6.5 }] }
  };
  const EYES = ['#c9ef5c', '#f2b632', '#8fd0ff', '#9be07a'];
  {
    /* met again on another site (browser extension), it keeps its coat and eyes (window.__petLooks) */
    const looks = window.__petLooks || (window.__petLooks = {}), had = (window.__petBoot && window.__petBoot.keepLooks && looks.cat) || {};
    const asked = (location.search.match(/[?&]coat=(\w+)/) || [])[1] || had.coat, names = Object.keys(COATS);
    const coat = COATS[asked] ? asked : names[Math.floor(Math.random() * names.length)];
    Object.assign(COL, COATS[coat]);
    COL.eye = had.eye || EYES[Math.floor(Math.random() * EYES.length)];
    looks.cat = { coat, eye: COL.eye };
  }

  /* poses: cat-local, facing +x, ground at y = 0, up is negative.
     h = hip, s = shoulder, k = head, bw = body radius, legs = legs shown, sit = haunch down,
     reach = front paws forward, ext = legs stretched in flight, tilt = head tilt */
  const POSE = {
    stand:   { hx: -17, hy: -21, sx: 15, sy: -23, kx: 27, ky: -35, bw: 10.5, legs: 1, sit: 0, reach: 0, ext: 0, tilt: 0 },
    sit:     { hx: -8, hy: -11, sx: 3, sy: -30, kx: 7, ky: -45, bw: 10.5, legs: 1, sit: 1, reach: 0, ext: 0, tilt: 0 },
    groom:   { hx: -8, hy: -11, sx: 3, sy: -30, kx: 9, ky: -38, bw: 10.5, legs: 1, sit: 1, reach: 0, ext: 0, tilt: 0.55 },
    loaf:    { hx: -15, hy: -10.5, sx: 13, sy: -11.5, kx: 22, ky: -21, bw: 11, legs: 0, sit: 0, reach: 0, ext: 0, tilt: 0 },
    sleep:   { hx: -15, hy: -10, sx: 12, sy: -10, kx: 20, ky: -11, bw: 11.2, legs: 0, sit: 0, reach: 0, ext: 0, tilt: 0.3 },
    crouch:  { hx: -16, hy: -14, sx: 14, sy: -11, kx: 25, ky: -15, bw: 10, legs: 0.6, sit: 0, reach: 0, ext: 0, tilt: -0.05 },
    wiggle:  { hx: -16, hy: -17, sx: 14, sy: -10, kx: 25, ky: -14, bw: 10, legs: 0.6, sit: 0, reach: 0, ext: 0, tilt: -0.05 },
    stretch: { hx: -15, hy: -25, sx: 12, sy: -9, kx: 25, ky: -13, bw: 9.6, legs: 1, sit: 0, reach: 1, ext: 0, tilt: -0.25 },
    bow:     { hx: -16, hy: -23.5, sx: 14, sy: -14.5, kx: 26, ky: -22, bw: 10.0, legs: 1, sit: 0, reach: 0.55, ext: 0, tilt: -0.18 },
    rub:     { hx: -15, hy: -19, sx: 15, sy: -19.5, kx: 25, ky: -28.5, bw: 10.7, legs: 1, sit: 0, reach: 0.12, ext: 0, tilt: 0.28 },
    leap:    { hx: -21, hy: -22, sx: 19, sy: -25, kx: 31, ky: -32, bw: 9.4, legs: 1, sit: 0, reach: 0.5, ext: 1, tilt: -0.1 },
    flinch:  { hx: -15, hy: -15, sx: 12, sy: -15, kx: 19, ky: -15.5, bw: 11.4, legs: 0.72, sit: 0, reach: 0, ext: 0, tilt: 0.16 },
    scurry:  { hx: -19, hy: -14.5, sx: 17, sy: -13.5, kx: 29, ky: -18, bw: 9.7, legs: 0.92, sit: 0, reach: 0.08, ext: 0, tilt: -0.06 },
    /* a head-bonk: front end down, cheek rolled over onto what it rubs */
    bonk:    { hx: -15, hy: -22.5, sx: 13.5, sy: -13, kx: 24, ky: -15, bw: 10.1, legs: 1, sit: 0, reach: 0.4, ext: 0, tilt: 0.42 }
  };
  const PK = Object.keys(POSE.stand);
  /* tail angles stay on the back side (pi/2 .. 3pi/2) so a blend never swings the tail through the body */
  const TAIL = {
    up:     { a0: 4.33, c: 0.14, A: 0.1, w: 2.2, puff: 0 },
    qmark:  { a0: 4.66, c: 0.015, A: 0.05, w: 3.2, puff: 0.06 },
    halfUp: { a0: 3.92, c: 0.07, A: 0.06, w: 2.4, puff: 0 },
    thump:  { a0: 3.18, c: -0.04, A: 0.02, w: 1.5, puff: 0.05 },
    wrap:   { a0: 2.95, c: -0.3, A: 0.05, w: 1.4, puff: 0 },
    curl:   { a0: 2.7, c: -0.42, A: 0, w: 1, puff: 0 },
    low:    { a0: 3.4, c: 0.07, A: 0.08, w: 3, puff: 0 },
    hunt:   { a0: 3.3, c: -0.06, A: 0.2, w: 8, puff: 0 },
    puff:   { a0: 4.68, c: 0, A: 0.04, w: 9, puff: 1 },
    lash:   { a0: 2.6, c: -0.05, A: 0.55, w: 5.5, puff: 0.15 }
  };
  const ST = {
    away: ['stand', 'up'], walk: ['stand', 'up'], sit: ['sit', 'wrap'], loaf: ['loaf', 'wrap'], sleep: ['sleep', 'curl'],
    groom: ['groom', 'wrap'], stretch: ['stretch', 'up'], prejump: ['crouch', 'low'], jump: ['leap', 'low'], land: ['crouch', 'low'],
    stalk: ['crouch', 'hunt'], wiggle: ['wiggle', 'hunt'], pounce: ['leap', 'low'], hold: ['crouch', 'wrap'], bat: ['sit', 'hunt'],
    startle: ['stand', 'puff'], swat: ['sit', 'lash'],
    greetWait: ['stand', 'up'], greetNotice: ['stand', 'qmark'], greetTrot: ['stand', 'qmark'],
    greetRub: ['rub', 'qmark'], greetBlink: ['stand', 'qmark'],
    greetSnub: ['sit', 'thump'], greetGlance: ['sit', 'thump'], greetMelt: ['bow', 'qmark'],
    msgNotice: ['stand', 'up'], msgCall: ['stand', 'up'], msgDash: ['stand', 'up'],
    rainFlinch: ['flinch', 'puff'], rainScurry: ['scurry', 'low'], rainLook: ['stand', 'halfUp'],
    pickPerch: ['sit', 'qmark'], pickBonk: ['bonk', 'qmark'], pickSwat: ['sit', 'lash'],
    pickSad: ['stand', 'up'], pickCheer: ['stand', 'up'], pickCheerBonk: ['rub', 'qmark']
  };
  const FLIGHT = new Set(['jump', 'pounce']);
  const GREET_ACTIVE = new Set(['greetNotice', 'greetTrot', 'greetRub', 'greetBlink', 'greetSnub', 'greetGlance', 'greetMelt']);
  const GREET_STATES = new Set(['greetWait', 'greetNotice', 'greetTrot', 'greetRub', 'greetBlink', 'greetSnub', 'greetGlance', 'greetMelt']);
  const MSG_STATES = new Set(['msgNotice', 'msgCall', 'msgDash']);
  const RAIN_IGNORE = new Set(['away', 'prejump', 'jump', 'land', 'pounce', 'hold', 'bat', 'swat', 'startle', 'rainFlinch', 'rainScurry']);
  const BUSY = new Set([
    'away', 'prejump', 'jump', 'land', 'pounce', 'hold', 'bat', 'startle', 'swat', 'stretch',
    'greetWait', 'greetNotice', 'greetTrot', 'greetRub', 'greetBlink', 'greetSnub', 'greetGlance', 'greetMelt',
    'msgNotice', 'msgCall', 'msgDash', 'rainFlinch', 'rainScurry', 'rainLook'
  ]);
  const REST = new Set(['sit', 'loaf', 'groom']);
  /* the pet picker: PICK_ON are the states on a button, PICK_OK all it may be in while it is at the picker */
  const PICK_ON = new Set(['pickPerch', 'pickBonk', 'pickSwat']);
  const PICK_OK = new Set(['walk', 'prejump', 'jump', 'land', 'pickPerch', 'pickBonk', 'pickSwat']);
  const PICK_STATES = new Set(['pickPerch', 'pickBonk', 'pickSwat', 'pickSad', 'pickCheer', 'pickCheerBonk']);
  const PICK_TAIL = new Set(['pickPerch', 'pickBonk', 'pickSad', 'pickCheer', 'pickCheerBonk']);
  const PICK_IDS = ['cat', 'fox', 'dog', 'hedgehog', 'owl'];
  const SAY_SIT = 68;
  const SAY_STAND = 60;

  /* one swipe of the paw, in seconds: lift it high and back, strike fast along an arc to where the cursor is,
     hold there a beat with the claws out, then put the paw down again */
  const SWIPE = { up: 0.17, strike: 0.25, hit: 0.24, stay: 0.33, end: 0.56 };
  const REACH = 24;

  PC.start({
    id: 'cat',
    className: 'cat',
    voice: 'Mrrau',
    sayY: SAY_SIT,
    rainTop: 49,
    rainHalf: 38,
    width: 280,
    height: 260,
    ox: 140,
    oy: 220,
    flightStates: FLIGHT,
    moveStates: new Set(['walk', 'stalk', 'greetTrot', 'msgDash', 'rainScurry', 'pickSad', 'pickCheer']),
    offscreenStates: new Set(['msgDash', 'pickSad']),
    colors: { ink: COL.ink, lime: COL.lime, heart: COL.heart },
    setup(core) {
      const { ctx, OX, OY, FLOOR, M, cursor, set, next, trip, goAway, dropToFloor, watchSurface, launch, stepArc, onScreen, puff, disc, memory, greet, say, line, handoff, role, entry } = core;

      const isMessenger = role === 'messenger';
      const isFetched = !!(entry && entry.handoff);
      const hasCollar = !isMessenger && memory.returning && memory.fam >= 4;

      /* ---------- the cat ---------- */
      const cat = core.createPet({
        now: 0,
        hang: 0, yaw: 1, pitchY: 0, eyeX: 0, eyeY: 0, open: 1, dil: 0.3, ear: 0, twitch: 0, paw: 0, pawMode: 'groom', tt: 0,
        blinkAt: 0, blinkTo: 0, calmTo: 0, huntCool: 0, slowTo: 0, peekTo: 0, purrTo: 0, pet: 0, petMax: rnd(4.5, 8), hearted: false,
        wiggles: 0, wiggleAt: 0, batted: false,
        greetEntering: false, greetTarget: null, greetMode: null, greetMrrped: false, greetPurred: false, greetSaid: false,
        fetchTrot: false, fetchDone: false,
        msgEntering: false, msgTarget: null, msgSide: 'left', msgExitDir: -1, msgCalled: false, msgDashing: false, msgHandedOff: false,
        tailHook: 0, tailQuiver: 0, tailThump: 0, snubHead: 0, earSwivel: 0, snubDir: 1,
        rainAway: 1, rainX: 0, rainWake: false, rainWaryTo: 0, rainDuck: 0, rainDuckA: 0,
        gift: { active: false, kind: 'leaf', carried: false, x: 0, y: 0, x0: 0, y0: 0, t: 0, dur: 6.5, rot: 0, dir: 1, surf: null },
        n: { energy: rnd(0.6, 0.9), bored: 0.3, hunt: 0, love: 0.3, annoy: 0 }
      });
      if (isFetched) cat.dur = 0.35;
      const pz = { ...POSE.stand };
      const tl = { ...TAIL.up };

      function sayGreeting(key, y) {
        if (cat.greetSaid) return;
        cat.greetSaid = true;
        say(key, { y: y != null ? y : SAY_SIT });
      }

      function decide() {
        const n = cat.n;
        if (!onScreen(cat.surf)) return goAway(rnd(1, 2.5));
        if (greet.pending && !cursor.busy()) {
          const gt = greet.sight();
          if (gt) {
            greet.done();
            if (isMessenger && !cat.fetchDone) startMessenger(gt);
            else startGreeting(gt);
            return;
          }
        }
        const c = pickW([
          ['sit', 0.3 + n.energy * 0.2],
          ['loaf', 0.25 + (1 - n.energy) * 0.6],
          ['groom', 0.14],
          ['sleep', isMessenger && greet.pending ? 0 : (n.energy < 0.5 ? (1 - n.energy) * 1.4 : 0.03)],
          ['move', 0.08 + n.bored * 1.4 + (cat.surf.floor ? 0.7 : 0)]
        ]);
        if (c === 'move' && trip()) return;
        if (c === 'sleep') set('sleep', rnd(18, 36));
        else if (c === 'loaf') set('loaf', rnd(7, 15));
        else if (c === 'groom') { cat.pawMode = 'groom'; set('groom', rnd(2.5, 5)); }
        else { if (chance(0.3)) cat.dir = -cat.dir; set('sit', rnd(3.5, 8)); }
      }
      function onEnter() {
        cat.yaw = cat.dir;
        Object.assign(pz, POSE.stand);
      }
      function enterFetched(fromSide) {
        const left = fromSide === 'left', F = FLOOR.rect();
        cat.surf = FLOOR; cat.x = left ? -60 : innerWidth + 60; cat.y = cat.gy = F.y; cat.air = 0;
        cat.dir = cat.f = left ? 1 : -1;
        onEnter(left);
        const destX = left ? rnd(F.x0 + 80, innerWidth * 0.42) : rnd(innerWidth * 0.58, F.x1 - 80);
        cat.greetEntering = true;
        cat.fetchTrot = true;
        if (memory.returning && memory.fam >= 8) {
          const lastGift = memory.meta.giftAt;
          if (lastGift == null || (memory.total - lastGift >= 1 && chance(0.6))) {
            const g = cat.gift;
            g.active = true; g.carried = true; g.kind = chance(0.5) ? 'leaf' : 'plane';
            g.t = 0; g.dur = 6.5; g.dir = cat.dir; g.surf = FLOOR;
            memory.save({ giftAt: memory.total });
          }
        }
        cat.plan = [{ t: 'walk', x: destX, spd: 135 }, { t: 'do', s: 'greetWait', d: 2.6 }];
        next();
      }
      function enter() {
        if (isFetched && !cat.fetchDone) {
          cat.fetchDone = true;
          enterFetched(entry.from);
          return;
        }
        const left = chance(0.5), F = FLOOR.rect();
        cat.surf = FLOOR; cat.x = left ? -60 : innerWidth + 60; cat.y = cat.gy = F.y; cat.air = 0;
        cat.dir = cat.f = left ? 1 : -1;
        onEnter(left);
        const destX = left ? rnd(F.x0 + 60, innerWidth * 0.4) : rnd(innerWidth * 0.6, F.x1 - 60);
        if (!isMessenger && memory.returning && greet.pending) {
          cat.greetEntering = true;
          if (memory.fam >= 8) {
            const lastGift = memory.meta.giftAt;
            if (lastGift == null || (memory.total - lastGift >= 1 && chance(0.6))) {
              const g = cat.gift;
              g.active = true; g.carried = true; g.kind = chance(0.5) ? 'leaf' : 'plane';
              g.t = 0; g.dur = 6.5; g.dir = cat.dir; g.surf = FLOOR;
              memory.save({ giftAt: memory.total });
            }
          }
          cat.plan = [{ t: 'walk', x: destX, spd: 70 }, { t: 'do', s: 'greetWait', d: 2.6 }];
          next();
          return;
        }
        if (isMessenger && greet.pending) cat.msgEntering = true;
        cat.plan = [{ t: 'walk', x: destX, spd: 70 }];
        next();
      }
      function onSurfaceLost() {
        cat.n.hunt = 0;
        if (MSG_STATES.has(cat.state) || cat.msgDashing) {
          if (cat.state === 'msgNotice' || cat.state === 'msgCall') {
            if (!cat.msgCalled) { cat.msgCalled = true; say('call', { y: SAY_STAND }); }
            startMsgDash();
          }
          return true;
        }
        if (GREET_STATES.has(cat.state) || cat.greetEntering) {
          cancelGreeting();
          greet.done();
        }
        if (cat.state === 'rainFlinch' || cat.state === 'rainScurry' || cat.state === 'rainLook') {
          cat.air = 0;
          cat.rainWake = false;
          cat.plan = [];
        }
      }
      function mouthW() {
        const s = core.scale, yaw = clamp(cat.yaw, -1, 1), th = yaw * 1.12;
        const mx = 10.6 * Math.sin(th), my = 4.1 + cat.pitchY * 0.9;
        return { x: cat.x + (cat.f * pz.kx + mx) * s, y: cat.y + (pz.ky + cat.bob * 0.6 + my) * s };
      }
      function dropGift() {
        const g = cat.gift;
        if (!g.active || !g.carried) return;
        const s = core.scale, m = mouthW(), r = cat.surf.rect() || FLOOR.rect();
        const fs = cat.f >= 0 ? 1 : -1;
        g.carried = false;
        g.t = 0;
        g.dur = 6.5;
        g.x0 = m.x;
        g.y0 = m.y;
        g.x = clamp(cat.x + fs * 26 * s, r.x0 + 16, r.x1 - 16);
        g.y = cat.gy;
        g.dir = fs;
        g.rot = fs * 0.12;
        g.surf = cat.surf;
      }
      function cancelGreeting() {
        if (cat.gift.active && cat.gift.carried) dropGift();
        cat.greetEntering = false;
        cat.fetchTrot = false;
        cat.greetTarget = null;
        cat.greetMode = null;
        cat.greetMrrped = false;
        cat.greetPurred = false;
        cat.greetSaid = false;
        cat.tailThump = 0;
        cat.plan = [];
      }
      function startMessenger(target) {
        const s = core.scale, now = cat.now || performance.now();
        cursor.release();
        cancelGreeting();
        if (cat.state === 'away') {
          const F = FLOOR.rect();
          cat.surf = FLOOR; cat.x = clamp(innerWidth * 0.35, F.x0 + 80, F.x1 - 80); cat.y = cat.gy = F.y; cat.air = 0;
          cat.dir = cat.f = 1;
          onEnter(true);
        }
        const gt = target || {
          x: M.has ? M.x : innerWidth * 0.5,
          y: M.has ? M.y : Math.max(core.headerB + 40, cat.y - 160 * s),
          src: M.has ? 'cursor' : 'viewer'
        };
        greet.done();
        cat.msgEntering = false;
        cat.msgTarget = gt;
        cat.msgSide = cat.x < innerWidth * 0.5 ? 'left' : 'right';
        cat.msgExitDir = cat.msgSide === 'left' ? -1 : 1;
        cat.msgCalled = false;
        cat.msgDashing = false;
        cat.msgHandedOff = false;
        cat.vx = 0;
        cat.n.hunt = 0;
        if (gt.src !== 'viewer' && Math.abs(gt.x - cat.x) > 10 * s) {
          cat.dir = Math.sign(gt.x - cat.x);
        }
        cat.look = { x: gt.x, y: gt.y };
        cat.lookT = now;
        set('msgNotice', 0.55);
        return true;
      }
      function startMsgDash() {
        cursor.release();
        cat.msgDashing = true;
        cat.dir = cat.msgExitDir;
        cat.look = null;
        if (!cat.surf.floor) {
          const F = FLOOR.rect();
          const landX = clamp(cat.x + cat.msgExitDir * 90 * core.scale, F.x0 + 20, F.x1 - 20);
          cat.plan = [{ t: 'jump', s: FLOOR, x: landX }, { t: 'do', s: 'msgDash', d: 8 }];
          next();
          return;
        }
        cat.plan = [];
        set('msgDash', 8);
      }
      function startFetched(from) {
        const side = from === 'right' ? 'right' : from === 'left' ? 'left' : (entry && entry.from === 'right' ? 'right' : 'left');
        cursor.release();
        cancelGreeting();
        cat.msgEntering = false;
        cat.msgTarget = null;
        cat.msgCalled = false;
        cat.msgDashing = false;
        cat.msgHandedOff = false;
        cat.fetchDone = true;
        greet.pending = true;
        greet.since = 0;
        enterFetched(side);
        return true;
      }
      function startGreeting(target) {
        if (!target) return false;
        const s = core.scale, now = cat.now || performance.now();
        cat.plan = [];
        cat.greetEntering = false;
        cat.fetchTrot = false;
        cat.greetTarget = target;
        cat.greetMrrped = false;
        cat.greetPurred = false;
        cat.greetSaid = false;
        cat.tailThump = 0;
        cat.vx = 0;
        cat.n.hunt = 0;
        cat.greetMode = !memory.returning ? 'fetchHello'
          : memory.longing === 'long' ? 'long'
          : memory.tier >= 3 ? 'tier3'
          : memory.tier === 2 ? 'tier2'
          : 'tier1';
        if (target.src !== 'viewer' && Math.abs(target.x - cat.x) > 10 * s) {
          cat.dir = Math.sign(target.x - cat.x);
        }
        cat.look = { x: target.x, y: target.y };
        cat.lookT = now;
        const dur = cat.greetMode === 'fetchHello' ? 0.30 : cat.greetMode === 'tier1' ? 0.36 : cat.greetMode === 'tier2' ? 0.42 : 0.40;
        set('greetNotice', dur);
        return true;
      }
      function startGreetTrot() {
        const s = core.scale, t = cat.greetTarget, r = cat.surf.rect() || FLOOR.rect();
        const mode = cat.greetMode;
        const stopDist = mode === 'tier1' ? 140 * s : mode === 'tier3' ? 42 * s : 76 * s;
        const maxStep = mode === 'tier1' ? 56 * s : mode === 'tier3' ? 155 * s : 112 * s;
        const spd = mode === 'tier1' ? 58 : mode === 'tier3' ? 96 : 78;
        const maxDur = mode === 'tier1' ? 0.72 : mode === 'tier3' ? 1.18 : 1.08;
        let wx = cat.x;
        if (t && t.src !== 'viewer') {
          const dx = t.x - cat.x, side = Math.sign(dx) || cat.dir;
          if (Math.abs(dx) > stopDist + 10 * s) {
            const want = clamp(t.x - side * stopDist, r.x0 + 24, r.x1 - 24);
            wx = cat.x + clamp(want - cat.x, -maxStep, maxStep);
            wx = clamp(wx, r.x0 + 24, r.x1 - 24);
          }
        } else {
          const mid = clamp(innerWidth * 0.5, r.x0 + 48, r.x1 - 48);
          const stepDir = Math.abs(mid - cat.x) > 12 * s ? Math.sign(mid - cat.x) : cat.dir;
          const stepLen = mode === 'tier1' ? 36 * s : mode === 'tier3' ? 86 * s : 62 * s;
          wx = clamp(cat.x + stepDir * stepLen, r.x0 + 24, r.x1 - 24);
        }
        if (Math.abs(wx - cat.x) < 10 * s) {
          finishGreetTrot();
          return;
        }
        cat.wx = wx;
        cat.spd = spd * s;
        cat.dir = Math.sign(wx - cat.x) || cat.dir;
        set('greetTrot', maxDur);
      }
      function finishGreetTrot() {
        const s = core.scale, t = cat.greetTarget, h = headW(), now = cat.now || performance.now();
        cat.vx = 0;
        if (t && t.src !== 'viewer' && Math.abs(t.x - cat.x) > 8 * s) {
          cat.dir = Math.sign(t.x - cat.x);
        }
        if (cat.gift.active && cat.gift.carried) dropGift();
        if (cat.greetMode === 'tier1') {
          sayGreeting(line(), SAY_STAND);
          set('greetBlink', 0.58);
        } else if (cat.greetMode === 'tier3') {
          cat.purrTo = now + 2400;
          if (!cat.greetPurred) {
            cat.greetPurred = true;
            puff('p', h.x + (cat.f >= 0 ? 8 : -8) * s, h.y - 10 * s, 1.25);
            puff('h', h.x, h.y - 18 * s, 1.45);
          }
          sayGreeting(line(), SAY_STAND);
          cat.greetMrrped = false;
          set('greetRub', 1.05);
        } else {
          if (!cat.greetMrrped) {
            cat.greetMrrped = true;
            puff('mrrp', h.x + (cat.f >= 0 ? 8 : -8) * s, h.y - 12 * s, 1.15);
          }
          sayGreeting(line(), SAY_SIT);
          set('greetBlink', 1.25);
        }
      }

      function startle() {
        cat.plan = [];
        cat.hop = { x0: cat.x, dx: -cat.dir * 16 * core.scale };
        cat.n.annoy = Math.min(1, cat.n.annoy + 0.55); cat.n.hunt = 0;
        const h = headW(); puff('!', h.x, h.y - 16 * core.scale, 0.9);
        set('startle', 0.45);
      }
      function startRainLook() {
        const now = cat.now || performance.now();
        cat.vx = 0;
        cat.plan = [];
        cat.rainWaryTo = now + 3600;
        set('rainLook', rnd(0.58, 0.70));
      }
      function startRainScurry() {
        const SCALE = core.scale, F = FLOOR.rect(), r = cat.surf.rect();
        let away = cat.rainAway || 1;
        if (cat.surf.floor || !r) {
          const b = r || F, pad = 12;
          const roomA = away > 0 ? (b.x1 - pad) - cat.x : cat.x - (b.x0 + pad);
          const roomO = away > 0 ? cat.x - (b.x0 + pad) : (b.x1 - pad) - cat.x;
          if (roomA < 105 * SCALE && roomO > roomA) away = -away;
          cat.rainAway = away;
          cat.wx = clamp(cat.x + away * rnd(125, 190) * SCALE, b.x0 + pad, b.x1 - pad);
          cat.dir = Math.sign(cat.wx - cat.x) || away;
          cat.spd = 215 * SCALE;
          cat.plan = [];
          set('rainScurry', 1.4);
          return;
        }
        /* perched on a surface: scurry along it if there is room, else jump down to the floor on the away side */
        const roomA = away > 0 ? r.x1 - cat.x : cat.x - r.x0;
        if (roomA >= 100 * SCALE) {
          cat.wx = clamp(cat.x + away * rnd(115, 185) * SCALE, r.x0, r.x1);
          cat.dir = Math.sign(cat.wx - cat.x) || away;
          cat.spd = 195 * SCALE;
          cat.plan = [];
          set('rainScurry', 1.4);
          return;
        }
        const fRoomA = away > 0 ? (F.x1 - 18) - cat.x : cat.x - (F.x0 + 18);
        const fRoomO = away > 0 ? cat.x - (F.x0 + 18) : (F.x1 - 18) - cat.x;
        if (fRoomA < 100 * SCALE && fRoomO > fRoomA) away = -away;
        const landX = clamp(cat.x + away * rnd(120, 185) * SCALE, F.x0 + 18, F.x1 - 18);
        cat.rainAway = away;
        cat.j = { s: FLOOR, x1: landX };
        cat.dir = Math.sign(landX - cat.x) || away;
        cat.plan = [{ t: 'do', s: 'rainLook', d: rnd(0.58, 0.70), then: () => { cat.rainWaryTo = (cat.now || performance.now()) + 3600; } }];
        launch();
      }
      function onRain(info) {
        /* leaving or cheering up: the letters can wait; at the picker: it gives that up and minds the rain */
        if (pk.sad || pk.cheer || core.picker.leaving) return true;
        const s = cat.state;
        if (RAIN_IGNORE.has(s) || cursor.busy()) return false;
        if (pk.on) { pickEnd(); cat.plan = []; }
        if (cat.x <= 0 || cat.x >= innerWidth || cat.y <= core.headerB || cat.y >= innerHeight + 40) return false;
        /* messenger, fetched entrance, friend greeting or while speaking: light flinch only so the scene keeps working */
        if (MSG_STATES.has(s) || cat.msgEntering || cat.msgDashing || GREET_STATES.has(s) || cat.greetEntering || cat.fetchTrot || core.talking) {
          cat.rainDuck = 0.35;
          return true;
        }
        const now = cat.now || performance.now(), SCALE = core.scale;
        const away = info && info.away ? Math.sign(info.away) : (cat.dir || 1);
        cat.rainAway = away;
        cat.rainX = info && Number.isFinite(info.x) ? info.x : cat.x;
        cat.plan = [];
        cat.n.hunt = 0;
        cat.n.annoy = Math.min(1, cat.n.annoy + 0.25);
        if (s === 'sleep') {
          const r = cat.surf.rect() || FLOOR.rect();
          const hopX = clamp(cat.x + away * 10 * SCALE, r.x0, r.x1);
          cat.hop = { x0: cat.x, dx: hopX - cat.x };
          cat.rainWake = true;
          const h = headW(); puff('!', h.x, h.y - 16 * SCALE, 0.8);
          set('rainFlinch', 0.27);
          return true;
        }
        if (now < cat.rainWaryTo || s === 'rainLook') {
          cat.rainWake = false;
          cat.rainDuck = 0.14;
          startRainScurry();
          return true;
        }
        cat.rainWake = false;
        set('rainFlinch', 0.24);
        return true;
      }
      function rainHit(dx = 0) {
        const x = cat.x + dx;
        let away = cat.x >= x ? 1 : -1;
        const room = away > 0 ? innerWidth - cat.x : cat.x;
        if (room < 140 * core.scale) away = -away;
        return onRain({ x, eta: 0.45, away, ch: 'A' });
      }
      function swat() {
        cat.plan = []; cat.pawMode = 'swat'; cat.batted = false; cat.pet = 0; cat.petMax = rnd(4.5, 8) + cat.n.love * 3;
        if (M.has) cat.dir = Math.sign(M.x - cat.x) || cat.dir;
        aimAt(cursor.pos());
        cat.n.annoy = 1;
        set('swat', SWIPE.end);
      }
      /* where the paw should land, in the cat's own units (forward, up is negative), kept within a foreleg's reach */
      function aimAt(t) {
        const fs = cat.f >= 0 ? 1 : -1;
        const ax = t ? (t.x - cat.x) * fs / core.scale : pz.sx + 26, ay = t ? (t.y - cat.y) / core.scale : -8;
        let x = clamp(ax, pz.sx + 12, pz.sx + 30), y = clamp(ay, -34, -3);
        /* no longer than the foreleg really is, measured from the shoulder */
        const dx = x - pz.sx, dy = y - pz.sy, d = Math.hypot(dx, dy), L = 31;
        if (d > L) { x = pz.sx + dx * L / d; y = pz.sy + dy * L / d; }
        if (!cat.aim) cat.aim = { x: 0, y: 0 };
        cat.aim.x = x; cat.aim.y = y;
      }
      /* a bat is a swipe from paw's reach: walk up to the cursor first, then turn to it and swipe */
      function aimBat() {
        const t = cursor.pos();
        cat.pawMode = 'swat'; cat.batted = false;
        if (t) cat.dir = Math.sign(t.x - cat.x) || cat.dir;
        aimAt(t);
      }
      function playBat() {
        const t = cursor.pos(), r = cat.surf.rect();
        cat.plan = []; cat.n.hunt = 0;
        cat.huntCool = performance.now() + rnd(2600, 4800);
        if (!t || !r) return set('sit', 2);
        const side = Math.sign(t.x - cat.x) || cat.dir, spot = clamp(t.x - side * REACH * core.scale, r.x0, r.x1);
        if (Math.abs(spot - cat.x) > 10 * core.scale) {
          cat.plan = [{ t: 'walk', x: spot, spd: 80 }, { t: 'do', s: 'bat', d: SWIPE.end, then: aimBat }];
          next();
          return;
        }
        aimBat();
        set('bat', SWIPE.end);
      }
      /* the swiping paw really reaches the cursor */
      function inReach(t) {
        const fs = cat.f >= 0 ? 1 : -1, dx = (t.x - cat.x) * fs;
        return dx > 0 && dx < (REACH + 22) * core.scale && t.y > cat.y - 70 * core.scale && t.y < cat.y + 30;
      }
      function stalk() { cat.plan = []; cat.lock = 0; set('stalk'); }
      function pounce() {
        const r = cat.surf.rect(), t = cursor.pos();
        if (!r || !t) return set('sit', 2);
        const x0 = cat.x, ty = t.y;
        const x1 = clamp(lerp(x0, t.x, 1.08), r.x0, r.x1);
        const A = clamp(cat.gy - ty + 18, 34, 240);
        cat.j = { s: cat.surf, x0, y0: cat.y, x1, A, T: 0.42 + A / 900, u: 0, caught: false, mode: 'hold' };
        cat.dir = Math.sign(x1 - x0) || cat.dir;
        set('pounce');
      }
      function holdPos() {
        const fs = cat.f >= 0 ? 1 : -1;
        return { x: cat.x + fs * core.scale * (pz.sx + 18), y: cat.y - 3 * core.scale };
      }
      function headW() { return { x: cat.x + cat.f * core.scale * pz.kx, y: cat.y + core.scale * pz.ky }; }
      function pawW() { const fs = cat.f >= 0 ? 1 : -1; return { x: cat.x + fs * core.scale * (pz.sx + 20), y: cat.y + core.scale * (pz.sy + 8) }; }
      function hit(x, y, pad = 6) {
        const fs = cat.f >= 0 ? 1 : -1, s = core.scale;
        const a = cat.x + fs * s * (pz.hx - pz.bw - 3), b = cat.x + fs * s * (pz.kx + 12);
        return x >= Math.min(a, b) - pad && x <= Math.max(a, b) + pad && y >= cat.y + s * (Math.min(pz.ky, pz.sy) - 14) - pad && y <= cat.y + 4;
      }

      /* ---------- the pet picker in the hero's corner: a cat puts itself forward, in a cat's way ----------
         when the picker opens and it is calm, it leaps up onto its own button (Cat) and sits there, a little
         sunk into it. The mouse on its button gets a head-bonk, a purred mrrp and a slow nod with a slow blink.
         The mouse resting on another pet's button: it hops onto that button's near edge, sits up and swats at
         the icon (or the mouse on it) in quick bursts of two or three, tail lashing, pupils wide, and between
         bursts shakes its head no at the mouse; it may catch one click there with a flurry of swats (mine).
         Its eyes stay on the mouse the whole time. Another pet chosen: it walks off with its tail up and never looks
         back, one flick of the tail at the end. Chosen again on the way out: it trots back and bonks, mrrp!
         Each button is a surface of its own: rect() is a cached box, read from the picker every 200 ms (or on
         a scroll), and sinks into the button while the cat sits on it */
      const MINE = core.picker.mine;
      const pk = {
        on: false, want: false, wasOpen: false, force: false, openAt: 0, goBy: 0, held: false, guarded: false,
        arrived: false, at: null, hv: null, hvAt: 0, steady: null, hopAt: 0, bonkAt: 0, bonked: false, outFor: 0,
        settled: false, caughtEp: false, caughtAt: -1e9, caught: false, said: false, liveAt: 0,
        side: 1, burst: 0, swT: 0, swSpd: 1.5, pause: 0, pauseE: 0, flurry: false, flickTo: 0,
        refAt: 0, reAt: 0, sy: 0, b0: 0,
        panel: { l: 0, t: 0, r: 0, b: 0, ok: false },
        surfs: {}, sad: null, cheer: false, cheerDir: 1, cheerPuffed: false
      };
      const pkLook = { x: 0, y: 0 }, pkAim = { x: 0, y: 0 };
      /* the bench (?debug=pet): pretend the picker is open with the mouse on this button */
      let pkSim = null;
      for (let i = 0; i < PICK_IDS.length; i++) {
        const R = { x0: 0, x1: 0, y: 0 };
        pk.surfs[PICK_IDS[i]] = { pick: PICK_IDS[i], el: null, top: 0, h: 0, cx: 0, sink: 0, ok: false, R, rect() { return this.ok ? R : null; } };
      }
      const pOpen = () => (pkSim ? !core.picker.leaving : core.picker.open);
      const pHover = () => (pkSim ? pkSim.hover : core.picker.hover);
      function setSurf(S, l, t, r, b) {
        S.top = t; S.h = b - t; S.cx = (l + r) / 2;
        S.R.x0 = l + 10; S.R.x1 = Math.max(l + 10, r - 10); S.R.y = t + S.sink;
        S.ok = true;
      }
      function pickRefresh(now) {
        pk.refAt = now + 200;
        pk.sy = scrollY;
        const P = pk.panel, pr = core.picker.panelRect();
        if (pr && pr.width > 0) {
          P.l = pr.left; P.t = pr.top; P.r = pr.right; P.b = pr.bottom; P.ok = true;
          for (let i = 0; i < PICK_IDS.length; i++) {
            const id = PICK_IDS[i], S = pk.surfs[id], b = core.picker.rect(id);
            if (!b || !b.width) { S.ok = false; continue; }
            if (!S.el || S.el === document.body || !S.el.isConnected) S.el = document.querySelector(`[data-pick="${id}"]`) || document.body;
            setSurf(S, b.left, b.top, b.right, b.bottom);
          }
          return;
        }
        if (!pkSim) {
          P.ok = false;
          for (let i = 0; i < PICK_IDS.length; i++) pk.surfs[PICK_IDS[i]].ok = false;
          return;
        }
        /* no picker on this page: a pretend one where the real one would sit, buttons 72 px wide, tops 100 px up */
        const W = innerWidth, H = innerHeight, bt = H - 104, rr = W - 48, l0 = rr - PICK_IDS.length * 80 + 8;
        P.l = l0 - 16; P.r = rr + 16; P.t = bt - 33; P.b = bt + 100; P.ok = true;
        for (let i = 0; i < PICK_IDS.length; i++) {
          const S = pk.surfs[PICK_IDS[i]];
          S.el = document.body;
          setSurf(S, l0 + i * 80, bt, l0 + i * 80 + 72, bt + 60);
        }
      }
      /* the buttons follow the page, and the one it sits on gives a little under it */
      function pickSurfTick(dt, now) {
        if (pk.reAt && now > pk.reAt) { pk.reAt = 0; pk.refAt = 0; }
        if (now > pk.refAt || scrollY !== pk.sy) pickRefresh(now);
        const s = cat.state;
        for (let i = 0; i < PICK_IDS.length; i++) {
          const S = pk.surfs[PICK_IDS[i]];
          let want = 0;
          if (pk.on && cat.surf === S) want = s === 'pickSwat' ? S.h * 0.55 : s === 'pickPerch' || s === 'pickBonk' ? S.h * 0.2 : 0;
          S.sink = damp(S.sink, want, 7, dt);
          if (S.sink < 0.05 && want === 0) S.sink = 0;
          S.R.y = S.top + S.sink;
        }
      }
      function pickHold(on, now) {
        if (on === pk.held) return;
        pk.held = on;
        core.picker.hold(on);
        /* the panel opens out whole over about 260 ms: read the buttons again once it has */
        if (on) pk.reAt = now + 320;
      }
      /* fair play: only the button it is sitting on, one click per sit-down, not again within 6 s */
      function pickGuard(id) {
        const t = performance.now();
        if (!pk.on || cat.state !== 'pickSwat' || !pk.settled || id !== pk.at || id === MINE || pk.caughtEp) return false;
        if (t - pk.caughtAt < 6000 || t - pk.liveAt > 400 || core.picker.leaving) return false;
        pk.caughtEp = true; pk.caughtAt = t; pk.caught = true;
        return true;
      }
      function guardOn() { if (!pk.guarded) { pk.guarded = true; core.picker.guard(pickGuard); } }
      function guardOff() { if (pk.guarded) { pk.guarded = false; core.picker.guard(null); } }
      function pickEnd() {
        if (!pk.on) return;
        pk.on = false; pk.want = false; pk.force = false; pk.arrived = false; pk.at = null; pk.caught = false;
        /* let go for sure, even if a pause made it forget it was holding (extra calls are harmless) */
        pk.held = false; pk.guarded = false;
        core.picker.hold(false);
        core.picker.guard(null);
      }
      function pickDown() {
        const F = FLOOR.rect(), s = core.scale;
        cat.dir = -1;
        cat.plan = [{ t: 'jump', s: FLOOR, x: clamp(cat.x - 50 * s, F.x0 + 20, F.x1 - 20) }];
      }
      /* done at the picker: down off the panel and back to its own life */
      function pickLeave() {
        const st = cat.state, toPick = !!(cat.j && cat.j.s && cat.j.s.pick);
        pickEnd();
        if (FLIGHT.has(st)) { if (toPick) pickDown(); else cat.plan = []; return; }
        if (cat.surf.pick) { pickDown(); next(); return; }
        cat.plan = []; cat.vx = 0;
        set('sit', rnd(2, 3.5));
      }
      function pickGiveUp() {
        pickEnd();
        cat.plan = []; cat.vx = 0;
        if (pk.panel.ok) { cat.look = { x: (pk.panel.l + pk.panel.r) / 2, y: pk.panel.t }; cat.lookT = cat.now; }
        set('sit', rnd(2.5, 4));
      }
      function pickMaybeStart(now) {
        if (isMessenger || core.picker.leaving) return;
        if (!pOpen()) { pk.wasOpen = false; pk.want = false; pk.force = false; return; }
        if (!pk.wasOpen) { pk.wasOpen = true; pk.want = true; pk.openAt = now; }
        if (!pk.want || now - pk.openAt < 450) return;
        const s = cat.state;
        const calm = pk.force
          ? s !== 'away' && !FLIGHT.has(s) && s !== 'prejump' && !MSG_STATES.has(s) && !cat.msgDashing
          : (REST.has(s) || s === 'walk' || (s === 'sleep' && cat.st < 5)) && !cat.greetEntering && !cat.fetchTrot && !cat.msgEntering && !cat.msgDashing
            && !cursor.busy() && !(cat.gift.active && cat.gift.carried) && cat.n.hunt < 0.5 && cat.n.annoy < 0.6 && !core.talking;
        if (!calm || cat.x < 20 || cat.x > innerWidth - 20 || !onScreen(cat.surf)) return;
        pickStart(now);
      }
      function pickStart(now) {
        pickRefresh(now);
        const own = pk.surfs[MINE], P = pk.panel, s = core.scale, F = FLOOR.rect();
        if (!own.ok || !P.ok || P.t < core.headerB + 30 || P.b > innerHeight + 8) { pk.want = false; return false; }
        let steps;
        if (cat.surf === own) steps = [];
        else if (cat.surf.pick) steps = [{ t: 'jump', s: own, x: own.cx }];
        else if (cat.surf.floor && F.y - own.top < 240 * s) {
          /* a short run-up from the side it comes from, then up in one leap */
          const side = cat.x < own.cx ? -1 : 1, off = 62 * s;
          const lx = Math.abs(cat.x - own.cx) < off ? cat.x : clamp(own.cx + side * off, F.x0 + 10, F.x1 - 10);
          steps = [{ t: 'walk', x: lx, spd: clamp(Math.abs(lx - cat.x) / 2.3 / s, 70, 210) }, { t: 'jump', s: own, x: own.cx }];
        } else {
          steps = core.route(own, own.cx, 120);
          if (!steps) { pk.want = false; return false; }
        }
        if (GREET_STATES.has(cat.state) || cat.greetEntering) cancelGreeting();
        steps.push({ t: 'do', s: 'pickPerch', d: 0 });
        pk.on = true; pk.want = false; pk.force = false; pk.arrived = false; pk.at = null;
        pk.goBy = now + 3900; pk.hv = null; pk.hvAt = now; pk.steady = null; pk.outFor = 0; pk.hopAt = 0; pk.bonkAt = 0;
        pk.caughtEp = false; pk.settled = false; pk.said = false; pk.caught = false;
        cat.n.hunt = 0; cat.wiggles = 0;
        cat.plan = steps;
        next();
        return true;
      }
      function startBonk() { pk.bonked = false; set('pickBonk', 2.3); }
      /* where it stands on a button: the middle of its own; on a rival's, the near edge, so the paw reaches the icon */
      function spotX(S) { return S.pick === MINE ? S.cx : S.cx - pk.side * 24 * core.scale; }
      function startSwat() {
        pk.side = Math.sign(cat.surf.cx - cat.x) || pk.side || 1;
        pk.burst = 0; pk.swT = 0; pk.pause = 0.35; pk.pauseE = 0; pk.flurry = false;
        cat.pawMode = 'swat';
        cat.dir = pk.side;
        set('pickSwat', 0);
      }
      /* the paw goes for the mouse if it is on the button, else for the button's icon */
      function pickAim() {
        const S = cat.surf, cp = cursor.pos();
        if (cp && S.pick && Math.abs(cp.x - S.cx) < 36 && cp.y > S.top && cp.y < S.top + S.h) { pkAim.x = cp.x; pkAim.y = cp.y; }
        else { pkAim.x = S.cx; pkAim.y = S.top + S.h * 0.37; }
        return pkAim;
      }
      /* where the mouse is, as a head turn and tilt (no allocations: two numbers) */
      let gYaw = 0, gPitch = 0;
      function mouseGaze() {
        const sc = core.scale, L = cat.look, hx = cat.x + cat.f * sc * pz.kx, hy = cat.y + sc * pz.ky;
        const dx = L ? L.x - hx : cat.dir * 90, dy = L ? L.y - hy : 0;
        gYaw = clamp(dx / 90, -1, 1);
        gPitch = clamp(Math.atan2(dy, Math.hypot(dx, 95)), -0.58, 0.45);
      }
      function pickHop(id, now) {
        guardOff();
        const T = pk.surfs[id];
        pk.side = Math.sign(T.cx - cat.x) || pk.side;
        cat.j = { s: T, x1: spotX(T) };
        cat.dir = Math.sign(cat.j.x1 - cat.x) || cat.dir;
        cat.plan = [{ t: 'do', s: 'pickPerch', d: 0 }];
        pk.hopAt = now;
        set('prejump');
      }
      /* runs first in think(); true means this frame is the picker's and the rest of think() is skipped */
      function pickThink(dt, now) {
        const real = performance.now();
        /* back from a pause (effects off, tab hidden): the picker may have let go of its hold and guard meanwhile,
           so the cat forgets it had them; its own logic below holds and guards again, or ends if it closed */
        if (real - pk.liveAt > 300 && pk.liveAt) { pk.held = false; pk.guarded = false; }
        pk.liveAt = real;
        if (pk.sad) { sadThink(dt, now); return true; }
        if (pk.cheer) { cheerThink(dt, now); return true; }
        if (core.picker.leaving) return true;
        if (pk.on || cat.surf.pick) pickSurfTick(dt, now);
        if (!pk.on) {
          /* left on a button with nothing to do there (a scene that cut in, a cheer on a button): down it goes */
          const st = cat.state;
          if (cat.surf.pick && st !== 'away' && st !== 'prejump' && st !== 'land' && !FLIGHT.has(st)) { pickDown(); next(); return false; }
          if (PICK_ON.has(st)) set('sit', 1.5);
          pickMaybeStart(now);
          return false;
        }
        const s = cat.state, P = pk.panel, SCALE = core.scale;
        if (!PICK_OK.has(s)) { pickEnd(); return false; }
        if (!pOpen() || !P.ok || (!pk.arrived && (P.t < core.headerB + 30 || P.b > innerHeight + 8))) { pickLeave(); return false; }
        /* the mouse wandered off the panel for a while, or the page scrolled it away: done here */
        const out = M.has && (M.x < P.l - 40 || M.x > P.r + 40 || M.y < P.t - 60 || M.y > P.b + 40);
        pk.outFor = out ? pk.outFor + dt : 0;
        if (pk.outFor > 2) { pickLeave(); return false; }
        if (pk.arrived && Math.abs(P.b - pk.b0) > 30) {
          /* the page scrolled the picker away under it: it drops straight down to the floor, no wind-up */
          pickEnd();
          if (cat.surf.pick && !FLIGHT.has(s)) { pickDown(); cat.j = { s: FLOOR, x1: cat.plan[0].x }; cat.plan = []; launch(); }
          return false;
        }
        const hv = pHover();
        if (hv !== pk.hv) { pk.hv = hv; pk.hvAt = now; }
        if (now - pk.hvAt > 350) pk.steady = pk.hv;
        if (s === 'prejump' && cat.j && cat.j.s.pick) cat.j.x1 = spotX(cat.j.s);
        if (pk.arrived && !pk.held) pickHold(true, now);
        if (!PICK_ON.has(s)) {
          if (!pk.arrived) {
            /* on its way: once close it holds the picker open, and it gives up if it cannot get there in time */
            if (!pk.held && Math.abs(cat.x - pk.surfs[MINE].cx) < 300 * SCALE) pickHold(true, now);
            if (s === 'walk' && now > pk.goBy) { pickGiveUp(); return false; }
          }
          /* walking, or jumping between buttons: the usual code below moves it */
          return false;
        }
        pickState(dt, now);
        return true;
      }
      function pickState(dt, now) {
        const s = cat.state, S = cat.surf, SCALE = core.scale;
        cat.vx = 0;
        if (!S.pick) { pickEnd(); set('sit', 1.5); return; }
        const cp = cursor.pos();
        if (cp) { pkLook.x = cp.x; pkLook.y = cp.y; cat.look = pkLook; cat.lookT = now; }
        if (pk.at !== S.pick) {
          /* just landed on a button */
          pk.at = S.pick; pk.hopAt = now; pk.settled = false; pk.caughtEp = false; pk.said = false;
          if (!pk.arrived) { pk.arrived = true; pk.b0 = pk.panel.b; pickHold(true, now); }
          if (cp && Math.abs(cp.x - cat.x) > 12 * SCALE) cat.dir = Math.sign(cp.x - cat.x);
          if (pk.at === MINE) startBonk();
          else startSwat();
          return;
        }
        const target = pk.steady, T = target && pk.surfs[target];
        if (T && T.ok && target !== pk.at && !pk.flurry && now - pk.hopAt > 700) { pickHop(target, now); return; }
        /* no button under the mouse for a while: back to its own */
        if (pk.at !== MINE && pk.hv === null && now - pk.hvAt > 1400 && !pk.flurry && now - pk.hopAt > 700 && pk.surfs[MINE].ok) { pickHop(MINE, now); return; }
        const h = headW();
        switch (s) {
          case 'pickPerch':
            if (pk.at !== MINE) { startSwat(); break; }
            if (target === MINE && now > pk.bonkAt) startBonk();
            break;
          case 'pickBonk':
            if (cat.st > 0.3 && !pk.bonked) {
              pk.bonked = true;
              cat.purrTo = now + 1900;
              puff('mrrp', h.x + (cat.f >= 0 ? 8 : -8) * SCALE, h.y - 12 * SCALE, 1.15);
            }
            if (cat.st > cat.dur) { pk.bonkAt = now + 1400; set('pickPerch', 0); }
            break;
          case 'pickSwat': {
            if (pk.at === MINE) { set('pickPerch', 0); break; }
            cat.dir = pk.side;
            if (!pk.settled && cat.st > 0.35) pk.settled = true;
            if (pk.caught) {
              /* the click it was swatting at: a flurry of fast swats and an ear flick, mine */
              pk.caught = false;
              guardOff();
              cat.twitch = 1; pk.flickTo = now + 260;
              pk.said = true;
              puff('mine', h.x + (cat.f >= 0 ? 6 : -6) * SCALE, h.y - 14 * SCALE, 1.3);
              pk.burst = 4; pk.swT = 0; pk.swSpd = 2.3; pk.flurry = true;
            }
            if (pk.burst > 0) {
              /* one swipe at a time on the paw's own clock (SWIPE), faster than a play swat */
              pk.swT += dt;
              if (pk.swT * pk.swSpd >= SWIPE.end) {
                pk.swT = 0;
                if (--pk.burst === 0) { pk.flurry = false; pk.pause = rnd(0.8, 1.1); pk.pauseE = 0; }
              }
            } else {
              /* between bursts: a no at the mouse (drawn in animate), and one hmph per button unless it said mine */
              pk.pauseE += dt;
              if (pk.pause > 0.6 && pk.pauseE > 0.5 && !pk.said) { pk.said = true; puff('hmph', h.x, h.y - 14 * SCALE, 1.2); }
              if (pk.pauseE >= pk.pause && pk.settled) { pk.burst = chance(0.5) ? 2 : 3; pk.swT = 0; pk.swSpd = 1.5; }
            }
            if (pk.settled && !pk.caughtEp && performance.now() - pk.caughtAt > 6000) guardOn();
            break;
          }
        }
      }
      /* another pet chosen: tail up, it walks off by the nearer side and does not look back */
      function sadLeave(nextId) {
        const s = cat.state, SCALE = core.scale;
        if (isMessenger || s === 'away' || cat.x < -30 || cat.x > innerWidth + 30 || MSG_STATES.has(s) || cat.msgDashing) { pickEnd(); return 0; }
        pickEnd();
        pk.cheer = false;
        if (cursor.busy()) cursor.release();
        if (GREET_STATES.has(s) || cat.greetEntering || cat.fetchTrot || (cat.gift.active && cat.gift.carried)) cancelGreeting();
        cat.plan = []; cat.n.hunt = 0; cat.wiggles = 0; cat.air = 0; cat.look = null; cat.purrTo = 0; cat.slowTo = 0; cat.pet = 0;
        if (s === 'pounce' && cat.j) { cat.j.caught = false; cat.state = 'jump'; }
        const flying = FLIGHT.has(cat.state), landsOn = flying ? cat.j.s : cat.surf;
        const exit = cat.x < innerWidth / 2 ? -1 : 1;
        let prep = 0.25;
        if (flying) prep += (1 - cat.j.u) * cat.j.T + 0.1;
        if (!landsOn.floor) prep += 0.84;
        const x0 = !landsOn.floor ? cat.x + exit * 70 * SCALE : flying ? cat.j.x1 : cat.x;
        const dist = Math.max(0, exit < 0 ? x0 + 50 * SCALE : innerWidth + 50 * SCALE - x0);
        const dur = clamp(prep + dist / 170, 1.6, 2.8);
        const spd = clamp(dist / Math.max(0.5, dur - prep), 80 * SCALE, 270 * SCALE);
        pk.sad = { exit, t: 0, dur, spd, next: nextId };
        cat.dir = exit;
        if (!flying) sadWalk();
        return dur;
      }
      function sadWalk() {
        const S = pk.sad, F = FLOOR.rect();
        cat.dir = S.exit;
        if (!cat.surf.floor) {
          cat.j = { s: FLOOR, x1: clamp(cat.x + S.exit * 70 * core.scale, F.x0 + 10, F.x1 - 10) };
          set('prejump');
          return;
        }
        set('pickSad', 9);
      }
      function sadThink(dt) {
        const S = pk.sad, s = cat.state;
        S.t += dt;
        cat.look = null;
        if (s === 'away') { /* switched off meanwhile: nothing to walk */ }
        else if (s === 'jump' || s === 'pounce') flight(dt);
        else if (s === 'prejump') {
          if (cat.st > 0.12) { launch(); if (cat.state === 'jump') cat.j.T = Math.min(cat.j.T, 0.62); }
        } else if (s === 'land') { if (cat.st > 0.1) sadWalk(); }
        else if (s === 'pickSad') {
          cat.dir = S.exit;
          const ready = Math.max(0.3, cat.f * cat.dir) * clamp((pz.legs - 0.55) * 2.5, 0.25, 1) * clamp(1 - pz.sit * 3, 0.25, 1);
          cat.vx = damp(cat.vx, cat.dir * S.spd * ready, 6, dt);
          cat.x += cat.vx * dt;
        } else sadWalk();
        /* nobody took it away (the bench): it is just gone for a while, and comes back in like after any walk off */
        if (S.t > S.dur + 0.8) { pk.sad = null; cat.vx = 0; goAway(rnd(1.5, 3)); }
      }
      /* picked again on its way out: back it trots, tail up, and bonks */
      function cheer() {
        const S = pk.sad;
        if (!S) return;
        pk.sad = null;
        pk.cheer = true; pk.cheerPuffed = false; pk.cheerDir = -S.exit;
        cat.look = null;
        if (!FLIGHT.has(cat.state) && cat.state !== 'land') cheerTrot();
      }
      function cheerTrot() {
        if (!cat.surf.floor) { set('pickCheerBonk', 1.1); return; }
        const F = FLOOR.rect(), s = core.scale;
        cat.dir = pk.cheerDir;
        cat.wx = clamp(cat.x + pk.cheerDir * 110 * s, F.x0 + 60, F.x1 - 60);
        if (Math.abs(cat.wx - cat.x) < 10 * s) { set('pickCheerBonk', 1.1); return; }
        cat.spd = 175 * s;
        set('pickCheer', 1.6);
      }
      function cheerThink(dt, now) {
        const s = cat.state, SCALE = core.scale;
        if (s === 'away') { pk.cheer = false; return; }
        if (s === 'jump' || s === 'pounce') { flight(dt); return; }
        if (s === 'land') { if (cat.st > 0.12) cheerTrot(); return; }
        if (s === 'pickCheer') {
          const d = cat.wx - cat.x;
          if (Math.abs(d) < 4 * SCALE || cat.st > cat.dur) { cat.vx = 0; cat.dir = pk.cheerDir; set('pickCheerBonk', 1.1); return; }
          cat.dir = Math.sign(d);
          const ready = Math.max(0, cat.f * cat.dir) * clamp((pz.legs - 0.72) * 3.5, 0, 1) * clamp(1 - pz.sit * 3.5, 0, 1);
          cat.vx = damp(cat.vx, cat.dir * Math.min(cat.spd, Math.abs(d) * 3.4 + 14) * ready, 7.5, dt);
          cat.x += cat.vx * dt;
          if (Math.sign(cat.wx - cat.x) !== Math.sign(d)) cat.x = cat.wx;
          return;
        }
        if (s === 'pickCheerBonk') {
          cat.vx = 0;
          if (cat.st > 0.3 && !pk.cheerPuffed) {
            pk.cheerPuffed = true;
            const h = headW();
            puff('mrrp!', h.x + (cat.f >= 0 ? 8 : -8) * SCALE, h.y - 12 * SCALE, 1.2);
            puff('h', h.x, h.y - 20 * SCALE, 1.45);
            cat.purrTo = now + 1800;
          }
          /* back to its own life; if the picker is still open it may come over to it again */
          if (cat.st > cat.dur) { pk.cheer = false; pk.wasOpen = false; cat.slowTo = now + 1800; set('sit', rnd(3, 5)); }
          return;
        }
        cheerTrot();
      }

      /* ---------- the brain: needs, senses, habits ---------- */
      function think(dt, now) {
        cat.now = now;
        const n = cat.n, s = cat.state, asleep = s === 'sleep', busy = BUSY.has(s) || pk.on || PICK_STATES.has(s), msgBusy = MSG_STATES.has(s) || cat.msgDashing, SCALE = core.scale;
        cat.st += dt;
        n.energy = clamp(n.energy + dt * (asleep ? 0.04 : s === 'walk' ? -0.01 : -0.0035), 0, 1);
        if (REST.has(s) || asleep) n.bored = clamp(n.bored + dt * 0.018, 0, 1);
        n.annoy = Math.max(0, n.annoy - dt * 0.12);
        if (cat.rainDuck > 0) cat.rainDuck = Math.max(0, cat.rainDuck - dt);
        if (cat.fetchTrot && s !== 'walk') cat.fetchTrot = false;
        if (cat.msgEntering && s !== 'walk') cat.msgEntering = false;

        if (cat.gift.active && !cat.gift.carried) {
          cat.gift.t += dt;
          if (cat.gift.t >= cat.gift.dur || (cat.gift.surf && cat.surf !== cat.gift.surf)) cat.gift.active = false;
        }
        /* the pet picker comes first: on it, leaving sad, or cheering up, nothing else of its life runs */
        if (pickThink(dt, now)) return;

        if (GREET_STATES.has(s)) {
          if (cursor.busy() || !onScreen(cat.surf)) {
            cancelGreeting();
            greet.done();
            set('sit', rnd(2, 3.5));
            return;
          }
        }

        /* eyes: watch the active cursor (including after batting it across the page!) */
        const h = headW(), cp = cursor.pos();
        const dm = cp ? Math.hypot(cp.x - h.x, cp.y - h.y) : 1e9;
        const playing = s === 'stalk' || s === 'wiggle' || s === 'bat' || s === 'hold';
        /* while its words are up it looks at the visitor (the messenger's call looks off-page instead) */
        const talking = core.talking && !msgBusy && !asleep;
        if (!asleep && (!GREET_STATES.has(s) || talking) && !msgBusy && cp && (talking || playing || cursor.busy() || (dm < 480 && M.spd < 1400))) { cat.look = { x: cp.x, y: cp.y }; cat.lookT = now; }
        else if (cat.look && !GREET_ACTIVE.has(s) && !msgBusy && now - cat.lookT > 1400) cat.look = null;

        /* mid-stride notice during returning/fetched/messenger entrance walk, or settled poll once on screen */
        if (greet.pending && !asleep && !busy && !FLIGHT.has(s) && s !== 'away' && !cursor.busy()) {
          if (cat.greetEntering && s !== 'walk') cat.greetEntering = false;
          const readySight = (isMessenger && !cat.fetchDone)
            ? (!cat.msgEntering || (cat.st > 0.6 && cat.x > 75 && cat.x < innerWidth - 75))
            : (!cat.greetEntering || (cat.st > 0.35 && cat.x > 70 && cat.x < innerWidth - 70));
          if (readySight) {
            const gt = greet.sight();
            if (gt) {
              greet.done();
              if (isMessenger && !cat.fetchDone) startMessenger(gt);
              else startGreeting(gt);
              return;
            }
          }
        }

        /* stroking: slow over the body is nice, fast across it is not */
        const on = M.has && !cursor.busy() && !msgBusy && hit(M.x, M.y);
        if (on && M.spd > 12 && M.spd < 750 && (!busy || s === 'stretch')) {
          cat.pet += dt; cat.purrTo = now + 700; n.love = Math.min(1, n.love + dt * 0.05);
          if (asleep && cat.pet > 0.5) set('loaf', rnd(5, 9));
          if (cat.pet > 2 && !cat.hearted) { cat.hearted = true; puff('h', h.x, h.y - 14 * SCALE, 1.4); }
          if (cat.pet > cat.petMax && !asleep) {
            if (isMessenger) cat.pet = 0;
            else { swat(); return; }
          }
        } else {
          cat.pet = Math.max(0, cat.pet - dt * 0.4);
          if (cat.pet === 0) cat.hearted = false;
        }
        if (on && M.spd > 1100 && !busy && !asleep && now > cat.calmTo) { cat.calmTo = now + 4000; startle(); return; }
        if (asleep && M.has && dm < 110 && M.spd > 700 && now > cat.peekTo) { cat.peekTo = now + 900; cat.twitch = 0.7; }

        /* playful hunting: wiggling the mouse near the cat a few times starts play immediately */
        if (cat.wiggles > 0 && now - cat.wiggleAt > 1500) cat.wiggles = 0;
        const band = !isMessenger && !msgBusy && M.has && !on && M.y > cat.y - 280 * SCALE && M.y < cat.y + 40 && Math.abs(M.x - cat.x) < 420;
        if (!isMessenger && !msgBusy && !asleep && !busy && cat.wiggles >= 3 && now > cat.huntCool && cat.pet === 0 && n.annoy < 0.4) {
          cat.wiggles = 0; n.hunt = 1;
          const closeBat = Math.abs(M.x - cat.x) < 220 * SCALE && M.y > cat.y - 120 * SCALE && M.y < cat.y + 35;
          if (closeBat && chance(0.5)) { playBat(); return; }
          puff('!', h.x, h.y - 16 * SCALE, 0.7);
          stalk(); return;
        }
        if (!isMessenger && !msgBusy && !asleep && !busy && band && M.spd > 40 && M.spd < 380 && s !== 'stalk' && s !== 'wiggle') n.hunt = Math.min(1, n.hunt + dt * 0.34 * (1 - Math.abs(M.x - cat.x) / 840));
        else if (s !== 'stalk' && s !== 'wiggle') n.hunt = Math.max(0, n.hunt - dt * 0.12);
        if (!isMessenger && !msgBusy && !pk.on && n.hunt > 0.75 && now > cat.huntCool && n.energy > 0.25 && (REST.has(s) || s === 'walk') && cat.pet === 0 && n.annoy < 0.3) { stalk(); return; }

        if (now > cat.checkAt) { cat.checkAt = now + 350; if (!pk.on) watchSurface(); }
        if (chance(dt * (asleep || s === 'loaf' ? 0.18 : 0.06))) cat.twitch = rnd(0.4, 0.8);

        switch (cat.state) {
          case 'away':
            if (cat.st > cat.dur) enter();
            break;
          case 'walk': {
            const d = cat.wx - cat.x;
            if (Math.abs(d) < 2.5) { cat.vx = 0; next(); break; }
            cat.dir = Math.sign(d);
            /* no steps until it has turned, stood up on all legs, and lifted off its haunches */
            const ready = Math.max(0, cat.f * cat.dir) * clamp((pz.legs - 0.72) * 3.5, 0, 1) * clamp(1 - pz.sit * 3.5, 0, 1);
            cat.vx = damp(cat.vx, cat.dir * Math.min(cat.spd, Math.abs(d) * 3 + 8) * ready, 6, dt);
            cat.x += cat.vx * dt;
            if (Math.sign(cat.wx - cat.x) !== Math.sign(d)) cat.x = cat.wx;
            break;
          }
          case 'sit': case 'loaf': case 'groom':
            if (now > cat.thinkAt) { cat.thinkAt = now + 1000; if (approach(now)) break; }
            if (cat.st > cat.dur && now > cat.purrTo) next();
            break;
          case 'sleep':
            if (cat.st > cat.dur && n.energy > 0.7) set('stretch', 1.3);
            break;
          case 'stretch':
            if (cat.st > cat.dur) next();
            break;
          case 'prejump': {
            const r = cat.j && cat.j.s.rect();
            const goingDown = r && r.y > cat.y + 20;
            if (cat.st > (goingDown ? 0.32 : 0.2)) launch();
            break;
          }
          case 'jump': case 'pounce':
            flight(dt);
            break;
          case 'land':
            if (cat.st > (cat.j && cat.j.down ? 0.24 : 0.14)) next();
            break;
          case 'stalk': {
            const r = cat.surf.rect(), t = cursor.pos(), dx = t ? t.x - cat.x : 0;
            if (!t || !r || M.spd > 2400 || Math.abs(dx) > 520 || t.y > cat.y + 45 || t.y < cat.y - 300 * SCALE || cat.st > 9) { n.hunt = 0.2; set('sit', rnd(2, 4)); break; }
            cat.dir = Math.sign(dx) || cat.dir;
            const want = clamp(t.x - cat.dir * 110 * SCALE, r.x0, r.x1), d = want - cat.x;
            const stanceReady = cat.f * cat.dir > 0.5 && pz.legs > 0.45 && pz.sit < 0.25;
            cat.vx = Math.abs(d) > 6 && stanceReady ? Math.sign(d) * 28 * SCALE : 0;
            cat.x += cat.vx * dt;
            cat.lock = Math.abs(dx) < 240 * SCALE && M.spd < 1600 ? cat.lock + dt : Math.max(0, cat.lock - dt);
            if (cat.lock > 0.32) set('wiggle', rnd(0.35, 0.65));
            break;
          }
          case 'wiggle':
            cat.vx = 0;
            if (!cursor.pos() || M.spd > 2400) { n.hunt = 0.2; set('sit', rnd(2, 4)); break; }
            if (cat.st > cat.dur) pounce();
            break;
          case 'hold': {
            const hp = holdPos();
            if (cursor.raw() && !cursor.busy()) { set('sit', rnd(1.8, 3.2)); break; }
            cursor.hold(hp.x, hp.y);
            cat.look = hp; cat.lookT = now;
            if (cat.st > cat.dur) {
              /* a caught cursor is let go, not thrown: only a swipe of the paw sends it flying */
              cursor.release();
              set('sit', rnd(2.2, 4));
            }
            break;
          }
          case 'bat': {
            if (!cat.batted && cat.st > SWIPE.hit) {
              cat.batted = true;
              const t = cursor.pos();
              /* only a paw that lands sends it flying; a cursor that slipped away is just missed */
              if (cursor.raw() && t && inReach(t)) cursor.bat(cat.dir * rnd(9, 12), rnd(-5, -2));
            }
            if (cat.st > cat.dur) set('sit', rnd(2.2, 4));
            break;
          }
          case 'startle': {
            const u = Math.min(1, cat.st / cat.dur);
            cat.x = cat.hop.x0 + cat.hop.dx * (1 - (1 - u) * (1 - u));
            cat.air = Math.sin(Math.PI * u) * 10 * SCALE;
            if (u >= 1) { cat.air = 0; set('sit', rnd(2.5, 4)); }
            break;
          }
          case 'swat':
            if (!cat.batted && cat.st > SWIPE.hit) {
              cat.batted = true;
              if (cursor.raw()) cursor.bat(cat.dir * rnd(7, 9), rnd(-4, -2));
            }
            if (cat.st > cat.dur && !trip(95)) { const r = cat.surf.rect() || FLOOR.rect(); cat.plan = [{ t: 'walk', x: clamp(cat.x - cat.dir * 140, r.x0, r.x1), spd: 90 }]; next(); }
            break;
          case 'greetWait':
            cat.greetEntering = false;
            cat.vx = 0;
            if (greet.pending) {
              const gt = greet.sight();
              if (gt) { greet.done(); startGreeting(gt); break; }
            } else {
              if (cat.gift.active && cat.gift.carried) dropGift();
              decide();
              break;
            }
            if (cat.st > cat.dur) {
              if (cat.gift.active && cat.gift.carried) dropGift();
              decide();
            }
            break;
          case 'greetNotice': {
            cat.vx = 0;
            const t = cat.greetTarget;
            if (t) {
              cat.look = { x: t.x, y: t.y };
              cat.lookT = now;
              if (t.src !== 'viewer' && Math.abs(t.x - cat.x) > 10 * SCALE) cat.dir = Math.sign(t.x - cat.x);
            }
            if (cat.st > cat.dur) {
              if (cat.greetMode === 'fetchHello') {
                sayGreeting('hello', SAY_SIT);
                set('greetBlink', 1.15);
              } else if (cat.greetMode === 'long') {
                const tDir = t && t.src !== 'viewer' && Math.abs(t.x - cat.x) > 10 * SCALE ? Math.sign(t.x - cat.x) : cat.dir;
                cat.snubDir = tDir;
                cat.dir = -tDir;
                cat.look = null;
                set('greetSnub', 1.25);
              } else {
                startGreetTrot();
              }
            }
            break;
          }
          case 'greetTrot': {
            const d = cat.wx - cat.x;
            const t = cat.greetTarget;
            if (t) { cat.look = { x: t.x, y: t.y }; cat.lookT = now; }
            if (!cat.greetMrrped && cat.greetMode !== 'tier1' && cat.st > 0.24) {
              cat.greetMrrped = true;
              puff('mrrp', h.x + (cat.f >= 0 ? 8 : -8) * SCALE, h.y - 12 * SCALE, 1.15);
            }
            if (Math.abs(d) < 4 * SCALE || cat.st > cat.dur) { finishGreetTrot(); break; }
            cat.dir = Math.sign(d);
            const ready = Math.max(0, cat.f * cat.dir) * clamp((pz.legs - 0.72) * 3.5, 0, 1) * clamp(1 - pz.sit * 3.5, 0, 1);
            cat.vx = damp(cat.vx, cat.dir * Math.min(cat.spd, Math.abs(d) * 3.4 + 14) * ready, 7.5, dt);
            cat.x += cat.vx * dt;
            if (Math.sign(cat.wx - cat.x) !== Math.sign(d)) cat.x = cat.wx;
            break;
          }
          case 'greetRub': {
            cat.vx = 0;
            const t = cat.greetTarget;
            if (t) { cat.look = { x: t.x, y: t.y }; cat.lookT = now; }
            if (!cat.greetMrrped && cat.st > 0.42) {
              cat.greetMrrped = true;
              puff('h', h.x + (cat.f >= 0 ? 6 : -6) * SCALE, h.y - 18 * SCALE, 1.45);
            }
            if (cat.st > cat.dur) set('greetBlink', 0.70);
            break;
          }
          case 'greetBlink': {
            cat.vx = 0;
            const t = cat.greetTarget;
            if (t) {
              cat.look = { x: t.x, y: t.y };
              cat.lookT = now;
              if (t.src !== 'viewer' && Math.abs(t.x - cat.x) > 12 * SCALE) cat.dir = Math.sign(t.x - cat.x);
            }
            if (cat.st > cat.dur) {
              const mode = cat.greetMode;
              cancelGreeting();
              if (mode === 'tier1') { cat.pawMode = 'groom'; set('groom', rnd(2.6, 4.4)); }
              else if (mode === 'tier3') { cat.purrTo = now + 1800; set('loaf', rnd(6.5, 11)); }
              else set('sit', rnd(4.0, 7.0));
            }
            break;
          }
          case 'greetSnub':
            cat.vx = 0;
            cat.dir = -cat.snubDir;
            if (cat.st > cat.dur) set('greetGlance', 0.65);
            break;
          case 'greetGlance': {
            cat.vx = 0;
            cat.dir = -cat.snubDir;
            const t = cat.greetTarget;
            if (t) { cat.look = { x: t.x, y: t.y }; cat.lookT = now; }
            if (cat.st > cat.dur) {
              cat.dir = cat.snubDir;
              cat.greetPurred = false;
              set('greetMelt', 1.38);
            }
            break;
          }
          case 'greetMelt': {
            cat.vx = 0;
            const t = cat.greetTarget;
            if (t) { cat.look = { x: t.x, y: t.y }; cat.lookT = now; }
            if (cat.st > 0.25 && cat.gift.active && cat.gift.carried) dropGift();
            if (cat.st > 0.52 && !cat.greetPurred) {
              cat.greetPurred = true;
              cat.purrTo = now + 2600;
              puff('p', h.x + (cat.f >= 0 ? 8 : -8) * SCALE, h.y - 10 * SCALE, 1.35);
              puff('h', h.x, h.y - 18 * SCALE, 1.5);
              sayGreeting(line(), memory.tier >= 3 ? SAY_STAND : SAY_SIT);
            }
            if (cat.st > cat.dur) {
              cancelGreeting();
              if (memory.tier >= 3) set('loaf', rnd(6.5, 11));
              else set('sit', rnd(4.0, 7.0));
            }
            break;
          }
          case 'msgNotice': {
            cat.vx = 0;
            const t = cat.msgTarget;
            if (t) {
              cat.look = { x: t.x, y: t.y };
              cat.lookT = now;
              if (t.src !== 'viewer' && Math.abs(t.x - cat.x) > 10 * SCALE) cat.dir = Math.sign(t.x - cat.x);
            }
            if (cat.st > cat.dur) {
              const total = say('call', { y: SAY_STAND });
              cat.msgCalled = true;
              const callDur = total > 0 ? Math.max(2.5, total - 1.7) : 3.2;
              set('msgCall', callDur);
            }
            break;
          }
          case 'msgCall':
            /* it calls the other animal, so it faces the side that animal will come from */
            cat.vx = 0;
            cat.dir = cat.msgExitDir;
            if (cat.st > cat.dur) startMsgDash();
            break;
          case 'msgDash': {
            cat.dir = cat.msgExitDir;
            const ready = Math.max(0.3, cat.f * cat.dir) * clamp((pz.legs - 0.55) * 2.5, 0.25, 1) * clamp(1 - pz.sit * 3, 0.25, 1);
            cat.vx = damp(cat.vx, cat.dir * 220 * SCALE * ready, 10, dt);
            cat.x += cat.vx * dt;
            const off = (cat.msgExitDir < 0 && cat.x <= -40) || (cat.msgExitDir > 0 && cat.x >= innerWidth + 40);
            if (off || cat.st > cat.dur) {
              if (!cat.msgHandedOff) {
                cat.msgHandedOff = true;
                cursor.release();
                greet.done();
                handoff(cat.msgSide);
              }
            }
            break;
          }
          case 'rainFlinch': {
            cat.vx = 0;
            if (cat.rainWake && cat.hop) {
              const u = Math.min(1, cat.st / Math.max(0.05, cat.dur));
              cat.x = cat.hop.x0 + cat.hop.dx * (1 - (1 - u) * (1 - u));
              cat.air = Math.sin(Math.PI * u) * 11 * SCALE;
            }
            if (cat.st >= cat.dur) {
              cat.air = 0;
              cat.rainWake = false;
              startRainScurry();
            }
            break;
          }
          case 'rainScurry': {
            const r = cat.surf.rect();
            if (r) {
              const pad = cat.surf.floor ? 12 : 0;
              cat.wx = clamp(cat.wx, r.x0 + pad, r.x1 - pad);
            }
            const d = cat.wx - cat.x;
            if (Math.abs(d) < 4 * SCALE || cat.st > cat.dur) {
              cat.vx = 0;
              startRainLook();
              break;
            }
            cat.dir = Math.sign(d);
            const ready = Math.max(0.35, cat.f * cat.dir) * clamp((pz.legs - 0.45) * 2.5, 0.3, 1) * clamp(1 - pz.sit * 3, 0.3, 1);
            cat.vx = damp(cat.vx, cat.dir * Math.min(cat.spd, Math.abs(d) * 5 + 36 * SCALE) * ready, 12, dt);
            cat.x += cat.vx * dt;
            if (r) {
              const pad = cat.surf.floor ? 12 : 0;
              cat.x = clamp(cat.x, r.x0 + pad, r.x1 - pad);
            }
            if (Math.sign(cat.wx - cat.x) !== Math.sign(d)) cat.x = cat.wx;
            break;
          }
          case 'rainLook':
            cat.vx = 0;
            if (cat.st > cat.dur) set('sit', rnd(2.5, 4.5));
            break;
        }
      }
      /* comes over to a cursor that has stopped nearby, if it feels like it; a cat does not come when called */
      function approach(now) {
        const n = cat.n;
        if (!M.has || now - M.lastMove < 2200 || n.love < 0.3 || n.annoy > 0.2 || !chance(0.3)) return false;
        const r = cat.surf.rect(), dx = M.x - cat.x;
        if (!r || Math.abs(dx) < 70 || Math.abs(dx) > 360 || M.y < cat.y - 150 || M.y > cat.y + 60) return false;
        cat.plan = [{ t: 'walk', x: clamp(M.x - Math.sign(dx) * 40 * core.scale, r.x0, r.x1), spd: 40 },
          { t: 'do', s: 'sit', d: rnd(4, 7), then: () => { cat.dir = Math.sign(M.x - cat.x) || cat.dir; cat.slowTo = performance.now() + 1800; } }];
        next();
        return true;
      }
      function flight(dt) {
        const j = cat.j, y1 = stepArc(dt), SCALE = core.scale;
        if (cat.state === 'pounce') {
          const p = pawW(), t = cursor.pos();
          if (!j.caught && t && Math.hypot(p.x - t.x, p.y - t.y) < 62 * SCALE) {
            j.caught = true;
            cursor.hold(p.x, p.y);
          } else if (j.caught && j.mode === 'hold' && cursor.busy()) {
            cursor.hold(p.x, p.y);
          }
        }
        if (j.u < 1) return;
        cat.surf = j.s; cat.vx = 0; cat.y = cat.gy = y1;
        if (cat.state === 'pounce') {
          cat.n.hunt = 0; cat.n.energy = Math.max(0, cat.n.energy - 0.05); cat.huntCool = performance.now() + rnd(3500, 6500);
          if (j.caught && j.mode === 'hold') {
            cat.n.love = Math.min(1, cat.n.love + 0.15);
            const h = headW(), hp = holdPos();
            puff('h', h.x, h.y - 14 * SCALE, 1.4);
            cat.purrTo = performance.now() + 1800;
            cat.pawMode = 'hold';
            if (cursor.busy()) cursor.hold(hp.x, hp.y);
            set('hold', rnd(3.2, 4.8));
          } else if (j.caught) {
            cat.n.love = Math.min(1, cat.n.love + 0.12);
            cat.slowTo = performance.now() + 2200;
            set('sit', 2.8);
          } else { cat.pawMode = 'groom'; set('groom', rnd(2, 3.5)); }
        } else set('land');
      }

      /* ---------- body: poses blend, the tail sways, eyes blink ---------- */
      function animate(dt, now) {
        cat.now = now;
        const SCALE = core.scale, s = cat.state, stPair = ST[s] || ST.sit;
        let poseName = stPair[0], tailName = stPair[1];
        if (cat.fetchTrot && s === 'walk') tailName = 'qmark';
        if (GREET_STATES.has(s)) {
          if (s === 'greetNotice') tailName = cat.greetMode === 'tier1' ? 'halfUp' : cat.greetMode === 'long' ? 'up' : 'qmark';
          else if (s === 'greetTrot') tailName = cat.greetMode === 'tier1' ? 'halfUp' : 'qmark';
          else if (s === 'greetBlink') {
            tailName = cat.greetMode === 'tier1' ? 'halfUp' : 'qmark';
            if (cat.greetMode === 'tier2' && cat.st < 0.88) poseName = 'bow';
          } else if (s === 'greetMelt') {
            poseName = cat.st < 0.28 ? 'sit' : cat.st < 1.02 ? 'bow' : (memory.tier >= 3 ? 'loaf' : 'sit');
            tailName = cat.st < 0.28 ? 'up' : 'qmark';
          }
        }
        if (s === 'pickBonk') poseName = cat.st < 1.0 ? 'bonk' : 'sit';
        const k = s === 'sleep' || s === 'loaf' ? 3.5
          : s === 'rainFlinch' ? 18
          : MSG_STATES.has(s) ? (s === 'msgDash' ? 14 : s === 'msgNotice' ? 11 : 7)
          : GREET_STATES.has(s) ? (s === 'greetNotice' ? 11 : 6.5)
          : PICK_STATES.has(s) ? (s === 'pickSwat' ? 10 : 8)
          : BUSY.has(s) || s === 'wiggle' ? 16 : 7;
        const P = POSE[poseName];
        for (const key of PK) pz[key] = damp(pz[key], P[key], k, dt);
        if (s === 'wiggle') { pz.hx += Math.sin(cat.st * 18) * 1.3; pz.hy += Math.sin(cat.st * 18 + 1) * 0.9; }
        if (s === 'greetRub' || s === 'pickCheerBonk' || (s === 'pickBonk' && cat.st < 1.0)) {
          const u = s === 'pickBonk' ? clamp((cat.st - 0.15) / 0.85, 0, 1) : clamp(cat.st / Math.max(0.1, cat.dur), 0, 1);
          const env = Math.sin(Math.PI * u), wave = Math.sin(u * TAU * 1.15) * env;
          pz.sx += 2.2 * env; pz.kx += 3.2 * env + 1.8 * wave; pz.ky -= 1.0 * Math.abs(wave);
        }

        const tailKey = cat.n.annoy > 0.3 && REST.has(s) ? 'lash' : tailName;
        const T = TAIL[tailKey];
        for (const key of ['a0', 'c', 'A', 'w']) tl[key] = damp(tl[key], T[key], 5, dt);
        tl.puff = damp(tl.puff, T.puff, 8, dt);
        cat.tt += dt;

        const tailActive = GREET_ACTIVE.has(s) || MSG_STATES.has(s) || cat.fetchTrot || s === 'rainLook' || PICK_TAIL.has(s);
        if (tailActive || cat.tailHook > 0 || cat.tailQuiver > 0 || cat.tailThump !== 0) {
          let hookT = 0, quivT = 0, thumpV = 0;
          if (s === 'rainLook') {
            const t = cat.st;
            if (t >= 0.10 && t < 0.44) {
              const u = (t - 0.10) / 0.34;
              thumpV = Math.sin(u * TAU) * 0.72 * Math.sin(u * Math.PI);
            }
          } else if (s === 'msgNotice') {
            hookT = 0.65;
          } else if (s === 'msgCall') {
            hookT = 0.85;
          } else if (s === 'msgDash') {
            hookT = 0.55;
          } else if (cat.fetchTrot) {
            hookT = 0.75;
          } else if (s === 'greetNotice') {
            hookT = cat.greetMode === 'tier1' ? 0.32 : cat.greetMode === 'long' ? 0 : 0.85;
            if (cat.greetMode === 'tier3') quivT = 0.85;
          } else if (s === 'greetTrot') {
            hookT = cat.greetMode === 'tier1' ? 0.38 : 1.0;
            if (cat.greetMode === 'tier3') quivT = 1.0;
          } else if (s === 'greetRub') {
            hookT = 1.0; quivT = 0.95;
          } else if (s === 'greetBlink') {
            hookT = cat.greetMode === 'tier1' ? 0.32 : 0.95;
          } else if (s === 'greetMelt') {
            hookT = cat.st > 0.25 ? 0.95 : 0;
          } else if (s === 'greetSnub') {
            const t = cat.st;
            if (t >= 0.42 && t < 0.68) thumpV = 0.62 * Math.sin(((t - 0.42) / 0.26) * (Math.PI * 0.5));
            else if (t >= 0.68 && t < 0.80) thumpV = lerp(0.62, -0.34, ease((t - 0.68) / 0.12));
            else if (t >= 0.80 && t < 0.98) thumpV = lerp(-0.34, 0, ease((t - 0.80) / 0.18));
          } else if (s === 'pickPerch') {
            hookT = 0.5;
          } else if (s === 'pickBonk') {
            hookT = 0.9;
            if (cat.st < 1.0) quivT = 0.8;
          } else if (s === 'pickSad') {
            /* one flick of the tail as it goes */
            const u = pk.sad ? (pk.sad.t - (pk.sad.dur - 0.6)) / 0.4 : -1;
            if (u > 0 && u < 1) thumpV = Math.sin(u * TAU) * 0.7 * Math.sin(u * Math.PI);
          } else if (s === 'pickCheer') {
            hookT = 0.9;
          } else if (s === 'pickCheerBonk') {
            hookT = 1.0; quivT = 0.95;
          }
          cat.tailHook = damp(cat.tailHook, hookT, 7, dt);
          cat.tailQuiver = damp(cat.tailQuiver, quivT, 9, dt);
          cat.tailThump = thumpV;
          if (!tailActive) {
            if (cat.tailHook < 0.002) cat.tailHook = 0;
            if (cat.tailQuiver < 0.002) cat.tailQuiver = 0;
          }
        }

        let fTarget = cat.dir;
        const viewerGreet = GREET_ACTIVE.has(s) && cat.greetTarget && cat.greetTarget.src === 'viewer';
        if (s === 'msgNotice' && cat.msgTarget && cat.msgTarget.src === 'viewer') {
          fTarget = cat.dir * 0.65;
        } else if (s === 'msgCall') {
          fTarget = cat.msgExitDir * 0.9;
        } else if (viewerGreet) {
          if (s === 'greetNotice') fTarget = cat.dir * 0.65;
          else if (s === 'greetRub') fTarget = cat.dir * 0.45;
          else if (s === 'greetBlink') fTarget = cat.greetMode === 'tier2' ? cat.dir * 0.52 : cat.dir * 0.22;
          else if (s === 'greetSnub' || s === 'greetGlance') fTarget = cat.dir * 0.55;
          else if (s === 'greetMelt') fTarget = cat.dir * 0.42;
        } else if ((s === 'pickBonk' && cat.st >= 1.0) || s === 'pickCheerBonk') {
          fTarget = cat.dir * 0.48;
        }
        cat.f = damp(cat.f, fTarget, 9, dt);
        cat.walk = damp(cat.walk, clamp(Math.abs(cat.vx) / (40 * SCALE), 0, 1), 10, dt);
        cat.phase = (cat.phase + Math.abs(cat.vx) * dt / (26 * SCALE)) % 1;
        cat.bob = cat.walk * 0.9 * Math.sin(cat.phase * TAU * 2);
        cat.br += dt * TAU / (s === 'sleep' ? 3.4 : 2.2);

        /* smooth 2.5D head turn toward what it watches (rotates through front view instead of squashing flat) */
        let yawT = cat.dir, pitchT = 0, rollT = pz.tilt * cat.f, exT = 0, eyT = 0;
        const looking = cat.look && !['sleep', 'groom', 'stretch', 'jump', 'pounce', 'prejump', 'greetWait', 'greetSnub', 'greetGlance', 'greetRub', 'pickSad'].includes(s) && !viewerGreet;
        if (s === 'rainFlinch') {
          yawT = cat.dir;
          pitchT = 0.25;
        } else if (s === 'rainScurry') {
          yawT = cat.dir;
          pitchT = -0.05;
        } else if (s === 'rainLook') {
          const dx = cat.rainX - cat.x;
          yawT = cat.dir > 0 ? clamp(dx / 95, -0.25, 1) : clamp(dx / 95, -1, 0.25);
          pitchT = -0.58;
          rollT = clamp(dx / 150, -1, 1) * -0.14;
          exT = clamp((yawT - cat.yaw) * 2.2, -1, 1);
          eyT = -0.95;
        } else if (s === 'msgNotice') {
          const viewerMsg = !!(cat.msgTarget && cat.msgTarget.src === 'viewer');
          yawT = viewerMsg ? 0 : cat.dir;
          pitchT = -0.14;
          rollT = 0.08 * cat.dir;
        } else if (s === 'msgCall') {
          /* chin up, calling off the edge of the page */
          yawT = cat.msgExitDir * 0.92;
          pitchT = -0.12;
          rollT = cat.msgExitDir * 0.1;
          exT = cat.msgExitDir * 0.8;
        } else if (s === 'msgDash') {
          yawT = cat.dir;
          pitchT = -0.04;
        } else if (s === 'greetWait') {
          yawT = cat.dir * (0.65 + Math.sin(cat.st * 2.6) * 0.35);
          pitchT = -0.08 + Math.sin(cat.st * 1.9) * 0.08;
        } else if (s === 'greetSnub') {
          yawT = viewerGreet ? cat.dir * 0.92 : cat.dir;
          pitchT = -0.08;
          rollT = 0;
        } else if (s === 'greetGlance') {
          yawT = viewerGreet ? cat.dir * 0.18 : cat.snubDir * 0.68;
          pitchT = -0.06;
          rollT = viewerGreet ? -cat.dir * 0.10 : cat.snubDir * 0.08;
          exT = viewerGreet ? -cat.dir * 0.65 : cat.snubDir * 0.85;
        } else if (s === 'greetRub') {
          const u = clamp(cat.st / Math.max(0.1, cat.dur), 0, 1);
          const env = Math.sin(Math.PI * u), wave = Math.sin(u * TAU * 1.15) * env;
          yawT = viewerGreet ? cat.dir * (0.28 + 0.30 * wave) : cat.dir * (0.48 + 0.24 * wave);
          pitchT = 0.14 * env;
          rollT = cat.dir * (0.28 * env + 0.18 * wave);
        } else if (s === 'pickBonk') {
          if (cat.st < 1.0) {
            /* cheek pressed down onto its own button, rubbing */
            const u = clamp((cat.st - 0.15) / 0.85, 0, 1), env = Math.sin(Math.PI * u), wave = Math.sin(u * TAU * 1.15) * env;
            yawT = cat.dir * (0.5 + 0.25 * wave);
            pitchT = 0.3 * env;
            rollT = cat.dir * (0.34 * env + 0.2 * wave);
          } else {
            /* then sits up and nods twice, slowly, at the mouse: yes, me */
            const u = clamp((cat.st - 1.0) / 1.3, 0, 1);
            mouseGaze();
            yawT = gYaw * 0.9;
            pitchT = gPitch * 0.6 - 0.04 + 0.34 * (0.5 - 0.5 * Math.cos(u * TAU * 2));
            rollT = cat.dir * 0.06;
            exT = clamp((gYaw - cat.yaw) * 2.2, -1, 1);
            eyT = clamp((gPitch - cat.pitchY / 3.2) * 2.6, -1, 1);
          }
        } else if (s === 'pickSwat') {
          /* eyes on the mouse all along; at the start of a pause between bursts, a small no still facing it */
          mouseGaze();
          yawT = gYaw; pitchT = gPitch;
          if (pk.burst === 0 && pk.pause > 0.6 && pk.pauseE < 0.55) {
            const env = Math.sin(Math.PI * pk.pauseE / 0.55);
            yawT = gYaw * 0.85 + Math.sin(pk.pauseE * TAU * 2.6) * 0.55 * env;
          }
          rollT = pitchT * yawT * 0.5;
          exT = clamp((gYaw - cat.yaw) * 2.2, -1, 1);
          eyT = clamp((gPitch - cat.pitchY / 3.2) * 2.6, -1, 1);
        } else if (s === 'pickSad') {
          /* chin up, eyes ahead: it does not look back */
          yawT = cat.dir;
          pitchT = -0.12;
          rollT = 0;
        } else if (s === 'pickCheer') {
          yawT = cat.dir * 0.6;
          pitchT = -0.1;
        } else if (s === 'pickCheerBonk') {
          const u = clamp(cat.st / Math.max(0.1, cat.dur), 0, 1);
          const env = Math.sin(Math.PI * u), wave = Math.sin(u * TAU * 1.15) * env;
          yawT = cat.dir * (0.28 + 0.30 * wave);
          pitchT = 0.14 * env;
          rollT = cat.dir * (0.28 * env + 0.18 * wave);
        } else if (viewerGreet) {
          yawT = s === 'greetTrot' ? cat.dir * 0.45 : 0;
          pitchT = s === 'greetNotice' ? -0.14 : -0.10;
          rollT = (s === 'greetNotice' ? 0.09 : 0.05) * cat.dir;
        } else if (looking) {
          const h = headW();
          const dx = cat.look.x - h.x, dy = cat.look.y - h.y;
          const canTurnBack = s === 'sit' || s === 'loaf' || s === 'pickPerch';
          yawT = canTurnBack
            ? clamp(dx / 90, -1, 1)
            : cat.dir > 0 ? clamp(dx / 85, -0.15, 1) : clamp(dx / 85, -1, 0.15);
          pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 95)), -0.58, 0.45);
          /* slight curious tilt when looking almost straight at the viewer */
          const front = Math.max(0, 1 - Math.abs(yawT) * 1.4);
          rollT = pz.tilt * cat.f + pitchT * yawT * 0.72 + clamp(dx / 120, -1, 1) * 0.12 * front;
          exT = clamp((yawT - cat.yaw) * 2.2, -1, 1);
          eyT = clamp((pitchT - cat.pitchY / 3.2) * 2.6, -1, 1);
        }
        if (cat.rainDuck > 0 || cat.rainDuckA > 0) {
          if (cat.rainDuck > 0) pitchT = Math.max(pitchT, 0.25);
          cat.rainDuckA = damp(cat.rainDuckA, cat.rainDuck > 0 ? 1 : 0, cat.rainDuck > 0 ? 22 : 10, dt);
          if (cat.rainDuck <= 0 && cat.rainDuckA < 0.002) cat.rainDuckA = 0;
        }
        cat.yaw = damp(cat.yaw, yawT, 10, dt);
        cat.pitchY = damp(cat.pitchY, Math.sin(pitchT) * 3.2, 8, dt);
        cat.hang = damp(cat.hang, rollT, 6, dt);
        cat.eyeX = damp(cat.eyeX, exT, 12, dt);
        cat.eyeY = damp(cat.eyeY, eyT, 12, dt);

        if (s === 'greetSnub' || s === 'greetGlance' || cat.snubHead !== 0 || cat.earSwivel > 0) {
          const shT = s === 'greetSnub' ? (viewerGreet ? cat.dir * 1.15 : cat.dir * 0.45) : 0;
          const esT = s === 'greetSnub' ? 1 : s === 'greetGlance' ? 0.55 : 0;
          cat.snubHead = damp(cat.snubHead, shT, 8, dt);
          cat.earSwivel = damp(cat.earSwivel, esT, 10, dt);
          if (s !== 'greetSnub' && Math.abs(cat.snubHead) < 0.004) cat.snubHead = 0;
          if (s !== 'greetSnub' && s !== 'greetGlance' && cat.earSwivel < 0.004) cat.earSwivel = 0;
        }

        if (now > cat.blinkAt) { cat.blinkTo = now + 130; cat.blinkAt = now + rnd(2500, 6500); }
        const purr = now < cat.purrTo;
        let openT = 1, openK = s === 'sleep' ? 4 : now < cat.slowTo ? 6 : 20;
        if (s === 'sleep') openT = now < cat.peekTo ? 0.35 : 0;
        else if (now < cat.slowTo) openT = (cat.slowTo - now) % 1800 > 900 ? 0.08 : 1;
        else if (purr) openT = 0.4;
        if (now < cat.blinkTo && s !== 'sleep') openT = 0;
        let dilT = s === 'stalk' || s === 'wiggle' || s === 'pounce' || s === 'bat' || s === 'hold' ? 1 : s === 'startle' ? 0.9 : 0.3;
        let dilK = 4;
        let earT = s === 'startle' || s === 'swat' ? 1 : cat.n.annoy > 0.3 ? 0.6 : s === 'stalk' || s === 'bat' ? -0.15 : 0;
        let earK = 10;
        if (s === 'rainFlinch') {
          openT = 0; openK = 30; dilT = 0.95; dilK = 12; earT = 1.15; earK = 18;
        } else if (s === 'rainScurry') {
          openT = 0.85; openK = 16; dilT = 0.95; dilK = 10; earT = 0.85; earK = 12;
        } else if (s === 'rainLook') {
          openT = 1; openK = 20; dilT = 1; dilK = 14; earT = -0.15; earK = 12;
        } else if (MSG_STATES.has(s)) {
          if (s === 'msgNotice') { openT = 1; openK = 20; dilT = 0.9; dilK = 10; earT = -0.24; }
          else if (s === 'msgCall') { openT = 1; openK = 14; dilT = 0.65; earT = -0.22; }
          else if (s === 'msgDash') { openT = 1; openK = 16; dilT = 0.7; earT = -0.18; }
        } else if (cat.fetchTrot) {
          dilT = 0.58; earT = -0.16;
        } else if (GREET_ACTIVE.has(s)) {
          if (s === 'greetNotice') { openT = 1; openK = 20; dilT = 0.94; dilK = 10; earT = -0.24; }
          else if (s === 'greetTrot') { dilT = 0.58; earT = -0.16; }
          else if (s === 'greetRub') { openT = 0.25; openK = 8; earT = 0.16; }
          else if (s === 'greetBlink') {
            earT = -0.05;
            if (cat.greetMode === 'tier1') {
              if (cat.st >= 0.08 && cat.st < 0.34) { openT = 0.04; openK = 9; }
              else { openT = 1; openK = 7; }
            } else if (cat.greetMode === 'tier2' || cat.greetMode === 'fetchHello') {
              if (cat.st >= 0.16 && cat.st < 0.64) { openT = 0.04; openK = 6.5; }
              else if (cat.st >= 0.64) { openT = 1; openK = 4.5; }
              else { openT = 1; openK = 14; }
            } else {
              if (cat.st >= 0.06 && cat.st < 0.44) { openT = 0.04; openK = 6.5; }
              else { openT = 0.85; openK = 5; }
            }
          } else if (s === 'greetSnub') { openT = 0.78; earT = 0.08; }
          else if (s === 'greetGlance') { openT = 0.72; openK = 12; dilT = 0.55; earT = -0.10; }
          else if (s === 'greetMelt') {
            earT = -0.04;
            if (cat.st >= 0.26 && cat.st < 0.96) { openT = 0.04; openK = 5.5; }
            else if (cat.st >= 0.96) { openT = 0.85; openK = 4.0; }
            else { openT = 1; openK = 12; }
          }
        } else if (PICK_STATES.has(s)) {
          if (s === 'pickBonk') {
            if (cat.st < 1.0) { openT = 0.25; openK = 8; earT = 0.16; }
            else if (cat.st > 1.15 && cat.st < 1.85) { openT = 0.04; openK = 6; earT = -0.05; }
            else { openT = 1; openK = 5; earT = -0.1; }
          } else if (s === 'pickPerch') { earT = -0.12; dilT = 0.45; }
          else if (s === 'pickSwat') {
            /* wide pupils, ears forward; the caught click flicks them back for a moment */
            openT = 1; openK = 16; dilT = 1; dilK = 9; earT = -0.18;
            if (now < pk.flickTo) { earT = 0.95; earK = 24; }
          } else if (s === 'pickSad') { openT = 0.72; openK = 8; earT = 0.14; }
          else if (s === 'pickCheer') { earT = -0.22; dilT = 0.6; }
          else if (s === 'pickCheerBonk') { openT = 0.25; openK = 8; earT = 0.16; }
        }
        if (cat.rainDuck > 0) {
          openT = 0; openK = 30; earT = 1.1; earK = 18;
        }
        cat.open = damp(cat.open, openT, openK, dt);
        cat.dil = damp(cat.dil, dilT, dilK, dt);
        cat.ear = damp(cat.ear, earT, earK, dt);
        cat.twitch = damp(cat.twitch, 0, 8, dt);
        const pickSw = s === 'pickSwat' && pk.burst > 0;
        const swiping = ((s === 'swat' || s === 'bat') && cat.pawMode === 'swat') || pickSw;
        const swU = pickSw ? pk.swT * pk.swSpd : cat.st;
        /* until the strike starts, the paw keeps aiming at a cursor that moves (at the picker: the rival's icon) */
        if (swiping && swU < SWIPE.up) aimAt(pickSw ? pickAim() : cursor.pos());
        const pawT = s === 'groom' || s === 'hold' ? 1 : 0;
        cat.paw = swiping ? 0 : damp(cat.paw, pawT, 8, dt);
        cat.swipe = swiping ? swU : -1;

        if (s === 'sleep' && chance(dt * 0.65)) { const h = headW(); puff('z', h.x + (cat.f >= 0 ? 6 : -6), h.y - 10, 2.4); }
        if (purr && chance(dt * 1.1)) { const fs = cat.f >= 0 ? 1 : -1; puff('p', cat.x + fs * SCALE * (pz.sx + 8), cat.y + SCALE * pz.sy, 1.2); }
      }

      /* ---------- drawing ---------- */
      function feet() {
        const W = cat.walk * clamp(1 - pz.sit * 4, 0, 1), st = 26 * W, ph = cat.phase;
        const g = (off, base) => {
          let q = (ph + off) % 1;
          if (q < 0.6) return [base + st * (0.5 - q / 0.6), 0];
          const u = (q - 0.6) / 0.4;
          return [base + st * (-0.5 + u), -6 * W * Math.sin(Math.PI * u)];
        };
        const fb = pz.sx + 1 + pz.reach * 20, bb = pz.hx + 1 + pz.sit * 13;
        const out = { bn: g(0, bb), fn: g(0.25, fb), bf: g(0.5, bb - 3), ff: g(0.75, fb - 3) };
        if (pz.ext > 0.01) {
          const e = pz.ext, F = [pz.sx + 16, pz.sy + 13], B = [pz.hx - 16, pz.hy + 12];
          for (const [kk, t] of [['fn', F], ['ff', F], ['bn', B], ['bf', B]]) { out[kk][0] = lerp(out[kk][0], t[0] + (kk[1] === 'f' ? -3 : 0), e); out[kk][1] = lerp(out[kk][1], t[1], e); }
        }
        cat.sw = null;
        if (cat.swipe >= 0 && cat.aim) {
          /* wind-up: paw up and back by the chest; strike: a fast arc out and down onto the aim; then back to the floor */
          const u = cat.swipe, rest = out.fn, A = cat.aim, Wp = [pz.sx + 3, pz.sy - 2];
          let p, lunge = 0, smear = 0;
          if (u < SWIPE.up) { const e = ease(u / SWIPE.up); p = [lerp(rest[0], Wp[0], e), lerp(rest[1], Wp[1], e)]; lunge = -0.7 * e; }
          else if (u < SWIPE.strike) {
            const e = (u - SWIPE.up) / (SWIPE.strike - SWIPE.up), q = e * e;
            p = [lerp(Wp[0], A.x, q), lerp(Wp[1], A.y, q) - 9 * Math.sin(Math.PI * q)];
            lunge = lerp(-0.7, 1, q); smear = 1;
          } else if (u < SWIPE.stay) { p = [A.x + 1.5, A.y + 1]; lunge = 1; smear = 1 - (u - SWIPE.strike) / (SWIPE.stay - SWIPE.strike); }
          else { const e = ease(clamp((u - SWIPE.stay) / (SWIPE.end - SWIPE.stay), 0, 1)); p = [lerp(A.x + 1.5, rest[0], e), lerp(A.y + 1, rest[1], e)]; lunge = 1 - e; }
          out.fn = p;
          cat.sw = { from: Wp, to: [A.x, A.y], at: p, smear, claws: u >= SWIPE.up && u < SWIPE.stay + 0.04, lunge };
        } else if (cat.paw > 0.01) {
          const t = cat.pawMode === 'swat'
            ? [pz.sx + 24, pz.sy - 4]
            : cat.pawMode === 'hold'
              ? [pz.sx + 18, -2]
              : [pz.kx + 2, pz.ky + 10 + Math.sin(cat.tt * 9) * 1.5];
          out.fn[0] = lerp(out.fn[0], t[0], cat.paw); out.fn[1] = lerp(out.fn[1], t[1], cat.paw);
        }
        return out;
      }
      /* the swipe reads at a glance: a fading arc behind the paw on the strike, and the claws out */
      function swipeFx(bf, cb) {
        const w = cat.sw, ox = -5.3 * cb, X = z => z * bf + ox;
        if (w.smear > 0.02) {
          ctx.save();
          ctx.lineCap = 'round';
          for (let i = 0; i < 3; i++) {
            ctx.globalAlpha = 0.35 * w.smear * (1 - i * 0.28);
            ctx.strokeStyle = COL.cream; ctx.lineWidth = 2.2 - i * 0.6;
            const dy = i * 2.4;
            ctx.beginPath();
            ctx.moveTo(X(w.from[0]), w.from[1] - 1.9 + dy);
            ctx.quadraticCurveTo(X((w.from[0] + w.at[0]) / 2 + 2), Math.min(w.from[1], w.at[1]) - 9 + dy, X(w.at[0]), w.at[1] - 1.9 + dy);
            ctx.stroke();
          }
          ctx.restore();
        }
        if (w.claws) {
          ctx.save();
          ctx.strokeStyle = '#fbf6ee'; ctx.lineWidth = 0.8; ctx.lineCap = 'round';
          const px = X(w.at[0]) + 3.2 * bf, py = w.at[1] - 1.9;
          for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(px, py + k * 1.1); ctx.lineTo(px + 2.3 * bf, py + k * 1.6 + 0.8); ctx.stroke(); }
          ctx.restore();
        }
      }
      function leg(x0, y0, x1, y1, near, back, bf) {
        const ab = Math.abs(bf), col = near ? COL.fur : COL.far;
        const lift = clamp(-y1 / 6, 0, 1);
        const ay = y1 - 1.9;
        /* real feline joint: hind leg bends back to hock; front leg tapers smoothly and curls gracefully when lifted */
        const jx = back
          ? lerp(x0, x1, 0.52) - 4.8 * bf
          : lerp(x0, x1, 0.48) + (1.4 + lift * 2.6) * bf;
        const jy = lerp(y0, ay, back ? 0.54 : 0.5);
        const perp = (ax, ay0, bx, by0) => {
          const d = Math.hypot(bx - ax, by0 - ay0) || 1;
          return [-(by0 - ay0) / d, (bx - ax) / d];
        };
        const [n0x, n0y] = perp(x0, y0, jx, jy);
        const [n2x, n2y] = perp(jx, jy, x1, ay);
        const mx = n0x + n2x, my = n0y + n2y, md = Math.hypot(mx, my) || 1;
        const n1x = mx / md, n1y = my / md;
        const sc = near ? 1 : 0.92;
        const w0 = (back ? 5.1 : 4.2) * sc, w1 = (back ? 2.8 : 2.6) * sc, w2 = 1.9 * sc;

        ctx.fillStyle = col;
        /* plush hip/shoulder cap so the limb flows seamlessly out of the body */
        disc(x0, y0, w0 * 0.92);
        /* tapered smooth feline limb silhouette */
        ctx.beginPath();
        ctx.moveTo(x0 + n0x * w0, y0 + n0y * w0);
        ctx.quadraticCurveTo(jx + n1x * w1, jy + n1y * w1, x1 + n2x * w2, ay + n2y * w2);
        ctx.lineTo(x1 - n2x * w2, ay - n2y * w2);
        ctx.quadraticCurveTo(jx - n1x * w1, jy - n1y * w1, x0 - n0x * w0, y0 - n0y * w0);
        ctx.closePath();
        ctx.fill();

        /* sleek rounded cat paw with cute cream mitten tip (tilts gently downward when lifted) */
        const prx = lerp(2.7, 3.7, ab) * sc, pry = 2.0 * sc;
        const rot = 0.34 * lift * bf;
        ctx.save();
        ctx.translate(x1 + 1.5 * bf, y1 - 1.9);
        ctx.rotate(rot);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(0, 0, prx, pry, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = near ? COL.cream : COL.creamFar;
        ctx.beginPath(); ctx.ellipse(0.65 * bf, 0.15, prx * 0.72, pry * 0.82, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
      function tail(bf, cb) {
        const N = 10, L = 4.4, bw = pz.bw;
        let z = pz.hx - bw * 0.65, y = pz.hy - bw * 0.28 + cat.bob;
        const w0 = 5.8 * (1 + tl.puff * 0.9), w1 = 2.6 * (1 + tl.puff * 0.9);
        const swaySign = cat.dir >= 0 ? -1 : 1;
        const hasExtra = cat.tailHook > 0.001 || cat.tailQuiver > 0.001 || cat.tailThump !== 0;
        let px = z * bf, py = y;
        ctx.lineCap = 'round';
        for (let i = 0; i < N; i++) {
          let a = tl.a0 + tl.c * i + tl.A * Math.sin(tl.w * cat.tt - i * 0.5) * (0.25 + 0.75 * i / N);
          if (hasExtra) {
            if (cat.tailHook > 0.001 && i >= 6) a += cat.tailHook * 0.45 * (i - 5);
            if (cat.tailQuiver > 0.001 && i >= 4) a += cat.tailQuiver * 0.22 * ((i - 3) / 6) * Math.sin(cat.tt * 34 + i * 0.7);
            if (cat.tailThump !== 0) a += cat.tailThump * (0.45 + 0.06 * i);
          }
          z += Math.cos(a) * L;
          y = Math.min(0, y + Math.sin(a) * L);
          /* curve gently to the side when seen from front so tail never collapses to a vertical line */
          let lat = swaySign * (3.5 + i * 1.9 + Math.sin(cat.tt * 2 + i * 0.4) * 1.4);
          if (hasExtra && cat.tailHook > 0.001 && i >= 6) lat -= swaySign * cat.tailHook * (i - 5) * 2.1;
          const nx = z * bf + lat * cb, ny = y;
          ctx.strokeStyle = i === N - 1 ? COL.cream : COL.tail ? (i % 3 === 2 ? COL.far : COL.tail) : i % 3 === 2 ? COL.stripe : COL.fur;
          ctx.lineWidth = lerp(w0, w1, i / (N - 1));
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.stroke();
          px = nx; py = ny;
        }
      }
      function drawGiftShape(kind) {
        if (kind === 'plane') {
          ctx.fillStyle = '#f4f1ea';
          ctx.beginPath(); ctx.moveTo(0, -0.4); ctx.lineTo(11.5, 0.6); ctx.lineTo(2.2, -3.6); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#cfc9bc';
          ctx.beginPath(); ctx.moveTo(0, -0.4); ctx.lineTo(11.5, 0.6); ctx.lineTo(2.6, 1.6); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#e3dfd5';
          ctx.beginPath(); ctx.moveTo(0, -0.4); ctx.lineTo(11.5, 0.6); ctx.lineTo(1.4, 3.6); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#b7b0a2';
          ctx.beginPath(); ctx.moveTo(2.6, 1.6); ctx.lineTo(4.6, 0.5); ctx.lineTo(1.8, 2.5); ctx.closePath(); ctx.fill();
        } else {
          ctx.strokeStyle = '#7d5738'; ctx.lineWidth = 0.95; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-1.0, 0.1); ctx.lineTo(1.8, 0.2); ctx.stroke();
          ctx.fillStyle = '#74b857';
          ctx.beginPath();
          ctx.moveTo(1.6, 0.2);
          ctx.quadraticCurveTo(6.0, -4.4, 10.6, 0.4);
          ctx.quadraticCurveTo(6.0, 4.6, 1.6, 0.2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#4a7d35'; ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(2.1, 0.2); ctx.lineTo(9.4, 0.4);
          ctx.moveTo(4.5, 0.25); ctx.lineTo(6.1, -1.4);
          ctx.moveTo(6.3, 0.3); ctx.lineTo(7.7, 1.8);
          ctx.stroke();
        }
      }
      function drawDroppedGift(s, left, top) {
        const g = cat.gift;
        if (!g.active || g.carried) return;
        const dropU = clamp(g.t / 0.38, 0, 1);
        const gyTarget = g.surf === cat.surf ? cat.gy : g.y;
        const wx = dropU < 1 ? lerp(g.x0, g.x, ease(dropU)) + Math.sin(dropU * Math.PI) * g.dir * 4 * s : g.x;
        const wy = dropU < 1 ? lerp(g.y0, gyTarget - 2 * s, dropU * dropU) : gyTarget - 2 * s;
        const cx = wx - left, cy = wy - top;
        if (cx < 14 || cx > 266 || cy < 14 || cy > 250) return;
        const edgeA = clamp(Math.min(cx - 14, 266 - cx, cy - 14, 250 - cy) / 14, 0, 1);
        const timeA = g.t < 4.5 ? 1 : clamp(1 - (g.t - 4.5) / 2.0, 0, 1);
        const alpha = edgeA * timeA;
        if (alpha <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        if (dropU > 0.6) {
          ctx.fillStyle = COL.shadow;
          ctx.beginPath();
          ctx.ellipse(cx + g.dir * 4.5 * s, gyTarget - top + 0.5, 5.5 * s, 1.5 * s, 0, 0, TAU);
          ctx.fill();
        }
        ctx.translate(cx, cy);
        ctx.scale(s * g.dir, s);
        ctx.rotate(g.rot + (dropU < 1 ? Math.sin(dropU * Math.PI * 2) * 0.25 : 0));
        drawGiftShape(g.kind);
        ctx.restore();
      }
      function drawCollar(bf, ab, sign, kx, ky, nBx, nBy, nFx, nFy, kBx, kBy, kFx, kFy) {
        const prof = clamp((ab - 0.15) / 0.45, 0, 1);
        const p0x = lerp(nBx, kBx, 0.62), p0y = lerp(nBy, kBy, 0.62);
        const p1x = lerp(nFx, kFx, 0.62), p1y = lerp(nFy, kFy, 0.62);
        const pmx = (p0x + p1x) * 0.5 + 1.4 * bf, pmy = (p0y + p1y) * 0.5 + 1.8;
        const f0x = kx - 6.8 * sign, f0y = ky + 8.6;
        const f1x = kx + 6.8 * sign, f1y = ky + 8.6;
        const fmx = kx, fmy = ky + 11.4;
        const x0 = lerp(f0x, p0x, prof), y0 = lerp(f0y, p0y, prof);
        const x1 = lerp(f1x, p1x, prof), y1 = lerp(f1y, p1y, prof);
        const mx = lerp(fmx, pmx, prof), my = lerp(fmy, pmy, prof);
        ctx.strokeStyle = COL.collar;
        ctx.lineWidth = 2.3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(mx, my, x1, y1);
        ctx.stroke();
        const headBack = cat.snubHead !== 0 && Math.cos(clamp(cat.yaw, -1, 1) * 1.12 + cat.snubHead) < -0.05;
        if (!headBack) {
          const bx = lerp(kx, p1x + 0.2 * bf, prof), by = lerp(ky + 11.6, p1y + 1.6, prof);
          ctx.fillStyle = COL.bell;
          disc(bx, by, 1.85);
          ctx.fillStyle = '#fff7d6';
          disc(bx - 0.45, by - 0.55, 0.55);
        }
      }
      function ear25(cx, cy, col, lean, sx, inner) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(lean);
        ctx.scale(sx, 1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-4.6, 2.2);
        ctx.quadraticCurveTo(-2.4, -5.2, -0.2, -9.6);
        ctx.quadraticCurveTo(2.4, -5.2, 4.6, 2.2);
        ctx.closePath();
        ctx.fill();
        if (inner) {
          ctx.fillStyle = COL.earIn;
          ctx.beginPath();
          ctx.moveTo(-2.3, 1.0);
          ctx.quadraticCurveTo(-1.1, -3.4, -0.1, -6.1);
          ctx.quadraticCurveTo(1.2, -3.4, 2.3, 1.0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      function head(by, s, fs) {
        const yaw = clamp(cat.yaw, -1, 1), ay = Math.abs(yaw), py = cat.pitchY;
        const snubbing = cat.snubHead !== 0 || cat.earSwivel > 0.005;
        const th = snubbing ? yaw * 1.12 + cat.snubHead : yaw * 1.12, st = Math.sin(th), ct = Math.cos(th);
        const proj = (x3, y3, z3) => [z3 * st + x3 * ct, y3, z3 * ct - x3 * st];
        const purr = performance.now() < cat.purrTo || (GREET_ACTIVE.has(cat.state) && cat.now < cat.purrTo);
        const rx = lerp(11.4, 10.6, ay), ry = 9.5;

        const duckX = cat.rainDuckA > 0 ? -cat.rainDuckA * 5.5 : 0;
        const duckY = cat.rainDuckA > 0 ? Math.min(cat.rainDuckA * 9.5, Math.max(0, -11 - pz.ky)) : 0;
        ctx.save();
        ctx.translate(OX + fs * s * (pz.kx + duckX), OY + s * (pz.ky + by * 0.6 + duckY));
        ctx.scale(s, s);
        ctx.rotate(cat.hang);

        /* ears projected in 3D: far ear behind skull, visible ears in front */
        const ctEar = snubbing ? Math.abs(ct) : ct;
        const swSide = th >= 0 ? -1 : 1;
        const ears = [-1, 1].map(side => {
          const [x, y, z] = proj(side * 5.7, -6.3 - py * 0.2, -1.2);
          const front = z > -2.1;
          const isSwiv = snubbing && cat.earSwivel > 0.08 && side === swSide;
          const lean = side * 0.3 * ctEar + yaw * 0.14 - cat.ear * (yaw * 0.82 + side * 0.55 * ctEar)
            + (front && side === (yaw >= 0 ? -1 : 1) ? cat.twitch * 0.45 : 0)
            + (isSwiv ? swSide * cat.earSwivel * 0.52 : 0);
          const sx = lerp(0.76, 1, clamp((z + 5.5) / 10, 0, 1));
          const inner = !snubbing || ct >= 0.15 ? true : isSwiv;
          return { side, x, y, z, front, lean, sx, inner };
        });
        for (const e of ears) if (!e.front) ear25(e.x, e.y, COL.far, e.lean, e.sx, false);

        /* plush head with soft lower cheeks */
        ctx.fillStyle = COL.fur;
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, 1.5, rx * 1.02, ry * 0.82, 0, 0, TAU); ctx.fill();

        if (COL.head) {
          ctx.save();
          ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.ellipse(0, 1.5, rx * 1.02, ry * 0.82, 0, 0, TAU); ctx.clip();
          for (const p of COL.head) {
            const [x, y, z] = proj(p.x, p.y, 3);
            if (z < -4) continue;
            ctx.fillStyle = p.c;
            ctx.beginPath(); ctx.ellipse(x, y, p.r * lerp(0.6, 1, clamp((z + 4) / 7, 0, 1)), p.r, 0, 0, TAU); ctx.fill();
          }
          ctx.restore();
        }
        for (const e of ears) if (e.front) ear25(e.x, e.y, COL.fur, e.lean, e.sx, e.inner);

        if (snubbing && ct < -0.05) {
          ctx.strokeStyle = COL.stripe; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
          for (const sx3 of [-2.4, 0, 2.4]) {
            const [x0, y0, z0] = proj(sx3, -6.8 + py * 0.2, -7.8);
            const [x1, y1] = proj(sx3 * 0.85, -2.6 + py * 0.2, -9.2);
            if (z0 > 0.4) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
          }
        }

        /* forehead tabby stripes rotating smoothly across the brow */
        ctx.strokeStyle = COL.stripe; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
        for (const sx3 of [-2.6, 0, 2.6]) {
          const [x0, y0, z0] = proj(sx3, -8.3 + py * 0.35, 5.2);
          const [x1, y1] = proj(sx3 * 0.82, -5.4 + py * 0.45, 7.0);
          if (z0 > 0.4) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
        }

        /* cream muzzle pads (two plush cheeks in front view, merging cleanly into profile snout) */
        ctx.fillStyle = COL.cream;
        for (const side of [-1, 1]) {
          const [mx, my, mz] = proj(side * 2.2, 3.6 + py * 0.85, 8.2);
          if (mz > 0.2) {
            ctx.beginPath();
            ctx.ellipse(mx, my, 3.8 * lerp(0.72, 1, clamp(mz / 9, 0, 1)), 3.2, 0, 0, TAU);
            ctx.fill();
          }
        }

        /* whiskers on both sides projected in 3D */
        ctx.strokeStyle = 'rgba(244,228,200,0.62)'; ctx.lineWidth = 0.65; ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
          const [wx0, wy0, wz0] = proj(side * 3.8, 3.6 + py * 0.85, 8.4);
          if (wz0 < -1.2) continue;
          const [wx1, wy1] = proj(side * 12.6, 2.2 + py * 0.65, 7.6);
          const [wx2, wy2] = proj(side * 12.4, 4.9 + py * 0.65, 7.6);
          ctx.beginPath();
          ctx.moveTo(wx0, wy0 - 0.5); ctx.lineTo(wx1, wy1);
          ctx.moveTo(wx0, wy0 + 0.5); ctx.lineTo(wx2, wy2);
          ctx.stroke();
        }

        /* cute pink nose & gentle :3 cat mouth */
        const [nx, ny, nz] = proj(0, 1.5 + py * 0.9, 10.6);
        if (nz > 0) {
          const nw = lerp(2.1, 1.35, ay);
          ctx.fillStyle = COL.nose;
          ctx.beginPath();
          ctx.moveTo(nx - nw, ny - 0.6);
          ctx.lineTo(nx + nw, ny - 0.6);
          ctx.lineTo(nx, ny + 1.25);
          ctx.closePath();
          ctx.fill();
          const mw = 2.1 * Math.max(0.35, ct);
          ctx.strokeStyle = 'rgba(116,58,36,0.52)'; ctx.lineWidth = 0.85; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(nx, ny + 1.2); ctx.lineTo(nx, ny + 2.3);
          ctx.moveTo(nx - mw, ny + 2.7); ctx.quadraticCurveTo(nx - mw * 0.45, ny + 3.7, nx, ny + 2.3);
          ctx.quadraticCurveTo(nx + mw * 0.45, ny + 3.7, nx + mw, ny + 2.7);
          ctx.stroke();
          if (cat.gift.active && cat.gift.carried) {
            const gDir = Math.abs(yaw) < 0.2 ? (cat.dir >= 0 ? 1 : -1) : Math.sign(yaw);
            ctx.save();
            ctx.translate(nx, ny + 2.6);
            ctx.scale(gDir * lerp(0.85, 1, ay), 1);
            ctx.rotate(0.16 + Math.sin(cat.tt * 5) * 0.05);
            drawGiftShape(cat.gift.kind);
            ctx.restore();
          }
        }

        /* two expressive eyes projected onto the head sphere (far eye smoothly tucks around the edge) */
        for (const side of [-1, 1]) {
          const [ex, ey, ez] = proj(side * 4.4, -1.2 + py * 0.85, 8.6);
          const vis = clamp((ez - 0.9) / 3.8, 0, 1);
          if (vis <= 0.04) continue;
          const sxE = lerp(0.36, 1, vis);
          if (purr) {
            ctx.fillStyle = 'rgba(255,138,160,0.34)';
            ctx.beginPath(); ctx.ellipse(ex + side * 0.6 * ct, ey + 2.8, 2.1 * sxE, 1.15, 0, 0, TAU); ctx.fill();
          }
          const wince = (cat.state === 'rainFlinch' || cat.rainDuck > 0) && cat.open < 0.35;
          if (wince) {
            /* eyes squeezed tightly shut (> <) while flinching from falling letters */
            ctx.strokeStyle = COL.pupil; ctx.lineWidth = 1.35; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            const inX = -side;
            ctx.beginPath();
            ctx.moveTo(ex - inX * 2.1 * sxE, ey - 1.55);
            ctx.lineTo(ex + inX * 1.9 * sxE, ey);
            ctx.lineTo(ex - inX * 2.1 * sxE, ey + 1.55);
            ctx.stroke();
          } else if (purr && cat.open < 0.55) {
            /* happy smiling ^ eyes while being stroked */
            ctx.strokeStyle = COL.pupil; ctx.lineWidth = 1.25; ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - 2.3 * sxE, ey + 0.6);
            ctx.quadraticCurveTo(ex, ey - 1.7, ex + 2.3 * sxE, ey + 0.6);
            ctx.stroke();
          } else if (cat.open > 0.14) {
            const erx = 2.85 * sxE, ery = 2.95 * cat.open;
            ctx.fillStyle = COL.eye;
            ctx.beginPath(); ctx.ellipse(ex, ey, erx, ery, 0, 0, TAU); ctx.fill();
            ctx.fillStyle = COL.pupil;
            const prx = (1.05 + 1.25 * cat.dil) * sxE, pry = 2.45 * cat.open;
            const pox = (yaw * 0.4 + cat.eyeX * 0.6) * sxE, poy = cat.eyeY * 0.75 * cat.open;
            ctx.beginPath(); ctx.ellipse(ex + pox, ey + poy, prx, pry, 0, 0, TAU); ctx.fill();
            /* dual catch-lights for warmth */
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            disc(ex + (0.95 + pox * 0.3) * sxE, ey - 0.95 * cat.open, 0.72 * Math.sqrt(sxE));
            ctx.fillStyle = 'rgba(255,255,255,0.65)';
            disc(ex - 0.75 * sxE, ey + 0.75 * cat.open, 0.38 * Math.sqrt(sxE));
          } else {
            ctx.strokeStyle = COL.pupil; ctx.lineWidth = 1.15; ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - 2.4 * sxE, ey);
            ctx.quadraticCurveTo(ex, ey + 1.6, ex + 2.4 * sxE, ey);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      function draw(_, s, left, top) {
        const bf = clamp(cat.f, -1, 1), ab = Math.abs(bf), cb = Math.sqrt(Math.max(0, 1 - bf * bf));
        if (!FLIGHT.has(cat.state)) {
          ctx.fillStyle = COL.shadow;
          const shW = lerp(16, 27, ab) * s * (pz.sit ? 0.8 : 1);
          ctx.beginPath(); ctx.ellipse(OX + bf * s * ((pz.hx + pz.sx) / 2), OY + 1 + cat.air, shW, 3.4 * s, 0, 0, TAU); ctx.fill();
        }
        if (cat.gift.active && !cat.gift.carried) drawDroppedGift(s, left, top);
        /* un-squashed 2.5D body projection: turns 180 deg smoothly through front view with full round volume */
        ctx.save();
        ctx.translate(OX, OY);
        ctx.scale(s, s);
        const by = cat.bob, bw = pz.bw * (1 + 0.03 * Math.sin(cat.br));
        const F = feet(), legsOn = pz.legs > 0.3;
        const hx = pz.hx * bf, hy = pz.hy + by, sx = pz.sx * bf, sy = pz.sy + by;
        const duckX = cat.rainDuckA > 0 ? -cat.rainDuckA * 5.5 : 0;
        const duckY = cat.rainDuckA > 0 ? Math.min(cat.rainDuckA * 9.5, Math.max(0, -11 - pz.ky)) : 0;
        const lg = cat.sw ? cat.sw.lunge : 0, kx = (pz.kx + lg * 3 + duckX) * bf, ky = pz.ky + by * 0.6 + lg * 1.5 + duckY;
        const midDepth = ((pz.hx + pz.sx) * 0.5) * cb;

        /* 4 legs in 3D (z3 along spine, x3 lateral offset) sorted by camera depth */
        const legList = legsOn ? [
          { z0: pz.hx, y0: hy, f: F.bf, side: 1, lat: 5.6, back: true },
          { z0: pz.sx, y0: sy, f: F.ff, side: 1, lat: 5.3, back: false },
          { z0: pz.hx, y0: hy, f: F.bn, side: -1, lat: 5.6, back: true },
          { z0: pz.sx, y0: sy, f: F.fn, side: -1, lat: 5.3, back: false }
        ].map(L => {
          const zMid = (L.z0 + L.f[0]) * 0.5;
          const depth = zMid * cb - L.side * L.lat * bf;
          const x0 = L.z0 * bf + L.side * L.lat * cb;
          const x1 = L.f[0] * bf + L.side * L.lat * cb;
          const near = depth >= midDepth;
          return { ...L, depth, x0, x1, y1: L.f[1], near };
        }).sort((a, b) => a.depth - b.depth) : [];

        tail(bf, cb);
        for (const L of legList) if (!L.near) leg(L.x0, L.y0, L.x1, L.y1, false, L.back, bf);

        /* sculpted organic feline torso (gentle back dip, tucked waist, seamless curved neck) */
        const ax = sx - hx, ay = sy - hy, len = Math.hypot(ax, ay) || 1, ux = ax / len, uy = ay / len;
        const sign = bf >= 0 ? 1 : -1;
        const nx = uy * sign, ny = -ux * sign;
        const hr = bw * (1.06 + 0.26 * pz.sit), sr = bw * 1.03;
        const standing = clamp(pz.legs, 0, 1) * (1 - pz.sit);
        const backDip = (-1.6 - 3.2 * pz.reach) * ab * standing + 1.5 * (1 - standing) * ab;
        const waistTuck = 2.6 * ab * standing;
        const torsoPath = () => {
          const hTx = hx + nx * hr, hTy = hy + ny * hr, sTx = sx + nx * sr, sTy = sy + ny * sr;
          const hBx = hx - nx * hr, hBy = hy - ny * hr, sBx = sx - nx * sr, sBy = sy - ny * sr;
          const mx = (hx + sx) * 0.5, my = (hy + sy) * 0.5;
          ctx.beginPath();
          ctx.moveTo(hTx, hTy);
          ctx.quadraticCurveTo(mx + nx * (bw + backDip), my + ny * (bw + backDip), sTx, sTy);
          ctx.lineTo(sBx, sBy);
          ctx.quadraticCurveTo(mx - nx * (bw - waistTuck), my - ny * (bw - waistTuck), hBx, hBy);
          ctx.closePath();
        };

        ctx.fillStyle = COL.fur;
        disc(hx, hy, hr);
        torsoPath(); ctx.fill();
        disc(sx, sy, sr);

        /* smooth curved neck & chest transition (no 90-degree nape notch behind the head) */
        const nBx = sx + nx * (sr * 0.92) - ux * 2, nBy = sy + ny * (sr * 0.92) - uy * 2;
        const nFx = sx - nx * (sr * 0.65) + ux * 5, nFy = sy - ny * (sr * 0.65) + uy * 5;
        const kBx = kx - 5.2 * bf, kBy = ky + 2.2;
        const kFx = kx + 4.4 * bf, kFy = ky + 3.8;
        ctx.beginPath();
        ctx.moveTo(nBx, nBy);
        ctx.quadraticCurveTo(lerp(nBx, kBx, 0.45) + 1.6 * bf, lerp(nBy, kBy, 0.55) + 1.2, kBx, kBy);
        ctx.lineTo(kFx, kFy);
        ctx.quadraticCurveTo(lerp(kFx, nFx, 0.5) + 2.2 * bf, lerp(kFy, nFy, 0.45), nFx, nFy);
        ctx.closePath();
        ctx.fill();

        if (COL.patches) {
          const shapes = [torsoPath, () => { ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); }, () => { ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); }];
          for (const shape of shapes) {
            ctx.save(); shape(); ctx.clip();
            for (const p of COL.patches) {
              ctx.fillStyle = p.c;
              const cx = hx + ax * p.t + nx * bw * p.n, cy = hy + ay * p.t + ny * bw * p.n;
              ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(4, len * p.w), bw * p.h, Math.atan2(ay, ax), 0, TAU); ctx.fill();
            }
            ctx.restore();
          }
        }
        /* soft belly cream sheen & gently curved, tapered tabby back stripes */
        if (ab > 0.2) {
          ctx.save();
          torsoPath(); ctx.clip();
          const fadeS = clamp((ab - 0.2) / 0.35, 0, 1);
          /* subtle warm cream under-belly glow */
          ctx.fillStyle = COL.cream;
          ctx.globalAlpha = 0.28 * fadeS * (1 - pz.sit * 0.5);
          const bMx = (hx + sx) * 0.5 - nx * (bw * 0.85), bMy = (hy + sy) * 0.5 - ny * (bw * 0.85);
          ctx.beginPath();
          ctx.ellipse(bMx, bMy, len * 0.46, bw * 0.34, Math.atan2(ay, ax), 0, TAU);
          ctx.fill();
          /* 3 softly curved tapered tabby markings */
          ctx.fillStyle = COL.stripe;
          ctx.globalAlpha = 0.9 * fadeS;
          for (const t of [0.22, 0.46, 0.7]) {
            const cx = hx + ax * t, cy = hy + ay * t;
            const tx0 = cx + nx * (bw * 1.18), ty0 = cy + ny * (bw * 1.18);
            const tx1 = cx + nx * (bw * 0.14) - ux * 2.4, ty1 = cy + ny * (bw * 0.14) - uy * 2.4;
            ctx.beginPath();
            ctx.moveTo(tx0 - ux * 2.1, ty0 - uy * 2.1);
            ctx.quadraticCurveTo(cx + nx * (bw * 0.65) - ux * 2.6, cy + ny * (bw * 0.65) - uy * 2.6, tx1, ty1);
            ctx.quadraticCurveTo(cx + nx * (bw * 0.65) + ux * 0.4, cy + ny * (bw * 0.65) + uy * 0.4, tx0 + ux * 2.1, ty0 + uy * 2.1);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        /* cream chest fluff (visible sitting OR as the chest rotates toward the viewer mid-turn!) */
        const chestVis = Math.max(pz.sit, cb * 0.85);
        if (chestVis > 0.25) {
          ctx.fillStyle = COL.cream;
          ctx.beginPath();
          ctx.ellipse(sx + 6 * bf, sy + lerp(1.5, 6, pz.sit * ab), lerp(5.4, 4.0, ab), lerp(5.2, 6.5, ab) * chestVis, -0.2 * bf, 0, TAU);
          ctx.fill();
        }

        if (legsOn) {
          for (const L of legList) if (L.near) leg(L.x0, L.y0, L.x1, L.y1, true, L.back, bf);
          if (cat.sw) swipeFx(bf, cb);
        } else {
          for (const side of [-1, 1]) {
            const px = (pz.sx + 7) * bf + side * 4.5 * cb;
            const prx = lerp(3.8, 5, ab);
            ctx.fillStyle = COL.fur;
            ctx.beginPath(); ctx.ellipse(px, -2.2, prx, 2.4, 0, 0, TAU); ctx.fill();
            ctx.fillStyle = COL.cream;
            ctx.beginPath(); ctx.ellipse(px + 0.9 * bf, -2.1, prx * 0.66, 1.85, 0, 0, TAU); ctx.fill();
          }
        }
        if (hasCollar) drawCollar(bf, ab, sign, kx, ky, nBx, nBy, nFx, nFy, kBx, kBy, kFx, kFy);
        ctx.restore();
        head(by, s, bf);
      }

      /* count playful direction reversals ("teasing wiggles") near the cat */
      function onPointerMove(e, now, dx, dy, step, sp) {
        if (isMessenger || MSG_STATES.has(cat.state) || cat.msgDashing || pk.on || pk.sad) return;
        if (M.has && step > 4 && sp > 35 && sp < 2600) {
          const h = headW();
          if (Math.hypot(e.clientX - h.x, e.clientY - h.y) < 300 * core.scale && !hit(e.clientX, e.clientY)) {
            if (dx * M.ldx + dy * M.ldy < -6) { cat.wiggles++; cat.wiggleAt = now; }
            M.ldx = dx; M.ldy = dy;
          }
        }
      }
      /* touch: a tap on the cat is a stroke, a tap elsewhere is something to look at */
      function onPointerDown(e) {
        if (e.pointerType !== 'touch' || cat.state === 'away' || MSG_STATES.has(cat.state) || cat.msgDashing) return;
        if (pk.sad || pk.cheer || core.picker.leaving) return;
        /* tapped on the picker: a tap for a button, not for the cat; tapped on the cat itself: it gets down */
        if (pk.on) {
          if (!(e.target && e.target.closest && e.target.closest('.pet-pick')) && hit(e.clientX, e.clientY, 22)) pickLeave();
          return;
        }
        const now = performance.now();
        if (hit(e.clientX, e.clientY, 22)) {
          if (!isMessenger && (GREET_STATES.has(cat.state) || cat.greetEntering || greet.pending)) {
            cancelGreeting();
            greet.done();
            set('sit', rnd(2.2, 4));
          }
          cat.pet += 0.8; cat.purrTo = now + 1600; cat.n.love = Math.min(1, cat.n.love + 0.05);
          if (cat.state === 'sleep') set('loaf', rnd(5, 9));
          if (chance(0.35)) { const h = headW(); puff('h', h.x, h.y - 14 * core.scale, 1.4); }
        } else if (GREET_ACTIVE.has(cat.state)) {
          cat.greetTarget = { x: e.clientX, y: e.clientY, src: 'tap' };
          cat.look = { x: e.clientX, y: e.clientY };
          cat.lookT = now + 800;
        } else if (cat.state !== 'sleep') { cat.look = { x: e.clientX, y: e.clientY }; cat.lookT = now + 800; }
      }

      return {
        pet: cat,
        decide,
        think,
        animate,
        draw,
        enter,
        onEnter,
        onSurfaceLost,
        onRain,
        onPointerMove,
        onPointerDown,
        sadLeave,
        cheer,
        destroy() { pickEnd(); pkSim = null; },
        debug: {
          cat, pz, hasCollar, startGreeting, startMessenger, startFetched, stalk, pounce, playBat, startle, rainHit, pk,
          /* pick('fox'): as if the picker were open with the mouse on that button (null: on none, false: closed) */
          pick(hoverId) {
            if (hoverId === false) { pkSim = null; return 'closed'; }
            if (!pkSim) pkSim = { hover: null };
            pkSim.hover = hoverId || null;
            if (!pk.on && !pk.sad) { pk.wasOpen = true; pk.want = true; pk.force = true; pk.openAt = -1e9; }
            return { on: pk.on, at: pk.at, state: cat.state };
          },
          /* a mouse click on that button, as the picker would ask: true if the cat caught it */
          pickClick: id => pickGuard(id),
          sad: (nextId = 'fox') => sadLeave(nextId),
          cheer
        }
      };
    }
  });
})();
