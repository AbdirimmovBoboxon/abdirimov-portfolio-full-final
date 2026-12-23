/* Boyqush: a dignified, calm "night watchman" owl that watches the page from its highest perches.
   Compact upright 2.5D silhouette with flat solid colours (zero gradients, blur, or shadows):
   plump egg/pear body, big round tufted head sitting straight on the shoulders (no neck) with a
   pale dark-rimmed facial disc, bold dark V-brow, two large forward-facing bright orange eyes,
   short downward-hooked dark beak, pale throat bib, warm buff chest with sparse V-chevrons,
   cloak-like folded wings with scalloped pale spots, feathered feet with dark talons gripping the
   perch edge, and very broad fingered wings in a 3/4 front-view silent flight/glide.
   One look: a warm tufted brown owl.
   Behaviours: still high-perch watching with up to ±180° 2.5D head yaw (showing the back of the
   head near ±180°), curious sideways head tilts, slow (often asynchronous) blinks, local-time
   day/night cycle (one-eye-half-open daytime doze vs wide-open active night eyes with a faint flat
   ring), silent swoop to carry a calm/drifting cursor up to the perch in its talons via core.flight
   + core.carry, click/tap feather puff (~1.3x capped, face unstretched) with stern brows, a rare real
   hunt (locks on with wide pupils and a head-bob, swoops silently, grips the cursor hard in its talons
   and flaps off with it to another corner; pulled free, it brakes, lands and tilts its head: "huh?"),
   small round reading glasses scanning .telemetry,
   strict #megafilm film critic on .depth/.reel frames (slow disapproving head shake or satisfied nod
   with vector stars), plus a quiet double hoot with flat acoustic wave arcs and a serene one-foot
   roost tuck. */
(() => {
  'use strict';
  const PC = window.PetCore;
  if (!PC || PC.reduced) return;

  const { TAU, MONO, rnd, clamp, lerp, damp, ease, chance, pickW } = PC;

  /* one owl: warm tufted brown owl tuned for crisp contrast on a dark page */
  const COATS = {
    tufted: {
      body: '#8a6646',
      bodyShade: '#634830',
      belly: '#e6d2b0',
      head: '#8a6646',
      crown: '#6d5038',
      disc: '#dcb98a',
      discRim: '#3b2a1c',
      wing: '#7a5a3e',
      wingDark: '#523b28',
      wingBar: '#e8d3ac',
      tail: '#6d5038',
      tailDark: '#47331f',
      fleck: '#4b3524',
      bib: '#f5ede0',
      tuft: '#634830',
      tuftLight: '#dcb98a',
      brow: '#3b2a1c',
      eyelid: '#ab8a62',
      eye: '#f28c1d',
      eyeOutline: '#1d1712',
      eyeRingNight: '#ffc06b',
      pupil: '#110e0c',
      beak: '#2b2522',
      beakDark: '#171311',
      footFeather: '#d6c2a2',
      talon: '#211c18'
    }
  };

  const COL = Object.assign({
    glasses: '#e6c878',
    starFill: '#f3d27a',
    starDim: '#6d7380',
    waveCol: '#dce4f0',
    moonPale: '#ebe5cf',
    moonRim: '#7f899c',
    moonGold: '#f5d061',
    moonMaria: '#dba93b',
    moonHalo: '#fae8a8',
    shadow: 'rgba(0,0,0,0.26)',
    ink: '238,240,244',
    lime: '#c9ef5c',
    heart: '#ff8aa0'
  }, COATS.tufted);

  /* single coat: ignore any ?coat= query value */
  const coatName = 'tufted';

  /* highest headings, hero card corners, film frames, telemetry & code blocks */
  const OWL_REST_SEL = 'main h1, main h2, .me, .shot, .depth, .reel, .telemetry, .term, .book';
  const READ_SEL = '.telemetry, .term';
  const CRITIC_SEL = '#megafilm .depth, #megafilm .reel, #megafilm .shot';
  const CRITIC_FALLBACK_SEL = '.depth, .reel';
  const READ_MARKS = ['ok', 'hmm', '200', '// ?'];

  const FLIGHT = new Set(['fly', 'swoopDown', 'swoopCarry', 'huntSwoop', 'huntCarry', 'huntBrake', 'greetFlyover', 'msgLeave', 'fetchedFly', 'pickFly', 'pickSad']);
  /* the hunt: perched lock-on, then three flying legs, then a perched ending */
  const HUNT_AIR = new Set(['huntSwoop', 'huntCarry', 'huntBrake']);
  const OFFSCREEN = new Set(['msgLeave', 'fetchedFly', 'pickSad']);
  /* the pet picker: it flies over, sits on its own button, or mantles over a rival's (placed by hand, not by the perch) */
  const PICK_STATES = new Set(['pickFly', 'pickSit', 'pickBlock']);
  /* states the core must not pull back onto the perch (flights, plus perched on the picker or drooping before the goodbye) */
  const CORE_FREE = new Set([...FLIGHT, 'pickSit', 'pickBlock', 'pickDroop']);
  const MOVE = new Set();
  const SLEEP = new Set();
  const MSG_STATES = new Set(['msgReact', 'msgCall', 'msgLeave']);
  const FETCHED_STATES = new Set(['fetchedFly', 'fetchedWait', 'fetchedHello']);
  const GREET_ACTIVE = new Set([
    'greetFlyover', 'greetTurn', 'greetBlink', 'greetBow', 'greetSettle', 'greetLong', 'fetchedHello'
  ]);
  const GREET_STATES = new Set([
    'greetWait', 'greetFlyover', 'greetTurn', 'greetBlink', 'greetBow', 'greetSettle', 'greetLong',
    'fetchedWait', 'fetchedHello'
  ]);
  const BUSY = new Set([
    'away', 'fly', 'swoopDown', 'swoopCarry', 'swoopRelease',
    'puff', 'happyFluff', 'read', 'critic', 'hoot', 'roost',
    'huntLock', 'huntSwoop', 'huntCarry', 'huntBrake', 'huntProud', 'huntPuzzled',
    'rainShield', 'rainWary',
    'greetWait', 'greetFlyover', 'greetTurn', 'greetBlink', 'greetBow', 'greetSettle', 'greetLong',
    'msgReact', 'msgCall', 'msgLeave',
    'fetchedFly', 'fetchedWait', 'fetchedHello',
    'pickFly', 'pickSit', 'pickBlock', 'pickDroop', 'pickSad', 'pickCheer'
  ]);
  const REST = new Set(['perch']);
  /* the picker's buttons, left to right (only for the debug picker when there is no real one) */
  const PICK_IDS = ['cat', 'fox', 'dog', 'hedgehog', 'owl'];

  function isCardEl(el) {
    if (!el || !el.classList) return false;
    return el.classList.contains('me')
      || el.classList.contains('shot')
      || el.classList.contains('depth')
      || el.classList.contains('reel');
  }

  function surfaceWeight(s, r) {
    const el = s && s.el;
    if (!el) return 1;
    let w = 1.5;
    if (el.tagName === 'H1') w = 9;
    else if (el.tagName === 'H2') w = 7;
    else if (el.classList) {
      if (el.classList.contains('me')) w = 8;
      else if (el.classList.contains('depth') || el.classList.contains('reel')) w = 5;
      else if (el.classList.contains('telemetry') || el.classList.contains('term')) w = 4.5;
      else if (el.classList.contains('shot')) w = 4;
    }
    if (r) {
      /* strong preference for the highest visible vantage points */
      const highBias = clamp(1.75 - r.y / Math.max(320, innerHeight), 0.45, 1.85);
      w *= highBias;
    }
    return w;
  }

  PC.start({
    id: 'owl',
    className: 'owl',
    width: 280,
    height: 240,
    ox: 140,
    oy: 172,
    canFly: true,
    canWalk: false,
    walkState: 'fly',
    restSel: OWL_REST_SEL,
    stepSel: OWL_REST_SEL,
    surfaceWeight,
    floorWeight: 0,
    defaultSpeed: 250,
    enterSpeed: 280,
    flightStates: CORE_FREE,
    moveStates: MOVE,
    sleepStates: SLEEP,
    offscreenStates: OFFSCREEN,
    trackScroll: true,
    trackBoxes: true,
    purrText: '',
    voice: 'Hoo-hoo!',
    sayY: 58,
    rainTop: 48,
    rainHalf: 28,
    colors: { ink: COL.ink, lime: COL.lime, heart: COL.heart },
    setup(core) {
      const {
        ctx, OX, OY, FLOOR, M, cursor, set, next,
        surf, surfRect, visible, watchSurface, onScreen, carry, flight, puff, disc,
        memory, greet, say, line, handoff, role, entry
      } = core;

      const isMessenger = role === 'messenger';
      let fetchedPending = !!(entry && entry.handoff);
      const SAY_Y_PERCH = 58;
      const SAY_Y_FLIGHT = 68;
      const _sayOpts = { y: SAY_Y_PERCH, hold: 2.6, text: undefined, sound: undefined };

      /* long-term moon phase rank in hoot arcs (strangers, messengers & fam < 2 have none) */
      const moonStage = (isMessenger || !memory.returning) ? 0
        : memory.fam >= 8 ? 3
        : memory.fam >= 4 ? 2
        : memory.fam >= 2 ? 1
        : 0;

      /* pre-allocated scratch structs (zero per-frame allocations) */
      const _rect = { x0: 0, x1: 0, y: 0 };
      const _talonAnchor = { x: 0, y: 0 };
      /* pre-allocated articulated wing-bone scratch state (wrist at 57%, zero allocations) */
      const _WB_WRIST = 0.57;
      const _WB_FILLET = 0.16;
      const _WB_SA = _WB_WRIST - _WB_FILLET;
      const _WB_SB = _WB_WRIST + _WB_FILLET;
      let _wbU1x = 1, _wbU1y = 0, _wbU2x = 1, _wbU2y = 0;
      let _wbL1 = 0, _wbL2 = 0;
      let _wbWx = 0, _wbWy = 0;
      let _wbAx = 0, _wbAy = 0, _wbBx = 0, _wbBy = 0;
      let _wbX = 0, _wbY = 0;
      function wbSet(spanLen, aIn, aOut) {
        _wbU1x = Math.cos(aIn);
        _wbU1y = Math.sin(aIn);
        _wbU2x = Math.cos(aOut);
        _wbU2y = Math.sin(aOut);
        _wbL1 = spanLen * _WB_WRIST;
        _wbL2 = spanLen * (1.02 - _WB_WRIST);
        _wbWx = _wbU1x * _wbL1;
        _wbWy = _wbU1y * _wbL1;
        const aFrac = _WB_SA / _WB_WRIST;
        _wbAx = _wbWx * aFrac;
        _wbAy = _wbWy * aFrac;
        const bDist = _wbL2 * (_WB_FILLET / (1 - _WB_WRIST));
        _wbBx = _wbWx + _wbU2x * bDist;
        _wbBy = _wbWy + _wbU2y * bDist;
      }
      function wbPt(s, c) {
        let bx, by, nx, ny;
        if (s <= _WB_SA) {
          const d = _wbL1 * (s / _WB_WRIST);
          bx = _wbU1x * d;
          by = _wbU1y * d;
          nx = -_wbU1y;
          ny = _wbU1x;
        } else if (s >= _WB_SB) {
          const d = _wbL2 * ((s - _WB_WRIST) / (1 - _WB_WRIST));
          bx = _wbWx + _wbU2x * d;
          by = _wbWy + _wbU2y * d;
          nx = -_wbU2y;
          ny = _wbU2x;
        } else {
          const t = (s - _WB_SA) / (_WB_SB - _WB_SA);
          const omt = 1 - t;
          bx = omt * omt * _wbAx + 2 * omt * t * _wbWx + t * t * _wbBx;
          by = omt * omt * _wbAy + 2 * omt * t * _wbWy + t * t * _wbBy;
          const tx = 2 * omt * (_wbWx - _wbAx) + 2 * t * (_wbBx - _wbWx);
          const ty = 2 * omt * (_wbWy - _wbAy) + 2 * t * (_wbBy - _wbWy);
          const inv = 1 / Math.max(0.001, Math.hypot(tx, ty));
          nx = -ty * inv;
          ny = tx * inv;
        }
        _wbX = bx + nx * c;
        _wbY = by + ny * c;
      }

      /* fixed pools for hoot acoustic waves, transient mono mark, and drifting night feather */
      const waves = Array.from({ length: 4 }, () => ({
        on: false, x: 0, y: 0, dir: 1, t: 0, life: 0.95
      }));
      const mark = { on: false, x: 0, y: 0, t: 0, life: 1.2, text: '' };
      const feather = { on: false, x: 0, y: 0, driftX: 0, rot: 0, baseRot: 0, t: 0, life: 3.8 };

      const owl = core.createPet({
        coat: coatName,
        now: 0,
        hourOverride: null,
        /* 2.5D head yaw in radians [-PI, +PI] (0 = front, +-PI = back of head) */
        headYaw: 0,
        headYawT: 0,
        headPitch: 0,
        headPitchT: 0,
        headTilt: 0,
        headTiltT: 0,
        tiltTimer: 0,
        eyeLookX: 0,
        eyeLookY: 0,
        lookLock: 0,
        /* independent eyelids for slow & async blinks + daytime one-eye doze */
        openL: 1,
        openR: 1,
        blinkCD: rnd(3.0, 6.0),
        blinkL: 0,
        blinkR: 0,
        blinkDelayR: 0,
        dozeAmt: 0,
        dozeEye: 1,
        dozeSnoreCD: rnd(4.0, 7.0),
        nightGlow: 0,
        /* body posture, flight & reactions */
        flyDir: 1,
        bodyPitch: 0,
        wingSpread: 0,
        glideAmt: 0,
        tailFan: 0,
        puffAmt: 0,
        sternAmt: 0,
        glassesAmt: 0,
        roostAmt: 0,
        roostSide: 1,
        mantleAmt: 0,
        bowAmt: 0,
        greetGlowAmt: 0,
        beakOpen: 0,
        sqY: 1,
        /* flight callback */
        postFlight: null,
        postMeta: null,
        /* returning-visitor greeting state */
        greetEntering: false,
        greetTarget: null,
        greetViewer: false,
        greetMode: null,
        greetDest: null,
        greetFlyoverLeg: 0,
        greetAwayDir: 1,
        greetStartYaw: 0,
        greetTargetYaw: 0,
        greetTargetPitch: 0,
        greetHootCount: 0,
        greetLongMarked: false,
        greetSaid: false,
        greetFeatherDropped: false,
        /* messenger & fetched state */
        msgSide: 'right',
        msgDir: 1,
        msgTargetYaw: 0,
        msgTargetPitch: 0,
        msgHootCount: 0,
        msgCalled: false,
        msgHandedOff: false,
        fetchedActive: false,
        /* swoop carry tracking */
        swoopHomeSurf: null,
        swoopHomeX: 0,
        swoopTargetX: 0,
        swoopTargetY: 0,
        swoopHasMouse: false,
        /* reading glasses scanning */
        readPhase: 0,
        readMarkCD: 0.9,
        readMarkIdx: 0,
        /* film critic state */
        criticVerdict: 'shake',
        criticFaceDir: 1,
        criticPhase: 0,
        criticStarsOn: false,
        /* hoot state */
        hootStep: 0,
        hootT: 0,
        /* letter-rain umbrella shield & wary look */
        rainSide: 1,
        rainAway: 1,
        rainFlinchT: 0,
        rainFlinchAmt: 0,
        rainWaryT: 0,
        rainWakeHop: 0,
        /* pointer stillness & cooldowns */
        mLastX: -1e4,
        mLastY: -1e4,
        mIdle: 0,
        coolSwoop: 0,
        /* the hunt: first one no sooner than ~12 s into the visit */
        coolHunt: rnd(18, 45),
        huntClock: 0,
        huntLastCorner: -1,
        huntTug: 0,
        huntStrain: 0,
        strainPhase: 0,
        pupilWide: 0,
        huntBob: 0,
        huntBobX: 0,
        huntBlinks: 0,
        huntHoot: false,
        coolTilt: 0,
        coolScroll: 0,
        coolRead: 0,
        coolCritic: 0,
        coolHoot: 0,
        coolRoost: 0,
        /* the pet picker: one episode per opening (pickDone), the button it is on or going to, the steady hover */
        pickActive: false,
        pickDone: false,
        pickSim: null,
        pickTarget: 'owl',
        pickHeld: false,
        pickHov: null,
        pickHovT: 0,
        pickAwayT: 0,
        pickIdleT: 0,
        pickRectAt: 0,
        pickNodT: 0,
        pickNodPh: 0,
        pickNodY: 0,
        pickMantle: 0,
        pickHuffT: 0,
        pickCaught: false,
        pickCatchAt: -1e9,
        pickSaidMe: false,
        pickSaidNo: false,
        pickSadDir: 1,
        pickSadDur: 1.6,
        n: { energy: rnd(0.55, 0.9), bored: 0.15 }
      });
      /* it was called: it comes at once */
      if (fetchedPending) owl.dur = 0.3;

      const pz = {
        headYaw: 0,
        headPitch: 0,
        headTilt: 0,
        openL: 1,
        openR: 1,
        nightGlow: 0,
        doze: 0,
        puff: 0,
        stern: 0,
        wingSpread: 0,
        pupilWide: 0,
        strain: 0,
        huntBob: 0,
        flapPhase: 0,
        flightPhase: 'idle',
        glasses: 0,
        roost: 0,
        mantle: 0,
        bow: 0,
        beak: 0,
        sqY: 1,
        verdict: '',
        rainFlinch: 0,
        rainWary: 0,
        pickMantle: 0,
        moonStage
      };

      function currentHour() {
        return owl.hourOverride != null ? owl.hourOverride : core.hour();
      }
      function isNight() {
        const h = currentHour();
        return h >= 20 || h < 6;
      }

      /* initialize nightGlow immediately on first frame */
      owl.nightGlow = isNight() ? 1 : 0;

      function headW() {
        const s = core.scale;
        return { x: owl.x, y: owl.y - 30.5 * s };
      }

      function hit(x, y, pad = 10) {
        const s = core.scale;
        const puffMul = 1 + owl.puffAmt * 0.25;
        return x >= owl.x - 21 * puffMul * s - pad && x <= owl.x + 21 * puffMul * s + pad
          && y >= owl.y - 50 * s - pad && y <= owl.y + 6 * s + pad;
      }

      /* ---------- Transient pool helpers (zero allocations) ---------- */
      function spawnWave(lx, ly, dir) {
        for (let i = 0; i < waves.length; i++) {
          const w = waves[i];
          if (!w.on) {
            w.on = true;
            w.x = lx;
            w.y = ly;
            w.dir = dir >= 0 ? 1 : -1;
            w.t = 0;
            w.life = 0.92;
            return;
          }
        }
      }

      function showMark(lx, ly, text, life = 1.25) {
        mark.on = true;
        mark.x = lx;
        mark.y = ly;
        mark.t = 0;
        mark.life = life;
        mark.text = text;
      }

      function clearSleepParticles() {
        for (let i = core.parts.length - 1; i >= 0; i--) {
          if (core.parts[i].k === 'z') core.parts.splice(i, 1);
        }
      }

      function clearTransient(keepEffects) {
        clearSleepParticles();
        if (!keepEffects) {
          for (let i = 0; i < waves.length; i++) waves[i].on = false;
          mark.on = false;
        }
        owl.criticStarsOn = false;
        owl.postFlight = null;
        owl.postMeta = null;
        owl.rainFlinchT = 0;
        owl.rainFlinchAmt = 0;
        owl.rainWakeHop = 0;
      }

      function dropFeather(towardX) {
        const side = towardX != null && Math.abs(towardX - owl.x) > 16 * core.scale
          ? Math.sign(towardX - owl.x)
          : (owl.greetAwayDir >= 0 ? 1 : -1);
        feather.on = true;
        feather.x = side * 12;
        feather.y = -16;
        feather.driftX = side * 5.2;
        feather.baseRot = side * 0.22;
        feather.rot = feather.baseRot;
        feather.t = 0;
        feather.life = 3.8;
        owl.greetFeatherDropped = true;
      }

      function sayOwl(key, opts) {
        const flying = FLIGHT.has(owl.state) || owl.wingSpread >= 0.08;
        _sayOpts.y = opts && opts.y != null ? opts.y : (flying ? SAY_Y_FLIGHT : SAY_Y_PERCH);
        _sayOpts.hold = opts && opts.hold != null ? opts.hold : 2.6;
        _sayOpts.text = opts && opts.text ? opts.text : undefined;
        _sayOpts.sound = opts && opts.sound ? opts.sound : undefined;
        return say(key, _sayOpts);
      }

      function cancelGreeting(keepEffects) {
        owl.greetEntering = false;
        owl.greetTarget = null;
        owl.greetViewer = false;
        owl.greetMode = null;
        owl.greetDest = null;
        owl.greetFlyoverLeg = 0;
        owl.greetHootCount = 0;
        owl.greetLongMarked = false;
        owl.greetSaid = false;
        owl.fetchedActive = false;
        owl.mantleAmt = 0;
        owl.bowAmt = 0;
        owl.greetGlowAmt = 0;
        owl.plan = [];
        if (!keepEffects) {
          owl.glassesAmt = 0;
          mark.on = false;
        }
      }

      function computeGreetFace(target) {
        if (!target || owl.greetViewer) {
          return { yaw: 0, pitch: 0.02 };
        }
        const a = computeHeadTarget(target.x, target.y);
        return {
          yaw: clamp(a.yaw, -0.88, 0.88),
          pitch: clamp(a.pitch, -0.24, 0.30)
        };
      }

      function finishGreeting(toRoost) {
        const tgt = owl.greetTarget;
        const featherX = tgt && !owl.greetViewer ? tgt.x : null;
        const roostSide = owl.greetAwayDir >= 0 ? 1 : -1;
        const canDropFeather = !isMessenger && memory.returning && memory.fam >= 4 && isNight() && !owl.greetFeatherDropped;
        cancelGreeting(true);
        greet.done();
        if (canDropFeather) {
          dropFeather(featherX);
        }
        if (toRoost) {
          owl.roostSide = roostSide;
          owl.roostAmt = Math.max(owl.roostAmt, 0.88);
          owl.coolRoost = rnd(14, 24);
          set('roost', rnd(5.5, 9.5));
        } else {
          set('perch', isNight() ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
        }
      }

      function startGreetTurn() {
        const a = computeGreetFace(owl.greetTarget);
        owl.greetTargetYaw = a.yaw;
        owl.greetTargetPitch = a.pitch;
        owl.wingSpread = 0;
        owl.glideAmt = 0;
        owl.mantleAmt = 0;
        owl.bowAmt = 0;
        owl.glassesAmt = 0;
        owl.blinkL = 0;
        owl.blinkR = 0;
        owl.blinkDelayR = 0;
        if (owl.greetMode === 'tier3') owl.greetGlowAmt = 1;
        const dur = owl.greetMode === 'tier1' ? 0.90
          : owl.greetMode === 'tier3' ? 0.68
          : 0.95;
        set('greetTurn', dur);
      }

      function startGreetBlink() {
        owl.blinkL = 0;
        owl.blinkR = 0;
        owl.blinkDelayR = 0;
        owl.headTiltT = 0;
        if (!owl.greetSaid) {
          owl.greetSaid = true;
          sayOwl(line());
        }
        set('greetBlink', 0.85);
      }

      function startGreetBow() {
        const a = computeGreetFace(owl.greetTarget);
        owl.greetTargetYaw = a.yaw;
        owl.greetTargetPitch = a.pitch;
        owl.greetHootCount = 0;
        owl.blinkL = 0;
        owl.blinkR = 0;
        owl.blinkDelayR = 0;
        owl.headTiltT = 0;
        set('greetBow', owl.greetMode === 'tier3' ? 1.56 : 1.45);
      }

      function startGreetSettle() {
        owl.roostSide = owl.greetAwayDir >= 0 ? 1 : -1;
        owl.headTiltT = 0;
        owl.headPitchT = 0.04;
        set('greetSettle', owl.greetMode === 'tier3' ? 0.34 : 0.44);
      }

      function startGreetLong() {
        const a = computeGreetFace(owl.greetTarget);
        owl.greetTargetYaw = a.yaw;
        owl.greetTargetPitch = a.pitch;
        owl.greetHootCount = 0;
        owl.greetLongMarked = false;
        owl.wingSpread = 0;
        owl.glideAmt = 0;
        owl.mantleAmt = 0;
        owl.bowAmt = 0;
        owl.glassesAmt = 0;
        owl.dozeAmt = 0;
        owl.openL = 1;
        owl.openR = 1;
        owl.blinkL = 0;
        owl.blinkR = 0;
        owl.blinkDelayR = 0;
        set('greetLong', 3.78);
      }

      function startGreeting(target, fromFetched) {
        ensureOnScreen();
        abortFlightAndCarry();
        clearTransient(false);
        const sc = core.scale;
        const tgt = target || { x: owl.x, y: owl.y + 120 * sc, src: 'viewer' };
        owl.plan = [];
        owl.air = 0;
        owl.puffAmt = 0;
        owl.sternAmt = 0;
        owl.roostAmt = 0;
        owl.glassesAmt = 0;
        owl.mantleAmt = 0;
        owl.bowAmt = 0;
        owl.greetGlowAmt = 0;
        owl.blinkL = 0;
        owl.blinkR = 0;
        owl.blinkDelayR = 0;
        owl.greetEntering = false;
        owl.greetSaid = false;
        owl.greetTarget = tgt;
        owl.greetViewer = tgt.src === 'viewer';
        owl.greetMode = memory.longing === 'long' ? 'long'
          : memory.tier >= 3 ? 'tier3'
          : memory.tier === 2 ? 'tier2'
          : 'tier1';
        owl.look = { x: tgt.x, y: tgt.y };
        owl.lookT = owl.now;

        const homeDest = (!owl.surf.floor && onScreen(owl.surf))
          ? { surf: owl.surf, x: owl.x, y: owl.y }
          : pickHighCornerPos(
              flight.pickPerch({ sel: OWL_REST_SEL, exclude: null, mode: 'highest', allowFloor: true }),
              false
            );
        owl.greetDest = homeDest;

        const awayDir = Math.abs(owl.headYaw) >= 1.85
          ? (owl.headYaw >= 0 ? 1 : -1)
          : (owl.flyDir || (owl.x > innerWidth * 0.5 ? 1 : -1));
        owl.greetAwayDir = awayDir;

        if (owl.greetMode === 'tier3') {
          /* low silent fly-over past you before rising back to its high perch */
          let passX, passY;
          if (!owl.greetViewer) {
            const dx = tgt.x - owl.x;
            const sweepDir = Math.abs(dx) > 36 * sc
              ? Math.sign(dx)
              : (tgt.x > innerWidth * 0.5 ? -1 : 1);
            passX = clamp(tgt.x + sweepDir * 72 * sc, 54, innerWidth - 54);
            const belowPerch = owl.y + 56 * sc;
            passY = tgt.y > owl.y + 20 * sc
              ? clamp(Math.max(tgt.y - 34 * sc, belowPerch), core.headerB + 74 * sc, innerHeight - 62 * sc)
              : clamp(tgt.y + 30 * sc, core.headerB + 78 * sc, innerHeight - 62 * sc);
            if (Math.hypot(passX - owl.x, passY - owl.y) < 72 * sc) {
              passX = clamp(owl.x - sweepDir * 112 * sc, 54, innerWidth - 54);
            }
          } else {
            const sweepDir = owl.x > innerWidth * 0.5 ? -1 : 1;
            passX = clamp(owl.x + sweepDir * Math.min(180 * sc, innerWidth * 0.28), 54, innerWidth - 54);
            passY = clamp(owl.y + 88 * sc, core.headerB + 100 * sc, innerHeight * 0.58);
          }
          const ok = flight.start(
            { x: passX, y: passY },
            {
              style: 'glide',
              speed: 360,
              minDur: 0.42,
              maxDur: 0.58,
              arc: 12,
              flapRate: 2.9,
              retarget: false,
              marginTop: core.headerB + 42 * sc
            }
          );
          if (ok) {
            owl.greetFlyoverLeg = 0;
            owl.flyDir = flight.dir || owl.dir || 1;
            owl.wingSpread = Math.max(owl.wingSpread, 0.78);
            owl.glideAmt = 0.35;
            owl.dozeAmt = 0;
            owl.openL = 1;
            owl.openR = 1;
            owl.sqY = 0.92;
            set('greetFlyover');
            return true;
          }
        }

        if (owl.greetMode === 'long') {
          owl.greetStartYaw = fromFetched ? owl.headYaw : (Math.abs(owl.headYaw) >= 2.2 ? owl.headYaw : awayDir * 2.95);
          owl.headYaw = owl.greetStartYaw;
          startGreetLong();
          return true;
        }

        owl.greetStartYaw = fromFetched ? owl.headYaw : (Math.abs(owl.headYaw) >= 1.8 ? owl.headYaw : awayDir * 2.45);
        owl.headYaw = owl.greetStartYaw;
        startGreetTurn();
        return true;
      }

      /* ---------- Messenger: spot visitor, call their pet, swivel to exit side, fly off & handoff ---------- */
      function startMsgReact(target) {
        ensureOnScreen();
        abortFlightAndCarry();
        cursor.release();
        cancelGreeting(false);
        clearTransient(false);
        const sc = core.scale;
        const cp = cursor.pos();
        const tgt = target || (cp
          ? { x: cp.x, y: cp.y, src: 'cursor' }
          : { x: owl.x, y: owl.y + 120 * sc, src: 'viewer' });
        const side = owl.x <= innerWidth * 0.5 ? 'left' : 'right';
        owl.msgSide = side;
        owl.msgDir = side === 'left' ? -1 : 1;
        owl.msgCalled = false;
        owl.msgHandedOff = false;
        owl.msgHootCount = 0;
        const a = tgt.src === 'viewer'
          ? { yaw: 0, pitch: 0.02 }
          : computeHeadTarget(tgt.x, tgt.y);
        owl.msgTargetYaw = clamp(a.yaw, -1.15, 1.15);
        owl.msgTargetPitch = clamp(a.pitch, -0.25, 0.28);
        owl.plan = [];
        owl.air = 0;
        owl.wingSpread = 0;
        owl.glideAmt = 0;
        owl.dozeAmt = 0;
        owl.roostAmt = 0;
        owl.glassesAmt = 0;
        owl.sternAmt = 0;
        owl.mantleAmt = 0;
        owl.bowAmt = 0;
        owl.greetGlowAmt = 0;
        owl.blinkL = 0;
        owl.blinkR = 0;
        owl.blinkDelayR = 0;
        owl.openL = 1;
        owl.openR = 1;
        owl.puffAmt = 0.24;
        owl.sqY = 0.94;
        owl.headYawT = owl.msgTargetYaw;
        owl.headPitchT = owl.msgTargetPitch;
        owl.headTiltT = -owl.msgDir * 0.26;
        owl.look = { x: tgt.x, y: tgt.y };
        owl.lookT = owl.now;
        set('msgReact', 0.65);
        return true;
      }

      function startMsgCall() {
        const hold = 2.6;
        const total = sayOwl('call', { hold });
        const leaveAt = total > 0 ? clamp(total - hold - 0.3 + 1.2, 2.4, 7.0) : 3.4;
        owl.msgCalled = true;
        owl.msgHootCount = 1;
        owl.beakOpen = 0.78;
        owl.headYawT = owl.msgTargetYaw;
        owl.headPitchT = owl.msgTargetPitch - 0.12;
        owl.headTiltT = 0;
        const wDir = owl.msgDir;
        spawnWave(wDir * 16, -29, wDir);
        set('msgCall', leaveAt);
      }

      function startMsgLeave() {
        abortFlightAndCarry();
        cursor.release();
        clearTransient(true);
        owl.plan = [];
        owl.air = 0;
        owl.dozeAmt = 0;
        owl.puffAmt = 0;
        owl.sternAmt = 0;
        owl.roostAmt = 0;
        owl.glassesAmt = 0;
        owl.mantleAmt = 0;
        owl.bowAmt = 0;
        owl.greetGlowAmt = 0;
        owl.openL = 1;
        owl.openR = 1;
        owl.sqY = 0.92;
        const sc = core.scale;
        const side = owl.msgSide === 'left' || owl.msgSide === 'right'
          ? owl.msgSide
          : (owl.x <= innerWidth * 0.5 ? 'left' : 'right');
        owl.msgSide = side;
        owl.msgDir = side === 'left' ? -1 : 1;
        const tx = side === 'left' ? -160 : innerWidth + 160;
        const ty = clamp(owl.y - 42 * sc, core.headerB + 42 * sc, innerHeight - 64 * sc);
        flight.start(
          { x: tx, y: ty },
          {
            style: 'flap',
            speed: 440,
            minDur: 0.55,
            maxDur: 1.45,
            arc: 24 * sc,
            flapRate: 3.6,
            retarget: false,
            marginTop: core.headerB + 32 * sc,
            marginSide: -180
          }
        );
        owl.flyDir = owl.msgDir;
        owl.dir = owl.msgDir;
        owl.wingSpread = Math.max(owl.wingSpread, 0.85);
        owl.glideAmt = 0;
        set('msgLeave', 3.5);
      }

      function completeMsgHandoff() {
        if (owl.msgHandedOff) return;
        owl.msgHandedOff = true;
        abortFlightAndCarry();
        cursor.release();
        greet.done();
        handoff(owl.msgSide || (owl.x <= innerWidth * 0.5 ? 'left' : 'right'));
      }

      /* ---------- Fetched: fast deep-wing flight in from core.entry.from, perch near visitor, greet ---------- */
      function startFetchedHello(target) {
        ensureOnScreen();
        abortFlightAndCarry();
        clearTransient(false);
        const sc = core.scale;
        const tgt = target || { x: owl.x, y: owl.y + 120 * sc, src: 'viewer' };
        owl.plan = [];
        owl.air = 0;
        owl.wingSpread = 0;
        owl.glideAmt = 0;
        owl.dozeAmt = 0;
        owl.sternAmt = 0;
        owl.roostAmt = 0;
        owl.glassesAmt = 0;
        owl.greetGlowAmt = 0;
        owl.blinkL = 0;
        owl.blinkR = 0;
        owl.blinkDelayR = 0;
        owl.openL = 1;
        owl.openR = 1;
        owl.greetTarget = tgt;
        owl.greetViewer = tgt.src === 'viewer';
        const a = computeGreetFace(tgt);
        owl.greetTargetYaw = a.yaw;
        owl.greetTargetPitch = a.pitch;
        owl.greetAwayDir = owl.flyDir || 1;
        owl.greetHootCount = 0;
        owl.greetSaid = false;
        owl.puffAmt = 0.32;
        owl.sqY = 0.93;
        owl.headTiltT = -owl.greetAwayDir * 0.22;
        owl.look = { x: tgt.x, y: tgt.y };
        owl.lookT = owl.now;
        puff('h', owl.x, owl.y - 49 * sc, 1.35);
        set('fetchedHello', 1.65);
        return true;
      }

      function startFetchedGreet(target) {
        owl.fetchedActive = false;
        if (memory.returning) {
          startGreeting(target, true);
        } else {
          startFetchedHello(target);
        }
      }

      function onFetchedLanded() {
        owl.wingSpread = 0;
        owl.glideAmt = 0;
        owl.sqY = 0.90;
        owl.headYawT = 0;
        owl.headPitchT = 0.04;
        if (greet.pending) {
          const gt = greet.sight();
          if (gt) {
            startFetchedGreet(gt);
            return;
          }
          set('fetchedWait', 4.0);
        } else if (owl.fetchedActive) {
          const cp = cursor.pos();
          const gt = cp
            ? { x: cp.x, y: cp.y, src: 'cursor' }
            : { x: owl.x, y: Math.max(core.headerB + 40, owl.y - 160 * core.scale), src: 'viewer' };
          startFetchedGreet(gt);
        } else {
          set('perch', isNight() ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
        }
      }

      function enterFetched(fromOverride) {
        cancelGreeting();
        feather.on = false;
        abortFlightAndCarry();
        clearTransient();
        const sc = core.scale;
        const from = fromOverride === 'left' || fromOverride === 'right'
          ? fromOverride
          : (entry && entry.from === 'right' ? 'right' : 'left');
        const left = from === 'left';
        const cp = cursor.pos();
        const nearX = cp ? cp.x : innerWidth * 0.5;
        const nearY = cp ? cp.y : innerHeight * 0.35;
        let dest = flight.pickPerch({
          sel: OWL_REST_SEL,
          exclude: null,
          mode: cp ? 'nearest' : 'highest',
          fromX: nearX,
          fromY: nearY,
          allowFloor: true
        });
        if (!dest) {
          const F = surfRect(FLOOR, _rect);
          dest = { surf: FLOOR, x: clamp(nearX, F.x0 + 48, F.x1 - 48), y: F.y };
        }
        const startX = left ? -64 : innerWidth + 64;
        const startY = clamp(dest.y - 48 * sc, core.headerB + 46, innerHeight * 0.55);
        owl.x = startX;
        owl.y = owl.gy = startY;
        owl.air = 0;
        owl.dir = owl.f = owl.flyDir = left ? 1 : -1;
        owl.headYaw = owl.headYawT = owl.flyDir * 0.36;
        owl.plan = [];
        owl.dozeAmt = 0;
        owl.puffAmt = 0;
        owl.sternAmt = 0;
        owl.roostAmt = 0;
        owl.glassesAmt = 0;
        owl.mantleAmt = 0;
        owl.bowAmt = 0;
        owl.greetGlowAmt = 0;
        owl.openL = 1;
        owl.openR = 1;
        owl.sqY = 0.92;
        owl.fetchedActive = true;
        const ok = flight.start(
          { surf: dest.surf, x: dest.x },
          {
            style: 'flap',
            speed: 430,
            minDur: 0.48,
            maxDur: 1.05,
            arc: 28 * sc,
            flapRate: 4.2,
            retarget: true,
            retargetSel: OWL_REST_SEL,
            marginTop: core.headerB + 42 * sc,
            marginSide: -90
          }
        );
        if (!ok) {
          owl.surf = dest.surf;
          owl.x = dest.x;
          owl.y = owl.gy = dest.y;
          onFetchedLanded();
          return true;
        }
        owl.flyDir = flight.dir || owl.dir || 1;
        owl.wingSpread = 0.92;
        owl.glideAmt = 0;
        set('fetchedFly');
        return true;
      }

      function handleSight(gt) {
        if (isMessenger) {
          startMsgReact(gt);
          return true;
        }
        if (owl.fetchedActive) {
          startFetchedGreet(gt);
          return true;
        }
        greet.done();
        startGreeting(gt);
        return true;
      }

      function abortFlightAndCarry() {
        if (carry.active) carry.drop();
        if (flight.active) flight.cancel();
      }

      function pickHighCornerPos(p, preferCorner) {
        if (!p || !p.surf || p.surf.floor) return p;
        const r = surfRect(p.surf, _rect);
        if (!r) return p;
        const span = r.x1 - r.x0;
        if (span < 48) return p;
        const pad = clamp(18, 0, span * 0.4);
        if (preferCorner || isCardEl(p.surf.el)) {
          const leftCorner = Math.abs(owl.x - r.x0) < Math.abs(owl.x - r.x1)
            ? chance(0.65)
            : chance(0.35);
          p.x = leftCorner
            ? lerp(r.x0 + pad, r.x1 - pad, rnd(0.04, 0.14))
            : lerp(r.x0 + pad, r.x1 - pad, rnd(0.86, 0.96));
        }
        return p;
      }

      function ensureOnScreen() {
        if (owl.state !== 'away') return;
        const p = pickHighCornerPos(
          flight.pickPerch({ sel: OWL_REST_SEL, exclude: null, mode: 'highest', allowFloor: true }),
          false
        );
        if (p) {
          owl.surf = p.surf;
          owl.x = p.x;
          owl.y = owl.gy = p.y;
        } else {
          const F = surfRect(FLOOR, _rect);
          owl.surf = FLOOR;
          owl.x = clamp(innerWidth * 0.5, F.x0 + 48, F.x1 - 48);
          owl.y = owl.gy = F.y;
        }
        owl.air = 0;
        owl.dir = owl.f = owl.flyDir = 1;
        owl.headYaw = owl.headYawT = 0;
        owl.wingSpread = 0;
        owl.puffAmt = 0;
        owl.sternAmt = 0;
        owl.glassesAmt = 0;
        owl.roostAmt = 0;
        owl.dozeAmt = 0;
      }

      /* ---------- Silent Glide Launcher (uses core.flight) ---------- */
      function launchGlideTo(target, opts, postAction, postMeta) {
        abortFlightAndCarry();
        if (postAction !== 'greetWait' && (GREET_STATES.has(owl.state) || owl.greetEntering)) {
          cancelGreeting();
          greet.done();
        }
        clearTransient();
        owl.plan = [];
        owl.air = 0;
        owl.dozeAmt = 0;
        owl.puffAmt = 0;
        owl.sternAmt = 0;
        owl.roostAmt = 0;
        owl.glassesAmt = 0;
        owl.mantleAmt = 0;
        owl.bowAmt = 0;
        owl.greetGlowAmt = 0;
        owl.sqY = 0.92;
        const o = Object.assign({
          style: 'glide',
          speed: 275,
          flapRate: 2.8,
          retargetSel: OWL_REST_SEL,
          marginTop: core.headerB + 42 * core.scale
        }, opts);
        if (!flight.start(target, o)) return false;
        owl.flyDir = flight.dir || owl.dir || 1;
        owl.postFlight = postAction || null;
        owl.postMeta = postMeta != null ? postMeta : null;
        owl.wingSpread = Math.max(owl.wingSpread, 0.72);
        owl.glideAmt = 0.25;
        set('fly');
        return true;
      }

      /* ---------- Entrance: silent glide in from an upper side onto the highest perch ---------- */
      function enter() {
        cancelGreeting();
        feather.on = false;
        if (fetchedPending) {
          fetchedPending = false;
          enterFetched();
          return;
        }
        const left = chance(0.5);
        const dest = pickHighCornerPos(
          flight.pickPerch({ sel: OWL_REST_SEL, exclude: null, mode: 'highest', allowFloor: true }),
          false
        );
        const startX = left ? -42 : innerWidth + 42;
        const startY = clamp(dest.y - rnd(55, 115) * core.scale, core.headerB + 46, innerHeight * 0.45);
        owl.x = startX;
        owl.y = owl.gy = startY;
        owl.air = 0;
        owl.dir = owl.f = owl.flyDir = left ? 1 : -1;
        owl.headYaw = owl.headYawT = owl.flyDir * 0.36;
        if (!isMessenger && memory.returning && greet.pending) {
          owl.greetEntering = true;
          launchGlideTo({ surf: dest.surf, x: dest.x }, { speed: 270, style: 'glide' }, 'greetWait');
          return;
        }
        launchGlideTo({ surf: dest.surf, x: dest.x }, { speed: 270, style: 'glide' }, 'perch');
      }

      function onFly(step) {
        launchGlideTo({ surf: step.s, x: step.x }, { speed: step.spd || 275, style: 'glide' }, null);
      }

      function glideToNextVisible() {
        const dest = pickHighCornerPos(
          flight.pickPerch({
            sel: OWL_REST_SEL,
            exclude: owl.surf,
            mode: 'highest',
            fromX: owl.x,
            fromY: clamp(owl.y, core.headerB + 64, innerHeight - 64),
            allowFloor: true
          }),
          false
        );
        if (!dest) return false;
        owl.coolScroll = 1.0;
        return launchGlideTo({ surf: dest.surf, x: dest.x }, { speed: 285, style: 'glide' }, 'perch');
      }

      function onSurfaceLost() {
        if (owl.state === 'swoopDown' || owl.state === 'swoopCarry' || owl.state === 'msgLeave' || owl.state === 'fetchedFly') return true;
        if (owl.state === 'msgReact' || owl.state === 'msgCall') {
          if (owl.msgCalled && owl.st >= 1.4) startMsgLeave();
          return true;
        }
        if (GREET_STATES.has(owl.state) || owl.greetEntering) {
          cancelGreeting();
          greet.done();
        }
        if (glideToNextVisible()) return true;
        return false;
      }

      /* ---------- Behaviour 1a: Glide to a high perch (perch('high'|sel)) ---------- */
      function perch(arg) {
        ensureOnScreen();
        if (typeof arg === 'string' && arg && arg !== 'high') {
          const el = document.querySelector(arg);
          if (el) {
            const sf = surf(el);
            const r = surfRect(sf, _rect);
            if (r) {
              const p = pickHighCornerPos({ surf: sf, x: (r.x0 + r.x1) * 0.5, y: r.y }, false);
              return launchGlideTo({ surf: p.surf, x: p.x }, { speed: 275, style: 'glide' }, 'perch');
            }
          }
        }
        let dest = flight.pickPerch({
          sel: OWL_REST_SEL,
          exclude: owl.surf,
          mode: 'highest',
          allowFloor: false
        });
        if (!dest) {
          /* only one high perch visible: glide cleanly to its opposite end/corner */
          const r = surfRect(owl.surf, _rect);
          if (r && r.x1 - r.x0 > 60) {
            const mid = (r.x0 + r.x1) * 0.5;
            const nx = owl.x <= mid ? lerp(r.x0 + 18, r.x1 - 18, 0.88) : lerp(r.x0 + 18, r.x1 - 18, 0.12);
            return launchGlideTo({ surf: owl.surf, x: nx }, { speed: 260, style: 'glide' }, 'perch');
          }
          dest = flight.pickPerch({ sel: OWL_REST_SEL, exclude: null, mode: 'highest', allowFloor: true });
        }
        dest = pickHighCornerPos(dest, false);
        return dest ? launchGlideTo({ surf: dest.surf, x: dest.x }, { speed: 275, style: 'glide' }, 'perch') : false;
      }

      /* ---------- Behaviour 1b: 180° 2.5D Head Yaw toward (x, y) ---------- */
      function computeHeadTarget(tx, ty) {
        const h = headW();
        const s = core.scale;
        const dx = tx - h.x;
        const dy = ty - h.y;
        /* front/below maps smoothly around 0; sides around +-PI/2; above/behind turns up to +-PI */
        const effY = dy >= 0
          ? dy + 42 * s
          : lerp(42 * s, dy, clamp(-dy / (36 * s), 0, 1));
        let yaw = Math.atan2(dx, effY);
        if (Math.abs(dx) < 3 * s && effY < 0) {
          yaw = owl.headYaw >= 0 ? Math.PI : -Math.PI;
        }
        const pitch = clamp(dy / (220 * s), -0.35, 0.42);
        return { yaw: clamp(yaw, -Math.PI, Math.PI), pitch };
      }

      function look(x, y) {
        ensureOnScreen();
        if (FLIGHT.has(owl.state) || owl.state === 'away') {
          abortFlightAndCarry();
          owl.wingSpread = 0;
          set('perch', rnd(7, 12));
        }
        owl.dozeAmt = 0;
        owl.openL = Math.max(owl.openL, 0.9);
        owl.openR = Math.max(owl.openR, 0.9);
        let tx = x, ty = y;
        if (tx == null || ty == null) {
          const cp = cursor.pos();
          if (cp) { tx = cp.x; ty = cp.y; }
          else { tx = owl.x; ty = owl.y + 120 * core.scale; }
        }
        const a = computeHeadTarget(tx, ty);
        owl.headYawT = a.yaw;
        owl.headPitchT = a.pitch;
        owl.look = { x: tx, y: ty };
        owl.lookT = owl.now;
        owl.lookLock = 1.25;
        if (M.has) {
          owl.mLastX = M.x;
          owl.mLastY = M.y;
        }
        return true;
      }

      /* ---------- Behaviour 1c: Curious Head Tilt ---------- */
      function tilt(side) {
        ensureOnScreen();
        if (FLIGHT.has(owl.state)) {
          abortFlightAndCarry();
          owl.wingSpread = 0;
          set('perch', rnd(6, 11));
        }
        owl.dozeAmt = 0;
        owl.openL = 1;
        owl.openR = 1;
        const dir = (side === 1 || side === -1)
          ? side
          : (owl.headTiltT > 0.05 ? -1 : owl.headTiltT < -0.05 ? 1 : (chance(0.5) ? 1 : -1));
        owl.headTiltT = dir * 0.42;
        owl.tiltTimer = 2.4;
        owl.coolTilt = rnd(7, 13);
        return true;
      }

      /* ---------- Behaviour 1d: Slow (often asynchronous) Blink ---------- */
      function blink(asyncFlag) {
        ensureOnScreen();
        const isAsync = asyncFlag != null ? !!asyncFlag : true;
        owl.blinkL = 0.34;
        if (isAsync) {
          owl.blinkDelayR = 0.095;
          owl.blinkR = 0;
        } else {
          owl.blinkDelayR = 0;
          owl.blinkR = 0.34;
        }
        /* immediate visual cue on frame 0 for debug checks */
        owl.openL = Math.min(owl.openL, 0.25);
        owl.blinkCD = rnd(3.4, 6.4);
        return true;
      }

      /* ---------- Behaviour 2: Day/Night Override ---------- */
      function setHour(h) {
        if (h == null) {
          owl.hourOverride = null;
        } else {
          const n = Number(h);
          owl.hourOverride = Number.isFinite(n) ? ((n % 24) + 24) % 24 : null;
        }
        const night = isNight();
        owl.nightGlow = night ? 1 : 0;
        if (night) {
          clearSleepParticles();
          owl.dozeAmt = 0;
          owl.openL = 1;
          owl.openR = 1;
        } else if (owl.state === 'perch') {
          owl.dozeAmt = 0.9;
          owl.openL = owl.dozeEye > 0 ? 0.14 : 0.44;
          owl.openR = owl.dozeEye > 0 ? 0.44 : 0.14;
        }
        return currentHour();
      }

      /* ---------- Behaviour 3: Silent Swoop (talon cursor carry back to perch) ---------- */
      function talonAnchorFn() {
        const s = core.scale;
        _talonAnchor.x = owl.x;
        _talonAnchor.y = owl.y + 3 * s;
        return _talonAnchor;
      }

      function swoopTargetFn(out) {
        const cp = cursor.pos();
        if (cp && owl.swoopHasMouse) {
          owl.swoopTargetX = clamp(cp.x, 36, innerWidth - 36);
          owl.swoopTargetY = clamp(cp.y - 3 * core.scale, core.headerB + 54, innerHeight - 26);
        }
        out.x = owl.swoopTargetX;
        out.y = owl.swoopTargetY;
        return out;
      }

      function abortSwoopToHome() {
        if (carry.active) carry.drop();
        owl.coolSwoop = rnd(14, 22);
        const dest = (owl.swoopHomeSurf && onScreen(owl.swoopHomeSurf))
          ? { surf: owl.swoopHomeSurf, x: owl.swoopHomeX }
          : pickHighCornerPos(
              flight.pickPerch({ sel: OWL_REST_SEL, exclude: null, mode: 'highest', allowFloor: true }),
              false
            );
        if (dest) {
          launchGlideTo({ surf: dest.surf, x: dest.x }, { speed: 295, style: 'glide' }, 'perch');
        } else {
          owl.wingSpread = 0;
          set('perch', rnd(6, 11));
        }
      }

      function startSwoopCarryUp() {
        /* clutch the cursor gently in the owl's talons and glide silently back up to its perch */
        carry.start(talonAnchorFn, 3.6);
        const dest = (owl.swoopHomeSurf && onScreen(owl.swoopHomeSurf))
          ? { surf: owl.swoopHomeSurf, x: owl.swoopHomeX }
          : pickHighCornerPos(
              flight.pickPerch({ sel: OWL_REST_SEL, exclude: null, mode: 'highest', allowFloor: true }),
              false
            );
        if (!dest) {
          set('swoopRelease', 0.6);
          return;
        }
        const ok = flight.start(
          { surf: dest.surf, x: dest.x },
          {
            style: 'swoop',
            speed: 275,
            flapRate: 3.1,
            retarget: true,
            retargetSel: OWL_REST_SEL,
            marginTop: core.headerB + 42 * core.scale
          }
        );
        if (!ok) {
          set('swoopRelease', 0.6);
          return;
        }
        owl.flyDir = flight.dir || owl.dir || 1;
        owl.wingSpread = Math.max(owl.wingSpread, 0.85);
        set('swoopCarry');
      }

      function swoop() {
        ensureOnScreen();
        abortFlightAndCarry();
        clearTransient();
        owl.plan = [];
        owl.dozeAmt = 0;
        owl.puffAmt = 0;
        owl.sternAmt = 0;
        owl.glassesAmt = 0;
        owl.roostAmt = 0;
        owl.openL = 1;
        owl.openR = 1;
        owl.coolSwoop = rnd(18, 28);

        owl.swoopHomeSurf = owl.surf;
        owl.swoopHomeX = owl.x;

        const cp = cursor.pos();
        const s = core.scale;
        if (cp) {
          owl.swoopHasMouse = true;
          owl.swoopTargetX = clamp(cp.x, 36, innerWidth - 36);
          owl.swoopTargetY = clamp(cp.y - 3 * s, core.headerB + 54, innerHeight - 26);
        } else {
          owl.swoopHasMouse = false;
          const dir = owl.x > innerWidth * 0.55 ? -1 : 1;
          owl.swoopTargetX = clamp(owl.x + dir * 130 * s, 68, innerWidth - 68);
          owl.swoopTargetY = clamp(owl.y + 130 * s, core.headerB + 90, innerHeight - 64);
        }

        if (Math.hypot(owl.swoopTargetX - owl.x, owl.swoopTargetY - owl.y) < 22 * s) {
          owl.x = owl.swoopTargetX;
          owl.y = owl.gy = owl.swoopTargetY;
          startSwoopCarryUp();
          return true;
        }

        const ok = flight.start(
          { point: swoopTargetFn },
          {
            style: 'swoop',
            speed: 305,
            flapRate: 2.8,
            retarget: false,
            marginTop: core.headerB + 42 * s
          }
        );
        if (!ok) {
          startSwoopCarryUp();
          return true;
        }
        owl.flyDir = flight.dir || owl.dir || 1;
        owl.wingSpread = Math.max(owl.wingSpread, 0.78);
        owl.glideAmt = 0.4;
        set('swoopDown');
        return true;
      }

      /* ---------- Behaviour 4a: Click/Tap Puff Up (~1.3x capped, stern look) ---------- */
      function puffUp() {
        ensureOnScreen();
        abortFlightAndCarry();
        clearTransient();
        owl.plan = [];
        owl.air = 0;
        owl.wingSpread = 0;
        owl.glassesAmt = 0;
        owl.roostAmt = 0;
        owl.dozeAmt = 0;
        owl.headTiltT = 0;
        /* quick reaction must read clearly right away */
        owl.puffAmt = 0.88;
        owl.sternAmt = 1.0;
        owl.openL = 1;
        owl.openR = 1;
        owl.sqY = 0.93;
        const cp = cursor.pos();
        if (cp) {
          const a = computeHeadTarget(cp.x, cp.y);
          owl.headYawT = clamp(a.yaw, -1.2, 1.2);
          owl.headPitchT = a.pitch;
        } else {
          owl.headYawT = 0;
          owl.headPitchT = 0.05;
        }
        set('puff', 2.25);
        return true;
      }

      /* ---------- Behaviour 4a (Tier 3 devoted tap): Happy Cozy Fluff ---------- */
      function happyFluff() {
        ensureOnScreen();
        abortFlightAndCarry();
        clearTransient();
        owl.plan = [];
        owl.air = 0;
        owl.wingSpread = 0;
        owl.glassesAmt = 0;
        owl.roostAmt = 0;
        owl.dozeAmt = 0;
        owl.sternAmt = 0;
        owl.bowAmt = 0;
        owl.greetGlowAmt = 0;
        owl.blinkL = 0;
        owl.blinkR = 0;
        owl.blinkDelayR = 0;
        owl.puffAmt = 0.86;
        owl.mantleAmt = 0.30;
        owl.sqY = 0.94;
        const cp = cursor.pos();
        if (cp) {
          const a = computeHeadTarget(cp.x, cp.y);
          owl.headYawT = clamp(a.yaw, -0.85, 0.85);
          owl.headPitchT = clamp(a.pitch, -0.18, 0.22);
        } else {
          owl.headYawT = 0;
          owl.headPitchT = 0.04;
        }
        owl.headTiltT = (chance(0.5) ? 1 : -1) * 0.24;
        puff('h', owl.x, owl.y - 49 * core.scale, 1.35);
        set('happyFluff', 1.85);
        return true;
      }

      /* ---------- Behaviour 4b: The Hunt (lock on, silent swoop, talon grab, fly off to another corner) ---------- */
      function huntPerchDur() {
        return isNight() ? rnd(6.5, 12.0) : rnd(10.5, 19.0);
      }

      /* the real mouse is in the window and the cursor is drawn: without it the hunt has nothing to hold */
      function huntCursorOn() {
        return M.has && !!cursor.pos();
      }

      /* glide down onto the nearest perch (or the floor right below when nothing is near), then `post` */
      function huntLand(post) {
        if (carry.active) carry.drop();
        const sc = core.scale;
        let dest = flight.pickPerch({
          sel: OWL_REST_SEL,
          exclude: null,
          mode: 'nearest',
          fromX: owl.x,
          fromY: owl.y,
          allowFloor: true
        });
        const F = surfRect(FLOOR, _rect);
        const floorD = Math.abs(F.y - owl.y);
        if (!dest || Math.hypot(dest.x - owl.x, dest.y - owl.y) > Math.max(340 * sc, floorD)) {
          dest = { surf: FLOOR, x: clamp(owl.x, F.x0 + 48, F.x1 - 48), y: F.y };
        }
        if (launchGlideTo({ surf: dest.surf, x: dest.x }, { speed: 265, style: 'glide', minDur: 0.36, maxDur: 1.15 }, post)) return;
        if (!glideToNextVisible()) {
          owl.wingSpread = 0;
          set('perch', huntPerchDur());
        }
      }

      /* the cursor left the window (or the page was paused): let go and settle without any fuss */
      function huntEndQuiet() {
        if (carry.active) carry.drop();
        if (HUNT_AIR.has(owl.state)) {
          huntLand(null);
          return;
        }
        owl.headTiltT = 0;
        set('perch', huntPerchDur());
      }

      /* corners: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right */
      function huntCornerX(i) {
        const m = 70 * core.scale;
        return (i & 1) ? innerWidth - m : m;
      }
      function huntCornerY(i) {
        const sc = core.scale;
        const top = core.headerB + 72 * sc;
        return (i & 2) ? Math.max(top, innerHeight - 76 * sc) : top;
      }
      /* never the corner nearest the grab, never the last one: a random pick of the rest */
      function pickHuntCorner(gx, gy) {
        let near = 0;
        let best = 1e9;
        for (let i = 0; i < 4; i++) {
          const d = Math.hypot(huntCornerX(i) - gx, huntCornerY(i) - gy);
          if (d < best) { best = d; near = i; }
        }
        let count = 0;
        for (let i = 0; i < 4; i++) {
          if (i !== near && i !== owl.huntLastCorner) count++;
        }
        let k = Math.floor(rnd(0, count));
        for (let i = 0; i < 4; i++) {
          if (i === near || i === owl.huntLastCorner) continue;
          if (k-- <= 0) return i;
        }
        return near === 0 ? 3 : 0;
      }

      /* 1. Lock on: perched and calm, head swivels to the cursor, pupils widen, a small hunting head-bob */
      function startHuntLock() {
        clearTransient();
        owl.plan = [];
        owl.air = 0;
        owl.wingSpread = 0;
        owl.glideAmt = 0;
        owl.dozeAmt = 0;
        owl.puffAmt = 0;
        owl.sternAmt = 0;
        owl.glassesAmt = 0;
        owl.roostAmt = 0;
        owl.mantleAmt = 0;
        owl.bowAmt = 0;
        owl.greetGlowAmt = 0;
        owl.openL = 1;
        owl.openR = 1;
        owl.blinkL = 0;
        owl.blinkR = 0;
        owl.blinkDelayR = 0;
        owl.headTiltT = 0;
        owl.tiltTimer = 0;
        owl.lookLock = 0;
        owl.sqY = 0.94;
        const cp = cursor.pos();
        if (cp) {
          const a = computeHeadTarget(cp.x, cp.y);
          owl.headYawT = a.yaw;
          owl.headPitchT = a.pitch;
        }
        set('huntLock', rnd(0.48, 0.6));
      }

      /* 2. Swoop: silent glide straight at the cursor's live position (reuses the swoop's target follower) */
      function startHuntSwoop() {
        const cp = cursor.pos();
        if (!cp || !M.has || cursor.busy()) { huntEndQuiet(); return; }
        const s = core.scale;
        owl.swoopHasMouse = true;
        owl.swoopTargetX = clamp(cp.x, 36, innerWidth - 36);
        owl.swoopTargetY = clamp(cp.y - 3 * s, core.headerB + 54, innerHeight - 26);
        if (Math.hypot(owl.swoopTargetX - owl.x, owl.swoopTargetY - owl.y) < 22 * s) {
          owl.x = owl.swoopTargetX;
          owl.y = owl.gy = owl.swoopTargetY;
          huntGrab();
          return;
        }
        const ok = flight.start(
          { point: swoopTargetFn },
          {
            style: 'swoop',
            speed: 380,
            minDur: 0.42,
            maxDur: 1.1,
            flapRate: 2.6,
            retarget: false,
            marginTop: core.headerB + 42 * s
          }
        );
        if (!ok) { huntEndQuiet(); return; }
        owl.flyDir = flight.dir || owl.dir || 1;
        owl.wingSpread = Math.max(owl.wingSpread, 0.78);
        owl.glideAmt = 0.45;
        set('huntSwoop');
      }

      /* 3. Grab: a strong grip (small mouse moves do not free it), then off toward another corner */
      function huntGrab() {
        if (!huntCursorOn() || cursor.busy()) { huntEndQuiet(); return; }
        carry.start(talonAnchorFn, 4.5, 150);
        if (!cursor.busy()) { huntEndQuiet(); return; }
        const s = core.scale;
        const c = pickHuntCorner(owl.x, owl.y);
        owl.huntLastCorner = c;
        owl.huntTug = 0;
        const ok = flight.start(
          { x: huntCornerX(c), y: huntCornerY(c) },
          {
            style: 'flap',
            speed: 235,
            minDur: 1.3,
            maxDur: 3.4,
            arc: 46 * s,
            flapRate: 3.3,
            retarget: false,
            marginTop: core.headerB + 40 * s,
            marginSide: 36
          }
        );
        if (!ok) { huntArrive(); return; }
        owl.flyDir = flight.dir || owl.dir || 1;
        owl.wingSpread = Math.max(owl.wingSpread, 0.85);
        owl.glideAmt = 0;
        set('huntCarry');
      }

      /* 4. Arrive: let go (the cursor glides back to the mouse), land nearby, then a satisfied hoot or fluff */
      function huntArrive() {
        if (carry.active) carry.drop();
        huntLand('huntProud');
      }

      function startHuntProud() {
        owl.wingSpread = 0;
        owl.glideAmt = 0;
        owl.sqY = 0.92;
        owl.headTiltT = (chance(0.5) ? 1 : -1) * 0.16;
        owl.headPitchT = -0.06;
        owl.huntHoot = chance(0.55);
        if (owl.huntHoot) {
          const wDir = owl.headYaw >= 0 ? 1 : -1;
          owl.beakOpen = 0.7;
          spawnWave(wDir * 16, -29, wDir);
          showMark(wDir * 24, -49, 'hoo', 1.1);
        } else {
          puff('h', owl.x, owl.y - 49 * core.scale, 1.1);
        }
        set('huntProud', 1.6);
      }

      /* Resistance: pulled free mid-flight, it brakes in the air, lands, and is puzzled */
      function startHuntBrake() {
        if (carry.active) carry.drop();
        owl.coolHunt = Math.max(owl.coolHunt, rnd(90, 150));
        const sc = core.scale;
        const vx = flight.active ? flight.vx : 0;
        const vy = flight.active ? flight.vy : 0;
        const bx = clamp(owl.x + clamp(vx * 0.14, -56 * sc, 56 * sc), 40, innerWidth - 40);
        const by = clamp(owl.y + clamp(vy * 0.08, -24 * sc, 24 * sc) - 10 * sc, core.headerB + 40 * sc, innerHeight - 40 * sc);
        const ok = flight.start(
          { x: bx, y: by },
          {
            style: 'flap',
            dur: 0.5,
            arc: 6 * sc,
            flapRate: 4.6,
            retarget: false,
            marginTop: core.headerB + 36 * sc,
            marginSide: 30
          }
        );
        if (!ok) { huntLand('huntPuzzled'); return; }
        if (Math.abs(vx) > 12) owl.flyDir = Math.sign(vx);
        owl.wingSpread = Math.max(owl.wingSpread, 0.85);
        owl.glideAmt = 0;
        set('huntBrake');
      }

      function startHuntPuzzled() {
        owl.wingSpread = 0;
        owl.glideAmt = 0;
        if (!huntCursorOn()) {
          set('perch', huntPerchDur());
          return;
        }
        owl.sqY = 0.93;
        owl.dozeAmt = 0;
        owl.openL = 1;
        owl.openR = 1;
        owl.blinkL = 0.32;
        owl.blinkR = 0;
        owl.blinkDelayR = 0.1;
        owl.huntBlinks = 1;
        set('huntPuzzled', 2.1);
        showMark(16, -56, '?', 1.7);
        sayOwl('huh', { text: 'huh?', sound: 'hm', hold: 1.1 });
      }

      /* debug/forced entry: lock on now (or, already in the air, swoop now) if the cursor is shown */
      function hunt() {
        if (isMessenger || !huntCursorOn() || cursor.busy() || owl.msgHandedOff) return false;
        ensureOnScreen();
        if (GREET_STATES.has(owl.state) || owl.greetEntering) {
          cancelGreeting();
          greet.done();
        }
        owl.coolHunt = Math.max(owl.coolHunt, rnd(40, 90));
        owl.coolSwoop = Math.max(owl.coolSwoop, 16);
        owl.huntClock = Math.max(owl.huntClock, 12);
        if (FLIGHT.has(owl.state)) {
          abortFlightAndCarry();
          clearTransient();
          owl.plan = [];
          startHuntSwoop();
          return true;
        }
        abortFlightAndCarry();
        startHuntLock();
        return true;
      }

      /* ---------- The Pet Picker: fly over, nod at its own button, mantle over a rival's ("not that one") ---------- */
      const PICK = core.picker || {
        mine: 'owl', open: false, hover: null, leaving: false,
        rect: () => null, panelRect: () => null, hold() {}, guard() {}
      };
      /* cached viewport rects (read about every 200 ms, never every frame): its own button, the rival it blocks, the panel */
      const _pkMine = { ok: false, l: 0, r: 0, t: 0, b: 0 };
      const _pkTgt = { ok: false, l: 0, r: 0, t: 0, b: 0 };
      const _pkPanel = { ok: false, l: 0, r: 0, t: 0, b: 0 };

      /* what it sees of the picker (the debug pick() stands in for a real one) */
      function pkOpen() {
        return owl.pickSim ? !PICK.leaving : PICK.open;
      }
      function pkHover() {
        return owl.pickSim ? owl.pickSim.hover : PICK.hover;
      }
      function pkCopy(r, out) {
        if (!r || r.width < 4 || r.height < 4) return false;
        out.ok = true;
        out.l = r.left;
        out.r = r.right;
        out.t = r.top;
        out.b = r.bottom;
        return true;
      }
      function pkRead(id, out) {
        if (pkCopy(PICK.rect(id), out)) return out;
        out.ok = false;
        if (!owl.pickSim) return out;
        /* debug picker with no real panel: a row of 72 px buttons in the bottom-right corner */
        const i = Math.max(0, PICK_IDS.indexOf(id));
        const right = innerWidth - 48 - (PICK_IDS.length - 1 - i) * 80;
        out.ok = true;
        out.l = right - 72;
        out.r = right;
        out.t = innerHeight - 100;
        out.b = innerHeight - 40;
        return out;
      }
      function pkRefresh() {
        pkRead(PICK.mine, _pkMine);
        if (owl.pickTarget !== PICK.mine) pkRead(owl.pickTarget, _pkTgt);
        if (!pkCopy(PICK.panelRect(), _pkPanel)) _pkPanel.ok = false;
      }
      function pkTargetRect() {
        return owl.pickTarget === PICK.mine ? _pkMine : _pkTgt;
      }
      /* where it stands: feet on its own button's top edge, or low on a rival's face so body and wings cover it */
      function pkSpotX(R) {
        return (R.l + R.r) * 0.5;
      }
      function pkSpotY(R) {
        return owl.pickTarget === PICK.mine ? R.t + 2 : lerp(R.t, R.b, 0.95);
      }
      function pickPointFn(out) {
        const R = pkTargetRect();
        out.x = pkSpotX(R);
        out.y = pkSpotY(R);
        return out;
      }

      /* only a calm owl comes over: not mid-greeting, messenger, hunt, swoop, rain, or holding the cursor */
      function pickCalm(s) {
        if (isMessenger || owl.msgHandedOff || owl.fetchedActive || owl.greetEntering || greet.pending) return false;
        if (carry.active || cursor.busy() || owl.rainWaryT > 0 || owl.rainFlinchT > 0 || PICK.leaving) return false;
        if (s === 'fly') return owl.postFlight == null || owl.postFlight === 'perch';
        return s === 'perch' || s === 'roost' || s === 'hoot' || s === 'read' || s === 'critic';
      }
      function pickOnScreen() {
        return owl.state !== 'away' && owl.x > 0 && owl.x < innerWidth && owl.y > core.headerB && owl.y < innerHeight + 4;
      }

      /* let go of the picker (hold, guard) without moving */
      function pickStop() {
        PICK.hold(false);
        PICK.guard(null);
        owl.pickActive = false;
        owl.pickHeld = false;
        owl.pickHuffT = 0;
        owl.pickNodT = 0;
        owl.air = 0;
      }

      /* the episode is over (picker shut, mouse gone, scroll, rain, stalled): let go and glide back up to a high perch */
      function endPick() {
        const wasOn = PICK_STATES.has(owl.state);
        pickStop();
        if (!wasOn) return;
        const dest = pickHighCornerPos(
          flight.pickPerch({ sel: OWL_REST_SEL, exclude: null, mode: 'highest', allowFloor: true }),
          false
        );
        if (dest && launchGlideTo({ surf: dest.surf, x: dest.x }, { speed: 290, style: 'glide' }, 'perch')) return;
        const F = surfRect(FLOOR, _rect);
        abortFlightAndCarry();
        owl.surf = FLOOR;
        owl.x = clamp(owl.x, F.x0 + 48, F.x1 - 48);
        owl.y = owl.gy = F.y;
        owl.wingSpread = 0;
        set('perch', rnd(6, 11));
      }

      /* the picker opened: fly over to its own button and put itself forward */
      function startPick() {
        pkRead(PICK.mine, _pkMine);
        if (!_pkMine.ok || _pkMine.b < core.headerB + 40 || _pkMine.t > innerHeight - 8) return false;
        abortFlightAndCarry();
        clearTransient();
        owl.plan = [];
        owl.air = 0;
        owl.dozeAmt = 0;
        owl.roostAmt = 0;
        owl.glassesAmt = 0;
        owl.sternAmt = 0;
        owl.puffAmt = 0;
        owl.mantleAmt = 0;
        owl.bowAmt = 0;
        owl.openL = 1;
        owl.openR = 1;
        owl.headTiltT = 0;
        owl.tiltTimer = 0;
        owl.lookLock = 0;
        owl.pickActive = true;
        owl.pickDone = true;
        owl.pickHeld = false;
        owl.pickCaught = false;
        owl.pickSaidMe = false;
        owl.pickSaidNo = false;
        owl.pickHov = pkHover();
        owl.pickHovT = 0;
        owl.pickAwayT = 0;
        owl.pickIdleT = 0;
        owl.pickRectAt = owl.now;
        if (!pkCopy(PICK.panelRect(), _pkPanel)) _pkPanel.ok = false;
        return pickFlyTo(PICK.mine, true);
      }

      /* fly to a button: the long first glide in, or a short flap from button to button */
      function pickFlyTo(id, fromAfar) {
        owl.pickTarget = id;
        if (id !== PICK.mine) pkRead(id, _pkTgt);
        if (!pkTargetRect().ok) { endPick(); return false; }
        PICK.guard(null);
        owl.pickMantle = 0;
        owl.pickHuffT = 0;
        owl.pickNodT = 0;
        owl.air = 0;
        const sc = core.scale;
        const ok = flight.start(
          { point: pickPointFn },
          fromAfar
            ? { style: 'glide', speed: 330, minDur: 0.6, maxDur: 1.8, flapRate: 3.0, retarget: false, marginTop: core.headerB + 42 * sc }
            : { style: 'flap', speed: 260, minDur: 0.36, maxDur: 0.8, arc: 16 * sc, flapRate: 3.8, retarget: false, marginTop: core.headerB + 42 * sc }
        );
        if (!ok) { endPick(); return false; }
        owl.flyDir = flight.dir || owl.dir || 1;
        owl.wingSpread = Math.max(owl.wingSpread, 0.72);
        owl.glideAmt = fromAfar ? 0.3 : 0;
        owl.sqY = 0.92;
        set('pickFly');
        return true;
      }

      function pickLand() {
        owl.wingSpread = 0;
        owl.glideAmt = 0;
        owl.sqY = 0.92;
        owl.surf = FLOOR;
        owl.air = 0;
        const R = pkTargetRect();
        owl.x = pkSpotX(R);
        owl.y = owl.gy = pkSpotY(R);
        owl.pickIdleT = 0;
        if (!owl.pickHeld) {
          /* there now: hold the panel open whole; it grows to full size, so read the rects again soon */
          owl.pickHeld = true;
          PICK.hold(true);
          owl.pickRectAt = owl.now + 100;
        }
        if (owl.pickTarget === PICK.mine) startPickSit();
        else startPickBlock();
      }

      /* on its own button: a "me!" nod on arrival, then nods whenever the mouse is on its button */
      function startPickSit() {
        owl.pickNodT = 1.2;
        owl.pickNodPh = 0;
        /* a quick in-canvas word, not the shared speech bubble (that one is slow and would hang over the next button) */
        if (!owl.pickSaidMe) {
          owl.pickSaidMe = true;
          showMark(0, -62, 'me!', 1.3);
        }
        set('pickSit', 0);
      }

      /* on a rival's button: wings held open wide over it, head shaking "no" */
      function startPickBlock() {
        owl.pickMantle = Math.max(owl.pickMantle, 0.75);
        owl.pickHuffT = 0;
        /* fair: it guards only until it has caught one click this time */
        PICK.guard(owl.pickCaught ? null : pickGuardFn);
        if (!owl.pickSaidNo) {
          owl.pickSaidNo = true;
          showMark(0, -60, 'no, no', 1.3);
        }
        set('pickBlock', 0);
      }

      /* a mouse click on the button it is mantling: it catches one (at most once in ~6 s), fluffs up and hoots */
      function pickGuardFn(id) {
        if (owl.state !== 'pickBlock' || id !== owl.pickTarget || owl.pickCaught) return false;
        if (owl.pickMantle < 0.7 || owl.now - owl.pickCatchAt < 6000) return false;
        if (!_pkTgt.ok || Math.abs(owl.x - pkSpotX(_pkTgt)) > 12 * core.scale) return false;
        owl.pickCaught = true;
        owl.pickCatchAt = owl.now;
        PICK.guard(null);
        pickHuff();
        return true;
      }

      function pickHuff() {
        owl.pickHuffT = 1.0;
        owl.puffAmt = 0.9;
        owl.sternAmt = 1;
        owl.sqY = 0.93;
        owl.beakOpen = 0.8;
        const cp = cursor.pos();
        const wDir = cp ? (cp.x >= owl.x ? 1 : -1) : (owl.headYaw >= 0 ? 1 : -1);
        spawnWave(wDir * 16, -29, wDir);
        showMark(wDir * 24, -52, 'hoo!', 1.1);
      }

      /* every frame on the picker: it ends on its own when the picker shuts, the tab stalls, the page scrolls fast
         or the mouse is away from the panel for 2 s; tracks the steady hover; returns true when it ended */
      function pickThink(dt, now, prevNow) {
        if (!pkOpen() || core.scrollSpd > 320 || (prevNow > 0 && now - prevNow > 400)) { endPick(); return true; }
        if (now - owl.pickRectAt > 200) {
          owl.pickRectAt = now;
          pkRefresh();
          /* a slow scroll (or a phone swipe) carried the buttons out of view: the episode is over */
          const R = pkTargetRect();
          if (!_pkMine.ok || _pkMine.t < core.headerB + 30 || _pkMine.t > innerHeight
            || (R.ok && (R.t < core.headerB + 30 || R.t > innerHeight))) { endPick(); return true; }
          /* after a short pause the core may have let go of the hold and the guard: take them again */
          if (owl.pickHeld) PICK.hold(true);
          if (owl.state === 'pickBlock' && !owl.pickCaught && owl.pickHuffT <= 0) PICK.guard(pickGuardFn);
        }
        const hov = pkHover();
        if (hov !== owl.pickHov) {
          owl.pickHov = hov;
          owl.pickHovT = 0;
        } else {
          owl.pickHovT += dt;
        }
        if (!owl.pickSim && core.fine) {
          const P = _pkPanel;
          const inside = M.has && P.ok && M.x > P.l - 12 && M.x < P.r + 12 && M.y > P.t - 12 && M.y < P.b + 12;
          owl.pickAwayT = inside ? 0 : owl.pickAwayT + dt;
          if (owl.pickAwayT > 2.0) { endPick(); return true; }
        }
        return false;
      }

      /* stand on the button, following it as the panel grows or the page moves */
      function pickPlace(dt) {
        const R = pkTargetRect();
        if (!R.ok) return false;
        owl.x = damp(owl.x, pkSpotX(R), 14, dt);
        owl.gy = damp(owl.gy, pkSpotY(R), 14, dt);
        owl.y = owl.gy - owl.air;
        return true;
      }

      /* ---------- Sad goodbye: a slow, low, drooping glide off the nearer edge with one look back ---------- */
      function sadLeave() {
        const s = owl.state;
        if (isMessenger || s === 'away' || s === 'msgLeave' || owl.msgHandedOff) return 0;
        if (owl.x < -40 || owl.x > innerWidth + 40) return 0;
        const wasFlying = FLIGHT.has(s);
        pickStop();
        if (GREET_STATES.has(s) || owl.greetEntering) cancelGreeting(true);
        abortFlightAndCarry();
        cursor.release();
        clearTransient(false);
        owl.plan = [];
        owl.air = 0;
        owl.dozeAmt = 0;
        owl.roostAmt = 0;
        owl.glassesAmt = 0;
        owl.sternAmt = 0;
        owl.mantleAmt = 0;
        owl.bowAmt = 0;
        owl.headTiltT = 0;
        owl.tiltTimer = 0;
        owl.lookLock = 0;
        const sc = core.scale;
        owl.pickSadDir = owl.x < innerWidth * 0.5 ? -1 : 1;
        const tx = owl.pickSadDir < 0 ? -110 * sc : innerWidth + 110 * sc;
        owl.pickSadDur = clamp(Math.abs(tx - owl.x) / (190 * sc), 1.3, 2.0);
        if (wasFlying) {
          startPickSad();
          return clamp(owl.pickSadDur + 0.1, 1.2, 2.8);
        }
        owl.headYawT = owl.pickSadDir * 0.45;
        owl.headPitchT = 0.36;
        owl.sqY = 0.95;
        set('pickDroop', 0.45);
        return clamp(0.45 + owl.pickSadDur + 0.1, 1.2, 2.8);
      }

      function startPickSad() {
        const sc = core.scale;
        const side = owl.pickSadDir;
        const tx = side < 0 ? -110 * sc : innerWidth + 110 * sc;
        const ty = clamp(owl.y + 46 * sc, core.headerB + 70 * sc, innerHeight - 22 * sc);
        const ok = flight.start(
          { x: tx, y: ty },
          {
            style: 'glide',
            dur: owl.pickSadDur,
            arc: 10 * sc,
            flapRate: 2.2,
            retarget: false,
            marginTop: core.headerB + 40 * sc,
            marginSide: -160 * sc
          }
        );
        if (!ok) { set('away', 6); return; }
        owl.flyDir = side;
        owl.dir = side;
        owl.wingSpread = Math.max(owl.wingSpread, 0.8);
        owl.glideAmt = 0.6;
        set('pickSad', owl.pickSadDur + 1);
      }

      /* standing on a real perch (not on the picker, which the core does not know as a surface) */
      function onRealPerch() {
        const r = surfRect(owl.surf, _rect);
        return !!r && Math.abs(r.y - owl.y) < 6;
      }

      /* picked again during the goodbye: it turns back, lands, and fluffs up with a happy hoot */
      function cheer() {
        const s = owl.state;
        pickStop();
        const sc = core.scale;
        if (s !== 'pickDroop' && s !== 'pickSad' && s !== 'away') {
          if (!FLIGHT.has(s) && onRealPerch()) { abortFlightAndCarry(); startPickCheer(); }
          return;
        }
        abortFlightAndCarry();
        puff('h', clamp(owl.x, 20, innerWidth - 20), owl.y - 49 * sc, 1.3);
        if (s === 'pickDroop' && onRealPerch()) { startPickCheer(); return; }
        const dest = pickHighCornerPos(
          flight.pickPerch({
            sel: OWL_REST_SEL,
            exclude: null,
            mode: 'nearest',
            fromX: clamp(owl.x, 40, innerWidth - 40),
            fromY: clamp(owl.y, core.headerB + 60, innerHeight - 40),
            allowFloor: true
          }),
          false
        );
        if (dest && launchGlideTo({ surf: dest.surf, x: dest.x }, { speed: 320, style: 'glide', minDur: 0.5, maxDur: 1.3 }, 'pickCheer')) return;
        set('away', 0);
        ensureOnScreen();
        startPickCheer();
      }

      function startPickCheer() {
        clearTransient();
        owl.plan = [];
        owl.air = 0;
        owl.wingSpread = 0;
        owl.glideAmt = 0;
        owl.glassesAmt = 0;
        owl.roostAmt = 0;
        owl.dozeAmt = 0;
        owl.sternAmt = 0;
        owl.bowAmt = 0;
        owl.openL = 1;
        owl.openR = 1;
        owl.blinkL = 0;
        owl.blinkR = 0;
        owl.blinkDelayR = 0;
        owl.puffAmt = 0.86;
        owl.mantleAmt = 0.3;
        owl.sqY = 0.94;
        owl.beakOpen = 0.75;
        const cp = cursor.pos();
        if (cp) {
          const a = computeHeadTarget(cp.x, cp.y);
          owl.headYawT = clamp(a.yaw, -0.85, 0.85);
          owl.headPitchT = clamp(a.pitch, -0.18, 0.22);
        } else {
          owl.headYawT = 0;
          owl.headPitchT = 0.04;
        }
        owl.headTiltT = (chance(0.5) ? 1 : -1) * 0.24;
        const wDir = owl.headYawT >= 0 ? 1 : -1;
        spawnWave(wDir * 16, -29, wDir);
        showMark(wDir * 24, -49, 'hoo', 1.2);
        puff('h', owl.x, owl.y - 49 * core.scale, 1.35);
        set('pickCheer', 1.9);
      }

      /* ---------- Behaviour 5: Reading Glasses (.telemetry code reading) ---------- */
      function startReadNow() {
        clearTransient();
        owl.wingSpread = 0;
        owl.puffAmt = 0;
        owl.sternAmt = 0;
        owl.roostAmt = 0;
        owl.dozeAmt = 0;
        owl.openL = 0.92;
        owl.openR = 0.92;
        owl.glassesAmt = 0.92;
        owl.headYawT = -0.34;
        owl.headPitchT = 0.28;
        owl.headTiltT = 0.06;
        owl.readPhase = 0;
        owl.readMarkCD = 0.95;
        owl.coolRead = rnd(16, 26);
        set('read', 5.6);
      }

      function read() {
        ensureOnScreen();
        const target = flight.pickPerch({
          sel: READ_SEL,
          exclude: null,
          mode: 'nearest',
          allowFloor: false
        });
        if (target && target.surf !== owl.surf) {
          const r = surfRect(target.surf, _rect);
          const tx = r ? lerp(r.x0 + 20, r.x1 - 20, 0.28) : target.x;
          return launchGlideTo({ surf: target.surf, x: tx }, { speed: 275, style: 'glide' }, 'read');
        }
        abortFlightAndCarry();
        startReadNow();
        return true;
      }

      /* ---------- Behaviour 6: Film Critic (#megafilm .depth / .reel) ---------- */
      function startCriticNow(meta) {
        clearTransient();
        owl.wingSpread = 0;
        owl.puffAmt = 0;
        owl.roostAmt = 0;
        owl.dozeAmt = 0;
        owl.openL = 0.92;
        owl.openR = 0.92;
        owl.glassesAmt = 0.92;
        owl.criticPhase = 0;
        owl.criticStarsOn = false;

        const r = surfRect(owl.surf, _rect);
        const faceDir = meta && (meta.face === 1 || meta.face === -1)
          ? meta.face
          : (r ? (owl.x <= (r.x0 + r.x1) * 0.5 ? 1 : -1) : 1);
        owl.criticFaceDir = faceDir;
        if (meta && (meta.verdict === 'nod' || meta.verdict === 'shake')) {
          owl.criticVerdict = meta.verdict;
        } else {
          /* alternates naturally with a strict critic bias */
          owl.criticVerdict = owl.criticVerdict === 'shake' && chance(0.55) ? 'nod' : 'shake';
        }
        owl.sternAmt = owl.criticVerdict === 'shake' ? 0.78 : 0;
        owl.headYawT = faceDir * 0.42;
        owl.headPitchT = 0.22;
        owl.headTiltT = -faceDir * 0.08;
        owl.coolCritic = rnd(16, 26);
        set('critic', 5.2);
      }

      function critic(verdictOpt) {
        ensureOnScreen();
        let target = flight.pickPerch({
          sel: CRITIC_SEL,
          exclude: null,
          mode: 'edge',
          allowFloor: false
        });
        if (!target) {
          target = flight.pickPerch({
            sel: CRITIC_FALLBACK_SEL,
            exclude: null,
            mode: 'edge',
            allowFloor: false
          });
        }
        const vOpt = verdictOpt === 'nod' || verdictOpt === 'shake' ? verdictOpt : null;
        if (target) {
          const r = surfRect(target.surf, _rect);
          const mid = r ? (r.x0 + r.x1) * 0.5 : target.x;
          const faceIn = target.x <= mid ? 1 : -1;
          if (target.surf !== owl.surf || Math.abs(target.x - owl.x) > 42 * core.scale) {
            return launchGlideTo(
              { surf: target.surf, x: target.x },
              { speed: 275, style: 'glide' },
              'critic',
              { face: faceIn, verdict: vOpt }
            );
          }
          abortFlightAndCarry();
          startCriticNow({ face: faceIn, verdict: vOpt });
          return true;
        }
        abortFlightAndCarry();
        startCriticNow({ face: 1, verdict: vOpt });
        return true;
      }

      /* ---------- Creative 1: Quiet Double Hoot with Flat Acoustic Wave Arcs ---------- */
      function hoot() {
        ensureOnScreen();
        abortFlightAndCarry();
        clearTransient();
        owl.plan = [];
        owl.air = 0;
        owl.wingSpread = 0;
        owl.glassesAmt = 0;
        owl.sternAmt = 0;
        owl.roostAmt = 0;
        owl.dozeAmt = 0;
        owl.headPitchT = -0.18;
        owl.headTiltT = 0;
        owl.hootStep = 1;
        owl.hootT = 0.58;
        owl.puffAmt = 0.22;
        owl.beakOpen = 0.72;
        owl.coolHoot = rnd(14, 24);
        const wDir = owl.headYaw >= 0 ? 1 : -1;
        spawnWave(wDir * 16, -29, wDir);
        showMark(wDir * 24, -49, 'hoo', 1.25);
        set('hoot', 1.85);
        return true;
      }

      /* ---------- Creative 2: Serene One-Foot Roost Tuck ---------- */
      function roost() {
        ensureOnScreen();
        abortFlightAndCarry();
        clearTransient();
        owl.plan = [];
        owl.air = 0;
        owl.wingSpread = 0;
        owl.glassesAmt = 0;
        owl.sternAmt = 0;
        owl.puffAmt = 0.14;
        owl.roostSide = chance(0.5) ? 1 : -1;
        owl.roostAmt = 0.92;
        owl.coolRoost = rnd(16, 28);
        set('roost', rnd(6.5, 11.5));
        return true;
      }

      /* ---------- Letter Rain: Umbrella Wing Shield, Escape Flight (>= 160 px), Wary Look Up ---------- */
      function pickRainEscapeTarget(away) {
        const sc = core.scale;
        const minDx = Math.max(160, Math.round(160 * sc));
        const maxPrefDx = Math.max(260, Math.round(280 * sc));
        const F = surfRect(FLOOR, _rect);
        const fLo = F ? F.x0 + 28 : 40;
        const fHi = F ? F.x1 - 28 : innerWidth - 40;

        const roomAway = away > 0 ? (fHi - owl.x) : (owl.x - fLo);
        const roomOpp = away > 0 ? (owl.x - fLo) : (fHi - owl.x);
        let dir = away;
        if (roomAway < minDx && roomOpp > roomAway) dir = -away;

        const raw = visible(OWL_REST_SEL);
        let bestSurf = null;
        let bestX = 0;
        let bestScore = -1e9;

        /* 1. Prefer another visible perch at least minDx away in direction dir */
        for (let i = 0; i < raw.length; i++) {
          const s = raw[i];
          if (s === owl.surf) continue;
          const r = surfRect(s, _rect);
          if (!r) continue;
          const mid = (r.x0 + r.x1) * 0.5;
          const lo = Math.min(r.x0 + 18, mid);
          const hi = Math.max(r.x1 - 18, mid);
          let tx;
          if (dir > 0) {
            if (hi < owl.x + minDx) continue;
            const tLo = Math.max(lo, owl.x + minDx);
            tx = clamp(owl.x + rnd(minDx, maxPrefDx), tLo, hi);
          } else {
            if (lo > owl.x - minDx) continue;
            const tHi = Math.min(hi, owl.x - minDx);
            tx = clamp(owl.x - rnd(minDx, maxPrefDx), lo, tHi);
          }
          const dx = Math.abs(tx - owl.x);
          const w = surfaceWeight(s, r);
          const distPen = Math.abs(dx - (minDx + 50 * sc)) * 0.008;
          const score = w - distPen + rnd(0, 1.4);
          if (score > bestScore) {
            bestScore = score;
            bestSurf = s;
            bestX = tx;
          }
        }
        if (bestSurf) {
          return { surf: bestSurf, x: bestX, dir };
        }

        /* 2. Same surface (e.g. wide heading or FLOOR) if there is room >= minDx in direction dir */
        const curR = surfRect(owl.surf, _rect);
        if (curR) {
          const pad = owl.surf.floor ? 28 : 18;
          const mid = (curR.x0 + curR.x1) * 0.5;
          const lo = Math.min(curR.x0 + pad, mid);
          const hi = Math.max(curR.x1 - pad, mid);
          if (dir > 0 && hi >= owl.x + minDx) {
            return { surf: owl.surf, x: clamp(owl.x + rnd(minDx, maxPrefDx), owl.x + minDx, hi), dir };
          }
          if (dir < 0 && lo <= owl.x - minDx) {
            return { surf: owl.surf, x: clamp(owl.x - rnd(minDx, maxPrefDx), lo, owl.x - minDx), dir };
          }
        }

        /* 3. Floor spot at least minDx away in direction dir (or farthest room available) */
        if (dir > 0) {
          const tx = fHi >= owl.x + minDx
            ? clamp(owl.x + rnd(minDx, maxPrefDx), owl.x + minDx, fHi)
            : fHi;
          return { surf: FLOOR, x: tx, dir };
        }
        const tx = fLo <= owl.x - minDx
          ? clamp(owl.x - rnd(minDx, maxPrefDx), fLo, owl.x - minDx)
          : fLo;
        return { surf: FLOOR, x: tx, dir };
      }

      function launchRainEscape(away) {
        const dest = pickRainEscapeTarget(away);
        if (!dest) return false;
        owl.rainAway = dest.dir;
        const ok = launchGlideTo(
          { surf: dest.surf, x: dest.x },
          { speed: 340, style: 'glide', flapRate: 3.2, minDur: 0.36, maxDur: 0.95 },
          'rainWary'
        );
        if (ok) {
          owl.openL = 1;
          owl.openR = 1;
        }
        return ok;
      }

      function startRainWary() {
        owl.wingSpread = 0;
        owl.glideAmt = 0;
        owl.air = 0;
        owl.sqY = 0.91;
        owl.dozeAmt = 0;
        owl.rainFlinchT = 0;
        owl.rainFlinchAmt = 0;
        owl.rainWakeHop = 0;
        owl.blinkL = 0;
        owl.blinkR = 0;
        owl.blinkDelayR = 0;
        owl.openL = 1;
        owl.openR = 1;
        owl.rainWaryT = 3.0;
        owl.headYawT = clamp(-owl.rainAway * 0.42, -0.65, 0.65);
        owl.headPitchT = -0.38;
        owl.headTiltT = -owl.rainAway * 0.14;
        set('rainWary', 0.65);
      }

      function onRain(info) {
        const s = owl.state;
        /* on the picker it just leaves it (gliding up out of the letters); saying goodbye it pays no mind */
        if (s === 'pickSit' || s === 'pickBlock') { endPick(); return true; }
        if (s === 'pickDroop' || s === 'pickSad' || PICK.leaving) return true;
        /* ignore while away, off-screen, flying, carrying cursor, or already shielding */
        if (s === 'away' || FLIGHT.has(s) || carry.active || s === 'swoopRelease' || s === 'rainShield') return false;
        if (owl.x <= 0 || owl.x >= innerWidth || owl.y <= core.headerB || owl.y >= innerHeight + 40) return false;

        const sc = core.scale;
        const lx = info && Number.isFinite(info.x) ? info.x : owl.x;
        let away = info && (info.away === 1 || info.away === -1)
          ? info.away
          : (owl.x >= lx ? 1 : -1);
        const room = away > 0 ? innerWidth - owl.x : owl.x;
        if (room < 140 * sc) away = -away;

        /* raise the wing on the side of the falling letter; dead center shields opposite escape dir */
        const side = Math.abs(lx - owl.x) > 1 ? (lx >= owl.x ? 1 : -1) : -away;
        owl.rainSide = side;
        owl.rainAway = away;

        /* during messenger, fetched, friend greeting, or talking: light flinch only, no running away */
        if (MSG_STATES.has(s) || FETCHED_STATES.has(s) || GREET_STATES.has(s) || core.talking) {
          owl.rainFlinchT = 0.35;
          owl.rainFlinchAmt = Math.max(owl.rainFlinchAmt, 0.72);
          owl.openL = Math.min(owl.openL, 0.08);
          owl.openR = Math.min(owl.openR, 0.08);
          owl.sqY = 0.93;
          return true;
        }

        const wasAsleep = owl.dozeAmt > 0.35 || s === 'roost' || s === 'sleep';

        /* while still wary (~3 s after previous dodge): skip long flinch and fly off right away */
        if (!wasAsleep && owl.rainWaryT > 0) {
          owl.rainFlinchT = 0;
          owl.rainFlinchAmt = 0;
          owl.rainWakeHop = 0;
          owl.sqY = 0.90;
          return launchRainEscape(away);
        }

        abortFlightAndCarry();
        clearTransient(false);
        owl.plan = [];
        owl.air = 0;
        owl.wingSpread = 0;
        owl.glideAmt = 0;
        owl.glassesAmt = 0;
        owl.roostAmt = 0;
        owl.mantleAmt = 0;
        owl.bowAmt = 0;
        owl.greetGlowAmt = 0;
        owl.dozeAmt = 0;
        owl.sternAmt = 0;
        owl.blinkL = 0;
        owl.blinkR = 0;
        owl.blinkDelayR = 0;
        owl.mIdle = 0;

        owl.rainFlinchT = 0;
        owl.rainFlinchAmt = 0.72;
        owl.openL = 0.04;
        owl.openR = 0.04;
        owl.headTiltT = -side * 0.12;
        owl.headPitchT = 0.16;
        owl.headYawT = clamp(side * 0.18, -0.35, 0.35);

        if (wasAsleep) {
          /* asleep/dozing: wake with a startled little jump + umbrella flinch, then fly off */
          owl.rainWakeHop = 0.16;
          owl.puffAmt = 0.32;
          owl.sqY = 1.07;
          puff('!', owl.x, owl.y - 52 * sc, 0.65);
        } else {
          owl.rainWakeHop = 0;
          owl.puffAmt = 0.12;
          owl.sqY = 0.92;
        }

        set('rainShield', 0.35);
        return true;
      }

      function rainHit(dx = 0) {
        const sc = core.scale;
        const lx = owl.x + dx;
        let away = owl.x >= lx ? 1 : -1;
        const room = away > 0 ? innerWidth - owl.x : owl.x;
        if (room < 140 * sc) away = -away;
        return onRain({ x: lx, eta: 0.25, away, ch: 'A' });
      }

      /* ---------- Decision Maker (calm, dignified, rarely relocates) ---------- */
      function decide() {
        if (!onScreen(owl.surf)) {
          if (glideToNextVisible()) return;
          return enter();
        }
        if (greet.pending && !MSG_STATES.has(owl.state) && !owl.msgHandedOff && !cursor.busy() && !carry.active) {
          const gt = greet.sight();
          if (gt) { handleSight(gt); return; }
        }
        const night = isNight();
        const sc = core.scene();

        if (sc === 'film' && owl.coolCritic <= 0 && chance(0.55)) {
          if (critic()) return;
        }
        if (sc === 'gps' && owl.coolRead <= 0 && chance(0.5)) {
          if (read()) return;
        }

        const readAvail = owl.coolRead <= 0
          && !!flight.pickPerch({ sel: READ_SEL, exclude: null, mode: 'nearest', allowFloor: false });
        const criticAvail = owl.coolCritic <= 0
          && !!flight.pickPerch({ sel: CRITIC_SEL, exclude: null, mode: 'edge', allowFloor: false });

        const c = pickW([
          ['perch', night ? 0.34 : 0.54],
          ['glide', (owl.surf.floor ? 1.8 : 0) + (night ? 0.24 : 0.12) + owl.n.bored * 0.4],
          ['roost', owl.coolRoost <= 0 ? (night ? 0.08 : 0.20) : 0],
          ['hoot', owl.coolHoot <= 0 ? (night ? 0.24 : 0.04) : 0],
          ['read', readAvail ? 0.16 : 0],
          ['critic', criticAvail ? 0.14 : 0]
        ]);

        if (c === 'glide') {
          owl.n.bored = 0;
          if (perch('high')) return;
        }
        if (c === 'roost') { roost(); return; }
        if (c === 'hoot') { hoot(); return; }
        if (c === 'read') { if (read()) return; }
        if (c === 'critic') { if (critic()) return; }

        set('perch', night ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
      }

      /* ---------- Brain ---------- */
      function think(dt, now) {
        const prevNow = owl.now;
        owl.now = now;
        const s = owl.state;
        const SCALE = core.scale;
        const night = isNight();
        const busy = BUSY.has(s);

        owl.st += dt;

        /* no state but a carrying one may keep hold of the cursor */
        if (carry.active && s !== 'huntCarry' && s !== 'swoopCarry' && s !== 'swoopRelease') carry.drop();
        /* a hunt in the air when the frames stopped (effects off, tab hidden) or the cursor left: end it quietly */
        if (HUNT_AIR.has(s) && ((prevNow > 0 && now - prevNow > 400) || !huntCursorOn() || !core.allowed())) {
          huntEndQuiet();
          return;
        }

        /* deterministic cooldowns */
        owl.huntClock += dt;
        owl.coolHunt = Math.max(0, owl.coolHunt - dt);
        owl.coolSwoop = Math.max(0, owl.coolSwoop - dt);
        owl.coolTilt = Math.max(0, owl.coolTilt - dt);
        owl.coolScroll = Math.max(0, owl.coolScroll - dt);
        owl.coolRead = Math.max(0, owl.coolRead - dt);
        owl.coolCritic = Math.max(0, owl.coolCritic - dt);
        owl.coolHoot = Math.max(0, owl.coolHoot - dt);
        owl.coolRoost = Math.max(0, owl.coolRoost - dt);
        if (owl.rainFlinchT > 0) owl.rainFlinchT = Math.max(0, owl.rainFlinchT - dt);
        if (owl.rainWaryT > 0) owl.rainWaryT = Math.max(0, owl.rainWaryT - dt);
        const prevLookLock = owl.lookLock;
        owl.lookLock = Math.max(0, owl.lookLock - dt);
        if (prevLookLock > 0 && owl.lookLock <= 0) {
          owl.look = null;
        }

        /* the pet picker: anything that took it off the picker (a click, rain, a greeting...) lets go of it too */
        if (owl.pickActive && !PICK_STATES.has(s)) pickStop();
        if (!pkOpen()) {
          owl.pickDone = false;
        } else if (!owl.pickDone && !owl.pickActive && pickCalm(s) && pickOnScreen()) {
          owl.pickDone = true;
          if (startPick()) return;
        }
        if (PICK_STATES.has(s) && pickThink(dt, now, prevNow)) return;

        /* greeting cancellation safety: cursor hold/grab or surface loss cancels cleanly */
        if (GREET_STATES.has(s)) {
          if (cursor.busy() || carry.active) {
            abortFlightAndCarry();
            cancelGreeting();
            greet.done();
            owl.wingSpread = 0;
            owl.glideAmt = 0;
            set('perch', night ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
            return;
          }
          if (!FLIGHT.has(s) && !onScreen(owl.surf)) {
            cancelGreeting();
            greet.done();
            if (!glideToNextVisible()) set('perch', night ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
            return;
          }
        }

        /* pointer stillness tracker */
        if (M.has) {
          const moved = Math.hypot(M.x - owl.mLastX, M.y - owl.mLastY);
          if (moved > 2.5) {
            owl.mIdle = 0;
            owl.mLastX = M.x;
            owl.mLastY = M.y;
            if (owl.lookLock > 0 && moved > 12) {
              owl.lookLock = 0;
              owl.look = null;
            }
          } else {
            owl.mIdle += dt;
          }
        } else {
          owl.mIdle += dt;
        }

        if (REST.has(s)) {
          owl.n.bored = clamp(owl.n.bored + dt * (night ? 0.022 : 0.01), 0, 1);
        }

        const h = headW();
        const cp = cursor.pos();
        const dm = cp ? Math.hypot(cp.x - h.x, cp.y - h.y) : 1e9;

        /* track cursor quietly when perched/roosting (unless debug lookLock is active) */
        if (owl.lookLock <= 0 && (s === 'perch' || s === 'roost') && cp && dm < 1600 * SCALE) {
          owl.look = { x: cp.x, y: cp.y };
          owl.lookT = now;
        } else if (owl.lookLock <= 0 && !GREET_ACTIVE.has(s) && owl.look && now - owl.lookT > 1800) {
          owl.look = null;
        }

        /* returning-visitor / messenger / fetched sight poll while settled in natural perch idle */
        if (greet.pending && REST.has(s) && !MSG_STATES.has(s) && !owl.msgHandedOff && !cursor.busy() && !carry.active && onScreen(owl.surf)) {
          const gt = greet.sight();
          if (gt) { handleSight(gt); return; }
        }

        /* 1. Fast scroll -> relocate calmly if perch moved near edge */
        if (s !== 'away' && !FLIGHT.has(s) && !MSG_STATES.has(s) && s !== 'pickDroop' && core.scrollSpd > 320 && owl.coolScroll <= 0) {
          const r = surfRect(owl.surf, _rect);
          if (!r || r.y < core.headerB + 48 || r.y > innerHeight - 36) {
            if (glideToNextVisible()) return;
          }
        }

        /* 2. Rare real hunt: a calm perched owl locks on to the cursor (no provoking needed) */
        if (s === 'perch' && owl.st > 2.5 && owl.coolHunt <= 0 && owl.huntClock > 12 && core.fine
          && !isMessenger && !owl.msgHandedOff && !owl.fetchedActive && !greet.pending && !owl.greetEntering
          && !carry.active && !cursor.busy() && !core.talking && owl.rainWaryT <= 0
          && M.has && cp && cp.x > 60 && cp.x < innerWidth - 60
          && cp.y > core.headerB + 60 && cp.y < innerHeight - 40
          && dm > 70 * SCALE && dm < 900 * SCALE && onScreen(owl.surf)
          && chance(dt * 0.05)) {
          if (hunt()) return;
        }

        /* 3. Silent swoop on calm / slowly drifting cursor in an open area */
        const cursorOpen = cp && cp.x > 72 && cp.x < innerWidth - 72
          && cp.y > core.headerB + 78 && cp.y < innerHeight - 54;
        const calmCursor = M.has && M.spd < 140 && owl.mIdle >= 0.35;
        if (!busy && !carry.active && !cursor.busy() && !isMessenger && !MSG_STATES.has(s) && owl.coolSwoop <= 0
          && calmCursor && cursorOpen && dm > 75 * SCALE && dm < 560 * SCALE
          && chance(dt * (night ? 0.24 : 0.08))) {
          swoop();
          return;
        }

        /* periodic surface check */
        if (now > owl.checkAt) {
          owl.checkAt = now + 400;
          watchSurface();
        }

        /* ---------- State Machine ---------- */
        switch (owl.state) {
          case 'away':
            if (owl.st > owl.dur) enter();
            break;

          case 'perch': {
            /* curious sideways head tilt when calmly watching a nearby cursor */
            if (owl.tiltTimer <= 0 && owl.coolTilt <= 0 && cp && dm < 380 * SCALE && M.spd < 160 && chance(dt * 0.26)) {
              tilt();
            }
            /* daytime gentle doze with one eye half-open */
            if (!night && owl.lookLock <= 0 && owl.tiltTimer <= 0 && (owl.mIdle > 2.2 || !M.has)) {
              owl.dozeSnoreCD -= dt;
              if (owl.dozeSnoreCD <= 0 && owl.dozeAmt > 0.72) {
                owl.dozeSnoreCD = rnd(4.5, 7.8);
                if (chance(0.45)) owl.dozeEye = -owl.dozeEye;
                puff('z', owl.x + 12 * SCALE, owl.y - 45 * SCALE, 2.2);
              }
            } else {
              clearSleepParticles();
            }
            if (owl.st > owl.dur) next();
            break;
          }

          case 'fly': {
            const done = flight.step(dt);
            if (done) {
              owl.wingSpread = 0;
              owl.glideAmt = 0;
              owl.sqY = 0.92;
              const post = owl.postFlight;
              const meta = owl.postMeta;
              owl.postFlight = null;
              owl.postMeta = null;
              if (post === 'greetWait') {
                owl.greetEntering = false;
                owl.greetAwayDir = owl.flyDir || 1;
                const awayMag = memory.longing === 'long' ? 2.95 : 2.45;
                owl.headYawT = owl.greetAwayDir * awayMag;
                if (!night) owl.dozeAmt = 0.55;
                set('greetWait', 3.4);
              }
              else if (post === 'read') startReadNow();
              else if (post === 'critic') startCriticNow(meta);
              else if (post === 'rainWary') startRainWary();
              else if (post === 'huntProud') startHuntProud();
              else if (post === 'huntPuzzled') startHuntPuzzled();
              else if (post === 'pickCheer') startPickCheer();
              else if (owl.plan.length) next();
              else set('perch', night ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
            }
            break;
          }

          case 'swoopDown': {
            if (owl.swoopHasMouse && M.spd > 360) {
              abortSwoopToHome();
              break;
            }
            const done = flight.step(dt);
            if (done) {
              startSwoopCarryUp();
            }
            break;
          }

          case 'swoopCarry': {
            if (owl.swoopHasMouse && M.spd > 360) {
              abortSwoopToHome();
              break;
            }
            const done = flight.step(dt);
            const cst = carry.update(now);
            if (cst === 'stolen' || cst === 'timeout') {
              abortSwoopToHome();
              break;
            }
            if (done) {
              owl.wingSpread = 0;
              owl.glideAmt = 0;
              owl.sqY = 0.92;
              owl.headYawT = 0;
              owl.headPitchT = 0.30;
              const rem = clamp(3.6 - carry.elapsed(now), 0.25, 0.55);
              set('swoopRelease', rem);
            }
            break;
          }

          case 'swoopRelease': {
            if (owl.swoopHasMouse && M.spd > 340) {
              carry.drop();
              set('perch', rnd(6, 11));
              break;
            }
            const cst = carry.update(now);
            if (cst === 'stolen' || cst === 'timeout' || owl.st > owl.dur) {
              carry.drop();
              set('perch', night ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
            }
            break;
          }

          case 'puff':
          case 'happyFluff':
            if (owl.st > owl.dur) {
              set('perch', night ? rnd(6, 11) : rnd(9, 16));
            }
            break;

          /* --- The hunt --- */
          case 'huntLock': {
            if (!huntCursorOn() || cursor.busy()) { huntEndQuiet(); break; }
            /* eyes fixed on the prey: the head follows it live */
            const a = computeHeadTarget(cp.x, cp.y);
            owl.headYawT = a.yaw;
            owl.headPitchT = a.pitch;
            if (owl.st > owl.dur) startHuntSwoop();
            break;
          }

          case 'huntSwoop': {
            const done = flight.step(dt);
            if (done) huntGrab();
            break;
          }

          case 'huntCarry': {
            const done = flight.step(dt);
            const cst = carry.update(now);
            if (cst === 'stolen') {
              /* pulled free or clicked: it stops fleeing (a cursor that left the window ends it quietly) */
              if (huntCursorOn()) startHuntBrake();
              else huntEndQuiet();
              break;
            }
            if (cst === 'idle') { huntEndQuiet(); break; }
            owl.huntTug = clamp(cursor.tug(), 0, 1);
            if (cst === 'timeout' || done) huntArrive();
            break;
          }

          case 'huntBrake': {
            const done = flight.step(dt);
            if (done) huntLand('huntPuzzled');
            break;
          }

          case 'huntProud':
            if (owl.st > owl.dur) {
              owl.headTiltT = 0;
              owl.headPitchT = 0;
              set('perch', huntPerchDur());
            }
            break;

          case 'huntPuzzled': {
            /* a second slow blink while it stares, then back to normal */
            if (owl.huntBlinks === 1 && owl.st > 1.15) {
              owl.huntBlinks = 2;
              owl.blinkL = 0.32;
              owl.blinkR = 0.32;
              owl.blinkDelayR = 0;
            }
            if (owl.st > owl.dur) {
              owl.headTiltT = 0;
              owl.headPitchT = 0;
              set('perch', huntPerchDur());
            }
            break;
          }

          case 'read': {
            owl.readPhase += dt * 1.45;
            /* gentle left-to-right scanning across lines of code + line-return */
            const lineU = owl.readPhase % 2.4;
            const scan = lineU < 2.0 ? lerp(-0.46, 0.46, lineU / 2.0) : lerp(0.46, -0.46, (lineU - 2.0) / 0.4);
            owl.headYawT = scan;
            owl.headPitchT = 0.28 + Math.sin(owl.readPhase * 1.3) * 0.05;
            owl.readMarkCD -= dt;
            if (owl.readMarkCD <= 0) {
              owl.readMarkCD = rnd(1.8, 2.6);
              const txt = READ_MARKS[owl.readMarkIdx % READ_MARKS.length];
              owl.readMarkIdx++;
              showMark(20, -52, txt, 1.35);
            }
            if (owl.st > owl.dur) {
              clearTransient();
              set('perch', night ? rnd(6.5, 12.0) : rnd(10.0, 17.0));
            }
            break;
          }

          case 'critic': {
            owl.criticPhase += dt;
            if (owl.criticPhase < 0.85) {
              /* scrutinizing the film frame silently */
              owl.headYawT = owl.criticFaceDir * 0.44;
              owl.headPitchT = 0.22;
              owl.headTiltT = -owl.criticFaceDir * 0.09;
            } else {
              owl.criticStarsOn = true;
              const vp = owl.criticPhase - 0.85;
              if (owl.criticVerdict === 'shake') {
                /* slow disapproving head shake */
                owl.headYawT = Math.sin(vp * 3.1) * 0.52;
                owl.headPitchT = 0.10;
                owl.headTiltT = Math.sin(vp * 3.1) * -0.07;
              } else {
                /* dignified satisfied slow nod */
                owl.headYawT = owl.criticFaceDir * 0.24;
                owl.headPitchT = 0.14 + Math.sin(vp * 3.4) * 0.22;
                owl.headTiltT = 0;
              }
            }
            if (owl.st > owl.dur) {
              clearTransient();
              set('perch', night ? rnd(6.5, 12.0) : rnd(10.0, 17.0));
            }
            break;
          }

          case 'hoot': {
            owl.hootT -= dt;
            if (owl.hootT <= 0 && owl.hootStep < 2) {
              owl.hootStep++;
              owl.hootT = 9;
              owl.beakOpen = 0.80;
              const wDir = owl.headYaw >= 0 ? 1 : -1;
              spawnWave(wDir * 17, -30, wDir);
              showMark(wDir * 25, -51, 'hoo', 1.1);
            }
            if (owl.st > owl.dur) {
              clearTransient();
              set('perch', night ? rnd(6.5, 12.0) : rnd(10.0, 17.0));
            }
            break;
          }

          case 'roost':
            if (owl.st > owl.dur) {
              set('perch', night ? rnd(6.5, 12.0) : rnd(10.0, 18.0));
            }
            break;

          case 'rainShield': {
            if (owl.rainWakeHop > 0) {
              const u = clamp(owl.st / owl.rainWakeHop, 0, 1);
              owl.air = u < 1 ? Math.sin(u * Math.PI) * 9 * SCALE : 0;
              if (u >= 1) owl.rainWakeHop = 0;
            } else {
              owl.air = 0;
            }
            if (owl.st >= owl.dur) {
              owl.air = 0;
              owl.rainWakeHop = 0;
              if (!launchRainEscape(owl.rainAway)) {
                startRainWary();
              }
            }
            break;
          }

          case 'rainWary':
            if (owl.st > owl.dur) {
              owl.headTiltT = 0;
              owl.headPitchT = 0;
              set('perch', night ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
            }
            break;

          /* --- Returning-visitor greeting states --- */
          case 'greetWait': {
            owl.greetEntering = false;
            if (greet.pending) {
              const gt = greet.sight();
              if (gt) { greet.done(); startGreeting(gt); break; }
            } else {
              set('perch', night ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
              break;
            }
            if (owl.st > owl.dur) {
              set('perch', night ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
            }
            break;
          }

          case 'greetFlyover': {
            const done = flight.step(dt);
            if (done) {
              if (owl.greetFlyoverLeg === 0) {
                owl.greetFlyoverLeg = 1;
                const dest = (owl.greetDest && owl.greetDest.surf && onScreen(owl.greetDest.surf))
                  ? owl.greetDest
                  : pickHighCornerPos(
                      flight.pickPerch({ sel: OWL_REST_SEL, exclude: null, mode: 'highest', allowFloor: true }),
                      false
                    );
                const ok = dest && flight.start(
                  { surf: dest.surf, x: dest.x },
                  {
                    style: 'glide',
                    speed: 350,
                    minDur: 0.42,
                    maxDur: 0.56,
                    arc: 22,
                    flapRate: 3.0,
                    retarget: true,
                    retargetSel: OWL_REST_SEL,
                    marginTop: core.headerB + 42 * SCALE
                  }
                );
                if (ok) {
                  owl.flyDir = flight.dir || owl.dir || 1;
                  owl.wingSpread = Math.max(owl.wingSpread, 0.82);
                  break;
                }
              }
              owl.wingSpread = 0;
              owl.glideAmt = 0;
              owl.sqY = 0.92;
              owl.greetAwayDir = owl.flyDir || 1;
              owl.greetStartYaw = Math.abs(owl.headYaw) >= 1.85 ? owl.headYaw : owl.greetAwayDir * 2.35;
              owl.headYaw = owl.greetStartYaw;
              startGreetTurn();
            }
            break;
          }

          case 'greetTurn': {
            const turnDur = owl.greetMode === 'tier3' ? 0.54 : 0.64;
            const u = clamp(owl.st / turnDur, 0, 1);
            owl.headYawT = lerp(owl.greetStartYaw, owl.greetTargetYaw, ease(u));
            owl.headPitchT = lerp(0.06, owl.greetTargetPitch, ease(u));
            if (owl.st >= turnDur * 0.68) {
              owl.headTiltT = -owl.greetAwayDir * (owl.greetMode === 'tier1' ? 0.16 : 0.34);
            } else {
              owl.headTiltT = 0;
            }
            if (owl.st > owl.dur) {
              if (owl.greetMode === 'tier1') startGreetBlink();
              else startGreetBow();
            }
            break;
          }

          case 'greetBlink':
            owl.headYawT = owl.greetTargetYaw;
            owl.headPitchT = owl.greetTargetPitch;
            owl.headTiltT = 0;
            if (owl.st > owl.dur) {
              finishGreeting(false);
            }
            break;

          case 'greetBow': {
            const isT3 = owl.greetMode === 'tier3';
            const h1At = isT3 ? 0.34 : 0.46;
            const h2At = isT3 ? 0.68 : 0.90;
            if (owl.greetHootCount === 0 && owl.st >= h1At) {
              owl.greetHootCount = 1;
              owl.beakOpen = 0.72;
              if (!owl.greetSaid) {
                owl.greetSaid = true;
                sayOwl(line());
              }
              const wDir = owl.greetTargetYaw >= 0 ? 1 : -1;
              spawnWave(wDir * 16, -29, wDir);
            } else if (owl.greetHootCount === 1 && owl.st >= h2At) {
              owl.greetHootCount = 2;
              owl.beakOpen = 0.76;
              const wDir = owl.greetTargetYaw >= 0 ? 1 : -1;
              spawnWave(wDir * 17, -30, wDir);
            }
            if (owl.st > owl.dur) {
              startGreetSettle();
            }
            break;
          }

          case 'greetSettle':
            if (owl.st > owl.dur) {
              finishGreeting(true);
            }
            break;

          case 'greetLong': {
            if (!owl.greetLongMarked && owl.st >= 1.88) {
              owl.greetLongMarked = true;
              if (!owl.greetSaid) {
                owl.greetSaid = true;
                sayOwl(line());
              }
            }
            if (owl.greetHootCount === 0 && owl.st >= 3.08) {
              owl.greetHootCount = 1;
              owl.beakOpen = 0.72;
              const wDir = owl.greetTargetYaw >= 0 ? 1 : -1;
              spawnWave(wDir * 16, -29, wDir);
            }
            if (owl.st > owl.dur) {
              finishGreeting(true);
            }
            break;
          }

          /* --- Messenger states --- */
          case 'msgReact': {
            if (owl.st >= owl.dur) {
              startMsgCall();
            }
            break;
          }

          case 'msgCall': {
            if (owl.msgHootCount === 1 && owl.st >= 0.36) {
              owl.msgHootCount = 2;
              owl.beakOpen = 0.74;
              const wDir = owl.msgDir;
              spawnWave(wDir * 17, -30, wDir);
            }
            if (owl.st >= owl.dur) {
              startMsgLeave();
            }
            break;
          }

          case 'msgLeave': {
            let done = false;
            if (flight.active) {
              done = flight.step(dt);
            } else {
              owl.x += owl.msgDir * 440 * SCALE * dt;
              owl.flyDir = owl.msgDir;
              owl.dir = owl.msgDir;
            }
            const off = owl.msgSide === 'left' ? owl.x <= -146 : owl.x >= innerWidth + 146;
            if (done || off || owl.st > owl.dur) {
              completeMsgHandoff();
            }
            break;
          }

          /* --- Fetched arrival states --- */
          case 'fetchedFly': {
            const done = flight.step(dt);
            if (done) {
              onFetchedLanded();
            }
            break;
          }

          case 'fetchedWait': {
            if (greet.pending) {
              const gt = greet.sight();
              if (gt) { startFetchedGreet(gt); break; }
            }
            if (owl.st > owl.dur) {
              set('perch', night ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
            }
            break;
          }

          case 'fetchedHello': {
            if (!owl.greetSaid && owl.st >= 0.14) {
              owl.greetSaid = true;
              sayOwl('hello');
              owl.greetHootCount = 1;
              owl.beakOpen = 0.76;
              const wDir = owl.greetTargetYaw >= 0 ? 1 : -1;
              spawnWave(wDir * 16, -29, wDir);
            } else if (owl.greetHootCount === 1 && owl.st >= 0.52) {
              owl.greetHootCount = 2;
              owl.beakOpen = 0.72;
              const wDir = owl.greetTargetYaw >= 0 ? 1 : -1;
              spawnWave(wDir * 17, -30, wDir);
            }
            if (owl.st > owl.dur) {
              cancelGreeting(true);
              greet.done();
              set('perch', night ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
            }
            break;
          }

          /* --- The pet picker --- */
          case 'pickFly': {
            /* could not get there in time: give up gracefully */
            if (owl.st > 3.5) { endPick(); break; }
            const done = flight.step(dt);
            if (done) pickLand();
            break;
          }

          case 'pickSit': {
            if (!pickPlace(dt)) { endPick(); break; }
            const hov = owl.pickHov;
            /* the mouse settled on a rival's button: off to block it */
            if (hov && hov !== PICK.mine && owl.pickHovT >= 0.35 && owl.st > 0.4) { pickFlyTo(hov, false); break; }
            if (hov === PICK.mine) owl.pickNodT = Math.max(owl.pickNodT, 0.45);
            owl.pickNodT = Math.max(0, owl.pickNodT - dt);
            break;
          }

          case 'pickBlock': {
            if (!pickPlace(dt)) { endPick(); break; }
            if (owl.pickHuffT > 0) {
              /* caught click: a quick indignant fluff with a little hop, still covering the button */
              owl.pickHuffT = Math.max(0, owl.pickHuffT - dt);
              const u = clamp((1 - owl.pickHuffT) / 0.28, 0, 1);
              owl.air = u < 1 ? Math.sin(u * Math.PI) * 5 * SCALE : 0;
              break;
            }
            owl.air = 0;
            const hov = owl.pickHov;
            /* the mouse settled on another button (a second rival, or its own): follow it, never jittery */
            if (hov && hov !== owl.pickTarget && owl.pickHovT >= 0.35 && owl.st > 0.5) { pickFlyTo(hov, false); break; }
            /* the mouse wandered off the buttons: back to its own after a moment */
            owl.pickIdleT = hov ? 0 : owl.pickIdleT + dt;
            if (owl.pickIdleT > 1.4) pickFlyTo(PICK.mine, false);
            break;
          }

          /* --- Sad goodbye & cheering up --- */
          case 'pickDroop':
            if (owl.st > owl.dur) startPickSad();
            break;

          case 'pickSad': {
            const done = flight.step(dt);
            const off = owl.pickSadDir < 0 ? owl.x <= -100 * SCALE : owl.x >= innerWidth + 100 * SCALE;
            if (done || off || owl.st > owl.dur) {
              flight.cancel();
              owl.wingSpread = 0;
              set('away', 6);
            }
            break;
          }

          case 'pickCheer':
            if (owl.st > owl.dur) {
              owl.headTiltT = 0;
              set('perch', night ? rnd(6.5, 12.0) : rnd(10.5, 19.0));
            }
            break;
        }
      }

      /* ---------- Animation ---------- */
      function animate(dt, now) {
        owl.now = now;
        const s = owl.state;
        const flying = FLIGHT.has(s);
        const night = isNight();

        /* slow calm breathing */
        owl.br = (owl.br + dt * (owl.dozeAmt > 0.5 ? 1.7 : 2.5)) % (TAU * 100);

        /* flight facing & wing/tail transitions */
        if (flying && flight.dir) owl.flyDir = flight.dir;
        owl.f = damp(owl.f, owl.flyDir, 12, dt);

        owl.wingSpread = damp(owl.wingSpread, flying ? 1 : 0, flying ? 20 : 16, dt);
        const laboring = s === 'huntCarry' || s === 'huntBrake';
        owl.glideAmt = damp(owl.glideAmt, (flying && s !== 'fetchedFly' && s !== 'msgLeave' && !laboring && flight.gliding) ? 1 : 0, 10, dt);
        /* flying off the page (messenger, sad goodbye) it never flares to land */
        const offFly = s === 'msgLeave' || s === 'pickSad';
        const fanT = (flying && !offFly && (flight.phase === 'flare' || s === 'huntBrake')) ? 1 : flying ? 0.65 : 0;
        owl.tailFan = damp(owl.tailFan, fanT, 10, dt);

        /* body pitch in flight follows heading cleanly, flaring upright to land */
        const flightSlope = flying ? Math.atan2(flight.vy, Math.max(85, Math.abs(flight.vx))) : 0;
        let pitchT = 0;
        /* carrying the cursor it strains harder as the visitor pulls (flaps faster, deeper, leans back) */
        owl.huntStrain = damp(owl.huntStrain, s === 'huntCarry' ? owl.huntTug : 0, 10, dt);
        owl.strainPhase = (owl.strainPhase + dt * TAU * 2.4 * owl.huntStrain) % (TAU * 100);
        if (s === 'huntBrake') {
          /* braking hard in the air: body thrown upright, tail fanned */
          pitchT = -0.18;
        } else if (flying) {
          if (flight.phase === 'takeoff') {
            pitchT = clamp(0.10 + flightSlope * 0.42, -0.22, 0.22);
          } else if (!offFly && flight.phase === 'flare') {
            const flareU = clamp((flight.u - 0.76) / 0.24, 0, 1);
            pitchT = lerp(0.18, -0.14, ease(flareU));
          } else {
            pitchT = clamp(0.26 + flightSlope * 0.58, -0.18, 0.52);
          }
          if (s === 'huntCarry') pitchT -= owl.huntStrain * 0.2;
          /* the sad goodbye: a heavier, drooping lean */
          if (s === 'pickSad') pitchT += 0.1;
        }
        owl.bodyPitch = damp(owl.bodyPitch, pitchT, 12, dt);

        /* reaction & accessory smooth weights */
        const puffT = s === 'puff' && owl.st < 1.55 ? 1.0
          : s === 'happyFluff' && owl.st < 1.35 ? 0.86
          : s === 'huntProud' && owl.st < 1.1 ? (owl.huntHoot ? 0.24 : 0.55)
          : s === 'huntPuzzled' ? 0.14
          : s === 'hoot' && owl.st < 1.35 ? 0.24
          : s === 'msgReact' ? 0.24
          : s === 'msgCall' && owl.st < 0.72 ? 0.22
          : s === 'fetchedHello' && owl.st < 1.15 ? 0.32
          : s === 'greetBow' && owl.st > 0.32 && owl.st < 1.15 ? 0.22
          : s === 'greetLong' && owl.st > 3.04 && owl.st < 3.62 ? 0.22
          : s === 'greetTurn' && owl.greetMode !== 'tier1' && owl.st > 0.45 ? 0.12
          : (s === 'roost' || s === 'greetSettle') ? 0.14
          : s === 'pickBlock' ? (owl.pickHuffT > 0.15 ? 1.0 : 0.1)
          : s === 'pickCheer' && owl.st < 1.35 ? 0.86
          : 0;
        owl.puffAmt = damp(owl.puffAmt, puffT, (s === 'puff' || s === 'happyFluff' || s === 'pickBlock' || s === 'pickCheer') ? 16 : 7, dt);

        let mantleT = 0;
        let bowT = 0;
        if (s === 'greetBow') {
          const b0 = owl.greetMode === 'tier3' ? 0.24 : 0.32;
          const b1 = owl.greetMode === 'tier3' ? 0.94 : 1.14;
          if (owl.st >= b0 && owl.st <= b1) {
            const bowArc = Math.sin(Math.PI * clamp((owl.st - b0) / (b1 - b0), 0, 1));
            mantleT = bowArc;
            bowT = bowArc;
          }
        } else if (s === 'fetchedHello' && owl.st >= 0.12 && owl.st <= 0.95) {
          const bowArc = Math.sin(Math.PI * clamp((owl.st - 0.12) / 0.83, 0, 1)) * 0.65;
          mantleT = bowArc;
          bowT = bowArc;
        } else if (s === 'msgCall' && owl.st > owl.dur - 0.34) {
          mantleT = 0.45;
        } else if (s === 'happyFluff' && owl.st < 1.2) {
          mantleT = 0.28;
        } else if (s === 'huntProud' && !owl.huntHoot && owl.st < 1.0) {
          mantleT = 0.22;
        } else if (s === 'pickCheer' && owl.st < 1.2) {
          mantleT = 0.28;
        }
        owl.mantleAmt = damp(owl.mantleAmt, mantleT, 12, dt);
        owl.bowAmt = damp(owl.bowAmt, bowT, 12, dt);
        /* both wings held open wide over a rival's button */
        owl.pickMantle = damp(owl.pickMantle, s === 'pickBlock' ? 1 : 0, 10, dt);

        /* hunting eyes: pupils open wide on the lock-on and stay wide through the swoop */
        const wideT = (s === 'huntLock' || s === 'huntSwoop') ? 1 : s === 'huntPuzzled' ? 0.45 : 0;
        owl.pupilWide = damp(owl.pupilWide, wideT, wideT > 0 ? 12 : 6, dt);

        /* small hunting head-bob (up-down with a little side sway) while it locks on */
        if (s === 'huntLock') {
          const bobIn = clamp(owl.st / 0.12, 0, 1);
          owl.huntBob = Math.sin(owl.st * TAU * 2.6) * 1.8 * bobIn;
          owl.huntBobX = Math.sin(owl.st * TAU * 1.3) * 1.1 * bobIn;
        } else {
          owl.huntBob = damp(owl.huntBob, 0, 14, dt);
          owl.huntBobX = damp(owl.huntBobX, 0, 14, dt);
        }

        const rainFlinchT = (!flying && (s === 'rainShield' || owl.rainFlinchT > 0)) ? 1.0 : 0;
        owl.rainFlinchAmt = damp(owl.rainFlinchAmt, rainFlinchT, rainFlinchT > 0 ? 28 : 14, dt);

        const sternT = (s === 'puff' && owl.st < 1.75) ? 1.0
          : (s === 'pickBlock' && owl.pickHuffT > 0) ? 1.0
          : (s === 'huntLock' || s === 'huntSwoop') ? 0.4
          : (s === 'critic' && owl.criticVerdict === 'shake') ? 0.82
          : 0;
        owl.sternAmt = damp(owl.sternAmt, sternT, 14, dt);

        const glassesT = (s === 'read' || s === 'critic') ? 1.0
          : (s === 'greetBow' && owl.greetMode === 'tier3' && owl.st >= 0.80 && owl.st <= 1.38) ? 1.0
          : (s === 'greetLong' && owl.st >= 1.42 && owl.st <= 2.78) ? 1.0
          : 0;
        owl.glassesAmt = damp(owl.glassesAmt, glassesT, 14, dt);

        owl.roostAmt = damp(owl.roostAmt, (s === 'roost' || s === 'greetSettle') ? 1 : 0, s === 'greetSettle' ? 9 : 7, dt);

        const greetGlowT = owl.greetMode === 'tier3'
          && (s === 'greetTurn' || (s === 'greetBow' && owl.st < 1.36)) ? 1 : 0;
        owl.greetGlowAmt = damp(owl.greetGlowAmt, greetGlowT, 10, dt);
        owl.nightGlow = damp(owl.nightGlow, night ? 1 : owl.greetGlowAmt, 10, dt);

        /* capped volume-preserving squash recovery */
        owl.sqY = damp(owl.sqY, 1, 14, dt);

        /* beak open (subtle hoot) */
        let beakT = 0;
        if (s === 'hoot' && ((owl.st < 0.34) || (owl.st > 0.56 && owl.st < 0.94))) {
          beakT = 0.75;
        } else if (s === 'msgCall' && (owl.st < 0.28 || (owl.st >= 0.36 && owl.st < 0.64))) {
          beakT = 0.76;
        } else if (s === 'fetchedHello' && ((owl.st >= 0.14 && owl.st < 0.36) || (owl.st >= 0.52 && owl.st < 0.74))) {
          beakT = 0.74;
        } else if (s === 'greetBow') {
          const isT3 = owl.greetMode === 'tier3';
          if (isT3
            ? ((owl.st >= 0.34 && owl.st < 0.54) || (owl.st >= 0.68 && owl.st < 0.86))
            : ((owl.st >= 0.46 && owl.st < 0.68) || (owl.st >= 0.90 && owl.st < 1.12))) {
            beakT = 0.72;
          }
        } else if (s === 'greetLong' && owl.st >= 3.08 && owl.st < 3.40) {
          beakT = 0.72;
        } else if (s === 'huntProud' && owl.huntHoot && owl.st < 0.42) {
          beakT = 0.72;
        } else if (s === 'pickBlock' && owl.pickHuffT > 0.62) {
          beakT = 0.8;
        } else if (s === 'pickCheer' && owl.st < 0.4) {
          beakT = 0.75;
        }
        owl.beakOpen = damp(owl.beakOpen, beakT, 18, dt);

        /* daytime doze blend (lifts immediately upon greeting recognition or rain alert) */
        const wantDoze = !night && s === 'perch' && owl.lookLock <= 0 && owl.tiltTimer <= 0
          && owl.rainWaryT <= 0 && owl.rainFlinchT <= 0
          && (owl.mIdle > 2.2 || !M.has) ? 1
          : (!night && s === 'greetWait') ? 0.55
          : 0;
        owl.dozeAmt = damp(owl.dozeAmt, wantDoze, wantDoze > 0 ? 2.2 : 14, dt);

        /* ---------- 180° 2.5D Head Tracking & Tilt ---------- */
        if (flying) {
          if (((s === 'fly' && owl.greetEntering) || (s === 'greetFlyover' && owl.greetFlyoverLeg === 1))
            && flight.phase === 'flare') {
            const awayMag = memory.longing === 'long' ? 2.95 : 2.40;
            owl.headYawT = (owl.flyDir || 1) * awayMag;
          } else {
            /* 3/4 front flight: face turned toward the viewer with a slight lead toward travel direction */
            owl.headYawT = owl.flyDir * 0.36;
          }
          owl.headPitchT = (s === 'swoopDown' || s === 'huntSwoop') ? 0.22
            : s === 'huntCarry' ? 0.18
            : clamp(flightSlope * 0.26, -0.14, 0.20);
          if (s === 'pickFly') {
            /* flying over or between the buttons it keeps its eyes on the mouse */
            const cp = cursor.pos();
            if (cp) {
              const a = computeHeadTarget(cp.x, cp.y);
              owl.headYawT = clamp(a.yaw, -1.5, 1.5);
              owl.headPitchT = clamp(a.pitch, -0.2, 0.3);
            }
          }
          if (s === 'pickSad') {
            /* head low on the way out, with one look back at the visitor halfway */
            const u = flight.active ? flight.u : 1;
            const back = u > 0.34 && u < 0.64;
            owl.headYawT = back ? -owl.flyDir * 0.95 : owl.flyDir * 0.42;
            owl.headPitchT = back ? 0.06 : 0.34;
          }
          owl.headTiltT = 0;
          owl.tiltTimer = 0;
        } else if (s === 'greetWait') {
          const awayMag = memory.longing === 'long' ? 2.95 : 2.45;
          owl.headYawT = owl.greetAwayDir * awayMag;
          owl.headPitchT = 0.06;
          owl.headTiltT = 0;
        } else if (s === 'greetBow') {
          owl.headYawT = owl.greetTargetYaw;
          if (owl.greetMode === 'tier3' && owl.st >= 0.80 && owl.st <= 1.38) {
            owl.headPitchT = owl.greetTargetPitch + 0.14;
            owl.headTiltT = -owl.greetAwayDir * 0.12;
          } else {
            owl.headPitchT = owl.greetTargetPitch + owl.bowAmt * 0.24 - owl.beakOpen * 0.10;
            owl.headTiltT = 0;
          }
        } else if (s === 'greetLong') {
          if (owl.st < 0.80) {
            owl.headYawT = lerp(owl.greetStartYaw, owl.greetTargetYaw, ease(owl.st / 0.80));
            owl.headPitchT = 0.02;
            owl.headTiltT = 0;
          } else if (owl.st < 1.64) {
            owl.headYawT = owl.greetTargetYaw;
            owl.headPitchT = owl.greetTargetPitch;
            owl.headTiltT = 0;
          } else if (owl.st < 2.48) {
            owl.headYawT = owl.greetTargetYaw;
            owl.headPitchT = owl.greetTargetPitch + Math.sin(Math.PI * ((owl.st - 1.64) / 0.84)) * 0.34;
            owl.headTiltT = 0;
          } else {
            owl.headYawT = owl.greetTargetYaw;
            owl.headPitchT = owl.greetTargetPitch - owl.beakOpen * 0.14;
            owl.headTiltT = 0;
          }
        } else if (s === 'perch' || s === 'roost') {
          if (owl.tiltTimer > 0) {
            owl.tiltTimer -= dt;
            if (owl.tiltTimer <= 0) owl.headTiltT = 0;
          }
          if (core.talking) {
            /* while its words are up it looks at you: the cursor, or straight out of the page on touch */
            const cp = cursor.pos();
            if (cp) {
              if (!owl.look) owl.look = { x: cp.x, y: cp.y };
              owl.look.x = cp.x; owl.look.y = cp.y;
              const a = computeHeadTarget(cp.x, cp.y);
              owl.headYawT = a.yaw;
              owl.headPitchT = a.pitch;
            } else {
              owl.headYawT = 0;
              owl.headPitchT = 0.04;
            }
          } else if (owl.lookLock <= 0) {
            if (owl.look) {
              const a = computeHeadTarget(owl.look.x, owl.look.y);
              owl.headYawT = a.yaw;
              owl.headPitchT = a.pitch;
            } else {
              /* gentle dignified front watch */
              owl.headYawT = Math.sin(owl.br * 0.22) * 0.14;
              owl.headPitchT = owl.dozeAmt * 0.12;
            }
          }
        } else if (s === 'msgReact') {
          owl.headYawT = owl.msgTargetYaw;
          owl.headPitchT = owl.msgTargetPitch;
          owl.headTiltT = -owl.msgDir * 0.26;
        } else if (s === 'msgCall') {
          /* it calls the other animal: head swivelled toward the side that animal will come from */
          owl.headYawT = owl.msgDir * 1.48;
          owl.headPitchT = -0.08 - owl.beakOpen * 0.06;
          owl.headTiltT = 0;
        } else if (s === 'fetchedWait') {
          owl.headYawT = 0;
          owl.headPitchT = 0.04;
          owl.headTiltT = 0;
        } else if (s === 'fetchedHello') {
          owl.headYawT = owl.greetTargetYaw;
          owl.headPitchT = owl.greetTargetPitch + owl.bowAmt * 0.18 - owl.beakOpen * 0.08;
          owl.headTiltT = owl.st < 1.1 ? -owl.greetAwayDir * 0.22 : 0;
        } else if (s === 'hoot') {
          owl.headPitchT = -0.16 - owl.beakOpen * 0.12;
          owl.headTiltT = 0;
        } else if (s === 'rainShield') {
          owl.headYawT = clamp(owl.rainSide * 0.18, -0.35, 0.35);
          owl.headPitchT = 0.16;
          owl.headTiltT = -owl.rainSide * 0.12;
        } else if (s === 'rainWary') {
          owl.headYawT = clamp(-owl.rainAway * 0.42, -0.65, 0.65);
          owl.headPitchT = -0.38;
          owl.headTiltT = -owl.rainAway * 0.14;
        } else if (s === 'huntLock') {
          owl.headTiltT = 0;
        } else if (s === 'huntPuzzled') {
          /* stares at the cursor that got away, big head tilting slowly side to side */
          const cp = cursor.pos();
          if (cp) {
            const a = computeHeadTarget(cp.x, cp.y);
            owl.headYawT = clamp(a.yaw, -1.4, 1.4);
            owl.headPitchT = a.pitch;
          }
          owl.headTiltT = Math.sin(owl.st * 3.3) * 0.42;
        } else if (s === 'pickSit') {
          /* on its own button it watches the mouse; "yes, me!": big slow nods when the mouse is on its button */
          const cp = cursor.pos();
          let yaw = 0, pitch = 0.04;
          if (cp) {
            const a = computeHeadTarget(cp.x, cp.y);
            yaw = clamp(a.yaw, -1.3, 1.3);
            pitch = clamp(a.pitch, -0.2, 0.3);
          }
          if (owl.pickNodT > 0) {
            /* nodding at the mouse: the face stays on it, only the pitch swings */
            owl.pickNodPh += dt * TAU * 1.7;
            owl.headYawT = yaw;
            owl.headPitchT = clamp(pitch, -0.2, 0.3) * 0.5 + 0.06 + Math.sin(owl.pickNodPh) * 0.34;
          } else {
            owl.pickNodPh = 0;
            owl.headYawT = yaw;
            owl.headPitchT = pitch;
          }
          owl.headTiltT = 0;
        } else if (s === 'pickBlock') {
          const cp = cursor.pos();
          if (owl.pickHuffT > 0 && cp) {
            /* indignant: glares straight at the one who clicked */
            const a = computeHeadTarget(cp.x, cp.y);
            owl.headYawT = clamp(a.yaw, -1.2, 1.2);
            owl.headPitchT = -0.04;
            owl.headTiltT = 0;
          } else {
            /* "no, no" said to the mouse's face: every 1.75 s a double head shake centred on the mouse,
               a short glance down at the button it guards, then straight back to watching the mouse */
            let yaw = 0, pitch = 0.04;
            if (cp) {
              const a = computeHeadTarget(cp.x, cp.y);
              yaw = clamp(a.yaw, -1.5, 1.5);
              pitch = clamp(a.pitch, -0.2, 0.3);
            }
            const p = owl.st % 1.75;
            if (p < 0.85) {
              const sh = Math.sin(p / 0.85 * TAU * 2);
              owl.headYawT = yaw + sh * 0.55;
              owl.headPitchT = pitch;
              owl.headTiltT = -sh * 0.08;
            } else if (p < 1.1) {
              owl.headYawT = yaw * 0.3;
              owl.headPitchT = 0.42;
              owl.headTiltT = 0;
            } else {
              owl.headYawT = yaw;
              owl.headPitchT = pitch;
              owl.headTiltT = 0;
            }
          }
        } else if (s === 'pickDroop') {
          /* told it is not the one: head sinks toward the side it will leave by */
          owl.headYawT = owl.pickSadDir * 0.45;
          owl.headPitchT = 0.36;
          owl.headTiltT = -owl.pickSadDir * 0.12;
        }
        /* the up-and-down of the nod, felt in the whole head */
        owl.pickNodY = damp(owl.pickNodY, s === 'pickSit' && owl.pickNodT > 0 ? (0.5 + 0.5 * Math.sin(owl.pickNodPh)) * 3.0 : 0, 18, dt);

        /* smooth dignified owl neck swivel (never wraps past +-PI!) */
        const yawRate = (s === 'greetTurn' || s === 'greetLong') ? 18
          : (s === 'huntLock' || s === 'pickBlock' || s === 'pickFly') ? 16
          : (s === 'msgReact' || s === 'msgCall' || s === 'fetchedHello' || s === 'rainShield' || s === 'rainWary') ? 14
          : flying ? 12
          : (s === 'critic' ? 7 : 8.5);
        owl.headYaw = clamp(damp(owl.headYaw, clamp(owl.headYawT, -Math.PI, Math.PI), yawRate, dt), -Math.PI, Math.PI);
        owl.headPitch = damp(owl.headPitch, owl.headPitchT, s === 'pickSit' ? 16 : 9, dt);
        owl.headTilt = damp(owl.headTilt, owl.headTiltT, 8, dt);

        /* subtle pupil lead toward target */
        const leadX = clamp((owl.headYawT - owl.headYaw) * 1.1, -0.75, 0.75);
        const leadY = s === 'rainWary' ? -0.78 : clamp(owl.headPitch * 1.4, -0.65, 0.75);
        owl.eyeLookX = damp(owl.eyeLookX, leadX, 12, dt);
        owl.eyeLookY = damp(owl.eyeLookY, leadY, 12, dt);

        /* ---------- Slow & Asynchronous Eye Blinks + Day/Night Eyelids ---------- */
        let baseL = 1, baseR = 1;
        let slowBlinkMode = false;
        const rainSnap = !flying && (s === 'rainShield' || owl.rainFlinchT > 0);
        if (rainSnap) {
          baseL = 0.02;
          baseR = 0.02;
        } else if (s === 'pickSit' && owl.pickNodT > 0) {
          /* pleased, softly lidded eyes while it nods, still open on the mouse */
          baseL = 0.8;
          baseR = 0.8;
        } else if (s === 'pickCheer') {
          baseL = owl.st < 0.95 ? 0.12 : 0.94;
          baseR = baseL;
        } else if (s === 'pickDroop' || s === 'pickSad') {
          /* sad, heavy lids */
          baseL = 0.5;
          baseR = 0.5;
        } else if (s === 'rainWary') {
          baseL = 1;
          baseR = 1;
        } else if (s === 'greetBlink') {
          slowBlinkMode = true;
          if (owl.st >= 0.08 && owl.st < 0.46) {
            baseL = 0.04;
            baseR = 0.04;
          }
        } else if (s === 'greetBow') {
          const blEnd = owl.greetMode === 'tier3' ? 0.30 : 0.34;
          if (owl.st < blEnd) {
            slowBlinkMode = true;
            baseL = 0.04;
            baseR = 0.04;
          } else if (owl.beakOpen > 0.22 && owl.glassesAmt < 0.25) {
            baseL = 0.14;
            baseR = 0.14;
          }
        } else if (s === 'greetLong') {
          if (owl.st >= 3.06 && owl.st < 3.48) {
            baseL = 0.14;
            baseR = 0.14;
          }
        } else if (s === 'greetSettle') {
          baseL = 0.86;
          baseR = 0.86;
        } else if (s === 'huntProud') {
          if (owl.huntHoot ? owl.beakOpen > 0.2 : owl.st < 0.9) {
            baseL = 0.12;
            baseR = 0.12;
          }
        } else if (s === 'happyFluff') {
          if (owl.st < 0.95) {
            baseL = 0.12;
            baseR = 0.12;
          } else {
            baseL = 0.94;
            baseR = 0.94;
          }
        } else if (s === 'msgCall' && owl.beakOpen > 0.22) {
          baseL = 0.18;
          baseR = 0.18;
        } else if (s === 'fetchedHello' && owl.beakOpen > 0.22) {
          baseL = 0.14;
          baseR = 0.14;
        } else if (s === 'hoot' && owl.beakOpen > 0.2) {
          baseL = 0.14;
          baseR = 0.14;
        } else if (s === 'critic' && owl.criticVerdict === 'nod' && owl.criticStarsOn) {
          baseL = 0.78;
          baseR = 0.78;
        } else if (owl.dozeAmt > 0.05) {
          /* daytime doze: one eye half-open watching, the other drowsily almost shut */
          const watchOpen = lerp(1, 0.44, owl.dozeAmt);
          const shutOpen = lerp(1, 0.14, owl.dozeAmt);
          baseL = owl.dozeEye > 0 ? shutOpen : watchOpen;
          baseR = owl.dozeEye > 0 ? watchOpen : shutOpen;
        } else if (s === 'roost') {
          baseL = 0.84;
          baseR = 0.84;
        }

        if (!flying && s !== 'puff' && s !== 'happyFluff' && s !== 'huntLock' && s !== 'huntProud' && s !== 'huntPuzzled' && s !== 'rainShield' && s !== 'rainWary' && s !== 'pickCheer' && !(s === 'pickSit' && owl.pickNodT > 0) && owl.rainFlinchT <= 0 && !GREET_STATES.has(s) && !MSG_STATES.has(s) && !FETCHED_STATES.has(s)) {
          owl.blinkCD -= dt;
          if (owl.blinkCD <= 0) {
            owl.blinkCD = rnd(3.2, 6.4);
            owl.blinkL = 0.32;
            if (chance(0.45)) {
              owl.blinkDelayR = rnd(0.075, 0.115);
            } else {
              owl.blinkR = 0.32;
            }
          }
        }
        if (owl.blinkDelayR > 0) {
          owl.blinkDelayR -= dt;
          if (owl.blinkDelayR <= 0) owl.blinkR = 0.32;
        }
        if (owl.blinkL > 0) owl.blinkL = Math.max(0, owl.blinkL - dt);
        if (owl.blinkR > 0) owl.blinkR = Math.max(0, owl.blinkR - dt);

        const targetL = owl.blinkL > 0.08 ? 0.04 : baseL;
        const targetR = owl.blinkR > 0.08 ? 0.04 : baseR;
        const lidRateL = rainSnap ? 28 : owl.blinkL > 0 ? 18 : slowBlinkMode ? 9 : 11;
        const lidRateR = rainSnap ? 28 : owl.blinkR > 0 ? 18 : slowBlinkMode ? 9 : 11;
        owl.openL = damp(owl.openL, targetL, lidRateL, dt);
        owl.openR = damp(owl.openR, targetR, lidRateR, dt);

        /* step transient effect pools */
        for (let i = 0; i < waves.length; i++) {
          const w = waves[i];
          if (!w.on) continue;
          w.t += dt;
          if (w.t >= w.life) w.on = false;
        }
        if (mark.on) {
          mark.t += dt;
          mark.y -= 9 * dt;
          if (mark.t >= mark.life) mark.on = false;
        }
        if (feather.on) {
          feather.t += dt;
          feather.x += (Math.cos(feather.t * 2.1) * 14 + feather.driftX) * dt;
          feather.y += (11.5 + Math.abs(Math.sin(feather.t * 2.1)) * 3.5) * dt;
          feather.rot = feather.baseRot + Math.sin(feather.t * 2.1) * 0.38;
          if (feather.t >= feather.life) feather.on = false;
        }

        /* sync debug pose summary */
        pz.headYaw = owl.headYaw;
        pz.headPitch = owl.headPitch;
        pz.headTilt = owl.headTilt;
        pz.openL = owl.openL;
        pz.openR = owl.openR;
        pz.nightGlow = owl.nightGlow;
        pz.doze = owl.dozeAmt;
        pz.puff = owl.puffAmt;
        pz.stern = owl.sternAmt;
        pz.wingSpread = owl.wingSpread;
        pz.pupilWide = owl.pupilWide;
        pz.strain = owl.huntStrain;
        pz.huntBob = owl.huntBob;
        pz.flapPhase = flight.flapPhase;
        pz.flightPhase = flight.phase;
        pz.glasses = owl.glassesAmt;
        pz.roost = owl.roostAmt;
        pz.mantle = owl.mantleAmt;
        pz.bow = owl.bowAmt;
        pz.beak = owl.beakOpen;
        pz.sqY = owl.sqY;
        pz.verdict = s === 'critic' ? owl.criticVerdict : '';
        pz.rainFlinch = owl.rainFlinchAmt;
        pz.rainWary = owl.rainWaryT;
        pz.pickMantle = owl.pickMantle;
      }

      /* ---------- Drawing Helpers (100% solid flat colours, zero gradients/blur/shadows) ---------- */

      function drawTalonFoot(fx, fy, spread) {
        /* fluffy feathered ankle puff */
        ctx.fillStyle = COL.footFeather;
        ctx.beginPath();
        ctx.ellipse(fx, fy - 3.9, 4.3, 3.3, 0, 0, TAU);
        ctx.fill();

        /* crisp dark curved talons gripping the perch edge */
        ctx.strokeStyle = COL.talon;
        ctx.lineWidth = 1.65;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(fx - 2.3, fy - 1.5);
        ctx.quadraticCurveTo(fx - 2.8 - spread, fy + 0.9, fx - 2.1 - spread, fy + 2.4);
        ctx.moveTo(fx, fy - 1.4);
        ctx.quadraticCurveTo(fx, fy + 1.1, fx + 0.1, fy + 2.7);
        ctx.moveTo(fx + 2.3, fy - 1.5);
        ctx.quadraticCurveTo(fx + 2.8 + spread, fy + 0.9, fx + 2.1 + spread, fy + 2.4);
        ctx.stroke();
      }

      function drawPerchedFeet() {
        const roost = clamp(owl.roostAmt, 0, 1);
        const rSide = owl.roostSide;
        const leftX = lerp(-6.2, rSide > 0 ? -2.0 : -6.2, roost);
        const rightX = lerp(6.2, rSide < 0 ? 2.0 : 6.2, roost);

        if (rSide > 0) {
          if (roost < 0.72) drawTalonFoot(rightX, -roost * 6.5, 0);
          drawTalonFoot(leftX, 0, 0.22);
        } else {
          if (roost < 0.72) drawTalonFoot(leftX, -roost * 6.5, 0);
          drawTalonFoot(rightX, 0, 0.22);
        }
      }

      function drawFlightFeet(fs, br, torsoTilt) {
        const carrying = owl.state === 'swoopCarry' || owl.state === 'huntCarry';
        const swooping = owl.state === 'swoopDown' || owl.state === 'huntSwoop';
        const flareDrop = (owl.state !== 'msgLeave' && owl.state !== 'pickSad' && flight.active && flight.phase === 'flare' && flight.u > 0.78)
          ? ease(clamp((flight.u - 0.78) / 0.22, 0, 1))
          : 0;

        if (carrying) {
          /* feathered legs & dark talons reaching straight down to carry the cursor */
          ctx.strokeStyle = COL.footFeather;
          ctx.lineWidth = 5.0;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-3.2, -9.0 + br); ctx.lineTo(-3.4, -2.6);
          ctx.moveTo(3.2, -9.0 + br); ctx.lineTo(3.4, -2.6);
          ctx.stroke();
          drawTalonFoot(-3.4, 0.8, 0.45);
          drawTalonFoot(3.4, 0.8, 0.45);
          return;
        }

        if (swooping) {
          /* talons thrust forward-down in swoopDown ready to snatch */
          const reach = ease(clamp(flight.u * 1.45, 0.35, 1));
          const fx = fs * lerp(3.4, 7.6, reach);
          const fy = lerp(-4.4, 0.4, reach) + br * 0.4;
          ctx.strokeStyle = COL.footFeather;
          ctx.lineWidth = 4.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(fs * 0.8 - 2.6, -9.0 + br); ctx.lineTo(fx - 2.8, fy - 3.2);
          ctx.moveTo(fs * 0.8 + 2.6, -9.0 + br); ctx.lineTo(fx + 2.8, fy - 3.2);
          ctx.stroke();
          drawTalonFoot(fx - 2.8, fy, 0.55);
          drawTalonFoot(fx + 2.8, fy, 0.55);
          return;
        }

        if (flareDrop > 0.02) {
          /* landing flare: feathered feet smoothly extend forward-down to catch the perch */
          const fx = fs * lerp(-1.5, 4.2, flareDrop);
          const fy = lerp(-6.2, -0.4, flareDrop);
          ctx.strokeStyle = COL.footFeather;
          ctx.lineWidth = 4.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(fs * 0.6 - 2.8, -8.8 + br); ctx.lineTo(fx - 3.2, fy - 3.4);
          ctx.moveTo(fs * 0.6 + 2.8, -8.8 + br); ctx.lineTo(fx + 3.2, fy - 3.4);
          ctx.stroke();
          drawTalonFoot(fx - 3.2, fy, 0.4 * flareDrop);
          drawTalonFoot(fx + 3.2, fy, 0.4 * flareDrop);
          return;
        }

        /* plain flight: feathered feet tucked neatly under lower belly */
        const ca = Math.cos(torsoTilt), sa = Math.sin(torsoTilt);
        for (let side = -1; side <= 1; side += 2) {
          const dx = side * 3.4 - fs * 0.8;
          const dy = 10.6;
          const tx = dx * ca - dy * sa;
          const ty = -16.5 + br + dx * sa + dy * ca;
          ctx.fillStyle = COL.footFeather;
          ctx.beginPath();
          ctx.ellipse(tx, ty, 3.0, 2.0, torsoTilt, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = COL.talon;
          ctx.lineWidth = 1.25;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx - fs * 0.8, ty + 1.0);
          ctx.lineTo(tx - fs * 2.2, ty + 1.7);
          ctx.stroke();
        }
      }

      function drawPerchedTail() {
        /* short compact tail just showing below the body */
        ctx.fillStyle = COL.tail;
        ctx.beginPath();
        ctx.moveTo(-5.8, -5.5);
        ctx.lineTo(5.8, -5.5);
        ctx.lineTo(4.2, 3.8);
        ctx.quadraticCurveTo(0, 5.2, -4.2, 3.8);
        ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.clip();
        ctx.fillStyle = COL.tailDark;
        ctx.fillRect(-6.5, 1.4, 13, 1.4);
        ctx.fillRect(-6.5, 3.5, 13, 2.0);
        ctx.restore();
      }

      function tracePerchedBody() {
        /* plump upright egg/pear owl silhouette (no neck; shoulders meet head cleanly) */
        ctx.beginPath();
        ctx.moveTo(0, -28.0);
        ctx.bezierCurveTo(10.8, -27.8, 15.6, -21.0, 16.8, -13.0);
        ctx.bezierCurveTo(17.6, -6.2, 12.6, -2.2, 0, -2.2);
        ctx.bezierCurveTo(-12.6, -2.2, -17.6, -6.2, -16.8, -13.0);
        ctx.bezierCurveTo(-15.6, -21.0, -10.8, -27.8, 0, -28.0);
        ctx.closePath();
      }

      function drawChevron(cx, cy, hw, hh) {
        ctx.moveTo(cx - hw, cy - hh * 0.45);
        ctx.lineTo(cx, cy + hh * 0.65);
        ctx.lineTo(cx + hw, cy - hh * 0.45);
      }

      function drawBreastMarkings() {
        /* pale throat bib directly under the facial disc */
        ctx.fillStyle = COL.bib;
        ctx.beginPath();
        ctx.ellipse(0, -21.8, 7.6, 3.5, 0, 0, TAU);
        ctx.fill();

        /* sparse warm-dark V-chevrons across the buff chest (8 marks, never full-width stripes) */
        ctx.strokeStyle = COL.fleck;
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        drawChevron(-4.3, -16.4, 1.7, 1.8);
        drawChevron(4.3, -16.4, 1.7, 1.8);
        drawChevron(-6.8, -12.1, 1.7, 1.8);
        drawChevron(0.0, -12.5, 1.8, 1.9);
        drawChevron(6.8, -12.1, 1.7, 1.8);
        drawChevron(-4.5, -8.0, 1.7, 1.8);
        drawChevron(4.5, -8.0, 1.7, 1.8);
        drawChevron(0.0, -5.2, 1.5, 1.6);
        ctx.stroke();
      }

      function drawFoldedWings(puff, mantle = 0, skipSide = 0) {
        if (owl.wingSpread >= 0.08) return;
        const m = clamp(mantle, 0, 1);
        const flareOut = puff * 1.5 + m * 2.2;
        for (let side = -1; side <= 1; side += 2) {
          if (side === skipSide) continue;
          ctx.save();
          ctx.scale(side, 1);
          if (m > 0.01) {
            ctx.translate(9.6, -22.2);
            ctx.rotate(-m * 0.24);
            ctx.translate(-9.6, 22.2 - m * 1.5);
          }

          /* cloak-like folded wing wrapping smoothly along the flank */
          ctx.beginPath();
          ctx.moveTo(9.8 + flareOut * 0.4, -24.4 - m * 1.4);
          ctx.bezierCurveTo(18.0 + flareOut, -20.6 - m * 2.2, 19.2 + flareOut, -9.2, 12.8 + flareOut * 0.4, -1.8);
          ctx.bezierCurveTo(9.6, -1.0, 8.6, -5.4, 9.2, -13.0);
          ctx.bezierCurveTo(9.5, -18.2, 8.2, -22.4, 9.8 + flareOut * 0.4, -24.4 - m * 1.4);
          ctx.closePath();
          ctx.fillStyle = COL.wing;
          ctx.fill();

          ctx.save();
          ctx.clip();
          /* dark lower flight feathers */
          ctx.fillStyle = COL.wingDark;
          ctx.beginPath();
          ctx.ellipse(14.8 + flareOut * 0.5, -5.0, 5.4, 6.8, 0.22, 0, TAU);
          ctx.fill();

          /* scalloped pale covert spots (NOT horizontal stripes) */
          ctx.fillStyle = COL.wingBar;
          ctx.beginPath();
          ctx.ellipse(12.2 + flareOut * 0.35, -19.2, 2.0, 1.25, 0.32, 0, TAU);
          ctx.ellipse(15.2 + flareOut * 0.55, -16.4, 1.9, 1.2, 0.28, 0, TAU);
          ctx.ellipse(12.0 + flareOut * 0.35, -14.0, 2.0, 1.25, 0.24, 0, TAU);
          ctx.ellipse(15.4 + flareOut * 0.55, -11.2, 1.85, 1.15, 0.22, 0, TAU);
          ctx.ellipse(12.4 + flareOut * 0.35, -8.8, 1.8, 1.1, 0.20, 0, TAU);
          ctx.fill();
          ctx.restore();

          ctx.restore();
        }
      }

      /* ---------- Raised Umbrella Wing Over the Crown (single folded wing lifted on letter side) ---------- */
      function drawUmbrellaWing(wingSide, flinch, br) {
        if (flinch <= 0.03 || owl.wingSpread >= 0.08) return;
        const u = ease(clamp(flinch, 0, 1));
        const omt = 1 - u;
        const w0 = omt * omt;
        const w1 = 2 * omt * u;
        const w2 = u * u;

        const s0x = w0 * 9.8 + w1 * 10.6 + w2 * 10.4;
        const s0y = w0 * -24.4 + w1 * -23.0 + w2 * -20.6;
        const wcX = w0 * 15.2 + w1 * 20.6 + w2 * 21.8;
        const wcY = w0 * -21.8 + w1 * -22.5 + w2 * -28.2;
        const w0x = w0 * 17.6 + w1 * 23.0 + w2 * 18.6;
        const w0y = w0 * -13.8 + w1 * -29.0 + w2 * -39.4;
        const acX = w0 * 17.8 + w1 * 22.6 + w2 * 2.4;
        const acY = w0 * -6.4 + w1 * -38.5 + w2 * -50.6;
        const t0x = w0 * 12.8 + w1 * 27.5 + w2 * -14.6;
        const t0y = w0 * -1.8 + w1 * -43.5 + w2 * -42.2;
        const tcX = w0 * 10.8 + w1 * 26.2 + w2 * -16.6;
        const tcY = w0 * -1.2 + w1 * -40.5 + w2 * -39.2;
        const t1x = w0 * 9.6 + w1 * 23.5 + w2 * -12.4;
        const t1y = w0 * -2.4 + w1 * -38.5 + w2 * -36.8;
        const icX = w0 * 8.8 + w1 * 21.2 + w2 * 2.4;
        const icY = w0 * -7.5 + w1 * -35.0 + w2 * -42.4;
        const iwX = w0 * 9.2 + w1 * 15.5 + w2 * 13.8;
        const iwY = w0 * -14.0 + w1 * -26.5 + w2 * -33.6;
        const isX = w0 * 9.2 + w1 * 11.2 + w2 * 13.2;
        const isY = w0 * -20.0 + w1 * -23.0 + w2 * -25.4;
        const s1x = w0 * 8.4 + w1 * 8.8 + w2 * 8.4;
        const s1y = w0 * -22.4 + w1 * -22.0 + w2 * -20.8;

        ctx.save();
        ctx.translate(0, br * 0.45);
        ctx.scale(wingSide >= 0 ? 1 : -1, 1);

        ctx.beginPath();
        ctx.moveTo(s0x, s0y);
        ctx.quadraticCurveTo(wcX, wcY, w0x, w0y);
        ctx.quadraticCurveTo(acX, acY, t0x, t0y);
        ctx.quadraticCurveTo(tcX, tcY, t1x, t1y);
        ctx.quadraticCurveTo(icX, icY, iwX, iwY);
        ctx.quadraticCurveTo(isX, isY, s1x, s1y);
        ctx.closePath();

        ctx.fillStyle = COL.wing;
        ctx.fill();

        ctx.save();
        ctx.clip();

        /* dark primary feathers toward the far umbrella tip */
        ctx.fillStyle = COL.wingDark;
        ctx.beginPath();
        ctx.ellipse((t0x + t1x) * 0.5 + u * 3.5, (t0y + t1y) * 0.5, 8.2, 5.4, lerp(0.22, -0.28, u), 0, TAU);
        ctx.fill();

        /* scalloped pale covert spots following the arched wing */
        ctx.fillStyle = COL.wingBar;
        const spotRot = lerp(0.28, -0.18, u);
        ctx.beginPath();
        ctx.ellipse(lerp(s0x, w0x, 0.55) + 1.0, lerp(s0y, w0y, 0.55) + 1.0, 2.0, 1.2, lerp(0.32, -0.85, u), 0, TAU);
        ctx.ellipse(lerp(w0x, acX, 0.42), lerp(w0y, acY, 0.42) + 2.4 * u, 2.1, 1.25, spotRot, 0, TAU);
        ctx.ellipse(0.25 * w0x + 0.5 * acX + 0.25 * t0x, 0.25 * w0y + 0.5 * acY + 0.25 * t0y + 2.4 * u, 2.1, 1.2, spotRot * 0.4, 0, TAU);
        ctx.ellipse(lerp(acX, t0x, 0.55), lerp(acY, t0y, 0.55) + 2.8 * u, 1.9, 1.15, lerp(0.20, 0.22, u), 0, TAU);
        ctx.fill();

        ctx.restore();

        /* crisp dark rim along underside of the arched umbrella so it separates cleanly from the crown */
        if (u > 0.35) {
          ctx.strokeStyle = COL.wingDark;
          ctx.lineWidth = 1.15;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(t1x, t1y);
          ctx.quadraticCurveTo(icX, icY, iwX, iwY);
          ctx.stroke();
        }

        ctx.restore();
      }

      /* ---------- Very Broad Fingered Owl Wings in 3/4 Front Flight (slow deep beats / flat glide) ---------- */
      function drawFlightWing(fs, wingSide, br, torsoTilt) {
        const spread = clamp(owl.wingSpread, 0, 1);
        if (spread < 0.08) return;
        const unfold = lerp(0.45, 1.0, ease(spread));
        const isLead = wingSide > 0;
        const strain = clamp(owl.huntStrain, 0, 1);
        const flapPh = flight.flapPhase + owl.strainPhase;
        const rawPhase = isLead ? flapPh - 0.09 : flapPh;
        const sFlap = Math.sin(rawPhase);
        const cFlap = Math.cos(rawPhase);
        const amp = clamp(flight.flapAmp + strain * 0.3, 0, 1);
        const g = clamp(owl.glideAmt, 0, 1);
        const swooping = owl.state === 'swoopDown' || owl.state === 'huntSwoop';

        /* slow deep wing beats with soft wrist lag at the top of the beat, vs flat arched owl glides;
           hauling the cursor against a pull, the beats go deeper */
        const deep = owl.state === 'fetchedFly' ? 1.18 : 1.0 + strain * 0.24;
        const aInFlap = -sFlap * 0.62 * deep * amp;
        const up = (sFlap + 1) * 0.5;
        const aOutFlap = aInFlap + (cFlap * 0.26 + up * up * 0.38) * amp;
        const flareArch = (flight.active && flight.phase === 'flare')
          ? ease(clamp((flight.u - 0.78) / 0.14, 0, 1)) * 0.10
          : 0;
        const aInGlide = (swooping ? (isLead ? -0.15 : -0.11) : (isLead ? -0.09 : -0.06)) - flareArch;
        const aOutGlide = swooping ? 0.05 : 0.06;
        /* the sad goodbye glides on lowered, drooping wings */
        const droop = owl.state === 'pickSad' ? 1 : 0;
        const aIn = lerp(aInFlap, aInGlide, g) + droop * 0.2;
        const aOut = lerp(aOutFlap, aOutGlide, g) + droop * 0.12;

        /* very broad, long wings: span >= 2.6x body length, trailing wing full, leading slightly foreshortened */
        const strokeSpan = 1 - Math.abs(sFlap) * 0.09 * amp * (1 - g);
        const spanLen = 51.0 * (isLead ? 0.88 : 1.0) * unfold * strokeSpan;
        const ch = (isLead ? 0.93 : 1.0) * lerp(0.84, 1.0, unfold);

        ctx.save();
        ctx.translate(0, -16.5 + br);
        ctx.rotate(torsoTilt * 0.55);
        ctx.scale(fs, 1);
        ctx.translate(wingSide * 7.6, isLead ? -4.4 : -3.4);
        ctx.scale(wingSide, 1);
        paintOpenWing(spanLen, aIn, aOut, ch);
        ctx.restore();
      }

      /* one open broad fingered wing in the current transform (shoulder at the origin, +x outward):
         the inner arm along angle aIn, the hand along aOut; shared by flight and the perched mantle */
      function paintOpenWing(spanLen, aIn, aOut, ch) {
        wbSet(spanLen, aIn, aOut);

        let cx1, cy1;
        /* feathered owl wing: broad shoulder (~1.6x tip width), arched carpal wrist at 57%, tapered hand with 5 short primaries, 4 shallow secondary scallops */
        ctx.beginPath();
        ctx.moveTo(-4.5, -4.5 * ch);
        wbPt(0.0, -6.2 * ch); ctx.lineTo(_wbX, _wbY);
        wbPt(0.28, -9.4 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.57, -9.6 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.76, -9.2 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.90, -5.0 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.955, -3.5 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.985, -2.5 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);

        /* Finger 1 */
        wbPt(1.015, -1.8 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.985, -0.8 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.925, -0.5 * ch); ctx.lineTo(_wbX, _wbY);

        /* Finger 2 (longest) */
        wbPt(1.005, 0.0 * ch); ctx.lineTo(_wbX, _wbY);
        wbPt(1.040, 0.9 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(1.000, 1.9 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.930, 2.0 * ch); ctx.lineTo(_wbX, _wbY);

        /* Finger 3 */
        wbPt(0.985, 2.8 * ch); ctx.lineTo(_wbX, _wbY);
        wbPt(1.015, 3.8 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.968, 4.7 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.898, 4.5 * ch); ctx.lineTo(_wbX, _wbY);

        /* Finger 4 */
        wbPt(0.940, 5.4 * ch); ctx.lineTo(_wbX, _wbY);
        wbPt(0.965, 6.4 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.912, 7.1 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.845, 6.6 * ch); ctx.lineTo(_wbX, _wbY);

        /* Finger 5 */
        wbPt(0.875, 7.5 * ch); ctx.lineTo(_wbX, _wbY);
        wbPt(0.892, 8.5 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.835, 9.0 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.795, 9.1 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.755, 8.4 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);

        /* 4 soft shallow secondary scallops sweeping back to the broad shoulder */
        wbPt(0.670, 12.5 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.585, 10.5 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.495, 14.6 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.405, 12.6 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.310, 16.6 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.215, 14.5 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.105, 17.6 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.0, 15.0 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        ctx.lineTo(-4.5, 11.5 * ch);
        ctx.closePath();

        ctx.fillStyle = COL.wing;
        ctx.fill();

        ctx.save();
        ctx.clip();

        /* narrow tapering pale covert crescent following the leading edge from shoulder toward wrist */
        ctx.fillStyle = COL.wingBar;
        ctx.beginPath();
        wbPt(0.0, -4.6 * ch); ctx.moveTo(_wbX, _wbY);
        wbPt(0.26, -7.4 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.55, -7.2 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.28, -2.0 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.0, 0.4 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        ctx.lineTo(-4.5, -2.0 * ch);
        ctx.closePath();
        ctx.fill();

        /* slightly darker outer tips of the 5 fingered primaries */
        ctx.fillStyle = COL.wingDark;
        ctx.beginPath();
        wbPt(0.915, -5.2 * ch); ctx.moveTo(_wbX, _wbY);
        wbPt(0.945, 1.4 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.848, 9.6 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(1.08, 10.5 * ch); ctx.lineTo(_wbX, _wbY);
        wbPt(1.08, -5.8 * ch); ctx.lineTo(_wbX, _wbY);
        ctx.closePath();
        ctx.fill();

        /* 3 thin dark curved bars across the primaries only, slightly fanned */
        ctx.strokeStyle = COL.wingDark;
        ctx.lineWidth = 1.25 * ch;
        ctx.lineCap = 'round';
        ctx.beginPath();
        wbPt(0.665, -4.8 * ch); ctx.moveTo(_wbX, _wbY);
        wbPt(0.705, 0.5 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.648, 6.2 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);

        wbPt(0.755, -4.6 * ch); ctx.moveTo(_wbX, _wbY);
        wbPt(0.802, 0.9 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.735, 7.2 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);

        wbPt(0.845, -3.8 * ch); ctx.moveTo(_wbX, _wbY);
        wbPt(0.892, 1.2 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.822, 6.8 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        ctx.stroke();

        /* small dark comma-shaped carpal mark at the wrist */
        ctx.fillStyle = COL.fleck;
        ctx.beginPath();
        wbPt(0.565, -5.6 * ch); ctx.moveTo(_wbX, _wbY);
        wbPt(0.605, -5.2 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.606, -2.5 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.584, -4.1 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.554, -4.3 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        wbPt(0.546, -5.3 * ch); cx1 = _wbX; cy1 = _wbY;
        wbPt(0.565, -5.6 * ch); ctx.quadraticCurveTo(cx1, cy1, _wbX, _wbY);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }

      /* ---------- Mantle: both wings opened out wide and drooped like a cloak over a rival's button ---------- */
      function drawMantleWings(m, br, puff) {
        const u = ease(clamp(m, 0, 1));
        /* unfolding from the flanks: the arms swing from hanging down to out wide with the wrists a little raised,
           the hands hang straight down past the button's sides, a tent of broad (deeper) feathers over it */
        const spanLen = 51.0 * lerp(0.42, 1.0, u) * (1 + puff * 0.06);
        const aIn = lerp(1.15, -0.3, u) + Math.sin(owl.br * 0.9) * 0.025 - puff * 0.12;
        const aOut = aIn + lerp(0.2, 2.0, u);
        for (let side = -1; side <= 1; side += 2) {
          ctx.save();
          ctx.translate(side * 8.0, -22 + br * 0.45);
          ctx.scale(side, 1);
          paintOpenWing(spanLen, aIn, aOut, lerp(1.0, 1.35, u));
          ctx.restore();
        }
      }

      /* ---------- Big Round 2.5D Head (-180° to +180° Yaw, Broad Leaf Tufts, Facial Disc, V-Brow, Big Eyes, Glasses) ---------- */
      function drawHead(hx, hy) {
        const th = clamp(owl.headYaw, -Math.PI, Math.PI);
        const ay = Math.abs(th);
        const sgn = th >= 0 ? 1 : -1;
        const st = Math.sin(th);
        const ct = Math.cos(th);
        const stern = clamp(owl.sternAmt, 0, 1);
        const doze = clamp(owl.dozeAmt, 0, 1);
        const flinch = clamp(owl.rainFlinchAmt, 0, 1);

        const profCrown = ease(clamp((ay - 0.35) / 1.05, 0, 1));
        const backBlend = ease(clamp((ay - 1.65) / 0.70, 0, 1));
        const backVis = ease(clamp((ay - 1.94) / 0.44, 0, 1));

        const hRx = 15.0;
        const hRy = 12.8;

        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(owl.headTilt);

        /* 1. Broad feathered leaf ear tufts (~0.35x head height, base wider than tip, splayed outward, lighter inner edge) */
        const profLift = 1 - Math.abs(ct);
        const tuftY = -9.6 - profLift * 1.4;
        const tipH = 11.8 + stern * 0.8 - doze * 1.6 - flinch * 5.2;
        const innerEdgeAlpha = clamp(ct * 1.4, 0, 1);

        for (let side = -1; side <= 1; side += 2) {
          const tx = side * 8.6 * ct + 1.4 * st + side * 1.4 * (1 - ct * ct);
          const tz = -side * 8.6 * st + 1.8 * ct;
          const splayX = side * (5.2 - stern * 0.9 + doze * 1.4 + flinch * 2.4) * ct - 2.8 * st;
          const scaleW = lerp(0.84, 1.0, clamp((tz + 9) / 18, 0, 1));

          const tipX = splayX;
          const tipY = -tipH;
          const len = Math.max(4, Math.hypot(tipX, tipY));
          const ux = tipX / len;
          const uy = tipY / len;
          /* anatomical inner edge (faces brow/crown center when ct > 0; never flips across yaw) */
          const inX = side * uy;
          const inY = -side * ux;
          const outX = -inX;
          const outY = -inY;
          const bw = 3.8 * scaleW;

          ctx.save();
          ctx.translate(tx, tuftY);

          ctx.beginPath();
          ctx.moveTo(-2.2 * ux + bw * inX, -2.2 * uy + bw * inY);
          ctx.bezierCurveTo(
            len * 0.34 * ux + bw * 0.98 * inX, len * 0.34 * uy + bw * 0.98 * inY,
            len * 0.78 * ux + bw * 0.58 * inX, len * 0.78 * uy + bw * 0.58 * inY,
            len * 0.96 * ux + 0.95 * inX, len * 0.96 * uy + 0.95 * inY
          );
          ctx.quadraticCurveTo(
            tipX + 0.4 * ux, tipY + 0.4 * uy,
            len * 0.96 * ux + 0.95 * outX, len * 0.96 * uy + 0.95 * outY
          );
          ctx.bezierCurveTo(
            len * 0.78 * ux + bw * 0.58 * outX, len * 0.78 * uy + bw * 0.58 * outY,
            len * 0.34 * ux + bw * 0.98 * outX, len * 0.34 * uy + bw * 0.98 * outY,
            -2.2 * ux + bw * outX, -2.2 * uy + bw * outY
          );
          ctx.closePath();
          ctx.fillStyle = COL.tuft;
          ctx.fill();

          if (innerEdgeAlpha > 0.04) {
            ctx.save();
            ctx.clip();
            ctx.globalAlpha = innerEdgeAlpha;
            ctx.fillStyle = COL.tuftLight;
            ctx.beginPath();
            ctx.moveTo(-2.2 * ux + bw * 1.05 * inX, -2.2 * uy + bw * 1.05 * inY);
            ctx.quadraticCurveTo(
              len * 0.45 * ux + bw * 0.96 * inX, len * 0.45 * uy + bw * 0.96 * inY,
              len * 0.94 * ux + 0.65 * inX, len * 0.94 * uy + 0.65 * inY
            );
            ctx.quadraticCurveTo(
              len * 0.46 * ux + bw * 0.16 * inX, len * 0.46 * uy + bw * 0.16 * inY,
              -1.6 * ux + bw * 0.22 * inX, -1.6 * uy + bw * 0.22 * inY
            );
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          ctx.restore();
        }

        /* 2. Solid opaque big round head (sits straight on body; NEVER squashed or stretched!) */
        ctx.beginPath();
        ctx.ellipse(0, 0, hRx, hRy, 0, 0, TAU);
        ctx.fillStyle = COL.head;
        ctx.fill();

        /* clipped head plumage: crown cap, back-of-head nape feathers (beyond ~2.0 rad), and facial disc */
        ctx.save();
        ctx.clip();

        /* crown / back-of-head mantle */
        ctx.fillStyle = COL.crown;
        const crownDrop = lerp(5.4, 7.8, profCrown) + 7.6 * backBlend;
        const crownX = -st * lerp(2.5, 5.4, profCrown * (1 - backBlend));
        ctx.beginPath();
        ctx.ellipse(crownX, -hRy + crownDrop * 0.55, hRx * 1.15, crownDrop, 0, 0, TAU);
        ctx.fill();

        /* back-of-head feather chevrons smoothly revealed only beyond ~2.0 rad (looking behind) */
        if (backVis > 0.04) {
          const bxOff = -st * 4.5;
          ctx.save();
          ctx.globalAlpha = backVis;
          ctx.strokeStyle = COL.fleck;
          ctx.lineWidth = 1.3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let row = 0; row < 3; row++) {
            const ry = -5.6 + row * 4.8;
            const cols = row === 1 ? 3 : 2;
            for (let c = 0; c < cols; c++) {
              const cx = bxOff + (c - (cols - 1) * 0.5) * 7.2;
              ctx.moveTo(cx - 1.6, ry);
              ctx.quadraticCurveTo(cx, ry + 1.6, cx + 1.6, ry);
            }
          }
          ctx.stroke();
          /* subtle darker nape base shadow strictly inside head circle */
          ctx.fillStyle = COL.bodyShade;
          ctx.beginPath();
          ctx.ellipse(bxOff * 0.5, 11.0, 14.5, 4.4, 0, 0, TAU);
          ctx.fill();
          ctx.restore();
        }

        /* 3. Broad Pale Facial Disc with Darker Rim (stays broad in 3/4 view -> flat pale crescent in profile) */
        const profD = ease(clamp((ay - 0.65) / 0.55, 0, 1));
        const awayD = ease(clamp((ay - 1.60) / 0.38, 0, 1));
        const profSpan = ease(clamp((ay - 0.95) / 0.65, 0, 1));
        const fxBase = 9.4 * st;
        const fxProf = sgn * lerp(11.4, 12.6, profSpan);
        const fx = lerp(fxBase, fxProf, profD) + sgn * 5.2 * awayD;
        const dxBase = clamp(ct * 0.84 + 0.16, 0.52, 1);
        const dxProf = lerp(0.56, 0.46, profSpan);
        const dxS = lerp(dxBase, dxProf, profD) * lerp(1.0, 0.25, awayD);
        const discLift = ease(clamp((ay - 0.55) / 0.50, 0, 1));

        if (ay < 1.98) {
          const topY = lerp(-5.6, -8.6, discLift);
          const botY = lerp(8.8, 9.6, discLift);
          ctx.beginPath();
          ctx.moveTo(fx, topY);
          ctx.bezierCurveTo(
            fx + 5.2 * dxS, -10.2,
            fx + 13.0 * dxS, -6.8,
            fx + 12.6 * dxS, 0.4
          );
          ctx.bezierCurveTo(
            fx + 12.0 * dxS, 7.2,
            fx + 4.8 * dxS, 9.2,
            fx, botY
          );
          ctx.bezierCurveTo(
            fx - 4.8 * dxS, 9.2,
            fx - 12.0 * dxS, 7.2,
            fx - 12.6 * dxS, 0.4
          );
          ctx.bezierCurveTo(
            fx - 13.0 * dxS, -6.8,
            fx - 5.2 * dxS, -10.2,
            fx, topY
          );
          ctx.closePath();
          ctx.fillStyle = COL.disc;
          ctx.fill();
          ctx.strokeStyle = COL.discRim;
          ctx.lineWidth = 1.65;
          ctx.stroke();
        }
        ctx.restore();

        /* 4. Two Large Forward-Facing Round Eyes (BOTH clearly visible through 3/4 view including flight!) */
        const ey = -0.6 + owl.headPitch * 2.1;
        const eyeR = 4.55;
        let visL = 0, visR = 0, exL = 0, exR = 0, sxL = 1, sxR = 1;
        const profE = ease(clamp((ay - 0.72) / 0.48, 0, 1));
        const profESpan = ease(clamp((ay - 0.95) / 0.65, 0, 1));
        const awayE = ease(clamp((ay - 1.60) / 0.36, 0, 1));
        const farShift = ease(clamp((ay - 0.40) / 0.65, 0, 1));
        const farVis = 1 - ease(clamp((ay - 0.55) / 0.58, 0, 1));
        const nearSxProf = lerp(1.0, 0.84, profE) * lerp(1.0, 0.86, ease(clamp((ay - 1.15) / 0.45, 0, 1)));

        for (let i = 0; i < 2; i++) {
          const side = i === 0 ? -1 : 1;
          const isFar = side * th > 0;
          const exBase = (side * 6.2 * ct + 9.6 * st) * 0.96;
          let ex, vis, sxE;

          if (isFar) {
            ex = exBase + sgn * 0.8 * farShift;
            vis = farVis;
            sxE = lerp(0.28, 1.0, vis) * lerp(1.0, 0.88, clamp(ay / 0.6, 0, 1));
          } else {
            const exProf = sgn * lerp(8.8, 10.2, profESpan);
            ex = lerp(exBase, exProf, profE) + sgn * 1.8 * awayE;
            vis = 1 - awayE;
            sxE = nearSxProf * lerp(0.28, 1.0, vis);
          }

          if (side === -1) { visL = vis; exL = ex; sxL = sxE; }
          else { visR = vis; exR = ex; sxR = sxE; }
          if (vis <= 0.05) continue;

          const open = clamp(side === -1 ? owl.openL : owl.openR, 0, 1);

          /* Behaviour 7: Night eyes — faint flat thin ring around each eye (no blur!) */
          if (owl.nightGlow > 0.05 && open > 0.25) {
            ctx.save();
            ctx.globalAlpha = (0.50 + owl.greetGlowAmt * 0.22) * owl.nightGlow * clamp(open, 0, 1);
            ctx.strokeStyle = COL.eyeRingNight;
            ctx.lineWidth = 1.25 + owl.greetGlowAmt * 0.2;
            ctx.beginPath();
            ctx.ellipse(ex, ey, (eyeR + 1.4) * sxE, eyeR + 1.4, 0, 0, TAU);
            ctx.stroke();
            ctx.restore();
          }

          /* crisp dark eye socket outline */
          ctx.fillStyle = COL.eyeOutline;
          ctx.beginPath();
          ctx.ellipse(ex, ey, (eyeR + 0.55) * sxE, eyeR + 0.55, 0, 0, TAU);
          ctx.fill();

          if (open <= 0.14) {
            /* peacefully closed eye (blink / hoot / deep doze / happy fluff) or squeezed tight in rain flinch */
            ctx.fillStyle = COL.eyelid;
            ctx.beginPath();
            ctx.ellipse(ex, ey, eyeR * sxE, eyeR, 0, 0, TAU);
            ctx.fill();
            ctx.strokeStyle = COL.eyeOutline;
            ctx.lineCap = 'round';
            if (flinch > 0.35) {
              ctx.lineWidth = 1.55;
              ctx.beginPath();
              ctx.moveTo(ex - 3.2 * sxE, ey + 0.1);
              ctx.lineTo(ex + 3.2 * sxE, ey + 0.1);
              ctx.stroke();
            } else {
              ctx.lineWidth = 1.3;
              const happyEyes = owl.state === 'hoot'
                || owl.state === 'happyFluff'
                || owl.state === 'huntProud'
                || owl.state === 'pickCheer'
                || (owl.state === 'pickSit' && owl.pickNodT > 0)
                || (owl.state === 'greetBow' && owl.beakOpen > 0.15)
                || (owl.state === 'greetLong' && owl.beakOpen > 0.15)
                || (owl.state === 'fetchedHello' && owl.beakOpen > 0.15);
              const smileCurve = happyEyes ? -1.25 : 1.1;
              ctx.beginPath();
              ctx.moveTo(ex - 3.0 * sxE, ey + 0.2);
              ctx.quadraticCurveTo(ex, ey + 0.2 + smileCurve, ex + 3.0 * sxE, ey + 0.2);
              ctx.stroke();
            }
          } else {
            /* bright orange round owl iris */
            ctx.fillStyle = COL.eye;
            ctx.beginPath();
            ctx.ellipse(ex, ey, eyeR * sxE, eyeR, 0, 0, TAU);
            ctx.fill();

            /* dark round pupil + crisp white catchlight clipped inside eye */
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(ex, ey, eyeR * sxE, eyeR, 0, 0, TAU);
            ctx.clip();

            const pR = eyeR * (0.52 + owl.nightGlow * 0.10 + owl.pupilWide * 0.2);
            const px = ex + owl.eyeLookX * 0.95 * sxE;
            const py = ey + owl.eyeLookY * 0.95;
            ctx.fillStyle = COL.pupil;
            ctx.beginPath();
            ctx.ellipse(px, py, pR * sxE, pR, 0, 0, TAU);
            ctx.fill();

            /* crisp white eye catchlight */
            ctx.fillStyle = '#ffffff';
            disc(ex + 1.15 * sxE, ey - 1.35, 1.2 * Math.sqrt(sxE));
            if (owl.nightGlow > 0.3) {
              disc(ex - 1.2 * sxE, ey + 1.2, 0.5 * Math.sqrt(sxE));
            }

            /* upper eyelid droop for slow blink / daytime half-open doze */
            if (open < 0.96) {
              const lidY = lerp(ey + eyeR * 0.72, ey - eyeR - 0.5, open);
              ctx.fillStyle = COL.eyelid;
              ctx.fillRect(ex - eyeR - 2, ey - eyeR - 2, (eyeR + 2) * 2, lidY - (ey - eyeR - 2));
              ctx.strokeStyle = COL.eyeOutline;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(ex - eyeR * sxE - 0.5, lidY);
              ctx.quadraticCurveTo(ex, lidY + 0.65, ex + eyeR * sxE + 0.5, lidY);
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        /* 5. Bold Dark V-Shaped Brow Between the Eyes (hugs upper-inner eye rims cleanly; deepens sharply when stern) */
        if (ay < 1.72 && (visL > 0.08 || visR > 0.08)) {
          const browStern = clamp(stern + flinch * 0.65, 0, 1);
          const bridgeX = clamp(fx, -hRx + 1.8, hRx - 1.8);
          const bridgeY = ey + 0.2 + browStern * 1.3;
          const browFade = 1 - ease(clamp((ay - 1.38) / 0.34, 0, 1));
          ctx.save();
          ctx.globalAlpha = browFade;
          ctx.fillStyle = COL.brow;
          if (visL > 0.08) {
            const oxL = clamp(exL - 4.3 * sxL, -hRx + 1.0, hRx - 1.0);
            const oyL = ey - eyeR - 2.1 - browStern * 0.5;
            const cLoXL = lerp(bridgeX, oxL, 0.28);
            const cLoYL = lerp(bridgeY - 0.8, oyL, 0.58) + browStern * 2.2;
            const cHiXL = lerp(bridgeX, oxL, 0.36);
            const cHiYL = lerp(bridgeY - 2.6, oyL, 0.68) + browStern * 1.4;
            ctx.beginPath();
            ctx.moveTo(bridgeX + 0.35, bridgeY + 0.4);
            ctx.quadraticCurveTo(cLoXL, cLoYL, oxL, oyL + 0.7);
            ctx.quadraticCurveTo(cHiXL, cHiYL, bridgeX + 0.2, bridgeY - 2.2);
            ctx.closePath();
            ctx.fill();
          }
          if (visR > 0.08) {
            const oxR = clamp(exR + 4.3 * sxR, -hRx + 1.0, hRx - 1.0);
            const oyR = ey - eyeR - 2.1 - browStern * 0.5;
            const cLoXR = lerp(bridgeX, oxR, 0.28);
            const cLoYR = lerp(bridgeY - 0.8, oyR, 0.58) + browStern * 2.2;
            const cHiXR = lerp(bridgeX, oxR, 0.36);
            const cHiYR = lerp(bridgeY - 2.6, oyR, 0.68) + browStern * 1.4;
            ctx.beginPath();
            ctx.moveTo(bridgeX - 0.35, bridgeY + 0.4);
            ctx.quadraticCurveTo(cLoXR, cLoYR, oxR, oyR + 0.7);
            ctx.quadraticCurveTo(cHiXR, cHiYR, bridgeX - 0.2, bridgeY - 2.2);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        /* 6. Short Hooked Dark Beak Low Between the Eyes (pointing DOWN, never forward like a sparrow) */
        const profB = ease(clamp((ay - 0.75) / 0.38, 0, 1));
        const awayB = ease(clamp((ay - 1.60) / 0.34, 0, 1));
        const beakScale = 1 - awayB;
        const bxBase = 9.4 * st;
        const bxProf = sgn * lerp(12.2, 13.4, ease(clamp((ay - 0.95) / 0.62, 0, 1)));
        const bx = lerp(bxBase, bxProf, profB);
        const by = 2.5 + owl.headPitch * 2.0;

        if (beakScale > 0.04) {
          const hook = ease(clamp((ay - 0.68) / 0.45, 0, 1));
          if (owl.beakOpen > 0.08 && ay < 0.75) {
            /* small dark open mouth for quiet hoot */
            ctx.fillStyle = '#241614';
            ctx.beginPath();
            ctx.ellipse(bx, by + 2.4, 1.6, 1.5 * owl.beakOpen, 0, 0, TAU);
            ctx.fill();
          }
          if (hook <= 0.04) {
            /* front & 3/4 view: compact dark hooked owl beak pointing straight DOWN */
            const lean = st * 0.55;
            ctx.fillStyle = COL.beak;
            ctx.beginPath();
            ctx.moveTo(bx, by - 1.6);
            ctx.quadraticCurveTo(bx + 2.4, by + 0.1, bx + lean, by + 3.8 - owl.beakOpen * 0.65);
            ctx.quadraticCurveTo(bx - 2.4, by + 0.1, bx, by - 1.6);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = COL.beakDark;
            ctx.beginPath();
            ctx.moveTo(bx - 1.2, by + 1.2);
            ctx.lineTo(bx + 1.2, by + 1.2);
            ctx.lineTo(bx + lean, by + 3.8 - owl.beakOpen * 0.65);
            ctx.closePath();
            ctx.fill();
          } else {
            /* strict profile: short tight downward-curved owl hook (barely protrudes past flat face) */
            ctx.fillStyle = COL.beakDark;
            ctx.beginPath();
            ctx.moveTo(bx - sgn * 0.8 * beakScale, by + 0.6);
            ctx.lineTo(bx + sgn * 1.7 * hook * beakScale, by + 1.6 + owl.beakOpen * 1.3);
            ctx.lineTo(bx - sgn * 0.8 * beakScale, by + 2.8 + owl.beakOpen * 1.1);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = COL.beak;
            ctx.beginPath();
            ctx.moveTo(bx - sgn * 1.0 * hook * beakScale, by - 1.5);
            ctx.quadraticCurveTo(
              bx + sgn * lerp(2.2, 2.7, hook) * beakScale,
              by + lerp(0.1, -0.3, hook),
              bx + sgn * lerp(0.5, 2.1, hook) * beakScale,
              by + lerp(3.7 - owl.beakOpen * 0.65, 3.3, hook)
            );
            ctx.quadraticCurveTo(
              bx + sgn * lerp(-2.2, 0.7, hook) * beakScale,
              by + lerp(0.1, 1.3, hook),
              bx - sgn * 1.0 * hook * beakScale,
              by + lerp(-1.5, 1.2, hook)
            );
            ctx.closePath();
            ctx.fill();
          }
        }

        /* 7. Small Round Reading Glasses (Behaviours 5 & 6 + Tier 3 / long-absence greetings; fully opaque while sliding) */
        if (owl.glassesAmt > 0.12 && (visL > 0.12 || visR > 0.12)) {
          const gU = ease(clamp((owl.glassesAmt - 0.12) / 0.88, 0, 1));
          const gy = ey + (1 - gU) * -4.2;
          const gR = 5.05;
          ctx.save();
          ctx.strokeStyle = COL.glasses;
          ctx.lineWidth = 1.3;
          ctx.lineCap = 'round';

          if (visL > 0.12) {
            ctx.beginPath();
            ctx.ellipse(exL, gy + 0.3, gR * sxL, gR, 0, 0, TAU);
            ctx.stroke();
            /* crisp tiny white lens highlight tick */
            ctx.strokeStyle = 'rgba(255,255,255,0.68)';
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.arc(exL, gy + 0.3, gR * 0.68 * sxL, -2.35, -1.65);
            ctx.stroke();
            ctx.strokeStyle = COL.glasses;
            ctx.lineWidth = 1.3;
          }
          if (visR > 0.12) {
            ctx.beginPath();
            ctx.ellipse(exR, gy + 0.3, gR * sxR, gR, 0, 0, TAU);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.68)';
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.arc(exR, gy + 0.3, gR * 0.68 * sxR, -2.35, -1.65);
            ctx.stroke();
            ctx.strokeStyle = COL.glasses;
            ctx.lineWidth = 1.3;
          }
          /* arched nose bridge when both lenses visible */
          if (visL > 0.18 && visR > 0.18) {
            const innerL = exL + gR * sxL;
            const innerR = exR - gR * sxR;
            if (innerR > innerL - 1.5) {
              ctx.beginPath();
              ctx.moveTo(innerL, gy + 0.1);
              ctx.quadraticCurveTo((innerL + innerR) * 0.5, gy - 1.3, innerR, gy + 0.1);
              ctx.stroke();
            }
          }
          /* small temple arms clamped cleanly inside the head silhouette */
          if (visL > 0.25) {
            const lx0 = exL - gR * sxL;
            const lx1 = clamp(lx0 - 3.2 * sxL, -hRx + 0.6, hRx - 0.6);
            if (lx0 - lx1 > 0.4) {
              ctx.beginPath();
              ctx.moveTo(lx0, gy - 0.1);
              ctx.lineTo(lx1, gy - 0.9);
              ctx.stroke();
            }
          }
          if (visR > 0.25) {
            const rx0 = exR + gR * sxR;
            const rx1 = clamp(rx0 + 3.2 * sxR, -hRx + 0.6, hRx - 0.6);
            if (rx1 - rx0 > 0.4) {
              ctx.beginPath();
              ctx.moveTo(rx0, gy - 0.1);
              ctx.lineTo(rx1, gy - 0.9);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        ctx.restore();
      }

      /* ---------- Crisp Vector Star (for Film Critic verdict — zero fillText!) ---------- */
      function drawStar(cx, cy, r, filled) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const ang = -Math.PI * 0.5 + i * Math.PI / 5;
          const rad = i % 2 === 0 ? r : r * 0.44;
          const sx = cx + Math.cos(ang) * rad;
          const sy = cy + Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        if (filled) {
          ctx.fillStyle = COL.starFill;
          ctx.fill();
        } else {
          ctx.strokeStyle = COL.starDim;
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }
      }

      /* ---------- Flat Moon Phase Inside Hoot Arcs (long-term rank by core.memory.fam) ---------- */
      function drawMoonPhase(mx, my, mr, stage) {
        if (mr < 0.6 || stage <= 0) return;
        if (stage === 1) {
          /* fam 2-3: crisp flat waxing crescent moon */
          const ang = Math.PI * 0.58;
          ctx.fillStyle = COL.moonPale;
          ctx.beginPath();
          ctx.arc(mx, my, mr, -ang, ang, false);
          ctx.quadraticCurveTo(mx + mr * 0.95, my, mx + Math.cos(-ang) * mr, my + Math.sin(-ang) * mr);
          ctx.closePath();
          ctx.fill();
        } else if (stage === 2) {
          /* fam 4-7: crisp flat half moon with subtle dark-half rim */
          ctx.strokeStyle = COL.moonRim;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.arc(mx, my, mr, Math.PI * 0.5, Math.PI * 1.5, false);
          ctx.stroke();
          ctx.fillStyle = COL.moonPale;
          ctx.beginPath();
          ctx.arc(mx, my, mr, -Math.PI * 0.5, Math.PI * 0.5, false);
          ctx.closePath();
          ctx.fill();
        } else {
          /* fam 8+: full golden moon with flat halo ring */
          ctx.strokeStyle = COL.moonHalo;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.arc(mx, my, mr + 1.25, 0, TAU);
          ctx.stroke();
          ctx.fillStyle = COL.moonGold;
          disc(mx, my, mr);
          ctx.fillStyle = COL.moonMaria;
          disc(mx - mr * 0.28, my - mr * 0.18, mr * 0.22);
          disc(mx + mr * 0.24, my + mr * 0.26, mr * 0.16);
        }
      }

      /* ---------- Transient Effects (Acoustic Hoot Waves, Moon Rank, Critic Stars, Mono Mark, Night Feather) ---------- */
      function drawEffects() {
        /* 1. Hoot flat concentric acoustic wave arcs (+ long-term moon phase inside) */
        for (let i = 0; i < waves.length; i++) {
          const w = waves[i];
          if (!w.on) continue;
          const u = clamp(w.t / w.life, 0, 1);
          const a = (1 - u) * 0.85;
          const r1 = 5 + u * 16;
          const r2 = 9 + u * 22;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.strokeStyle = COL.waveCol;
          ctx.lineWidth = 1.35;
          ctx.lineCap = 'round';
          const a0 = w.dir > 0 ? -0.68 : Math.PI - 0.68;
          const a1 = w.dir > 0 ? 0.68 : Math.PI + 0.68;
          ctx.beginPath();
          ctx.arc(w.x, w.y, r1, a0, a1);
          ctx.stroke();
          ctx.globalAlpha = a * 0.6;
          ctx.beginPath();
          ctx.arc(w.x, w.y, r2, a0 * 0.85, a1 * 0.85);
          ctx.stroke();
          if (moonStage > 0 && u > 0.04) {
            const mScale = clamp(u / 0.14, 0, 1);
            const mx = w.x + w.dir * (r1 * 0.56);
            const my = w.y - 0.5;
            const mr = (moonStage === 3 ? 3.25 : 3.0) * mScale;
            ctx.globalAlpha = clamp((1 - u) * 0.95, 0, 1);
            drawMoonPhase(mx, my, mr, moonStage);
          }
          ctx.restore();
        }

        /* 2. Film critic vector star verdict (zero fillText!) */
        if (owl.state === 'critic' && owl.criticStarsOn) {
          const filledCount = owl.criticVerdict === 'nod' ? 3 : 1;
          const sy = -56;
          for (let i = 0; i < 3; i++) {
            drawStar((i - 1) * 9.5, sy, 3.6, i < filledCount);
          }
        }

        /* 3. Transient mono mark (read / hoot / puzzled '?') */
        if (mark.on && mark.text) {
          const u = clamp(mark.t / mark.life, 0, 1);
          const a = u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85;
          ctx.save();
          ctx.globalAlpha = clamp(a, 0, 1);
          ctx.fillStyle = owl.state === 'read' ? COL.lime : COL.waveCol;
          ctx.font = `500 9.5px ${MONO}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(mark.text, mark.x, mark.y);
          ctx.restore();
        }

        /* 4. Slow-drifting night-visit feather (fam >= 4, hours 20-05, stays inside canvas) */
        if (feather.on) {
          const u = clamp(feather.t / feather.life, 0, 1);
          const a = u < 0.08 ? u / 0.08 : u < 0.65 ? 1 : 1 - (u - 0.65) / 0.35;
          ctx.save();
          ctx.globalAlpha = clamp(a, 0, 1);
          ctx.translate(feather.x, feather.y);
          ctx.rotate(feather.rot);
          /* coat-matched flat owl feather vane */
          ctx.fillStyle = COL.wing;
          ctx.beginPath();
          ctx.moveTo(-6.2, 0.2);
          ctx.quadraticCurveTo(-1.5, -3.4, 5.8, -1.6);
          ctx.quadraticCurveTo(7.4, -0.3, 5.4, 1.8);
          ctx.quadraticCurveTo(-0.8, 3.2, -6.2, 0.2);
          ctx.closePath();
          ctx.fill();
          ctx.save();
          ctx.clip();
          ctx.fillStyle = COL.wingDark;
          ctx.fillRect(2.2, -4, 6, 8);
          ctx.strokeStyle = COL.wingBar;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(-0.5, -3);
          ctx.lineTo(-0.2, 3);
          ctx.stroke();
          ctx.restore();
          /* crisp central rachis quill */
          ctx.strokeStyle = COL.footFeather;
          ctx.lineWidth = 0.95;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-7.6, 0.4);
          ctx.quadraticCurveTo(-1.0, 0.1, 4.6, -0.1);
          ctx.stroke();
          ctx.restore();
        }
      }

      /* ---------- Flying Owl Renderer (3/4 Front View: Big Head, Very Broad Fingered Wings, Short Fan Tail) ---------- */
      function drawFlyingOwl(br) {
        const fs = owl.f >= 0 ? 1 : -1;
        const torsoTilt = fs * clamp(owl.bodyPitch * 0.56, -0.20, 0.30);
        const ca = Math.cos(torsoTilt), sa = Math.sin(torsoTilt);

        /* both very broad fingered wings behind torso & head */
        drawFlightWing(fs, 1, br, torsoTilt);
        drawFlightWing(fs, -1, br, torsoTilt);

        /* 3/4 front plump torso + short rounded fan tail */
        ctx.save();
        ctx.translate(0, -16.5 + br);
        ctx.rotate(torsoTilt);
        ctx.scale(fs, 1);

        /* short broad rounded owl fan tail peeking below/behind torso */
        const tHalf = 6.0 + owl.tailFan * 3.8;
        ctx.fillStyle = COL.tail;
        ctx.beginPath();
        ctx.moveTo(-4.8, 5.2);
        ctx.lineTo(-3.4 - tHalf, 15.6);
        ctx.quadraticCurveTo(-3.2, 18.6, -2.6 + tHalf, 14.8);
        ctx.lineTo(4.2, 5.8);
        ctx.closePath();
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = COL.tailDark;
        ctx.fillRect(-16, 13.4, 28, 2.2);
        ctx.fillRect(-16, 16.4, 28, 2.4);
        ctx.restore();

        /* compact plump egg/pear flying owl body */
        ctx.beginPath();
        ctx.moveTo(0, -12.6);
        ctx.bezierCurveTo(9.0, -12.4, 11.8, -5.8, 11.4, 1.8);
        ctx.bezierCurveTo(10.8, 8.6, 6.2, 11.8, 0, 11.8);
        ctx.bezierCurveTo(-6.2, 11.8, -11.4, 8.2, -11.6, 1.2);
        ctx.bezierCurveTo(-11.8, -6.2, -9.0, -12.4, 0, -12.6);
        ctx.closePath();
        ctx.fillStyle = COL.body;
        ctx.fill();

        ctx.save();
        ctx.clip();
        /* trailing-side contour shade */
        ctx.fillStyle = COL.bodyShade;
        ctx.beginPath();
        ctx.ellipse(-9.4, -0.5, 4.8, 12.2, 0.08, 0, TAU);
        ctx.fill();
        /* warm buff chest facing 3/4 toward viewer */
        ctx.fillStyle = COL.belly;
        ctx.beginPath();
        ctx.ellipse(2.0, 1.2, 8.8, 9.8, 0, 0, TAU);
        ctx.fill();
        /* pale throat bib under face */
        ctx.fillStyle = COL.bib;
        ctx.beginPath();
        ctx.ellipse(1.8, -7.2, 6.0, 2.8, 0, 0, TAU);
        ctx.fill();
        /* sparse chest V-chevrons matching perched owl */
        ctx.strokeStyle = COL.fleck;
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        drawChevron(-1.6, -2.4, 1.5, 1.6);
        drawChevron(4.8, -2.4, 1.5, 1.6);
        drawChevron(-3.4, 1.8, 1.5, 1.6);
        drawChevron(2.0, 1.4, 1.6, 1.7);
        drawChevron(6.8, 2.0, 1.4, 1.5);
        drawChevron(1.2, 5.8, 1.5, 1.6);
        ctx.stroke();
        ctx.restore();

        ctx.restore();

        /* feet: tucked in plain flight, talons forward in swoopDown, talons down in swoopCarry */
        drawFlightFeet(fs, br, torsoTilt);

        /* big round owl head sitting straight on the shoulders (no neck), face turned toward viewer */
        const hDx = 2.0 * fs;
        const hDy = -13.0;
        const hx = hDx * ca - hDy * sa;
        const hy = -16.5 + br + hDx * sa + hDy * ca;
        drawHead(hx, hy);
      }

      /* ---------- Main Render ---------- */
      function draw(_, s) {
        const br = Math.sin(owl.br) * 0.42;

        ctx.save();
        ctx.translate(OX, OY);
        ctx.scale(s, s);

        if (owl.wingSpread >= 0.08) {
          drawFlyingOwl(br);
          drawEffects();
          ctx.restore();
          return;
        }

        const puff = clamp(owl.puffAmt, 0, 1);
        const doze = clamp(owl.dozeAmt, 0, 1);
        const roost = clamp(owl.roostAmt, 0, 1);
        const mantle = clamp(owl.mantleAmt, 0, 1);
        const bow = clamp(owl.bowAmt, 0, 1);
        const flinch = clamp(owl.rainFlinchAmt, 0, 1);
        const pm = clamp(owl.pickMantle, 0, 1);

        /* capped ~1.30x feather fluff + volume-preserving squash applied ONLY to body/wings, NEVER the head! */
        const puffX = 1 + puff * 0.30;
        const puffY = 1 + puff * 0.22;
        const bowSx = 1 + bow * 0.03;
        const bowSy = 1 - bow * 0.07;
        const flinchSx = 1 + flinch * 0.06;
        const flinchSy = 1 - flinch * 0.08;
        const sy = clamp(owl.sqY, 0.90, 1.10);
        const sx = 1 / Math.sqrt(sy);

        /* subtle perch contact shadow */
        const airLocal = owl.air > 0 ? owl.air / s : 0;
        const shadowScale = 1 - clamp(airLocal / 24, 0, 0.42);
        ctx.fillStyle = COL.shadow;
        ctx.beginPath();
        ctx.ellipse(0, 1.2 + airLocal, (15.0 * puffX * sx + pm * 16) * shadowScale, 2.3 * shadowScale, 0, 0, TAU);
        ctx.fill();

        /* serene slight lean over the standing talon when roosting on one foot */
        const roostLean = roost * -owl.roostSide * 0.045;

        ctx.save();
        ctx.rotate(roostLean);

        /* mantling over a rival's button: both wings spread wide behind the body */
        if (pm > 0.03) drawMantleWings(pm, br, puff);

        /* torso + tail + folded wings (scaled smoothly by puff, bow & volume-preserving squash) */
        ctx.save();
        ctx.translate(0, -2.5);
        ctx.scale(sx * puffX * bowSx * flinchSx, sy * puffY * bowSy * flinchSy);
        ctx.translate(0, 2.5 + br * 0.6 + doze * 1.1 + bow * 2.0 + flinch * 1.4);

        ctx.save();
        if (bow > 0.01) ctx.translate(0, -bow * 2.2);
        drawPerchedTail();
        ctx.restore();

        /* solid opaque pear-shaped body */
        tracePerchedBody();
        ctx.fillStyle = COL.body;
        ctx.fill();

        /* clipped belly, shading & breast markings (strictly inside opaque body!) */
        ctx.save();
        tracePerchedBody();
        ctx.clip();

        ctx.fillStyle = COL.belly;
        ctx.beginPath();
        ctx.ellipse(0, -12.6, 11.8, 11.2, 0, 0, TAU);
        ctx.fill();

        /* side & underside contour shade */
        ctx.fillStyle = COL.bodyShade;
        ctx.beginPath();
        ctx.ellipse(-14.2, -14.2, 5.4, 12.2, 0.14, 0, TAU);
        ctx.ellipse(14.2, -14.2, 5.4, 12.2, -0.14, 0, TAU);
        ctx.fill();

        drawBreastMarkings();
        ctx.restore();

        /* folded wings hugging both flanks (skip the wing lifted as an umbrella during rain flinch) */
        if (pm < 0.4) drawFoldedWings(puff, Math.max(mantle, pm * 2), flinch > 0.03 ? owl.rainSide : 0);

        ctx.restore();

        /* feathered feet & curved talons gripping the perch edge (y = 0) */
        drawPerchedFeet();

        /* crisp unstretched big round head sitting straight on the shoulders (NEVER squashed/stretched!) */
        const nodDrop = (owl.state === 'critic' && owl.criticVerdict === 'nod' ? owl.headPitch * 3.0 : 0)
          + (owl.state === 'greetLong' ? Math.max(0, owl.headPitch) * 3.2 : 0)
          + owl.pickNodY + pm * 2.0;
        const headX = Math.sin(owl.headYaw) * bow * 1.4 - flinch * owl.rainSide * 1.2 + owl.huntBobX;
        const headY = -30.5 + br * 0.45 + doze * 1.5 - puff * 2.2 + bow * 3.4 + nodDrop + flinch * 5.2 + owl.huntBob;
        /* subtle solid collar ruff joining fluffed/mantled shoulders smoothly to head */
        if (puff > 0.1 || mantle > 0.15 || pm > 0.15) {
          const ruff = Math.max(puff, Math.max(mantle, pm) * 0.55);
          ctx.fillStyle = COL.body;
          ctx.beginPath();
          ctx.ellipse(headX * 0.5, headY + 9.6, 13.8 * (1 + ruff * 0.16), 5.2 * (1 + ruff * 0.14), 0, 0, TAU);
          ctx.fill();
        }
        drawHead(headX, headY);

        /* single folded wing lifted and arched over the crown like an umbrella during letter-rain flinch */
        if (flinch > 0.03) {
          drawUmbrellaWing(owl.rainSide, flinch, br);
        }

        ctx.restore();

        /* acoustic hoot waves, moon rank, critic stars, reading/puzzled marks & drifting night feather */
        drawEffects();

        ctx.restore();
      }

      /* click (mouse) or tap (touch) on the owl -> stern puff (or happy fluff at tier 3); cancels any active greeting */
      function onPointerDown(e) {
        if (owl.state === 'away' || MSG_STATES.has(owl.state)) return;
        /* on the picker or saying goodbye: a click on the rival it covers is the picker's guard business,
           and on its own button a click on it is a pat (one more happy nod) */
        if (PICK_STATES.has(owl.state) || owl.state === 'pickDroop' || owl.state === 'pickSad' || PICK.leaving) {
          if (owl.state === 'pickSit' && hit(e.clientX, e.clientY, e.pointerType === 'touch' ? 24 : 10)) {
            owl.pickNodT = Math.max(owl.pickNodT, 1.1);
            puff('h', owl.x, owl.y - 49 * core.scale, 1.2);
          }
          return;
        }
        /* mid-hunt in the air: a click frees the cursor (carry sees it as stolen), the owl is not puffed mid-air */
        if (HUNT_AIR.has(owl.state)) return;
        const isTouch = e.pointerType === 'touch';
        if (!isTouch && e.button !== 0) return;
        const pad = isTouch ? 24 : 10;
        if (!hit(e.clientX, e.clientY, pad)) {
          if (GREET_ACTIVE.has(owl.state)) {
            owl.greetTarget = { x: e.clientX, y: e.clientY, src: 'tap' };
            owl.greetViewer = false;
            owl.look = { x: e.clientX, y: e.clientY };
            owl.lookT = owl.now;
            if (!FLIGHT.has(owl.state)) {
              const a = computeGreetFace(owl.greetTarget);
              owl.greetTargetYaw = a.yaw;
              owl.greetTargetPitch = a.pitch;
            }
          }
          return;
        }
        if (GREET_STATES.has(owl.state) || owl.greetEntering || (!isMessenger && greet.pending)) {
          cancelGreeting();
          greet.done();
        }
        if (!isMessenger && memory.tier >= 3) happyFluff();
        else puffUp();
      }

      function destroy() {
        pickStop();
        owl.pickSim = null;
        abortFlightAndCarry();
        cursor.release();
        clearTransient(false);
      }

      return {
        pet: owl,
        decide,
        think,
        animate,
        draw,
        enter,
        onFly,
        onSurfaceLost,
        onPointerDown,
        onRain,
        sadLeave,
        cheer,
        destroy,
        debug: {
          cat: owl,
          pz,
          flight,
          moonStage,
          feather,
          dropFeather,
          startGreeting,
          startMessenger: startMsgReact,
          startFetched: enterFetched,
          happyFluff,
          perch,
          look,
          tilt,
          blink,
          setHour,
          swoop,
          puff: puffUp,
          hunt,
          read,
          critic,
          hoot,
          roost,
          rainHit,
          /* the picker without a real one: pick('fox') = open, mouse on Fox; pick() = open, mouse off the buttons */
          pick(hoverId) {
            if (!owl.pickSim) owl.pickSim = { hover: null };
            owl.pickSim.hover = hoverId || null;
            if (!owl.pickActive && !PICK_STATES.has(owl.state)) {
              ensureOnScreen();
              if (GREET_STATES.has(owl.state) || owl.greetEntering) { cancelGreeting(); greet.done(); }
              startPick();
            }
            return owl.state;
          },
          /* the debug picker closes: the owl flies back up */
          pickOff() {
            owl.pickSim = null;
            return owl.state;
          },
          /* the sad goodbye, as if another pet was chosen (returns its seconds) */
          sad: () => sadLeave(),
          cheer
        }
      };
    }
  });
})();
