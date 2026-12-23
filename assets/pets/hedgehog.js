/* Tipratikan: a slow, careful, slightly grumpy but lovable hedgehog that lives on the floor.
   Round, low body with a pointed pale face, dark/pink button nose, small round ears, shiny eye,
   pale belly, tiny pattering legs, and a two-layer closed spiky spine mantle (no 30-line loops).
   One coat: salt-and-pepper (brown-grey spines with pale tips, cream face).
   Shuffles slowly along the floor sniffing beside page elements, curls instantly into a spiky ball
   on fast cursor movement or click/tap (then cautiously peeks with nose + one eye and unrolls when
   calm), defensively bounces the cursor off its spines when touched while balled, relaxes its
   spines and shuffles over for a gentle nose boop after patient stillness, balls up and rolls on
   fast scroll, carries a leaf or red apple on its spines (losing it on defensive ball-ups and
   finding another later), counts beside #daftar / .stat cards (1, 2, 3...), curls loosely to sleep
   with snore bubbles (cleared on wake), plus a grumpy spine-rustle huff and nocturnal firefly
   foraging. */
(() => {
  'use strict';
  const PC = window.PetCore;
  if (!PC || PC.reduced) return;

  const { TAU, MONO, rnd, clamp, lerp, damp, ease, chance, pickW } = PC;

  const COL = {
    spineTip: '#e0d6c7',
    spineMain: '#6a5e54',
    spineDark: '#473e37',
    face: '#f0e4d2',
    faceShade: '#dbcab2',
    belly: '#e4d5be',
    bellyShade: '#cbb99e',
    earOut: '#8f7d6d',
    earIn: '#d9aba1',
    paw: '#5b4e46',
    pawFar: '#403731',
    nose: '#1a1615',
    noseHi: '#6b625f',
    eye: '#141112',
    eyePupil: null,
    mouth: '#4b3f39',
    shadow: 'rgba(0,0,0,0.30)',
    dust: '#c4b8a6',
    bubbleBg: '#f6f4ee',
    bubbleEdge: '#2b303b',
    bubbleInk: '#171920',
    ink: '238,240,244',
    lime: '#c9ef5c',
    heart: '#ff8aa0'
  };

  /* one coat: the familiar salt-and-pepper hedgehog */
  const COATS = {
    saltpepper: {
      spineTip: '#e0d6c7',
      spineMain: '#6a5e54',
      spineDark: '#473e37',
      face: '#f0e4d2',
      faceShade: '#dbcab2',
      belly: '#e4d5be',
      bellyShade: '#cbb99e',
      earOut: '#8f7d6d',
      earIn: '#d9aba1',
      paw: '#5b4e46',
      pawFar: '#403731',
      nose: '#1a1615',
      noseHi: '#6b625f',
      eye: '#141112',
      eyePupil: null,
      mouth: '#4b3f39',
      dust: '#c4b8a6'
    }
  };

  let coatName = 'saltpepper';
  {
    const asked = (location.search.match(/[?&]coat=([a-z0-9_-]+)/i) || [])[1];
    const key = asked ? asked.toLowerCase() : '';
    const names = Object.keys(COATS);
    coatName = 'saltpepper';
    Object.assign(COL, COATS[coatName]);
  }

  const MOVE = new Set(['walk', 'boopApproach', 'greetWaddle', 'msgLeave', 'giftExit', 'giftReturn', 'pickGo', 'pickSad']);
  const BALL_STATES = new Set(['ball', 'roll', 'peek', 'msgRoll', 'fetchRoll', 'rainCurl', 'rainRoll']);
  const SLEEP = new Set(['sleep']);
  const OFF_SCREEN = new Set(['msgLeave', 'msgRoll', 'fetchRoll', 'giftExit', 'giftAway', 'giftReturn', 'pickSad', 'pickCheer']);
  const MSG_STATES = new Set(['msgSpot', 'msgTurn', 'msgCall', 'msgLeave', 'msgRoll']);
  const FETCH_STATES = new Set(['fetchRoll', 'fetchUncurl', 'fetchWait', 'fetchHello']);
  const RAIN_STATES = new Set(['rainCurl', 'rainRoll', 'rainUncurl', 'rainLook']);
  /* shy arrival gift: notice -> blush -> bashful exit -> off-screen pause -> back with an apple -> offer -> taken / stowed */
  const GIFT_STATES = new Set(['giftNotice', 'giftBlush', 'giftExit', 'giftAway', 'giftReturn', 'giftOffer', 'giftStow', 'giftThanks']);
  /* the gift states where the face turns to the visitor or the apple (not walking out or back in) */
  const GIFT_FACE = new Set(['giftNotice', 'giftBlush', 'giftOffer', 'giftStow', 'giftThanks']);
  /* the corner pet picker: shuffle or roll over -> bounce up onto its button -> nod at its own, prickly ball on a rival's */
  const PICK_STATES = new Set(['pickGo', 'pickRoll', 'pickHop', 'pickSit', 'pickNod', 'pickBlock']);
  /* ...plus the sad goodbye (another pet was chosen) and the cheer (chosen again during it) */
  const PICK_ALL = new Set(['pickGo', 'pickRoll', 'pickHop', 'pickSit', 'pickNod', 'pickBlock', 'pickSad', 'pickCheer']);
  /* calm enough to come over when the picker opens */
  const PICK_CALM = new Set(['idle', 'sniff', 'walk', 'count', 'forage', 'huff']);
  const GREET_ACTIVE = new Set([
    'greetCurl', 'greetPeek', 'greetHuff', 'greetGlare',
    'greetSmooth', 'greetWaddle', 'greetBoop', 'greetShow'
  ]);
  const GREET_STATES = new Set([
    'greetWait', 'greetCurl', 'greetPeek', 'greetHuff', 'greetGlare',
    'greetSmooth', 'greetWaddle', 'greetBoop', 'greetShow'
  ]);
  const BUSY = new Set([
    'away', 'ball', 'peek', 'unroll', 'roll',
    'boopApproach', 'boop', 'count', 'huff', 'forage',
    'rainCurl', 'rainRoll', 'rainUncurl', 'rainLook',
    'greetWait', 'greetCurl', 'greetPeek', 'greetHuff', 'greetGlare',
    'greetSmooth', 'greetWaddle', 'greetBoop', 'greetShow',
    'msgSpot', 'msgTurn', 'msgCall', 'msgLeave', 'msgRoll',
    'fetchRoll', 'fetchUncurl', 'fetchWait', 'fetchHello',
    'giftNotice', 'giftBlush', 'giftExit', 'giftAway', 'giftReturn', 'giftOffer', 'giftStow', 'giftThanks',
    'pickGo', 'pickRoll', 'pickHop', 'pickSit', 'pickNod', 'pickBlock', 'pickSad', 'pickCheer'
  ]);
  const REST = new Set(['idle', 'sniff']);
  const NO_LOOK = new Set(['away', 'ball', 'roll', 'sleep', 'huff', 'greetCurl', 'msgRoll', 'fetchRoll', 'rainCurl', 'rainRoll', 'giftExit', 'giftAway', 'giftReturn', 'pickRoll', 'pickHop', 'pickBlock', 'pickSad']);

  const SPINE_N = 16;

  PC.start({
    id: 'hedgehog',
    className: 'hedgehog',
    width: 220,
    height: 200,
    ox: 110,
    oy: 162,
    canClimb: false,
    defaultSpeed: 34,
    enterSpeed: 42,
    flightStates: new Set(),
    moveStates: MOVE,
    sleepStates: SLEEP,
    offscreenStates: OFF_SCREEN,
    voice: 'Snff-snff',
    sayY: 38,
    rainTop: 28,
    rainHalf: 28,
    trackScroll: true,
    trackBoxes: true,
    purrText: '',
    colors: { ink: COL.ink, lime: COL.lime, heart: COL.heart },
    setup(core) {
      const {
        ctx, OX, OY, FLOOR, M, cursor, set, next, trip,
        watchSurface, onScreen, box, puff, disc, memory, greet,
        say, line, handoff, role, entry
      } = core;

      const isMessenger = role === 'messenger';
      const isFetched = !!(entry && entry.handoff);
      const isFriend = !isMessenger && memory.returning;

      /* trust scales cursor startle threshold smoothly with familiarity (strangers & messengers keep exact 520 / 210) */
      const trust = isFriend ? clamp(memory.fam / 8, 0, 1) : 0;
      const startleSpd = 520 + trust * 680;
      const huffSpd = 210 + trust * 220;

      /* returning visitors get a fam-tiered keepsake on the spines; strangers & messengers keep today's random cargo */
      function keepsakeKind() {
        if (!isFriend) return chance(0.55) ? (chance(0.5) ? 'leaf' : 'apple') : null;
        const f = memory.fam;
        if (f >= 9) return 'acorn';
        if (f >= 6) return f >= 7.5 ? 'mushroom' : 'berry';
        if (f >= 3) return 'apple';
        return 'leaf';
      }

      const hog = core.createPet({
        coat: coatName,
        now: 0,
        yaw: 1,
        pitchY: 0,
        open: 1,
        headDip: 0,
        headTilt: 0,
        /* posture blends */
        ballAmt: 0,
        peekAmt: 0,
        relaxAmt: 0,
        sleepAmt: 0,
        bristleAmt: 0,
        /* rolling, waddle rock & volume-preserving tiny pulse */
        rollAng: 0,
        rollDir: 1,
        waddleRock: 0,
        sqY: 1,
        /* interactive FX timers */
        prickFlash: 0,
        boopMarkT: 0,
        boopDone: false,
        huffT: 0,
        huffMax: 1.15,
        rustlePhase: 0,
        rustleAmt: 0,
        /* nose twitch & sniff wisps */
        sniffPhase: 0,
        /* counting state (#daftar / .stat cards) */
        countNum: 0,
        countT: 0,
        countNod: 0,
        /* sleep snore bubble & particle cadence */
        snoreCD: 1.4,
        snoreBubble: 0,
        wasAsleep: false,
        /* blink timer */
        blinkCD: rnd(2.8, 5.8),
        blinkHold: 0,
        /* carried keepsake on spines ('leaf' | 'apple' | 'berry' | 'mushroom' | 'acorn' | null) */
        cargo: keepsakeKind(),
        dropped: null,
        /* nocturnal firefly / bug forage animation */
        bugT: 0,
        bugDur: 3.0,
        /* returning-visitor greeting state */
        greetEntering: false,
        greetTarget: null,
        greetMode: null,
        greetViewer: false,
        greetDir: 1,
        greetSniffs: 0,
        greetSniffWisp: 0,
        greetBoopDone: false,
        greetHeart2Done: false,
        greetSparkleT: 0,
        greetGlintT: 0,
        greetHuffText: '',
        greetHuffPuffT: 0,
        greetSaid: false,
        /* talk-target tracking so eyes stay on visitor while bubble is up */
        talkTarget: null,
        talkViewer: false,
        talkSetAt: 0,
        /* messenger choreography state */
        msgActive: false,
        msgHandedOff: false,
        msgSide: 'left',
        msgExitDir: -1,
        msgRollX: 0,
        msgTarget: null,
        msgViewer: false,
        msgSniff2: false,
        /* fetched arrival state */
        fetchEntry: isFetched,
        fetchActive: false,
        fetchForceGreet: false,
        /* letter-rain ducking state */
        rainAway: 1,
        rainX: 0,
        rainFlinchT: 0,
        rainWaryT: 0,
        rainStartle: false,
        rainSniff2: false,
        /* shy arrival gift (at most once per visit) */
        giftQueued: false,
        giftQueuedAt: 0,
        giftForce: false,
        giftDone: false,
        giftOn: false,
        giftSide: -1,
        giftFace: 1,
        giftApple: null,
        giftAX: 0,
        giftFX0: 0,
        giftFY0: 0,
        giftFX1: 0,
        giftFY1: 0,
        giftGaze: 0,
        giftViewer: false,
        giftSaid: false,
        giftSniff: false,
        giftHeart: false,
        giftGoneT: 0,
        giftSeen: false,
        blush: 0,
        /* the corner pet picker ("pick me, not them") */
        pkOn: false,
        pkSim: null,
        pkDoneOpen: false,
        pkT: 0,
        pkArrived: false,
        pkLevel: 'floor',
        pkGK: 'own',
        pkGId: null,
        pkGL: 'top',
        pkTX: 0,
        pkRival: null,
        pkHov: null,
        pkHovT: 0,
        pkNullT: 0,
        pkAwayT: 0,
        pkHeld: false,
        pkGuarding: false,
        pkCaught: false,
        pkCatchAt: -1e9,
        pkRefreshAt: 0,
        pkScrollY: 0,
        pkHopping: false,
        pkHL: 'top',
        pkHBtn: null,
        pkHX0: 0,
        pkHY0: 0,
        pkHX1: 0,
        pkHT: 0,
        pkHA: 0,
        pkHU: 0,
        pkWind: 0.17,
        pkFalling: false,
        pkFallV: 0,
        pkPeek: 0,
        pkShake: 0,
        pkWob: 0,
        pkAim: 0,
        pkAimT: 0,
        pkFace: -1,
        pkCycle: 0,
        pkSaidNo: false,
        pkNoAt: -1e9,
        pkNods: 0,
        pkNodCD: 0,
        pkWantNod: false,
        pkSaidMe: false,
        pkSadDir: 1,
        pkSadSpd: 60,
        pkSadSigh: 0.55,
        pkSadLook: 1.2,
        pkSadSaid: false,
        pkCheerHeart: false,
        /* pointer stillness & ball calm timers (deterministic via dt) */
        mLastX: -1e4,
        mLastY: -1e4,
        mIdle: 0,
        mNearStill: 0,
        calmT: 0,
        /* cooldowns (deterministic via dt) */
        coolBall: 0,
        coolPrick: 0,
        coolBoop: 0,
        coolRoll: 0,
        coolCount: 0,
        coolHuff: 0,
        coolForage: 0,
        /* lazily cached DOM element lists (rects always read via core.box) */
        statEls: null,
        daftarEls: null,
        sniffEls: null,
        n: { energy: rnd(0.55, 0.90), bored: 0.25 }
      });
      if (isFetched) hog.dur = 0.12;

      const pz = {
        ball: 0,
        peek: 0,
        relax: 0,
        sleep: 0,
        roll: 0,
        bob: 0,
        yaw: 1,
        sniff: 0,
        count: 0
      };

      function isNight() {
        const hr = core.hour();
        return hr >= 20 || hr < 6;
      }

      function getStatEls() {
        if (!hog.statEls) hog.statEls = Array.from(document.querySelectorAll('.stat'));
        return hog.statEls;
      }

      function getDaftarEls() {
        if (!hog.daftarEls) hog.daftarEls = Array.from(document.querySelectorAll('#daftar .book, #daftar .phone, #daftar .scene__text'));
        return hog.daftarEls;
      }

      function getSniffEls() {
        if (!hog.sniffEls) hog.sniffEls = Array.from(document.querySelectorAll('.stat, .pill-btn, .chips, .entry, .telemetry, .term, .shot, .book'));
        return hog.sniffEls;
      }

      function noseW() {
        const s = core.scale;
        const bf = clamp(hog.f, -1, 1);
        const st = Math.sin(clamp(hog.yaw, -1, 1) * 1.18);
        return {
          x: hog.x + (9.4 * bf + 13.6 * st) * s,
          y: hog.y + (-9.0 + hog.bob + hog.headDip) * s
        };
      }

      function centerW() {
        const s = core.scale;
        return { x: hog.x, y: hog.y - lerp(14.5, 17.6, hog.ballAmt) * s };
      }

      function hit(x, y, pad = 10) {
        const s = core.scale;
        if (hog.ballAmt > 0.5) {
          return Math.hypot(x - hog.x, y - (hog.y - 17.6 * s)) <= 20 * s + pad;
        }
        return x >= hog.x - 24 * s - pad && x <= hog.x + 25 * s + pad
          && y >= hog.y - 30 * s - pad && y <= hog.y + 6 * s + pad;
      }

      function clearSleepParticles() {
        hog.snoreBubble = 0;
        for (let i = core.parts.length - 1; i >= 0; i--) {
          if (core.parts[i].k === 'z') core.parts.splice(i, 1);
        }
      }

      function sayPose(key, opts) {
        const curled = hog.ballAmt > 0.35 || hog.sleepAmt > 0.5;
        if (curled || opts) {
          const y = hog.sleepAmt > 0.5 && hog.ballAmt < 0.2 ? 30 : hog.ballAmt > 0.35 ? 44 : 38;
          return say(key, opts ? Object.assign({ y }, opts) : { y });
        }
        return say(key);
      }

      function rememberTalkTarget(target, viewer) {
        hog.talkTarget = target || null;
        hog.talkViewer = !!viewer;
        hog.talkSetAt = hog.now;
      }

      function cancelGreeting() {
        hog.greetEntering = false;
        hog.greetTarget = null;
        hog.greetMode = null;
        hog.greetViewer = false;
        hog.greetSniffs = 0;
        hog.greetSniffWisp = 0;
        hog.greetBoopDone = false;
        hog.greetHeart2Done = false;
        hog.greetSparkleT = 0;
        hog.greetGlintT = 0;
        hog.greetHuffText = '';
        hog.greetHuffPuffT = 0;
        hog.greetSaid = false;
        hog.waddleRock = 0;
        hog.plan = [];
      }

      function clearTransientState() {
        clearSleepParticles();
        cancelGift();
        if (GREET_STATES.has(hog.state) || hog.greetEntering) {
          cancelGreeting();
          greet.done();
        }
        hog.countNum = 0;
        hog.countT = 0;
        hog.countNod = 0;
        hog.boopMarkT = 0;
        hog.boopDone = false;
        hog.huffT = 0;
        hog.huffMax = 1.15;
        hog.greetHuffText = '';
        hog.greetHuffPuffT = 0;
        hog.greetSparkleT = 0;
        hog.greetGlintT = 0;
        hog.greetSniffWisp = 0;
        hog.rustleAmt = 0;
        hog.waddleRock = 0;
        hog.air = 0;
        hog.rainStartle = false;
        hog.rainFlinchT = 0;
        hog.rainSniff2 = false;
      }

      function ensureOnScreen() {
        if (hog.state === 'away') {
          const F = FLOOR.rect();
          hog.surf = FLOOR;
          hog.x = clamp(innerWidth * 0.44, F.x0 + 60, F.x1 - 60);
          hog.y = hog.gy = F.y;
          hog.air = 0;
          hog.dir = hog.f = hog.yaw = 1;
        }
      }

      function dropCargo() {
        if (!hog.cargo) return;
        const kind = hog.cargo;
        hog.cargo = null;
        const fs = hog.f >= 0 ? 1 : -1;
        hog.dropped = {
          kind,
          x: -4.5 * fs,
          y: -25.0,
          vx: -fs * rnd(18, 30),
          vy: -rnd(42, 62),
          rot: 0,
          vrot: -fs * rnd(5, 8),
          t: 0,
          life: 1.05
        };
      }

      /* ---------- Shy arrival gift: notice -> blush -> shuffle out -> come back with an apple -> "for you" ---------- */
      const _giftLook = { x: 0, y: 0 };

      /* where it looks: the cursor, or the screen centre (the visitor in front of it) when there is none */
      function giftAim(cp) {
        if (cp) {
          _giftLook.x = cp.x;
          _giftLook.y = cp.y;
          hog.giftViewer = false;
        } else {
          _giftLook.x = innerWidth * 0.5;
          _giftLook.y = innerHeight * 0.5;
          hog.giftViewer = true;
        }
      }

      /* the apple's world centre while it sits on the floor in front of the nose */
      function giftAppleY() {
        return hog.gy - 6.0 * core.scale;
      }

      /* gift over cleanly; an apple still in its keeping becomes its keepsake. Returns true if it kept one */
      function cancelGift() {
        if (!hog.giftOn) return false;
        const a = hog.giftApple;
        const kept = a === 'carry' || a === 'floor' || a === 'stow';
        if (kept) hog.cargo = 'apple';
        hog.giftOn = false;
        hog.giftApple = null;
        hog.giftGaze = 0;
        hog.giftGoneT = 0; hog.giftSeen = false;
        hog.blush = 0;
        if (hog.state === 'giftThanks') hog.air = 0;
        return kept;
      }

      /* ended by its own choreography: the blush fades out by itself */
      function finishGift() {
        hog.giftOn = false;
        hog.giftApple = null;
        hog.giftGaze = 0;
        hog.giftGoneT = 0; hog.giftSeen = false;
        hog.air = 0;
      }

      function startGift(quick) {
        if (isMessenger || hog.msgActive || hog.msgHandedOff || hog.fetchActive) return false;
        const s = core.scale;
        ensureOnScreen();
        clearTransientState();
        hog.plan = [];
        hog.vx = 0;
        hog.ballAmt = 0;
        hog.peekAmt = 0;
        hog.sleepAmt = 0;
        hog.rollAng = 0;
        hog.bristleAmt = Math.max(hog.bristleAmt, 0.3);
        hog.giftQueued = false;
        hog.giftDone = true;
        hog.giftOn = true;
        hog.giftApple = null;
        hog.giftGaze = 0;
        hog.giftSaid = false;
        hog.giftSniff = false;
        hog.giftHeart = false;
        hog.giftGoneT = 0; hog.giftSeen = false;
        hog.blush = 0;
        giftAim(cursor.pos());
        if (Math.abs(_giftLook.x - hog.x) > 10 * s) hog.dir = Math.sign(_giftLook.x - hog.x);
        hog.look = _giftLook;
        hog.lookT = hog.now;
        hog.sqY = 1.04;
        set('giftNotice', quick ? 0.4 : 0.85);
        return true;
      }

      /* where it stops on the way back: a comfortable step short of the visitor, never far from its side */
      function giftStopX(cp, rd) {
        const s = core.scale;
        const F = FLOOR.rect();
        const edgeIn = rd > 0 ? F.x0 + 80 * s : F.x1 - 80 * s;
        const far = rd > 0 ? Math.min(F.x1 - 60 * s, edgeIn + 560 * s) : Math.max(F.x0 + 60 * s, edgeIn - 560 * s);
        const want = cp ? cp.x - rd * 84 * s : innerWidth * 0.5 - rd * 70 * s;
        return rd > 0 ? clamp(want, edgeIn, Math.max(edgeIn, far)) : clamp(want, Math.min(edgeIn, far), edgeIn);
      }

      function startGiftOffer(cp) {
        const s = core.scale;
        const F = FLOOR.rect();
        hog.x = clamp(hog.x, F.x0 + 30, F.x1 - 30);
        hog.vx = 0;
        let face = -hog.giftSide;
        if (cp && Math.abs(cp.x - hog.x) > 30 * s) face = Math.sign(cp.x - hog.x);
        hog.giftFace = face;
        hog.dir = face;
        hog.giftAX = clamp(hog.x + face * 30 * s, F.x0 + 10, F.x1 - 10);
        hog.giftApple = 'floor';
        hog.giftGaze = 1;
        hog.giftSaid = false;
        hog.giftGoneT = 0; hog.giftSeen = false;
        hog.sqY = 0.96;
        set('giftOffer', 8.6);
      }

      /* the visitor took it: the apple floats up to them, a little heart, a happy hop */
      function giftTake(x, y) {
        const s = core.scale;
        hog.giftApple = 'float';
        hog.giftFX0 = hog.giftAX;
        hog.giftFY0 = giftAppleY();
        hog.giftFX1 = x;
        hog.giftFY1 = y - 10 * s;
        hog.giftHeart = false;
        hog.giftGaze = 0;
        hog.bristleAmt = 0;
        hog.relaxAmt = Math.max(hog.relaxAmt, 0.6);
        set('giftThanks', 1.35);
      }

      /* ignored (or the visitor left): it puts the apple on its own spines and goes on with its day */
      function startGiftStow() {
        if (hog.cargo && hog.cargo !== 'apple') dropCargo();
        hog.giftApple = 'stow';
        hog.giftGaze = 1;
        hog.sqY = 0.95;
        set('giftStow', 0.55);
      }

      /* the greeting is over: either the shy gift follows, or it just settles */
      function afterGreeting() {
        cancelGreeting();
        if (hog.giftQueued && !cursor.busy() && onScreen(hog.surf)) {
          startGift(true);
          return;
        }
        set('idle', rnd(2.2, 3.6));
      }

      /* the visitor switched tabs mid-gift: end it quietly (an apple it went for becomes its keepsake) */
      function giftQuietEnd() {
        if (!hog.giftOn) return;
        const s = hog.state;
        const fetching = s === 'giftExit' || s === 'giftAway';
        const off = s === 'giftAway' || hog.x < 0 || hog.x > innerWidth;
        cancelGift();
        if (fetching) hog.cargo = 'apple';
        if (off) core.goAway(rnd(0.4, 0.9));
        else set('idle', rnd(1.6, 2.6));
      }
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) giftQuietEnd();
      }, { signal: core.signal });

      /* debug: run the whole gift now (where it stands), or gift(true) to walk in from a side first */
      function gift(fromSide) {
        if (fromSide) {
          cancelGift();
          clearTransientState();
          hog.giftDone = false;
          hog.giftForce = true;
          core.goAway(0.05);
          return true;
        }
        if (hog.state === 'away' || hog.x < 40 || hog.x > innerWidth - 40) {
          hog.state = 'away';
          ensureOnScreen();
        }
        hog.giftSide = hog.x < innerWidth * 0.5 ? -1 : 1;
        return startGift(false);
      }

      /* ---------- The corner pet picker: "pick me, not them" ----------
         When the visitor opens the picker it shuffles over (or, from far off, rolls over as a ball), bounces up
         onto its own button and nods there with a little blush. On another pet's button it rolls up into a
         prickly ball right on that button ("don't"), peeks out with one eye, shakes its head and glances about,
         and curls up again while the mouse stays. It may catch one click on the button it covers ("hmph").
         Chosen away: a small sigh and a slow shuffle off, head low. Chosen again meanwhile: a happy hop. */
      const PKR = core.picker || null;
      const MINE = PKR ? PKR.mine : 'hedgehog';
      const PK_IDS = ['cat', 'fox', 'dog', 'hedgehog', 'owl'];
      const _pkB = {};
      for (let i = 0; i < PK_IDS.length; i++) _pkB[PK_IDS[i]] = { l: 0, t: 0, r: 0, b: 0, ok: false };
      const _pkP = { l: 0, t: 0, r: 0, b: 0, ok: false };
      const _pkRow = { l: 0, r: 0, t: 0, h: 60, ok: false };
      const _pkSurf = { x0: 0, x1: 0, y: 0 };
      /* where it looks during the whole episode: the mouse */
      const _pkLook = { x: 0, y: 0 };
      /* the row of buttons as a ledge (rects cached, so riding it reads no layout): its y is the level it is on,
         'top' (standing on the buttons) or 'face' (a ball resting on a button, covering it) */
      const PK = { pick: true, rect: () => _pkSurf };

      function pkOpen() { return hog.pkSim ? true : !!(PKR && PKR.open); }
      function pkHover() { return hog.pkSim ? hog.pkSim.hover : PKR ? PKR.hover : null; }
      function pkCX(k) { const b = _pkB[k]; return (b.l + b.r) * 0.5; }
      function pkLevelY(lv) {
        return lv === 'top' ? _pkRow.t + 1 : lv === 'face' ? _pkRow.t + _pkRow.h * 0.82 : innerHeight - 4;
      }
      /* as a ball it can bounce up about this high from the floor; it cannot climb */
      function pkReach(y) { return innerHeight - 4 - y <= 175 * core.scale && y > core.headerB + 40; }
      function pkVisible() {
        return _pkP.ok && _pkRow.ok && _pkP.r > 30 && _pkP.l < innerWidth - 30
          && _pkRow.t > core.headerB + 30 && _pkRow.t < innerHeight - 20;
      }
      /* the bench without a picker: buttons where the real ones sit at 1280x800 */
      function pkFake(i, o) {
        o.l = innerWidth - 48 - 392 + i * 80;
        o.r = o.l + 72;
        o.b = innerHeight - 40;
        o.t = o.b - 60;
        o.ok = true;
      }
      function pkSurfSync() {
        _pkSurf.x0 = _pkRow.l + 12;
        _pkSurf.x1 = Math.max(_pkSurf.x0, _pkRow.r - 12);
        if (hog.pkLevel !== 'floor') _pkSurf.y = pkLevelY(hog.pkLevel);
      }
      /* one layout read of the picker: when a target changes, on scroll, and about every 200 ms */
      function pkRefresh() {
        hog.pkRefreshAt = hog.now + 200;
        hog.pkScrollY = scrollY;
        let any = false;
        let l = 1e9, r = -1e9, t = -1e9, h = 1e9;
        for (let i = 0; i < PK_IDS.length; i++) {
          const o = _pkB[PK_IDS[i]];
          const q = PKR ? PKR.rect(PK_IDS[i]) : null;
          if (q && q.width > 4) {
            o.l = q.left; o.t = q.top; o.r = q.right; o.b = q.bottom; o.ok = true;
          } else if (hog.pkSim) {
            pkFake(i, o);
          } else {
            o.ok = false;
            continue;
          }
          any = true;
          if (o.l < l) l = o.l;
          if (o.r > r) r = o.r;
          /* a hovered button lifts and grows a little: the resting ones give the true row */
          if (o.t > t) t = o.t;
          if (o.b - o.t < h) h = o.b - o.t;
        }
        _pkRow.ok = any;
        if (any) { _pkRow.l = l; _pkRow.r = r; _pkRow.t = t; _pkRow.h = h; }
        const pr = PKR ? PKR.panelRect() : null;
        if (pr && pr.width > 4) {
          _pkP.l = pr.left; _pkP.t = pr.top; _pkP.r = pr.right; _pkP.b = pr.bottom; _pkP.ok = true;
        } else if (any && hog.pkSim) {
          _pkP.l = l - 16; _pkP.r = r + 16; _pkP.t = t - 34; _pkP.b = t + h + 40; _pkP.ok = true;
        } else {
          _pkP.ok = false;
        }
        if (!hog.pkHopping) pkSurfSync();
      }

      function pkHoldOn() {
        if (hog.pkHeld) return;
        hog.pkHeld = true;
        if (PKR) PKR.hold(true);
        /* the panel opens out to full size over ~260 ms: look again once it has */
        hog.pkRefreshAt = Math.min(hog.pkRefreshAt, hog.now + 280);
      }
      function pkGuard(on) {
        /* (re)installed every time it starts guarding: core may have cleared it meanwhile */
        if (!on && !hog.pkGuarding) return;
        hog.pkGuarding = !!on;
        if (PKR) PKR.guard(on ? pkGuardFn : null);
      }
      function pkRelease() {
        if (hog.pkHeld) { hog.pkHeld = false; if (PKR) PKR.hold(false); }
        if (hog.pkGuarding) { hog.pkGuarding = false; if (PKR) PKR.guard(null); }
      }
      /* its short words go in its own little bubble (the one 'hmph' uses), quick enough for a reaction */
      function pkWord(text, t) {
        hog.greetHuffText = text;
        hog.huffMax = t;
        hog.huffT = t;
      }

      /* a mouse click on a picker button: caught only on the rival button it is visibly covering as a ball,
         once per blocking stint and at most once every 6 s; then it lets the visitor have their way */
      function pkGuardFn(k) {
        if (hog.state !== 'pickBlock' || k !== hog.pkRival || hog.pkLevel !== 'face' || hog.pkCaught) return false;
        if (hog.ballAmt < 0.6 || hog.now - hog.pkCatchAt < 6000) return false;
        const b = _pkB[k];
        if (!b.ok || hog.x < b.l || hog.x > b.r) return false;
        hog.pkCaught = true;
        hog.pkCatchAt = hog.now;
        /* bristles all over and huffs */
        hog.prickFlash = 1;
        hog.bristleAmt = 1;
        hog.rustleAmt = 1;
        hog.rustlePhase = 0;
        hog.sqY = 1.07;
        hog.pkPeek = 0;
        hog.pkShake = 0;
        hog.dir = hog.pkFace;
        pkWord('hmph', 1.15);
        hog.pkCycle = 1;
        hog.st = 0;
        return true;
      }

      /* the episode is over or was interrupted: let go of the panel (the ledge itself is handled apart) */
      function pkStop() {
        pkRelease();
        hog.pkOn = false;
        hog.pkDoneOpen = true;
        hog.pkPeek = 0;
        hog.pkShake = 0;
        hog.pkWob = 0;
        hog.pkAim = 0;
        hog.pkRival = null;
      }
      /* off the panel's ledge from wherever it is: it drops to the floor under gravity */
      function pkFall() {
        const fy = innerHeight - 4;
        const y = hog.y;
        hog.surf = FLOOR;
        hog.gy = fy;
        hog.pkLevel = 'floor';
        hog.pkHopping = false;
        hog.pkHT = 0;
        hog.x = clamp(hog.x, 30, innerWidth - 30);
        hog.air = Math.max(0, fy - y);
        hog.pkFallV = 0;
        hog.pkFalling = hog.air > 0.5;
      }
      /* effects turned off, or the pet switched off: everything let go at once */
      function pkAbort() {
        pkStop();
        hog.pkHopping = false;
        hog.pkHT = 0;
        if (hog.surf === PK || (PICK_STATES.has(hog.state) && hog.air > 0)) {
          hog.surf = FLOOR;
          hog.air = 0;
          hog.pkFalling = false;
          hog.pkLevel = 'floor';
          hog.y = hog.gy = innerHeight - 4;
        }
        if (PICK_STATES.has(hog.state)) {
          hog.ballAmt = 0;
          hog.peekAmt = 0;
          set('idle', rnd(1.5, 2.5));
        }
      }
      const pkFx = document.querySelector('[data-fx]');
      const pkMo = pkFx && typeof MutationObserver === 'function'
        ? new MutationObserver(() => { if (!core.allowed()) pkAbort(); }) : null;
      if (pkMo) pkMo.observe(pkFx, { attributes: true, attributeFilter: ['aria-pressed'] });
      addEventListener('pets:out', () => { if (!core.allowed()) pkAbort(); }, { signal: core.signal });
      /* tab hidden: core lets go of the panel, so the episode ends here too; if the picker is still open when the
         visitor is back, it may come over again the normal way */
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden || (!hog.pkOn && !PICK_STATES.has(hog.state))) return;
        pkAbort();
        hog.pkDoneOpen = false;
      }, { signal: core.signal });

      function pkCanStart(s) {
        if (!pkOpen() || hog.pkDoneOpen || (PKR && PKR.leaving)) return false;
        if (!PICK_CALM.has(s) || isMessenger || hog.msgActive || hog.msgHandedOff || hog.fetchActive || hog.giftOn) return false;
        if (greet.pending || hog.greetEntering || hog.rainWaryT > 0 || hog.air !== 0 || hog.pkFalling || hog.surf !== FLOOR) return false;
        if (hog.x < 30 || hog.x > innerWidth - 30 || cursor.busy() || core.talking) return false;
        pkRefresh();
        /* too high up the page to get anywhere near: it stays out of it until the picker opens again */
        if (!_pkB[MINE].ok || !pkVisible() || innerHeight - 4 - (_pkRow.t + _pkRow.h) > 240 * core.scale) {
          hog.pkDoneOpen = true;
          return false;
        }
        return true;
      }

      function pkStart() {
        ensureOnScreen();
        clearTransientState();
        hog.plan = [];
        hog.vx = 0;
        hog.sleepAmt = 0;
        hog.pkOn = true;
        hog.pkT = 0;
        hog.pkArrived = false;
        hog.pkLevel = 'floor';
        hog.pkRival = null;
        hog.pkCaught = false;
        hog.pkAwayT = 0;
        hog.pkNods = 0;
        hog.pkWantNod = true;
        hog.pkSaidMe = false;
        hog.pkHov = pkHover();
        hog.pkHovT = 0;
        hog.pkNullT = 0;
        hog.pkHopping = false;
        hog.pkFalling = false;
        pkRefresh();
        pkGoTo('own', MINE);
        return true;
      }

      /* plan the way to a button: 'own' stands on top of it, 'block' rests on its face as a ball. From the floor
         it shuffles (or rolls, from far) to just beside it and bounces up; if it is out of reach, right under it */
      function pkGoTo(kind, k) {
        const sc = core.scale;
        hog.pkGK = kind;
        hog.pkGId = k;
        let level = kind === 'own' ? 'top' : 'face';
        const tx = clamp(pkCX(k), 40, innerWidth - 40);
        if (hog.pkLevel === 'floor') {
          if (!pkReach(pkLevelY(level))) level = 'floor';
          hog.pkGL = level;
          const dx = tx - hog.x;
          if (level !== 'floor' && Math.abs(dx) <= 70 * sc) {
            pkHop(level, tx, k);
            return;
          }
          const side = Math.sign(dx) || hog.dir;
          const fx = level === 'floor' ? tx : tx - side * 44 * sc;
          pkTravel(fx, kind === 'block' || Math.abs(fx - hog.x) > 150 * sc);
          return;
        }
        hog.pkGL = level;
        if (level === hog.pkLevel) pkTravel(tx, kind === 'block' || Math.abs(tx - hog.x) > 130 * sc);
        else pkHop(level, tx, k);
      }

      function pkTravel(x, rolling) {
        const onLedge = hog.pkLevel !== 'floor';
        hog.pkTX = onLedge ? clamp(x, _pkSurf.x0, _pkSurf.x1) : clamp(x, 40, innerWidth - 40);
        if (Math.abs(hog.pkTX - hog.x) > 1) hog.dir = Math.sign(hog.pkTX - hog.x);
        if (rolling) {
          hog.rollDir = hog.dir;
          if (hog.state !== 'pickRoll') {
            hog.bristleAmt = Math.max(hog.bristleAmt, 0.7);
            hog.sqY = 0.94;
            set('pickRoll', 0);
          }
        } else if (hog.state !== 'pickGo') {
          hog.spd = 62 * core.scale;
          set('pickGo', 0);
        }
      }

      /* curl up and bounce as a ball to a level (and a button's x, followed live while the panel settles) */
      function pkHop(level, x, btn) {
        if (hog.pkOn && level !== 'floor') {
          hog.pkArrived = true;
          pkHoldOn();
        }
        hog.pkHopping = true;
        hog.pkHL = level;
        hog.pkHBtn = btn || null;
        hog.pkHX0 = hog.x;
        hog.pkHY0 = hog.gy;
        hog.pkHX1 = x;
        hog.pkHT = 0;
        hog.pkWind = hog.ballAmt > 0.8 ? 0.05 : 0.17;
        hog.air = 0;
        hog.vx = 0;
        if (Math.abs(x - hog.x) > 2) hog.dir = Math.sign(x - hog.x);
        hog.rollDir = hog.dir;
        hog.sqY = 0.92;
        set('pickHop', 0);
      }

      function pkLand(lv) {
        hog.pkHopping = false;
        hog.pkHT = 0;
        hog.air = 0;
        hog.vx = 0;
        hog.pkLevel = lv;
        if (lv === 'floor') {
          hog.surf = FLOOR;
        } else {
          hog.surf = PK;
          pkRefresh();
          hog.x = clamp(hog.x, _pkSurf.x0, _pkSurf.x1);
        }
        hog.sqY = 0.9;
        pkArrive();
      }

      function pkArrive() {
        if (!hog.pkOn) {
          /* the episode ended while it was on the way: get down, then uncurl */
          if (hog.pkLevel !== 'floor') { pkHopDown(); return; }
          if (hog.ballAmt > 0.4) set('unroll', 0.7);
          else set('idle', rnd(1.6, 2.6));
          return;
        }
        if (hog.pkGL !== hog.pkLevel) {
          /* beside the button on the floor: up it bounces */
          pkHop(hog.pkGL, clamp(pkCX(hog.pkGId), 40, innerWidth - 40), hog.pkGId);
          return;
        }
        hog.pkArrived = true;
        pkHoldOn();
        if (hog.pkGK === 'block') pkBlockStart();
        else pkSitStart();
      }

      function pkSitStart() {
        pkGuard(false);
        hog.pkRival = null;
        hog.pkPeek = 0;
        hog.pkShake = 0;
        hog.pkWob = 0;
        hog.pkAim = 0;
        hog.vx = 0;
        /* uncurls first if it came up as a ball */
        hog.pkNodCD = hog.ballAmt > 0.3 ? 0.38 : 0.1;
        const cp = cursor.pos();
        if (cp && Math.abs(cp.x - hog.x) > 12 * core.scale) hog.dir = Math.sign(cp.x - hog.x);
        set('pickSit', 0);
      }

      /* "yes, me": a blush, a tiny hop and a few nods (also once on arrival, so a phone sees it too) */
      function pkNod() {
        hog.pkWantNod = false;
        hog.pkNods++;
        hog.sqY = 1.05;
        if (!hog.pkSaidMe) {
          hog.pkSaidMe = true;
          pkWord('me!', 1.3);
        }
        set('pickNod', 1.35);
      }

      function pkBlockStart() {
        hog.pkRival = hog.pkGId;
        hog.pkCycle = 0;
        hog.pkSaidNo = false;
        hog.pkCaught = false;
        hog.pkPeek = 0;
        hog.pkShake = 0;
        hog.pkWob = 0;
        hog.pkAim = 0;
        hog.vx = 0;
        hog.bristleAmt = 1;
        hog.rustleAmt = 1;
        hog.rustlePhase = 0;
        hog.sqY = 0.93;
        /* it peeks out toward the visitor: the cursor's side, or the middle of the page */
        const cp = cursor.pos();
        const ax = cp ? cp.x : innerWidth * 0.5;
        hog.pkFace = Math.abs(ax - hog.x) > 6 ? Math.sign(ax - hog.x) : -1;
        hog.dir = hog.pkFace;
        /* it can only keep a click off a button it is covering: under it on the floor, it just bristles */
        pkGuard(hog.pkLevel === 'face');
        set('pickBlock', 0);
      }

      function pkHopDown() {
        const x = clamp(hog.x + hog.dir * 26 * core.scale, 40, innerWidth - 40);
        pkHop('floor', x, null);
      }

      /* the picker closed, the mouse left it, or it gave up getting there: down it comes, back to normal */
      function pkEnd() {
        pkStop();
        if (hog.state === 'pickHop') return;
        if (hog.pkLevel !== 'floor' && hog.surf === PK) { pkHopDown(); return; }
        if (hog.ballAmt > 0.4) set('unroll', 0.7);
        else set('idle', rnd(1.6, 2.6));
      }

      /* every frame of an episode: keeps the picker's rects fresh, ends it, and re-targets on steady hover */
      function pkBrain(dt, cp) {
        hog.pkT += dt;
        /* the page scrolled under it: read again, though not more often than every 50 ms */
        if (hog.now >= hog.pkRefreshAt || (Math.abs(scrollY - hog.pkScrollY) > 0.5 && hog.now >= hog.pkRefreshAt - 150)) pkRefresh();
        if (!pkOpen() || !pkVisible() || !_pkB[MINE].ok) { pkEnd(); return true; }
        if (!hog.pkArrived && hog.pkT > 4.2) { pkEnd(); return true; }
        if (PC.fine && hog.pkArrived && !hog.pkSim) {
          const out = !cp || cp.x < _pkP.l - 30 || cp.x > _pkP.r + 30 || cp.y < _pkP.t - 30 || cp.y > _pkP.b + 30;
          hog.pkAwayT = out ? hog.pkAwayT + dt : 0;
          if (hog.pkAwayT > 2.0) { pkEnd(); return true; }
        }
        /* eyes on the mouse the whole time, on its own button and on a rival's */
        if (cp) {
          _pkLook.x = cp.x;
          _pkLook.y = cp.y;
          hog.look = _pkLook;
          hog.lookT = hog.now;
        }
        const hv = pkHover();
        if (hv !== hog.pkHov) { hog.pkHov = hv; hog.pkHovT = 0; } else hog.pkHovT += dt;
        hog.pkNullT = hv ? 0 : hog.pkNullT + dt;
        /* a bounce in the air finishes first */
        if (hog.state === 'pickHop') return false;
        let wk = null;
        let wid = null;
        if (hv && hv !== MINE && _pkB[hv] && _pkB[hv].ok && hog.pkHovT >= 0.35) { wk = 'block'; wid = hv; }
        else if (hv === MINE && hog.pkHovT >= 0.12) { wk = 'own'; wid = MINE; }
        else if (!hv && hog.pkGK === 'block' && hog.pkNullT > 1.2) { wk = 'own'; wid = MINE; }
        if (wk && (wk !== hog.pkGK || wid !== hog.pkGId)) {
          /* a blocking stint holds for a moment before it moves on */
          if (hog.state === 'pickBlock' && hog.pkCycle === 0 && hog.st < 0.5) return false;
          pkGuard(false);
          pkGoTo(wk, wid);
        }
        return false;
      }

      /* another pet was chosen: a small sigh "…", then a slow shuffle off by the nearer side, head low,
         with one look back. Returns the seconds it needs (0 when it is off-screen and needs none) */
      function sadLeave(nextId) {
        void nextId;
        const s = hog.state;
        if (s === 'away' || s === 'giftAway' || isMessenger || hog.msgHandedOff || MSG_STATES.has(s)
          || hog.x < -20 || hog.x > innerWidth + 20) return 0;
        const sc = core.scale;
        const y = hog.y;
        pkStop();
        if (GREET_STATES.has(s) || hog.greetEntering) {
          cancelGreeting();
          greet.done();
        }
        clearTransientState();
        hog.plan = [];
        hog.fetchActive = false;
        hog.fetchForceGreet = false;
        hog.giftQueued = false;
        hog.vx = 0;
        hog.peekAmt = 0;
        /* down off the panel (or out of a hop) first */
        const fy = innerHeight - 4;
        hog.surf = FLOOR;
        hog.gy = fy;
        hog.pkLevel = 'floor';
        hog.pkHopping = false;
        hog.pkHT = 0;
        hog.air = Math.max(0, fy - y);
        hog.pkFallV = 0;
        hog.pkFalling = hog.air > 0.5;
        const fallT = hog.pkFalling ? Math.sqrt(2 * hog.air / (1500 * sc)) : 0;
        hog.pkSadDir = hog.x < innerWidth * 0.5 ? -1 : 1;
        const edge = hog.pkSadDir < 0 ? -50 * sc : innerWidth + 50 * sc;
        const dist = Math.abs(edge - hog.x);
        hog.pkSadSpd = clamp(dist / 2.1, 45 * sc, 120 * sc);
        const walkT = Math.min(2.1, dist / hog.pkSadSpd);
        hog.pkSadSigh = 0.55 + fallT;
        hog.pkSadLook = hog.pkSadSigh + walkT * 0.45;
        hog.pkSadSaid = false;
        const total = clamp(hog.pkSadSigh + walkT, 1.2, 2.8);
        set('pickSad', total);
        return total;
      }

      function pkSadThink(dt) {
        const t = hog.st;
        if (t < hog.pkSadSigh || hog.pkFalling) {
          hog.vx = damp(hog.vx, 0, 10, dt);
          hog.x += hog.vx * dt;
          if (!hog.pkSadSaid && !hog.pkFalling && t > 0.08) {
            hog.pkSadSaid = true;
            pkWord('…', 1.4);
            hog.greetSniffWisp = 0.28;
            hog.sqY = 0.94;
          }
          return;
        }
        hog.dir = hog.pkSadDir;
        const ready = Math.max(0, hog.f * hog.dir);
        hog.vx = damp(hog.vx, hog.dir * hog.pkSadSpd * ready, 5, dt);
        hog.x += hog.vx * dt;
        /* nobody took it away after all (the bench): it wanders off and comes back in later */
        if (t > hog.dur + 1.2) {
          hog.vx = 0;
          core.goAway(rnd(1.4, 2.4));
        }
      }

      /* chosen again during the goodbye: it stays, turns back with a blush, a hop and a heart */
      function cheer() {
        hog.pkDoneOpen = true;
        hog.vx = 0;
        hog.huffT = 0;
        hog.greetHuffText = '';
        hog.pkCheerHeart = false;
        hog.dir = hog.x < innerWidth * 0.5 ? 1 : -1;
        hog.sqY = 0.93;
        set('pickCheer', 1.2);
      }

      function pkCheerThink(dt) {
        const sc = core.scale;
        hog.vx = damp(hog.vx, 0, 10, dt);
        hog.x += hog.vx * dt;
        if (!hog.pkFalling) {
          const hu = (hog.st - 0.12) / 0.34;
          hog.air = hu > 0 && hu < 1 ? Math.sin(Math.PI * hu) * 9 * sc : 0;
        }
        if (!hog.pkCheerHeart && hog.st >= 0.32) {
          hog.pkCheerHeart = true;
          puff('h', hog.x + hog.dir * 6 * sc, hog.y - 40 * sc, 1.3);
        }
        if (hog.st > hog.dur) {
          if (!hog.pkFalling) hog.air = 0;
          if (hog.x < 60 || hog.x > innerWidth - 60) {
            /* it had nearly gone: back in it comes */
            hog.plan = [{ t: 'walk', x: clamp(hog.x, 90, innerWidth - 90), spd: 46 }];
            next();
          } else {
            set('idle', rnd(1.8, 2.8));
          }
        }
      }

      /* debug: pick('fox') = the picker open with the mouse on the fox button (pick(null) = open, no hover;
         pick(false) = back to the real picker). Uses the real buttons' rects when the picker is on the page */
      function pick(hv) {
        if (hv === false) {
          hog.pkSim = null;
          return 'off';
        }
        if (!hog.pkSim) hog.pkSim = { hover: null };
        hog.pkSim.hover = typeof hv === 'string' && PK_IDS.indexOf(hv) >= 0 ? hv : null;
        if (!hog.pkOn) {
          if (hog.state === 'away') ensureOnScreen();
          if (hog.surf === PK || hog.air > 0) pkAbort();
          if (GREET_STATES.has(hog.state) || hog.greetEntering) {
            cancelGreeting();
            greet.done();
          }
          hog.giftQueued = false;
          hog.pkDoneOpen = false;
          pkRefresh();
          if (!_pkB[MINE].ok) return 'no picker';
          pkStart();
        }
        return hog.state;
      }

      /* debug: the sad goodbye, as if another pet (default the cat) was chosen */
      function sad(nextId) {
        return sadLeave(typeof nextId === 'string' && nextId !== MINE ? nextId : 'cat');
      }

      function enter() {
        if (hog.fetchEntry) {
          startFetched(entry && entry.from);
          return;
        }
        const left = chance(0.5);
        /* ordinary arrival: about half the time (once per visit) it has a shy gift in mind */
        hog.giftSide = left ? -1 : 1;
        if (!isMessenger && !hog.giftDone && (hog.giftForce || (!isFetched && chance(0.55)))) {
          hog.giftQueued = true;
          hog.giftQueuedAt = hog.now;
        }
        hog.giftForce = false;
        const F = FLOOR.rect();
        hog.surf = FLOOR;
        hog.x = left ? -52 : innerWidth + 52;
        hog.y = hog.gy = F.y;
        hog.air = 0;
        hog.dir = hog.f = hog.yaw = left ? 1 : -1;
        hog.ballAmt = 0;
        hog.peekAmt = 0;
        hog.sleepAmt = 0;
        hog.bristleAmt = 0;
        hog.rollAng = 0;
        cancelGreeting();
        const devotedEnter = isFriend && greet.pending && memory.longing !== 'long' && memory.tier >= 3;
        hog.relaxAmt = devotedEnter ? 0.92 : 0;
        if (isFriend && greet.pending) {
          const tx = left
            ? rnd(F.x0 + 70, Math.min(F.x0 + 210, innerWidth * 0.36))
            : rnd(Math.max(F.x1 - 210, innerWidth * 0.64), F.x1 - 70);
          hog.greetEntering = true;
          hog.plan = [
            { t: 'walk', x: tx, spd: devotedEnter ? 52 : (isNight() ? 46 : 42) },
            { t: 'do', s: 'greetWait', d: 2.8 }
          ];
          next();
          return;
        }
        /* a gift arrival only shuffles in a little way before it stops and notices the visitor */
        const tx = hog.giftQueued
          ? (left ? F.x0 + rnd(95, 165) * core.scale : F.x1 - rnd(95, 165) * core.scale)
          : left ? rnd(F.x0 + 70, innerWidth * 0.42) : rnd(innerWidth * 0.58, F.x1 - 70);
        hog.plan = [{ t: 'walk', x: tx, spd: isNight() ? 46 : 38 }];
        next();
      }

      function onSurfaceLost() {
        if (GREET_STATES.has(hog.state) || hog.greetEntering) {
          cancelGreeting();
          greet.done();
        }
      }

      /* ---------- Returning-visitor greeting choreography (trust earned, never rushed) ---------- */
      function startGreetWaddle() {
        const F = FLOOR.rect();
        const s = core.scale;
        const t = hog.greetTarget;
        const isT3 = hog.greetMode === 'tier3';
        const stopDist = 28 * s;
        const maxStep = (isT3 ? 115 : 92) * s;
        let wx = hog.x;

        if (t && !hog.greetViewer) {
          const dx = t.x - hog.x;
          const side = Math.sign(dx) || hog.greetDir;
          if (Math.abs(dx) > stopDist + 8 * s) {
            const want = clamp(t.x - side * stopDist, F.x0 + 24, F.x1 - 24);
            wx = clamp(hog.x + clamp(want - hog.x, -maxStep, maxStep), F.x0 + 24, F.x1 - 24);
          } else if (Math.abs(dx) > 20 * s) {
            wx = clamp(hog.x + side * 12 * s, F.x0 + 24, F.x1 - 24);
          } else {
            /* already right beside the visitor: short eager forward shuffle */
            const step = clamp(side * 10 * s, F.x0 + 24 - hog.x, F.x1 - 24 - hog.x);
            wx = hog.x + step;
          }
          hog.dir = side;
        } else {
          const mid = clamp(innerWidth * 0.5, F.x0 + 48, F.x1 - 48);
          const stepDir = Math.abs(mid - hog.x) > 16 * s ? Math.sign(mid - hog.x) : hog.greetDir;
          wx = clamp(hog.x + stepDir * (isT3 ? 42 : 34) * s, F.x0 + 26, F.x1 - 26);
          hog.dir = stepDir;
        }

        hog.wx = wx;
        hog.spd = (isT3 ? 60 : 54) * s;
        const maxDur = hog.greetViewer ? 0.62 : isT3 ? 0.85 : 0.72;
        set('greetWaddle', maxDur);
      }

      function startGreetBoop() {
        const s = core.scale;
        const t = hog.greetTarget;
        hog.vx = 0;
        hog.greetBoopDone = false;
        hog.greetHeart2Done = false;
        if (t && !hog.greetViewer && Math.abs(t.x - hog.x) > 8 * s) {
          hog.dir = Math.sign(t.x - hog.x);
          hog.greetDir = hog.dir;
        }
        hog.coolBoop = rnd(8, 12);
        const dur = hog.greetMode === 'tier3' ? 0.72 : hog.greetMode === 'long' ? 0.58 : 0.50;
        set('greetBoop', dur);
      }

      function startGreetShow() {
        hog.vx = 0;
        hog.greetGlintT = hog.cargo ? 0.52 : 0;
        const dur = hog.greetMode === 'tier3' ? 0.60 : 0.48;
        set('greetShow', dur);
      }

      function startGreeting(target) {
        if (!target) return false;
        ensureOnScreen();
        clearSleepParticles();
        hog.plan = [];
        hog.vx = 0;
        hog.sleepAmt = 0;
        hog.countNum = 0;
        hog.countT = 0;
        hog.countNod = 0;
        hog.boopMarkT = 0;
        hog.boopDone = false;
        hog.huffT = 0;
        hog.rustleAmt = 0;
        hog.greetEntering = false;
        hog.greetTarget = target;
        hog.greetViewer = target.src === 'viewer';
        hog.greetSniffs = 0;
        hog.greetSniffWisp = 0;
        hog.greetBoopDone = false;
        hog.greetHeart2Done = false;
        hog.greetSparkleT = 0;
        hog.greetGlintT = 0;
        hog.greetHuffText = '';
        hog.greetHuffPuffT = 0;
        hog.greetSaid = false;
        hog.waddleRock = 0;
        hog.greetMode = memory.longing === 'long' ? 'long'
          : memory.tier >= 3 ? 'tier3'
          : memory.tier === 2 ? 'tier2'
          : 'tier1';

        if (!hog.greetViewer && Math.abs(target.x - hog.x) > 10 * core.scale) {
          hog.dir = Math.sign(target.x - hog.x);
        }
        hog.greetDir = hog.dir;
        hog.look = { x: target.x, y: target.y };
        hog.lookT = hog.now;

        if (hog.greetMode === 'long') {
          /* long absence: indignant spine-rustle 'huff!' -> 0.4s sideways glare -> smooth & forgiving boop */
          hog.ballAmt = 0;
          hog.peekAmt = 0;
          hog.relaxAmt = 0;
          hog.bristleAmt = 1;
          hog.rustlePhase = 0;
          hog.rustleAmt = 1;
          hog.huffMax = 0.72;
          hog.huffT = 0.72;
          hog.greetHuffText = 'huff!';
          hog.greetHuffPuffT = 0.46;
          hog.sqY = 1.05;
          set('greetHuff', 0.72);
          return true;
        }

        if (hog.greetMode === 'tier3') {
          /* devoted tier 3: skips defensive curl completely, sleek-spined immediate recognition -> waddle -> boop */
          hog.ballAmt = 0;
          hog.peekAmt = 0;
          hog.bristleAmt = 0;
          hog.relaxAmt = Math.max(hog.relaxAmt, 0.94);
          hog.sniffPhase = 0;
          hog.greetSniffWisp = 0.24;
          set('greetSmooth', 0.36);
          return true;
        }

        /* tier 1 & tier 2: instinctive half-curl for a beat (never drops keepsake) */
        hog.relaxAmt = 0;
        hog.peekAmt = 0;
        hog.ballAmt = Math.max(hog.ballAmt, 0.48);
        hog.bristleAmt = hog.greetMode === 'tier1' ? 0.80 : 0.88;
        hog.sqY = 0.95;
        set('greetCurl', hog.greetMode === 'tier1' ? 0.35 : 0.30);
        return true;
      }

      /* ---------- Messenger choreography: sniff visitor -> turn to exit side -> say('call') -> waddle fast -> ball-roll off ---------- */
      function startMessengerCall(target, forceSide) {
        ensureOnScreen();
        clearTransientState();
        cursor.release();
        const s = core.scale;
        const t = target || (() => {
          const cp = cursor.pos();
          return cp ? { x: cp.x, y: cp.y, src: 'cursor' } : { x: hog.x, y: Math.max(core.headerB + 40, hog.y - 160 * s), src: 'viewer' };
        })();

        hog.plan = [];
        hog.vx = 0;
        hog.ballAmt = 0;
        hog.peekAmt = 0;
        hog.sleepAmt = 0;
        hog.bristleAmt = 0.25;
        hog.relaxAmt = 0.35;
        hog.msgActive = true;
        hog.msgHandedOff = false;
        hog.msgSide = (forceSide === 'left' || forceSide === 'right') ? forceSide : (hog.x < innerWidth * 0.5 ? 'left' : 'right');
        hog.msgExitDir = hog.msgSide === 'left' ? -1 : 1;
        hog.msgTarget = t;
        hog.msgViewer = t.src === 'viewer';
        hog.msgSniff2 = false;
        hog.sniffPhase = 0;
        hog.greetSniffWisp = 0.28;
        hog.sqY = 1.04;

        if (!hog.msgViewer && Math.abs(t.x - hog.x) > 10 * s) {
          hog.dir = Math.sign(t.x - hog.x);
        }
        hog.look = { x: t.x, y: t.y };
        hog.lookT = hog.now;
        set('msgSpot', 0.78);
        return true;
      }

      function startMessengerLeave() {
        const s = core.scale;
        cursor.release();
        hog.dir = hog.msgExitDir;
        hog.spd = 135 * s;
        const dist = hog.msgSide === 'left' ? Math.max(0, hog.x) : Math.max(0, innerWidth - hog.x);
        const rollSpan = clamp(dist * 0.45, 42 * s, 210 * s);
        hog.msgRollX = hog.msgSide === 'left'
          ? Math.min(hog.x - 16 * s, rollSpan)
          : Math.max(hog.x + 16 * s, innerWidth - rollSpan);
        set('msgLeave', 5.0);
      }

      function startMessengerRoll() {
        const s = core.scale;
        cursor.release();
        hog.dir = hog.msgExitDir;
        hog.rollDir = hog.msgExitDir;
        hog.ballAmt = Math.max(hog.ballAmt, 0.74);
        hog.bristleAmt = 0.9;
        hog.relaxAmt = 0;
        hog.peekAmt = 0;
        set('msgRoll', 4.0);
        hog.vx = hog.msgExitDir * 275 * s;
      }

      function finishMessengerHandoff() {
        if (hog.msgHandedOff) return;
        hog.msgHandedOff = true;
        hog.msgActive = false;
        cursor.release();
        greet.done();
        handoff(hog.msgSide);
      }

      /* ---------- Fetched arrival: roll in as a ball -> uncurl near visitor -> friend greeting or happy hello ---------- */
      function startFetched(from) {
        const side = (from === 'left' || from === 'right') ? from : (entry && entry.from === 'right' ? 'right' : 'left');
        const left = side === 'left';
        const F = FLOOR.rect();
        const s = core.scale;
        clearTransientState();
        hog.plan = [];
        hog.surf = FLOOR;
        hog.x = left ? -48 * s : innerWidth + 48 * s;
        hog.y = hog.gy = F.y;
        hog.air = 0;
        hog.dir = hog.f = hog.yaw = left ? 1 : -1;
        hog.ballAmt = 1;
        hog.peekAmt = 0;
        hog.sleepAmt = 0;
        hog.bristleAmt = 0.65;
        hog.relaxAmt = 0;
        hog.rollAng = 0;
        hog.rollDir = hog.dir;
        hog.fetchEntry = false;
        hog.fetchActive = true;

        const minX = Math.min(F.x0 + 68, innerWidth * 0.45);
        const maxX = Math.max(F.x1 - 68, innerWidth * 0.55);
        const cp = cursor.pos();
        let tx;
        if (cp && cp.x > F.x0 + 40 && cp.x < F.x1 - 40) {
          tx = clamp(cp.x - hog.dir * 52 * s, minX, maxX);
        } else {
          tx = clamp(left ? innerWidth * 0.36 : innerWidth * 0.64, minX, maxX);
        }
        hog.wx = tx;
        set('fetchRoll', 2.8);
        hog.vx = hog.dir * 275 * s;
        return true;
      }

      function startFetchHello(target) {
        const s = core.scale;
        const t = target || { x: hog.x, y: Math.max(core.headerB + 40, hog.y - 160 * s), src: 'viewer' };
        hog.fetchActive = false;
        hog.fetchForceGreet = false;
        hog.plan = [];
        hog.vx = 0;
        hog.ballAmt = 0;
        hog.peekAmt = 0;
        hog.sleepAmt = 0;
        hog.bristleAmt = 0;
        hog.relaxAmt = Math.max(hog.relaxAmt, 0.88);
        hog.sniffPhase = 0;
        hog.greetSniffWisp = 0.28;
        hog.greetSparkleT = 0.58;
        hog.sqY = 1.04;

        const viewer = t.src === 'viewer';
        if (!viewer && Math.abs(t.x - hog.x) > 10 * s) {
          hog.dir = Math.sign(t.x - hog.x);
        }
        rememberTalkTarget(t, viewer);
        hog.look = { x: t.x, y: t.y };
        hog.lookT = hog.now;
        sayPose('hello');
        set('fetchHello', 1.15);
        return true;
      }

      function handleSight(gt) {
        if (!gt) return false;
        if (isMessenger) {
          if (hog.msgActive || hog.msgHandedOff) return false;
          return startMessengerCall(gt);
        }
        greet.done();
        if (isFetched && !memory.returning) {
          return startFetchHello(gt);
        }
        if (isFriend) {
          return startGreeting(gt);
        }
        return false;
      }

      function messengerCall(side) {
        return startMessengerCall(null, side);
      }

      function fetchedArrival(from) {
        hog.fetchForceGreet = true;
        return startFetched(from);
      }

      /* ---------- Cached DOM spot pickers (zero per-frame layout reads) ---------- */
      function findNearElementSpot() {
        const F = FLOOR.rect();
        const s = core.scale;
        const els = getSniffEls();
        let best = null;
        let bestDist = 1e9;
        for (let i = 0; i < els.length; i++) {
          const b = box(els[i]);
          if (!b || b.bottom < core.headerB + 40 || b.top > innerHeight + 20) continue;
          if (b.bottom < innerHeight - 240 * s) continue;
          const leftSpot = b.left - 34 * s;
          const rightSpot = b.right + 34 * s;
          const spot = Math.abs(leftSpot - hog.x) < Math.abs(rightSpot - hog.x) ? leftSpot : rightSpot;
          const clamped = clamp(spot, F.x0 + 28, F.x1 - 28);
          const dist = Math.abs(clamped - hog.x);
          if (dist > 36 * s && dist < 340 * s && dist < bestDist) {
            bestDist = dist;
            best = { x: clamped, face: Math.sign((b.left + b.right) * 0.5 - clamped) || hog.dir };
          }
        }
        return best;
      }

      function hasVisibleCountTarget() {
        const s = core.scale;
        if (core.scene() === 'ledger') {
          const els = getDaftarEls();
          for (let i = 0; i < els.length; i++) {
            const b = box(els[i]);
            if (b && b.bottom > core.headerB + 30 && b.top < innerHeight - 10) {
              return { x: (b.left + b.right) * 0.5, y: b.top + b.height * 0.4 };
            }
          }
          return { x: hog.x + hog.dir * 30 * s, y: hog.y - 70 * s };
        }
        const stats = getStatEls();
        for (let i = 0; i < stats.length; i++) {
          const b = box(stats[i]);
          if (!b || b.bottom < core.headerB + 30 || b.top > innerHeight - 10) continue;
          if (Math.abs((b.left + b.right) * 0.5 - hog.x) < 280 * s) {
            return { x: (b.left + b.right) * 0.5, y: (b.top + b.bottom) * 0.5 };
          }
        }
        return null;
      }

      /* ---------- Behaviour 1: Sniff beside element ---------- */
      function sniff(faceDir) {
        ensureOnScreen();
        clearTransientState();
        hog.plan = [];
        hog.ballAmt = 0;
        hog.peekAmt = 0;
        hog.sleepAmt = 0;
        hog.rollAng = 0;
        hog.relaxAmt = Math.min(hog.relaxAmt, 0.25);
        if (faceDir === 1 || faceDir === -1) hog.dir = faceDir;
        hog.sniffPhase = 0;
        set('sniff', rnd(2.2, 3.4));
        return true;
      }

      /* ---------- Behaviour 2: Instant defensive ball-up & cautious peek -> unroll ---------- */
      function ball() {
        ensureOnScreen();
        /* startled mid-gift: the apple it was offering stays with it as its keepsake */
        const keptGift = cancelGift();
        hog.giftQueued = false;
        clearTransientState();
        hog.plan = [];
        hog.vx = 0;
        hog.sleepAmt = 0;
        hog.relaxAmt = 0;
        hog.peekAmt = 0;
        /* quick reaction must look quick immediately on the first frame */
        hog.ballAmt = Math.max(hog.ballAmt, 0.58);
        hog.bristleAmt = 1;
        hog.sqY = 0.94;
        hog.calmT = 0;
        hog.coolBall = 0.45;
        if (hog.cargo && !keptGift) dropCargo();
        set('ball', rnd(3.2, 4.4));
        return true;
      }

      function unroll() {
        ensureOnScreen();
        clearTransientState();
        hog.plan = [];
        hog.vx = 0;
        hog.sleepAmt = 0;
        hog.relaxAmt = 0;
        if (hog.state !== 'ball' && hog.state !== 'roll') {
          hog.ballAmt = 0.88;
        } else {
          hog.ballAmt = Math.max(hog.ballAmt, 0.86);
        }
        hog.peekAmt = 0;
        hog.calmT = 0;
        set('peek', 1.25);
        return true;
      }

      /* ---------- Behaviour 3: Defensive prickly bounce-off while balled ---------- */
      function prick() {
        ensureOnScreen();
        clearTransientState();
        hog.plan = [];
        hog.vx = 0;
        hog.sleepAmt = 0;
        hog.relaxAmt = 0;
        hog.ballAmt = 1;
        hog.peekAmt = 0;
        hog.bristleAmt = 1;
        hog.calmT = 0;
        hog.prickFlash = 1;
        hog.sqY = 1.06;
        hog.coolPrick = 0.65;

        const c = centerW();
        const cp = cursor.pos();
        let nx = hog.dir * 0.72;
        let ny = -0.68;
        if (cp) {
          const dx = cp.x - c.x;
          const dy = cp.y - c.y;
          const d = Math.hypot(dx, dy);
          if (d > 1) {
            nx = dx / d;
            ny = dy / d;
          }
        }
        const spd = rnd(9.5, 12.2);
        if (!isMessenger) cursor.bat(nx * spd, Math.min(-3.2, ny * spd - 2.6));
        puff('!', hog.x, hog.y - 40 * core.scale, 0.78);
        set('ball', rnd(3.0, 4.2));
        return true;
      }

      /* ---------- Behaviour 4: Relaxed-spine nose boop (patience reward) ---------- */
      function startBoopTouch() {
        clearTransientState();
        hog.plan = [];
        hog.vx = 0;
        hog.ballAmt = 0;
        hog.peekAmt = 0;
        hog.sleepAmt = 0;
        hog.bristleAmt = 0;
        hog.relaxAmt = Math.max(hog.relaxAmt, 0.75);
        hog.boopDone = false;
        hog.coolBoop = rnd(12, 18);
        set('boop', 1.55);
      }

      function boop() {
        ensureOnScreen();
        clearTransientState();
        hog.plan = [];
        hog.ballAmt = 0;
        hog.peekAmt = 0;
        hog.sleepAmt = 0;
        hog.bristleAmt = 0;
        hog.relaxAmt = Math.max(hog.relaxAmt, 0.65);

        const r = FLOOR.rect();
        const cp = cursor.pos();
        const s = core.scale;
        if (cp && Math.abs(cp.y - hog.y) < 155 * s) {
          const dx = cp.x - hog.x;
          const adx = Math.abs(dx);
          if (adx > 34 * s && adx < 210 * s) {
            const side = Math.sign(dx) || hog.dir;
            hog.dir = side;
            hog.wx = clamp(cp.x - side * 26 * s, r.x0 + 22, r.x1 - 22);
            hog.spd = 36 * s;
            hog.look = { x: cp.x, y: cp.y };
            hog.lookT = hog.now;
            set('boopApproach', 3.4);
            return true;
          }
          if (adx > 6) hog.dir = Math.sign(dx);
          hog.look = { x: cp.x, y: cp.y };
          hog.lookT = hog.now;
        }
        startBoopTouch();
        return true;
      }

      /* ---------- Behaviour 5: Roll along the floor on fast scroll ---------- */
      function roll(dir) {
        ensureOnScreen();
        hog.giftQueued = false;
        clearTransientState();
        hog.plan = [];
        hog.sleepAmt = 0;
        hog.relaxAmt = 0;
        hog.peekAmt = 0;
        hog.ballAmt = Math.max(hog.ballAmt, 0.72);
        hog.bristleAmt = 0.9;
        if (hog.cargo && chance(0.65)) dropCargo();

        let rdir;
        if (typeof dir === 'number' && dir !== 0 && Number.isFinite(dir)) {
          rdir = Math.sign(dir);
        } else {
          rdir = hog.x > innerWidth * 0.72 ? -1 : hog.x < innerWidth * 0.28 ? 1 : (core.scrollDir || hog.dir || 1);
        }
        hog.rollDir = rdir;
        hog.dir = rdir;
        hog.coolRoll = 2.6;
        set('roll', 1.35);
        /* after set(): core's set() zeroes vx for states outside moveStates */
        hog.vx = rdir * 195 * core.scale;
        return true;
      }

      /* ---------- Behaviour 6: Leaf, apple, berry, mushroom, or golden acorn carried on spines ---------- */
      function leaf(kind) {
        ensureOnScreen();
        hog.dropped = null;
        if (kind === undefined) {
          if (isFriend) {
            const order = ['leaf', 'apple', 'berry', 'mushroom', 'acorn', null];
            const idx = order.indexOf(hog.cargo);
            hog.cargo = order[(idx + 1) % order.length];
          } else {
            hog.cargo = hog.cargo === null ? 'leaf' : hog.cargo === 'leaf' ? 'apple' : null;
          }
        } else if (kind === 'leaf' || kind === 'apple' || kind === 'berry' || kind === 'mushroom' || kind === 'acorn') {
          hog.cargo = kind;
        } else {
          hog.cargo = null;
        }
        return hog.cargo;
      }

      /* ---------- Behaviour 7: Counting beside #daftar / .stat cards ---------- */
      function count() {
        ensureOnScreen();
        clearTransientState();
        hog.plan = [];
        hog.vx = 0;
        hog.ballAmt = 0;
        hog.peekAmt = 0;
        hog.sleepAmt = 0;
        hog.bristleAmt = 0;
        hog.countNum = 1;
        hog.countT = 0;
        hog.countNod = 1;
        hog.coolCount = rnd(14, 22);
        const target = hasVisibleCountTarget();
        if (target) {
          if (Math.abs(target.x - hog.x) > 12) hog.dir = Math.sign(target.x - hog.x);
          hog.look = target;
          hog.lookT = hog.now;
        }
        set('count', 3.4);
        return true;
      }

      /* ---------- Behaviour 8: Loosely curled sleep with snore bubbles ---------- */
      function sleep() {
        ensureOnScreen();
        clearTransientState();
        hog.plan = [];
        hog.vx = 0;
        hog.ballAmt = 0;
        hog.peekAmt = 0;
        hog.bristleAmt = 0;
        hog.sleepAmt = Math.max(hog.sleepAmt, 0.85);
        hog.relaxAmt = 0.85;
        hog.snoreCD = 0.55;
        set('sleep', rnd(18, 30));
        return true;
      }

      /* ---------- Creative 1: Grumpy spine-rustle huff ---------- */
      function huff() {
        ensureOnScreen();
        clearTransientState();
        hog.plan = [];
        hog.vx = 0;
        hog.ballAmt = 0;
        hog.peekAmt = 0;
        hog.sleepAmt = 0;
        hog.relaxAmt = 0;
        hog.bristleAmt = 0.85;
        hog.huffMax = 1.15;
        hog.huffT = 1.15;
        hog.greetHuffText = '';
        hog.rustlePhase = 0;
        hog.rustleAmt = 1;
        hog.coolHuff = rnd(9, 15);
        set('huff', 1.2);
        return true;
      }

      /* ---------- Creative 2: Nocturnal firefly / code-bug foraging ---------- */
      function forage() {
        ensureOnScreen();
        clearTransientState();
        hog.plan = [];
        hog.vx = 0;
        hog.ballAmt = 0;
        hog.peekAmt = 0;
        hog.sleepAmt = 0;
        hog.bristleAmt = 0;
        hog.bugT = 0;
        hog.bugDur = 3.1;
        hog.coolForage = rnd(16, 26);
        set('forage', hog.bugDur);
        return true;
      }

      function decide() {
        if (greet.pending && !cursor.busy() && onScreen(hog.surf) && !hog.msgActive && !hog.fetchActive) {
          const gt = greet.sight();
          if (gt) { handleSight(gt); return; }
        }
        /* a queued arrival gift starts once it has shuffled in (or after the greeting, see afterGreeting) */
        if (hog.giftQueued) {
          if (hog.now - hog.giftQueuedAt > 40000) hog.giftQueued = false;
          else if (!cursor.busy() && onScreen(hog.surf) && hog.x > 50 && hog.x < innerWidth - 50 && startGift(false)) return;
        }
        const n = hog.n;
        const night = isNight();

        if (hog.coolCount <= 0 && hasVisibleCountTarget() && chance(0.42)) {
          count();
          return;
        }
        if (hog.coolForage <= 0 && chance(night ? 0.28 : 0.10)) {
          forage();
          return;
        }

        const c = pickW([
          ['walk', 0.36 + n.bored * 1.1 + (night ? 0.18 : 0)],
          ['sniff', 0.28],
          ['idle', 0.24],
          ['sleep', n.energy < 0.35 ? (1 - n.energy) * 1.7 : (night ? 0.04 : 0.12)]
        ]);

        if (c === 'walk') {
          const spot = findNearElementSpot();
          if (spot) {
            hog.plan = [
              { t: 'walk', x: spot.x, spd: night ? 40 : 32 },
              { t: 'do', s: 'sniff', d: rnd(2.2, 3.4), then: () => { hog.dir = spot.face; hog.sniffPhase = 0; } }
            ];
            n.bored = 0;
            next();
            return;
          }
          if (trip(night ? 40 : 32)) return;
        }
        if (c === 'sniff') { sniff(); return; }
        if (c === 'sleep') { sleep(); return; }
        if (chance(0.32)) hog.dir = -hog.dir;
        set('idle', rnd(2.6, 5.2));
      }

      const _talkPt = { x: 0, y: 0, src: 'cursor' };
      const _rainLookPt = { x: 0, y: 0 };

      /* ---------- Letter-rain reaction: curl into spiky ball -> roll away -> uncurl -> wary sky peek + sniff ---------- */
      function startRainRoll(away) {
        const sc = core.scale;
        const r = (hog.surf && hog.surf.rect()) || FLOOR.rect();
        const mid = (r.x0 + r.x1) * 0.5;
        const minX = Math.min(r.x0 + 22, mid);
        const maxX = Math.max(r.x1 - 22, mid);
        let rdir = away >= 0 ? 1 : -1;
        const room = rdir > 0 ? maxX - hog.x : hog.x - minX;
        if (room < 50 * sc) {
          const opp = rdir > 0 ? hog.x - minX : maxX - hog.x;
          if (opp > room) rdir = -rdir;
        }
        const dist = rnd(130, 185) * sc;
        clearTransientState();
        hog.plan = [];
        hog.sleepAmt = 0;
        hog.relaxAmt = 0;
        hog.peekAmt = 0;
        hog.ballAmt = Math.max(hog.ballAmt, 0.82);
        hog.bristleAmt = 1;
        hog.dir = rdir;
        hog.rollDir = rdir;
        hog.wx = clamp(hog.x + rdir * dist, minX, maxX);
        hog.rainWaryT = 3.0;
        set('rainRoll', 1.2);
        hog.vx = rdir * 310 * sc;
      }

      function onRain(info) {
        const s = hog.state;
        /* the goodbye (or the cheer) goes on: the letter is let fall */
        if (s === 'pickSad' || s === 'pickCheer') return true;
        if (s === 'away' || hog.msgHandedOff || hog.x < 0 || hog.x > innerWidth) return false;
        if (s === 'rainCurl' || s === 'rainRoll') return false;

        const lx = info && Number.isFinite(info.x) ? info.x : hog.x;
        const away = info && info.away ? (info.away >= 0 ? 1 : -1) : (hog.x >= lx ? 1 : -1);
        /* rain cancels a gift outright (its own "for you" bubble must not turn this into a mere flinch) */
        const wasGift = GIFT_STATES.has(s);

        /* during messenger call, fetched entrance, friend greeting or while talking:
           light flinch only (eyes squeezed shut + head pulled down + ears flat for ~0.35 s), no running */
        if (MSG_STATES.has(s) || FETCH_STATES.has(s) || GREET_STATES.has(s)
          || hog.greetEntering || hog.msgActive || hog.fetchActive || (core.talking && !wasGift)) {
          hog.rainFlinchT = 0.35;
          hog.open = Math.min(hog.open, 0.1);
          hog.sqY = 0.93;
          hog.bristleAmt = Math.max(hog.bristleAmt, 0.78);
          return true;
        }

        hog.rainX = lx;
        hog.rainAway = away;
        hog.giftQueued = false;

        /* already a ball (or still wary within ~3 s of the last letter): skip the flinch and roll straight away */
        if (s === 'ball' || s === 'peek' || s === 'roll'
          || (s === 'unroll' && hog.ballAmt >= 0.55)
          || s === 'rainUncurl' || s === 'rainLook' || hog.rainWaryT > 0) {
          startRainRoll(away);
          return true;
        }

        /* asleep: wake with a startled little hop while curling into a ball, then roll away */
        const fromSleep = SLEEP.has(s);
        clearTransientState();
        hog.plan = [];
        hog.vx = 0;
        hog.sleepAmt = 0;
        hog.relaxAmt = 0;
        hog.peekAmt = 0;
        hog.ballAmt = Math.max(hog.ballAmt, 0.65);
        hog.bristleAmt = 1;
        hog.open = 0;
        hog.sqY = fromSleep ? 1.06 : 0.92;
        hog.dir = away;
        hog.rollDir = away;
        hog.rainFlinchT = 0.24;
        hog.rainStartle = fromSleep;
        hog.air = fromSleep ? 2 * core.scale : 0;
        if (fromSleep) {
          puff('!', hog.x, hog.y - 36 * core.scale, 0.58);
        }
        set('rainCurl', fromSleep ? 0.26 : 0.22);
        return true;
      }

      function rainHit(dx = 0) {
        const d = typeof dx === 'number' && Number.isFinite(dx) ? dx : 0;
        const x = hog.x + d;
        let away = hog.x >= x ? 1 : -1;
        const room = away > 0 ? innerWidth - hog.x : hog.x;
        if (room < 140 * core.scale) away = -away;
        return onRain({ x, eta: 0.45, away, ch: 'A' });
      }

      /* ---------- Brain ---------- */
      function think(dt, now) {
        hog.now = now;
        const s = hog.state;
        const n = hog.n;
        const SCALE = core.scale;
        const asleep = SLEEP.has(s);
        const balled = BALL_STATES.has(s);
        const busy = BUSY.has(s);
        const inMsg = MSG_STATES.has(s);
        const inFetch = FETCH_STATES.has(s);
        const talking = core.talking;
        if (hog.wasAsleep && !asleep) clearSleepParticles();
        hog.wasAsleep = asleep;
        hog.st += dt;

        /* deterministic cooldowns */
        hog.coolBall = Math.max(0, hog.coolBall - dt);
        hog.coolPrick = Math.max(0, hog.coolPrick - dt);
        hog.coolBoop = Math.max(0, hog.coolBoop - dt);
        hog.coolRoll = Math.max(0, hog.coolRoll - dt);
        hog.coolCount = Math.max(0, hog.coolCount - dt);
        hog.coolHuff = Math.max(0, hog.coolHuff - dt);
        hog.coolForage = Math.max(0, hog.coolForage - dt);
        hog.prickFlash = Math.max(0, hog.prickFlash - dt * 2.35);
        hog.boopMarkT = Math.max(0, hog.boopMarkT - dt);
        hog.huffT = Math.max(0, hog.huffT - dt);
        hog.greetSniffWisp = Math.max(0, hog.greetSniffWisp - dt);
        hog.greetSparkleT = Math.max(0, hog.greetSparkleT - dt);
        hog.greetGlintT = Math.max(0, hog.greetGlintT - dt);
        hog.greetHuffPuffT = Math.max(0, hog.greetHuffPuffT - dt);
        hog.rainFlinchT = Math.max(0, hog.rainFlinchT - dt);
        hog.rainWaryT = Math.max(0, hog.rainWaryT - dt);

        /* dropped off the picker's ledge: it falls to the floor whatever it is doing */
        if (hog.pkFalling) {
          hog.pkFallV += 1500 * SCALE * dt;
          hog.air -= hog.pkFallV * dt;
          if (hog.air <= 0) {
            hog.air = 0;
            hog.pkFalling = false;
            hog.pkFallV = 0;
            hog.sqY = 0.92;
          }
        }

        /* gift safety: anything else took over (core goAway, pets:out, greeting...) -> tidy the gift away */
        if (hog.giftOn && !GIFT_STATES.has(s)) cancelGift();

        /* picker safety: anything else took over (a click on it, rain, a fast scroll, goAway...) -> it lets go
           of the panel, and off the ledge it drops; a leftover picker state with no episode just ends */
        const pkState = PICK_STATES.has(s);
        if (hog.pkOn && !pkState) pkStop();
        if (hog.surf === PK && !pkState) pkFall();
        if (!hog.pkOn && pkState && s !== 'pickHop') { pkEnd(); return; }
        if (!pkOpen()) hog.pkDoneOpen = false;

        /* greeting cancellation safety: cursor hold/grab or surface loss cancels cleanly */
        if (GREET_STATES.has(s)) {
          if (cursor.busy() || !onScreen(hog.surf)) {
            cancelGreeting();
            hog.boopMarkT = 0;
            hog.huffT = 0;
            hog.rustleAmt = 0;
            greet.done();
            set('idle', rnd(2.0, 3.4));
            return;
          }
        }

        /* falling leaf / apple physics */
        if (hog.dropped) {
          const d = hog.dropped;
          d.t += dt;
          d.vy += 170 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.rot += d.vrot * dt;
          if (d.y > -2) {
            d.y = -2;
            d.vy *= -0.25;
            d.vx *= 0.65;
            d.vrot *= 0.5;
          }
          if (d.t >= d.life) hog.dropped = null;
        }

        /* pointer stillness tracker */
        if (M.has) {
          const moved = Math.hypot(M.x - hog.mLastX, M.y - hog.mLastY);
          if (moved > 2.5) {
            hog.mIdle = 0;
            hog.mLastX = M.x;
            hog.mLastY = M.y;
          } else {
            hog.mIdle += dt;
          }
        } else {
          hog.mIdle += dt;
        }

        /* the sad goodbye and the cheer start nothing else and react to nothing else */
        if (s === 'pickSad') { pkSadThink(dt); return; }
        if (s === 'pickCheer') { pkCheerThink(dt); return; }

        /* energy & boredom */
        n.energy = clamp(n.energy + dt * (asleep ? 0.045 : MOVE.has(s) ? -0.008 : -0.0025), 0, 1);
        if (REST.has(s) || asleep) n.bored = clamp(n.bored + dt * 0.018, 0, 1);

        const c = centerW();
        const cp = cursor.pos();
        const dm = cp ? Math.hypot(cp.x - c.x, cp.y - c.y) : 1e9;

        /* clear talk target once bubble fades; while talking (except messenger call), stay facing & looking at visitor */
        if (!talking && !inFetch && (hog.talkTarget || hog.talkViewer)) {
          hog.talkTarget = null;
          hog.talkViewer = false;
        }
        if (talking && !inMsg && !NO_LOOK.has(s) && !asleep) {
          if (cp && (!hog.talkTarget || M.lastMove > hog.talkSetAt)) {
            _talkPt.x = cp.x;
            _talkPt.y = cp.y;
            _talkPt.src = 'cursor';
            hog.talkTarget = _talkPt;
            hog.talkViewer = false;
            hog.talkSetAt = now;
          }
          if (hog.talkTarget && !hog.talkViewer) {
            if (Math.abs(hog.talkTarget.x - hog.x) > 10 * SCALE) hog.dir = Math.sign(hog.talkTarget.x - hog.x);
            hog.look = hog.talkTarget;
            hog.lookT = now;
          } else if (!hog.talkTarget) {
            hog.talkViewer = true;
            hog.talkSetAt = now;
          }
        }

        /* track nearby calm cursor with eyes */
        if (!NO_LOOK.has(s) && !GREET_ACTIVE.has(s) && !inMsg && s !== 'forage' && s !== 'count' && s !== 'rainUncurl' && s !== 'rainLook' && !(talking && hog.talkViewer) && cp && dm < 520 * SCALE) {
          hog.look = { x: cp.x, y: cp.y };
          hog.lookT = now;
        } else if (hog.look && !GREET_ACTIVE.has(s) && !inMsg && !talking && s !== 'count' && s !== 'forage' && s !== 'rainUncurl' && s !== 'rainLook' && now - hog.lookT > 1800) {
          hog.look = null;
        }

        /* returning-visitor / messenger sight poll: once well on screen during entrance walk, or while settled in rest */
        if (greet.pending && !cursor.busy() && onScreen(hog.surf) && !hog.msgActive && !hog.fetchActive) {
          if (hog.greetEntering && s !== 'walk') hog.greetEntering = false;
          const canPollWalk = (hog.greetEntering || isMessenger) && s === 'walk' && hog.st > 0.7 && hog.x > 84 && hog.x < innerWidth - 84;
          if (canPollWalk || REST.has(s)) {
            const gt = greet.sight();
            if (gt) { handleSight(gt); return; }
          }
        }

        /* the visitor touches the offered apple with the cursor -> it is theirs */
        if (s === 'giftOffer' && hog.giftApple === 'floor' && hog.st > 0.35 && cp
          && Math.hypot(cp.x - hog.giftAX, cp.y - giftAppleY()) < 15 * SCALE) {
          giftTake(cp.x, cp.y);
          return;
        }

        /* the corner picker: an episode in progress, or the picker just opened and it is calm */
        if (hog.pkOn) {
          if (pkBrain(dt, cp)) return;
        } else if (pkCanStart(s)) {
          pkStart();
          return;
        }

        /* 1. Fast scroll -> ball up and roll along the floor (also cancels any active greeting cleanly) */
        if (s !== 'away' && s !== 'giftAway' && s !== 'roll' && !inMsg && !inFetch && !RAIN_STATES.has(s) && core.scrollSpd > 1100 && hog.coolRoll <= 0) {
          roll();
          return;
        }

        /* 2. Fast cursor movement nearby -> instant defensive ball-up! (threshold rises with fam) */
        /* (while offering, a visitor reaching for the apple gets a little more slack before it startles) */
        if (s !== 'away' && s !== 'giftAway' && s !== 'ball' && s !== 'roll' && !GREET_STATES.has(s) && !inMsg && !inFetch && !RAIN_STATES.has(s) && !pkState && cp && dm < 165 * SCALE
          && M.spd > (s === 'giftOffer' ? startleSpd * 1.35 : startleSpd) && hog.coolBall <= 0) {
          ball();
          return;
        }

        /* 3. Prickly defence: while balled, cursor touching ball bounces off! (never knocks cursor as messenger) */
        if ((s === 'ball' || s === 'roll' || s === 'peek') && !isMessenger && !inMsg && !inFetch && cp && dm < 34 * SCALE && hog.coolPrick <= 0 && !cursor.busy()) {
          prick();
          return;
        }

        /* 4. Mildly brisk nearby cursor (not fast enough to scare) -> grumpy huff */
        if (!asleep && !busy && !balled && !talking && cp && dm < 120 * SCALE && M.spd > huffSpd && M.spd <= startleSpd && hog.coolHuff <= 0) {
          if (Math.abs(cp.x - hog.x) > 8) hog.dir = Math.sign(cp.x - hog.x);
          huff();
          return;
        }

        /* 5. Patient stillness near the hedgehog -> relax spines & shuffle for a nose boop! */
        const nearAndStill = !asleep && !busy && !balled && !talking && cp && dm < 195 * SCALE
          && Math.abs(cp.y - hog.y) < 150 * SCALE && M.spd < 18 && hog.mIdle > 0.4;
        if (nearAndStill) {
          hog.mNearStill += dt;
          if (hog.mNearStill > 3.2 && hog.coolBoop <= 0) {
            hog.mNearStill = 0;
            boop();
            return;
          }
        } else {
          hog.mNearStill = Math.max(0, hog.mNearStill - dt * 1.8);
        }

        /* 6. Long idle -> loosely curled sleep */
        if (!asleep && !busy && !balled && !talking && hog.mIdle > 22 && n.energy < 0.72 && chance(dt * 0.22)) {
          sleep();
          return;
        }

        if (now > hog.checkAt && hog.surf !== PK) {
          hog.checkAt = now + 350;
          watchSurface();
        }

        /* ---------- State Machine ---------- */
        switch (hog.state) {
          case 'away':
            if (hog.st > hog.dur) enter();
            break;

          case 'idle':
            if (hog.st > hog.dur && !talking) next();
            break;

          case 'walk': {
            if (talking && !hog.greetEntering) {
              hog.vx = damp(hog.vx, 0, 12, dt);
              break;
            }
            const F = FLOOR.rect();
            const d = hog.wx - hog.x;
            if (Math.abs(d) < 3) {
              hog.vx = 0;
              next();
              break;
            }
            hog.dir = Math.sign(d);
            const ready = Math.max(0, hog.f * hog.dir) * clamp(1 - hog.ballAmt * 3, 0, 1);
            hog.vx = damp(hog.vx, hog.dir * Math.min(hog.spd, Math.abs(d) * 2.8 + 10) * ready, 6.5, dt);
            hog.x = clamp(hog.x + hog.vx * dt, F.x0 - 65, F.x1 + 65);
            if (Math.sign(hog.wx - hog.x) !== Math.sign(d)) hog.x = hog.wx;
            break;
          }

          case 'sniff':
            hog.sniffPhase += dt * 16;
            if (hog.st > hog.dur && !talking) {
              /* occasionally snags a keepsake (or leaf/apple for strangers & messengers) while foraging beside an element */
              if (!hog.cargo && chance(0.32)) {
                hog.cargo = isFriend ? keepsakeKind() : (chance(0.55) ? 'leaf' : 'apple');
              }
              next();
            }
            break;

          case 'ball': {
            /* a still cursor counts as calm unless it sits right on the ball, so a patient visitor can be booped */
            const calmNow = !cp || (M.spd < 65 && dm > 48 * SCALE);
            if (calmNow) hog.calmT += dt;
            else hog.calmT = Math.max(0, hog.calmT - dt * 2.0);
            if (hog.calmT >= 2.2 && hog.st >= hog.dur) {
              set('peek', 1.3);
            }
            break;
          }

          case 'roll': {
            const F = FLOOR.rect();
            const fr = Math.exp(-2.05 * dt);
            hog.vx *= fr;
            const dx = hog.vx * dt;
            hog.x += dx;
            if (hog.dropped) hog.dropped.x -= dx / SCALE;
            hog.rollAng += dx / (17.0 * SCALE);
            if (hog.x < F.x0 + 22) {
              hog.x = F.x0 + 22;
              hog.vx = Math.abs(hog.vx) * 0.45;
            } else if (hog.x > F.x1 - 22) {
              hog.x = F.x1 - 22;
              hog.vx = -Math.abs(hog.vx) * 0.45;
            }
            if (Math.abs(hog.vx) < 12 * SCALE || hog.st > hog.dur) {
              hog.vx = 0;
              set('peek', 1.25);
            }
            break;
          }

          case 'peek':
            hog.sniffPhase += dt * 14;
            if (hog.st > hog.dur) {
              set('unroll', 0.85);
            }
            break;

          case 'unroll':
            if (hog.st > hog.dur) {
              hog.ballAmt = 0;
              hog.peekAmt = 0;
              hog.rollAng = 0;
              if (hog.coolHuff <= 0 && chance(0.35)) huff();
              else set('idle', rnd(2.0, 3.6));
            }
            break;

          case 'boopApproach': {
            const F = FLOOR.rect();
            if (cp && Math.abs(cp.y - hog.y) < 160 * SCALE) {
              const side = Math.sign(cp.x - hog.x) || hog.dir;
              hog.wx = clamp(cp.x - side * 26 * SCALE, F.x0 + 22, F.x1 - 22);
              hog.look = { x: cp.x, y: cp.y };
              hog.lookT = now;
            }
            const d = hog.wx - hog.x;
            if (Math.abs(d) < 6 * SCALE || hog.st > hog.dur) {
              hog.vx = 0;
              if (cp && Math.abs(cp.x - hog.x) > 4) hog.dir = Math.sign(cp.x - hog.x);
              startBoopTouch();
              break;
            }
            hog.dir = Math.sign(d);
            hog.vx = damp(hog.vx, hog.dir * hog.spd, 7, dt);
            hog.x = clamp(hog.x + hog.vx * dt, F.x0 + 18, F.x1 - 18);
            break;
          }

          case 'boop':
            if (!hog.boopDone && hog.st >= 0.24) {
              hog.boopDone = true;
              hog.boopMarkT = 1.15;
              const np = noseW();
              puff('h', np.x + hog.dir * 4 * SCALE, np.y - 16 * SCALE, 1.35);
            }
            if (hog.st > hog.dur) {
              hog.boopMarkT = 0;
              sniff(hog.dir);
            }
            break;

          case 'count':
            hog.countT += dt;
            if (hog.countT >= 0.78) {
              hog.countT -= 0.78;
              hog.countNum = Math.min(4, hog.countNum + 1);
              hog.countNod = 1;
            }
            if (hog.st > hog.dur) {
              hog.countNum = 0;
              set('idle', rnd(2.0, 3.5));
            }
            break;

          case 'sleep':
            hog.snoreCD -= dt;
            if (hog.snoreCD <= 0) {
              hog.snoreCD = rnd(1.5, 2.2);
              const fs = hog.f >= 0 ? 1 : -1;
              puff('z', hog.x + fs * 16 * SCALE, hog.y - 18 * SCALE, 2.2);
            }
            if (hog.st > hog.dur) {
              clearSleepParticles();
              set('idle', rnd(2.4, 4.2));
            }
            break;

          case 'huff':
            hog.rustlePhase += dt * 36;
            hog.rustleAmt = clamp(1 - hog.st / 0.75, 0, 1);
            if (hog.st > hog.dur) {
              hog.huffT = 0;
              hog.rustleAmt = 0;
              set('idle', rnd(2.2, 3.8));
            }
            break;

          case 'forage': {
            hog.bugT += dt;
            const fs = hog.f >= 0 ? 1 : -1;
            const bx = hog.x + fs * (32 + Math.sin(hog.bugT * 3.4) * 8) * SCALE;
            const by = hog.y - (22 + Math.cos(hog.bugT * 4.8) * 6) * SCALE;
            hog.look = { x: bx, y: by };
            hog.lookT = now;
            if (hog.st > hog.dur) {
              set('sniff', rnd(1.8, 2.8));
            }
            break;
          }

          /* --- Returning-visitor greeting states --- */
          case 'greetWait':
            hog.greetEntering = false;
            if (greet.pending) {
              const gt = greet.sight();
              if (gt) { greet.done(); startGreeting(gt); break; }
            } else {
              decide();
              break;
            }
            if (hog.st > hog.dur) decide();
            break;

          case 'greetCurl':
            if (hog.st > hog.dur) {
              hog.sniffPhase = 0;
              hog.greetSniffs = 0;
              set('greetPeek', hog.greetMode === 'tier1' ? 1.0 : 0.62);
            }
            break;

          case 'greetPeek':
            hog.sniffPhase += dt * (hog.greetMode === 'tier1' ? 11 : 20);
            if (hog.greetMode === 'tier1') {
              /* one cautious sniff halfway through the full-second peek */
              if (hog.greetSniffs < 1 && hog.st >= 0.50) {
                hog.greetSniffs = 1;
                hog.greetSniffWisp = 0.28;
              }
            } else {
              /* two quick recognition sniffs */
              if (hog.greetSniffs < 1 && hog.st >= 0.16) {
                hog.greetSniffs = 1;
                hog.greetSniffWisp = 0.22;
              } else if (hog.greetSniffs < 2 && hog.st >= 0.38) {
                hog.greetSniffs = 2;
                hog.greetSniffWisp = 0.22;
              }
            }
            if (hog.st > hog.dur) {
              hog.sqY = 0.965;
              set('greetSmooth', hog.greetMode === 'tier1' ? 0.65 : 0.55);
            }
            break;

          case 'greetHuff':
            hog.rustlePhase += dt * 42;
            hog.rustleAmt = clamp(1 - hog.st / 0.58, 0, 1);
            if (hog.st > hog.dur) {
              hog.rustleAmt = 0;
              hog.huffT = 0;
              hog.greetHuffText = '';
              set('greetGlare', 0.42);
            }
            break;

          case 'greetGlare':
            if (hog.st > hog.dur) {
              hog.sqY = 0.965;
              set('greetSmooth', 0.52);
            }
            break;

          case 'greetSmooth':
            hog.sniffPhase += dt * (hog.greetMode === 'tier3' ? 20 : 12);
            if (hog.greetMode === 'tier1' && !hog.greetSaid) {
              hog.greetSaid = true;
              rememberTalkTarget(hog.greetTarget, hog.greetViewer);
              sayPose(line());
            }
            if (hog.greetMode === 'tier3' && hog.greetSniffs < 1 && hog.st >= 0.14) {
              hog.greetSniffs = 1;
              hog.greetSniffWisp = 0.20;
            }
            if (hog.st > hog.dur) {
              if (hog.greetMode === 'tier1') {
                afterGreeting();
              } else {
                startGreetWaddle();
              }
            }
            break;

          case 'greetWaddle': {
            const F = FLOOR.rect();
            const d = hog.wx - hog.x;
            if (Math.abs(d) < 5 * SCALE || hog.st > hog.dur) {
              hog.vx = 0;
              startGreetBoop();
              break;
            }
            hog.dir = Math.sign(d);
            hog.vx = damp(hog.vx, hog.dir * hog.spd, 9, dt);
            hog.x = clamp(hog.x + hog.vx * dt, F.x0 + 18, F.x1 - 18);
            if (Math.sign(hog.wx - hog.x) !== Math.sign(d)) {
              hog.x = hog.wx;
              hog.vx = 0;
              startGreetBoop();
            }
            break;
          }

          case 'greetBoop':
            if (!hog.greetBoopDone && hog.st >= 0.14) {
              hog.greetBoopDone = true;
              hog.boopMarkT = 1.15;
              hog.greetSparkleT = 0.65;
              const np = noseW();
              puff('h', np.x + hog.dir * 4 * SCALE, np.y - 16 * SCALE, 1.35);
              if (!hog.greetSaid) {
                hog.greetSaid = true;
                rememberTalkTarget(hog.greetTarget, hog.greetViewer);
                sayPose(line());
              }
            }
            if (hog.greetMode === 'tier3' && !hog.greetHeart2Done && hog.st >= 0.38) {
              hog.greetHeart2Done = true;
              const np = noseW();
              puff('h', np.x - hog.dir * 3 * SCALE, np.y - 22 * SCALE, 1.25);
            }
            if (hog.st > hog.dur) {
              startGreetShow();
            }
            break;

          case 'greetShow':
            if (hog.st > hog.dur) {
              afterGreeting();
            }
            break;

          /* --- Messenger choreography states --- */
          case 'msgSpot':
            hog.sniffPhase += dt * 18;
            if (!hog.msgSniff2 && hog.st >= 0.36) {
              hog.msgSniff2 = true;
              hog.greetSniffWisp = 0.24;
            }
            if (hog.st > hog.dur) {
              hog.dir = hog.msgExitDir;
              hog.look = null;
              set('msgTurn', 0.24);
            }
            break;

          case 'msgTurn':
            hog.dir = hog.msgExitDir;
            if (hog.st > hog.dur) {
              hog.sniffPhase = 0;
              hog.greetSniffWisp = 0.28;
              hog.sqY = 1.05;
              const total = sayPose('call');
              const readDur = total > 0 ? Math.max(2.4, total - 1.7) : 3.2;
              set('msgCall', readDur);
            }
            break;

          case 'msgCall':
            hog.dir = hog.msgExitDir;
            if (hog.st < 0.85) hog.sniffPhase += dt * 18;
            if (hog.st > hog.dur) {
              startMessengerLeave();
            }
            break;

          case 'msgLeave': {
            hog.dir = hog.msgExitDir;
            hog.vx = damp(hog.vx, hog.msgExitDir * hog.spd, 9, dt);
            hog.x += hog.vx * dt;
            const reachedRoll = hog.msgSide === 'left' ? hog.x <= hog.msgRollX : hog.x >= hog.msgRollX;
            if ((reachedRoll && hog.st >= 0.18) || hog.st > hog.dur) {
              startMessengerRoll();
            }
            break;
          }

          case 'msgRoll': {
            hog.dir = hog.msgExitDir;
            hog.vx = damp(hog.vx, hog.msgExitDir * 305 * SCALE, 6, dt);
            const dx = hog.vx * dt;
            hog.x += dx;
            hog.rollAng += dx / (17.0 * SCALE);
            const off = hog.msgSide === 'left' ? hog.x < -64 * SCALE : hog.x > innerWidth + 64 * SCALE;
            if (off || hog.st > hog.dur) {
              finishMessengerHandoff();
            }
            break;
          }

          /* --- Fetched arrival states --- */
          case 'fetchRoll': {
            const F = FLOOR.rect();
            const rem = (hog.wx - hog.x) * hog.rollDir;
            const wantSpd = rem > 120 * SCALE ? 275 * SCALE : clamp(rem * 2.1 + 26 * SCALE, 26 * SCALE, 275 * SCALE);
            hog.vx = damp(hog.vx, hog.rollDir * wantSpd, 8, dt);
            const dx = hog.vx * dt;
            hog.x += dx;
            hog.rollAng += dx / (17.0 * SCALE);
            if (greet.pending && !greet.since && hog.x > 40 && hog.x < innerWidth - 40) {
              greet.sight();
            }
            if (rem <= 6 * SCALE || hog.st >= hog.dur) {
              hog.x = clamp(hog.x, F.x0 + 24, F.x1 - 24);
              hog.vx = 0;
              hog.sqY = 0.94;
              if (cp && Math.abs(cp.x - hog.x) > 10 * SCALE) hog.dir = Math.sign(cp.x - hog.x);
              set('fetchUncurl', 0.48);
            }
            break;
          }

          case 'fetchUncurl':
            if (cp && Math.abs(cp.x - hog.x) > 10 * SCALE) hog.dir = Math.sign(cp.x - hog.x);
            if (greet.pending && !greet.since) greet.sight();
            if (hog.st > hog.dur) {
              hog.ballAmt = 0;
              hog.peekAmt = 0;
              hog.rollAng = 0;
              const gt = greet.pending ? greet.sight() : null;
              if (gt) {
                hog.fetchActive = false;
                hog.fetchForceGreet = false;
                greet.done();
                if (memory.returning) startGreeting(gt);
                else startFetchHello(gt);
              } else if (greet.pending) {
                set('fetchWait', 2.2);
              } else if (hog.fetchForceGreet) {
                const fb = cp ? { x: cp.x, y: cp.y, src: 'cursor' } : { x: hog.x, y: Math.max(core.headerB + 40, hog.y - 160 * SCALE), src: 'viewer' };
                hog.fetchActive = false;
                hog.fetchForceGreet = false;
                if (memory.returning) startGreeting(fb);
                else startFetchHello(fb);
              } else {
                hog.fetchActive = false;
                set('idle', rnd(2.0, 3.2));
              }
            }
            break;

          case 'fetchWait':
            if (cp && Math.abs(cp.x - hog.x) > 10 * SCALE) hog.dir = Math.sign(cp.x - hog.x);
            if (greet.pending) {
              const gt = greet.sight();
              if (gt) {
                hog.fetchActive = false;
                hog.fetchForceGreet = false;
                greet.done();
                if (memory.returning) startGreeting(gt);
                else startFetchHello(gt);
                break;
              }
            }
            if (hog.st > hog.dur) {
              hog.fetchActive = false;
              hog.fetchForceGreet = false;
              if (greet.pending) {
                greet.done();
                const fb = cp ? { x: cp.x, y: cp.y, src: 'cursor' } : { x: hog.x, y: Math.max(core.headerB + 40, hog.y - 160 * SCALE), src: 'viewer' };
                if (memory.returning) startGreeting(fb);
                else startFetchHello(fb);
              } else {
                decide();
              }
            }
            break;

          case 'fetchHello':
            hog.sniffPhase += dt * 24;
            if (hog.st >= 0.45 && hog.st - dt < 0.45) {
              hog.greetSniffWisp = 0.24;
            }
            if (hog.st > hog.dur) {
              set('idle', rnd(2.2, 3.6));
            }
            break;

          /* --- Shy arrival gift states --- */
          case 'giftNotice':
            /* stops and notices the visitor (cursor, or screen centre) */
            giftAim(cp);
            hog.look = _giftLook;
            hog.lookT = now;
            if (!hog.giftViewer && Math.abs(_giftLook.x - hog.x) > 14 * SCALE) hog.dir = Math.sign(_giftLook.x - hog.x);
            if (!hog.giftSniff && hog.st >= 0.3) {
              hog.giftSniff = true;
              hog.greetSniffWisp = 0.22;
            }
            if (hog.st > hog.dur) {
              hog.sqY = 0.96;
              set('giftBlush', 1.35);
            }
            break;

          case 'giftBlush':
            /* both cheeks go pink, head dips: shy */
            giftAim(cp);
            if (hog.st > hog.dur) {
              hog.dir = hog.giftSide;
              hog.look = null;
              set('giftExit', 6.0);
              hog.spd = 96 * SCALE;
            }
            break;

          case 'giftExit': {
            /* bashful quick shuffle back out the side it came from */
            hog.dir = hog.giftSide;
            hog.vx = damp(hog.vx, hog.giftSide * hog.spd, 9, dt);
            hog.x += hog.vx * dt;
            const out = hog.giftSide < 0 ? hog.x < -58 * SCALE : hog.x > innerWidth + 58 * SCALE;
            if (out || hog.st > hog.dur) {
              hog.vx = 0;
              hog.x = hog.giftSide < 0 ? -60 * SCALE : innerWidth + 60 * SCALE;
              set('giftAway', rnd(1.0, 2.0));
            }
            break;
          }

          case 'giftAway':
            /* off-screen for a moment, fetching something */
            if (hog.st > hog.dur) {
              hog.giftApple = 'carry';
              hog.dir = hog.f = hog.yaw = -hog.giftSide;
              set('giftReturn', 14);
              hog.spd = 68 * SCALE;
            }
            break;

          case 'giftReturn': {
            /* back in, apple held in front of the nose, stopping a comfortable step short of the visitor */
            const rd = -hog.giftSide;
            hog.dir = rd;
            const F = FLOOR.rect();
            const rem = (giftStopX(cp, rd) - hog.x) * rd;
            const inside = hog.x > F.x0 + 20 && hog.x < F.x1 - 20;
            if ((rem <= 4 * SCALE && inside) || hog.st > hog.dur) {
              startGiftOffer(cp);
              break;
            }
            hog.vx = damp(hog.vx, rd * Math.min(hog.spd, Math.max(0, rem) * 2.6 + 12 * SCALE), 7, dt);
            hog.x += hog.vx * dt;
            break;
          }

          case 'giftOffer': {
            /* down at the apple, up at the visitor, down at the apple again: "here, take it" */
            hog.dir = hog.giftFace;
            const t = hog.st;
            hog.giftGaze = (t < 1.3 || (t >= 2.4 && t < 3.2) || (t >= 3.2 && (t - 3.2) % 2.4 > 1.85)) ? 1 : 0;
            giftAim(cp);
            if (!hog.giftSaid && t >= 1.35) {
              hog.giftSaid = true;
              sayPose('gift', { text: 'for you', hold: 3.0 });
            }
            /* the visitor left the window, no one to give it to: only once they were here with the mouse during the offer and it went away again
               (a visitor who has not moved the mouse yet still gets the whole offer) */
            if (cp) { hog.giftGoneT = 0; hog.giftSeen = true; }
            else if (PC.fine && hog.giftSeen) hog.giftGoneT += dt;
            if (t > hog.dur || hog.giftGoneT > 2.2) startGiftStow();
            break;
          }

          case 'giftStow':
            /* ignored: up onto its own spines it goes, as its keepsake */
            hog.dir = hog.giftFace;
            if (hog.st > 0.3) hog.giftGaze = 0;
            if (hog.st > hog.dur) {
              hog.cargo = 'apple';
              finishGift();
              set('idle', rnd(1.8, 3.0));
            }
            break;

          case 'giftThanks': {
            /* taken: apple floats to the visitor with a heart, spines relax, a tiny hop */
            hog.dir = hog.giftFace;
            giftAim(cp);
            if (!hog.giftHeart && hog.st >= 0.48) {
              hog.giftHeart = true;
              puff('h', hog.giftFX1, hog.giftFY1 - 6 * SCALE, 1.3);
            }
            const hu = (hog.st - 0.18) / 0.3;
            if (hu > 0 && hu < 1) {
              if (hog.air === 0) hog.sqY = 1.05;
              hog.air = Math.sin(Math.PI * hu) * 6 * SCALE;
            } else {
              hog.air = 0;
            }
            if (hog.st > hog.dur) {
              finishGift();
              set('idle', rnd(2.0, 3.2));
            }
            break;
          }

          /* --- The corner pet picker --- */
          case 'pickGo': {
            /* shuffling over at its own pace (on the floor, or along the top of the buttons) */
            const d = hog.pkTX - hog.x;
            if (Math.abs(d) < 3) {
              hog.vx = 0;
              hog.x = hog.pkTX;
              pkArrive();
              break;
            }
            hog.dir = Math.sign(d);
            const ready = Math.max(0, hog.f * hog.dir) * clamp(1 - hog.ballAmt * 3, 0, 1);
            hog.vx = damp(hog.vx, hog.dir * Math.min(hog.spd, Math.abs(d) * 2.8 + 10) * ready, 6.5, dt);
            hog.x += hog.vx * dt;
            if (Math.sign(hog.pkTX - hog.x) !== Math.sign(d)) hog.x = hog.pkTX;
            break;
          }

          case 'pickRoll': {
            /* a quick roll as a ball: across the floor from far off, or along the button faces to a rival */
            const d = hog.pkTX - hog.x;
            if (Math.abs(d) < 4 * SCALE) {
              hog.vx = 0;
              hog.x = hog.pkTX;
              pkArrive();
              break;
            }
            hog.rollDir = Math.sign(d);
            hog.dir = hog.rollDir;
            const top = (hog.pkLevel === 'floor' ? 360 : 230) * SCALE;
            hog.vx = damp(hog.vx, hog.rollDir * clamp(Math.abs(d) * 3.2 + 30 * SCALE, 30 * SCALE, top), 8, dt);
            const dx = hog.vx * dt;
            hog.x += dx;
            hog.rollAng += dx / (17.0 * SCALE);
            if (Math.sign(hog.pkTX - hog.x) !== Math.sign(d)) {
              hog.x = hog.pkTX;
              hog.vx = 0;
              pkArrive();
            }
            break;
          }

          case 'pickHop': {
            /* curls up, then bounces as a ball along an arc onto the level (the lower end's surface carries it) */
            if (hog.st < hog.pkWind) {
              hog.vx = 0;
              break;
            }
            const lv = hog.pkHL;
            const fy = innerHeight - 4;
            let x1 = hog.pkHX1;
            if (hog.pkHBtn && lv !== 'floor' && _pkB[hog.pkHBtn].ok) x1 = clamp(pkCX(hog.pkHBtn), _pkRow.l + 12, _pkRow.r - 12);
            const y1 = pkLevelY(lv);
            if (!hog.pkHT) {
              const up = hog.pkHY0 - y1;
              const ax = Math.abs(x1 - hog.pkHX0);
              hog.pkHT = clamp(0.34 + Math.hypot(ax, up) / 950, 0.36, 0.78);
              hog.pkHA = up > 0 ? up * 0.3 + 22 * SCALE + ax * 0.05 : 12 * SCALE + ax * 0.07;
              hog.pkHU = 0;
              hog.sqY = 1.07;
            }
            hog.pkHU = Math.min(1, hog.pkHU + dt / hog.pkHT);
            const u = hog.pkHU;
            const y = lerp(hog.pkHY0, y1, u) - hog.pkHA * 4 * u * (1 - u);
            const px = hog.x;
            hog.x = lerp(hog.pkHX0, x1, u);
            hog.rollAng += (hog.x - px) / (17.0 * SCALE) + hog.rollDir * dt * 4;
            const base = Math.max(hog.pkHY0, y1);
            if (base >= fy - 0.5) {
              hog.surf = FLOOR;
            } else {
              hog.surf = PK;
              _pkSurf.y = base;
            }
            hog.air = Math.max(0, base - y);
            if (u >= 1) pkLand(lv);
            break;
          }

          case 'pickSit':
            /* on top of its own button (or under it), watching the visitor; nods when the mouse is on it */
            hog.pkNodCD -= dt;
            if (cp && Math.abs(cp.x - hog.x) > 14 * SCALE) hog.dir = Math.sign(cp.x - hog.x);
            if (hog.pkNodCD <= 0 && (hog.pkWantNod || (hog.pkHov === MINE && hog.pkHovT >= 0.12))) pkNod();
            break;

          case 'pickNod': {
            /* a tiny hop at the start, the nods themselves are in animate */
            const hu = (hog.st - 0.04) / 0.28;
            hog.air = hu > 0 && hu < 1 ? Math.sin(Math.PI * hu) * 5 * SCALE : 0;
            if (hog.st > hog.dur) {
              hog.air = 0;
              hog.pkNodCD = 1.0;
              set('pickSit', 0);
            }
            break;
          }

          case 'pickBlock': {
            /* a prickly ball on the rival's button: a tight bristling moment, then the face peeks out toward the
               mouse and stays out, shaking "no" at it every ~1.75 s; after a caught click it curls up briefly */
            const t = hog.st;
            const t0 = hog.pkCycle === 0 ? 0.7 : 0.6;
            hog.rustlePhase += dt * 36;
            hog.rustleAmt = Math.max(0, hog.rustleAmt - dt * 1.3);
            hog.pkShake = 0;
            /* the face turns to the mouse's side (with a little slack so it does not flicker) and tips up or down to it */
            if (cp) {
              const ddx = cp.x - hog.x;
              if (Math.abs(ddx) > 10 * SCALE) hog.pkFace = Math.sign(ddx);
              const by = hog.y - 17.6 * SCALE;
              hog.pkAimT = clamp(Math.atan2(cp.y - by, Math.max(Math.abs(ddx), 14 * SCALE)), -0.8, 0.6);
            } else {
              hog.pkAimT = 0;
            }
            hog.pkAim = damp(hog.pkAim, hog.pkAimT, 10, dt);
            hog.dir = hog.pkFace;
            if (t < t0) {
              hog.pkPeek = 0;
              hog.pkWob = Math.sin(t * 34) * 0.035;
            } else {
              const u = (t - t0) % 1.75;
              hog.pkPeek = 1;
              hog.pkWob = 0;
              if (u < 0.55) {
                hog.sniffPhase += dt * 12;
              } else if (u < 1.35) {
                const v = u - 0.55;
                hog.pkShake = Math.sin(v * 17) * clamp(v / 0.12, 0, 1) * clamp((0.8 - v) / 0.12, 0, 1);
                hog.pkWob = hog.pkShake * 0.09;
                if (!hog.pkSaidNo && v > 0.08) {
                  hog.pkSaidNo = true;
                  /* said once per stint, and not again within 4 s when the mouse hops between rivals */
                  if (hog.now - hog.pkNoAt > 4000) {
                    hog.pkNoAt = hog.now;
                    pkWord('no, no', 1.5);
                  }
                }
              }
            }
            break;
          }

          /* --- Letter-rain ducking states --- */
          case 'rainCurl':
            if (hog.rainStartle) {
              const u = clamp(hog.st / Math.max(0.05, hog.dur), 0, 1);
              hog.air = Math.sin(Math.PI * u) * 11 * SCALE;
            }
            if (hog.st >= hog.dur) {
              hog.air = 0;
              hog.rainStartle = false;
              startRainRoll(hog.rainAway);
            }
            break;

          case 'rainRoll': {
            const r = (hog.surf && hog.surf.rect()) || FLOOR.rect();
            const mid = (r.x0 + r.x1) * 0.5;
            const minX = Math.min(r.x0 + 22, mid);
            const maxX = Math.max(r.x1 - 22, mid);
            const rem = (hog.wx - hog.x) * hog.rollDir;
            const wantSpd = rem > 65 * SCALE ? 310 * SCALE : clamp(rem * 3.8 + 40 * SCALE, 40 * SCALE, 310 * SCALE);
            hog.vx = damp(hog.vx, hog.rollDir * wantSpd, 10, dt);
            const dx = hog.vx * dt;
            hog.x += dx;
            if (hog.dropped) hog.dropped.x -= dx / SCALE;
            hog.rollAng += dx / (17.0 * SCALE);
            const hitEdge = (hog.rollDir < 0 && hog.x <= minX) || (hog.rollDir > 0 && hog.x >= maxX);
            if (hitEdge || rem <= 5 * SCALE || hog.st >= hog.dur) {
              hog.x = clamp(hog.x, minX, maxX);
              hog.vx = 0;
              hog.sqY = 0.94;
              hog.rainWaryT = 3.0;
              if (Math.abs(hog.rainX - hog.x) > 12 * SCALE) hog.dir = Math.sign(hog.rainX - hog.x);
              _rainLookPt.x = hog.rainX;
              _rainLookPt.y = Math.max(core.headerB + 10, hog.y - 260 * SCALE);
              hog.look = _rainLookPt;
              hog.lookT = now;
              set('rainUncurl', 0.36);
            }
            break;
          }

          case 'rainUncurl':
            _rainLookPt.x = hog.rainX;
            _rainLookPt.y = Math.max(core.headerB + 10, hog.y - 260 * SCALE);
            hog.look = _rainLookPt;
            hog.lookT = now;
            if (hog.st > hog.dur) {
              hog.ballAmt = 0;
              hog.peekAmt = 0;
              hog.rollAng = 0;
              hog.sniffPhase = 0;
              hog.greetSniffWisp = 0.28;
              hog.rainSniff2 = false;
              set('rainLook', 0.65);
            }
            break;

          case 'rainLook':
            hog.sniffPhase += dt * 18;
            if (!hog.rainSniff2 && hog.st >= 0.30) {
              hog.rainSniff2 = true;
              hog.greetSniffWisp = 0.24;
            }
            _rainLookPt.x = hog.rainX;
            _rainLookPt.y = Math.max(core.headerB + 10, hog.y - 260 * SCALE);
            hog.look = _rainLookPt;
            hog.lookT = now;
            if (hog.st > hog.dur) {
              hog.rainWaryT = 3.0;
              hog.look = null;
              set('idle', rnd(1.8, 3.0));
            }
            break;
        }
      }

      /* ---------- Animation ---------- */
      function animate(dt, now) {
        hog.now = now;
        const s = hog.state;
        const asleep = SLEEP.has(s);

        /* breathing */
        hog.br = (hog.br + dt * (asleep ? 1.85 : 3.2)) % (TAU * 100);

        /* fast-pattering walk phase, eager waddle rock & subtle body bob */
        const speed = Math.abs(hog.vx);
        if ((s === 'msgLeave' || s === 'giftExit') && speed > 4) {
          hog.walk = (hog.walk + dt * (16.0 + speed * 0.16)) % (TAU * 100);
          hog.bob = damp(hog.bob, Math.abs(Math.sin(hog.walk)) * -1.25, 16, dt);
          hog.waddleRock = damp(hog.waddleRock, Math.sin(hog.walk * 0.5) * 0.105, 14, dt);
        } else if (s === 'greetWaddle' && speed > 4) {
          hog.walk = (hog.walk + dt * (13.0 + speed * 0.18)) % (TAU * 100);
          hog.bob = damp(hog.bob, Math.abs(Math.sin(hog.walk)) * -1.15, 16, dt);
          const rockAmp = hog.greetMode === 'tier3' ? 0.095 : 0.082;
          hog.waddleRock = damp(hog.waddleRock, Math.sin(hog.walk * 0.5) * rockAmp, 14, dt);
        } else if (s === 'greetShow') {
          hog.walk = (hog.walk + dt * 15.0) % (TAU * 100);
          hog.bob = damp(hog.bob, Math.abs(Math.sin(hog.walk)) * -0.65, 14, dt);
          hog.waddleRock = damp(hog.waddleRock, Math.sin(hog.st * 13.0) * 0.062, 14, dt);
        } else if (s === 'fetchHello') {
          hog.bob = damp(hog.bob, Math.abs(Math.sin(hog.st * 14.0)) * -0.55, 14, dt);
          hog.waddleRock = damp(hog.waddleRock, Math.sin(hog.st * 14.0) * 0.055, 14, dt);
        } else if (MOVE.has(s) && speed > 4) {
          hog.walk = (hog.walk + dt * (7.5 + speed * 0.14)) % (TAU * 100);
          hog.bob = damp(hog.bob, Math.abs(Math.sin(hog.walk)) * -0.9, 14, dt);
          hog.waddleRock = damp(hog.waddleRock, 0, 12, dt);
        } else {
          hog.bob = damp(hog.bob, 0, 10, dt);
          hog.waddleRock = damp(hog.waddleRock, 0, 12, dt);
        }

        /* posture targets */
        const flinchAmt = clamp(hog.rainFlinchT / 0.14, 0, 1);
        const ballT = (s === 'ball' || s === 'roll' || s === 'msgRoll' || s === 'fetchRoll' || s === 'rainCurl' || s === 'rainRoll'
          || s === 'pickRoll' || s === 'pickHop' || s === 'pickBlock') ? 1
          : s === 'peek' ? 0.85
          : s === 'greetCurl' ? 0.68
          : s === 'greetPeek' ? 0.64
          : 0;
        const ballK = (s === 'rainCurl' || s === 'rainRoll') ? 30
          : (s === 'ball' || s === 'roll' || s === 'msgRoll' || s === 'fetchRoll' || s === 'pickRoll' || s === 'pickHop' || s === 'pickBlock') ? 26
          : s === 'greetCurl' ? 16
          : s === 'rainUncurl' ? 12
          : s === 'fetchUncurl' ? 10.5
          : s === 'greetSmooth' ? 9.5
          : s === 'unroll' ? 5.2
          : 8.5;
        hog.ballAmt = damp(hog.ballAmt, ballT, ballK, dt);

        const peekT = s === 'peek' ? ease(clamp(hog.st / 0.42, 0, 1))
          : s === 'greetPeek' ? ease(clamp(hog.st / (hog.greetMode === 'tier1' ? 0.34 : 0.22), 0, 1))
          : s === 'pickBlock' ? hog.pkPeek
          : 0;
        hog.peekAmt = damp(hog.peekAmt, peekT, (s === 'peek' || s === 'greetPeek' || s === 'pickBlock') ? 11 : 18, dt);

        const sleepT = asleep ? 1 : 0;
        hog.sleepAmt = damp(hog.sleepAmt, sleepT, asleep ? 5.5 : 10, dt);

        /* spines relax flat & smooth during patience stillness, boop, sleep, or greeting recognition */
        const stillRelax = clamp((hog.mNearStill - 0.8) / 2.2, 0, 0.72);
        const devotedWalk = isFriend && hog.greetEntering && memory.longing !== 'long' && memory.tier >= 3;
        const relaxT = (s === 'boopApproach' || s === 'boop' || s === 'greetWaddle' || s === 'greetBoop' || s === 'giftThanks' || s === 'pickCheer') ? 1
          : s === 'pickSad' ? 0.6
          : s === 'pickNod' ? 0.55
          : s === 'pickSit' ? 0.3
          : s === 'giftOffer' ? 0.62
          : s === 'giftStow' ? 0.55
          : s === 'giftReturn' ? 0.45
          : s === 'giftBlush' ? 0.30
          : s === 'greetSmooth' ? (hog.greetMode === 'tier1' ? 0.50 : 1)
          : (s === 'greetShow' || s === 'fetchUncurl' || s === 'fetchWait' || s === 'fetchHello') ? 0.88
          : (s === 'greetWait' && isFriend && memory.longing !== 'long' && memory.tier >= 3) || devotedWalk ? 0.92
          : asleep ? 0.88
          : s === 'count' ? 0.40
          : s === 'msgSpot' ? 0.35
          : (s === 'msgTurn' || s === 'msgCall' || s === 'msgLeave') ? 0.20
          : (s === 'ball' || s === 'roll' || s === 'msgRoll' || s === 'fetchRoll' || s === 'huff' || s === 'greetCurl' || s === 'greetPeek' || s === 'greetHuff' || s === 'greetGlare' || RAIN_STATES.has(s)
            || s === 'pickRoll' || s === 'pickHop' || s === 'pickBlock') ? 0
          : stillRelax;
        hog.relaxAmt = damp(hog.relaxAmt, relaxT, s === 'greetSmooth' ? 7.2 : 5.5, dt);

        const baseBristleT = (s === 'ball' || s === 'roll' || s === 'greetHuff' || s === 'rainCurl' || s === 'rainRoll') ? 1
          : s === 'msgRoll' ? 0.90
          : (s === 'huff' || s === 'greetGlare') ? 0.85
          : s === 'fetchRoll' ? 0.65
          : s === 'greetCurl' ? (hog.greetMode === 'tier1' ? 0.80 : 0.88)
          : (s === 'peek' || s === 'greetPeek') ? 0.52
          : s === 'rainUncurl' ? 0.48
          : s === 'rainLook' ? 0.32
          : s === 'msgCall' ? 0.28
          : s === 'giftNotice' ? 0.30
          : s === 'pickBlock' ? (hog.pkPeek > 0.5 ? 0.72 : 1)
          : s === 'pickRoll' ? 0.8
          : s === 'pickHop' ? 0.6
          : (hog.rainWaryT > 0 && !asleep) ? 0.18
          : 0;
        const bristleT = flinchAmt > 0 ? Math.max(baseBristleT, 0.78 * flinchAmt) : baseBristleT;
        hog.bristleAmt = damp(hog.bristleAmt, bristleT, flinchAmt > 0 ? 22 : s === 'greetSmooth' ? 11 : 12, dt);

        /* shy cheek blush: fades in over ~0.5 s, lingers faintly while offering, slowly fades after */
        const blushT = (s === 'giftBlush' || s === 'giftExit') ? 1
          : s === 'giftAway' ? 0.8
          : s === 'giftReturn' ? 0.6
          : s === 'giftThanks' ? 0.55
          : (s === 'giftOffer' || s === 'giftStow') ? 0.4
          : s === 'pickCheer' ? 1
          : s === 'pickNod' ? 0.9
          : (s === 'pickSit' && hog.pkNods > 0) ? 0.35
          : 0;
        hog.blush = blushT > hog.blush ? Math.min(blushT, hog.blush + dt * 2.0) : Math.max(blushT, hog.blush - dt * 0.7);

        /* gently normalize roll angle back to 0 when unrolling */
        if (s === 'pickBlock') {
          /* the bristling shiver and the "no, no" wobble of the ball on the rival's button */
          let a = ((hog.rollAng + Math.PI) % TAU + TAU) % TAU - Math.PI;
          hog.rollAng = damp(a, hog.pkWob, 20, dt);
        } else if (s !== 'roll' && s !== 'msgRoll' && s !== 'fetchRoll' && s !== 'rainRoll' && s !== 'pickRoll' && s !== 'pickHop') {
          let a = ((hog.rollAng + Math.PI) % TAU + TAU) % TAU - Math.PI;
          hog.rollAng = damp(a, 0, s === 'rainUncurl' ? 9 : s === 'peek' || s === 'unroll' || s === 'fetchUncurl' ? 6.5 : 10, dt);
        }

        /* tiny capped volume-preserving pulse recovery */
        hog.sqY = damp(hog.sqY, 1, 14, dt);

        /* facing & 2.5D head yaw */
        const inMsgExit = s === 'msgTurn' || s === 'msgCall' || s === 'msgLeave' || s === 'msgRoll';
        /* the gift states turn the body and head themselves, talking or not */
        const talkingLook = core.talking && !MSG_STATES.has(s) && !NO_LOOK.has(s) && !GIFT_FACE.has(s) && !asleep;
        const viewerFace = (hog.greetViewer && (s === 'greetBoop' || s === 'greetShow' || (s === 'greetSmooth' && hog.greetMode === 'tier1')))
          || (s === 'msgSpot' && hog.msgViewer)
          || ((talkingLook || s === 'fetchHello') && hog.talkViewer)
          || s === 'giftBlush'
          || (hog.giftViewer && hog.giftGaze === 0 && (s === 'giftOffer' || s === 'giftThanks'))
          || s === 'pickNod' || s === 'pickCheer';
        const fTarget = inMsgExit ? hog.msgExitDir : viewerFace ? hog.dir * 0.34 : hog.dir;
        const fRate = (s === 'msgTurn' || s === 'msgCall') ? 14 : (MOVE.has(s) || GREET_ACTIVE.has(s) || GIFT_FACE.has(s) || talkingLook || s === 'msgSpot' || s === 'fetchHello' || PICK_ALL.has(s)) ? 8.5 : 5.2;
        hog.f = damp(hog.f, fTarget, fRate, dt);
        let yawT = hog.dir;
        let pitchT = 0;
        if (inMsgExit) {
          yawT = hog.msgExitDir;
          pitchT = s === 'msgCall' ? -0.14 : 0;
        } else if (s === 'msgSpot') {
          if (hog.msgViewer) {
            yawT = 0;
            pitchT = -0.16;
          } else if (hog.msgTarget) {
            const c = centerW();
            const dx = hog.msgTarget.x - c.x;
            const dy = hog.msgTarget.y - c.y;
            yawT = clamp(dx / 85, -1, 1);
            pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 90)), -0.42, 0.36);
          }
        } else if (GIFT_FACE.has(s)) {
          if (hog.giftGaze > 0) {
            /* down at the apple in front of its nose */
            yawT = hog.dir * 0.9;
            pitchT = 0.36;
          } else if (s === 'giftBlush') {
            /* half turned to the visitor, eyes low */
            yawT = hog.dir * 0.3;
            pitchT = 0.24;
          } else if (hog.giftViewer && s !== 'giftNotice') {
            yawT = 0;
            pitchT = -0.16;
          } else {
            const c = centerW();
            const dx = _giftLook.x - c.x;
            const dy = _giftLook.y - c.y;
            yawT = clamp(dx / 85, -1, 1);
            pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 90)), -0.42, 0.36);
          }
        } else if (s === 'pickNod' && hog.look) {
          /* "yes, me", nodding at the mouse */
          const c = centerW();
          const dx = hog.look.x - c.x;
          const dy = hog.look.y - c.y;
          yawT = clamp(dx / 85, -1, 1);
          pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 90)), -0.42, 0.36);
        } else if (s === 'pickNod' || s === 'pickCheer') {
          /* turned out to the visitor: "yes, me" */
          yawT = hog.dir * 0.25;
          pitchT = -0.14;
        } else if (s === 'pickSad') {
          /* eyes on the floor, and one look back over the shoulder on the way out */
          const back = hog.st > hog.pkSadLook && hog.st < hog.pkSadLook + 0.55;
          yawT = back ? -hog.dir * 0.55 : hog.dir;
          pitchT = back ? -0.12 : 0.3;
        } else if (GREET_ACTIVE.has(s)) {
          if (s === 'greetShow') {
            if (hog.greetViewer) {
              yawT = 0;
              pitchT = -0.14;
            } else if (hog.greetTarget) {
              const c = centerW();
              const dx = hog.greetTarget.x - c.x;
              const dy = hog.greetTarget.y - c.y;
              yawT = clamp(dx / 85, -1, 1);
              pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 90)), -0.42, 0.36);
            } else {
              yawT = hog.dir * 0.82;
              pitchT = -0.06;
            }
          } else if (s === 'greetGlare') {
            /* deadpan 3/4 sideways glare at the visitor */
            yawT = hog.dir * 0.30;
            pitchT = -0.06;
          } else if (s === 'greetHuff') {
            yawT = hog.greetViewer ? hog.dir * 0.28 : hog.dir * 0.85;
            pitchT = -0.08;
          } else if (hog.greetViewer && (s === 'greetSmooth' || s === 'greetBoop')) {
            yawT = 0;
            pitchT = -0.18;
          } else if (hog.greetTarget && !hog.greetViewer && !NO_LOOK.has(s)) {
            const c = centerW();
            const dx = hog.greetTarget.x - c.x;
            const dy = hog.greetTarget.y - c.y;
            yawT = clamp(dx / 85, -1, 1);
            pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 90)), -0.42, 0.36);
          }
        } else if ((talkingLook || s === 'fetchHello') && hog.talkViewer) {
          yawT = 0;
          pitchT = -0.18;
        } else if (hog.look && !NO_LOOK.has(s)) {
          const c = centerW();
          const dx = hog.look.x - c.x;
          const dy = hog.look.y - c.y;
          yawT = clamp(dx / 85, -1, 1);
          pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 90)), s === 'rainLook' ? -0.68 : -0.42, 0.36);
        }
        const yawRate = (s === 'msgTurn' || s === 'msgCall') ? 14 : (GREET_ACTIVE.has(s) || GIFT_FACE.has(s) || talkingLook || s === 'msgSpot' || s === 'fetchHello' || s === 'rainLook' || PICK_ALL.has(s)) ? 8.5 : 6.5;
        hog.yaw = damp(hog.yaw, yawT, yawRate, dt);
        hog.pitchY = damp(hog.pitchY, Math.sin(pitchT) * (s === 'rainLook' ? 3.2 : 2.0), s === 'rainLook' ? 11 : 6.5, dt);

        /* head dip & nod (nose low during sniff-walk / sniff, lifted up eagerly during greeting waddle/boop or wary sky peek) */
        hog.countNod = damp(hog.countNod, 0, 8.5, dt);
        let dipT = s === 'sniff' ? 2.1
          : s === 'walk' ? 1.5
          : s === 'msgLeave' ? 0.9
          : s === 'msgSpot' ? 0.7
          : s === 'msgCall' ? -1.4
          : s === 'fetchHello' ? -1.2
          : s === 'rainLook' ? -2.4
          : s === 'rainUncurl' ? -0.9
          : s === 'boop' ? 0.4
          : s === 'greetWaddle' ? -1.35
          : s === 'greetBoop' ? -1.65
          : s === 'greetSmooth' && hog.greetMode !== 'tier1' ? -0.85
          : s === 'greetShow' ? -0.45
          : s === 'forage' ? -1.1
          : s === 'giftNotice' ? -0.5
          : s === 'giftBlush' ? 1.9
          : s === 'giftExit' ? 1.1
          : s === 'giftReturn' ? 0.5
          : s === 'giftOffer' ? (hog.giftGaze > 0 ? 2.3 : -0.9)
          : s === 'giftStow' ? (hog.giftGaze > 0 ? 1.6 : -0.4)
          : s === 'giftThanks' ? -1.3
          /* "yes, me": quick nods once the little hop is done */
          : s === 'pickNod' ? (hog.st > 0.12 ? 0.5 + Math.sin((hog.st - 0.12) * 12) * 1.8 : -0.6)
          : s === 'pickSad' ? 2.7
          : s === 'pickCheer' ? -1.3
          : s === 'pickGo' ? 1.0
          : 0;
        if (flinchAmt > 0) dipT = lerp(dipT, 3.4, flinchAmt);
        hog.headDip = damp(hog.headDip, dipT, flinchAmt > 0 ? 28 : s === 'pickNod' ? 26 : 9.5, dt);

        let tiltT = s === 'sniff' ? 0.16 + Math.sin(hog.sniffPhase) * 0.035
          : s === 'walk' ? 0.11
          : s === 'msgLeave' ? 0.12
          : s === 'msgSpot' ? 0.08 + Math.sin(hog.sniffPhase) * 0.04
          : s === 'msgCall' ? -0.18 + (hog.st < 0.85 ? Math.sin(hog.sniffPhase) * 0.05 : 0)
          : s === 'fetchHello' ? -0.14 + Math.sin(hog.sniffPhase) * 0.05
          : s === 'rainLook' ? -0.32 + Math.sin(hog.sniffPhase) * 0.045
          : s === 'rainUncurl' ? -0.14
          : s === 'count' ? hog.countNod * 0.22
          : s === 'boop' && hog.st < 0.7 ? 0.10
          : s === 'greetWaddle' ? -0.17
          : s === 'greetBoop' ? -0.21
          : s === 'greetSmooth' && hog.greetMode !== 'tier1' ? -0.10
          : s === 'greetShow' ? -0.08
          : s === 'forage' ? -0.14
          : s === 'giftBlush' ? 0.15 + Math.sin(hog.st * 3.2) * 0.03
          : s === 'giftOffer' && hog.giftGaze === 0 ? -0.12
          : s === 'giftThanks' ? -0.16
          : s === 'pickNod' ? -0.08
          : s === 'pickSad' ? 0.15
          : s === 'pickCheer' ? -0.16
          : 0;
        if (flinchAmt > 0) tiltT = lerp(tiltT, 0.24, flinchAmt);
        hog.headTilt = damp(hog.headTilt, tiltT, flinchAmt > 0 ? 26 : 12, dt);

        /* eye blink & sleep eyelids */
        if (asleep) {
          hog.open = damp(hog.open, 0, 10, dt);
          hog.snoreBubble = 0.5 + 0.5 * Math.sin(hog.br - 0.6);
        } else {
          hog.snoreBubble = 0;
          hog.blinkCD -= dt;
          if (hog.blinkCD <= 0) {
            hog.blinkHold = 0.13;
            hog.blinkCD = rnd(3.2, 6.4);
          }
          if (hog.rainFlinchT > 0.02) {
            hog.open = damp(hog.open, 0, 36, dt);
          } else if (hog.blinkHold > 0 && s !== 'greetGlare') {
            hog.blinkHold = Math.max(0, hog.blinkHold - dt);
            hog.open = damp(hog.open, 0, 28, dt);
          } else {
            const targetOpen = (s === 'huff' || s === 'greetHuff') ? 0.72
              : s === 'greetGlare' ? 0.64
              : s === 'giftBlush' ? 0.8
              : s === 'pickSad' ? 0.55
              : 1;
            hog.open = damp(hog.open, targetOpen, 16, dt);
          }
        }

        /* sync debug pose summary */
        pz.ball = hog.ballAmt;
        pz.peek = hog.peekAmt;
        pz.relax = hog.relaxAmt;
        pz.sleep = hog.sleepAmt;
        pz.roll = hog.rollAng;
        pz.bob = hog.bob;
        pz.yaw = hog.yaw;
        pz.sniff = hog.headDip;
        pz.count = hog.countNum;
      }

      /* ---------- Drawing Helpers (100% solid flat fills, zero gradients/blur/shadows) ---------- */

      /* ONE closed spiky spine-coat path: smoothly morphs from open hedgehog dome (ball=0)
         to full 360° spiky ball (ball=1) with zero per-frame allocations! */
      function traceSpineCoat(cx, cy, rx, ry, aStart, aEnd, spH, slant, ball, insetBase, insetTip) {
        const bRx = Math.max(4, rx - insetBase);
        const bRy = Math.max(4, ry - insetBase);
        const tipH = Math.max(0.5, spH - insetTip);
        const fullBall = ball >= 0.985;

        ctx.beginPath();
        for (let i = 0; i <= SPINE_N; i++) {
          const u = i / SPINE_N;
          const a0 = lerp(aStart, aEnd, u);
          const vx = cx + Math.cos(a0) * bRx;
          const vy = cy + Math.sin(a0) * bRy;
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);

          if (i < SPINE_N) {
            const um = (i + 0.5) / SPINE_N;
            const am = lerp(aStart, aEnd, um) + slant;
            const edgeTaper = fullBall ? 1 : (i === 0 || i === SPINE_N - 1 ? 0.68 : 1);
            const h = tipH * edgeTaper;
            const tx = cx + Math.cos(am) * (bRx + h);
            const ty = cy + Math.sin(am) * (bRy + h);
            ctx.lineTo(tx, ty);
          }
        }

        if (!fullBall) {
          /* close cleanly along the lower flank contour so the mantle is one solid closed shape */
          const xStart = cx + Math.cos(aStart) * bRx;
          const yStart = cy + Math.sin(aStart) * bRy;
          const midY = cy + bRy * lerp(0.50, 0.85, ball);
          ctx.quadraticCurveTo(cx, midY, xStart, yStart);
        }
        ctx.closePath();
      }

      function drawSpineLayers(cx, cy, rx, ry, aStart, aEnd, spH, slant, ball, ab) {
        /* Layer 1: outer pale tips (ONE closed spiky path) */
        ctx.fillStyle = COL.spineTip;
        traceSpineCoat(cx, cy, rx, ry, aStart, aEnd, spH, slant, ball, 0, 0);
        ctx.fill();

        /* Layer 2: main spine body slightly inset so every spike shows crisp pale tips */
        const tipCut = clamp(spH * 0.44, 0.55, 1.85);
        ctx.fillStyle = COL.spineMain;
        traceSpineCoat(cx, cy, rx, ry, aStart, aEnd, spH, slant, ball, 0.65, tipCut);
        ctx.fill();

        /* Layer 3: clipped dorsal depth shade + 6 short crisp quill ticks (no 30-line mess!) */
        ctx.save();
        traceSpineCoat(cx, cy, rx, ry, aStart, aEnd, spH, slant, ball, 0.65, tipCut);
        ctx.clip();

        /* lower-back opaque contour shade */
        ctx.fillStyle = COL.spineDark;
        ctx.beginPath();
        ctx.ellipse(cx - 2.0 * (1 - ball), cy + ry * 0.58, rx * 0.98, ry * 0.52, -0.06 * (1 - ball), 0, TAU);
        ctx.fill();

        /* 6 short angled darker quill strokes for tactile texture (1 path, 1 stroke) */
        ctx.strokeStyle = COL.spineDark;
        ctx.lineWidth = 1.45;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const tickCount = 6;
        for (let i = 0; i < tickCount; i++) {
          const u = (i + 0.7) / (tickCount + 0.4);
          const ang = lerp(aStart, aEnd, u);
          const r0 = 0.56 + (i % 2) * 0.14;
          const x0 = cx + Math.cos(ang) * rx * r0;
          const y0 = cy + Math.sin(ang) * ry * r0;
          const ta = ang + slant * 1.4;
          const x1 = x0 + Math.cos(ta) * 3.4;
          const y1 = y0 + Math.sin(ta) * 3.4;
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
        }
        ctx.stroke();

        /* 3 subtle pale tip flecks inside the coat so salt-and-pepper texture reads cleanly */
        ctx.strokeStyle = COL.spineTip;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const u = 0.22 + i * 0.28;
          const ang = lerp(aStart, aEnd, u);
          const x0 = cx + Math.cos(ang) * rx * 0.68;
          const y0 = cy + Math.sin(ang) * ry * 0.68;
          const ta = ang + slant * 1.2;
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0 + Math.cos(ta) * 2.4, y0 + Math.sin(ta) * 2.4);
        }
        ctx.stroke();

        /* subtle inner dark crescent when balled so wheel rotation reads clearly in every frame */
        if (ball > 0.75) {
          ctx.fillStyle = COL.spineDark;
          ctx.beginPath();
          ctx.ellipse(cx + rx * 0.25, cy - ry * 0.18, 3.2, 2.0, 0.5, 0, TAU);
          ctx.fill();
        }
        ctx.restore();

        /* unused-var guard */
        void ab;
      }

      function drawTinyLegs(bf, ab, legVis, phase, isFar) {
        if (legVis <= 0.04) return;
        const cb = Math.sqrt(Math.max(0, 1 - bf * bf));
        const showShuffle = hog.state === 'greetShow';
        const moving = (MOVE.has(hog.state) && Math.abs(hog.vx) > 4) || showShuffle;
        const col = isFar ? COL.pawFar : COL.paw;
        const side = isFar ? 1 : -1;
        const lat = 4.6;

        ctx.fillStyle = col;
        for (let pair = 0; pair < 2; pair++) {
          const isBack = pair === 0;
          const baseZ = isBack ? -10.5 : 5.5;
          const pOff = (isBack ? 0 : Math.PI) + (isFar ? Math.PI * 0.5 : 0);
          const stride = moving ? Math.sin(phase + pOff) * (showShuffle ? 1.8 : 3.1) : 0;
          /* a foot lifts while it swings forward (stride growing) and stays down while it pushes back,
             so the hedgehog walks rather than moonwalks */
          const lift = moving ? Math.max(0, Math.cos(phase + pOff)) * (showShuffle ? 1.55 : 1.8) : 0;
          const lx = (baseZ + stride) * bf + side * lat * cb;
          const footY = -1.2 - lift + (1 - legVis) * 4.5;

          /* tiny stubby leg + plump little foot resting cleanly on y=0 */
          ctx.beginPath();
          ctx.ellipse(lx, footY - 1.5, 2.2, 2.6 * legVis, 0, 0, TAU);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(lx + 0.9 * bf, footY + 0.1, 2.8, 1.45 * legVis, 0, 0, TAU);
          ctx.fill();
        }
      }

      function drawEar(ex, ey, sxE, flat = 0) {
        const fy = ey + flat * 1.8;
        const rx = lerp(2.85, 3.35, flat) * sxE;
        const ry = lerp(3.05, 1.45, flat);
        ctx.fillStyle = COL.earOut;
        ctx.beginPath();
        ctx.ellipse(ex, fy, rx, ry, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = COL.earIn;
        ctx.beginPath();
        ctx.ellipse(ex + 0.25 * sxE, fy + 0.15, lerp(1.65, 1.95, flat) * sxE, lerp(1.85, 0.85, flat), 0, 0, TAU);
        ctx.fill();
      }

      /* 2.5D pale pointed hedgehog face (100% opaque, symmetric across yaw=0) */
      function drawFace(bf, ab, by, scaleVis) {
        if (scaleVis <= 0.04) return;
        const yaw = clamp(hog.yaw, -1, 1);
        const ay = Math.abs(yaw);
        const th = yaw * 1.18;
        const st = Math.sin(th);
        const ct = Math.cos(th);
        const fs = bf >= 0 ? 1 : -1;
        const flinchAmt = clamp(hog.rainFlinchT / 0.14, 0, 1);

        const hx = (9.4 - 2.4 * flinchAmt) * bf;
        const hy = -11.4 + by * 0.8 + hog.headDip;
        const noseTwitch = (hog.state === 'sniff' || hog.state === 'peek' || hog.state === 'greetPeek' || hog.state === 'greetSmooth'
          || hog.state === 'msgSpot' || hog.state === 'fetchHello' || hog.state === 'rainLook' || (hog.state === 'msgCall' && hog.st < 0.85))
          ? Math.sin(hog.sniffPhase) * 0.85 : 0;
        const boopPush = hog.state === 'boop' ? Math.sin(Math.PI * clamp(hog.st / 0.72, 0, 1)) * 2.2
          : hog.state === 'greetBoop' ? Math.sin(Math.PI * clamp(hog.st / 0.50, 0, 1)) * 2.0
          : 0;
        const tilt = hog.headTilt * fs;

        const xN = (13.6 + boopPush) * st;
        const yN = 2.4 + hog.pitchY * 0.65 + noseTwitch;
        const xT = 3.6 * st, yT = -5.2;
        const xB = 3.0 * st, yB = 5.4;
        const xL = 3.0 * st - 5.2 * ct, yL = 0.8;
        const xR = 3.0 * st + 5.2 * ct, yR = 0.8;

        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(scaleVis, scaleVis);
        ctx.rotate(tilt);

        /* far ear behind head */
        for (let i = 0; i < 2; i++) {
          const side = i === 0 ? -1 : 1;
          const earX = -1.6 * st + side * 6.8 * ct;
          const earZ = -1.6 * ct - side * 6.8 * st;
          if (earZ < 0) drawEar(earX, -5.2, lerp(0.6, 1, clamp((earZ + 6) / 6, 0, 1)), flinchAmt);
        }

        /* solid opaque face base + pointed 2.5D snout (zero seam across yaw=0) */
        ctx.fillStyle = COL.face;
        /* cranium & plump cheek */
        ctx.beginPath();
        ctx.ellipse(-1.2 * st, 0.2, lerp(8.2, 7.6, ay), 7.0, 0, 0, TAU);
        ctx.fill();
        /* side-profile pointed snout cone */
        if (ay > 0.04) {
          ctx.beginPath();
          ctx.moveTo(xT, yT);
          ctx.quadraticCurveTo(lerp(xT, xN, 0.56), lerp(yT, yN, 0.42), xN, yN - 1.3);
          ctx.quadraticCurveTo(xN + 1.3 * st, yN, xN, yN + 1.4);
          ctx.quadraticCurveTo(lerp(xB, xN, 0.52), lerp(yB, yN, 0.35), xB, yB);
          ctx.closePath();
          ctx.fill();
        }
        /* front-view tapered muzzle */
        ctx.beginPath();
        ctx.moveTo(xL, yL);
        ctx.quadraticCurveTo(lerp(xL, xN, 0.55), yN + 1.4, xN, yN + 1.6);
        ctx.quadraticCurveTo(lerp(xR, xN, 0.55), yN + 1.4, xR, yR);
        ctx.lineTo(xT, yT);
        ctx.closePath();
        ctx.fill();

        /* soft lower chin shade (solid opaque tint, sits cleanly inside lower cheek) */
        ctx.fillStyle = COL.faceShade;
        ctx.beginPath();
        ctx.ellipse(2.2 * st, 4.4, lerp(5.2, 4.4, ay), 1.9, 0.08 * st, 0, TAU);
        ctx.fill();

        /* shy blush: two soft pink cheek ovals just under the eyes (only while the gift is going) */
        if (hog.blush > 0.02) {
          ctx.save();
          ctx.fillStyle = '#ff8fa3';
          const cy = -1.2 + hog.pitchY * 0.6 + 2.9;
          for (let i = 0; i < 2; i++) {
            const side = i === 0 ? -1 : 1;
            const cz = 4.2 * ct - side * 5.6 * st;
            const vis = clamp((cz + 1.5) / 3.0, 0, 1);
            if (vis <= 0.05) continue;
            ctx.globalAlpha = hog.blush * 0.6 * vis;
            ctx.beginPath();
            ctx.ellipse(4.2 * st + side * 5.6 * ct, cy, 2.1 * lerp(0.55, 1, vis), 1.25, 0, 0, TAU);
            ctx.fill();
          }
          ctx.restore();
        }

        /* small 3-spike forehead brow fringe so face sits snugly under the spine hood */
        if (hog.ballAmt < 0.45) {
          const fx = -2.2 * st;
          const fy = -6.8;
          const fH = lerp(2.5, 0.65, hog.relaxAmt);
          ctx.fillStyle = COL.spineMain;
          ctx.beginPath();
          ctx.moveTo(fx - 4.0, fy + 1.4);
          ctx.lineTo(fx - 2.3, fy - fH * 0.85);
          ctx.lineTo(fx - 0.6, fy + 0.4);
          ctx.lineTo(fx + 1.1 * st + 0.5, fy - fH);
          ctx.lineTo(fx + 2.6, fy + 0.5);
          ctx.lineTo(fx + 4.1, fy - fH * 0.65);
          ctx.lineTo(fx + 4.3, fy + 1.6);
          ctx.quadraticCurveTo(fx, fy + 0.4, fx - 4.0, fy + 1.4);
          ctx.closePath();
          ctx.fill();
        }

        /* near ear on temple (drawn after brow fringe so the small round ear stays crisp) */
        for (let i = 0; i < 2; i++) {
          const side = i === 0 ? -1 : 1;
          const earX = -1.6 * st + side * 6.8 * ct;
          const earZ = -1.6 * ct - side * 6.8 * st;
          if (earZ >= 0) drawEar(earX, -5.2, lerp(0.7, 1, clamp(earZ / 6, 0, 1)), flinchAmt);
        }

        /* subtle hedgehog mouth line */
        const happyBoop = hog.state === 'boop' || hog.state === 'greetBoop' || hog.state === 'fetchHello'
          || hog.state === 'giftThanks' || (hog.state === 'giftOffer' && hog.giftGaze === 0)
          || hog.state === 'pickNod' || hog.state === 'pickCheer';
        const grumpyState = hog.state === 'huff' || hog.state === 'greetHuff' || hog.state === 'greetGlare';
        const sadState = hog.state === 'pickSad';
        ctx.strokeStyle = COL.mouth;
        ctx.lineWidth = 0.75;
        ctx.lineCap = 'round';
        if (ay > 0.3) {
          const sgn = st >= 0 ? 1 : -1;
          const mx0 = xN - sgn * 4.8;
          const my0 = yN + 2.1;
          const curve = happyBoop ? 0.9 : grumpyState ? -0.6 : sadState ? -0.7 : 0.3;
          ctx.beginPath();
          ctx.moveTo(mx0, my0);
          ctx.quadraticCurveTo(mx0 + sgn * 1.9, my0 + curve, xN - sgn * 1.4, yN + 1.5);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(xN - 2.0, yN + 2.3);
          ctx.quadraticCurveTo(xN, yN + (happyBoop ? 3.2 : grumpyState ? 1.8 : sadState ? 1.6 : 2.6), xN + 2.0, yN + 2.3);
          ctx.stroke();
        }

        /* small shiny black (or red-pink albino) eyes */
        const ey = -1.2 + hog.pitchY * 0.6;
        for (let i = 0; i < 2; i++) {
          const side = i === 0 ? -1 : 1;
          const ex = 5.4 * st + side * 4.2 * ct;
          const ez = 5.4 * ct - side * 4.2 * st;
          const vis = clamp((ez - 0.5) / 3.0, 0, 1);
          if (vis <= 0.06) continue;
          const sxE = lerp(0.5, 1, vis);

          if (hog.rainFlinchT > 0.02) {
            /* squeezed-shut >< flinch eye */
            const inS = ay > 0.25 ? (st >= 0 ? 1 : -1) : -side;
            ctx.strokeStyle = COL.eye;
            ctx.lineWidth = 1.25;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - inS * 1.9 * sxE, ey - 1.25);
            ctx.lineTo(ex + inS * 1.6 * sxE, ey + 0.1);
            ctx.lineTo(ex - inS * 1.9 * sxE, ey + 1.35);
            ctx.stroke();
          } else if ((hog.state === 'boop' && hog.st > 0.22 && hog.st < 1.15) || (hog.state === 'greetBoop' && hog.st > 0.12)
            || (hog.state === 'giftThanks' && hog.st > 0.1)
            || (hog.state === 'pickNod' && hog.st > 0.1) || hog.state === 'pickCheer') {
            /* happy gentle smiling ^ eye during nose boop */
            ctx.strokeStyle = COL.eye;
            ctx.lineWidth = 1.25;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - 2.0 * sxE, ey + 0.5);
            ctx.quadraticCurveTo(ex, ey - 1.5, ex + 2.0 * sxE, ey + 0.5);
            ctx.stroke();
          } else if (hog.open > 0.16) {
            const rxE = 2.15 * sxE;
            const ryE = 2.25 * hog.open;
            ctx.fillStyle = COL.eye;
            ctx.beginPath();
            ctx.ellipse(ex, ey, rxE, ryE, 0, 0, TAU);
            ctx.fill();
            if (COL.eyePupil) {
              ctx.fillStyle = COL.eyePupil;
              ctx.beginPath();
              ctx.ellipse(ex + 0.15 * st, ey, rxE * 0.56, ryE * 0.58, 0, 0, TAU);
              ctx.fill();
            }
            /* crisp glossy white catchlight */
            ctx.fillStyle = '#ffffff';
            disc(ex + 0.65 * sxE, ey - 0.72 * hog.open, 0.72 * Math.sqrt(sxE));

            /* flat half-lid line during long-absence sideways glare */
            if (hog.state === 'greetGlare') {
              ctx.fillStyle = COL.face;
              ctx.fillRect(ex - rxE - 0.3, ey - ryE - 0.4, rxE * 2 + 0.6, ryE * 0.62);
            }

            /* tiny grumpy angled brow during huff or long-absence sideways glare */
            if (grumpyState) {
              const inward = ay > 0.25 ? (st >= 0 ? 1 : -1) : -side;
              ctx.strokeStyle = COL.spineDark;
              ctx.lineWidth = 1.15;
              ctx.beginPath();
              ctx.moveTo(ex - inward * 2.2 * sxE, ey - 2.7);
              ctx.lineTo(ex + inward * 2.1 * sxE, ey - 1.6);
              ctx.stroke();
            }
          } else {
            ctx.strokeStyle = COL.eye;
            ctx.lineWidth = 1.15;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - 2.0 * sxE, ey);
            ctx.quadraticCurveTo(ex, ey + 1.2, ex + 2.0 * sxE, ey);
            ctx.stroke();
          }
        }

        /* dark or pink button nose right at the tip of the pointed snout */
        ctx.fillStyle = COL.nose;
        ctx.beginPath();
        ctx.ellipse(xN + 0.55 * st, yN, lerp(2.45, 2.15, ay), 1.85, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = COL.noseHi;
        disc(xN + 0.55 * st - 0.55, yN - 0.55, 0.58);

        ctx.restore();
      }

      /* cautious peek wedge (nose + ONE shiny eye appearing out of the spiky ball!) */
      function drawPeekFace(fs, peekAmt) {
        if (peekAmt <= 0.04) return;
        const p = ease(clamp(peekAmt, 0, 1));
        const noseTwitch = Math.sin(hog.sniffPhase) * 0.85;

        ctx.save();
        ctx.scale(fs, 1);
        /* on the picker the little face tips around the ball toward the mouse */
        if (hog.pkAim !== 0 && hog.state === 'pickBlock') {
          ctx.translate(0, -17.6);
          ctx.rotate(hog.pkAim);
          ctx.translate(0, 17.6);
        }
        ctx.translate(10.4 + p * 1.6, -11.8);
        /* "no, no" on the picker: the little face turns this way and that */
        if (hog.pkShake !== 0) {
          ctx.translate(hog.pkShake * 1.7, 0);
          ctx.rotate(hog.pkShake * 0.1);
        }

        /* small pale triangular face peeking out from between parted spines */
        ctx.fillStyle = COL.face;
        ctx.beginPath();
        ctx.moveTo(-2.5, -4.6 * p);
        ctx.quadraticCurveTo(4.0 * p, -3.5 * p, 9.2 * p, 0.8 + noseTwitch);
        ctx.quadraticCurveTo(4.2 * p, 4.4 * p, -2.5, 4.2 * p);
        ctx.quadraticCurveTo(-4.0, 0, -2.5, -4.6 * p);
        ctx.closePath();
        ctx.fill();

        /* ONE cautious shiny eye (or squeezed shut on light rain flinch) */
        if (p > 0.25) {
          const ex = 2.0 * p;
          const ey = -1.0;
          if (hog.rainFlinchT > 0.02) {
            ctx.strokeStyle = COL.eye;
            ctx.lineWidth = 1.25;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - 1.7 * p, ey - 1.15);
            ctx.lineTo(ex + 1.5 * p, ey + 0.1);
            ctx.lineTo(ex - 1.7 * p, ey + 1.25);
            ctx.stroke();
          } else {
            ctx.fillStyle = COL.eye;
            ctx.beginPath();
            ctx.ellipse(ex, ey, 1.95 * p, 2.05 * hog.open, 0, 0, TAU);
            ctx.fill();
            if (COL.eyePupil) {
              ctx.fillStyle = COL.eyePupil;
              disc(ex + 0.1, ey, 1.05 * p);
            }
            ctx.fillStyle = '#ffffff';
            disc(ex + 0.55 * p, ey - 0.65, 0.64 * p);
          }
        }

        /* button nose sniffing the air */
        ctx.fillStyle = COL.nose;
        ctx.beginPath();
        ctx.ellipse(9.2 * p, 0.8 + noseTwitch, 2.05, 1.65, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = COL.noseHi;
        disc(9.2 * p - 0.5, 0.25 + noseTwitch, 0.5);

        /* two small overlapping front spines framing the peek opening */
        ctx.fillStyle = COL.spineMain;
        ctx.beginPath();
        ctx.moveTo(-4.8, -6.2);
        ctx.lineTo(0.4, -4.2);
        ctx.lineTo(-2.8, -1.6);
        ctx.lineTo(-1.2, 2.8);
        ctx.lineTo(-5.2, 5.4);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }

      /* small flat keepsake (leaf, apple, berry, mushroom, or golden acorn) perched on the upper back spines */
      function drawCargoItem(kind, x, y, rot, fs) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(fs, 1);

        if (kind === 'leaf') {
          /* warm autumn leaf (3 crisp flat shapes) */
          ctx.fillStyle = '#d98932';
          ctx.beginPath();
          ctx.moveTo(-6.2, 1.2);
          ctx.quadraticCurveTo(-1.2, -5.2, 6.4, -1.0);
          ctx.quadraticCurveTo(0.8, 4.6, -6.2, 1.2);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#b5681d';
          ctx.beginPath();
          ctx.moveTo(-6.2, 1.2);
          ctx.quadraticCurveTo(0.8, 4.6, 6.4, -1.0);
          ctx.quadraticCurveTo(0.2, 0.4, -6.2, 1.2);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#f2c774';
          ctx.lineWidth = 0.85;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-7.6, 2.0);
          ctx.quadraticCurveTo(-0.5, 0.2, 5.2, -0.8);
          ctx.stroke();
        } else if (kind === 'apple') {
          /* tiny bright red apple stuck on spines */
          ctx.fillStyle = '#d93838';
          ctx.beginPath();
          ctx.arc(-1.7, 0.4, 3.6, 0, TAU);
          ctx.arc(1.7, 0.4, 3.6, 0, TAU);
          ctx.fill();
          /* deeper lower shade */
          ctx.fillStyle = '#ad2424';
          ctx.beginPath();
          ctx.ellipse(0, 2.6, 4.3, 1.8, 0, 0, TAU);
          ctx.fill();
          /* crisp flat highlight */
          ctx.fillStyle = '#ff9c9c';
          ctx.beginPath();
          ctx.ellipse(-2.2, -1.0, 1.15, 1.65, -0.35, 0, TAU);
          ctx.fill();
          /* tiny stem + green leaf */
          ctx.strokeStyle = '#5c3c24';
          ctx.lineWidth = 1.1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, -2.6);
          ctx.quadraticCurveTo(0.4, -4.8, 1.2, -5.4);
          ctx.stroke();
          ctx.fillStyle = '#6ab84a';
          ctx.beginPath();
          ctx.ellipse(2.6, -4.4, 2.3, 1.15, -0.42, 0, TAU);
          ctx.fill();
        } else if (kind === 'berry') {
          /* forest berry cluster on two small green leaves (fam 6-8) */
          ctx.fillStyle = '#4e963c';
          ctx.beginPath();
          ctx.ellipse(-3.6, 1.6, 2.9, 1.35, -0.42, 0, TAU);
          ctx.ellipse(3.6, 1.4, 2.8, 1.3, 0.45, 0, TAU);
          ctx.fill();
          /* three plump crimson-plum berries */
          ctx.fillStyle = '#992252';
          disc(-2.2, 1.1, 2.5);
          disc(2.2, 1.0, 2.45);
          ctx.fillStyle = '#c92e64';
          disc(0, -1.3, 2.75);
          /* crisp flat catchlights */
          ctx.fillStyle = '#ffa6c8';
          disc(-0.85, -2.15, 0.72);
          disc(-2.9, 0.35, 0.58);
          disc(1.5, 0.25, 0.58);
        } else if (kind === 'mushroom') {
          /* tiny storybook spotted toadstool mushroom (fam 6-8) */
          ctx.fillStyle = '#f2e7d3';
          ctx.beginPath();
          ctx.ellipse(0, 1.6, 2.3, 2.6, 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = '#d8c7ad';
          ctx.beginPath();
          ctx.ellipse(0.8, 2.1, 1.2, 1.7, 0, 0, TAU);
          ctx.fill();
          /* scarlet cap + darker rim */
          ctx.fillStyle = '#a82420';
          ctx.beginPath();
          ctx.ellipse(0, -0.3, 5.4, 1.65, 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = '#dc3a34';
          ctx.beginPath();
          ctx.ellipse(0, -0.8, 5.5, 4.1, 0, Math.PI, TAU);
          ctx.closePath();
          ctx.fill();
          /* three crisp cream spots */
          ctx.fillStyle = '#fff8ee';
          disc(-2.3, -2.0, 0.95);
          disc(0.4, -3.2, 1.05);
          disc(2.7, -1.7, 0.85);
        } else if (kind === 'acorn') {
          /* gleaming golden acorn with a leaf (fam 9+) */
          /* crisp little leaf tucked behind cap */
          ctx.fillStyle = '#5e9634';
          ctx.beginPath();
          ctx.ellipse(4.4, -2.4, 3.6, 1.65, -0.45, 0, TAU);
          ctx.fill();
          ctx.fillStyle = '#89c44b';
          ctx.beginPath();
          ctx.ellipse(4.2, -2.9, 2.5, 0.95, -0.45, 0, TAU);
          ctx.fill();
          /* golden nut body */
          ctx.fillStyle = '#e5b32e';
          ctx.beginPath();
          ctx.ellipse(-0.4, 1.2, 3.6, 3.9, 0.12, 0, TAU);
          ctx.fill();
          /* deeper lower gold shade */
          ctx.fillStyle = '#ba8515';
          ctx.beginPath();
          ctx.ellipse(0.2, 2.8, 2.8, 1.8, 0.12, 0, TAU);
          ctx.fill();
          /* crisp flat specular highlight */
          ctx.fillStyle = '#fff1a6';
          ctx.beginPath();
          ctx.ellipse(-2.0, 0.4, 0.95, 1.7, -0.18, 0, TAU);
          ctx.fill();
          /* warm bronze acorn cap + tiny stem */
          ctx.fillStyle = '#7c4c1e';
          ctx.beginPath();
          ctx.ellipse(-0.6, -1.8, 4.3, 2.5, 0.08, Math.PI, TAU);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#5c3512';
          ctx.beginPath();
          ctx.ellipse(-0.5, -1.6, 4.3, 0.95, 0.08, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = '#5c3512';
          ctx.lineWidth = 1.1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-0.8, -4.1);
          ctx.lineTo(-0.3, -5.6);
          ctx.stroke();
        }
        ctx.restore();
      }

      /* dedicated loosely curled sleeping hedgehog (clearly distinct from tight defensive ball!) */
      function drawSleep(bf) {
        const fs = bf >= 0 ? 1 : -1;
        const br = Math.sin(hog.br) * 0.48;

        ctx.save();
        ctx.scale(fs, 1);

        /* ground contact shadow */
        ctx.fillStyle = COL.shadow;
        ctx.beginPath();
        ctx.ellipse(-0.5, 1.1, 21.5, 2.9, 0, 0, TAU);
        ctx.fill();

        /* soft low pale belly cushion along the floor */
        ctx.fillStyle = COL.belly;
        ctx.beginPath();
        ctx.ellipse(-1.2, -6.2, 16.8, 5.2, 0, 0, TAU);
        ctx.fill();

        /* relaxed smooth spine dome (low cozy mound, gentle scallops) */
        drawSpineLayers(-3.0, -10.8 + br * 0.35, 17.6, 10.6 + br * 0.42, -0.14 * Math.PI, -1.14 * Math.PI, 1.65, -0.09, 0, 1);

        /* carried leaf or apple resting gently on the sleeping back */
        if (hog.cargo) {
          drawCargoItem(hog.cargo, -5.5, -22.2 + br * 0.6, -0.14, 1);
        }

        /* tucked pale snout & cheek resting low on the floor */
        ctx.fillStyle = COL.face;
        ctx.beginPath();
        ctx.ellipse(9.5, -7.2 + br * 0.15, 7.2, 5.2, 0.12, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(12.2, -10.8);
        ctx.quadraticCurveTo(16.8, -8.8, 19.6, -5.4);
        ctx.quadraticCurveTo(17.5, -2.5, 10.8, -2.6);
        ctx.closePath();
        ctx.fill();

        /* tiny tucked front paw resting under chin */
        ctx.fillStyle = COL.paw;
        ctx.beginPath();
        ctx.ellipse(12.5, -1.6, 3.0, 1.5, 0, 0, TAU);
        ctx.fill();

        /* small relaxed ear */
        drawEar(6.2, -11.4 + br * 0.15, 0.92);

        /* peaceful closed sleeping eye */
        ctx.strokeStyle = COL.eye;
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(10.6, -7.8);
        ctx.quadraticCurveTo(12.6, -6.3, 14.6, -7.8);
        ctx.stroke();

        /* button nose resting near floor */
        ctx.fillStyle = COL.nose;
        ctx.beginPath();
        ctx.ellipse(19.8, -5.3, 2.0, 1.65, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = COL.noseHi;
        disc(19.3, -5.8, 0.48);

        /* cartoon snore bubble inflating & deflating at the nose tip (cleared immediately on wake) */
        if (hog.snoreBubble > 0.05) {
          const r = 1.6 + hog.snoreBubble * 3.1;
          const bx = 21.8 + r * 0.65;
          const by = -6.2 - r * 0.45;
          ctx.fillStyle = 'rgba(222,236,255,0.28)';
          ctx.strokeStyle = '#d8e8ff';
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.arc(bx, by, r, 0, TAU);
          ctx.fill();
          ctx.stroke();
          /* crisp little bubble highlight arc */
          ctx.fillStyle = '#ffffff';
          disc(bx - r * 0.32, by - r * 0.32, Math.max(0.55, r * 0.22));
        }

        ctx.restore();
      }

      /* flat rounded pill helper */
      function roundedRectPath(x, y, w, h, r) {
        const rad = Math.min(r, w * 0.5, h * 0.5);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.lineTo(x + w - rad, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
        ctx.lineTo(x + w, y + h - rad);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
        ctx.lineTo(x + rad, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
        ctx.lineTo(x, y + rad);
        ctx.quadraticCurveTo(x, y, x + rad, y);
        ctx.closePath();
      }

      /* crisp vector sniff wisps near the nose during sniff or greeting recognition (zero fillText!) */
      function drawSniffWisps(bf) {
        const isSniff = hog.state === 'sniff';
        const isGreetWisp = hog.greetSniffWisp > 0.02;
        if (!isSniff && !isGreetWisp) return;
        const sgn = bf >= 0 ? 1 : -1;
        let nx, ny;
        if (hog.ballAmt >= 0.58) {
          nx = sgn * 21.2;
          ny = -11.0;
        } else {
          const st = Math.sin(clamp(hog.yaw, -1, 1) * 1.18);
          nx = 9.4 * bf + 14.5 * st;
          ny = -9.0 + hog.headDip;
        }
        ctx.save();
        ctx.fillStyle = COL.spineTip;
        if (isSniff) {
          for (let i = 0; i < 3; i++) {
            const u = (hog.st * 2.2 + i * 0.33) % 1;
            const px = nx + sgn * (4.5 + u * 9.5);
            const py = ny - u * 4.5 + (i - 1) * 2.4;
            ctx.globalAlpha = (1 - u) * 0.72;
            disc(px, py, 1.35 * (1 - u * 0.45));
          }
        } else {
          const u = clamp(1 - hog.greetSniffWisp / 0.28, 0, 1);
          ctx.globalAlpha = (1 - u) * 0.80;
          for (let i = 0; i < 2; i++) {
            const px = nx + sgn * (3.8 + u * 8.5 + i * 2.4);
            const py = ny - u * 4.0 + (i === 0 ? -1.8 : 1.6);
            disc(px, py, 1.35 * (1 - u * 0.4));
          }
        }
        ctx.restore();
      }

      /* tiny flat 4-point sparkle diamond helper (zero allocations) */
      function drawStar4(x, y, r, col) {
        const ri = r * 0.30;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + ri, y - ri);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x + ri, y + ri);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - ri, y + ri);
        ctx.lineTo(x - r, y);
        ctx.lineTo(x - ri, y - ri);
        ctx.closePath();
        ctx.fill();
      }

      /* greeting sparkle around boop nose & small puff dots on long-absence 'huff!' */
      function drawGreetFx(bf) {
        const sgn = bf >= 0 ? 1 : -1;
        if (hog.greetSparkleT > 0.02) {
          const u = clamp(1 - hog.greetSparkleT / 0.65, 0, 1);
          const pulse = Math.sin(Math.PI * u);
          const st = Math.sin(clamp(hog.yaw, -1, 1) * 1.18);
          const nx = 9.4 * bf + 14.2 * st;
          const ny = -10.5 + hog.headDip;
          ctx.save();
          ctx.globalAlpha = clamp(pulse * 1.25, 0, 1);
          drawStar4(nx + sgn * 5.0, ny - 6.0 - u * 4.0, 4.2 * (0.45 + 0.55 * pulse), COL.lime);
          drawStar4(nx - sgn * 2.2, ny - 10.5 - u * 5.0, 2.7 * (0.45 + 0.55 * pulse), '#ffffff');
          ctx.restore();
        }
        if (hog.greetHuffPuffT > 0.02) {
          const u = clamp(1 - hog.greetHuffPuffT / 0.46, 0, 1);
          const st = Math.sin(clamp(hog.yaw, -1, 1) * 1.18);
          const nx = 9.4 * bf + 14.0 * st;
          ctx.save();
          ctx.fillStyle = COL.spineTip;
          ctx.globalAlpha = (1 - u) * 0.78;
          for (let i = 0; i < 3; i++) {
            const px = nx + sgn * (4.5 + u * 10.5 + i * 2.4);
            const py = -11 - u * 6.5 + (i - 1) * 2.8;
            disc(px, py, 1.75 * (1 - u * 0.45));
          }
          ctx.restore();
        }
      }

      /* radial spike flash when cursor bounces off the prickly ball */
      function drawPrickFlash() {
        if (hog.prickFlash <= 0.02) return;
        const u = 1 - hog.prickFlash;
        ctx.save();
        ctx.translate(0, -17.6);
        ctx.strokeStyle = COL.lime;
        ctx.lineWidth = 1.75;
        ctx.lineCap = 'round';
        ctx.globalAlpha = clamp(hog.prickFlash * 1.1, 0, 1);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + 0.2;
          const r0 = 18.5 + u * 5;
          const r1 = r0 + 6.5 * hog.prickFlash;
          ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
          ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        }
        ctx.stroke();
        ctx.restore();
      }

      /* rolling dust flecks behind the spinning ball */
      function drawRollDust() {
        if ((hog.state !== 'roll' && hog.state !== 'msgRoll' && hog.state !== 'fetchRoll' && hog.state !== 'rainRoll' && hog.state !== 'pickRoll') || Math.abs(hog.vx) < 25) return;
        const sgn = hog.vx >= 0 ? 1 : -1;
        ctx.save();
        ctx.fillStyle = COL.dust;
        for (let i = 0; i < 3; i++) {
          const u = (hog.st * 3.6 + i * 0.33) % 1;
          const x = -sgn * (12 + u * 20 + i * 3);
          const y = -1.6 - Math.sin(Math.PI * u) * (5 + i * 1.4);
          ctx.globalAlpha = (1 - u) * 0.72;
          disc(x, y, 1.5 - u * 0.6);
        }
        ctx.restore();
      }

      /* creative 2: hovering flat lime firefly / code-bug during forage */
      function drawForageBug(bf) {
        if (hog.state !== 'forage') return;
        const fs = bf >= 0 ? 1 : -1;
        const u = clamp(hog.bugT / Math.max(0.1, hog.bugDur), 0, 1);
        const exitBoost = u > 0.82 ? ease((u - 0.82) / 0.18) : 0;
        const bx = fs * (30 + Math.sin(hog.bugT * 3.4) * 6 + exitBoost * 24);
        const by = -20 - Math.cos(hog.bugT * 4.8) * 4.5 - exitBoost * 28;
        const wing = Math.sin(hog.bugT * 38) * 2.2;

        ctx.save();
        ctx.globalAlpha = 1 - exitBoost;
        /* tiny fluttering translucent wings (flat strokes, zero blur) */
        ctx.strokeStyle = '#eef7d4';
        ctx.lineWidth = 1.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - 3.4, by - 2.6 + wing);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + 3.4, by - 2.6 - wing);
        ctx.stroke();

        /* crisp flat lime-yellow firefly body */
        ctx.fillStyle = COL.lime;
        disc(bx, by, 2.2);
        ctx.fillStyle = '#ffffff';
        disc(bx - 0.5, by - 0.5, 0.75);
        ctx.restore();
      }

      /* the gift apple: held at the nose, set down in front of it, floating up to the visitor, or hopping onto the spines */
      function drawGiftApple(bf, ab, by, s) {
        const a = hog.giftApple;
        if (!a) return;
        const fs = bf >= 0 ? 1 : -1;
        const st = Math.sin(clamp(hog.yaw, -1, 1) * 1.18);
        /* held just past the nose tip */
        const cx = 9.4 * bf + 13.6 * st + hog.dir * 4.4;
        const cy = -9.0 + by + hog.headDip + 3.4;
        /* resting on the floor in front of the nose (world-fixed, so turning or hopping leaves it put) */
        const fx = (hog.giftAX - hog.x) / s;
        const fy = (giftAppleY() - hog.y) / s;
        let x = fx, y = fy, k = 1.35, rot = 0, alpha = 1, shadow = false;
        if (a === 'carry') {
          x = cx;
          y = cy;
          k = 1.2;
          rot = Math.sin(hog.walk) * 0.06;
        } else if (a === 'floor') {
          if (hog.state === 'giftOffer' && hog.st < 0.4) {
            /* nudged down off the nose */
            const u = ease(clamp(hog.st / 0.4, 0, 1));
            x = lerp(cx, fx, u);
            y = lerp(cy, fy, u) - Math.sin(Math.PI * u) * 2.0;
            k = lerp(1.2, 1.35, u);
            rot = u * hog.giftFace * 0.6;
          } else {
            rot = hog.giftFace * 0.6;
            shadow = true;
          }
        } else if (a === 'stow') {
          const u = ease(clamp(hog.st / 0.5, 0, 1));
          const tx = fs * lerp(0, -4.5, ab);
          const ty = -26.2 + by + hog.relaxAmt * 0.7;
          x = lerp(fx, tx, u);
          y = lerp(fy, ty, u) - Math.sin(Math.PI * u) * 12;
          k = lerp(1.35, 1, u);
          rot = lerp(hog.giftFace * 0.6, 0, u);
        } else if (a === 'float') {
          const u = clamp(hog.st / 0.8, 0, 1);
          const e = ease(u);
          const wx = lerp(hog.giftFX0, hog.giftFX1, e);
          const wy = lerp(hog.giftFY0, hog.giftFY1, e) - u * u * 14 * s;
          x = clamp((wx - hog.x) / s, (8 - OX) / s, (core.BW - OX - 8) / s);
          y = clamp((wy - hog.y) / s, (8 - OY) / s, (core.BH - OY) / s);
          k = lerp(1.35, 0.95, e);
          alpha = u < 0.55 ? 1 : clamp(1 - (u - 0.55) / 0.4, 0, 1);
          if (alpha <= 0.01) return;
        }
        if (shadow) {
          ctx.fillStyle = COL.shadow;
          ctx.beginPath();
          ctx.ellipse(x, fy + 6.6, 5.4, 1.3, 0, 0, TAU);
          ctx.fill();
        }
        ctx.save();
        if (alpha < 1) ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.scale(k, k);
        drawCargoItem('apple', 0, 0, rot, 1);
        ctx.restore();
      }

      /* bubbles & marks drawn ONLY when actively showing (zero per-frame fillText when idle!) */
      function drawOverlays(bf) {
        const fs = bf >= 0 ? 1 : -1;

        /* 1. Counting number bubble (1, 2, 3, 4) in #daftar / next to .stat cards */
        if (hog.state === 'count' && hog.countNum > 0) {
          const pop = ease(clamp(hog.countT / 0.12, 0, 1));
          const bx = fs * 16;
          const by = -42 - (1 - pop) * 3;
          ctx.save();
          ctx.translate(bx, by);
          ctx.scale(0.86 + 0.14 * pop, 0.86 + 0.14 * pop);
          ctx.fillStyle = COL.bubbleBg;
          ctx.strokeStyle = COL.bubbleEdge;
          ctx.lineWidth = 1.1;
          roundedRectPath(-11, -9.5, 22, 19, 7.5);
          ctx.fill();
          ctx.stroke();
          /* tiny pointer tail */
          ctx.beginPath();
          ctx.moveTo(-fs * 3, 9);
          ctx.lineTo(-fs * 6, 13.5);
          ctx.lineTo(fs * 1, 9);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = COL.bubbleInk;
          ctx.font = `700 10.5px ${MONO}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(hog.countNum), 0, 0.6);
          ctx.restore();
        }

        /* 2. Tiny 'boop' mark right above the nose tip */
        if (hog.boopMarkT > 0.02) {
          const u = 1 - hog.boopMarkT / 1.15;
          const a = clamp(hog.boopMarkT / 0.25, 0, 1);
          const bx = fs * 26;
          const by = -22 - u * 10;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = COL.bubbleBg;
          ctx.strokeStyle = COL.heart;
          ctx.lineWidth = 1.1;
          roundedRectPath(bx - 16, by - 7.5, 32, 15, 6.5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = COL.bubbleInk;
          ctx.font = `600 9px ${MONO}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('boop', bx, by + 0.4);
          ctx.restore();
        }

        /* 3. Grumpy 'hmph' (or long-absence 'huff!') puff during huff */
        if (hog.huffT > 0.02) {
          const hMax = hog.huffMax || 1.15;
          const u = clamp(1 - hog.huffT / hMax, 0, 1);
          const a = clamp(hog.huffT / 0.22, 0, 1);
          const bx = fs * 17;
          const by = -38 - u * 8;
          const txt = hog.greetHuffText || 'hmph';
          const bw = Math.max(34, txt.length * 5.6 + 6);
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = COL.bubbleBg;
          ctx.strokeStyle = COL.bubbleEdge;
          ctx.lineWidth = 1.0;
          roundedRectPath(bx - bw * 0.5, by - 7.5, bw, 15, 6.5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = COL.bubbleInk;
          ctx.font = `600 8.8px ${MONO}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(txt, bx, by + 0.4);
          ctx.restore();
        }
      }

      function draw(_, s) {
        const bf = clamp(hog.f, -1, 1);
        const ab = Math.abs(bf);
        const fs = bf >= 0 ? 1 : -1;

        ctx.save();
        ctx.translate(OX, OY);
        ctx.scale(s, s);

        /* loosely curled sleeping renderer */
        if (hog.sleepAmt > 0.5 && hog.ballAmt < 0.2) {
          drawSleep(bf);
          ctx.restore();
          return;
        }

        const ball = clamp(hog.ballAmt, 0, 1);
        const by = hog.bob * (1 - ball);
        const br = Math.sin(hog.br) * 0.36 * (1 - ball);
        const rustle = hog.rustleAmt * Math.sin(hog.rustlePhase) * 1.1;

        /* capped, upright, volume-preserving pulse (never distorts face!) */
        const sy = clamp(hog.sqY, 0.92, 1.08);
        const sx = 1 / Math.sqrt(sy);

        /* ground contact shadow */
        const airL = hog.air / s;
        const shScale = clamp(1 - airL / 45, 0.6, 1);
        ctx.fillStyle = COL.shadow;
        const shW = lerp(lerp(16, 22, ab), 15.5, ball);
        const shX = lerp(-1.0 * bf, 0, ball);
        ctx.beginPath();
        ctx.ellipse(shX, 1.1 + airL, shW * sx * shScale, 2.9 * shScale, 0, 0, TAU);
        ctx.fill();

        drawRollDust();

        const hasRock = Math.abs(hog.waddleRock) > 0.001;
        if (hasRock) {
          ctx.save();
          ctx.translate(0, -2);
          ctx.rotate(hog.waddleRock);
          ctx.translate(0, 2);
        }

        /* tiny legs retract completely when balling up */
        const legVis = clamp(1 - ball * 2.8, 0, 1);
        drawTinyLegs(bf, ab, legVis, hog.walk, true);

        /* solid opaque low pale belly base (recedes smoothly inside ball when ball -> 1) */
        if (ball < 0.72) {
          const bVis = clamp(1 - ball / 0.72, 0, 1);
          const bRx = lerp(13.5, 16.5, ab) * bVis;
          const bRy = 4.9 * bVis;
          ctx.save();
          ctx.scale(sx, sy);
          ctx.fillStyle = COL.belly;
          ctx.beginPath();
          ctx.ellipse(-2.0 * bf, -8.2 + by, bRx, bRy, 0, 0, TAU);
          ctx.fill();
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(-2.0 * bf, -8.2 + by, bRx, bRy, 0, 0, TAU);
          ctx.clip();
          ctx.fillStyle = COL.bellyShade;
          ctx.beginPath();
          ctx.ellipse(-2.0 * bf, -4.8 + by, bRx * 0.92, 2.0 * bVis, 0, 0, TAU);
          ctx.fill();
          ctx.restore();
          ctx.restore();
        }

        /* near tiny legs emerging just beneath the low belly */
        drawTinyLegs(bf, ab, legVis, hog.walk, false);

        /* spine coat (unified closed spiky path morphing seamlessly into full 360° rolling ball) */
        const cx = lerp(-3.8 * ab, 0, ball);
        const cy = lerp(-12.4 + by, -17.6, ball);
        const sleekFlat = hog.relaxAmt * (1 - ball);
        const rx = lerp(lerp(15.0, 18.6, ab) + sleekFlat * 0.55, 13.5, ball);
        const ry = lerp(lerp(11.8, 12.2, ab) + br - sleekFlat * 0.85, 13.5, ball);
        const aStart = lerp(lerp(0.10 * Math.PI, -0.18 * Math.PI, ab), 0.25 * Math.PI, ball);
        const aEnd = lerp(lerp(-1.10 * Math.PI, -1.16 * Math.PI, ab), -1.75 * Math.PI, ball);
        const baseSpH = lerp(3.55, 0.95, hog.relaxAmt);
        const spH = baseSpH + hog.bristleAmt * 0.85 + hog.prickFlash * 1.45 + Math.abs(rustle) * 0.45;
        const slant = -0.055 * ab * (1 - ball) * (1 - hog.bristleAmt * 0.8) * (1 + hog.relaxAmt * 2.1);

        ctx.save();
        ctx.scale(sx, sy);
        if (ball > 0.82 && Math.abs(hog.rollAng) > 0.002) {
          ctx.translate(0, -17.6);
          ctx.rotate(hog.rollAng);
          ctx.translate(0, 17.6);
        }
        ctx.scale(fs, 1);
        drawSpineLayers(cx + rustle * 0.4, cy, rx, ry, aStart, aEnd, spH, slant, ball, ab);

        /* carried keepsake stuck on the upper back spines (stays visible through half-curl, falls on full ball-up) */
        if (hog.cargo && ball < 0.78) {
          const itemX = lerp(0, -4.5, ab) * (1 - ball * 0.55);
          const cargoYOff = hog.cargo === 'apple' || hog.cargo === 'acorn' ? 1.8
            : hog.cargo === 'mushroom' ? 1.6
            : hog.cargo === 'berry' ? 1.2
            : 0.4;
          const itemY = lerp(-24.4 + by + br + sleekFlat * 0.7, cy - ry - 0.3, ball) - cargoYOff;
          const itemRot = lerp(0, -0.18, ab) + rustle * 0.08;
          drawCargoItem(hog.cargo, itemX, itemY, itemRot, 1);
          if (hog.greetGlintT > 0.02) {
            const gu = clamp(1 - hog.greetGlintT / 0.52, 0, 1);
            const gp = Math.sin(Math.PI * gu);
            ctx.save();
            ctx.globalAlpha = clamp(gp * 1.2, 0, 1);
            drawStar4(itemX + 6.2, itemY - 4.2, 3.6 * (0.4 + 0.6 * gp), hog.cargo === 'acorn' ? '#fff0a6' : COL.lime);
            ctx.restore();
          }
        }
        ctx.restore();

        /* falling leaf/apple/keepsake after a defensive ball-up */
        if (hog.dropped) {
          const d = hog.dropped;
          ctx.save();
          ctx.globalAlpha = clamp(1 - (d.t / d.life) * 0.85, 0, 1);
          drawCargoItem(d.kind, d.x, d.y, d.rot, 1);
          ctx.restore();
        }

        /* 2.5D pointed pale face when open, OR cautious peek face (nose + 1 eye) when peeking */
        if (ball < 0.58) {
          const faceVis = clamp(1 - ball / 0.58, 0, 1);
          drawFace(bf, ab, by, faceVis);
        } else if (hog.peekAmt > 0.04) {
          drawPeekFace(fs, hog.peekAmt);
        }

        if (hasRock) ctx.restore();

        drawGiftApple(bf, ab, by, s);
        drawSniffWisps(bf);
        drawGreetFx(bf);
        drawPrickFlash();
        drawForageBug(bf);
        drawOverlays(bf);

        ctx.restore();
      }

      /* click (mouse) or tap (touch) on the hedgehog -> instant defensive ball-up! */
      function onPointerDown(e) {
        if (hog.state === 'pickSad' || hog.state === 'pickCheer') return;
        /* on the picker, a press on a button under it is the visitor choosing (or the guard's), not a poke at it */
        if ((hog.pkOn || PICK_STATES.has(hog.state)) && _pkP.ok
          && e.clientX >= _pkP.l && e.clientX <= _pkP.r && e.clientY >= _pkP.t && e.clientY <= _pkP.b) return;
        if (hog.state === 'away' || hog.state === 'giftAway' || MSG_STATES.has(hog.state) || hog.state === 'fetchRoll' || hog.state === 'fetchUncurl') return;
        const isTouch = e.pointerType === 'touch';
        if (!isTouch && e.button !== 0) return;
        /* a click or tap on the offered apple takes it (checked before the ball-up hit on the hedgehog) */
        if (hog.state === 'giftOffer' && hog.giftApple === 'floor' && hog.st > 0.35
          && Math.hypot(e.clientX - hog.giftAX, e.clientY - giftAppleY()) < 13 * core.scale + (isTouch ? 14 : 6)) {
          giftTake(e.clientX, e.clientY);
          return;
        }
        const pad = isTouch ? 24 : 10;
        if (!hit(e.clientX, e.clientY, pad)) {
          if (GREET_ACTIVE.has(hog.state)) {
            hog.greetTarget = { x: e.clientX, y: e.clientY, src: 'tap' };
            hog.greetViewer = false;
            hog.look = { x: e.clientX, y: e.clientY };
            hog.lookT = hog.now;
          }
          if (core.talking) {
            _talkPt.x = e.clientX;
            _talkPt.y = e.clientY;
            _talkPt.src = 'tap';
            hog.talkTarget = _talkPt;
            hog.talkViewer = false;
            hog.talkSetAt = hog.now;
            hog.look = _talkPt;
            hog.lookT = hog.now;
          }
          return;
        }

        if (GREET_STATES.has(hog.state) || hog.greetEntering || (greet.pending && !isMessenger && !FETCH_STATES.has(hog.state))) {
          cancelGreeting();
          greet.done();
        }

        if (hog.state === 'ball' || hog.state === 'roll' || hog.state === 'rainCurl' || hog.state === 'rainRoll') {
          prick();
        } else {
          ball();
        }
      }

      return {
        pet: hog,
        decide,
        think,
        animate,
        draw,
        enter,
        onSurfaceLost,
        onPointerDown,
        onRain,
        /* the visitor chose another pet / chose this one again during the goodbye */
        sadLeave,
        cheer,
        /* handoff / picker switch / retire: nothing of the gift or the picker lingers */
        destroy() {
          cancelGift();
          pkStop();
          if (pkMo) pkMo.disconnect();
        },
        debug: {
          cat: hog,
          pz,
          startGreeting,
          messengerCall,
          fetchedArrival,
          sniff,
          ball,
          unroll,
          prick,
          boop,
          roll,
          leaf,
          count,
          sleep,
          huff,
          forage,
          rainHit,
          gift,
          pick,
          sad,
          cheer
        }
      };
    }
  });
})();
