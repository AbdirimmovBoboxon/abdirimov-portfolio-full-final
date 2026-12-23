/* Tulki: a clever, shy trickster fox that lives on the page.
   Long slim body, dark-socked legs, pointed snout with black nose, big dark-backed ears,
   amber eyes with vertical slits, and a big bushy white-tipped tail carried low and level.
   It peeks from behind cards, dives nose-first onto a still cursor, now and then sneaks off with the cursor
   in its mouth (glancing back over its shoulder) and hides it behind a box or buries it in the floor,
   bolts off-screen on sudden whips (returning from the other side),
   curls up with its tail over its nose, tracks the #gpspro cursor like a firefly, and is bolder
   (with faint eye-shine) at night. When the pet picker opens it trots over to put itself forward: front
   paws up on its own button with a nod, or up onto a rival's button with its brush draped over it. */
(() => {
  'use strict';
  const PC = window.PetCore;
  if (!PC || PC.reduced) return;

  const { TAU, rnd, clamp, lerp, damp, ease, chance, pickW } = PC;

  const COL = {
    fur: '#ad4218', far: '#7e2e0d', back: '#933814', frost: null,
    cream: '#f5efe4', creamFar: '#cfc7ba',
    sock: '#221f22', sockFar: '#161417',
    earBack: '#262123', earIn: '#f2e8dc',
    nose: '#171518', eye: '#e8a229', eyeGlow: '#ffd86b', pupil: '#121114',
    tailBase: '#a23d16', tailMid: '#ad4218', tailDark: '#382a26', tailTip: '#f7f3eb',
    dust: '#c9b393', shadow: 'rgba(0,0,0,0.30)', ink: '238,240,244', lime: '#c9ef5c', heart: '#ff8aa0',
    soil: '#7a5634', soilTop: '#94704a', soilDark: '#4f3721',
    bodyScale: 1, earScale: 1
  };

  /* one coat: the red fox everyone knows */
  const coatName = 'red';
  Object.assign(COL, {
    fur: '#ad4218', far: '#7e2e0d', back: '#933814', frost: null,
    cream: '#f5efe4', creamFar: '#cfc7ba',
    sock: '#221f22', sockFar: '#161417',
    earBack: '#262123', earIn: '#f2e8dc',
    nose: '#171518', eye: '#e8a229', eyeGlow: '#ffd86b', pupil: '#121114',
    tailBase: '#a23d16', tailMid: '#ad4218', tailDark: '#382a26', tailTip: '#f7f3eb',
    dust: '#c9b393', bodyScale: 1, earScale: 1
  });

  /* fox-local poses: facing +x, ground y = 0, up is negative.
     Longer, leaner body and taller, thinner legs than the cat. */
  const POSE = {
    stand:   { hx: -22, hy: -24,   sx: 18, sy: -25,   kx: 30, ky: -38,   bw: 8.5, legs: 1,    sit: 0, reach: 0,    ext: 0,    tilt: 0 },
    trot:    { hx: -23, hy: -23.5, sx: 19, sy: -24.5, kx: 32, ky: -36.5, bw: 8.3, legs: 1,    sit: 0, reach: 0,    ext: 0,    tilt: 0.04 },
    sit:     { hx: -9,  hy: -11.5, sx: 4,  sy: -32,   kx: 8,  ky: -47,   bw: 8.4, legs: 1,    sit: 1, reach: 0,    ext: 0,    tilt: 0 },
    loaf:    { hx: -18, hy: -10,   sx: 14, sy: -10.5, kx: 25, ky: -19,   bw: 8.7, legs: 0,    sit: 0, reach: 0,    ext: 0,    tilt: 0.06 },
    sleep:   { hx: -8,  hy: -10,   sx: 6,  sy: -10.5, kx: 8.5, ky: -13.5, bw: 9.6, legs: 0,   sit: 0, reach: 0,    ext: 0,    tilt: 0.16 },
    sneak:   { hx: -23, hy: -16,   sx: 18, sy: -13.5, kx: 31, ky: -19,   bw: 8.1, legs: 0.85, sit: 0, reach: 0.12, ext: 0,    tilt: -0.04 },
    freeze:  { hx: -22, hy: -22,   sx: 18, sy: -21,   kx: 31, ky: -31,   bw: 8.3, legs: 1,    sit: 0, reach: 0,    ext: 0,    tilt: 0.14 },
    crouch:  { hx: -20, hy: -14,   sx: 16, sy: -11,   kx: 28, ky: -16,   bw: 8.2, legs: 0.65, sit: 0, reach: 0,    ext: 0,    tilt: -0.08 },
    leap:    { hx: -20, hy: -24,   sx: 20, sy: -25,   kx: 30, ky: -36,   bw: 8.4, legs: 1,    sit: 0, reach: 0,    ext: 1,    tilt: -0.08 },
    dive:    { hx: -19, hy: -24,   sx: 19, sy: -25,   kx: 29, ky: -36,   bw: 8.4, legs: 1,    sit: 0, reach: 0,    ext: 1,    tilt: 0.04 },
    pin:     { hx: -18, hy: -26,   sx: 16, sy: -11,   kx: 27, ky: -12,   bw: 8.4, legs: 1,    sit: 0, reach: 0.12, ext: 0,    tilt: 0.30 },
    hold:    { hx: -19, hy: -14,   sx: 16, sy: -12,   kx: 27, ky: -16,   bw: 8.4, legs: 0.75, sit: 0, reach: 0.32, ext: 0,    tilt: 0.2 },
    carry:   { hx: -23, hy: -24,   sx: 19, sy: -26,   kx: 30, ky: -40,   bw: 8.3, legs: 1,    sit: 0, reach: 0,    ext: 0,    tilt: -0.06 },
    smug:    { hx: -9,  hy: -11.5, sx: 4,  sy: -33,   kx: 8,  ky: -48,   bw: 8.4, legs: 1,    sit: 1, reach: 0,    ext: 0,    tilt: -0.08 },
    peek:    { hx: -10, hy: -13,   sx: 5,  sy: -29,   kx: 10, ky: -43,   bw: 8.4, legs: 1,    sit: 1, reach: 0,    ext: 0,    tilt: 0.04 },
    dig:     { hx: -18, hy: -25,   sx: 15, sy: -11,   kx: 27, ky: -14,   bw: 8.2, legs: 1,    sit: 0, reach: 0.42, ext: 0,    tilt: 0.3 },
    sprint:  { hx: -21, hy: -22,   sx: 19, sy: -23,   kx: 31, ky: -32,   bw: 8.2, legs: 1,    sit: 0, reach: 0.1,  ext: 0.15, tilt: -0.08 },
    chase:   { hx: -15, hy: -21,   sx: 13, sy: -22,   kx: 21, ky: -33,   bw: 8.3, legs: 1,    sit: 0, reach: 0.08, ext: 0,    tilt: 0.18 },
    stretch: { hx: -18, hy: -27,   sx: 15, sy: -10,   kx: 28, ky: -14,   bw: 7.9, legs: 1,    sit: 0, reach: 1,    ext: 0,    tilt: -0.22 },
    flinch:  { hx: -20, hy: -13.5, sx: 16, sy: -11.5, kx: 23.5, ky: -15.5, bw: 8.4, legs: 0.62, sit: 0, reach: 0,  ext: 0,    tilt: 0.14 },
    /* reared up on its haunches, front paws held up on its own picker button */
    rear:    { hx: -9,  hy: -12,   sx: 10, sy: -38,   kx: 18, ky: -51,   bw: 8.3, legs: 1,    sit: 0.75, reach: 0,  ext: 0,    tilt: -0.1 }
  };
  /* how far ahead of the shoulder its front paws reach when reared up on its button */
  const REAR_PAW = 18;
  const PK = Object.keys(POSE.stand);

  /* fox tail angles: carried low and level behind (~pi = 3.14), never vertical like a cat's */
  const TAIL = {
    level:   { a0: 3.04, c: 0.03,  A: 0.13, w: 4.4, puff: 0.04 },
    sit:     { a0: 2.58, c: -0.20, A: 0.06, w: 1.8, puff: 0.06 },
    pleased: { a0: 2.74, c: -0.14, A: 0.32, w: 5.2, puff: 0.12 },
    tuck:    { a0: 3.10, c: 0.01,  A: 0.05, w: 2.6, puff: 0 },
    flag:    { a0: 4.02, c: 0.05,  A: 0.10, w: 6.0, puff: 0.16 },
    stream:  { a0: 3.14, c: 0.0,   A: 0.07, w: 9.5, puff: 0.22 },
    chase:   { a0: 4.18, c: -0.32, A: 0.34, w: 9.2, puff: 0.24 },
    sleep:   { a0: 2.55, c: -0.34, A: 0,    w: 1.0, puff: 0.12 },
    /* hanging low behind, the tip dragging along the ground */
    drag:    { a0: 2.45, c: 0.10,  A: 0.04, w: 1.6, puff: 0 }
  };

  const ST = {
    away:       ['stand',   'level'],
    walk:       ['trot',    'level'],
    sit:        ['sit',     'sit'],
    loaf:       ['loaf',    'sit'],
    sleep:      ['sleep',   'sleep'],
    stretch:    ['stretch', 'flag'],
    prejump:    ['crouch',  'tuck'],
    jump:       ['leap',    'stream'],
    land:       ['crouch',  'level'],
    shyStep:    ['trot',    'tuck'],
    peekSprint: ['sprint',  'stream'],
    peekDash:   ['leap',    'stream'],
    peekHide:   ['peek',    'sit'],
    peekOut:    ['peek',    'sit'],
    peekFlat:   ['crouch',  'tuck'],
    peekFlatUp: ['freeze',  'tuck'],
    diveFreeze: ['freeze',  'tuck'],
    diveCrouch: ['crouch',  'tuck'],
    diveArc:    ['dive',    'stream'],
    divePin:    ['pin',     'flag'],
    diveHold:   ['hold',    'pleased'],
    heistSneak: ['sneak',   'tuck'],
    heistGrab:  ['crouch',  'tuck'],
    heistSmug:  ['smug',    'pleased'],
    stealSneak:    ['sneak',   'tuck'],
    stealGlance:   ['sneak',   'tuck'],
    stealTuck:     ['hold',    'tuck'],
    stealDig:      ['dig',     'flag'],
    stealCover:    ['hold',    'level'],
    stealInnocent: ['sit',     'sit'],
    stealFetch:    ['hold',    'level'],
    stealGive:     ['trot',    'pleased'],
    stealCaught:   ['freeze',  'tuck'],
    stealBolt:     ['sprint',  'stream'],
    stealSheepish: ['sit',     'sit'],
    stealStartle:  ['freeze',  'flag'],
    stealSulk:     ['sit',     'sit'],
    flee:       ['sprint',  'stream'],
    tilt:         ['sit',     'sit'],
    tailChase:    ['chase',   'chase'],
    dig:          ['dig',     'flag'],
    greetWait:    ['peek',    'sit'],
    greetPeek:    ['peek',    'sit'],
    greetEmerge:  ['trot',    'level'],
    greetStartle: ['crouch',  'stream'],
    greetSniff:   ['stand',   'tuck'],
    greetTrot:    ['trot',    'flag'],
    greetBound:   ['leap',    'pleased'],
    greetSettle:  ['sit',     'pleased'],
    fetchHello:   ['smug',    'pleased'],
    msgReact:     ['stand',   'flag'],
    msgCall:      ['stand',   'flag'],
    msgBound:     ['leap',    'stream'],
    rainFlinch:   ['flinch',  'tuck'],
    rainDash:     ['leap',    'stream'],
    rainLook:     ['stand',   'level'],
    pickWait:     ['sit',     'pleased'],
    pickMe:       ['rear',    'pleased'],
    pickCover:    ['stand',   'level'],
    pickHey:      ['freeze',  'flag'],
    pickTry:      ['crouch',  'tuck'],
    pickWhine:    ['sit',     'tuck'],
    pickSad:      ['sneak',   'drag'],
    pickCheer:    ['crouch',  'pleased']
  };

  const PEEK_SEL = '.shot, .telemetry, .me, main h2, main h1, .chips, .stat';
  const FLIGHT = new Set(['jump', 'diveArc', 'peekDash', 'peekHide', 'peekOut', 'greetWait', 'greetPeek', 'greetEmerge', 'msgBound', 'rainDash']);
  const MOVE = new Set(['walk', 'heistSneak', 'flee', 'shyStep', 'peekSprint', 'greetEmerge', 'greetStartle', 'greetTrot', 'stealSneak', 'stealBolt', 'stealGive', 'pickSad']);
  const GREET_ACTIVE = new Set(['greetPeek', 'greetEmerge', 'greetStartle', 'greetSniff', 'greetTrot', 'greetBound', 'greetSettle', 'fetchHello']);
  const GREET_STATES = new Set(['greetWait', 'greetPeek', 'greetEmerge', 'greetStartle', 'greetSniff', 'greetTrot', 'greetBound', 'greetSettle', 'fetchHello']);
  const MSG_STATES = new Set(['msgReact', 'msgCall', 'msgBound']);
  const BUSY = new Set([
    'away', 'prejump', 'jump', 'land', 'shyStep',
    'peekSprint', 'peekDash', 'peekHide', 'peekOut', 'peekFlat', 'peekFlatUp',
    'diveFreeze', 'diveCrouch', 'diveArc', 'divePin', 'diveHold',
    'heistSneak', 'heistGrab', 'heistSmug',
    'stealSneak', 'stealGlance', 'stealTuck', 'stealDig', 'stealCover', 'stealInnocent', 'stealFetch', 'stealGive',
    'stealCaught', 'stealBolt', 'stealSheepish', 'stealStartle', 'stealSulk',
    'flee', 'tailChase', 'dig', 'stretch',
    'greetWait', 'greetPeek', 'greetEmerge', 'greetStartle', 'greetSniff', 'greetTrot', 'greetBound', 'greetSettle', 'fetchHello',
    'msgReact', 'msgCall', 'msgBound',
    'rainFlinch', 'rainDash', 'rainLook',
    'pickWait', 'pickMe', 'pickCover', 'pickHey', 'pickTry', 'pickWhine', 'pickSad', 'pickCheer'
  ]);
  const REST = new Set(['sit', 'loaf', 'tilt']);
  /* the pet picker: its states, the states its trip there may pass through, and the button order */
  const PICK_STATES = new Set(['pickWait', 'pickMe', 'pickCover', 'pickHey', 'pickTry', 'pickWhine', 'pickSad', 'pickCheer']);
  const PICK_FLOW = new Set(['pickWait', 'pickMe', 'pickCover', 'pickHey', 'pickTry', 'walk', 'prejump', 'jump', 'land']);
  const PICK_IDS = ['cat', 'fox', 'dog', 'hedgehog', 'owl'];
  /* the brush draped down over the face of a rival's button (fox-local units, ground y = 0, below is +) */
  const DRAPE_X = [0, -34, -30, -17, -3];
  const DRAPE_Y = [0, -6, 13, 28, 37];
  /* the sneaky cursor theft: every state it may pass through while it holds or has stashed the cursor
     (anything else taking over drops the carry and gives a stashed cursor back) */
  const STEAL_FLOW = new Set([
    'heistSneak', 'heistGrab', 'heistSmug',
    'stealSneak', 'stealGlance', 'stealTuck', 'stealDig', 'stealCover', 'stealInnocent', 'stealFetch', 'stealGive',
    'walk', 'prejump', 'jump', 'land', 'sit', 'loaf', 'tilt'
  ]);
  /* theft states that steer the head themselves */
  const STEAL_HEAD = new Set(['stealGlance', 'stealInnocent', 'stealSheepish', 'stealCaught', 'stealStartle', 'stealSulk',
    'stealTuck', 'stealDig', 'stealCover', 'stealFetch']);
  /* page boxes it may tuck the cursor behind */
  const HIDE_SEL = '.about .stat, .about .me, .shot';
  const SAY_STAND = 64;
  const SAY_SIT = 74;

  /* pre-allocated tail spine/perimeter scratch arrays (zero per-frame heap allocs) */
  const TN = 5;
  const tSX = new Float32Array(TN), tSY = new Float32Array(TN);
  const tUX = new Float32Array(TN), tUY = new Float32Array(TN);
  const tLX = new Float32Array(TN), tLY = new Float32Array(TN);
  const TAIL_R = [3.2, 6.2, 7.6, 5.5, 0.7];

  PC.start({
    id: 'fox',
    className: 'fox',
    voice: 'Yip-yip',
    sayY: SAY_SIT,
    rainTop: 54,
    rainHalf: 44,
    width: 300,
    /* room below the paws for the brush draped over a picker button */
    height: 290,
    ox: 150,
    oy: 215,
    jumpUp: 245,
    jumpDown: 290,
    jumpGap: 340,
    defaultSpeed: 64,
    enterSpeed: 92,
    flightStates: FLIGHT,
    moveStates: MOVE,
    offscreenStates: new Set(['flee', 'msgBound', 'pickSad']),
    trackBoxes: true,
    purrText: '',
    colors: { ink: COL.ink, lime: COL.lime, heart: COL.heart },
    setup(core) {
      const {
        ctx, OX, OY, FLOOR, M, cursor, set, next, trip, goAway, dropToFloor,
        watchSurface, launch, stepArc, onScreen, visible, route, box, clipOutside, carry, puff, disc,
        memory, greet, say, line, handoff, role, entry
      } = core;

      const isMessenger = role === 'messenger';
      const isFetched = !!(entry && entry.handoff);

      /* long-term taming: shyness thresholds relax gradually with familiarity (fam === 0 or messenger preserves exact stranger values) */
      const tame = isMessenger ? 0 : clamp(memory.fam / 8, 0, 1);
      const petCalmMin = lerp(0.55, 0.24, tame);
      const petMaxRoll = () => rnd(4, 7) + tame * 5;
      const TRINKETS = ['key', 'star', 'button'];

      const fox = core.createPet({
        coat: coatName,
        now: 0,
        hourOverride: null,
        hang: 0, yaw: 1, pitchY: 0, eyeX: 0, eyeY: 0, open: 1, dil: 0.25, ear: 0, earAsym: 0, earFlat: 0, twitch: 0,
        bodyRot: 0, kick: 0, digPhase: 0, tt: 0,
        blinkAt: 0, blinkTo: 0, calmTo: 0, pleasedTo: 0, tiltTo: 0, tiltDir: 1,
        diveCool: 0, heistCool: 0, peekCool: 0, gpsMoveCool: 0,
        pet: 0, petMax: petMaxRoll(), hearted: false,
        fleeDir: 1, returnSide: null,
        peekEl: null, peekSurf: null, peekCover: null, peekProg: 0, peekTarget: 0, peekDuckedAt: 0,
        diveTarget: null, diveHadBusy: false,
        heistTarget: { x: 0, y: 0 }, heisting: false, wide: 0,
        /* the sneaky theft: phase '' | carry | stash | left | fetch | give; where it hid the cursor and how */
        steal: {
          phase: '', kind: '', force: '', forced: false, snatched: false, hop: 0, side: 1, dir: 1, glances: 0, dash: false,
          stashed: false, el: null, edge: 0, x: 0, y: 0, sx: 0, face: 1, rect: { x0: 0, y0: 0, x1: 0, y1: 0 },
          stashAt: 0, fetchAt: 0, swishAt: 0, peekAt: 0, peekSpot: false, flick2: false,
          moundOn: false, mound: 0, mx: 0, my: 0, react: ''
        },
        chaseFlips: 0, chaseFlipAt: 0,
        gpsMode: false,
        /* returning-visitor greeting, talking, messenger & fetched state */
        greetEntering: false, greetTarget: null, greetMode: null, greetDir: 1,
        greetChattered: false, greetNoticed: false, greetHadTrinket: false, greetSaid: false,
        greetAwayDir: 1, greetBrake: 0,
        talkTarget: { active: false, x: 0, y: 0, src: 'viewer' }, talkT0: 0, wasTalking: false,
        fetchTrot: false, fetchDone: false, fetchActive: isFetched,
        msgEntering: false, msgTarget: null, msgSide: 'left', msgExitDir: -1,
        msgCalled: false, msgCallAt: 0, msgLeaving: false, msgHandedOff: false,
        bound: { x0: 0, y0: 0, x1: 0, y1: 0, A: 36, T: 0.34, u: 0, pause: 0, dropping: false },
        rainDash: { x0: 0, y0: 0, x1: 0, y1: 0, tx: 0, targetSurf: null, A: 24, T: 0.24, u: 0, pause: 0, hopsLeft: 0, dir: 1, dropping: false },
        rainX: 0, rainAway: 1, rainWaryUntil: 0, rainOverlayT: 0, rainOverlayAmt: 0, rainWakeJump: false,
        peekEdge: 0, peekSlide: 0, emerge: null,
        tailFlick: 0, tailSweep: 1, sniffAmt: 0,
        trinket: { active: false, kind: 'key', carried: false, x: 0, y: 0, x0: 0, y0: 0, t: 0, dur: 6.2, rot: 0, dir: 1, surf: null },
        n: { energy: rnd(0.55, 0.9), bored: 0.25, calm: lerp(0.32, 0.56, tame) }
      });
      if (isFetched) fox.dur = 0.25;
      const pz = { ...POSE.stand };
      const tl = { ...TAIL.level };
      let liveT = 0;

      /* the pet picker, as the fox plays it. phase: '' | go (coming over) | try (hopping up at it, out of reach)
         | move (to another button) | at (there). mode: floor (paws up on its button from the floor) | perch (on top
         of its own button) | cover (on a rival's button, brush draped over it). Button and panel rects are read
         every ~200 ms into these boxes; each button top is also a surface it can jump onto. */
      const pk = {
        on: false, phase: '', mode: '', target: null, tried: false, block: null,
        simOn: false, simHover: null,
        hv: null, hvAt: 0, offAt: 0, readAt: 0, goAt: 0, deadline: 0, scrollY: 0, lastSY: 0,
        tries: 0, tryH: 0, sx: 0, side: -1, face: 1, pawY: -42, dest: null, dash: false,
        drape: 0, flick: 0, caught: false, catchAt: -1e9, sayAt: 0, guardOn: false,
        sad: false, sadEnd: 0, sadDir: 1, sadSpd: 0, sadX: 0, sadY: 0, cheered: false,
        rects: {}, surfs: {}, lost: false, lastT: 0,
        panel: { x0: 0, y0: 0, x1: 0, y1: 0 }
      };
      for (const id of PICK_IDS) {
        const R = pk.rects[id] = { x0: 0, y0: 0, x1: 0, y1: 0, s: { x0: 0, x1: 0, y: 0 } };
        pk.surfs[id] = { pick: id, floor: false, el: null, rect: () => R.s };
      }

      function setTalkTarget(x, y, src) {
        const tt = fox.talkTarget;
        tt.active = true;
        tt.x = x;
        tt.y = y;
        tt.src = src;
      }

      function sayGreeting(key, y) {
        if (fox.greetSaid) return;
        fox.greetSaid = true;
        const t = fox.greetTarget;
        if (t) {
          setTalkTarget(t.x, t.y, t.src || 'cursor');
        } else {
          const cp = cursor.pos();
          if (cp) setTalkTarget(cp.x, cp.y, 'cursor');
          else setTalkTarget(fox.x, Math.max(core.headerB + 40, fox.y - 160 * core.scale), 'viewer');
        }
        fox.talkT0 = fox.now || performance.now();
        say(key, { y: y != null ? y : SAY_SIT });
      }

      function isNight() {
        const h = fox.hourOverride != null ? fox.hourOverride : core.hour();
        return h >= 20 || h < 6;
      }
      function sc() { return core.scale * COL.bodyScale; }

      function headW() {
        const s = sc();
        const slideX = fox.peekEdge ? fox.peekEdge * fox.peekSlide * s : 0;
        return { x: fox.x + slideX + fox.f * s * pz.kx, y: fox.y + s * (pz.ky + fox.bob * 0.6) };
      }
      function mouthW() {
        const s = sc();
        const slideX = fox.peekEdge ? fox.peekEdge * fox.peekSlide * s : 0;
        const yaw = clamp(fox.yaw, -1, 1), th = yaw * 1.15;
        const tipX = 16.5 * Math.sin(th), tipY = 2.0 + fox.pitchY * 0.9;
        const c = Math.cos(fox.hang), sn = Math.sin(fox.hang);
        let lx = fox.f * pz.kx + tipX * c - tipY * sn;
        let ly = pz.ky + fox.bob * 0.6 + tipX * sn + tipY * c;
        if (Math.abs(fox.bodyRot) > 0.004) {
          const fs = fox.f >= 0 ? 1 : -1;
          const pivX = ((pz.hx + pz.sx) * 0.5) * fox.f, pivY = (pz.hy + pz.sy) * 0.5;
          const rc = Math.cos(fox.bodyRot * fs), rs = Math.sin(fox.bodyRot * fs);
          const dx = lx - pivX, dy = ly - pivY;
          lx = pivX + dx * rc - dy * rs;
          ly = pivY + dx * rs + dy * rc;
        }
        return { x: fox.x + slideX + lx * s, y: fox.y + ly * s };
      }
      function holdPos() {
        const fs = fox.f >= 0 ? 1 : -1, s = sc();
        return { x: fox.x + fs * s * (pz.kx + 11), y: fox.y - 3 * s };
      }
      function hit(x, y, pad = 6) {
        const fs = fox.f >= 0 ? 1 : -1, s = sc();
        const slideX = fox.peekEdge ? fox.peekEdge * fox.peekSlide * s : 0;
        const bx = fox.x + slideX;
        const a = bx + fs * s * (pz.hx - pz.bw - 4), b = bx + fs * s * (pz.kx + 15);
        return x >= Math.min(a, b) - pad && x <= Math.max(a, b) + pad
          && y >= fox.y + s * (Math.min(pz.ky, pz.sy) - 16 * COL.earScale) - pad && y <= fox.y + 4;
      }

      /* cancel any active carry/peek before transitioning to an interrupting behaviour */
      function resetAction() {
        pickStop();
        stealCleanup();
        if (carry.active) carry.drop();
        if (GREET_STATES.has(fox.state) || fox.greetEntering) {
          cancelGreeting();
          greet.done();
        }
        if (fox.peekEl) {
          const sf = fox.peekSurf, r = sf && sf.rect();
          if (r && r.y > core.headerB + 35 && r.y < innerHeight - 10) {
            fox.surf = sf;
            fox.x = clamp(fox.x, r.x0 + 16, r.x1 - 16);
            fox.y = fox.gy = r.y;
          } else {
            const F = FLOOR.rect();
            fox.surf = FLOOR;
            fox.x = clamp(fox.x, F.x0 + 28, F.x1 - 28);
            fox.y = fox.gy = F.y;
          }
        }
        fox.heisting = false;
        fox.fetchTrot = false;
        fox.msgEntering = false;
        fox.msgTarget = null;
        fox.msgLeaving = false;
        fox.bound.dropping = false;
        fox.rainDash.dropping = false;
        fox.rainWakeJump = false;
        fox.rainOverlayT = 0;
        fox.rainOverlayAmt = 0;
        fox.peekEl = null;
        fox.peekSurf = null;
        fox.peekCover = null;
        fox.peekProg = 0;
        fox.peekEdge = 0;
        fox.peekSlide = 0;
        fox.emerge = null;
        fox.bodyRot = 0;
        fox.kick = 0;
        fox.plan = [];
      }
      /* for debug cue functions: make sure the fox is visible on-screen before running the cue */
      function ensureOnScreen() {
        if (fox.state === 'away') {
          const F = FLOOR.rect();
          fox.surf = FLOOR;
          fox.x = clamp(innerWidth * 0.38, F.x0 + 60, F.x1 - 60);
          fox.y = fox.gy = F.y;
          fox.air = 0;
          fox.dir = fox.f = fox.yaw = 1;
          Object.assign(pz, POSE.stand);
        }
      }

      function hideDepthFor() {
        return (62 + Math.max(0, COL.earScale - 1) * 18) * sc();
      }

      /* find a visible, unobstructed card/heading edge with enough room above and below for greeting peek */
      function findGreetCover() {
        const W = innerWidth, H = innerHeight, s = sc(), SCALE = core.scale;
        const hideD = hideDepthFor();
        let best = null, bestScore = 1e9;
        for (const el of document.querySelectorAll(PEEK_SEL)) {
          const b = box(el);
          if (!b || b.width < 72 || b.height < 36) continue;
          if (b.top < core.headerB + 66 * SCALE || b.top + hideD > H - 10) continue;
          if (b.right < 70 || b.left > W - 70) continue;
          const sf = core.surf(el);
          const r = sf.rect();
          if (!r || r.x1 - r.x0 < 56) continue;
          const lo = Math.max(36, Math.max(b.left + 32 * s, r.x0 + 18));
          const hi = Math.min(W - 36, Math.min(b.right - 32 * s, r.x1 - 18));
          if (hi <= lo + 8) continue;
          const mid = (lo + hi) * 0.5;
          if (!core.clear(sf, mid)) continue;
          const cx = clamp(lerp(mid, W * 0.5, 0.35), lo, hi);
          const cardBonus = /^H[1-2]$/.test(el.tagName) ? 35 : 0;
          const shortPenalty = b.height < 64 * s ? 110 : 0;
          const score = Math.abs(cx - W * 0.5) * 0.45 + Math.abs(b.top - H * 0.54) * 0.55 + cardBonus + shortPenalty;
          if (score < bestScore) { bestScore = score; best = { el, sf, b, x: cx }; }
        }
        return best;
      }

      function rollTrinket() {
        if (isMessenger || !memory.returning || memory.fam < 7) return;
        const last = memory.meta.trinketAt;
        if (last == null || memory.total < last || (memory.total - last >= 1 && chance(0.65))) {
          const tk = fox.trinket;
          tk.active = true;
          tk.carried = true;
          tk.kind = TRINKETS[Math.floor(Math.random() * TRINKETS.length)];
          tk.t = 0;
          tk.dur = 6.2;
          tk.dir = fox.dir;
          tk.surf = fox.surf;
          memory.save({ trinketAt: memory.total });
        }
      }

      function dropTrinket() {
        const tk = fox.trinket;
        if (!tk.active || !tk.carried) return;
        const s = sc(), m = mouthW(), r = fox.surf.rect() || FLOOR.rect();
        const fs = fox.f >= 0 ? 1 : -1;
        tk.carried = false;
        tk.t = 0;
        tk.dur = 6.2;
        tk.x0 = m.x;
        tk.y0 = m.y;
        tk.x = clamp(fox.x + fs * 24 * s, r.x0 + 18, r.x1 - 18);
        tk.y = fox.gy;
        tk.dir = fs;
        tk.rot = fs * 0.14;
        tk.surf = fox.surf;
        fox.greetHadTrinket = true;
      }

      function cancelGreeting() {
        if (fox.trinket.active && fox.trinket.carried) dropTrinket();
        if (fox.peekEl) {
          const sf = fox.peekSurf, r = sf && sf.rect();
          fox.peekEl = null;
          fox.peekSurf = null;
          if (r && r.y > core.headerB + 35 && r.y < innerHeight - 10) {
            fox.surf = sf;
            fox.x = clamp(fox.x, r.x0 + 16, r.x1 - 16);
            fox.y = fox.gy = r.y;
          } else {
            const F = FLOOR.rect();
            fox.surf = FLOOR;
            fox.x = clamp(fox.x, F.x0 + 28, F.x1 - 28);
            fox.y = fox.gy = F.y;
          }
        }
        if (fox.peekEdge !== 0) {
          const F = FLOOR.rect();
          fox.x = clamp(fox.x, F.x0 + 30, F.x1 - 30);
          fox.peekEdge = 0;
          fox.peekSlide = 0;
        }
        fox.greetEntering = false;
        fox.fetchTrot = false;
        fox.greetTarget = null;
        fox.greetMode = null;
        fox.greetChattered = false;
        fox.greetNoticed = false;
        fox.greetHadTrinket = false;
        fox.greetSaid = false;
        fox.greetBrake = 0;
        fox.emerge = null;
        fox.tailFlick = 0;
        fox.tailSweep = 1;
        fox.sniffAmt = 0;
        fox.air = 0;
        fox.bodyRot = 0;
        fox.plan = [];
      }

      function startMessenger(target) {
        ensureOnScreen();
        resetAction();
        cursor.release();
        const SCALE = core.scale, now = fox.now || performance.now();
        const cp = cursor.pos();
        const gt = target || (cp
          ? { x: cp.x, y: cp.y, src: 'cursor' }
          : { x: fox.x, y: Math.max(core.headerB + 40, fox.y - 160 * SCALE), src: 'viewer' });
        greet.done();
        fox.msgEntering = false;
        fox.msgTarget = gt;
        fox.msgSide = fox.x < innerWidth * 0.5 ? 'left' : 'right';
        fox.msgExitDir = fox.msgSide === 'left' ? -1 : 1;
        fox.msgCalled = false;
        fox.msgCallAt = 0;
        fox.msgLeaving = false;
        fox.msgHandedOff = false;
        fox.vx = 0;
        fox.air = 0;
        if (gt.src !== 'viewer' && Math.abs(gt.x - fox.x) > 10 * SCALE) {
          fox.dir = Math.sign(gt.x - fox.x);
        }
        fox.look = { x: gt.x, y: gt.y };
        fox.lookT = now;
        fox.tiltDir = fox.dir >= 0 ? 1 : -1;
        const h = headW();
        puff('!', clamp(h.x, 22, innerWidth - 22), h.y - 16 * SCALE, 0.8);
        set('msgReact', 0.55);
        return true;
      }

      function launchMsgLeap(first) {
        const s = core.scale;
        const dir = fox.msgExitDir;
        const F = FLOOR.rect();
        const b = fox.bound;
        b.x0 = fox.x;
        b.y0 = fox.y;
        const leapDist = 148 * s;
        b.x1 = fox.x + dir * leapDist;
        if (fox.surf.floor) {
          b.y1 = F.y;
          b.dropping = false;
          b.A = 36 * s;
          b.T = 0.34;
        } else {
          const r = fox.surf.rect();
          const staysOn = r && b.x1 >= r.x0 + 10 && b.x1 <= r.x1 - 10;
          if (staysOn) {
            b.y1 = r.y;
            b.dropping = false;
            b.A = 34 * s;
            b.T = 0.34;
          } else {
            fox.surf = FLOOR;
            const offAlready = (dir < 0 && b.x1 < -105 * s) || (dir > 0 && b.x1 > innerWidth + 105 * s);
            b.y1 = offAlready ? Math.min(F.y, fox.y + 70 * s) : F.y;
            b.dropping = b.y1 > fox.y + 18 * s;
            const dy = Math.max(0, b.y1 - fox.y);
            b.A = clamp(28 * s + dy * 0.08, 28 * s, 68 * s);
            b.T = clamp(0.36 + Math.sqrt(dy + leapDist * 0.5) / 36, 0.36, 0.62);
          }
        }
        b.u = 0;
        b.pause = first ? 0.08 : 0.055;
        fox.dir = dir;
      }

      function startMsgBound() {
        cursor.release();
        fox.msgLeaving = true;
        fox.dir = fox.msgExitDir;
        fox.look = null;
        fox.plan = [];
        launchMsgLeap(true);
        set('msgBound', 6.5);
      }

      function enterFetched(fromSide) {
        const left = fromSide === 'left';
        const F = FLOOR.rect();
        fox.surf = FLOOR;
        fox.air = 0;
        fox.bodyRot = 0;
        fox.peekEl = null;
        fox.peekSurf = null;
        fox.peekEdge = 0;
        fox.peekSlide = 0;
        fox.emerge = null;
        fox.tailFlick = 0;
        fox.tailSweep = 1;
        fox.x = left ? -75 : innerWidth + 75;
        fox.y = fox.gy = F.y;
        fox.dir = fox.f = fox.yaw = left ? 1 : -1;
        Object.assign(pz, POSE.trot);
        if (memory.returning) rollTrinket();
        fox.greetEntering = true;
        fox.fetchTrot = true;
        fox.fetchActive = true;
        const destX = left
          ? rnd(Math.min(F.x0 + 85, innerWidth * 0.35), Math.max(F.x0 + 85, innerWidth * 0.42))
          : rnd(Math.min(innerWidth * 0.58, F.x1 - 85), Math.max(innerWidth * 0.58, F.x1 - 85));
        fox.plan = [
          { t: 'walk', x: clamp(destX, F.x0 + 65, F.x1 - 65), spd: 155 },
          { t: 'do', s: 'greetWait', d: 2.6 }
        ];
        next();
      }

      function startFetched(from) {
        const side = from === 'right' ? 'right' : from === 'left' ? 'left' : (entry && entry.from === 'right' ? 'right' : 'left');
        cursor.release();
        resetAction();
        fox.fetchDone = true;
        fox.fetchActive = true;
        fox.msgHandedOff = false;
        greet.pending = true;
        greet.since = 0;
        enterFetched(side);
        return true;
      }

      function startGreeting(target) {
        if (!target) return false;
        const SCALE = core.scale, now = fox.now || performance.now();
        stealCleanup();
        if (carry.active) carry.drop();
        fox.plan = [];
        fox.greetEntering = false;
        fox.fetchTrot = false;
        fox.greetTarget = target;
        fox.greetChattered = false;
        fox.greetNoticed = false;
        fox.greetHadTrinket = false;
        fox.greetSaid = false;
        fox.greetBrake = 0;
        fox.emerge = null;
        fox.tailFlick = 0;
        fox.tailSweep = 1;
        fox.sniffAmt = 0;
        fox.air = 0;
        fox.vx = 0;

        if (target.src !== 'viewer' && Math.abs(target.x - fox.x) > 10 * SCALE) {
          fox.dir = Math.sign(target.x - fox.x);
        }
        fox.greetDir = fox.dir;
        fox.look = { x: target.x, y: target.y };
        fox.lookT = now;
        fox.tiltDir = fox.dir >= 0 ? 1 : -1;

        if (!memory.returning) {
          fox.greetMode = 'fetchHello';
          fox.pleasedTo = now + 2200;
          fox.tailSweep = 0;
          sayGreeting('hello', SAY_SIT);
          set('fetchHello', 1.45);
          return true;
        }

        fox.greetMode = memory.longing === 'long' ? 'long'
          : memory.tier >= 3 ? 'tier3'
          : memory.tier === 2 ? 'tier2'
          : 'tier1';

        if (fox.greetMode === 'long') {
          /* react like a stranger first: pick a bolt direction with room to stride and brake */
          const r = fox.surf.rect() || FLOOR.rect();
          const wantAway = target.src !== 'viewer' && Math.abs(target.x - fox.x) > 14 * SCALE
            ? -Math.sign(target.x - fox.x)
            : -fox.dir;
          const spaceRight = r.x1 - fox.x, spaceLeft = fox.x - r.x0;
          let away = wantAway || 1;
          if (away > 0 && spaceRight < 85 * SCALE && spaceLeft > spaceRight) away = -1;
          else if (away < 0 && spaceLeft < 85 * SCALE && spaceRight > spaceLeft) away = 1;
          fox.greetAwayDir = away;
          fox.dir = away;
          fox.look = null;
          set('greetStartle', 0.88);
          return true;
        }

        if (fox.greetMode === 'tier3') {
          /* devoted fox: raise calm at once so it does not bolt and lets you pet it immediately */
          fox.n.calm = Math.max(fox.n.calm, 0.78);
          const h = headW();
          puff('!', h.x, h.y - 16 * SCALE, 0.82);
          startGreetTrot();
          return true;
        }

        /* tier 1 (subtle, stays behind cover longer) & tier 2 (full cover peek -> recognition) */
        set('greetPeek', fox.greetMode === 'tier1' ? 0.92 : 0.78);
        return true;
      }

      function startGreetEmerge() {
        const s = sc(), SCALE = core.scale, t = fox.greetTarget;
        const isT1 = fox.greetMode === 'tier1';

        if (fox.peekEl && fox.peekSurf) {
          const b = box(fox.peekEl), r = fox.peekSurf.rect();
          if (b && r) {
            const lo = r.x0 + 18, hi = r.x1 - 18;
            let stepDir = fox.greetDir;
            if (t && t.src !== 'viewer' && Math.abs(t.x - fox.x) > 16 * SCALE) {
              stepDir = Math.sign(t.x - fox.x);
            } else if (Math.abs((lo + hi) * 0.5 - fox.x) > 12 * SCALE) {
              stepDir = Math.sign((lo + hi) * 0.5 - fox.x);
            }
            const stepDist = (isT1 ? 32 : 48) * s;
            let x1 = clamp(fox.x + stepDir * stepDist, lo, hi);
            if (isT1 && t && t.src !== 'viewer') {
              const keepBack = 145 * SCALE;
              if (Math.abs(t.x - x1) < keepBack) {
                const safeX = t.x - (Math.sign(t.x - fox.x) || stepDir) * keepBack;
                x1 = clamp(Math.abs(safeX - fox.x) < stepDist ? safeX : fox.x + Math.sign(safeX - fox.x) * stepDist, lo, hi);
              }
            }
            fox.emerge = { mode: 'card', x0: fox.x, y0: fox.y, x1, cleared: false };
            fox.dir = Math.abs(x1 - fox.x) > 4 ? Math.sign(x1 - fox.x) : fox.greetDir;
            set('greetEmerge', isT1 ? 0.64 : 0.60);
            return;
          }
          fox.peekEl = null;
          fox.peekSurf = null;
        }

        if (fox.peekEdge !== 0) {
          const F = FLOOR.rect();
          const inDir = -fox.peekEdge;
          const dist = (isT1 ? 42 : 82) * s;
          let x1 = clamp(fox.x + inDir * dist, F.x0 + 28, F.x1 - 28);
          if (isT1 && t && t.src !== 'viewer' && Math.abs(t.x - x1) < 145 * SCALE) {
            x1 = clamp(fox.x + inDir * 28 * s, F.x0 + 24, F.x1 - 24);
          }
          fox.emerge = { mode: 'edge', x0: fox.x, x1, slide0: fox.peekSlide };
          fox.dir = inDir;
          set('greetEmerge', isT1 ? 0.62 : 0.58);
          return;
        }

        const r = fox.surf.rect() || FLOOR.rect();
        const stepDir = t && t.src !== 'viewer' && Math.abs(t.x - fox.x) > 16 * SCALE ? Math.sign(t.x - fox.x) : fox.greetDir;
        const dist = (isT1 ? 30 : 46) * s;
        let x1 = clamp(fox.x + stepDir * dist, r.x0 + 20, r.x1 - 20);
        if (isT1 && t && t.src !== 'viewer' && Math.abs(t.x - x1) < 145 * SCALE) {
          x1 = clamp(fox.x, r.x0 + 20, r.x1 - 20);
        }
        fox.emerge = { mode: 'open', x0: fox.x, x1 };
        fox.dir = Math.abs(x1 - fox.x) > 4 ? Math.sign(x1 - fox.x) : fox.greetDir;
        set('greetEmerge', isT1 ? 0.56 : 0.48);
      }

      function startGreetTrot() {
        const SCALE = core.scale, t = fox.greetTarget, r = fox.surf.rect() || FLOOR.rect();
        const isLong = fox.greetMode === 'long';
        const stopDist = isLong ? 68 * SCALE : 58 * SCALE;
        const maxStep = isLong ? 115 * SCALE : 132 * SCALE;
        const spd = isLong ? 88 : 114;
        const maxDur = isLong ? 0.94 : 0.96;
        let wx = fox.x;
        if (t && t.src !== 'viewer') {
          const dx = t.x - fox.x, side = Math.sign(dx) || fox.greetDir;
          if (Math.abs(dx) > stopDist + 10 * SCALE) {
            const want = clamp(t.x - side * stopDist, r.x0 + 24, r.x1 - 24);
            wx = clamp(fox.x + clamp(want - fox.x, -maxStep, maxStep), r.x0 + 24, r.x1 - 24);
          } else if (isLong) {
            wx = clamp(fox.x - fox.greetAwayDir * 58 * SCALE, r.x0 + 24, r.x1 - 24);
          }
        } else {
          const mid = clamp(innerWidth * 0.5, r.x0 + 48, r.x1 - 48);
          const stepDir = isLong ? -fox.greetAwayDir : (Math.abs(mid - fox.x) > 14 * SCALE ? Math.sign(mid - fox.x) : fox.greetDir);
          wx = clamp(fox.x + stepDir * (isLong ? 68 : 88) * SCALE, r.x0 + 24, r.x1 - 24);
        }
        fox.greetChattered = false;
        if (Math.abs(wx - fox.x) < 12 * SCALE) {
          if (isLong) {
            const hw = headW();
            puff('ek-ek', hw.x + (fox.f >= 0 ? 8 : -8) * SCALE, hw.y - 14 * SCALE, 1.15);
            startGreetSettle();
          } else startGreetBound();
          return;
        }
        fox.wx = wx;
        fox.spd = spd * SCALE;
        fox.dir = Math.sign(wx - fox.x) || fox.greetDir;
        set('greetTrot', maxDur);
      }

      function startGreetBound() {
        const SCALE = core.scale, t = fox.greetTarget;
        if (t && t.src !== 'viewer' && Math.abs(t.x - fox.x) > 10 * SCALE) {
          fox.dir = Math.sign(t.x - fox.x);
        }
        fox.greetDir = fox.dir;
        fox.greetChattered = false;
        fox.vx = 0;
        fox.air = 0;
        set('greetBound', fox.greetMode === 'tier3' ? 0.82 : 0.62);
      }

      function startGreetSettle() {
        const SCALE = core.scale, t = fox.greetTarget, now = fox.now || performance.now();
        fox.vx = 0;
        fox.air = 0;
        if (t && t.src !== 'viewer' && Math.abs(t.x - fox.x) > 10 * SCALE) {
          fox.dir = Math.sign(t.x - fox.x);
        }
        fox.greetDir = fox.dir;
        if (fox.trinket.active && fox.trinket.carried) dropTrinket();
        fox.tailSweep = 0;
        if (fox.greetMode !== 'tier1') {
          fox.pleasedTo = now + (fox.greetHadTrinket ? 2400 : 1800);
        }
        if (fox.greetMode === 'tier3' || memory.tier >= 3) {
          fox.n.calm = Math.max(fox.n.calm, 0.80);
        }
        const dur = fox.greetMode === 'tier1' ? 0.38
          : fox.greetHadTrinket ? 1.05
          : 0.86;
        sayGreeting(line(), SAY_SIT);
        set('greetSettle', dur);
      }

      function enter() {
        if (isFetched && !fox.fetchDone) {
          fox.fetchDone = true;
          enterFetched(entry.from);
          return;
        }
        const left = fox.returnSide != null ? fox.returnSide < 0 : chance(0.5);
        fox.returnSide = null;
        const F = FLOOR.rect();
        fox.surf = FLOOR;
        fox.air = 0;
        fox.bodyRot = 0;
        fox.peekEl = null;
        fox.peekSurf = null;
        fox.peekEdge = 0;
        fox.peekSlide = 0;
        fox.emerge = null;
        fox.tailFlick = 0;
        fox.tailSweep = 1;

        if (!isMessenger && memory.returning && greet.pending) {
          /* Tier 1 & Tier 2 (non-long-absence): arrive peeking behind nearest card/heading edge or viewport edge */
          if (memory.longing !== 'long' && memory.tier < 3) {
            const cover = findGreetCover();
            if (cover) {
              fox.peekEl = cover.el;
              fox.peekSurf = cover.sf;
              fox.surf = cover.sf;
              fox.x = cover.x;
              fox.peekProg = 0;
              fox.y = fox.gy = cover.b.top + hideDepthFor();
              fox.dir = fox.f = fox.yaw = M.has ? (Math.sign(M.x - fox.x) || 1) : (cover.x > innerWidth * 0.5 ? -1 : 1);
              Object.assign(pz, POSE.peek);
              set('greetWait', 3.4);
              return;
            }
            /* fallback: peek from left or right viewport edge (keeping x inside core.greet.sight() bounds) */
            fox.surf = FLOOR;
            fox.peekEdge = left ? -1 : 1;
            fox.peekSlide = 24;
            fox.x = left ? 20 : innerWidth - 20;
            fox.y = fox.gy = F.y;
            fox.dir = fox.f = fox.yaw = left ? 1 : -1;
            Object.assign(pz, POSE.peek);
            set('greetWait', 3.4);
            return;
          }

          /* Tier 3 (skips hiding, trots straight out) & Long absence (arrives like a stranger first) */
          fox.x = left ? -75 : innerWidth + 75;
          fox.y = fox.gy = F.y;
          fox.dir = fox.f = fox.yaw = left ? 1 : -1;
          Object.assign(pz, POSE.trot);
          rollTrinket();
          fox.greetEntering = true;
          const margin = memory.longing === 'long' ? 110 : 75;
          const destX = left
            ? rnd(Math.min(F.x0 + margin, innerWidth * 0.35), Math.max(F.x0 + margin, innerWidth * 0.42))
            : rnd(Math.min(innerWidth * 0.58, F.x1 - margin), Math.max(innerWidth * 0.58, F.x1 - margin));
          fox.plan = [
            { t: 'walk', x: clamp(destX, F.x0 + 60, F.x1 - 60), spd: memory.longing === 'long' ? (isNight() ? 94 : 86) : 112 },
            { t: 'do', s: 'greetWait', d: 2.6 }
          ];
          next();
          return;
        }

        /* stranger (tier 0), messenger, or subsequent re-entry: exact original behaviour */
        fox.x = left ? -75 : innerWidth + 75;
        fox.y = fox.gy = F.y;
        fox.dir = fox.f = fox.yaw = left ? 1 : -1;
        Object.assign(pz, POSE.trot);
        if (isMessenger && greet.pending) fox.msgEntering = true;
        fox.plan = [{
          t: 'walk',
          x: left ? rnd(F.x0 + 70, innerWidth * 0.42) : rnd(innerWidth * 0.58, F.x1 - 70),
          spd: isNight() ? 98 : 84
        }];
        next();
      }

      function onSurfaceLost() {
        if (fox.heisting || fox.steal.phase || carry.active) stealCleanup();
        if (MSG_STATES.has(fox.state) || fox.msgLeaving) {
          if (fox.state === 'msgReact' || fox.state === 'msgCall') {
            if (!fox.msgCalled) {
              fox.dir = fox.msgExitDir;
              fox.msgCalled = true;
              say('call', { y: SAY_STAND });
            }
            startMsgBound();
          }
          return true;
        }
        if (GREET_STATES.has(fox.state) || fox.greetEntering) {
          cancelGreeting();
          greet.done();
        }
        fox.rainWakeJump = false;
        fox.peekEl = null;
      }

      function decide() {
        /* nothing more to do at the picker: let go of it, and climb down off a picker button */
        if (pk.on) pickStop();
        if (fox.surf.pick) { dropToFloor(); return; }
        const stl = fox.steal;
        /* a reaction that had to wait until it landed from a jump */
        if (stl.react) {
          const r = stl.react;
          stl.react = '';
          if (r === 'caught') startStealCaught();
          else startStealStartle();
          return;
        }
        /* the dash plan ran out while it still holds the stolen cursor: put it away right here */
        if (stl.phase === 'carry') { stealStashNow(); return; }
        if (stl.phase === 'give') { stealCleanup(); }
        /* the cursor is still tucked away nearby: idle close to its cache, never wander off */
        if (stl.phase) {
          if (!stl.stashed) stealCleanup();
          else {
            stl.phase = 'left';
            const c = pickW([['sit', 0.5], ['loaf', 0.35], ['tilt', 0.15]]);
            if (c === 'tilt') startTilt();
            else set(c, c === 'loaf' ? rnd(4, 7) : rnd(3, 5));
            return;
          }
        }
        const n = fox.n, night = isNight();
        if (!onScreen(fox.surf)) return goAway(rnd(1, 2.4));
        if (greet.pending && !cursor.busy() && !carry.active) {
          const gt = greet.sight();
          if (gt) {
            greet.done();
            if (isMessenger && !fox.fetchActive) startMessenger(gt);
            else startGreeting(gt);
            return;
          }
        }
        const sleepW = (isMessenger && greet.pending) ? 0
          : night
          ? (n.energy < 0.25 ? 0.55 : 0.02)
          : (n.energy < 0.65 ? (1 - n.energy) * 1.9 : 0.14);
        const moveW = (night ? 0.48 : 0.16) + n.bored * 1.3 + (fox.surf.floor ? 0.55 : 0);
        const digW = fox.surf.floor && n.energy > 0.35 ? (night ? 0.22 : 0.12) : 0;
        const chaseW = n.energy > 0.45 && n.bored > 0.2 ? (night ? 0.22 : 0.09) : 0;
        const c = pickW([
          ['sit', 0.32 + n.energy * 0.2],
          ['loaf', (night ? 0.14 : 0.34) + (1 - n.energy) * 0.45],
          ['tilt', 0.14],
          ['sleep', sleepW],
          ['move', moveW],
          ['dig', digW],
          ['tailChase', chaseW]
        ]);
        if (c === 'move' && trip(night ? 76 : 60)) return;
        if (c === 'sleep') set('sleep', night ? rnd(12, 22) : rnd(22, 40));
        else if (c === 'loaf') set('loaf', rnd(6, 13));
        else if (c === 'tilt') startTilt();
        else if (c === 'dig') startDig();
        else if (c === 'tailChase') startTailChase();
        else { if (chance(0.35)) fox.dir = -fox.dir; set('sit', night ? rnd(2.4, 5.5) : rnd(4, 8.5)); }
      }

      /* ---------- Behaviour 1: Peek behind nearest card/heading ---------- */
      function findPeekCover(maxTimeSec) {
        const W = innerWidth, H = innerHeight, s = sc(), SCALE = core.scale;
        const sprintSpd = 235 * SCALE;
        let best = null, bestScore = 1e9;
        for (const el of document.querySelectorAll(PEEK_SEL)) {
          const b = box(el);
          if (!b || b.width < 68 || b.height < 32) continue;
          if (b.top < core.headerB + 54 || b.top > H - 30 || b.right < 40 || b.left > W - 40) continue;
          const sf = core.surf(el);
          if (!core.clear(sf, (b.left + b.right) / 2)) continue;
          const cx = clamp(fox.x, b.left + 32 * s, b.right - 32 * s);
          const dx = Math.abs(cx - fox.x);
          const up = fox.y - b.top;
          /* must be reachable in a single quick sprint + optional single hop within ~1 s (never a slow multi-jump climb) */
          if (up > 245 * SCALE || -up > 290 * SCALE) continue;
          const needHop = Math.abs(up) > 36 * SCALE;
          const hopT = needHop ? clamp(0.24 + Math.hypot(Math.min(dx, 90 * SCALE), Math.abs(up)) / 1450, 0.24, 0.42) : 0;
          const runDx = needHop ? Math.max(0, dx - 60 * SCALE) : dx;
          const estT = runDx / sprintSpd + hopT;
          if (estT > maxTimeSec) continue;
          const shortPenalty = b.height < 64 * s ? 140 : 0;
          const score = estT * 240 + shortPenalty;
          if (score < bestScore) { bestScore = score; best = { el, sf, b, x: cx, estT }; }
        }
        return best;
      }

      function launchPeekDash(cover) {
        fox.peekEl = cover.el;
        fox.peekSurf = cover.sf;
        fox.peekCover = null;
        const b = box(cover.el) || cover.b;
        const s = sc();
        const tx = clamp(cover.x, b.left + 32 * s, b.right - 32 * s);
        const ty = b.top + 38 * s;
        const dx = Math.abs(tx - fox.x), dy = Math.abs(ty - fox.y);
        fox.j = {
          s: cover.sf, x0: fox.x, y0: fox.y, x1: tx, y1: ty,
          A: clamp(26 + dx * 0.08 + dy * 0.12, 26, 85),
          T: clamp(0.24 + Math.hypot(dx, dy) / 1450, 0.24, 0.42),
          u: 0, cover: { el: cover.el, sf: cover.sf, b, x: tx }
        };
        fox.dir = Math.sign(tx - fox.x) || fox.dir;
        set('peekDash');
      }

      function startPeekAt(cover) {
        fox.peekEl = cover.el;
        fox.peekSurf = cover.sf;
        fox.peekCover = null;
        fox.peekProg = 0;
        fox.peekTarget = 0;
        fox.peekDuckedAt = 0;
        fox.surf = cover.sf;
        const b = box(cover.el);
        const s = sc();
        fox.x = clamp(fox.x, b.left + 32 * s, b.right - 32 * s);
        const hideDepth = (62 + Math.max(0, COL.earScale - 1) * 18) * s;
        fox.y = fox.gy = b.top + hideDepth;
        fox.air = 0;
        if (M.has) fox.dir = Math.sign(M.x - fox.x) || fox.dir;
        set('peekHide', 0.34);
      }

      function peek() {
        ensureOnScreen();
        resetAction();
        fox.peekCool = fox.now + rnd(4500, 7500);
        fox.n.calm = Math.max(0, fox.n.calm - 0.18);
        const s = sc(), SCALE = core.scale;
        /* if already standing on an element, sink behind its top edge immediately */
        const curB = !fox.surf.floor && fox.surf.el ? box(fox.surf.el) : null;
        if (curB && curB.width >= 56 && curB.top >= core.headerB + 36 && curB.top <= innerHeight - 24) {
          const cx = clamp(fox.x, curB.left + 28 * s, curB.right - 28 * s);
          startPeekAt({ el: fox.surf.el, sf: fox.surf, b: curB, x: cx });
          return true;
        }
        /* on the floor: sprint fast & low to the nearest reachable element within ~1 s */
        const cover = findPeekCover(1.05);
        if (!cover) {
          /* nothing reachable quickly: flatten right here (crouch, ears back) and peek up from there */
          if (M.has) fox.dir = Math.sign(M.x - fox.x) || fox.dir;
          fox.peekDuckedAt = 0;
          set('peekFlat', rnd(0.55, 0.75));
          return true;
        }
        const dx = Math.abs(cover.x - fox.x), dy = Math.abs(cover.b.top - fox.y);
        if (Math.hypot(dx, dy) < 48 * SCALE) {
          startPeekAt(cover);
          return true;
        }
        if (dx <= 85 * SCALE) {
          launchPeekDash(cover);
          return true;
        }
        const r = fox.surf.rect() || FLOOR.rect();
        const side = Math.sign(cover.x - fox.x) || fox.dir;
        const takeoffX = clamp(cover.x - side * (dy > 36 * SCALE ? 52 * SCALE : 0), r.x0, r.x1);
        fox.peekCover = cover;
        fox.dir = side;
        fox.wx = takeoffX;
        fox.spd = 235 * SCALE;
        set('peekSprint', 0.78);
        return true;
      }

      /* ---------- Behaviour 2: Mousing Dive ---------- */
      function dive() {
        ensureOnScreen();
        resetAction();
        const r = fox.surf.rect() || FLOOR.rect();
        const cp = cursor.pos();
        const s = core.scale;
        const tx = cp
          ? clamp(cp.x, r.x0, r.x1)
          : clamp(fox.x + fox.dir * 115 * s, r.x0, r.x1);
        const ty = cp ? clamp(cp.y, fox.y - 160 * s, fox.y + 20) : fox.y;
        fox.diveTarget = { x: tx, y: ty };
        fox.diveHadBusy = false;
        fox.diveCool = fox.now + rnd(5500, 9000);
        fox.dir = Math.sign(tx - fox.x) || fox.dir;
        fox.look = { x: tx, y: ty };
        fox.lookT = fox.now;
        fox.tiltDir = chance(0.5) ? 1 : -1;
        set('diveFreeze', rnd(0.55, 0.8));
        return true;
      }

      function launchDive() {
        const r = fox.surf.rect() || FLOOR.rect();
        const cp = cursor.pos();
        const s = core.scale;
        const t = cp && Math.abs(cp.x - fox.x) < 420 * s
          ? { x: clamp(cp.x, r.x0, r.x1), y: cp.y }
          : (fox.diveTarget || { x: clamp(fox.x + fox.dir * 105 * s, r.x0, r.x1), y: fox.y });
        fox.diveTarget = t;
        const x0 = fox.x;
        /* cap horizontal travel so a mousing dive is always a steep vertical arc, not a flat long jump */
        const x1 = clamp(clamp(t.x, x0 - 175 * s, x0 + 175 * s), r.x0, r.x1);
        const dx = Math.abs(x1 - x0);
        const A = clamp(98 * s + dx * 0.16, 92 * s, 155 * s);
        fox.j = { s: fox.surf, x0, y0: fox.y, x1, A, T: 0.72 + A / 1200, u: 0, caught: false };
        fox.dir = Math.sign(x1 - x0) || fox.dir;
        set('diveArc');
      }

      /* ---------- Behaviour 3: the sneaky theft ----------
         It creeps low to the cursor and snatches it in its mouth, sneaks off in a crouch glancing back over its
         shoulder, then suddenly dashes to tuck it behind a page box or bury it in the floor. It sits there looking
         innocent, and later digs it out and brings it back, or leaves it. Pulled free mid-carry it freezes and
         bolts; found out while the cursor is hidden it startles and sulks. */
      function heist(kind, forced) {
        ensureOnScreen();
        resetAction();
        const cp = cursor.pos();
        if (!cp || cursor.busy()) return false;
        const stl = fox.steal;
        const r = fox.surf.rect() || FLOOR.rect();
        const SCALE = core.scale;
        const side = Math.sign(cp.x - fox.x) || fox.dir;
        stl.force = kind === 'bury' || kind === 'hide' ? kind : '';
        stl.forced = !!forced;
        stl.snatched = false;
        stl.side = side;
        fox.heistTarget.x = cp.x;
        fox.heistTarget.y = cp.y;
        fox.heistCool = fox.now + rnd(35000, 80000);
        fox.dir = side;
        fox.wx = clamp(cp.x - side * 40 * sc(), r.x0, r.x1);
        const sneakDist = Math.abs(fox.wx - fox.x);
        fox.spd = clamp(sneakDist > 120 * SCALE ? sneakDist / 1.35 : 42 * SCALE, 38 * SCALE, 115 * SCALE);
        set('heistSneak');
        return true;
      }

      /* everything the theft holds goes back: the carry is dropped and a stashed cursor glides home */
      function stealCleanup() {
        const stl = fox.steal;
        if (carry.active) carry.drop();
        if (stl.stashed) { stl.stashed = false; cursor.unstash(); }
        stl.phase = '';
        stl.dash = false;
        stl.el = null;
        stl.react = '';
        stl.moundOn = false;
        fox.heisting = false;
        /* cut off mid-snatch hop: land it */
        if (fox.state === 'heistGrab') fox.air = 0;
        if (fox.tailSweep < 1 && !GREET_STATES.has(fox.state)) fox.tailSweep = 1;
      }

      /* snatched: turn tail and creep away from the visitor's hand, low and slow */
      function startStealSneak() {
        const stl = fox.steal, SCALE = core.scale;
        const r = fox.surf.rect() || FLOOR.rect();
        let away = M.has ? (Math.sign(fox.x - M.x) || -stl.side) : -stl.side;
        const room = away > 0 ? r.x1 - 16 - fox.x : fox.x - r.x0 - 16;
        const roomO = away > 0 ? fox.x - r.x0 - 16 : r.x1 - 16 - fox.x;
        if (room < 70 * SCALE && roomO > room) away = -away;
        stl.dir = away;
        stl.glances = 0;
        fox.dir = away;
        fox.spd = 30 * SCALE;
        set('stealSneak', rnd(0.6, 0.85));
      }

      function onBox(el, x, y) {
        const e = document.elementFromPoint(x, y);
        return !!e && (e === el || el.contains(e));
      }
      /* rough time a dash plan takes: running steps at a sprint, about 0.8 s for each jump */
      function stealPlanTime(steps) {
        let t = 0, x = fox.x;
        for (const st of steps) {
          t += st.t === 'walk' ? Math.abs(st.x - x) / (170 * core.scale) + 0.12 : 0.8;
          x = st.x;
        }
        return t;
      }

      /* the nearest edge of a visible page box it can reach in one quick dash (one hop at most) */
      function planStealHide(budget) {
        const W = innerWidth, H = innerHeight, SCALE = core.scale, s = sc(), stl = fox.steal;
        const r = fox.surf.rect() || FLOOR.rect(), G = fox.gy;
        let best = null, bestT = budget;
        for (const el of document.querySelectorAll(HIDE_SEL)) {
          const b = box(el);
          if (!b || b.width < 40 || b.height < 30) continue;
          if (b.bottom < core.headerB + 40 || b.top > H - 12 || b.right < 24 || b.left > W - 24) continue;
          /* a side edge on, or just above, the fox's own ground: it stays on this surface and reaches up to
             tuck it in low (a card ending a little above the floor still works: the cursor goes by its corner) */
          if (b.top < G - 40 * SCALE && b.bottom > G - 110 * SCALE) {
            for (let edge = -1; edge <= 1; edge += 2) {
              const ex = edge < 0 ? b.left : b.right, face = -edge;
              const standX = ex - face * 44 * s, y = Math.min(G - 13 * SCALE, b.bottom - 16 * SCALE);
              if (y < b.top + 20 * SCALE) continue;
              if (ex < 20 || ex > W - 20 || standX < r.x0 + 14 || standX > r.x1 - 14) continue;
              if (!onBox(el, ex + face * 5, y)) continue;
              const t = Math.abs(standX - fox.x) / (170 * SCALE) + 0.12;
              if (t < bestT) {
                bestT = t;
                best = { kind: 'hide', el, b, edge, x: ex, y, face, steps: [{ t: 'walk', x: standX, spd: 250 }] };
              }
            }
          }
          /* its top edge: hop up onto the box and push the cursor down behind the edge in front of its paws */
          const sf = core.surf(el), sr = sf.rect();
          if (!sr || sr.x1 - sr.x0 < 70 * SCALE || !onScreen(sf)) continue;
          const ax = clamp(fox.x, sr.x0 + 4, sr.x1 - 4);
          let face = stl.dir, px = ax + face * 40 * s;
          if (px > b.right - 12 || px < b.left + 12) { face = -face; px = ax + face * 40 * s; }
          if (px > b.right - 12 || px < b.left + 12 || !onBox(el, px, b.top + 5)) continue;
          let steps;
          if (sf === fox.surf) steps = Math.abs(ax - fox.x) > 4 ? [{ t: 'walk', x: ax, spd: 250 }] : [];
          else {
            steps = route(sf, ax, 250);
            if (!steps || steps.length > 3) continue;
          }
          const t = stealPlanTime(steps) + 0.25;
          if (t < bestT) { bestT = t; best = { kind: 'hide', el, b, edge: 0, x: px, y: b.top, face, steps }; }
        }
        return best;
      }

      /* a patch of floor a short dash ahead (or the floor below, one hop down at most) */
      function planStealBury(budget) {
        const F = FLOOR.rect(), SCALE = core.scale, stl = fox.steal;
        const lo = F.x0 + 50, hi = F.x1 - 50;
        if (fox.surf.floor) {
          let d = stl.dir;
          const room = d > 0 ? hi - fox.x : fox.x - lo;
          if (room < 50 * SCALE) d = -d;
          const x = clamp(fox.x + d * Math.min(rnd(80, 140) * SCALE, Math.max(0, budget - 0.2) * 170 * SCALE), lo, hi);
          return { kind: 'bury', steps: Math.abs(x - fox.x) > 12 * SCALE ? [{ t: 'walk', x, spd: 250 }] : [] };
        }
        const steps = route(FLOOR, clamp(fox.x + stl.dir * 50 * SCALE, lo, hi), 250);
        if (!steps || steps.length > 3 || stealPlanTime(steps) > budget) return null;
        return { kind: 'bury', steps };
      }

      /* the sudden dash for a hiding place: behind a box or into the floor, about half and half */
      function startStealDash() {
        const stl = fox.steal;
        fox.vx = 0;
        const budget = 4.5 - carry.elapsed(fox.now);
        const hide = planStealHide(budget), bury = planStealBury(budget);
        /* a forced kind (debug) is preferred, the other one is the fallback */
        const pick = stl.force === 'hide' ? (hide || bury)
          : stl.force === 'bury' ? (bury || hide)
          : hide && bury ? (chance(0.5) ? hide : bury) : (hide || bury);
        if (!pick) {
          /* nowhere to put it: sit smugly with it a moment, then let go */
          stl.dash = false;
          fox.heisting = false;
          set('heistSmug', clamp(5.2 - carry.elapsed(fox.now), 0.5, 1.4));
          return;
        }
        stl.kind = pick.kind;
        stl.dash = true;
        fox.heisting = true;
        if (pick.kind === 'hide') {
          const b = pick.b;
          stl.el = pick.el;
          stl.edge = pick.edge;
          stl.x = pick.x;
          stl.y = pick.y;
          stl.face = pick.face;
          stl.rect.x0 = b.left; stl.rect.y0 = b.top; stl.rect.x1 = b.right; stl.rect.y1 = b.bottom;
        }
        pick.steps.push({ t: 'do', s: pick.kind === 'hide' ? 'stealTuck' : 'stealDig', d: 0.5, then: stealArrive });
        fox.plan = pick.steps;
        next();
      }

      /* reached the hiding place, cursor still in its mouth */
      function stealArrive() {
        const stl = fox.steal;
        stl.dash = false;
        fox.vx = 0;
        if (stl.kind === 'hide') { fox.dir = stl.face; return; }
        if (!fox.surf.floor) { stealStashNow(); return; }
        const F = FLOOR.rect(), fs = fox.dir >= 0 ? 1 : -1;
        stl.x = clamp(fox.x + fs * 30 * sc(), F.x0 + 8, F.x1 - 8);
        stl.y = F.y;
        stl.mx = stl.x;
        stl.my = F.y;
        stl.mound = 0;
        stl.moundOn = true;
        fox.digPhase = 0;
        fox.dur = clamp(5.3 - carry.elapsed(fox.now), 0.4, 0.85);
      }

      /* out of time or plan while still carrying: bury it at its paws on the floor, else just let go */
      function stealStashNow() {
        const stl = fox.steal;
        fox.plan = [];
        fox.vx = 0;
        if (carry.active && fox.surf.floor) {
          const F = FLOOR.rect(), fs = fox.dir >= 0 ? 1 : -1;
          stl.mound = Math.max(stl.mound, 0.25);
          stashBury(clamp(fox.x + fs * 30 * sc(), F.x0 + 8, F.x1 - 8));
          return;
        }
        stealCleanup();
        fox.pleasedTo = fox.now + 900;
        set('sit', rnd(2.0, 3.4));
      }

      /* drop it into the hole and bury it (same tick as the drop), then nose the soil over it */
      function stashBury(x) {
        const stl = fox.steal, F = FLOOR.rect();
        fox.heisting = false;
        stl.dash = false;
        carry.drop();
        cursor.bury(x, F.y);
        if (!cursor.stashed()) { stealCleanup(); set('sit', rnd(1.8, 3.0)); return; }
        stl.stashed = true;
        stl.kind = 'bury';
        stl.x = x;
        stl.y = F.y;
        stl.sx = fox.x;
        stl.face = fox.dir >= 0 ? 1 : -1;
        stl.mx = x;
        stl.my = F.y;
        stl.moundOn = true;
        stl.mound = Math.max(stl.mound, 0.3);
        stl.phase = 'stash';
        stl.stashAt = fox.now;
        set('stealCover', rnd(0.85, 1.1));
      }

      /* tuck it behind the box edge (same tick as the drop); the box may have scrolled a little since */
      function stashHide() {
        const stl = fox.steal;
        fox.heisting = false;
        stl.dash = false;
        const b = stl.el && box(stl.el);
        if (b) {
          if (stl.edge) stl.x = stl.edge < 0 ? b.left : b.right;
          else { stl.x = clamp(stl.x + (b.left - stl.rect.x0), b.left + 10, b.right - 10); stl.y = b.top; }
          stl.rect.x0 = b.left; stl.rect.y0 = b.top; stl.rect.x1 = b.right; stl.rect.y1 = b.bottom;
        }
        carry.drop();
        if (b) cursor.hide(stl.x, stl.y, stl.rect);
        if (!b || !cursor.stashed()) { stealCleanup(); return false; }
        stl.stashed = true;
        stl.sx = fox.x;
        stl.phase = 'stash';
        stl.stashAt = fox.now;
        return true;
      }

      /* sits right beside its hiding place looking innocent, with sly glances at the spot and a tail swish */
      function startStealInnocent() {
        const stl = fox.steal;
        stl.fetchAt = stl.stashAt + rnd(5000, 10000);
        stl.swishAt = rnd(0.4, 0.9);
        stl.peekAt = rnd(0.9, 1.5);
        stl.peekSpot = false;
        fox.tiltDir = chance(0.5) ? 1 : -1;
        fox.tailSweep = 1;
        set('stealInnocent', 12);
      }

      function faceStash() {
        const stl = fox.steal;
        fox.dir = stl.kind === 'hide' ? stl.face : (Math.sign(stl.x - fox.x) || fox.dir);
        fox.digPhase = 0;
      }
      /* digs it out (or reaches behind the box) and brings it back toward the visitor's hand */
      function startStealFetch() {
        const stl = fox.steal;
        const r = fox.surf.rect() || FLOOR.rect();
        const d = stl.kind === 'bury' ? 0.7 : 0.45;
        stl.phase = 'fetch';
        fox.tailSweep = 1;
        const sx = clamp(stl.sx, r.x0, r.x1);
        if (Math.abs(sx - fox.x) > 6) {
          fox.plan = [{ t: 'walk', x: sx, spd: 70 }, { t: 'do', s: 'stealFetch', d, then: faceStash }];
          next();
          return;
        }
        set('stealFetch', d);
        faceStash();
      }

      /* loses interest and saunters off a little way, leaving the cursor where it is */
      function startStealLeave() {
        const stl = fox.steal, SCALE = core.scale;
        const r = fox.surf.rect() || FLOOR.rect();
        stl.phase = 'left';
        fox.tailSweep = 1;
        fox.pleasedTo = fox.now + 2200;
        let d = chance(0.5) ? 1 : -1;
        let x = clamp(stl.x + d * rnd(70, 105) * SCALE, r.x0 + 20, r.x1 - 20);
        if (Math.abs(x - fox.x) < 30 * SCALE) { d = -d; x = clamp(stl.x + d * rnd(70, 105) * SCALE, r.x0 + 20, r.x1 - 20); }
        fox.plan = [{ t: 'walk', x, spd: 56 }, { t: 'do', s: chance(0.5) ? 'loaf' : 'sit', d: rnd(3.5, 6) }];
        next();
      }

      function finishGive() {
        const stl = fox.steal, m = mouthW();
        carry.drop();
        stl.phase = '';
        fox.vx = 0;
        puff('for you', clamp(m.x, 30, innerWidth - 30), m.y - 12 * core.scale, 1.3);
        fox.pleasedTo = fox.now + 1600;
        if (M.has && Math.abs(M.x - fox.x) > 10) fox.dir = Math.sign(M.x - fox.x);
        set('sit', rnd(2.6, 4.0));
      }

      /* the visitor pulled it out of its mouth: freeze, ears flat, eyes wide, then bolt a few steps */
      function startStealCaught() {
        const h = headW();
        fox.plan = [];
        fox.vx = 0;
        fox.air = 0;
        fox.n.calm = Math.max(0, fox.n.calm - 0.15);
        puff('!', clamp(h.x, 22, innerWidth - 22), h.y - 16 * core.scale, 0.8);
        set('stealCaught', 0.55);
      }

      /* the visitor took it back from its hiding place: a startled hop, then a sulk */
      function startStealStartle() {
        const stl = fox.steal, h = headW();
        stl.stashed = false;
        stealCleanup();
        fox.plan = [];
        fox.vx = 0;
        fox.air = 0;
        puff('huh?', clamp(h.x, 26, innerWidth - 26), h.y - 14 * core.scale, 1.3);
        set('stealStartle', 0.5);
      }

      /* ---------- Behaviour 3b: "pick me, not them" at the pet picker ----------
         The picker opens: it trots over (hopping up at it, worried, when it is out of reach) and rears up with its
         front paws on its own button, nodding, when the mouse is on it. The mouse on a rival's button: it jumps up
         onto that button and drapes its big brush over it, shaking its head no and glancing around, and may catch
         one click there with an ear-flat "hey!". Another pet chosen: it slinks off low, tail dragging. */
      function pkOpen() { return pk.simOn || core.picker.open; }
      function pkHover() { return pk.simOn ? pk.simHover : core.picker.hover; }

      /* where a button would be with no picker on the page (debug only): the bottom-right corner, in a row */
      function pkFake(id, R) {
        const i = Math.max(0, PICK_IDS.indexOf(id));
        R.x1 = innerWidth - 48 - (PICK_IDS.length - 1 - i) * 80;
        R.x0 = R.x1 - 72;
        R.y1 = innerHeight - 40;
        R.y0 = innerHeight - 100;
      }
      function pkRead(id) {
        const R = pk.rects[id];
        if (!R) return null;
        let b = null;
        try { b = core.picker.rect(id); } catch (e) { b = null; }
        if (b && b.width > 4 && b.height > 4) { R.x0 = b.left; R.y0 = b.top; R.x1 = b.right; R.y1 = b.bottom; }
        /* pretend buttons only for the debug game; a real button gone missing ends the game */
        else if (pk.simOn) pkFake(id, R);
        else return null;
        R.s.x0 = R.x0 + 10; R.s.x1 = R.x1 - 10; R.s.y = R.y0;
        return R;
      }
      function pkRefresh(now, force) {
        if (!force && now < pk.readAt) return;
        pk.readAt = now + 200;
        const mine = core.picker.mine;
        let lost = !pkRead(mine);
        if (pk.target && pk.target !== mine && !pkRead(pk.target)) lost = true;
        if (fox.surf.pick && fox.surf.pick !== mine && fox.surf.pick !== pk.target && !pkRead(fox.surf.pick)) lost = true;
        const P = pk.panel;
        let b = null;
        try { b = core.picker.panelRect(); } catch (e) { b = null; }
        if (b && b.width > 4) { P.x0 = b.left; P.y0 = b.top; P.x1 = b.right; P.y1 = b.bottom; }
        else if (pk.simOn) { P.x0 = innerWidth - 48 - 5 * 80 - 8; P.y0 = innerHeight - 134; P.x1 = innerWidth - 32; P.y1 = innerHeight - 16; }
        else lost = true;
        pk.lost = lost;
      }
      /* its own button low enough that, reared up on the floor, its front paws land on the button's lower part */
      function pkFloorMode(R) {
        const F = FLOOR.rect();
        return R.y1 - 12 >= F.y - 54 * sc() && R.y1 < F.y + 6 && R.y0 < F.y - 24;
      }
      /* the spot it stands on for the current target, from the latest rect */
      function pkSpot() {
        const R = pk.rects[pk.target], F = FLOOR.rect();
        if (pk.mode === 'floor') {
          const edge = pk.side < 0 ? R.x0 : R.x1;
          return clamp(edge + pk.side * ((POSE.rear.sx + REAR_PAW) * sc() - 14), F.x0 + 14, F.x1 - 14);
        }
        const c = (R.x0 + R.x1) * 0.5;
        return clamp(pk.mode === 'perch' ? c : c + pk.face * 14 * core.scale, R.s.x0, R.s.x1);
      }

      /* everything the picker game holds goes back: the panel is let go and no click is caught */
      function pickStop() {
        pk.on = false;
        pk.phase = '';
        pk.target = null;
        pk.block = null;
        pk.dash = false;
        pk.simOn = false;
        pk.simHover = null;
        pk.guardOn = false;
        core.picker.hold(false);
        core.picker.guard(null);
      }
      /* the click guard is set only while it can fairly catch one: fully over a rival's button, once per
         covering, 6 s apart */
      function pkGuardSync(now) {
        const want = fox.state === 'pickCover' && pk.drape > 0.7 && !pk.caught && now - pk.catchAt >= 6000;
        if (want === pk.guardOn) return;
        pk.guardOn = want;
        core.picker.guard(want ? pkGuard : null);
      }
      /* the picker closed or the mouse wandered off: back to normal, climbing down off a button */
      function pkEnd() {
        const s = fox.state, onPick = !!fox.surf.pick;
        pickStop();
        fox.plan = [];
        if (s === 'jump' || s === 'prejump' || s === 'land') return;
        fox.vx = 0;
        fox.air = 0;
        if (onPick) { dropToFloor(); return; }
        set('sit', rnd(1.6, 2.8));
      }
      /* could not get there: a small whine (after the hops) or a "hmph" (too far), then normal life */
      function pkGiveUp(whine) {
        pickStop();
        fox.plan = [];
        fox.vx = 0;
        fox.air = 0;
        const h = headW();
        puff(whine ? 'aww' : 'hmph', clamp(h.x, 26, innerWidth - 26), h.y - 14 * core.scale, 1.2);
        if (fox.surf.pick) { dropToFloor(); return; }
        set('pickWhine', whine ? 1.4 : 1.0);
      }

      /* calm and free when the picker opens: nothing important going on, on screen, not asleep */
      function pkCanStart(s) {
        if (isMessenger || core.picker.leaving || pk.sad || core.talking) return false;
        /* a dig, a tail-chase or a stretch is only play: the picker matters more */
        if ((BUSY.has(s) && s !== 'dig' && s !== 'tailChase' && s !== 'stretch') || s === 'sleep') return false;
        if (s === 'walk' && (fox.heisting || fox.greetEntering || fox.fetchTrot || fox.msgEntering || fox.steal.dash)) return false;
        if (fox.steal.phase || fox.steal.stashed || carry.active || cursor.busy() || greet.pending) return false;
        return fox.x > 12 && fox.x < innerWidth - 12 && onScreen(fox.surf);
      }
      function pkStart(now, sim, simHover) {
        pk.tried = true;
        resetAction();
        fox.air = 0;
        if (sim) { pk.simOn = true; pk.simHover = simHover || null; }
        pkRefresh(now, true);
        const R = pk.rects[core.picker.mine];
        /* its button must be on screen, at least its top half (on a phone the panel can sit right at the bottom edge) */
        if (pk.lost || (!sim && (R.y0 < core.headerB + 20 || R.y0 + (R.y1 - R.y0) * 0.5 > innerHeight || R.x1 < 0 || R.x0 > innerWidth))) { pickStop(); return false; }
        pk.on = true;
        pk.phase = 'go';
        pk.lastT = now;
        pk.tries = 0;
        pk.goAt = now;
        pk.deadline = now + 6500;
        pk.hv = pkHover();
        pk.hvAt = now;
        pk.offAt = 0;
        pk.scrollY = pk.lastSY = scrollY;
        fox.look = null;
        const h = headW();
        puff('!', clamp(h.x, 22, innerWidth - 22), h.y - 16 * core.scale, 0.7);
        pkGo(core.picker.mine);
        return true;
      }

      /* plan the way to a button: under its own (floor), onto its own (perch) or onto a rival's (cover) */
      function pkGo(id) {
        if (!pk.rects[id]) return;
        const SCALE = core.scale, s = sc(), F = FLOOR.rect(), mine = core.picker.mine, own = id === mine;
        const prevTarget = pk.target;
        pk.target = id;
        pkRefresh(fox.now, true);
        /* a button gone from the page: the game ends (think sees it next frame) */
        if (pk.lost) return;
        const R = pk.rects[id], c = (R.x0 + R.x1) * 0.5;
        let dest, mode, side = pk.side, face;
        if (own && pkFloorMode(R)) {
          mode = 'floor';
          const reach = (POSE.rear.sx + REAR_PAW) * s;
          side = fox.x < c ? -1 : 1;
          let x = (side < 0 ? R.x0 : R.x1) + side * (reach - 14);
          if (x < F.x0 + 14 || x > F.x1 - 14) side = -side;
          face = -side;
          dest = FLOOR;
        } else {
          mode = own ? 'perch' : 'cover';
          dest = pk.surfs[id];
          face = own ? (M.has && Math.abs(M.x - c) > 12 ? Math.sign(M.x - c) : -1) : (fox.x <= c ? 1 : -1);
        }
        const prevMode = pk.mode, prevSide = pk.side, prevFace = pk.face;
        pk.mode = mode; pk.side = side; pk.face = face;
        const x = pkSpot();
        /* on a phone (no hover, the picker opened by a tap) it sprints the whole way */
        const spd = core.fine ? 230 : 330;
        let steps = dest === fox.surf ? (Math.abs(x - fox.x) > 4 ? [{ t: 'walk', x, spd }] : []) : route(dest, x, spd);
        let jumps = 0;
        if (steps) for (const st of steps) if (st.t === 'jump') jumps++;
        const dr = dest.rect();
        const high = !dest.floor && dr && fox.y - dr.y > 245 * SCALE - 6;
        /* out of its reach from here: walk under it and keep hopping up at it before looking for a way round */
        if (pk.phase === 'go' && high && pk.tries === 0 && (!steps || jumps > 1)) {
          pk.dest = dest;
          pk.sx = x;
          pkTryStart();
          return;
        }
        if (!steps) {
          if (pk.phase === 'go') { pkGiveUp(true); return; }
          /* no way to that button from here: stay put and ignore it until the mouse moves on */
          pk.target = prevTarget; pk.mode = prevMode; pk.side = prevSide; pk.face = prevFace;
          pk.block = id;
          pk.phase = 'at';
          return;
        }
        pk.dest = dest;
        pk.sx = x;
        pk.caught = false;
        if (mode === 'floor') pk.pawY = clamp((R.y1 - 12 - F.y) / s, -54, -32);
        pk.dash = pk.phase === 'go' && (!core.fine || Math.abs(x - fox.x) > 220 * SCALE);
        /* a long way over (down from a high perch, hop by hop) still counts as trying, up to ~8.5 s in all */
        if (pk.phase === 'go') {
          let t = 0, px = fox.x;
          for (const st of steps) { t += st.t === 'walk' ? Math.abs(st.x - px) / (200 * SCALE) + 0.15 : 1.4; px = st.x; }
          pk.deadline = Math.min(pk.goAt + 8500, Math.max(pk.deadline, fox.now + t * 1000 + 1500));
        }
        steps.push({ t: 'do', s: 'pickWait', d: 0, then: pkArrive });
        fox.plan = steps;
        next();
      }

      function pkTryStart() {
        const r = fox.surf.rect() || FLOOR.rect();
        const ux = clamp(pk.sx, r.x0 + 12, r.x1 - 12);
        pk.phase = 'try';
        pk.tries = 0;
        pk.tryH = 44 * core.scale;
        pk.dash = !core.fine || Math.abs(ux - fox.x) > 220 * core.scale;
        fox.plan = [];
        if (Math.abs(ux - fox.x) > 8) fox.plan.push({ t: 'walk', x: ux, spd: core.fine ? 200 : 330 });
        fox.plan.push({ t: 'do', s: 'pickTry', d: core.fine ? 0.7 : 0.55, then: pkFaceTarget });
        next();
      }
      function pkFaceTarget() {
        const R = pk.rects[pk.target];
        if (!R) return;
        const c = (R.x0 + R.x1) * 0.5;
        if (Math.abs(c - fox.x) > 6) fox.dir = Math.sign(c - fox.x);
        pk.dash = false;
      }
      /* three hops did not do it: look for a way round over the page, else give up with a whine */
      function pkAfterTries() {
        if (!pkOpen()) { pkEnd(); return; }
        pk.phase = 'go';
        pk.goAt = fox.now;
        pk.deadline = fox.now + 4500;
        pkGo(pk.target || core.picker.mine);
      }

      /* there: hold the panel open, and either sit by its own button or cover the rival's */
      function pkArrive() {
        const mine = core.picker.mine;
        fox.vx = 0;
        fox.air = 0;
        pk.phase = 'at';
        pk.dash = false;
        fox.dir = pk.face;
        core.picker.hold(true);
        pk.offAt = 0;
        const h = headW(), SCALE = core.scale;
        if (pk.target !== mine) {
          set('pickCover', 0);
          if (fox.now > pk.sayAt) { pk.sayAt = fox.now + 2600; puff('no, no', clamp(h.x, 30, innerWidth - 30), h.y - 14 * SCALE, 1.3); }
        } else {
          if (pkHover() === mine || !core.fine) pkMe();
          else set('pickWait', 0);
        }
      }
      function pkMe() {
        set('pickMe', core.fine ? 0 : 2.2);
        if (fox.now > pk.sayAt) {
          pk.sayAt = fox.now + 2600;
          const h = headW();
          puff(pk.mode === 'perch' ? 'mine' : 'me!', clamp(h.x, 26, innerWidth - 26), h.y - 14 * core.scale, 1.2);
        }
      }

      /* a mouse click on a picker button: caught only on the rival button it is covering right now, once per
         covering, at most once every 6 s; the next click goes through */
      function pkGuard(id) {
        const now = fox.now;
        if (fox.state !== 'pickCover' || id !== pk.target || pk.drape < 0.7 || pk.caught || now - pk.catchAt < 6000) return false;
        pk.caught = true;
        pk.catchAt = now;
        pk.guardOn = false;
        core.picker.guard(null);
        const h = headW();
        puff('hey!', clamp(h.x, 26, innerWidth - 26), h.y - 14 * core.scale, 1.1);
        set('pickHey', 0.75);
        return true;
      }

      /* another pet was chosen: slink off low to the nearer side, tail dragging, with one look back */
      function sadLeave(nextId) {
        const s = fox.state;
        if (isMessenger) return 0;
        if (s === 'away' || fox.x < -30 || fox.x > innerWidth + 30) return 0;
        if (s === 'diveArc' || s === 'peekDash' || s === 'rainDash' || MSG_STATES.has(s) || fox.msgLeaving) return 0;
        const now = fox.now || performance.now();
        const air = s === 'jump' || s === 'prejump' || s === 'land';
        /* a jump down off a button or a ledge first takes a little longer */
        const T = fox.surf.floor || air ? 2.6 : 2.8;
        resetAction();
        cursor.release();
        pk.sad = true;
        pk.sadEnd = now + T * 1000;
        pk.sadDir = fox.x < innerWidth * 0.5 ? -1 : 1;
        fox.returnSide = pk.sadDir;
        /* the chosen one's button to look back at, else the visitor */
        const R = nextId && pk.rects[nextId] ? pkRead(nextId) : null;
        if (R) { pk.sadX = (R.x0 + R.x1) * 0.5; pk.sadY = (R.y0 + R.y1) * 0.5; }
        else if (M.has) { pk.sadX = M.x; pk.sadY = M.y; }
        else { pk.sadX = fox.x - pk.sadDir * 120; pk.sadY = fox.y - 80; }
        fox.look = null;
        /* mid-jump: it starts once it lands */
        if (air) fox.plan = [{ t: 'do', s: 'pickSad', d: 0, then: pkSadStart }];
        else { fox.air = 0; pkSadStart(); }
        return T;
      }
      /* up on a button or a ledge: one jump down to the floor first */
      function pkSadStart() {
        if (!fox.surf.floor) {
          const F = FLOOR.rect();
          fox.plan = [
            { t: 'jump', s: FLOOR, x: clamp(fox.x + pk.sadDir * 40 * core.scale, F.x0, F.x1) },
            { t: 'do', s: 'pickSad', d: 0, then: pkSadGo }
          ];
          next();
          return;
        }
        set('pickSad', 0);
        pkSadGo();
      }
      function pkSadGo() {
        const SCALE = core.scale, dir = pk.sadDir;
        fox.dir = dir;
        const left = Math.max(0.7, (pk.sadEnd - fox.now) / 1000 - 0.15);
        const dist = dir > 0 ? innerWidth + 90 - fox.x : fox.x + 90;
        pk.sadSpd = clamp(dist / left * 1.1, 55 * SCALE, 360 * SCALE);
      }
      /* chosen again while slinking off: a pounce-hop and a swish of the tail, and it stays */
      function cheer() {
        pk.sad = false;
        pk.cheered = false;
        const s = fox.state;
        if (s === 'away') { fox.st = 0; fox.dur = 0.3; return; }
        if (s === 'jump' || s === 'prejump' || s === 'land') { fox.plan = [{ t: 'do', s: 'pickCheer', d: 1.7 }]; return; }
        fox.plan = [];
        fox.vx = 0;
        fox.air = 0;
        if (M.has && Math.abs(M.x - fox.x) > 10) fox.dir = Math.sign(M.x - fox.x);
        else fox.dir = -pk.sadDir;
        set('pickCheer', 1.7);
      }

      /* ---------- Behaviour 4: Flee off-screen & return from opposite side ---------- */
      function flee() {
        ensureOnScreen();
        resetAction();
        const dir = M.has ? (Math.sign(fox.x - M.x) || -fox.dir) : -fox.dir;
        fox.fleeDir = dir || 1;
        fox.returnSide = -fox.fleeDir; /* returns from the opposite side of the screen! */
        fox.n.calm = Math.max(0, fox.n.calm - 0.35);
        fox.calmTo = fox.now + 3500;
        const h = headW();
        puff('!', h.x, h.y - 16 * core.scale, 0.85);
        fox.dir = fox.fleeDir;
        if (!fox.surf.floor) {
          const F = FLOOR.rect();
          const lx = clamp(fox.x + fox.fleeDir * 95 * core.scale, F.x0, F.x1);
          fox.plan = [
            { t: 'jump', s: FLOOR, x: lx },
            { t: 'do', s: 'flee', d: 0, then: () => { fox.dir = fox.fleeDir; } }
          ];
          next();
          return true;
        }
        set('flee');
        return true;
      }

      /* ---------- Behaviour 5: Tail-curl sleep ---------- */
      function sleep() {
        ensureOnScreen();
        resetAction();
        set('sleep', rnd(20, 36));
        return true;
      }

      /* ---------- Shy step away when petted before calming down ---------- */
      function shyStep() {
        resetAction();
        const r = fox.surf.rect() || FLOOR.rect();
        const away = M.has ? (Math.sign(fox.x - M.x) || -fox.dir) : -fox.dir;
        const target = clamp(fox.x + away * 64 * core.scale, r.x0, r.x1);
        fox.dir = away;
        fox.wx = target;
        fox.spd = 115 * core.scale;
        fox.calmTo = fox.now + 1800;
        set('shyStep', 0.85);
      }

      /* ---------- Creative Additions: Head Tilt, Tail-Chase, Floor Dig ---------- */
      function startTilt() {
        fox.tiltDir = chance(0.5) ? 1 : -1;
        fox.tiltTo = fox.now + 2400;
        set('tilt', rnd(1.8, 2.8));
      }
      function tilt() {
        ensureOnScreen();
        resetAction();
        startTilt();
        return true;
      }

      function startTailChase() {
        fox.chaseFlips = 0;
        fox.chaseFlipAt = 0.28;
        set('tailChase', rnd(2.2, 3.0));
      }
      function tailChase() {
        ensureOnScreen();
        resetAction();
        startTailChase();
        return true;
      }

      function startDig() {
        fox.digPhase = 0;
        set('dig', rnd(2.4, 3.6));
      }
      function dig() {
        ensureOnScreen();
        resetAction();
        if (!fox.surf.floor) {
          const F = FLOOR.rect();
          fox.surf = FLOOR;
          fox.x = clamp(fox.x, F.x0 + 40, F.x1 - 40);
          fox.y = fox.gy = F.y;
        }
        startDig();
        return true;
      }

      function setHour(h) {
        fox.hourOverride = h == null ? null : ((Number(h) % 24) + 24) % 24;
        return isNight();
      }

      /* ---------- Letter rain reaction: flinch -> springy dash/leaps away -> wary look up at sky ---------- */
      function launchRainHop(x1, y1, dropping) {
        const SCALE = core.scale;
        const d = fox.rainDash;
        d.x0 = fox.x;
        d.y0 = fox.y;
        d.x1 = x1;
        d.y1 = y1;
        d.dropping = dropping;
        const dx = Math.abs(x1 - fox.x);
        const dy = Math.max(0, y1 - fox.y);
        if (dropping) {
          d.A = clamp(24 * SCALE + dy * 0.06, 22 * SCALE, 56 * SCALE);
          d.T = clamp(0.32 + Math.sqrt(dy + dx * 0.5) / 30, 0.32, 0.62);
        } else {
          d.A = clamp(18 * SCALE + dx * 0.09, 18 * SCALE, 28 * SCALE);
          d.T = clamp(0.21 + dx / (520 * SCALE), 0.21, 0.34);
        }
        d.u = 0;
        d.pause = 0;
      }

      function startRainDash() {
        const SCALE = core.scale;
        const d = fox.rainDash;
        let dir = fox.rainAway >= 0 ? 1 : -1;
        const dist = rnd(125, 185) * SCALE;
        const F = FLOOR.rect();
        const fLo = F.x0 + 24, fHi = F.x1 - 24;

        let targetSurf = fox.surf;
        let tx = fox.x;
        let ty = fox.gy;
        let dropping = false;

        if (fox.surf.floor) {
          const roomDir = dir > 0 ? fHi - fox.x : fox.x - fLo;
          const roomOpp = dir > 0 ? fox.x - fLo : fHi - fox.x;
          if (roomDir < 95 * SCALE && roomOpp > roomDir) dir = -dir;
          tx = clamp(fox.x + dir * dist, fLo, fHi);
          ty = F.y;
          targetSurf = FLOOR;
        } else {
          const r = fox.surf.rect();
          if (r && r.x1 - r.x0 > 24) {
            const sLo = r.x0 + 6, sHi = r.x1 - 6;
            const roomDir = dir > 0 ? sHi - fox.x : fox.x - sLo;
            const roomOpp = dir > 0 ? fox.x - sLo : sHi - fox.x;
            if (roomDir >= 85 * SCALE) {
              tx = clamp(fox.x + dir * dist, sLo, sHi);
              ty = r.y;
              targetSurf = fox.surf;
            } else if (roomOpp >= 100 * SCALE) {
              dir = -dir;
              tx = clamp(fox.x + dir * dist, sLo, sHi);
              ty = r.y;
              targetSurf = fox.surf;
            } else {
              dropping = true;
            }
          } else {
            dropping = true;
          }

          if (dropping) {
            const dropDist = rnd(115, 170) * SCALE;
            let bestSurf = null, bestX = 0, bestY = 0, bestScore = 1e9;
            if (F.y - fox.y > 320 * SCALE) {
              const pool = visible(PC.STEP_SEL);
              for (let i = 0; i < pool.length; i++) {
                const s = pool[i];
                if (s === fox.surf) continue;
                const sr = s.rect();
                if (!sr || sr.x1 - sr.x0 < 56 * SCALE) continue;
                const dy = sr.y - fox.y;
                if (dy < 60 * SCALE || dy > 290 * SCALE || sr.y > F.y - 45) continue;
                const lx = clamp(fox.x + dir * dropDist, sr.x0 + 10, sr.x1 - 10);
                if (Math.abs(lx - fox.rainX) < 72 * SCALE || Math.abs(lx - fox.x) > 280 * SCALE) continue;
                const score = Math.abs(dy - 150 * SCALE) + Math.abs(lx - (fox.x + dir * 135 * SCALE)) * 0.5;
                if (score < bestScore) { bestScore = score; bestSurf = s; bestX = lx; bestY = sr.y; }
              }
            }
            if (bestSurf) {
              targetSurf = bestSurf;
              tx = bestX;
              ty = bestY;
            } else {
              const roomF = dir > 0 ? fHi - fox.x : fox.x - fLo;
              const oppF = dir > 0 ? fox.x - fLo : fHi - fox.x;
              if (roomF < 95 * SCALE && oppF > roomF) dir = -dir;
              targetSurf = FLOOR;
              tx = clamp(fox.x + dir * dropDist, fLo, fHi);
              ty = F.y;
            }
          }
        }

        const totalDx = Math.abs(tx - fox.x);
        if (!dropping && totalDx < 12 * SCALE) {
          fox.rainWaryUntil = (fox.now || performance.now()) + 3200;
          fox.tiltDir = dir >= 0 ? -1 : 1;
          set('rainLook', rnd(0.56, 0.70));
          return;
        }

        d.targetSurf = targetSurf;
        d.tx = tx;
        d.dir = totalDx > 2 ? Math.sign(tx - fox.x) : dir;
        fox.dir = d.dir;
        fox.look = null;

        if (dropping || totalDx <= 130 * SCALE) {
          d.hopsLeft = 1;
          launchRainHop(tx, ty, dropping);
        } else {
          d.hopsLeft = 2;
          launchRainHop(lerp(fox.x, tx, 0.52), ty, false);
        }
        set('rainDash', 2.4);
      }

      function onRain(info) {
        if (!info) return false;
        /* walking off sad: the letters are let be */
        if (pk.sad || core.picker.leaving) return true;
        const s = fox.state, now = fox.now || performance.now();
        /* ignore when away/off-screen, fleeing, carrying/holding cursor, jumping/airborne, or already dodging */
        if (s === 'away' || s === 'flee' || s === 'prejump' || s === 'jump' || s === 'diveArc'
          || s === 'peekDash' || s === 'msgBound' || s === 'rainFlinch' || s === 'rainDash') return false;
        if (fox.x <= 0 || fox.x >= innerWidth || fox.y <= core.headerB || fox.y >= innerHeight + 40) return false;
        /* a letter coming down ends the theft: it lets go of the cursor (or gives a stashed one back) first */
        if (fox.steal.phase || fox.steal.stashed || (carry.active && fox.heisting)) stealCleanup();
        if (carry.active || fox.heisting || cursor.busy() || s === 'heistGrab' || s === 'heistSmug'
          || s === 'diveHold' || s === 'divePin') return false;

        /* light flinch only (no running) during messenger call, fetched entrance, friend greeting, or talking */
        const sceneProtected = MSG_STATES.has(s) || fox.msgEntering || fox.msgLeaving
          || GREET_STATES.has(s) || fox.greetEntering || fox.fetchTrot || core.talking;
        if (sceneProtected) {
          fox.rainOverlayT = 0.36;
          return true;
        }

        /* already peeking behind a card: duck and flinch without breaking card cover clip */
        if (s === 'peekHide' || s === 'peekOut') {
          fox.rainOverlayT = 0.36;
          fox.peekDuckedAt = now;
          return true;
        }

        const wasAsleep = s === 'sleep';
        const wary = !wasAsleep && now < fox.rainWaryUntil;
        fox.rainX = info.x;
        fox.rainAway = info.away >= 0 ? 1 : -1;
        fox.plan = [];
        fox.vx = 0;
        fox.air = 0;
        fox.bodyRot = 0;
        fox.kick = 0;
        fox.peekCover = null;
        fox.look = null;

        if (wary) {
          /* already wary from a recent letter: skip the long flinch and scoot right away */
          fox.rainWakeJump = false;
          fox.rainOverlayT = 0.12;
          startRainDash();
          return true;
        }

        fox.rainWakeJump = wasAsleep;
        if (wasAsleep) {
          pz.legs = Math.max(pz.legs, 0.35);
          const hw = headW();
          puff('!', clamp(hw.x, 22, innerWidth - 22), hw.y - 16 * core.scale, 0.75);
        }
        set('rainFlinch', wasAsleep ? 0.28 : 0.24);
        return true;
      }

      function rainHit(dx = 0) {
        const SCALE = core.scale;
        const x = fox.x + (Number(dx) || 0);
        let away = fox.x >= x ? 1 : -1;
        const room = away > 0 ? innerWidth - fox.x : fox.x;
        if (room < 140 * SCALE) away = -away;
        return onRain({ x, eta: 0.25, away, ch: 'A' });
      }

      /* ---------- the brain ---------- */
      function think(dt, now) {
        fox.now = now;
        /* frames that really ran (a hidden tab or effects off do not count, and a long gap counts as one frame) */
        liveT += Math.min(dt, 0.1);
        const n = fox.n, s = fox.state, night = isNight(), SCALE = core.scale;
        const asleep = s === 'sleep', busy = BUSY.has(s), msgBusy = MSG_STATES.has(s) || fox.msgLeaving;
        const talking = core.talking;
        fox.st += dt;
        if (fox.rainOverlayT > 0) fox.rainOverlayT = Math.max(0, fox.rainOverlayT - dt);
        if (fox.fetchTrot && s !== 'walk') fox.fetchTrot = false;
        if (fox.msgEntering && s !== 'walk') fox.msgEntering = false;

        /* time-of-day energy & boredom balance */
        const drain = s === 'walk' || s === 'flee' || s === 'peekSprint' ? -0.011 : (night ? -0.0022 : -0.0052);
        n.energy = clamp(n.energy + dt * (asleep ? 0.042 : drain), 0, 1);
        if (REST.has(s) || asleep) n.bored = clamp(n.bored + dt * (night ? 0.028 : 0.014), 0, 1);

        /* calm / trust grows when visitor moves gently nearby, drops on sudden moves (relaxes with taming) */
        const h = headW(), cp = cursor.pos();
        const dm = cp ? Math.hypot(cp.x - h.x, cp.y - h.y) : 1e9;
        const calmBase = lerp(night ? 0.42 : 0.28, night ? 0.68 : 0.58, tame);
        if (M.has && dm < 380 * SCALE && M.spd < 320) n.calm = clamp(n.calm + dt * (night ? 0.085 : 0.06) * lerp(1, 1.45, tame), 0, 1);
        else if (M.has && M.spd > 1000 && dm < 360 * SCALE) n.calm = Math.max(0, n.calm - dt * 0.45 * lerp(1, 0.55, tame));
        else n.calm = damp(n.calm, calmBase, 0.08, dt);

        /* track visitor target while any non-messenger speech bubble is up */
        if (talking && !msgBusy) {
          if (!fox.wasTalking) {
            fox.talkT0 = now;
            if (!fox.talkTarget.active) {
              if (cp) setTalkTarget(cp.x, cp.y, 'cursor');
              else setTalkTarget(fox.x, Math.max(core.headerB + 40, fox.y - 160 * SCALE), 'viewer');
            }
          }
          if (cp && M.lastMove > fox.talkT0) {
            setTalkTarget(cp.x, cp.y, 'cursor');
            if (s === 'greetSettle' || s === 'fetchHello') {
              fox.greetTarget = fox.talkTarget;
            }
          }
        } else if (!talking && fox.wasTalking) {
          fox.talkTarget.active = false;
        }
        fox.wasTalking = talking;

        /* dropped shiny trinket timer */
        if (fox.trinket.active && !fox.trinket.carried) {
          fox.trinket.t += dt;
          if (fox.trinket.t >= fox.trinket.dur || (fox.trinket.surf && fox.surf !== fox.trinket.surf)) {
            fox.trinket.active = false;
          }
        }

        /* greeting cancellation safety: cursor hold/busy or surface scroll-away cancels cleanly */
        if (GREET_STATES.has(s)) {
          let lost = cursor.busy();
          if (!lost) {
            if (fox.peekEl) {
              const b = box(fox.peekEl);
              if (!b || b.top < core.headerB + 30 || b.top > innerHeight - 16) lost = true;
            } else if (!onScreen(fox.surf)) {
              lost = true;
            }
          }
          if (lost) {
            const wasCover = !!fox.peekEl;
            cancelGreeting();
            greet.done();
            if (!onScreen(fox.surf)) {
              if (wasCover) goAway(rnd(1, 2));
              else dropToFloor();
            } else {
              set('sit', rnd(2.0, 3.6));
            }
            return;
          }
        }

        /* #gpspro firefly tracking mode */
        fox.gpsMode = core.scene() === 'gps' && !asleep && !msgBusy && !!cp;

        /* eye & head tracking (always locked onto visitor while talking, except messenger call) */
        const tracking = fox.gpsMode || s === 'peekOut' || s === 'peekFlat' || s === 'peekFlatUp'
          || s === 'diveFreeze' || s === 'diveCrouch'
          || s === 'diveHold' || s === 'heistSneak' || s === 'heistGrab' || s === 'tilt';
        if (talking && !msgBusy && !asleep && !FLIGHT.has(s) && s !== 'away' && fox.talkTarget.active) {
          const tt = fox.talkTarget;
          if (fox.look) { fox.look.x = tt.x; fox.look.y = tt.y; }
          else fox.look = { x: tt.x, y: tt.y };
          fox.lookT = now;
          if ((s === 'walk' && !fox.greetEntering && !fox.fetchTrot && !fox.heisting) || s === 'dig' || s === 'tailChase') {
            fox.plan = [];
            fox.vx = 0;
            fox.air = 0;
            set('sit', 0.8);
          }
          const stNow = fox.state;
          if (tt.src !== 'viewer' && (!BUSY.has(stNow) || stNow === 'greetSettle' || stNow === 'fetchHello') && stNow !== 'walk') {
            if (Math.abs(tt.x - fox.x) > 10 * SCALE) fox.dir = Math.sign(tt.x - fox.x);
          }
        } else if (!asleep && !GREET_STATES.has(s) && !msgBusy && s !== 'rainFlinch' && s !== 'rainDash' && s !== 'rainLook' && cp && (tracking || (dm < (night ? 560 : 460) && M.spd < 1500))) {
          if (fox.look) { fox.look.x = cp.x; fox.look.y = cp.y; }
          else fox.look = { x: cp.x, y: cp.y };
          fox.lookT = now;
        } else if (fox.look && !GREET_ACTIVE.has(s) && !msgBusy && s !== 'rainLook' && now - fox.lookT > 1400) {
          fox.look = null;
        }

        /* mid-stride sight poll during returning/fetched/messenger entrance walk, or settled poll once on screen */
        if (greet.pending && !asleep && !busy && !FLIGHT.has(s) && s !== 'away' && !cursor.busy() && !carry.active && !pk.on && !pk.sad && !core.picker.leaving) {
          if (fox.greetEntering && s !== 'walk') fox.greetEntering = false;
          const readySight = (isMessenger && !fox.fetchActive)
            ? (!fox.msgEntering || (fox.st > 0.48 && fox.x > 75 && fox.x < innerWidth - 75))
            : (!fox.greetEntering || (fox.st > 0.30 && fox.x > (fox.fetchTrot ? 85 : memory.longing === 'long' ? 92 : 72) && fox.x < innerWidth - (fox.fetchTrot ? 85 : memory.longing === 'long' ? 92 : 72)));
          if (readySight) {
            const gt = greet.sight();
            if (gt) {
              greet.done();
              if (isMessenger && !fox.fetchActive) startMessenger(gt);
              else startGreeting(gt);
              return;
            }
          }
        }

        /* the theft owns the cursor only through its own states: anything else taking over gives it back */
        const stl = fox.steal;
        const airNow = FLIGHT.has(fox.state) || fox.state === 'prejump' || fox.state === 'jump';
        if ((stl.phase || stl.stashed) && !STEAL_FLOW.has(fox.state)) stealCleanup();
        /* a tail swish cut short by another behaviour must not stay frozen half-way */
        if (fox.tailSweep < 1 && fox.state !== 'stealInnocent' && fox.state !== 'stealSulk' && fox.state !== 'pickCheer' && !GREET_STATES.has(fox.state)) fox.tailSweep = 1;

        /* the pet picker: come over when it opens, then answer the mouse on its buttons */
        if (pk.on && (!PICK_FLOW.has(fox.state) || core.picker.leaving)) pickStop();
        if (pk.on) {
          const sy = scrollY;
          if (!pkOpen() || Math.abs(sy - pk.scrollY) > 90) { pkEnd(); return; }
          if (sy !== pk.lastSY) { pk.lastSY = sy; pk.readAt = 0; }
          const readNow = now >= pk.readAt;
          pkRefresh(now);
          if (pk.lost) { pkEnd(); return; }
          /* back from a pause (hidden tab, effects off): core let go of the panel and the click guard, so hold
             it again if it is there and re-arm the guard only through pkGuardSync */
          if (now - pk.lastT > 250) {
            pk.guardOn = false;
            core.picker.guard(null);
            if (pk.phase === 'at') core.picker.hold(true);
          }
          pk.lastT = now;
          /* the mouse off the panel for ~2 s (a real mouse only) */
          if (!pk.simOn && core.fine) {
            const P = pk.panel;
            const inside = M.has && M.x > P.x0 - 24 && M.x < P.x1 + 24 && M.y > P.y0 - 24 && M.y < P.y1 + 24;
            if (inside) pk.offAt = 0;
            else if (!pk.offAt) pk.offAt = now;
            else if (now - pk.offAt > 2000) { pkEnd(); return; }
          }
          pkGuardSync(now);
          const hv = pkHover(), stNow = fox.state;
          if (hv !== pk.hv) { pk.hv = hv; pk.hvAt = now; pk.block = null; }
          if (pk.phase === 'at' && (stNow === 'pickWait' || stNow === 'pickMe' || stNow === 'pickCover')) {
            const mine = core.picker.mine, steady = now - pk.hvAt > 350;
            let want = pk.target;
            if (hv && steady && pk.rects[hv]) want = hv;
            else if (!hv && pk.target !== mine && now - pk.hvAt > 1500) want = mine;
            if (want !== pk.target && want !== pk.block) {
              pk.phase = 'move';
              pk.deadline = now + 3500;
              pkGo(want);
              return;
            }
            /* the button slid under it (the panel opening out whole): step back onto the spot */
            if (readNow && pk.target) {
              const spot = pkSpot();
              if (Math.abs(spot - fox.x) > 10 * SCALE) {
                fox.plan = [{ t: 'walk', x: spot, spd: 120 }, { t: 'do', s: 'pickWait', d: 0, then: pkArrive }];
                next();
                return;
              }
            }
            if (pk.target === mine && core.fine) {
              if (hv === mine && stNow !== 'pickMe') pkMe();
              else if (hv !== mine && stNow === 'pickMe' && fox.st > 0.5) set('pickWait', 0);
            }
          } else if ((pk.phase === 'go' || pk.phase === 'move') && readNow && pk.target) {
            /* on the way: keep the last stretch aimed at the button as the panel settles */
            const L = fox.plan.length;
            if (L >= 2 && fox.plan[L - 2].t === 'walk') fox.plan[L - 2].x = pkSpot();
            else if (L === 1 && fox.state === 'walk') fox.wx = pkSpot();
          }
          if ((pk.phase === 'go' || pk.phase === 'move') && now > pk.deadline && !airNow && fox.state !== 'land') {
            if (pk.phase === 'go') pkGiveUp(false);
            else pkEnd();
            return;
          }
        } else if (!pk.sad && !isMessenger) {
          if (!pkOpen()) pk.tried = false;
          else if (!pk.tried && pkCanStart(s)) { pkStart(now, false); return; }
        }
        /* left on a picker button after the game ended: climb down */
        if (fox.surf.pick && !pk.on && !pk.sad && REST.has(fox.state)) { dropToFloor(); return; }
        /* the sad walk was cut short somehow (debug): it is over */
        if (pk.sad && fox.state !== 'pickSad' && fox.state !== 'prejump' && fox.state !== 'jump' && fox.state !== 'land' && fox.state !== 'away') pk.sad = false;
        const pickBusy = pk.on || pk.sad || core.picker.leaving;

        /* the cursor it hid came back out without it (a tug, a click, or the stash timing out) */
        if (stl.stashed) {
          let gone = !cursor.stashed();
          if (!gone && stl.kind === 'hide') {
            /* the box it is tucked behind scrolled away: the hiding place is gone too */
            const b = stl.el && box(stl.el);
            gone = !b || Math.abs(b.top - stl.rect.y0) > 30 || Math.abs(b.left - stl.rect.x0) > 30;
            if (gone) cursor.unstash();
          }
          if (gone) {
            stl.stashed = false;
            stl.moundOn = false;
            if (airNow) { stealCleanup(); fox.plan = []; stl.react = 'startle'; }
            else { startStealStartle(); return; }
          }
        }

        /* keep the stolen cursor in its mouth across sneak, dash and jump steps (under the ~5.5 s hold limit) */
        if (carry.active) {
          const st = carry.update(now);
          if (st === 'stolen' || st === 'timeout') {
            const ph = stl.phase;
            fox.plan = [];
            stealCleanup();
            if (ph === 'carry' && st === 'stolen') {
              if (airNow) stl.react = 'caught';
              else startStealCaught();
              return;
            }
            if (ph === 'give') fox.pleasedTo = now + 1200;
            else fox.twitch = 0.9;
            if (!airNow) set('sit', rnd(2.0, 3.4));
            return;
          }
          /* running out of hold time on the way: put it away right where it is */
          if (stl.phase === 'carry' && carry.elapsed(now) > 5.2 && !airNow && fox.state !== 'stealTuck' && fox.state !== 'stealDig') {
            stealStashNow();
            return;
          }
        }

        /* very fast cursor whip near the fox -> flee off-screen (threshold relaxes with taming) */
        const fleeSpd = (night ? 2100 : 1750) + tame * 850;
        const stealReact = s === 'stealCaught' || s === 'stealBolt' || s === 'stealSheepish' || s === 'stealStartle' || s === 'stealSulk';
        if (!asleep && !GREET_STATES.has(s) && !msgBusy && !talking && !pickBusy && s !== 'flee' && s !== 'away' && s !== 'peekHide' && s !== 'peekOut' && s !== 'rainDash'
          && !stealReact && M.has && !carry.active && M.spd > fleeSpd && dm < 270 * SCALE && now > fox.calmTo) {
          flee();
          return;
        }

        /* fast cursor sweep (not panic-whip) -> dart behind nearest card to peek (threshold relaxes with taming) */
        const peekSpd = (night ? 1050 : 840) + tame * 420;
        if (!asleep && !busy && !msgBusy && !talking && !pickBusy && M.has && !carry.active && M.spd > peekSpd && M.spd <= fleeSpd
          && dm < 350 * SCALE && now > fox.peekCool && now > fox.calmTo) {
          if (peek()) return;
        }

        /* shy petting: tolerated ONLY after calming down; thresholds & duration relax with taming */
        const on = M.has && !cursor.busy() && !carry.active && !msgBusy && !pickBusy && hit(M.x, M.y);
        if (on && M.spd > 10 && M.spd < 480 && !busy && !asleep) {
          if (n.calm < petCalmMin) {
            if (!talking) {
              shyStep();
              return;
            }
          } else {
            fox.pet += dt;
            fox.pleasedTo = now + 850;
            n.calm = Math.min(1, n.calm + dt * 0.08);
            if (fox.pet > 2.2 && !fox.hearted) {
              fox.hearted = true;
              puff('h', h.x, h.y - 16 * SCALE, 1.3);
            }
            if (fox.pet > fox.petMax) {
              fox.pet = 0;
              fox.petMax = petMaxRoll();
              if (!talking) {
                shyStep();
                return;
              }
            }
          }
        } else {
          fox.pet = Math.max(0, fox.pet - dt * 0.5);
          if (fox.pet === 0) fox.hearted = false;
        }

        /* sleeping fox twitches an ear if cursor rushes near */
        if (asleep && M.has && dm < 110 * SCALE && M.spd > 650 && now > fox.calmTo) {
          fox.calmTo = now + 1100;
          fox.twitch = 0.85;
        }

        /* #gpspro firefly following: trot to stay near the glowing GPS cursor */
        if (fox.gpsMode && !busy && !talking && !pickBusy && REST.has(s) && cp && !stl.phase && now > fox.gpsMoveCool) {
          const r = fox.surf.rect();
          const dx = cp.x - fox.x, dy = cp.y - fox.y;
          if (r && Math.abs(dx) > 105 * SCALE && Math.abs(dx) < 540 * SCALE && Math.abs(dy) < 280 * SCALE) {
            const spot = clamp(cp.x - Math.sign(dx) * 58 * SCALE, r.x0, r.x1);
            if (Math.abs(spot - fox.x) > 22 * SCALE) {
              fox.gpsMoveCool = now + 1200;
              fox.plan = [{ t: 'walk', x: spot, spd: 82 }, { t: 'do', s: 'tilt', d: rnd(1.6, 2.6) }];
              next();
              return;
            }
          }
        }

        /* organic triggers when cursor stops/idles nearby (mousing dive or the sneaky theft; disabled for messenger or while talking) */
        if (!isMessenger && !msgBusy && !talking && !asleep && !busy && !pickBusy && !on && M.has && !cursor.busy() && !carry.active) {
          const idleMs = now - M.lastMove;
          const r = fox.surf.rect();
          const inBand = r && Math.abs(M.x - fox.x) < (night ? 360 : 280) * SCALE
            && Math.abs(M.x - fox.x) > 36 * SCALE
            && M.y > fox.y - 190 * SCALE && M.y < fox.y + 55;
          /* the theft is rare: a calm, resting fox, a fine pointer, never in the first ~12 s, a 35-80 s cooldown;
             mostly on a cursor left idle, now and then on one drifting slowly past */
          const idleCur = idleMs > 2300 && M.spd < 18, slowCur = !idleCur && idleMs < 300 && M.spd > 18 && M.spd < 260;
          if (inBand && (idleCur || slowCur) && !(isFetched && !fox.fetchDone) && !greet.pending && core.fine && REST.has(s) && !fox.gpsMode && !stl.phase
            && M.y > fox.y - 140 * SCALE && liveT > 12 && !core.picker.open && now > fox.heistCool && n.energy > 0.25 && n.calm > 0.3
            && chance(dt * (idleCur ? (night ? 0.12 : 0.07) : (night ? 0.035 : 0.02)))) {
            heist();
            return;
          }
          if (inBand && idleMs > 700 && idleMs < 2400 && M.spd < 20 && Math.abs(M.x - fox.x) < 205 * SCALE && now > fox.diveCool && n.energy > 0.25 && chance(dt * (night ? 0.6 : 0.32))) {
            dive();
            return;
          }
        }

        /* a picker button it stands on is watched by the picker game itself */
        if (now > fox.checkAt) { fox.checkAt = now + 350; if (!fox.surf.pick) watchSurface(); }
        if (chance(dt * (asleep ? 0.14 : 0.08))) fox.twitch = rnd(0.35, 0.8);

        /* state machine */
        switch (fox.state) {
          case 'away':
            if (fox.st > fox.dur) enter();
            break;

          case 'walk': {
            const d = fox.wx - fox.x;
            if (Math.abs(d) < 3) { fox.vx = 0; next(); break; }
            fox.dir = Math.sign(d);
            const ready = Math.max(0, fox.f * fox.dir) * clamp((pz.legs - 0.68) * 3.5, 0, 1) * clamp(1 - pz.sit * 3.5, 0, 1);
            fox.vx = damp(fox.vx, fox.dir * Math.min(fox.spd, Math.abs(d) * 3.2 + 12) * ready, 7.5, dt);
            fox.x += fox.vx * dt;
            if (Math.sign(fox.wx - fox.x) !== Math.sign(d)) fox.x = fox.wx;
            break;
          }

          case 'shyStep': {
            const d = fox.wx - fox.x;
            if (Math.abs(d) < 4 || fox.st > fox.dur) {
              fox.vx = 0;
              if (M.has) fox.dir = Math.sign(M.x - fox.x) || fox.dir;
              set('sit', rnd(2.2, 4.0));
              break;
            }
            fox.dir = Math.sign(d);
            fox.vx = damp(fox.vx, fox.dir * fox.spd, 10, dt);
            fox.x += fox.vx * dt;
            break;
          }

          case 'sit': case 'loaf': case 'tilt':
            if (fox.st > fox.dur && now > fox.pleasedTo && !talking) next();
            break;

          case 'sleep':
            if (fox.st > fox.dur && n.energy > (night ? 0.55 : 0.78)) set('stretch', 1.25);
            break;

          case 'stretch':
            if (fox.st > fox.dur) next();
            break;

          case 'prejump': {
            const r = fox.j && fox.j.s.rect();
            const goingDown = r && r.y > fox.y + 20;
            if (fox.st > (goingDown ? 0.26 : 0.16)) launch();
            break;
          }

          case 'jump': {
            const j = fox.j, y1 = stepArc(dt);
            if (j.u >= 1) {
              fox.surf = j.s; fox.vx = 0; fox.y = fox.gy = y1;
              if (fox.plan.length && fox.plan[0].t === 'do' && fox.plan[0].s === 'flee') next();
              else set('land');
            }
            break;
          }

          case 'land':
            if (fox.st > (fox.j && fox.j.down ? 0.2 : 0.12)) next();
            break;

          /* --- Peek states --- */
          case 'peekSprint': {
            const d = fox.wx - fox.x;
            const cover = fox.peekCover;
            if (!cover || !box(cover.el)) {
              fox.vx = 0;
              fox.peekCover = null;
              set('peekFlat', rnd(0.55, 0.75));
              break;
            }
            if (Math.abs(d) < 6 || fox.st > fox.dur) {
              fox.vx = 0;
              const b = box(cover.el);
              const s = sc();
              const tx = clamp(cover.x, b.left + 32 * s, b.right - 32 * s);
              const dx = Math.abs(tx - fox.x), dy = Math.abs(b.top - fox.y);
              if (dy <= 36 * SCALE && dx <= 48 * SCALE) {
                startPeekAt({ el: cover.el, sf: cover.sf, b, x: tx });
              } else {
                launchPeekDash({ el: cover.el, sf: cover.sf, b, x: tx });
              }
              break;
            }
            fox.dir = Math.sign(d);
            fox.vx = damp(fox.vx, fox.dir * fox.spd, 14, dt);
            fox.x += fox.vx * dt;
            if (Math.sign(fox.wx - fox.x) !== Math.sign(d)) fox.x = fox.wx;
            break;
          }

          case 'peekDash': {
            const j = fox.j;
            j.u = Math.min(1, j.u + dt / j.T);
            const u = j.u;
            fox.x = lerp(j.x0, j.x1, u);
            fox.y = lerp(j.y0, j.y1, u) - j.A * 4 * u * (1 - u);
            fox.gy = fox.y; fox.air = 0;
            if (u >= 1) startPeekAt(j.cover);
            break;
          }

          case 'peekHide': {
            const b = box(fox.peekEl);
            if (!b || b.top < core.headerB + 30 || b.top > innerHeight - 20) {
              fox.peekEl = null;
              goAway(rnd(1, 2));
              break;
            }
            const s = sc();
            const hideDepth = (62 + Math.max(0, COL.earScale - 1) * 18) * s;
            fox.peekProg = damp(fox.peekProg, 0, 12, dt);
            fox.y = fox.gy = b.top + hideDepth;
            if (fox.st > fox.dur) {
              set('peekOut', rnd(3.4, 5.2));
            }
            break;
          }

          case 'peekOut': {
            const b = box(fox.peekEl);
            if (!b || b.top < core.headerB + 30 || b.top > innerHeight - 20) {
              fox.peekEl = null;
              goAway(rnd(1, 2));
              break;
            }
            const s = sc();
            /* fast cursor sweep while peeking makes it duck back down momentarily */
            if (M.has && M.spd > 1200 && now - fox.peekDuckedAt > 900) {
              fox.peekDuckedAt = now;
              fox.twitch = 0.9;
            }
            const ducking = fox.peekDuckedAt && now - fox.peekDuckedAt < 650;
            /* two-stage reveal: first just the ears poke up (0.46), then eyes and black nose (1.0) */
            const target = ducking ? 0.18 : fox.st < 0.75 ? 0.46 : 1.0;
            fox.peekProg = damp(fox.peekProg, target, ducking ? 12 : 3.8, dt);
            const hideDepth = (62 + Math.max(0, COL.earScale - 1) * 18) * s;
            const showDepth = 36.5 * s;
            fox.y = fox.gy = b.top + lerp(hideDepth, showDepth, fox.peekProg);
            if (M.has) fox.dir = Math.sign(M.x - fox.x) || fox.dir;
            if (fox.st > fox.dur) {
              /* coast is clear: hop cleanly onto the top of the card */
              const sf = fox.peekSurf, r = sf && sf.rect();
              fox.peekEl = null;
              fox.peekSurf = null;
              if (r && r.y > core.headerB + 35 && r.y < innerHeight - 10) {
                fox.surf = sf;
                fox.y = fox.gy = r.y;
                fox.x = clamp(fox.x, r.x0, r.x1);
                set('sit', rnd(2.2, 4.0));
              } else {
                dropToFloor();
              }
            }
            break;
          }

          case 'peekFlat':
            fox.vx = 0;
            if (fox.st > fox.dur) set('peekFlatUp', rnd(2.2, 3.2));
            break;

          case 'peekFlatUp':
            fox.vx = 0;
            if (M.has) fox.dir = Math.sign(M.x - fox.x) || fox.dir;
            if (M.has && M.spd > 1200 && now - fox.peekDuckedAt > 900) {
              fox.peekDuckedAt = now;
              fox.twitch = 0.9;
              set('peekFlat', 0.55);
              break;
            }
            if (fox.st > fox.dur) set('sit', rnd(2.0, 3.6));
            break;

          /* --- Mousing Dive states --- */
          case 'diveFreeze':
            fox.vx = 0;
            if (fox.st > fox.dur) set('diveCrouch', 0.30);
            break;

          case 'diveCrouch':
            fox.vx = 0;
            if (fox.st > fox.dur) launchDive();
            break;

          case 'diveArc': {
            const j = fox.j, b = j.s.rect(), y1 = b ? b.y : j.y0;
            j.u = Math.min(1, j.u + dt / j.T);
            const u = j.u;
            /* steep ascent, brief hang at apex, sharp nose-first plunge */
            const arc = 4 * u * (1 - u);
            fox.x = lerp(j.x0, j.x1, ease(u));
            fox.y = lerp(j.y0, y1, u) - j.A * Math.pow(arc, 0.88);
            fox.gy = fox.y; fox.air = 0;
            if (u > 0.78 && !j.caught) {
              const t = cursor.pos();
              if (t && Math.abs(t.x - fox.x) < 78 * SCALE && t.y > y1 - 150 * SCALE && t.y < y1 + 45) {
                j.caught = true;
                const mp = mouthW();
                cursor.hold(mp.x, mp.y);
                fox.diveHadBusy = cursor.busy();
              }
            } else if (j.caught && cursor.busy()) {
              const mp = mouthW();
              cursor.hold(mp.x, mp.y);
            }
            if (u >= 1) {
              fox.surf = j.s; fox.vx = 0; fox.y = fox.gy = y1;
              fox.n.energy = Math.max(0, fox.n.energy - 0.06);
              set('divePin', 0.44);
            }
            break;
          }

          case 'divePin': {
            const hp = holdPos();
            if (fox.j && fox.j.caught) cursor.hold(hp.x, hp.y);
            if (fox.st > fox.dur) {
              if (fox.j && fox.j.caught) {
                set('diveHold', rnd(1.8, 2.6));
              } else {
                fox.tiltDir = chance(0.5) ? 1 : -1;
                set('tilt', 1.6);
              }
            }
            break;
          }

          case 'diveHold': {
            const hp = holdPos();
            if (fox.diveHadBusy && !cursor.busy()) {
              set('sit', rnd(1.6, 2.8));
              break;
            }
            cursor.hold(hp.x, hp.y);
            fox.look = hp; fox.lookT = now;
            if (fox.st > fox.dur) {
              /* a catch, never a throw: release gently */
              cursor.release();
              set('sit', rnd(2.2, 3.8));
            }
            break;
          }

          /* --- Sneaky theft states --- */
          case 'heistSneak': {
            /* creeping low toward the cursor, following it if it drifts */
            const cp2 = cursor.pos(), r = fox.surf.rect() || FLOOR.rect();
            if (!cp2 || cursor.busy() || (!stl.forced && (stl.side * (cp2.x - fox.x) < 10 * SCALE
              || Math.abs(cp2.x - fox.x) > 460 * SCALE || cp2.y < fox.y - 200 * SCALE || cp2.y > fox.y + 70))) {
              /* lost it: a puzzled head tilt instead */
              fox.vx = 0;
              startTilt();
              break;
            }
            fox.heistTarget.x = cp2.x;
            fox.heistTarget.y = cp2.y;
            fox.wx = clamp(cp2.x - stl.side * 40 * sc(), r.x0, r.x1);
            const d = fox.wx - fox.x;
            if (Math.abs(d) < 4 || d * stl.side < 0 || fox.st > 3.2) {
              fox.vx = 0;
              fox.dir = stl.side;
              stl.hop = clamp(fox.y - 62 * SCALE - cp2.y, 0, 44 * SCALE);
              set('heistGrab', 0.36);
              break;
            }
            fox.dir = Math.sign(d);
            fox.vx = damp(fox.vx, fox.dir * fox.spd, 7, dt);
            fox.x += fox.vx * dt;
            break;
          }

          case 'heistGrab': {
            /* the snatch: a quick low lunge (a little hop if the cursor is up high), caught in the mouth mid-lunge */
            fox.vx = 0;
            const u = clamp(fox.st / fox.dur, 0, 1);
            fox.air = u > 0.3 ? Math.sin(Math.PI * clamp((u - 0.3) / 0.7, 0, 1)) * stl.hop : 0;
            if (!stl.snatched && u > 0.5) {
              stl.snatched = true;
              const cp2 = cursor.pos(), m = mouthW();
              if (cp2 && !cursor.busy() && (stl.forced
                || (Math.abs(cp2.x - m.x) < 64 * SCALE && cp2.y > fox.y - 150 * SCALE && cp2.y < fox.y + 40))) {
                carry.start(mouthW, 5.5, 140);
                /* the cursor would not come (a hold lock, or no site cursor): no theft, it only tilts its head */
                if (cursor.busy()) stl.phase = 'carry';
                else carry.drop();
              }
            }
            if (fox.st > fox.dur) {
              fox.air = 0;
              if (stl.phase === 'carry' && carry.active) startStealSneak();
              else { fox.tiltDir = chance(0.5) ? 1 : -1; startTilt(); }
            }
            break;
          }

          case 'heistSmug':
            fox.vx = 0;
            if (fox.st > fox.dur) {
              stealCleanup();
              fox.pleasedTo = now + 900;
              set('sit', rnd(2.2, 3.8));
            }
            break;

          case 'stealSneak': {
            /* low, slow crouch-walk away with the cursor in its mouth */
            const r = fox.surf.rect() || FLOOR.rect();
            const lo = r.x0 + 16, hi = r.x1 - 16;
            fox.dir = stl.dir;
            fox.vx = damp(fox.vx, stl.dir * fox.spd * Math.max(0, fox.f * stl.dir), 6, dt);
            fox.x = clamp(fox.x + fox.vx * dt, lo, hi);
            const blocked = (stl.dir > 0 && fox.x >= hi - 1) || (stl.dir < 0 && fox.x <= lo + 1);
            /* a hard tug on the cursor, or the end of the ledge: make a run for it now */
            if (blocked || cursor.tug() > 0.5) { startStealDash(); break; }
            if (fox.st > fox.dur) {
              fox.vx = 0;
              if (stl.glances >= 2 || carry.elapsed(now) > 2.2) startStealDash();
              else { stl.glances++; set('stealGlance', rnd(0.85, 1.0)); }
            }
            break;
          }

          case 'stealGlance':
            /* stops and looks back over its shoulder, then the other way, ears swivelling */
            fox.vx = 0;
            if (cursor.tug() > 0.5) { startStealDash(); break; }
            if (fox.st > fox.dur) {
              if (carry.elapsed(now) > 2.2) startStealDash();
              else { fox.spd = 30 * SCALE; set('stealSneak', rnd(0.55, 0.8)); }
            }
            break;

          case 'stealTuck':
            /* pushes the cursor in behind the box edge with its nose */
            fox.vx = 0;
            fox.dir = stl.face;
            if (stl.phase === 'carry' && (fox.st > 0.26 || carry.elapsed(now) > 5.25) && !stashHide()) { set('sit', rnd(1.8, 3.0)); break; }
            if (fox.st > fox.dur) {
              if (stl.stashed) startStealInnocent();
              else set('sit', rnd(1.8, 3.0));
            }
            break;

          case 'stealDig':
            /* quick paw digging with soil flying, cursor still in its mouth */
            fox.vx = 0;
            fox.digPhase += dt * 14;
            stl.mound = Math.min(0.45, stl.mound + dt * 0.6);
            /* buried in time, before the hold runs out */
            if (fox.st > fox.dur || (stl.phase === 'carry' && carry.elapsed(now) > 5.25)) {
              if (stl.phase === 'carry' && carry.active) stashBury(stl.x);
              else { stealCleanup(); set('sit', rnd(1.8, 3.0)); }
            }
            break;

          case 'stealCover':
            /* noses the soil back over it */
            fox.vx = 0;
            stl.mound = Math.min(1, stl.mound + dt * 0.9);
            if (fox.st > fox.dur) { stl.mound = 1; startStealInnocent(); }
            break;

          case 'stealInnocent':
            fox.vx = 0;
            fox.tailSweep = Math.min(1, fox.tailSweep + dt / 0.55);
            if (fox.st > stl.swishAt) { fox.tailSweep = 0; stl.swishAt = fox.st + rnd(1.8, 3.0); }
            if (fox.st > stl.peekAt) {
              stl.peekSpot = !stl.peekSpot;
              stl.peekAt = fox.st + (stl.peekSpot ? rnd(0.45, 0.7) : rnd(1.3, 2.4));
              if (!stl.peekSpot) fox.tiltDir = -fox.tiltDir;
            }
            if (now > stl.fetchAt || fox.st > fox.dur) {
              fox.tailSweep = 1;
              if (chance(0.6)) startStealFetch();
              else startStealLeave();
            }
            break;

          case 'stealFetch':
            /* digs it back out (or reaches in behind the box), then carries it lightly toward the visitor's hand */
            fox.vx = 0;
            if (stl.kind === 'bury') fox.digPhase += dt * 14;
            if (fox.st > fox.dur) {
              stl.stashed = false;
              stl.moundOn = false;
              cursor.unstash();
              carry.start(mouthW, 2.6);
              stl.phase = 'give';
              const r = fox.surf.rect() || FLOOR.rect();
              let wx = fox.x;
              if (M.has) {
                const dx = M.x - fox.x, stop = 60 * SCALE;
                if (Math.abs(dx) > stop + 12 * SCALE) wx = clamp(fox.x + Math.sign(dx) * Math.min(Math.abs(dx) - stop, 110 * SCALE), r.x0 + 14, r.x1 - 14);
              }
              fox.wx = wx;
              fox.spd = 80 * SCALE;
              if (Math.abs(wx - fox.x) > 4) fox.dir = Math.sign(wx - fox.x);
              set('stealGive', 1.8);
            }
            break;

          case 'stealGive': {
            const d = fox.wx - fox.x;
            if ((Math.abs(d) < 4 && fox.st > 0.35) || fox.st > fox.dur) { finishGive(); break; }
            if (Math.abs(d) >= 4) {
              fox.dir = Math.sign(d);
              fox.vx = damp(fox.vx, fox.dir * fox.spd * Math.max(0, fox.f * fox.dir), 8, dt);
              fox.x += fox.vx * dt;
              if (Math.sign(fox.wx - fox.x) !== Math.sign(d)) fox.x = fox.wx;
            } else fox.vx = 0;
            break;
          }

          case 'stealCaught':
            /* frozen stiff, ears flat, eyes wide */
            fox.vx = 0;
            if (fox.st > fox.dur) {
              const r = fox.surf.rect() || FLOOR.rect();
              let away = M.has ? (Math.sign(fox.x - M.x) || fox.dir) : fox.dir;
              const room = away > 0 ? r.x1 - 16 - fox.x : fox.x - r.x0 - 16;
              if (room < 50 * SCALE) away = -away;
              fox.dir = away;
              fox.wx = clamp(fox.x + away * rnd(70, 95) * SCALE, r.x0 + 16, r.x1 - 16);
              fox.spd = 230 * SCALE;
              set('stealBolt', 0.6);
            }
            break;

          case 'stealBolt': {
            const d = fox.wx - fox.x;
            if (Math.abs(d) < 4 || fox.st > fox.dur) {
              fox.vx = 0;
              set('stealSheepish', rnd(1.4, 1.9));
              break;
            }
            fox.dir = Math.sign(d);
            fox.vx = damp(fox.vx, fox.dir * fox.spd, 12, dt);
            fox.x += fox.vx * dt;
            if (Math.sign(fox.wx - fox.x) !== Math.sign(d)) fox.x = fox.wx;
            break;
          }

          case 'stealSheepish':
            /* looks back over its shoulder at the visitor, head low */
            fox.vx = 0;
            if (fox.st > fox.dur) {
              if (M.has && Math.abs(M.x - fox.x) > 10) fox.dir = Math.sign(M.x - fox.x);
              set('sit', rnd(2.4, 3.6));
            }
            break;

          case 'stealStartle':
            /* a little startled hop, eyes wide at the empty hiding place */
            fox.vx = 0;
            fox.air = fox.st < 0.24 ? Math.sin(Math.PI * fox.st / 0.24) * 8 * SCALE : 0;
            if (fox.st > fox.dur) {
              fox.air = 0;
              /* then turns its back on the visitor and sulks with a flick of the tail */
              fox.dir = M.has ? (Math.sign(fox.x - M.x) || -fox.dir) : -fox.dir;
              fox.tailSweep = 0;
              stl.flick2 = false;
              set('stealSulk', rnd(1.5, 1.9));
            }
            break;

          case 'stealSulk':
            fox.vx = 0;
            fox.tailSweep = Math.min(1, fox.tailSweep + dt / 0.3);
            if (!stl.flick2 && fox.st > 0.75) { stl.flick2 = true; fox.tailSweep = 0; }
            if (fox.st > fox.dur) {
              fox.tailSweep = 1;
              set('sit', rnd(2.2, 3.4));
            }
            break;

          /* --- Flee off-screen --- */
          case 'flee': {
            const sp = 250 * SCALE;
            fox.dir = fox.fleeDir;
            fox.vx = damp(fox.vx, fox.fleeDir * sp, 12, dt);
            fox.x += fox.vx * dt;
            if (fox.x < -125 || fox.x > innerWidth + 125) {
              fox.vx = 0;
              goAway(rnd(2.6, 4.2));
            }
            break;
          }

          /* --- Creative: Playful Tail-Chase --- */
          case 'tailChase': {
            const r = fox.surf.rect() || FLOOR.rect();
            if (fox.st > fox.chaseFlipAt) {
              fox.chaseFlips++;
              fox.chaseFlipAt = fox.st + rnd(0.34, 0.48);
              fox.dir = -fox.dir;
            }
            const hopU = (fox.st * 2.8) % 1;
            fox.air = Math.sin(Math.PI * hopU) * 11 * SCALE;
            fox.x = clamp(fox.x + fox.dir * 24 * SCALE * dt, r.x0 + 14, r.x1 - 14);
            if (fox.st > fox.dur) {
              fox.air = 0;
              set('sit', rnd(2.0, 3.4));
            }
            break;
          }

          /* --- Creative: Floor Digging --- */
          case 'dig':
            fox.vx = 0;
            fox.digPhase += dt * 11;
            if (fox.st > fox.dur) {
              fox.n.bored = 0;
              set('sit', rnd(2.0, 3.6));
            }
            break;

          /* --- Returning-visitor Greeting states --- */
          case 'greetWait': {
            fox.greetEntering = false;
            fox.vx = 0;
            const sLoc = sc();
            if (fox.peekEl) {
              const b = box(fox.peekEl);
              if (b) {
                const showD = (memory.tier <= 1 ? 39.2 : 37.5) * sLoc;
                fox.peekProg = damp(fox.peekProg, 0.96, 5.2, dt);
                fox.y = fox.gy = b.top + lerp(hideDepthFor(), showD, fox.peekProg);
                if (M.has) fox.dir = Math.sign(M.x - fox.x) || fox.dir;
              }
            } else if (fox.peekEdge !== 0) {
              const F = FLOOR.rect();
              fox.y = fox.gy = F.y;
              fox.peekSlide = damp(fox.peekSlide, 18, 5.5, dt);
            } else {
              const r = fox.surf.rect();
              if (r) fox.y = fox.gy = r.y;
            }
            const readyToSpot = fox.peekEl || fox.peekEdge !== 0 ? fox.st > 0.28 : true;
            if (greet.pending && readyToSpot) {
              const gt = greet.sight();
              if (gt) { greet.done(); startGreeting(gt); break; }
            } else if (!greet.pending) {
              cancelGreeting();
              decide();
              break;
            }
            if (fox.st > fox.dur) {
              cancelGreeting();
              decide();
            }
            break;
          }

          case 'greetPeek': {
            fox.vx = 0;
            const sLoc = sc(), t = fox.greetTarget, isT1 = fox.greetMode === 'tier1';
            if (t) {
              fox.look = { x: t.x, y: t.y };
              fox.lookT = now;
              if (t.src !== 'viewer' && Math.abs(t.x - fox.x) > 10 * SCALE) fox.dir = Math.sign(t.x - fox.x);
            }
            if (fox.peekEl) {
              const b = box(fox.peekEl);
              if (b) {
                const showD = (isT1 ? 38.2 : 36.2) * sLoc;
                fox.peekProg = damp(fox.peekProg, 1.0, 7.5, dt);
                fox.y = fox.gy = b.top + lerp(hideDepthFor(), showD, fox.peekProg);
              }
            } else if (fox.peekEdge !== 0) {
              const F = FLOOR.rect();
              fox.y = fox.gy = F.y;
              fox.peekSlide = damp(fox.peekSlide, 17, 7, dt);
            } else {
              const r = fox.surf.rect();
              if (r) fox.y = fox.gy = r.y;
            }
            if (!fox.greetNoticed && fox.st > (isT1 ? 0.16 : 0.12)) {
              fox.greetNoticed = true;
              const hw = headW();
              puff('!', clamp(hw.x, 22, innerWidth - 22), hw.y - 16 * SCALE, 0.8);
            }
            /* single crisp white-tipped tail flick behind cover */
            const flickT0 = isT1 ? 0.44 : 0.28, flickDur = 0.42;
            const fu = clamp((fox.st - flickT0) / flickDur, 0, 1);
            fox.tailFlick = fu > 0 && fu < 1 ? Math.sin(Math.PI * fu) : 0;

            if (fox.st > fox.dur) {
              fox.tailFlick = 0;
              startGreetEmerge();
            }
            break;
          }

          case 'greetEmerge': {
            const sLoc = sc(), em = fox.emerge, t = fox.greetTarget, isT1 = fox.greetMode === 'tier1';
            if (t) { fox.look = { x: t.x, y: t.y }; fox.lookT = now; }
            const u = clamp(fox.st / Math.max(0.1, fox.dur), 0, 1);
            if (em && em.mode === 'card') {
              const sf = fox.peekSurf || fox.surf;
              const r = sf && sf.rect();
              const b = fox.peekEl ? box(fox.peekEl) : null;
              if (!r) { cancelGreeting(); greet.done(); dropToFloor(); break; }
              const hopFrac = isT1 ? 0.40 : 0.52;
              const midX = lerp(em.x0, em.x1, isT1 ? 0.26 : 0.42);
              const prevX = fox.x;
              if (u < hopFrac) {
                const hu = u / hopFrac;
                const peakY = (b ? b.top : r.y) - (isT1 ? 5 : 13) * sLoc;
                const baseY = lerp(em.y0, r.y, ease(hu));
                const lift = Math.sin(Math.PI * hu) * Math.max(8 * sLoc, baseY - peakY);
                fox.x = lerp(em.x0, midX, ease(hu));
                fox.y = fox.gy = baseY - lift;
                fox.air = 0;
                fox.vx = (fox.x - prevX) / Math.max(0.008, dt);
                /* clear clipOutside once completely above card's top edge (zero visual pop) */
                if (!em.cleared && b && fox.y < b.top - 2 * sLoc) {
                  em.cleared = true;
                  fox.peekEl = null;
                  fox.surf = sf;
                }
              } else {
                if (!em.cleared) {
                  em.cleared = true;
                  fox.peekEl = null;
                  fox.surf = sf;
                }
                const wu = (u - hopFrac) / (1 - hopFrac);
                /* two deliberate cautious steps for Tier 1, brisk step-out for Tier 2 */
                const walkEase = isT1 ? (wu + Math.sin(wu * TAU * 2) * 0.045) : ease(wu);
                fox.x = lerp(midX, em.x1, clamp(walkEase, 0, 1));
                fox.y = fox.gy = r.y;
                fox.air = 0;
                fox.vx = (fox.x - prevX) / Math.max(0.008, dt);
              }
            } else if (em && em.mode === 'edge') {
              const F = FLOOR.rect();
              const prevVis = fox.x + fox.peekEdge * fox.peekSlide * sLoc;
              fox.peekSlide = lerp(em.slide0, 0, ease(clamp(u / 0.48, 0, 1)));
              const walkEase = isT1 ? (u + Math.sin(u * TAU * 2) * 0.045) : ease(u);
              fox.x = lerp(em.x0, em.x1, clamp(walkEase, 0, 1));
              fox.y = fox.gy = F.y;
              fox.air = 0;
              const curVis = fox.x + fox.peekEdge * fox.peekSlide * sLoc;
              fox.vx = (curVis - prevVis) / Math.max(0.008, dt);
            } else if (em) {
              const r = fox.surf.rect() || FLOOR.rect();
              const prevX = fox.x;
              const walkEase = isT1 ? (u + Math.sin(u * TAU * 2) * 0.045) : ease(u);
              fox.x = lerp(em.x0, em.x1, clamp(walkEase, 0, 1));
              fox.y = fox.gy = r.y;
              fox.air = 0;
              fox.vx = (fox.x - prevX) / Math.max(0.008, dt);
            }
            if (u >= 1) {
              fox.peekEl = null;
              fox.peekSurf = null;
              fox.peekEdge = 0;
              fox.peekSlide = 0;
              fox.emerge = null;
              fox.vx = 0;
              if (isT1) startGreetSettle();
              else startGreetBound();
            }
            break;
          }

          case 'greetStartle': {
            const r = fox.surf.rect() || FLOOR.rect();
            const away = fox.greetAwayDir;
            fox.dir = away;
            if (fox.st < 0.20) {
              /* crouches to bolt for a beat */
              fox.vx = 0;
              fox.greetBrake = 0;
            } else if (fox.st < 0.50) {
              /* quick 1-2 bolting strides */
              fox.greetBrake = 0;
              fox.vx = damp(fox.vx, away * 215 * SCALE, 15, dt);
              fox.x = clamp(fox.x + fox.vx * dt, r.x0 + 22, r.x1 - 22);
            } else {
              /* brakes sharply mid-step */
              fox.vx = damp(fox.vx, 0, 14, dt);
              fox.x = clamp(fox.x + fox.vx * dt, r.x0 + 22, r.x1 - 22);
              const bu = clamp((fox.st - 0.50) / 0.34, 0, 1);
              fox.greetBrake = Math.sin(Math.PI * bu);
              if (fox.st > 0.72 && fox.greetTarget) {
                fox.look = { x: fox.greetTarget.x, y: fox.greetTarget.y };
                fox.lookT = now;
              }
            }
            if (fox.st > fox.dur) {
              fox.vx = 0;
              fox.greetBrake = 0;
              const t = fox.greetTarget;
              if (t && t.src !== 'viewer' && Math.abs(t.x - fox.x) > 10 * SCALE) {
                fox.dir = Math.sign(t.x - fox.x);
              } else {
                fox.dir = -fox.greetAwayDir;
              }
              fox.greetDir = fox.dir;
              fox.greetNoticed = false;
              fox.sniffAmt = 0;
              set('greetSniff', 0.96);
            }
            break;
          }

          case 'greetSniff': {
            fox.vx = 0;
            const t = fox.greetTarget;
            if (t) {
              fox.look = { x: t.x, y: t.y };
              fox.lookT = now;
              if (t.src !== 'viewer' && Math.abs(t.x - fox.x) > 10 * SCALE) fox.dir = Math.sign(t.x - fox.x);
            }
            /* two crisp nose-lift sniff pulses, then '!' as recognition hits */
            const s1 = Math.exp(-Math.pow((fox.st - 0.16) / 0.062, 2));
            const s2 = Math.exp(-Math.pow((fox.st - 0.42) / 0.062, 2));
            fox.sniffAmt = fox.st < 0.60 ? (s1 + s2) : 0;
            if (!fox.greetNoticed && fox.st >= 0.60) {
              fox.greetNoticed = true;
              const hw = headW();
              puff('!', hw.x, hw.y - 16 * SCALE, 0.85);
            }
            if (fox.st >= 0.60 && fox.st < 0.82) {
              fox.air = Math.sin(Math.PI * ((fox.st - 0.60) / 0.22)) * 5 * SCALE;
            } else {
              fox.air = 0;
            }
            if (fox.st > fox.dur) {
              fox.air = 0;
              fox.sniffAmt = 0;
              startGreetTrot();
            }
            break;
          }

          case 'greetTrot': {
            const d = fox.wx - fox.x;
            const t = fox.greetTarget;
            if (t) { fox.look = { x: t.x, y: t.y }; fox.lookT = now; }
            if (fox.greetMode === 'long' && !fox.greetChattered && fox.st > 0.30) {
              fox.greetChattered = true;
              const hw = headW();
              puff('ek-ek', hw.x + (fox.f >= 0 ? 8 : -8) * SCALE, hw.y - 14 * SCALE, 1.15);
            }
            if (Math.abs(d) < 4 * SCALE || fox.st > fox.dur) {
              fox.vx = 0;
              if (fox.greetMode === 'long') startGreetSettle();
              else startGreetBound();
              break;
            }
            fox.dir = Math.sign(d);
            const ready = Math.max(0, fox.f * fox.dir) * clamp((pz.legs - 0.68) * 3.5, 0, 1) * clamp(1 - pz.sit * 3.5, 0, 1);
            fox.vx = damp(fox.vx, fox.dir * Math.min(fox.spd, Math.abs(d) * 3.4 + 14) * ready, 8.5, dt);
            fox.x += fox.vx * dt;
            if (Math.sign(fox.wx - fox.x) !== Math.sign(d)) fox.x = fox.wx;
            break;
          }

          case 'greetBound': {
            fox.vx = 0;
            const t = fox.greetTarget;
            if (t) { fox.look = { x: t.x, y: t.y }; fox.lookT = now; }
            const u = clamp(fox.st / Math.max(0.1, fox.dur), 0, 1);
            const isT3 = fox.greetMode === 'tier3';
            const coilEnd = isT3 ? 0.14 : 0.18;
            const landStart = isT3 ? 0.84 : 0.80;
            if (!fox.greetChattered && u >= coilEnd + 0.03) {
              fox.greetChattered = true;
              const hw = headW();
              puff('ek-ek', hw.x + (fox.f >= 0 ? 8 : -8) * SCALE, hw.y - 14 * SCALE, 1.15);
            }
            if (u >= coilEnd && u < landStart) {
              const hopU = (u - coilEnd) / (landStart - coilEnd);
              fox.air = Math.sin(Math.PI * hopU) * (isT3 ? 26 : 24) * SCALE;
              /* Tier 3: playful half-turn tail-chase hop mid-air, returning to face you before landing */
              if (isT3) {
                fox.dir = (hopU > 0.12 && hopU < 0.62) ? -fox.greetDir : fox.greetDir;
              }
            } else {
              fox.air = 0;
              fox.dir = fox.greetDir;
            }
            if (u >= 1) {
              fox.air = 0;
              fox.dir = fox.greetDir;
              startGreetSettle();
            }
            break;
          }

          case 'greetSettle': {
            fox.vx = 0;
            fox.air = 0;
            const t = fox.greetTarget;
            if (t) {
              fox.look = { x: t.x, y: t.y };
              fox.lookT = now;
              if (t.src !== 'viewer' && Math.abs(t.x - fox.x) > 12 * SCALE) fox.dir = Math.sign(t.x - fox.x);
            }
            const sweepDur = fox.greetMode === 'tier1' ? 0.36 : fox.greetMode === 'long' ? 0.44 : 0.54;
            fox.tailSweep = clamp(fox.st / sweepDur, 0, 1);
            if (fox.greetHadTrinket && !fox.greetNoticed && fox.st > 0.38) {
              fox.greetNoticed = true;
              const hw = headW();
              puff('h', hw.x, hw.y - 17 * SCALE, 1.35);
            }
            if (fox.st > fox.dur) {
              const mode = fox.greetMode;
              const hadTrinket = fox.greetHadTrinket;
              cancelGreeting();
              if (mode === 'tier3' || memory.tier >= 3) fox.n.calm = Math.max(fox.n.calm, 0.80);
              if (mode !== 'tier1') fox.pleasedTo = now + (hadTrinket ? 1600 : 1200);
              set('sit', rnd(3.5, 6.2));
            }
            break;
          }

          /* --- Fetched same-visit short happy hello (sit + tail wag + 'hello') --- */
          case 'fetchHello': {
            fox.vx = 0;
            fox.air = 0;
            const t = fox.greetTarget;
            if (t) {
              if (fox.look) { fox.look.x = t.x; fox.look.y = t.y; }
              else fox.look = { x: t.x, y: t.y };
              fox.lookT = now;
              if (t.src !== 'viewer' && Math.abs(t.x - fox.x) > 12 * SCALE) fox.dir = Math.sign(t.x - fox.x);
            }
            fox.tailSweep = clamp(fox.st / 0.42, 0, 1);
            if (fox.st > fox.dur) {
              cancelGreeting();
              fox.pleasedTo = now + 1200;
              set('sit', rnd(3.0, 5.2));
            }
            break;
          }

          /* --- Messenger states: ears up + quick look -> turn toward exit side & call -> bound away in long leaps --- */
          case 'msgReact': {
            fox.vx = 0;
            const t = fox.msgTarget;
            if (t) {
              if (fox.look) { fox.look.x = t.x; fox.look.y = t.y; }
              else fox.look = { x: t.x, y: t.y };
              fox.lookT = now;
              if (t.src !== 'viewer' && Math.abs(t.x - fox.x) > 10 * SCALE) fox.dir = Math.sign(t.x - fox.x);
            }
            if (fox.st > fox.dur) {
              fox.dir = fox.msgExitDir;
              fox.look = null;
              fox.msgCalled = false;
              fox.msgCallAt = 0;
              set('msgCall', 5.0);
            }
            break;
          }

          case 'msgCall': {
            /* turns toward the nearer exit side BEFORE calling, then keeps looking that way while words show */
            fox.vx = 0;
            fox.dir = fox.msgExitDir;
            fox.look = null;
            const turned = fox.f * fox.msgExitDir > 0.78 && fox.yaw * fox.msgExitDir > 0.72;
            if (!fox.msgCalled && ((fox.st >= 0.22 && turned) || fox.st >= 0.42)) {
              const total = say('call', { y: SAY_STAND });
              fox.msgCalled = true;
              fox.msgCallAt = fox.st;
              const waitAfter = total > 0 ? Math.max(2.5, total - 1.7) : 3.4;
              fox.dur = fox.st + waitAfter;
            }
            if (fox.msgCalled && fox.st > fox.dur) startMsgBound();
            break;
          }

          case 'msgBound': {
            const b = fox.bound;
            fox.dir = fox.msgExitDir;
            if (b.pause > 0) {
              b.pause = Math.max(0, b.pause - dt);
              fox.vx = fox.dir * 60 * SCALE;
              fox.x += fox.vx * dt;
              fox.air = 0;
              fox.y = fox.gy;
              if (b.pause === 0) {
                b.x0 = fox.x;
                b.y0 = fox.y;
              }
            } else {
              const prevX = fox.x;
              b.u = Math.min(1, b.u + dt / Math.max(0.08, b.T));
              const u = b.u;
              fox.x = lerp(b.x0, b.x1, u);
              const arc = b.A * 4 * u * (1 - u);
              fox.gy = b.dropping ? b.y0 + (b.y1 - b.y0) * u * u : lerp(b.y0, b.y1, u);
              fox.air = arc;
              fox.y = fox.gy - fox.air;
              fox.vx = (fox.x - prevX) / Math.max(0.008, dt);
              if (u >= 1) {
                fox.air = 0;
                fox.y = fox.gy = b.y1;
                b.dropping = false;
                const offPad = 105 * SCALE;
                const offNow = (fox.msgExitDir < 0 && fox.x < -offPad) || (fox.msgExitDir > 0 && fox.x > innerWidth + offPad);
                if (!offNow) launchMsgLeap(false);
              }
            }
            const offPad = 105 * SCALE;
            const off = (fox.msgExitDir < 0 && fox.x < -offPad) || (fox.msgExitDir > 0 && fox.x > innerWidth + offPad);
            if (off || fox.st > fox.dur) {
              if (!fox.msgHandedOff) {
                fox.msgHandedOff = true;
                fox.vx = 0;
                fox.air = 0;
                cursor.release();
                greet.done();
                handoff(fox.msgSide);
              }
            }
            break;
          }

          /* --- Letter rain dodge states: flinch -> quick springy dash/leaps -> wary sky look --- */
          case 'rainFlinch': {
            fox.vx = 0;
            if (fox.rainWakeJump) {
              const hu = clamp(fox.st / 0.20, 0, 1);
              fox.air = hu < 1 ? Math.sin(Math.PI * hu) * 14 * SCALE : 0;
            } else {
              fox.air = 0;
            }
            if (fox.st >= fox.dur) {
              fox.air = 0;
              fox.rainWakeJump = false;
              startRainDash();
            }
            break;
          }

          case 'rainDash': {
            const d = fox.rainDash;
            let r = d.targetSurf && d.targetSurf.rect();
            if (!r) {
              d.targetSurf = FLOOR;
              r = FLOOR.rect();
              d.dropping = true;
            }
            const pad = d.targetSurf.floor ? 24 : 6;
            const lo = r.x0 + pad, hi = Math.max(lo, r.x1 - pad);
            d.tx = clamp(d.tx, lo, hi);
            d.x1 = clamp(d.x1, lo, hi);
            d.y1 = r.y;
            fox.dir = d.dir;

            if (d.pause > 0) {
              d.pause = Math.max(0, d.pause - dt);
              fox.vx = 0;
              fox.air = 0;
              fox.y = fox.gy = d.y1;
              if (d.pause === 0) launchRainHop(d.tx, d.y1, false);
            } else {
              const prevX = fox.x;
              d.u = Math.min(1, d.u + dt / Math.max(0.08, d.T));
              const u = d.u;
              fox.x = lerp(d.x0, d.x1, u);
              const arc = d.A * 4 * u * (1 - u);
              fox.gy = d.dropping ? d.y0 + (d.y1 - d.y0) * u * u : lerp(d.y0, d.y1, u);
              fox.air = arc;
              fox.y = fox.gy - fox.air;
              fox.vx = (fox.x - prevX) / Math.max(0.008, dt);
              if (u >= 1) {
                fox.air = 0;
                fox.x = d.x1;
                fox.y = fox.gy = d.y1;
                fox.surf = d.targetSurf;
                d.dropping = false;
                d.hopsLeft--;
                if (d.hopsLeft > 0 && Math.abs(d.tx - fox.x) > 14 * SCALE) {
                  d.pause = 0.055;
                } else {
                  fox.vx = 0;
                  fox.rainWaryUntil = now + 3200;
                  fox.tiltDir = fox.dir >= 0 ? -1 : 1;
                  set('rainLook', rnd(0.56, 0.70));
                }
              }
            }
            if (fox.state === 'rainDash' && fox.st > fox.dur) {
              fox.air = 0;
              fox.vx = 0;
              fox.surf = d.targetSurf;
              fox.y = fox.gy = d.y1;
              d.dropping = false;
              fox.rainWaryUntil = now + 3200;
              fox.tiltDir = fox.dir >= 0 ? -1 : 1;
              set('rainLook', rnd(0.56, 0.70));
            }
            break;
          }

          case 'rainLook': {
            fox.vx = 0;
            fox.air = 0;
            if (fox.st >= fox.dur) {
              fox.look = null;
              set('sit', rnd(1.8, 3.2));
            }
            break;
          }

          /* --- Pet picker states --- */
          case 'pickWait':
            /* sitting by its own button (or on it), hopeful; on a phone it nods at it now and then */
            fox.vx = 0;
            if (!pk.on) { set('sit', rnd(1.6, 2.6)); break; }
            if (!core.fine && pk.phase === 'at' && pk.target === core.picker.mine && fox.st > 3.2) pkMe();
            break;

          case 'pickMe':
            /* paws up on its own button, nodding yes, happy */
            fox.vx = 0;
            fox.pleasedTo = now + 400;
            if (!pk.on) { set('sit', rnd(1.6, 2.6)); break; }
            if (!core.fine && fox.st > fox.dur) set('pickWait', 0);
            break;

          case 'pickCover':
            /* up on the rival's button with its brush over it */
            fox.vx = 0;
            if (!pk.on) { set('sit', rnd(1.2, 2.0)); break; }
            break;

          case 'pickHey':
            /* caught a click on the covered button: ears flat, a flick of the tail */
            fox.vx = 0;
            if (fox.st > fox.dur) set(pk.on ? 'pickCover' : 'sit', pk.on ? 0 : rnd(1.2, 2.0));
            break;

          case 'pickTry': {
            /* a hop straight up at the button out of reach, and back down */
            fox.vx = 0;
            const u = fox.st / Math.max(0.1, fox.dur);
            fox.air = u > 0.22 && u < 0.82 ? Math.sin(Math.PI * (u - 0.22) / 0.6) * pk.tryH : 0;
            if (!pkOpen()) { fox.air = 0; pkEnd(); break; }
            if (fox.st > fox.dur) {
              fox.air = 0;
              pk.tries++;
              /* three tries with a mouse, two quicker ones on a phone */
              if (pk.tries < (core.fine ? 3 : 2)) set('pickTry', core.fine ? rnd(0.62, 0.74) : 0.55);
              else pkAfterTries();
            }
            break;
          }

          case 'pickWhine':
            fox.vx = 0;
            if (fox.st > fox.dur) set('sit', rnd(2.0, 3.2));
            break;

          case 'pickSad': {
            /* slinking off low to the nearer side; a little slower during the one look back */
            const dir = pk.sadDir;
            fox.dir = dir;
            const glance = fox.st > 0.3 && fox.st < 0.8;
            const ready = Math.max(0.25, fox.f * dir);
            fox.vx = damp(fox.vx, dir * pk.sadSpd * ready * (glance ? 0.55 : 1), 6, dt);
            fox.x += fox.vx * dt;
            if ((dir < 0 && fox.x < -90) || (dir > 0 && fox.x > innerWidth + 90)) {
              fox.vx = 0;
              pk.sad = false;
              goAway(rnd(2.6, 3.6));
            }
            break;
          }

          case 'pickCheer': {
            /* a pounce-hop toward the visitor, then a swish of the brush */
            fox.vx = 0;
            const t = fox.st, r = fox.surf.rect() || FLOOR.rect();
            fox.air = t > 0.22 && t < 0.62 ? Math.sin(Math.PI * (t - 0.22) / 0.4) * 24 * SCALE : 0;
            if (t > 0.22 && t < 0.62) fox.x = clamp(fox.x + fox.dir * 55 * SCALE * dt, r.x0 + 14, r.x1 - 14);
            if (t >= 0.62 && !pk.cheered) {
              pk.cheered = true;
              fox.tailSweep = 0;
              fox.pleasedTo = now + 2000;
              const hh = headW();
              puff('h', hh.x, hh.y - 16 * SCALE, 1.3);
            }
            if (pk.cheered) fox.tailSweep = Math.min(1, fox.tailSweep + dt / 0.55);
            if (t > fox.dur) {
              fox.air = 0;
              fox.tailSweep = 1;
              set('sit', rnd(2.4, 3.8));
            }
            break;
          }
        }
      }

      /* ---------- animation: poses, tail, trot cadence, eyes ---------- */
      function animate(dt, now) {
        fox.now = now;
        const SCALE = core.scale, s = fox.state;
        const msgBusy = MSG_STATES.has(s) || fox.msgLeaving;
        const talkingToVisitor = core.talking && !msgBusy && s !== 'sleep' && !FLIGHT.has(s) && s !== 'away' && s !== 'rainFlinch' && s !== 'rainLook';
        const [rawPose, rawTail] = ST[s] || ST.sit;
        const stl = fox.steal;
        const stealDash = s === 'walk' && (stl.dash || pk.dash);
        let poseName = stealDash ? 'sprint' : s === 'walk' && carry.active ? 'carry' : rawPose;
        let tailName = stealDash ? 'stream' : s === 'walk' && fox.fetchTrot ? 'stream' : rawTail;
        if (s === 'heistGrab' && fox.air > 3) poseName = 'leap';
        else if (s === 'stealFetch' && stl.kind === 'bury') { poseName = 'dig'; tailName = 'flag'; }
        else if (s === 'pickMe' && pk.mode !== 'floor') poseName = 'stand';
        else if (s === 'pickTry') poseName = fox.air > 3 * SCALE ? 'leap' : 'crouch';
        else if (s === 'pickCheer') {
          poseName = fox.st < 0.22 ? 'crouch' : fox.st < 0.62 ? 'leap' : 'sit';
          tailName = fox.st < 0.62 ? 'flag' : 'sit';
        }
        if (s === 'msgBound') {
          poseName = fox.bound.pause > 0 ? 'crouch' : 'leap';
          tailName = 'stream';
        } else if (s === 'rainDash') {
          poseName = fox.rainDash.pause > 0 ? 'crouch' : 'leap';
          tailName = 'stream';
        } else if (GREET_STATES.has(s)) {
          if (s === 'greetWait') {
            if (!fox.peekEl && fox.peekEdge === 0) {
              poseName = 'stand';
              tailName = (fox.fetchActive || (memory.tier >= 3 && memory.longing !== 'long')) ? 'flag' : 'level';
            }
          } else if (s === 'greetEmerge') {
            const u = clamp(fox.st / Math.max(0.1, fox.dur), 0, 1);
            const isT1 = fox.greetMode === 'tier1';
            if (fox.emerge && fox.emerge.mode === 'card' && u < (isT1 ? 0.40 : 0.52)) {
              poseName = isT1 ? 'crouch' : 'leap';
              tailName = isT1 ? 'tuck' : 'flag';
            } else {
              poseName = isT1 ? 'sneak' : 'trot';
              tailName = isT1 ? 'tuck' : 'level';
            }
          } else if (s === 'greetStartle') {
            if (fox.st < 0.20) { poseName = 'crouch'; tailName = 'tuck'; }
            else if (fox.st < 0.50) { poseName = 'sprint'; tailName = 'stream'; }
            else { poseName = 'freeze'; tailName = 'tuck'; }
          } else if (s === 'greetSniff') {
            poseName = fox.st < 0.60 ? 'stand' : 'freeze';
            tailName = fox.st < 0.60 ? 'tuck' : 'pleased';
          } else if (s === 'greetTrot') {
            poseName = 'trot';
            tailName = fox.greetMode === 'long' ? 'pleased' : 'flag';
          } else if (s === 'greetBound') {
            const u = clamp(fox.st / Math.max(0.1, fox.dur), 0, 1);
            const isT3 = fox.greetMode === 'tier3';
            const coilEnd = isT3 ? 0.14 : 0.18, landStart = isT3 ? 0.84 : 0.80;
            if (u < coilEnd) { poseName = 'crouch'; tailName = isT3 ? 'flag' : 'tuck'; }
            else if (u < landStart) { poseName = isT3 ? 'chase' : 'leap'; tailName = isT3 ? 'chase' : 'flag'; }
            else { poseName = 'crouch'; tailName = 'pleased'; }
          } else if (s === 'greetSettle') {
            poseName = fox.greetMode === 'tier1' ? 'sit' : 'smug';
            tailName = fox.greetMode === 'tier1' ? 'sit' : 'pleased';
          } else if (s === 'fetchHello') {
            poseName = 'smug';
            tailName = 'pleased';
          }
        }
        const k = s === 'sleep' || s === 'loaf' ? 3.8
          : s === 'rainFlinch' ? 22
          : s === 'rainDash' ? 18
          : MSG_STATES.has(s) ? (s === 'msgBound' ? 16 : 11)
          : GREET_STATES.has(s) ? (s === 'greetSettle' || s === 'fetchHello' ? 7.5 : 13)
          : BUSY.has(s) ? 14 : 7.5;
        const P = POSE[poseName];
        for (const key of PK) pz[key] = damp(pz[key], P[key], k, dt);
        if (s === 'greetSniff' && fox.sniffAmt > 0.01) {
          pz.ky -= fox.sniffAmt * 1.5;
        }

        /* mousing dive pitch rotation, greeting/messenger bound tilt, & hind-leg kick */
        let rotT = 0, kickT = 0;
        if (s === 'diveArc' && fox.j) {
          const u = fox.j.u;
          if (u < 0.38) rotT = lerp(-0.35, -0.78, ease(u / 0.38));
          else if (u < 0.62) rotT = lerp(-0.78, 1.05, ease((u - 0.38) / 0.24));
          else {
            rotT = lerp(1.05, 1.18, (u - 0.62) / 0.38);
            kickT = Math.sin(u * 28);
          }
        } else if (s === 'divePin') {
          kickT = Math.sin(fox.st * 24) * (1 - clamp(fox.st / 0.44, 0, 1));
        } else if (s === 'greetStartle' && fox.greetBrake > 0.02) {
          rotT = -0.15 * fox.greetBrake;
        } else if (s === 'greetBound' && fox.greetMode !== 'tier3' && fox.air > 2) {
          const u = clamp(fox.st / Math.max(0.1, fox.dur), 0, 1);
          const hopU = clamp((u - 0.18) / 0.62, 0, 1);
          rotT = lerp(-0.18, 0.14, hopU);
        } else if (s === 'msgBound' && fox.bound.pause === 0) {
          rotT = lerp(-0.22, 0.18, fox.bound.u);
        } else if (s === 'rainDash' && fox.rainDash.pause === 0) {
          rotT = lerp(-0.20, 0.16, fox.rainDash.u);
        } else if (s === 'pickTry' && fox.air > 2) {
          /* nose up, straining toward the button */
          rotT = -0.42 * clamp(fox.air / (20 * SCALE), 0, 1);
        } else if (s === 'pickCheer' && fox.air > 2) {
          rotT = lerp(-0.2, 0.15, clamp((fox.st - 0.22) / 0.4, 0, 1));
        }
        if (stl.phase === 'carry' && carry.active && !FLIGHT.has(s) && s !== 'jump') rotT -= 0.12 * clamp(cursor.tug(), 0, 1.2);
        fox.bodyRot = damp(fox.bodyRot, rotT, s === 'diveArc' ? 22 : 16, dt);
        fox.kick = damp(fox.kick, kickT, 20, dt);

        /* tail target */
        const pleased = now < fox.pleasedTo || s === 'fetchHello' || (s === 'greetSettle' && fox.greetMode !== 'tier1');
        const tKey = pleased && REST.has(s) ? 'pleased' : tailName;
        const T = TAIL[tKey];
        for (const key of ['a0', 'c', 'A', 'w']) tl[key] = damp(tl[key], T[key], 5.5, dt);
        if (s === 'greetTrot' && fox.greetMode === 'long') {
          tl.A = damp(tl.A, 0.44, 8, dt);
          tl.w = damp(tl.w, 8.8, 8, dt);
        }
        tl.puff = damp(tl.puff, T.puff, 8, dt);
        fox.tt += dt;

        const viewerGreet = GREET_ACTIVE.has(s) && fox.greetTarget && fox.greetTarget.src === 'viewer';
        const viewerTalk = talkingToVisitor && fox.talkTarget.active && fox.talkTarget.src === 'viewer';
        let fTarget = fox.dir;
        if (s === 'msgReact') {
          if (fox.msgTarget && fox.msgTarget.src === 'viewer') fTarget = fox.dir * 0.55;
        } else if (s === 'msgCall' || s === 'msgBound') {
          fTarget = fox.msgExitDir;
        } else if (viewerGreet) {
          if (s === 'greetPeek') fTarget = fox.dir * 0.58;
          else if (s === 'greetSniff') fTarget = fox.dir * 0.62;
          else if (s === 'greetSettle' || s === 'fetchHello') fTarget = fox.dir * 0.48;
        } else if (viewerTalk) {
          fTarget = fox.dir * 0.48;
        } else if (s === 'rainLook') {
          fTarget = fox.dir * 0.85;
        }
        const fRate = s === 'tailChase' || (s === 'greetBound' && fox.greetMode === 'tier3') || s === 'msgCall' ? 14 : 10;
        fox.f = damp(fox.f, fTarget, fRate, dt);
        const speedNorm = s === 'flee' || s === 'peekSprint' || s === 'stealBolt' || s === 'pickSad' || stealDash || (s === 'walk' && fox.fetchTrot) || (s === 'greetStartle' && fox.st >= 0.20 && fox.st < 0.50) ? 1.35 : 1;
        fox.walk = damp(fox.walk, clamp(Math.abs(fox.vx) / (44 * SCALE), 0, speedNorm), 11, dt);
        /* trot cadence: brisker than the cat's walk */
        fox.phase = (fox.phase + Math.abs(fox.vx) * dt / (28 * SCALE)) % 1;
        fox.bob = fox.walk * 1.15 * Math.sin(fox.phase * TAU * 2);
        fox.br += dt * TAU / (s === 'sleep' ? 3.5 : 2.1);

        /* 2.5D head orientation + iconic fox head tilt */
        let yawT = fox.dir, pitchT = 0, rollT = pz.tilt * fox.f, exT = 0, eyT = 0;
        const noLook = s === 'sleep' || s === 'stretch' || s === 'jump' || s === 'diveArc' || s === 'prejump'
          || s === 'flee' || s === 'peekSprint' || s === 'dig' || s === 'tailChase'
          || s === 'greetStartle' || (s === 'greetBound' && fox.greetMode === 'tier3')
          || s === 'msgCall' || s === 'msgBound' || s === 'rainFlinch' || s === 'rainDash' || s === 'rainLook'
          || s === 'stealSneak' || s === 'stealBolt' || s === 'stealGive' || stl.phase === 'carry'
          || viewerGreet || viewerTalk;
        const looking = fox.look && !noLook;
        if (s === 'msgReact') {
          const viewerMsg = !!(fox.msgTarget && fox.msgTarget.src === 'viewer');
          if (viewerMsg) {
            yawT = 0;
            pitchT = -0.10;
            rollT = fox.tiltDir * 0.16;
          } else if (looking) {
            const h = headW();
            const dx = fox.look.x - h.x, dy = fox.look.y - h.y;
            yawT = clamp(dx / 88, -1, 1);
            pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 92)), -0.62, 0.48);
            rollT = pz.tilt * fox.f + fox.tiltDir * 0.16;
            exT = clamp((yawT - fox.yaw) * 2.2, -1, 1);
            eyT = clamp((pitchT - fox.pitchY / 3.2) * 2.6, -1, 1);
          }
        } else if (s === 'msgCall') {
          /* calling off the edge of the screen to the owner's pet */
          const yipT = fox.msgCalled ? (fox.st - fox.msgCallAt) : -1;
          const yipBob = yipT >= 0 && yipT < 0.75 ? Math.max(0, Math.sin(yipT * Math.PI / 0.36)) * 0.16 : 0;
          yawT = fox.msgExitDir * 0.96;
          pitchT = -0.16 - yipBob;
          rollT = -fox.msgExitDir * 0.05;
          exT = fox.msgExitDir * 0.85;
        } else if (s === 'msgBound') {
          yawT = fox.msgExitDir;
          pitchT = -0.06;
        } else if (s === 'rainFlinch') {
          yawT = fox.dir * 0.55;
          pitchT = 0.24;
          rollT = fox.dir * 0.14;
        } else if (s === 'rainDash') {
          yawT = fox.dir;
          pitchT = -0.04;
        } else if (s === 'rainLook') {
          const dx = fox.rainX - fox.x;
          yawT = clamp(dx / 170, -0.45, 0.45);
          pitchT = -0.58;
          rollT = fox.tiltDir * 0.16;
          exT = clamp((yawT - fox.yaw) * 1.8, -0.8, 0.8);
          eyT = -0.82;
        } else if (s === 'greetStartle') {
          if (fox.st < 0.22) {
            yawT = -fox.greetAwayDir * 0.35;
            pitchT = 0.08;
          } else if (fox.st > 0.72) {
            yawT = -fox.greetAwayDir * 0.62;
            pitchT = -0.06;
          } else {
            yawT = fox.greetAwayDir;
          }
        } else if (s === 'greetBound' && fox.greetMode === 'tier3') {
          const u = clamp(fox.st / Math.max(0.1, fox.dur), 0, 1);
          const midAir = u > 0.16 && u < 0.72;
          yawT = midAir ? -fox.dir * 0.68 : (viewerGreet ? 0 : fox.greetDir);
          rollT = midAir ? -fox.dir * 0.24 : 0;
        } else if (PICK_STATES.has(s)) {
          const h = headW(), fd = fox.dir >= 0 ? 1 : -1, t = fox.st;
          if (s === 'pickMe' || s === 'pickWait' || s === 'pickCover') {
            /* all through the picker game it keeps its head and eyes on the mouse (with no mouse: on the
               button it is at) */
            const R = pk.rects[pk.target || core.picker.mine];
            const tx = M.has ? M.x : (R.x0 + R.x1) * 0.5, ty = M.has ? M.y : (R.y0 + R.y1) * 0.5;
            const dx = tx - h.x, dy = ty - h.y;
            const baseYaw = clamp(dx / 88, -1, 1);
            const basePitch = clamp(Math.atan2(dy, Math.hypot(dx, 92)), -0.62, 0.48);
            yawT = baseYaw;
            pitchT = basePitch;
            exT = clamp(dx / 60, -1, 1);
            eyT = clamp(basePitch * 2.2, -1, 1);
            if (s === 'pickMe') {
              /* yes, me: nodding at the mouse over its own button */
              pitchT = clamp(basePitch, -0.5, 0.3) + Math.sin(t * 9.5) * 0.32;
              rollT = fd * 0.06;
            } else if (s === 'pickWait') {
              /* hopeful, a little tilt */
              rollT = fox.tiltDir * 0.1;
            } else {
              /* no, no: a head shake facing the mouse every ~1.7 s, the eyes staying on it */
              const cyc = t % 1.7, env = cyc < 0.8 ? Math.sin(Math.PI * cyc / 0.8) : 0;
              const shake = Math.sin(t * 13) * 0.5 * env;
              yawT = clamp(baseYaw * 0.8 + shake, -1, 1);
              exT = clamp(dx / 60 - shake * 1.2, -1, 1);
              rollT = -shake * 0.12;
            }
          } else if (s === 'pickHey') {
            /* hey!: glaring at the hand that clicked */
            const tx = M.has ? M.x : h.x, ty = M.has ? M.y : h.y;
            const dx = tx - h.x, dy = ty - h.y;
            yawT = clamp(dx / 88, -1, 1);
            pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 92)), -0.5, 0.4) - 0.08;
            exT = clamp(dx / 60, -1, 1);
          } else if (s === 'pickTry') {
            /* eyes up on the button it cannot reach */
            yawT = fd * 0.55;
            pitchT = -0.62;
            eyT = -0.95;
            exT = fd * 0.4;
          } else if (s === 'pickWhine') {
            /* head low, eyes still up on it */
            yawT = fd * 0.45;
            pitchT = 0.3;
            rollT = fox.tiltDir * 0.12;
            eyT = -0.6;
          } else if (s === 'pickSad') {
            /* head low toward the edge; once, a look back at the chosen one */
            if (t > 0.3 && t < 0.8) {
              const dx = pk.sadX - h.x, dy = pk.sadY - h.y;
              yawT = clamp(dx / 88, -1, 1);
              pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 92)), -0.4, 0.4);
              exT = clamp(dx / 60, -1, 1);
            } else { yawT = fd * 0.9; pitchT = 0.34; }
          } else {
            /* the cheer: bright and facing the visitor */
            yawT = t < 0.62 ? fd : fd * 0.25;
            pitchT = -0.1;
            rollT = fd * 0.08;
          }
        } else if (viewerGreet || viewerTalk) {
          yawT = s === 'greetTrot' || s === 'greetEmerge' ? fox.dir * 0.38 : 0;
          pitchT = s === 'greetPeek' ? -0.10 : (s === 'greetSettle' || s === 'fetchHello') ? -0.06 : -0.08;
          rollT = ((s === 'greetSettle' || s === 'fetchHello') ? 0.06 : 0.04) * fox.dir;
        } else if (STEAL_HEAD.has(s)) {
          const h = headW(), fd = fox.dir >= 0 ? 1 : -1;
          if (s === 'stealGlance') {
            /* back over its shoulder toward the visitor, then the other way (up and ahead), then a peek at us */
            const u = clamp(fox.st / Math.max(0.1, fox.dur), 0, 1);
            if (u < 0.4) { yawT = -fd * 0.95; pitchT = -0.04; rollT = -fd * 0.12; exT = -fd * 0.8; }
            else if (u < 0.74) { yawT = fd; pitchT = -0.16; rollT = fd * 0.14; exT = fd * 0.8; eyT = -0.4; }
            else if (u < 0.9) { yawT = fd * 0.18; pitchT = -0.06; exT = 0; }
          } else if (s === 'stealInnocent') {
            if (stl.peekSpot) {
              /* a sly sideways glance at the hiding place */
              const dx = stl.x - h.x, dy = stl.y - h.y;
              yawT = clamp(dx / 88, -1, 1);
              pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 92)), -0.62, 0.48);
              exT = clamp(dx / 60, -1, 1);
              eyT = 0.5;
            } else {
              /* who, me? head up and a little tilted, eyes rolled up and away */
              yawT = fd * 0.12;
              pitchT = -0.2;
              rollT = fox.tiltDir * 0.14;
              exT = fox.tiltDir * 0.55;
              eyT = -0.85;
            }
          } else if (s === 'stealSheepish' || s === 'stealCaught') {
            /* looks back at the visitor's hand: head low and tilted when sheepish */
            const tx = M.has ? M.x : h.x - fd * 80, ty = M.has ? M.y : h.y;
            const dx = tx - h.x, dy = ty - h.y;
            yawT = clamp(dx / 88, -1, 1);
            pitchT = s === 'stealSheepish' ? 0.22 : clamp(Math.atan2(dy, Math.hypot(dx, 92)), -0.5, 0.4);
            rollT = s === 'stealSheepish' ? fox.tiltDir * 0.22 : 0;
            exT = clamp((yawT - fox.yaw) * 2.2, -1, 1);
            eyT = s === 'stealSheepish' ? -0.6 : 0;
          } else if (s === 'stealStartle') {
            /* stares at the empty hiding place */
            const dx = stl.x - h.x, dy = stl.y - h.y;
            yawT = clamp(dx / 88, -1, 1);
            pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 92)), -0.62, 0.48);
            exT = clamp(dx / 60, -1, 1);
          } else if (s === 'stealSulk') {
            /* turned away, chin up */
            yawT = fd * 0.9;
            pitchT = -0.2;
            rollT = -fd * 0.1;
          } else {
            /* nose down at work: tucking, digging, covering, fetching */
            yawT = fd * 0.92;
            pitchT = s === 'stealCover' ? 0.3 + 0.22 * Math.sin(fox.st * 9) : 0.36;
          }
        } else if (looking) {
          const h = headW();
          const dx = fox.look.x - h.x, dy = fox.look.y - h.y;
          const canTurnBack = s === 'sit' || s === 'loaf' || s === 'tilt' || s === 'peekOut' || s === 'peekFlatUp' || s === 'heistSmug'
            || s === 'greetPeek' || s === 'greetSettle' || s === 'greetSniff' || s === 'fetchHello' || talkingToVisitor;
          yawT = canTurnBack
            ? clamp(dx / 88, -1, 1)
            : fox.dir > 0 ? clamp(dx / 84, -0.15, 1) : clamp(dx / 84, -1, 0.15);
          pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 92)), -0.62, 0.48);
          const front = Math.max(0, 1 - Math.abs(yawT) * 1.35);
          rollT = pz.tilt * fox.f + pitchT * yawT * 0.65 + clamp(dx / 120, -1, 1) * 0.14 * front;
          exT = clamp((yawT - fox.yaw) * 2.2, -1, 1);
          eyT = clamp((pitchT - fox.pitchY / 3.2) * 2.6, -1, 1);
        }
        /* curious head tilt & double nose-lift sniff */
        if (s === 'tilt' && !talkingToVisitor) {
          const wave = Math.sin(fox.st * 2.3) > -0.2 ? 1 : -0.7;
          rollT += fox.tiltDir * 0.42 * wave;
          if (!looking) yawT = fox.dir * 0.35;
        } else if (s === 'diveFreeze') {
          rollT += fox.tiltDir * 0.28;
        } else if (s === 'greetPeek') {
          const tiltRamp = clamp((fox.st - 0.10) / 0.24, 0, 1);
          rollT += fox.tiltDir * (fox.greetMode === 'tier1' ? 0.26 : 0.30) * tiltRamp;
        } else if (s === 'greetSniff') {
          if (fox.st < 0.60) {
            pitchT = -0.34 - 0.30 * fox.sniffAmt;
            rollT += fox.tiltDir * 0.08 * fox.sniffAmt;
          } else {
            pitchT = -0.12;
            rollT += fox.tiltDir * 0.24;
          }
        } else if (s === 'greetSettle' && fox.greetHadTrinket && fox.st < 0.35) {
          pitchT = 0.26;
        } else if (fox.gpsMode && REST.has(s) && !talkingToVisitor) {
          rollT += Math.sin(fox.tt * 1.9) * 0.16;
        } else if (s === 'tailChase') {
          yawT = -fox.dir * 0.65;
          rollT = -fox.dir * 0.25;
        } else if (s === 'sleep') {
          /* tuck the snout neatly into the curled oval beside the wrapped bushy tail */
          yawT = fox.dir * 0.32;
          rollT = fox.dir * 0.16;
        }
        fox.rainOverlayAmt = damp(fox.rainOverlayAmt, fox.rainOverlayT > 0 ? 1 : 0, fox.rainOverlayT > 0 ? 28 : 14, dt);
        if (fox.rainOverlayAmt > 0.01 && s !== 'rainFlinch') {
          pitchT += 0.24 * fox.rainOverlayAmt;
        }
        fox.yaw = damp(fox.yaw, yawT, s === 'msgCall' ? 13 : s === 'pickCover' ? 17 : 11, dt);
        fox.pitchY = damp(fox.pitchY, Math.sin(pitchT) * 3.1, s === 'greetSniff' || s === 'msgCall' || s === 'rainFlinch' || s === 'rainLook' || s === 'pickMe' || fox.rainOverlayT > 0 ? 16 : 9, dt);
        fox.hang = damp(fox.hang, rollT, 7.5, dt);
        fox.eyeX = damp(fox.eyeX, exT, 13, dt);
        fox.eyeY = damp(fox.eyeY, eyT, 13, dt);

        /* blinking & expression */
        if (now > fox.blinkAt) { fox.blinkTo = now + 125; fox.blinkAt = now + rnd(2600, 6200); }
        const flinching = s === 'rainFlinch' || fox.rainOverlayT > 0;
        let openT = 1;
        if (s === 'sleep' || flinching) openT = 0;
        else if (MSG_STATES.has(s) || s === 'rainLook') openT = 1;
        else if (s === 'fetchHello') openT = 0.85;
        else if (s === 'greetSettle' && fox.greetMode !== 'tier1') openT = fox.st < 0.26 ? 0.82 : 0.38;
        else if (s === 'heistSmug' || (pleased && !talkingToVisitor)) openT = 0.36;
        else if (s === 'heistSneak' || s === 'stealSneak') openT = 0.72;
        else if (s === 'stealSulk') openT = 0.5;
        else if (s === 'stealSheepish') openT = 0.8;
        else if (s === 'pickSad') openT = 0.55;
        else if (s === 'pickWhine') openT = 0.62;
        if (now < fox.blinkTo && s !== 'sleep' && !flinching && s !== 'rainLook' && !GREET_ACTIVE.has(s) && !MSG_STATES.has(s)) openT = 0;
        fox.open = damp(fox.open, openT, s === 'sleep' ? 4 : flinching ? 26 : 18, dt);
        /* wide eyes when caught red-handed or when the hiding place turns up empty */
        fox.wide = damp(fox.wide, s === 'stealCaught' || s === 'stealStartle' ? 1 : s === 'pickHey' ? 0.7 : s === 'pickCover' ? 0.25 : 0, 16, dt);
        /* the brush draped over a rival's button, and its flick on a caught click */
        pk.drape = damp(pk.drape, s === 'pickCover' || s === 'pickHey' ? 1 : 0, s === 'pickCover' || s === 'pickHey' ? 3.2 : 12, dt);
        pk.flick = s === 'pickHey' ? Math.sin(Math.PI * clamp(fox.st / 0.5, 0, 1)) : damp(pk.flick, 0, 10, dt);

        /* vertical slit pupil dilation: narrow by day, wider at night/hunting/gps firefly */
        const dilT = (s === 'diveFreeze' || s === 'diveCrouch' || s === 'diveArc' || s === 'diveHold' || fox.gpsMode)
          ? 0.92
          : s === 'stealCaught' ? 0.95
          : s === 'flee' || s === 'peekSprint' || s === 'greetStartle' || s === 'rainDash' || s === 'stealBolt' || s === 'stealStartle' ? 0.85
          : s === 'stealGlance' ? 0.62
          : s === 'pickHey' ? 0.85
          : s === 'pickCover' ? 0.7
          : s === 'pickTry' ? 0.6
          : s === 'msgReact' || s === 'rainLook' ? 0.78
          : s === 'msgCall' || s === 'msgBound' ? 0.68
          : s === 'greetPeek' || (s === 'greetSniff' && fox.st >= 0.60) ? 0.74
          : isNight() ? 0.58 : 0.22;
        fox.dil = damp(fox.dil, dilT, 5.5, dt);

        /* ears: pitched forward on recognition/peeking/listening; pinned back on bolt; flattened sideways on rain flinch */
        let earT = 0;
        if (s === 'flee') earT = 1.05;
        else if (s === 'peekFlat') earT = 0.95;
        else if (s === 'peekSprint') earT = 0.85;
        else if (s === 'shyStep') earT = 0.65;
        else if (s === 'stealBolt') earT = 1.0;
        else if (s === 'pickTry') earT = 0.75;
        else if (s === 'pickWhine') earT = 0.7;
        else if (s === 'pickSad') earT = 0.72;
        else if (s === 'pickHey') earT = 0.8;
        else if (s === 'pickCover') earT = 0.32;
        else if (s === 'pickMe' || s === 'pickCheer') earT = -0.28;
        else if (s === 'pickWait') earT = -0.2;
        else if (s === 'stealSneak') earT = 0.4;
        else if (s === 'stealGlance') earT = -0.3;
        else if (s === 'stealSheepish') earT = 0.55;
        else if (s === 'stealSulk') earT = 0.38;
        else if (s === 'stealStartle') earT = -0.42;
        else if (s === 'stealTuck' || s === 'stealDig' || s === 'stealCover') earT = 0.2;
        else if (s === 'stealInnocent') earT = -0.1;
        else if (s === 'stealGive') earT = -0.2;
        else if (s === 'rainFlinch') earT = 0;
        else if (s === 'rainDash') earT = 0.55;
        else if (s === 'rainLook') earT = -0.34;
        else if (s === 'msgReact') earT = -0.36;
        else if (s === 'msgCall') earT = -0.34;
        else if (s === 'msgBound') earT = 0.35;
        else if (s === 'fetchHello') earT = -0.18;
        else if (s === 'walk' && fox.fetchTrot) earT = -0.22;
        else if (s === 'greetStartle') earT = fox.st < 0.62 ? 1.0 : 0.45;
        else if (s === 'greetSniff') earT = fox.st < 0.60 ? (-0.16 - 0.14 * fox.sniffAmt) : -0.38;
        else if (s === 'greetPeek') earT = fox.greetMode === 'tier1' ? -0.26 : -0.36;
        else if (s === 'greetWait') earT = fox.peekEl || fox.peekEdge !== 0 ? -0.18 : (fox.fetchActive ? -0.20 : 0);
        else if (s === 'greetEmerge') earT = fox.greetMode === 'tier1' ? -0.14 : -0.26;
        else if (s === 'greetTrot') earT = fox.greetMode === 'long' ? 0.42 : -0.24;
        else if (s === 'greetBound') earT = -0.28;
        else if (s === 'greetSettle') earT = fox.greetMode === 'tier1' ? -0.12 : 0.16;
        else if (talkingToVisitor) earT = -0.16;
        else if (s === 'diveFreeze' || s === 'diveCrouch' || s === 'peekOut' || s === 'peekFlatUp' || fox.gpsMode) earT = -0.28;
        else if (pleased || s === 'heistSmug') earT = 0.22;

        fox.ear = damp(fox.ear, earT, s === 'rainLook' ? 14 : 10, dt);
        const earsFlat = flinching || s === 'stealCaught' || (s === 'pickHey' && fox.st < 0.55);
        fox.earFlat = damp(fox.earFlat, earsFlat ? 1 : 0, earsFlat ? 24 : 12, dt);
        const asymT = s === 'rainLook' ? Math.sin(fox.st * 12) * 0.26
          : s === 'stealGlance' ? Math.sin(fox.st * 9) * 0.34
          : s === 'stealInnocent' ? fox.tiltDir * 0.12
          : s === 'pickCover' ? Math.sin(fox.st * 8) * 0.3
          : (s === 'tilt' || s === 'diveFreeze' || s === 'greetPeek' || s === 'msgReact' || (s === 'greetSniff' && fox.st >= 0.60))
          ? fox.tiltDir * 0.22 : 0;
        fox.earAsym = damp(fox.earAsym, asymT, s === 'rainLook' ? 14 : 8, dt);
        fox.twitch = damp(fox.twitch, 0, 8, dt);
        if (!stl.moundOn && stl.mound > 0) stl.mound = Math.max(0, stl.mound - dt * 3);

        if (s === 'sleep') {
          if (chance(dt * 0.55)) {
            const h = headW();
            puff('z', h.x + (fox.f >= 0 ? 5 : -5), h.y - 10 * SCALE, 2.4);
          }
        } else if (core.parts.length) {
          /* clear lingering sleep 'z' particles immediately when the fox wakes */
          for (let i = core.parts.length - 1; i >= 0; i--) {
            if (core.parts[i].k === 'z') core.parts.splice(i, 1);
          }
        }
      }

      /* ---------- drawing: flat shapes, crisp fox anatomy, zero gradients/blur ---------- */
      function feet() {
        const s = fox.state;
        const W = fox.walk * clamp(1 - pz.sit * 4, 0, 1);
        const sprint = s === 'flee' || s === 'peekSprint' || s === 'stealBolt' || (s === 'walk' && (fox.steal.dash || pk.dash))
          || (s === 'greetStartle' && fox.st >= 0.20 && fox.st < 0.50) ? 1 : 0;
        const slowSneak = s === 'heistSneak' || s === 'stealSneak' || s === 'pickSad' || (s === 'greetEmerge' && fox.greetMode === 'tier1');
        const st = (sprint ? 34 : slowSneak ? 18 : 27) * clamp(W, 0, 1.2);
        const liftH = (sprint ? 10 : slowSneak ? 4.5 : 7.5) * clamp(W, 0, 1.2);
        const ph = fox.phase;

        const g = (off, base) => {
          const q = (ph + off) % 1;
          if (q < 0.52) return [base + st * (0.5 - q / 0.52), 0];
          const u = (q - 0.52) / 0.48;
          return [base + st * (-0.5 + u), -liftH * Math.sin(Math.PI * u)];
        };

        /* in a sit, front paws plant directly under the chest/head and hind leg folds neatly under the haunch */
        const fb = pz.sx + 1 + pz.reach * 18 + pz.sit * 4.5;
        const ffBase = fb - 3 + pz.sit * 5.0;
        const bb = pz.hx + 1 + pz.sit * 6;
        /* diagonal trot pairs: (fn + bf) together, (ff + bn) together; rotary gallop when fleeing/sprinting */
        const out = sprint
          ? { fn: g(0.0, fb), ff: g(0.14, ffBase), bn: g(0.54, bb), bf: g(0.68, bb - 3) }
          : { fn: g(0.0, fb), bf: g(0.02, bb - 3), ff: g(0.5, ffBase), bn: g(0.52, bb) };

        if (pz.ext > 0.01) {
          const e = pz.ext;
          const isDive = s === 'diveArc';
          const u = isDive && fox.j ? fox.j.u : 0.5;
          const F = isDive
            ? (u < 0.48 ? [pz.sx + 10, pz.sy + 18] : [pz.sx + 15, pz.sy + 15])
            : [pz.sx + 14, pz.sy + 17];
          const kickN = fox.kick * 4.5, kickF = -fox.kick * 4.5;
          const BN = isDive
            ? [pz.hx - 9 + kickN * 0.45, pz.hy + 20 + kickN * 0.35]
            : [pz.hx - 12, pz.hy + 19];
          const BF = isDive
            ? [pz.hx - 12 + kickF * 0.45, pz.hy + 19 + kickF * 0.35]
            : [pz.hx - 14, pz.hy + 18];
          out.fn[0] = lerp(out.fn[0], F[0], e);     out.fn[1] = lerp(out.fn[1], F[1], e);
          out.ff[0] = lerp(out.ff[0], F[0] - 3, e); out.ff[1] = lerp(out.ff[1], F[1] + 1.5, e);
          out.bn[0] = lerp(out.bn[0], BN[0], e);    out.bn[1] = lerp(out.bn[1], BN[1], e);
          out.bf[0] = lerp(out.bf[0], BF[0], e);    out.bf[1] = lerp(out.bf[1], BF[1], e);
        }

        if (s === 'divePin') {
          /* nose-first pin: front paws braced forward, hind legs kicking lightly */
          out.fn[0] = pz.sx + 14; out.fn[1] = -1;
          out.ff[0] = pz.sx + 10; out.ff[1] = -1;
          out.bn[1] = -Math.max(0, fox.kick * 5);
          out.bf[1] = -Math.max(0, -fox.kick * 5);
        } else if (s === 'greetBound' && fox.greetMode !== 'tier3' && fox.air > 2) {
          /* playful low bounding hop: front paws tucked neatly together, hind paws together */
          out.fn[0] = pz.sx + 9.5; out.fn[1] = pz.sy + 18.5;
          out.ff[0] = pz.sx + 7.5; out.ff[1] = pz.sy + 19.0;
          out.bn[0] = pz.hx - 8.0; out.bn[1] = pz.hy + 18.5;
          out.bf[0] = pz.hx - 10.0; out.bf[1] = pz.hy + 19.0;
        } else if (s === 'greetStartle' && fox.greetBrake > 0.08) {
          /* mid-step brake: front paws planted stiffly ahead */
          const brk = fox.greetBrake;
          out.fn[0] = lerp(out.fn[0], pz.sx + 12.5, brk); out.fn[1] = 0;
          out.ff[0] = lerp(out.ff[0], pz.sx + 9.0, brk);  out.ff[1] = 0;
          out.bn[0] = lerp(out.bn[0], pz.hx - 4.0, brk);  out.bn[1] = 0;
        } else if (s === 'pickMe' && pk.mode === 'floor') {
          /* reared up: both front paws held up on the lower part of its button, bobbing with the nod */
          const nod = Math.sin(fox.st * 9.5) * 1.2;
          out.fn[0] = pz.sx + REAR_PAW;       out.fn[1] = pk.pawY + nod;
          out.ff[0] = pz.sx + REAR_PAW - 2.5; out.ff[1] = pk.pawY + 2 - nod;
        } else if (s === 'pickMe') {
          /* standing on its own button: patting it, this one */
          const p1 = fox.st * 7;
          out.fn[0] = pz.sx + 10; out.fn[1] = -Math.max(0, Math.sin(p1)) * 5;
          out.ff[0] = pz.sx + 7;  out.ff[1] = -Math.max(0, Math.sin(p1 + Math.PI)) * 5;
        } else if (s === 'dig' || s === 'stealDig' || (s === 'stealFetch' && fox.steal.kind === 'bury')) {
          /* alternating front-paw digging strokes */
          const p1 = fox.digPhase, p2 = fox.digPhase + Math.PI;
          out.fn = [pz.sx + 11 + Math.cos(p1) * 7, -2 - Math.max(0, Math.sin(p1)) * 7];
          out.ff = [pz.sx + 8 + Math.cos(p2) * 7, -2 - Math.max(0, Math.sin(p2)) * 7];
        }
        return out;
      }

      /* long thin fox leg with dark charcoal-black "sock" on lower half & dainty paw */
      function leg(x0, y0, x1, y1, near, back, bf) {
        const ab = Math.abs(bf);
        const upperCol = near ? COL.fur : COL.far;
        const sockCol = near ? COL.sock : COL.sockFar;
        const lift = clamp(-y1 / 7, 0, 1);
        const ay = y1 - 1.6;
        /* bend perpendicular to the leg vector so hocks & socks stay crisp even when extended mid-leap/dive */
        const ldx = x1 - x0, ldy = ay - y0, ld = Math.hypot(ldx, ldy) || 1;
        const bend = back ? 4.8 : -(lerp(1.0 + lift * 2.2, 0.35, pz.sit));
        const jx = lerp(x0, x1, back ? 0.50 : 0.46) + (-ldy / ld) * bend * bf;
        const jy = lerp(y0, ay, back ? 0.52 : 0.48) + (ldx / ld) * bend * bf;

        const perp = (ax, ay0, bx, by0) => {
          const d = Math.hypot(bx - ax, by0 - ay0) || 1;
          return [-(by0 - ay0) / d, (bx - ax) / d];
        };
        const [n0x, n0y] = perp(x0, y0, jx, jy);
        const [n2x, n2y] = perp(jx, jy, x1, ay);
        const mx = n0x + n2x, my = n0y + n2y, md = Math.hypot(mx, my) || 1;
        const n1x = mx / md, n1y = my / md;
        const s = near ? 1 : 0.92;
        const w0 = (back ? 4.4 : 3.4) * s, w1 = (back ? 2.1 : 1.9) * s, w2 = 1.35 * s;

        /* upper leg (hip/shoulder to hock/knee) in coat fur */
        ctx.fillStyle = upperCol;
        disc(x0, y0, w0 * 0.88);
        ctx.beginPath();
        ctx.moveTo(x0 + n0x * w0, y0 + n0y * w0);
        ctx.lineTo(jx + n1x * w1, jy + n1y * w1);
        ctx.lineTo(jx - n1x * w1, jy - n1y * w1);
        ctx.lineTo(x0 - n0x * w0, y0 - n0y * w0);
        ctx.closePath();
        ctx.fill();

        /* lower leg ("dark sock") from joint to dainty paw */
        ctx.fillStyle = sockCol;
        disc(jx, jy, w1 * 0.92);
        ctx.beginPath();
        ctx.moveTo(jx + n1x * w1, jy + n1y * w1);
        ctx.lineTo(x1 + n2x * w2, ay + n2y * w2);
        ctx.lineTo(x1 - n2x * w2, ay - n2y * w2);
        ctx.lineTo(jx - n1x * w1, jy - n1y * w1);
        ctx.closePath();
        ctx.fill();

        /* slim pointed fox paw in sock colour */
        const prx = lerp(2.2, 3.2, ab) * s, pry = 1.65 * s;
        ctx.save();
        ctx.translate(x1 + 1.4 * bf, y1 - 1.5);
        ctx.rotate(0.32 * lift * bf);
        ctx.fillStyle = sockCol;
        ctx.beginPath(); ctx.ellipse(0, 0, prx, pry, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }

      /* folded sitting hind leg: thigh is part of the round haunch, lower leg tucked flat under it with only the dark paw showing ahead */
      function foldedHindLeg(hx, hy, near, bf, cb, side) {
        const ab = Math.abs(bf);
        const sockCol = near ? COL.sock : COL.sockFar;
        const lat = side * 4.2 * cb;
        if (near) {
          ctx.strokeStyle = COL.far;
          ctx.globalAlpha = 0.45 * ab;
          ctx.lineWidth = 1.1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(hx + 3.8 * bf + lat, hy - 3.0);
          ctx.quadraticCurveTo(hx + 7.2 * bf + lat, hy + 2.2, hx + 4.2 * bf + lat, -3.2);
          ctx.stroke();
          ctx.globalAlpha = 1;

          /* short dark lower tarsus tucked flat along the ground under the haunch */
          const x0 = hx + 3.2 * bf + lat, x1 = hx + 9.4 * bf + lat;
          ctx.fillStyle = sockCol;
          ctx.beginPath();
          ctx.moveTo(x0, -3.4);
          ctx.lineTo(x1, -2.5);
          ctx.lineTo(x1, -0.5);
          ctx.lineTo(x0, -0.8);
          ctx.closePath();
          ctx.fill();

          /* dainty dark hind paw just in front of the haunch */
          ctx.beginPath();
          ctx.ellipse(hx + 10.4 * bf + lat, -1.5, lerp(2.2, 3.1, ab), 1.6, 0, 0, TAU);
          ctx.fill();
        } else {
          ctx.fillStyle = sockCol;
          ctx.beginPath();
          ctx.ellipse(hx + 8.5 * bf + lat, -1.5, lerp(2.0, 2.7, ab), 1.45, 0, 0, TAU);
          ctx.fill();
        }
      }

      /* big bushy fox brush carried low & level, drawn as smooth curves + flat white tip */
      function drawTail(bf, cb) {
        const bw = pz.bw;
        const fs = bf >= 0 ? 1 : -1;
        const segLen = 9.6; /* 4 segments = 38.4 units, nearly as long as the 40-unit body */
        const puffMul = 1 + tl.puff * 0.45;
        const swaySign = fox.dir >= 0 ? -1 : 1;

        let z = pz.hx - bw * 0.55, y = pz.hy - bw * 0.12 + fox.bob;
        tSX[0] = z * bf; tSY[0] = y;
        for (let i = 1; i < TN; i++) {
          const wave = tl.A * Math.sin(tl.w * fox.tt - i * 0.65) * (0.2 + 0.8 * i / (TN - 1));
          const a = tl.a0 + tl.c * i + wave;
          z += Math.cos(a) * segLen;
          /* keep the thick underside of the brush resting cleanly on the ledge, never below y = 0 */
          y = Math.min(-TAIL_R[i] * 0.72 * puffMul, y + Math.sin(a) * segLen);
          const lat = swaySign * (4.0 + i * 3.8 + Math.sin(fox.tt * 2.2 + i * 0.5) * 1.5);
          tSX[i] = z * bf + lat * cb;
          tSY[i] = y;
        }

        /* upper (tU) & lower (tL) contour points along the spine, orientation-consistent for both directions */
        for (let i = 0; i < TN; i++) {
          const ax = i === 0 ? tSX[1] - tSX[0] : i === TN - 1 ? tSX[i] - tSX[i - 1] : tSX[i + 1] - tSX[i - 1];
          const ay = i === 0 ? tSY[1] - tSY[0] : i === TN - 1 ? tSY[i] - tSY[i - 1] : tSY[i + 1] - tSY[i - 1];
          const d = Math.hypot(ax, ay) || 1;
          const nx = (-ay / d) * fs, ny = (ax / d) * fs;
          const r = TAIL_R[i] * puffMul;
          tUX[i] = tSX[i] + nx * r; tUY[i] = tSY[i] + ny * r;
          tLX[i] = tSX[i] - nx * r; tLY[i] = tSY[i] - ny * r;
        }

        const buildBrushPath = () => {
          ctx.beginPath();
          ctx.moveTo(tUX[0], tUY[0]);
          ctx.quadraticCurveTo(tUX[1], tUY[1], (tUX[1] + tUX[2]) * 0.5, (tUY[1] + tUY[2]) * 0.5);
          ctx.quadraticCurveTo(tUX[2], tUY[2], tUX[3], tUY[3]);
          ctx.quadraticCurveTo(lerp(tUX[3], tSX[4], 0.55), lerp(tUY[3], tSY[4], 0.55), tSX[4], tSY[4]);
          ctx.quadraticCurveTo(lerp(tLX[3], tSX[4], 0.55), lerp(tLY[3], tSY[4], 0.55), tLX[3], tLY[3]);
          ctx.quadraticCurveTo(tLX[2], tLY[2], (tLX[1] + tLX[2]) * 0.5, (tLY[1] + tLY[2]) * 0.5);
          ctx.quadraticCurveTo(tLX[1], tLY[1], tLX[0], tLY[0]);
          ctx.closePath();
        };

        /* main bushy tail body */
        ctx.fillStyle = COL.tailMid;
        buildBrushPath();
        ctx.fill();

        /* clip inside brush for crisp underside shading, dark guard-band, silver frost, and white tip */
        ctx.save();
        buildBrushPath();
        ctx.clip();

        /* darker underside shading on brush */
        ctx.fillStyle = COL.tailBase;
        ctx.beginPath();
        ctx.moveTo(tSX[0], tSY[0]);
        ctx.quadraticCurveTo(tSX[1], tSY[1], tSX[3], tSY[3]);
        ctx.lineTo(tLX[3], tLY[3]);
        ctx.quadraticCurveTo(tLX[2], tLY[2], tLX[0], tLY[0]);
        ctx.closePath();
        ctx.fill();

        /* subtle dark guard-hair band just before the white tip */
        const bx = lerp(tSX[2], tSX[3], 0.36), by = lerp(tSY[2], tSY[3], 0.36);
        const tx = tSX[4] - tSX[2], ty = tSY[4] - tSY[2], ang = Math.atan2(ty, tx);
        ctx.fillStyle = COL.tailDark;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.ellipse(bx, by, 5.2, 10.5 * puffMul, ang, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;

        /* flat fluffy white tip covering final third of the brush (oversized inside clip so edges stay crisp) */
        const tipX = lerp(tSX[2], tSX[3], 0.72), tipY = lerp(tSY[2], tSY[3], 0.72);
        const u3x = lerp(tUX[2], tUX[3], 0.52) + (tUX[2] - tSX[2]) * 0.35;
        const u3y = lerp(tUY[2], tUY[3], 0.52) + (tUY[2] - tSY[2]) * 0.35;
        const l3x = lerp(tLX[2], tLX[3], 0.52) + (tLX[2] - tSX[2]) * 0.35;
        const l3y = lerp(tLY[2], tLY[3], 0.52) + (tLY[2] - tSY[2]) * 0.35;
        const oUx = tUX[3] + (tUX[3] - tSX[3]) * 0.45, oUy = tUY[3] + (tUY[3] - tSY[3]) * 0.45;
        const oLx = tLX[3] + (tLX[3] - tSX[3]) * 0.45, oLy = tLY[3] + (tLY[3] - tSY[3]) * 0.45;
        ctx.fillStyle = COL.tailTip;
        ctx.beginPath();
        ctx.moveTo(u3x, u3y);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(l3x, l3y);
        ctx.lineTo(oLx, oLy);
        ctx.lineTo(tSX[4] + Math.cos(ang) * 5, tSY[4] + Math.sin(ang) * 5);
        ctx.lineTo(oUx, oUy);
        ctx.closePath();
        ctx.fill();

        if (COL.frost) {
          /* soft silver-tipped crest sheen + subtle curved guard-hair flecks (no stitches) */
          ctx.fillStyle = COL.frost;
          ctx.globalAlpha = 0.18;
          ctx.beginPath();
          ctx.moveTo(tUX[0], tUY[0]);
          ctx.quadraticCurveTo(tUX[1], tUY[1], tUX[2], tUY[2]);
          ctx.quadraticCurveTo(lerp(tUX[2], tUX[3], 0.5), lerp(tUY[2], tUY[3], 0.5), lerp(tSX[2], tSX[3], 0.5), lerp(tSY[2], tSY[3], 0.5));
          ctx.quadraticCurveTo(lerp(tSX[1], tUX[1], 0.55), lerp(tSY[1], tUY[1], 0.55), tSX[0], tSY[0]);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = COL.frost;
          ctx.globalAlpha = 0.24;
          ctx.lineWidth = 0.6;
          ctx.lineCap = 'round';
          const fx1 = lerp(tSX[1], tUX[1], 0.55), fy1 = lerp(tSY[1], tUY[1], 0.55);
          const fx2 = lerp(tSX[2], tUX[2], 0.45), fy2 = lerp(tSY[2], tUY[2], 0.45);
          ctx.beginPath();
          ctx.moveTo(fx1, fy1);
          ctx.quadraticCurveTo(lerp(fx1, fx2, 0.4), lerp(fy1, fy2, 0.4) - 0.9, lerp(fx1, fx2, 0.65), lerp(fy1, fy2, 0.65));
          ctx.moveTo(lerp(tSX[1], tSX[2], 0.4), lerp(tSY[1], tSY[2], 0.4));
          ctx.quadraticCurveTo(lerp(tSX[1], tSX[2], 0.72), lerp(tSY[1], tSY[2], 0.72) - 0.7, tSX[2], tSY[2] + 0.5);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }

      /* shared bushy-brush renderer operating on pre-allocated tSX/tSY spine arrays (zero allocs) */
      function drawSpineBrush(puffMul) {
        const signN = (tSX[4] - tSX[0]) >= 0 ? -1 : 1;
        for (let i = 0; i < TN; i++) {
          const ax = i === 0 ? tSX[1] - tSX[0] : i === TN - 1 ? tSX[i] - tSX[i - 1] : tSX[i + 1] - tSX[i - 1];
          const ay = i === 0 ? tSY[1] - tSY[0] : i === TN - 1 ? tSY[i] - tSY[i - 1] : tSY[i + 1] - tSY[i - 1];
          const d = Math.hypot(ax, ay) || 1;
          const nx = (-ay / d) * signN, ny = (ax / d) * signN;
          const r = TAIL_R[i] * puffMul;
          tUX[i] = tSX[i] + nx * r; tUY[i] = tSY[i] + ny * r;
          tLX[i] = tSX[i] - nx * r; tLY[i] = tSY[i] - ny * r;
        }
        const buildPath = () => {
          ctx.beginPath();
          ctx.moveTo(tUX[0], tUY[0]);
          ctx.quadraticCurveTo(tUX[1], tUY[1], (tUX[1] + tUX[2]) * 0.5, (tUY[1] + tUY[2]) * 0.5);
          ctx.quadraticCurveTo(tUX[2], tUY[2], tUX[3], tUY[3]);
          ctx.quadraticCurveTo(lerp(tUX[3], tSX[4], 0.55), lerp(tUY[3], tSY[4], 0.55), tSX[4], tSY[4]);
          ctx.quadraticCurveTo(lerp(tLX[3], tSX[4], 0.55), lerp(tLY[3], tSY[4], 0.55), tLX[3], tLY[3]);
          ctx.quadraticCurveTo(tLX[2], tLY[2], (tLX[1] + tLX[2]) * 0.5, (tLY[1] + tLY[2]) * 0.5);
          ctx.quadraticCurveTo(tLX[1], tLY[1], tLX[0], tLY[0]);
          ctx.closePath();
        };
        ctx.fillStyle = COL.tailMid;
        buildPath();
        ctx.fill();

        ctx.save();
        buildPath();
        ctx.clip();

        ctx.fillStyle = COL.tailBase;
        ctx.beginPath();
        ctx.moveTo(tSX[0], tSY[0]);
        ctx.quadraticCurveTo(tSX[1], tSY[1], tSX[3], tSY[3]);
        ctx.lineTo(tLX[3], tLY[3]);
        ctx.quadraticCurveTo(tLX[2], tLY[2], tLX[0], tLY[0]);
        ctx.closePath();
        ctx.fill();

        const bx = lerp(tSX[2], tSX[3], 0.36), by = lerp(tSY[2], tSY[3], 0.36);
        const tx = tSX[4] - tSX[2], ty = tSY[4] - tSY[2], ang = Math.atan2(ty, tx);
        ctx.fillStyle = COL.tailDark;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.ellipse(bx, by, 5.0, 10.0 * puffMul, ang, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;

        const tipX = lerp(tSX[2], tSX[3], 0.72), tipY = lerp(tSY[2], tSY[3], 0.72);
        const u3x = lerp(tUX[2], tUX[3], 0.52) + (tUX[2] - tSX[2]) * 0.35;
        const u3y = lerp(tUY[2], tUY[3], 0.52) + (tUY[2] - tSY[2]) * 0.35;
        const l3x = lerp(tLX[2], tLX[3], 0.52) + (tLX[2] - tSX[2]) * 0.35;
        const l3y = lerp(tLY[2], tLY[3], 0.52) + (tLY[2] - tSY[2]) * 0.35;
        const oUx = tUX[3] + (tUX[3] - tSX[3]) * 0.45, oUy = tUY[3] + (tUY[3] - tSY[3]) * 0.45;
        const oLx = tLX[3] + (tLX[3] - tSX[3]) * 0.45, oLy = tLY[3] + (tLY[3] - tSY[3]) * 0.45;
        ctx.fillStyle = COL.tailTip;
        ctx.beginPath();
        ctx.moveTo(u3x, u3y);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(l3x, l3y);
        ctx.lineTo(oLx, oLy);
        ctx.lineTo(tSX[4] + Math.cos(ang) * 5, tSY[4] + Math.sin(ang) * 5);
        ctx.lineTo(oUx, oUy);
        ctx.closePath();
        ctx.fill();

        if (COL.frost) {
          ctx.fillStyle = COL.frost;
          ctx.globalAlpha = 0.18;
          ctx.beginPath();
          ctx.moveTo(tUX[0], tUY[0]);
          ctx.quadraticCurveTo(tUX[1], tUY[1], tUX[2], tUY[2]);
          ctx.quadraticCurveTo(lerp(tUX[2], tUX[3], 0.5), lerp(tUY[2], tUY[3], 0.5), lerp(tSX[2], tSX[3], 0.5), lerp(tSY[2], tSY[3], 0.5));
          ctx.quadraticCurveTo(lerp(tSX[1], tUX[1], 0.55), lerp(tSY[1], tUY[1], 0.55), tSX[0], tSY[0]);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }

      /* white-tipped tail tip flicking up once behind cover during greeting recognition */
      function drawCoverTailFlick(bf) {
        const fs = bf >= 0 ? 1 : -1;
        const fk = fox.tailFlick;
        if (fk <= 0.01) return;
        const wag = Math.sin(fox.st * 19) * 5.2 * fk;
        const isEdge = !fox.peekEl && fox.peekEdge !== 0;
        const x0 = -13 * fs, y0 = -16;
        const cx = isEdge ? (-5 * fs + wag * 0.4) : (-22 * fs + wag * 0.45);
        const cy = isEdge ? lerp(-24, -36, fk) : lerp(-26, -40, fk);
        const x1 = isEdge ? (5 * fs + wag * 0.75) : (-21 * fs + wag);
        const y1 = isEdge ? lerp(-26, -47, fk) : lerp(-30, -56, fk);
        for (let i = 0; i < TN; i++) {
          const u = i / (TN - 1), omu = 1 - u;
          tSX[i] = omu * omu * x0 + 2 * omu * u * cx + u * u * x1;
          tSY[i] = omu * omu * y0 + 2 * omu * u * cy + u * u * y1;
        }
        drawSpineBrush(0.92 + fk * 0.08);
      }

      /* the big brush draped down over the face of a rival's picker button: from the level tail it swings down
         over the edge and across the button, fluffed up to cover it; a caught click flicks the tip up */
      function drawDrapeTail(bf) {
        const e = ease(clamp(pk.drape, 0, 1)), fk = pk.flick;
        const x0 = pz.hx - pz.bw * 0.55, y0 = pz.hy - pz.bw * 0.12 + fox.bob;
        for (let i = 0; i < TN; i++) {
          let dx = i === 0 ? x0 : DRAPE_X[i], dy = i === 0 ? y0 : DRAPE_Y[i];
          if (i >= 2) dx += Math.sin(fox.tt * 2.1 + i * 0.8) * 0.9 * (i - 1);
          if (i === 3) { dx -= 4 * fk; dy -= 12 * fk; }
          else if (i === 4) { dx -= 10 * fk; dy -= 24 * fk; }
          tSX[i] = lerp(x0 - 9.6 * i, dx, e) * bf;
          tSY[i] = lerp(y0 + 1.5 * i, dy, e);
        }
        drawSpineBrush(1 + 0.75 * e);
      }

      /* classic sitting fox: big bushy tail wrapped forward along the ground around the paws, white tip in front */
      function drawSitTail(bf, cb) {
        const s = bf >= 0 ? 1 : -1;
        const ab = Math.abs(bf);
        const pleased = fox.now < fox.pleasedTo || fox.state === 'heistSmug' || fox.state === 'fetchHello' || (fox.state === 'greetSettle' && fox.greetMode !== 'tier1');
        const wag = fox.state === 'fetchHello'
          ? Math.sin(fox.tt * 7.2) * 3.0
          : Math.sin(fox.tt * (pleased ? 4.8 : 1.9)) * (pleased ? 1.7 : 0.45);
        const hxScale = lerp(0.58, 1, ab);
        ctx.save();
        ctx.scale(s * hxScale, 1);

        /* wide pleased tail sweep animation during greetSettle (sweeps forward from behind into wrapped rest) */
        if (fox.tailSweep < 0.995) {
          const sw = ease(clamp(fox.tailSweep, 0, 1));
          const wide = fox.greetMode === 'tier1' ? 0.30 : 1.0;
          const arc = Math.sin(Math.PI * sw);
          const x0 = -16.0, y0 = -6.8;
          const cx = lerp(-26.0, 4.0, sw) + arc * 2.5 * wide;
          const cy = lerp(-12.5, -3.2, sw) - arc * 4.5 * wide;
          const x1 = lerp(-34.0, 23.0, sw) + arc * 4.5 * wide;
          const y1 = lerp(-15.5, -5.2 + wag, sw) - arc * 9.5 * wide;
          for (let i = 0; i < TN; i++) {
            const u = i / (TN - 1), omu = 1 - u;
            tSX[i] = omu * omu * x0 + 2 * omu * u * cx + u * u * x1;
            tSY[i] = Math.min(-3.2, omu * omu * y0 + 2 * omu * u * cy + u * u * y1);
          }
          drawSpineBrush(0.84 + 0.16 * arc * wide);
          ctx.restore();
          return;
        }

        const wrapPath = () => {
          ctx.beginPath();
          ctx.moveTo(-16.5, -6.8);
          ctx.bezierCurveTo(-19.5, -0.4, 2.0, 0.4, 15.0, -0.6 + wag * 0.25);
          ctx.quadraticCurveTo(21.0, -1.4 + wag * 0.6, 23.0, -5.2 + wag);
          ctx.quadraticCurveTo(19.5, -9.2 + wag * 0.7, 12.2, -8.8 + wag * 0.3);
          ctx.bezierCurveTo(3.5, -8.6, -8.5, -9.2, -16.5, -6.8);
          ctx.closePath();
        };

        /* subtle separation crease so the wrapped brush stands out clearly against the haunch */
        ctx.strokeStyle = COL.far;
        ctx.globalAlpha = 0.48;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-15.5, -7.2);
        ctx.bezierCurveTo(-7.5, -9.6, 3.8, -9.1, 12.2, -9.1 + wag * 0.3);
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.fillStyle = COL.tailMid;
        wrapPath();
        ctx.fill();

        ctx.save();
        wrapPath();
        ctx.clip();

        /* darker underside resting along the ground */
        ctx.fillStyle = COL.tailBase;
        ctx.beginPath();
        ctx.moveTo(-19, -3.5);
        ctx.quadraticCurveTo(2, -3.2, 23, -3.6 + wag * 0.5);
        ctx.lineTo(24, 2);
        ctx.lineTo(-20, 2);
        ctx.closePath();
        ctx.fill();

        /* subtle dark guard-hair band just before the white tip */
        ctx.fillStyle = COL.tailDark;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.ellipse(11.0, -4.6 + wag * 0.3, 3.4, 6.2, 0.15, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;

        /* fluffy white tip curled in front of the paws */
        ctx.fillStyle = COL.tailTip;
        ctx.beginPath();
        ctx.moveTo(12.2, -11);
        ctx.quadraticCurveTo(15.2, -5.2 + wag * 0.4, 12.6, 2);
        ctx.lineTo(26, 2);
        ctx.lineTo(26, -12);
        ctx.closePath();
        ctx.fill();

        if (COL.frost) {
          ctx.fillStyle = COL.frost;
          ctx.globalAlpha = 0.18;
          ctx.beginPath();
          ctx.ellipse(-2.0, -7.6, 10.5, 1.8, -0.04, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = COL.frost;
          ctx.globalAlpha = 0.24;
          ctx.lineWidth = 0.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-8.5, -6.4); ctx.quadraticCurveTo(-5.8, -7.1, -3.6, -6.5);
          ctx.moveTo(0.5, -6.6);  ctx.quadraticCurveTo(3.2, -7.2, 5.4, -6.5);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.restore();
        ctx.restore();
      }

      /* tail-curl sleep: clearly separated plush brush wrapped around the front of the curled oval, white tip over/beside the nose */
      function drawSleepTail(bf) {
        const s = bf >= 0 ? 1 : -1;
        const br = Math.sin(fox.br) * 0.4;
        ctx.save();
        ctx.scale(s, 1);

        const wrapPath = () => {
          ctx.beginPath();
          ctx.moveTo(-17.0, -10.5);
          ctx.bezierCurveTo(-19.5, 0.4, 4.5, 1.2, 18.8, -4.2 + br);
          ctx.quadraticCurveTo(23.0, -8.2 + br, 17.5, -12.6 + br);
          ctx.bezierCurveTo(10.0, -8.4 + br * 0.5, -6.0, -9.2, -17.0, -10.5);
          ctx.closePath();
        };

        /* crisp dark contact crease separating the wrapped brush from the curled body behind it */
        ctx.strokeStyle = COL.far;
        ctx.globalAlpha = 0.58;
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-16.2, -10.8);
        ctx.bezierCurveTo(-5.5, -9.5, 9.8, -8.7 + br * 0.5, 17.2, -12.8 + br);
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.fillStyle = COL.tailMid;
        wrapPath();
        ctx.fill();

        ctx.save();
        wrapPath();
        ctx.clip();

        /* darker underside resting along the ground */
        ctx.fillStyle = COL.tailBase;
        ctx.beginPath();
        ctx.moveTo(-20, -4.4);
        ctx.quadraticCurveTo(2, -3.6, 22, -5.2 + br);
        ctx.lineTo(24, 3);
        ctx.lineTo(-21, 3);
        ctx.closePath();
        ctx.fill();

        /* distinct dark guard-hair band before the white tip */
        ctx.fillStyle = COL.tailDark;
        ctx.globalAlpha = 0.48;
        ctx.beginPath();
        ctx.ellipse(7.5, -6.2 + br * 0.4, 3.8, 7.0, -0.25, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;

        /* big fluffy white tip tucked right beside/over the nose */
        ctx.fillStyle = COL.tailTip;
        ctx.beginPath();
        ctx.moveTo(8.5, -14.5);
        ctx.quadraticCurveTo(12.2, -7.2 + br * 0.4, 9.5, 2);
        ctx.lineTo(25, 2);
        ctx.lineTo(25, -16);
        ctx.closePath();
        ctx.fill();

        if (COL.frost) {
          ctx.fillStyle = COL.frost;
          ctx.globalAlpha = 0.18;
          ctx.beginPath();
          ctx.ellipse(-4.5, -8.6, 9.0, 1.8, 0.06, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = COL.frost;
          ctx.globalAlpha = 0.24;
          ctx.lineWidth = 0.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-9.5, -7.0); ctx.quadraticCurveTo(-6.8, -7.8, -4.5, -7.1);
          ctx.moveTo(-2.0, -6.2); ctx.quadraticCurveTo(0.8, -7.0, 3.0, -6.3);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.restore();
        ctx.restore();
      }

      /* big sharp triangular fox ear with dark back/tip and pale inner tuft */
      function foxEar(cx, cy, lean, sx, front, darkBack) {
        const es = COL.earScale;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(lean);
        ctx.scale(sx * es, es);

        /* outer ear silhouette (taller and sharper than cat) */
        ctx.fillStyle = darkBack ? COL.earBack : COL.fur;
        ctx.beginPath();
        ctx.moveTo(-5.4, 2.4);
        ctx.quadraticCurveTo(-3.2, -7.2, 0.0, -14.8);
        ctx.quadraticCurveTo(3.2, -7.2, 5.4, 2.4);
        ctx.closePath();
        ctx.fill();

        if (front) {
          /* signature dark upper back/tip visible on the edge & apex of fox ears */
          ctx.fillStyle = COL.earBack;
          ctx.beginPath();
          ctx.moveTo(-3.4, -5.8);
          ctx.quadraticCurveTo(-1.5, -10.8, 0.0, -14.8);
          ctx.quadraticCurveTo(1.8, -10.6, 3.4, -5.8);
          ctx.quadraticCurveTo(0.2, -8.4, -3.4, -5.8);
          ctx.closePath();
          ctx.fill();

          /* pale fluffy inner ear */
          ctx.fillStyle = COL.earIn;
          ctx.beginPath();
          ctx.moveTo(-2.7, 1.3);
          ctx.quadraticCurveTo(-1.5, -4.8, 0.0, -9.8);
          ctx.quadraticCurveTo(1.5, -4.8, 2.7, 1.3);
          ctx.closePath();
          ctx.fill();
        } else {
          /* far ear shows mostly the dark back with a touch of coat fur at the base */
          ctx.fillStyle = COL.far;
          ctx.beginPath();
          ctx.moveTo(-5.0, 2.4);
          ctx.quadraticCurveTo(-3.5, -2.4, -2.1, -5.2);
          ctx.quadraticCurveTo(0.0, -3.4, 2.5, -4.6);
          ctx.quadraticCurveTo(3.8, -1.6, 5.0, 2.4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      /* tiny shiny trinket (gold key, star, or brass button) carried in mouth & dropped at fam >= 7 */
      function drawTrinketShape(kind) {
        if (kind === 'key') {
          ctx.strokeStyle = '#b8861e';
          ctx.lineWidth = 1.65;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(-3.0, 0, 2.3, 0, TAU);
          ctx.moveTo(-0.6, 0); ctx.lineTo(5.6, 0);
          ctx.moveTo(3.2, 0);  ctx.lineTo(3.2, 2.1);
          ctx.moveTo(5.0, 0);  ctx.lineTo(5.0, 2.3);
          ctx.stroke();

          ctx.strokeStyle = '#f2c94c';
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.arc(-3.0, 0, 2.3, 0, TAU);
          ctx.moveTo(-0.6, 0); ctx.lineTo(5.6, 0);
          ctx.moveTo(3.2, 0);  ctx.lineTo(3.2, 2.0);
          ctx.moveTo(5.0, 0);  ctx.lineTo(5.0, 2.2);
          ctx.stroke();

          ctx.fillStyle = '#fff9d6';
          disc(-3.8, -1.1, 0.65);
        } else if (kind === 'star') {
          ctx.fillStyle = '#f2c94c';
          ctx.strokeStyle = '#b8861e';
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const r = (i & 1) ? 1.85 : 4.25;
            const a = -Math.PI * 0.5 + i * (Math.PI / 5);
            const px = Math.cos(a) * r, py = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff8cf';
          disc(-0.4, -0.7, 0.9);
        } else {
          /* gleaming brass button with two thread holes */
          ctx.fillStyle = '#c89128';
          disc(0, 0, 3.6);
          ctx.fillStyle = '#f5cf6b';
          disc(0, -0.15, 2.85);
          ctx.strokeStyle = '#b07b1a';
          ctx.lineWidth = 0.55;
          ctx.beginPath(); ctx.arc(0, 0, 2.3, 0, TAU); ctx.stroke();
          ctx.fillStyle = '#3c2a14';
          disc(-0.95, -0.25, 0.52);
          disc(0.95, 0.25, 0.52);
          ctx.fillStyle = '#fff9dc';
          disc(-1.2, -1.35, 0.62);
        }
      }

      function drawDroppedTrinket(s, left, top) {
        const tk = fox.trinket;
        if (!tk.active || tk.carried) return;
        const scale = s * COL.bodyScale;
        const dropU = clamp(tk.t / 0.38, 0, 1);
        const gyTarget = tk.surf === fox.surf ? fox.gy : tk.y;
        const bounce = dropU > 0.72 && dropU < 1 ? Math.sin(Math.PI * ((dropU - 0.72) / 0.28)) * 3.5 * scale : 0;
        const wx = dropU < 1 ? lerp(tk.x0, tk.x, ease(dropU)) + Math.sin(dropU * Math.PI) * tk.dir * 3.5 * scale : tk.x;
        const wy = (dropU < 1 ? lerp(tk.y0, gyTarget - 2.6 * scale, dropU * dropU) : gyTarget - 2.6 * scale) - bounce;
        const cx = wx - left, cy = wy - top;
        if (cx < 14 || cx > 286 || cy < 14 || cy > 248) return;
        const edgeA = clamp(Math.min(cx - 14, 286 - cx, cy - 14, 248 - cy) / 14, 0, 1);
        const timeA = tk.t < 4.2 ? 1 : clamp(1 - (tk.t - 4.2) / 2.0, 0, 1);
        const alpha = edgeA * timeA;
        if (alpha <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        if (dropU > 0.58) {
          ctx.fillStyle = COL.shadow;
          ctx.beginPath();
          ctx.ellipse(cx + tk.dir * 1.0 * scale, gyTarget - top + 0.5, 4.6 * scale, 1.3 * scale, 0, 0, TAU);
          ctx.fill();
        }
        ctx.translate(cx, cy);
        ctx.scale(scale * tk.dir, scale);
        ctx.rotate(tk.rot + (dropU < 1 ? Math.sin(dropU * Math.PI * 2) * 0.32 : 0));
        drawTrinketShape(tk.kind);
        /* subtle crisp sparkle pulse on resting shiny trinket (flat lines, zero blur/filter) */
        if (dropU >= 1) {
          const glint = Math.max(0, Math.sin(tk.t * 4.2));
          if (glint > 0.35) {
            const gSz = (glint - 0.35) * 3.8;
            ctx.strokeStyle = '#fffbe0';
            ctx.lineWidth = 0.7;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-2.0 - gSz, -2.6); ctx.lineTo(-2.0 + gSz, -2.6);
            ctx.moveTo(-2.0, -2.6 - gSz); ctx.lineTo(-2.0, -2.6 + gSz);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      /* 2.5D wedge-shaped fox head: flared white cheek ruffs, narrow pointed snout, black nose, amber slit eyes */
      function head(kx, ky) {
        const yaw = clamp(fox.yaw, -1, 1), ay = Math.abs(yaw), py = fox.pitchY;
        const th = yaw * 1.15, st = Math.sin(th), ct = Math.cos(th);
        const proj = (x3, y3, z3) => [z3 * st + x3 * ct, y3, z3 * ct - x3 * st];
        const flinching = fox.state === 'rainFlinch' || fox.rainOverlayAmt > 0.25;
        const pleased = !flinching && (fox.now < fox.pleasedTo || fox.state === 'heistSmug' || fox.state === 'fetchHello' || (fox.state === 'greetSettle' && fox.greetMode !== 'tier1'));
        const night = isNight();
        const rx = lerp(9.4, 8.6, ay), ry = 7.3;

        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(fox.hang);

        /* ears projected in 3D */
        const ears = [-1, 1].map(side => {
          const [x, y, z] = proj(side * 5.2, -5.2 - py * 0.18 + fox.earFlat * 1.6, -1.4);
          const front = z > -2.4;
          const asym = side * fox.earAsym;
          const earNorm = fox.ear * (1 - fox.earFlat);
          const flatLean = fox.earFlat * (side * 1.08 * (1 - ay * 0.85) - yaw * 1.12);
          const lean = side * 0.26 * ct + yaw * 0.12 - earNorm * (yaw * 0.78 + side * 0.5 * ct) + flatLean + asym * (1 - fox.earFlat)
            + (front && side === (yaw >= 0 ? -1 : 1) ? fox.twitch * 0.45 : 0);
          const sx = lerp(0.72, 1, clamp((z + 5.5) / 10, 0, 1));
          return { side, x, y, z, front, lean, sx };
        });
        for (const e of ears) if (!e.front) foxEar(e.x, e.y, e.lean, e.sx, false, true);

        /* sleek cranium */
        ctx.fillStyle = COL.fur;
        ctx.beginPath(); ctx.ellipse(0, -0.4, rx, ry, 0, 0, TAU); ctx.fill();

        /* smooth white cheek & lower snout/chin contour (one soft curve, no jagged zigzags along the jaw) */
        const [cLx, cLy] = proj(-8.2, 2.2 + py * 0.22, 0.8);
        const [cRx, cRy] = proj(8.2, 2.2 + py * 0.22, 0.8);
        const [lcLx, lcLy] = proj(-6.2, 6.2 + py * 0.28, 2.6);
        const [lcRx, lcRy] = proj(6.2, 6.2 + py * 0.28, 2.6);
        const [jawX, jawY] = proj(0, 6.4 + py * 0.35, 3.6);
        const [ubLx, ubLy] = proj(-4.4, 1.5 + py * 0.55, 5.4);
        const [ubRx, ubRy] = proj(4.4, 1.5 + py * 0.55, 5.4);
        const [topBX, topBY] = proj(0, -2.8 + py * 0.5, 6.2);
        const [tipTopX, tipTopY] = proj(0, 0.35 + py * 0.95, 17.2);
        const [tipMidX, tipMidY, tipZ] = proj(0, 2.05 + py * 0.95, 16.8);
        const [chinTipX, chinTipY] = proj(0, 3.7 + py * 0.95, 14.0);

        /* unified smooth white cheek cushion */
        ctx.fillStyle = COL.cream;
        ctx.beginPath();
        ctx.moveTo(cLx, cLy);
        ctx.quadraticCurveTo(lcLx, lcLy, jawX, jawY);
        ctx.quadraticCurveTo(lcRx, lcRy, cRx, cRy);
        ctx.quadraticCurveTo(lerp(cRx, ubRx, 0.5), cRy - 1.1, ubRx, ubRy);
        ctx.lineTo(ubLx, ubLy);
        ctx.quadraticCurveTo(lerp(cLx, ubLx, 0.5), cLy - 1.1, cLx, cLy);
        ctx.closePath();
        ctx.fill();

        /* smooth white lower snout flowing seamlessly into the chin curve */
        for (const side of [-1, 1]) {
          const ubX = side < 0 ? ubLx : ubRx, ubY = side < 0 ? ubLy : ubRy;
          ctx.beginPath();
          ctx.moveTo(ubX, ubY);
          ctx.lineTo(tipMidX, tipMidY);
          ctx.lineTo(chinTipX, chinTipY);
          ctx.quadraticCurveTo(lerp(chinTipX, jawX, 0.5), lerp(chinTipY, jawY, 0.5) + 0.5, jawX, jawY);
          ctx.closePath();
          ctx.fill();
        }

        /* rufous upper snout bridge tapering sharply to the nose */
        ctx.fillStyle = COL.fur;
        for (const side of [-1, 1]) {
          const ubX = side < 0 ? ubLx : ubRx, ubY = side < 0 ? ubLy : ubRy;
          ctx.beginPath();
          ctx.moveTo(topBX, topBY);
          ctx.quadraticCurveTo(lerp(topBX, tipTopX, 0.55), lerp(topBY, tipTopY, 0.55) - 0.35, tipTopX, tipTopY);
          ctx.lineTo(tipMidX, tipMidY);
          ctx.lineTo(ubX, ubY);
          ctx.closePath();
          ctx.fill();
        }

        /* thin, short dark mouth line near the snout tip */
        if (tipZ > -1) {
          ctx.strokeStyle = 'rgba(22,18,20,0.36)';
          ctx.lineWidth = 0.6;
          ctx.lineCap = 'round';
          if (ay < 0.32) {
            const [mLx, mLy] = proj(-1.8, 3.3 + py * 0.85, 12.6);
            const [mRx, mRy] = proj(1.8, 3.3 + py * 0.85, 12.6);
            ctx.beginPath();
            ctx.moveTo(mLx, mLy + (pleased ? -0.25 : 0.05));
            ctx.quadraticCurveTo(chinTipX, chinTipY - (pleased ? 0.1 : 0.55), mRx, mRy + (pleased ? -0.25 : 0.05));
            ctx.stroke();
          } else {
            const [m0x, m0y] = proj(yaw >= 0 ? -1.6 : 1.6, 3.25 + py * 0.82, 11.4);
            ctx.beginPath();
            ctx.moveTo(m0x, m0y + (pleased ? -0.25 : 0.05));
            ctx.quadraticCurveTo(lerp(m0x, chinTipX, 0.5), lerp(m0y, chinTipY, 0.5) + (pleased ? 0.42 : 0.1), chinTipX, chinTipY - 0.5);
            ctx.stroke();
          }
        }

        /* crisp black nose tip right at the snout point */
        if (tipZ > -2) {
          const nw = lerp(2.15, 1.55, ay);
          const nx = lerp(tipTopX, tipMidX, 0.45), ny = lerp(tipTopY, tipMidY, 0.45);
          ctx.fillStyle = COL.nose;
          ctx.beginPath();
          ctx.moveTo(nx - nw, ny - 0.75);
          ctx.quadraticCurveTo(nx, ny - 1.5, nx + nw, ny - 0.75);
          ctx.lineTo(nx, ny + 1.2);
          ctx.closePath();
          ctx.fill();

          if (fox.trinket.active && fox.trinket.carried) {
            const tDir = Math.abs(yaw) < 0.2 ? (fox.dir >= 0 ? 1 : -1) : Math.sign(yaw);
            ctx.save();
            ctx.translate(tipMidX, tipMidY + 1.1);
            ctx.scale(tDir * lerp(0.85, 1, ay), 1);
            ctx.rotate(0.22 + Math.sin(fox.tt * 5.2) * 0.06);
            drawTrinketShape(fox.trinket.kind);
            ctx.restore();
          }
        }

        /* at most 2 very thin, faint whiskers per visible side, fanning outward from the muzzle */
        ctx.strokeStyle = 'rgba(28,24,26,0.20)';
        ctx.lineWidth = 0.42;
        ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
          const [wx0, wy0, wz0] = proj(side * 2.2, 2.75 + py * 0.85, 13.0);
          if (wz0 < 3.5) continue;
          const [wx1, wy1] = proj(side * 7.6, 2.3 + py * 0.82, 18.2);
          const [wx2, wy2] = proj(side * 7.2, 3.6 + py * 0.82, 18.0);
          ctx.beginPath();
          ctx.moveTo(wx0, wy0 - 0.2); ctx.lineTo(wx1, wy1);
          ctx.moveTo(wx0, wy0 + 0.3); ctx.lineTo(wx2, wy2);
          ctx.stroke();
        }

        for (const e of ears) if (e.front) foxEar(e.x, e.y, e.lean, e.sx, true, false);

        /* amber almond eyes with vertical slit pupils + night eye-shine ring */
        for (const side of [-1, 1]) {
          const [ex, ey, ez] = proj(side * 4.1, -1.6 + py * 0.78, 7.6);
          const vis = clamp((ez - 0.7) / 3.6, 0, 1);
          if (vis <= 0.05) continue;
          const sxE = lerp(0.38, 1, vis);
          const slant = -side * 0.16 * ct;

          if (pleased && fox.open < 0.52) {
            /* sly pleased squint (clever fox smile, no blushes or cat purr) */
            ctx.strokeStyle = COL.pupil;
            ctx.lineWidth = 1.25;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - 2.3 * sxE, ey + 0.5);
            ctx.quadraticCurveTo(ex, ey - 1.4, ex + 2.3 * sxE, ey + 0.2);
            ctx.stroke();
          } else if (fox.open > 0.14) {
            const wd = 1 + fox.wide * 0.22;
            const erx = 2.65 * sxE * wd, ery = 2.45 * fox.open * wd;
            ctx.save();
            ctx.translate(ex, ey);
            ctx.rotate(slant);

            /* night eye-shine: plain small lighter ring (no blur, no gradient) */
            if (night) {
              ctx.strokeStyle = COL.eyeGlow;
              ctx.globalAlpha = 0.55;
              ctx.lineWidth = 0.85;
              ctx.beginPath(); ctx.ellipse(0, 0, erx + 0.85, ery + 0.75, 0, 0, TAU); ctx.stroke();
              ctx.globalAlpha = 1;
            }

            /* amber iris */
            ctx.fillStyle = COL.eye;
            ctx.beginPath(); ctx.ellipse(0, 0, erx, ery, 0, 0, TAU); ctx.fill();

            /* vertical slit pupil (distinctly taller than wide) */
            ctx.fillStyle = COL.pupil;
            const prx = (0.48 + 0.72 * fox.dil) * sxE;
            const pry = 2.15 * fox.open;
            const pox = (yaw * 0.35 + fox.eyeX * 0.55) * sxE;
            const poy = fox.eyeY * 0.6 * fox.open;
            ctx.beginPath(); ctx.ellipse(pox, poy, prx, pry, 0, 0, TAU); ctx.fill();

            /* sharp tiny catchlight */
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            disc((0.75 + pox * 0.3) * sxE, -0.78 * fox.open, 0.55 * Math.sqrt(sxE));
            ctx.restore();
          } else if (flinching) {
            /* tightly squeezed-shut wince (> <) */
            const dirIn = side < 0 ? 1 : -1;
            ctx.strokeStyle = COL.pupil;
            ctx.lineWidth = 1.25;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - 2.1 * sxE * dirIn, ey - 1.1);
            ctx.lineTo(ex + 1.4 * sxE * dirIn, ey + 0.1);
            ctx.lineTo(ex - 2.0 * sxE * dirIn, ey + 1.2);
            ctx.stroke();
          } else {
            ctx.strokeStyle = COL.pupil;
            ctx.lineWidth = 1.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - 2.2 * sxE, ey);
            ctx.quadraticCurveTo(ex, ey + 1.3, ex + 2.2 * sxE, ey);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      /* procedural flat dust flecks kicked up behind front paws while digging (zero allocs) */
      function drawDigDust(bf, col) {
        ctx.fillStyle = col || COL.dust;
        for (let i = 0; i < 4; i++) {
          const u = (fox.st * 2.4 + i * 0.25) % 1;
          const x = (pz.sx + 4 - u * 22 - i * 2) * bf;
          const y = -2 - Math.sin(Math.PI * u) * (9 + i * 2.2);
          ctx.globalAlpha = (1 - u) * 0.82;
          const sz = (1.6 - u * 0.7);
          ctx.fillRect(x - sz * 0.5, y - sz * 0.5, sz, sz);
        }
        ctx.globalAlpha = 1;
      }

      /* tiny skid dust flecks kicked ahead of front paws on mid-step brake (zero allocs) */
      function drawBrakeDust(bf) {
        ctx.fillStyle = COL.dust;
        const brk = fox.greetBrake;
        for (let i = 0; i < 3; i++) {
          const u = clamp((fox.st - 0.50) / 0.34, 0, 1);
          const x = (pz.sx + 10 + u * (14 + i * 4.5)) * bf;
          const y = -1.8 - Math.sin(Math.PI * u) * (5.5 + i * 2.2);
          ctx.globalAlpha = brk * (1 - u * 0.65) * 0.78;
          const sz = 1.7 - i * 0.25;
          ctx.fillRect(x - sz * 0.5, y - sz * 0.5, sz, sz);
        }
        ctx.globalAlpha = 1;
      }

      /* the little heap of soil over the buried cursor (drawn on the fox's own canvas, behind the fox) */
      function drawStealMound(s, left, top) {
        const stl = fox.steal;
        if (stl.mound <= 0.01) return;
        const scale = s * COL.bodyScale, m = stl.mound;
        const cx = stl.mx - left, cy = stl.my - top;
        if (cx < 16 || cx > 284 || cy < 10 || cy > 256) return;
        const w = (6 + 7 * m) * scale, h = (2 + 4.6 * m) * scale;
        ctx.fillStyle = COL.soil;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 0.5 * scale, w, h, 0, Math.PI, TAU);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = COL.soilTop;
        ctx.beginPath();
        ctx.ellipse(cx - w * 0.18, cy - h * 0.42, w * 0.5, h * 0.36, -0.12, 0, TAU);
        ctx.fill();
        /* a few loose clods around the base */
        ctx.fillStyle = COL.soilDark;
        const c = 1.3 * scale;
        ctx.fillRect(cx - w - 2.5 * scale, cy - c, c * 1.3, c);
        ctx.fillRect(cx + w + 1.2 * scale, cy - c * 0.9, c, c * 0.9);
        ctx.fillRect(cx + w * 0.35, cy - h - 0.8 * scale, c * 0.9, c * 0.9);
      }

      /* soil pushed with the nose from in front of the snout onto the mound (zero allocs) */
      function drawNoseSoil(bf, scale) {
        const stl = fox.steal;
        const nx = (pz.kx + 13) * bf, mx = (stl.mx - fox.x) / scale;
        ctx.fillStyle = COL.soil;
        for (let i = 0; i < 3; i++) {
          const u = (fox.st * 2.6 + i / 3) % 1;
          const x = lerp(nx, mx, u), y = -1.5 - Math.sin(Math.PI * u) * (3.5 + i);
          ctx.globalAlpha = (1 - u * 0.6) * 0.85;
          const sz = 1.5 - i * 0.2;
          ctx.fillRect(x - sz * 0.5, y - sz * 0.5, sz, sz);
        }
        ctx.globalAlpha = 1;
      }

      function draw(_, s, left, top) {
        const bf = clamp(fox.f, -1, 1), ab = Math.abs(bf), cb = Math.sqrt(Math.max(0, 1 - bf * bf));
        const fs = bf >= 0 ? 1 : -1;
        const scale = s * COL.bodyScale;
        const peeking = fox.state === 'peekHide' || fox.state === 'peekOut'
          || (!!fox.peekEl && (fox.state === 'greetWait' || fox.state === 'greetPeek' || fox.state === 'greetEmerge'));
        const peekRect = peeking && fox.peekEl ? box(fox.peekEl) : null;
        const slideX = fox.peekEdge ? fox.peekEdge * fox.peekSlide * scale : 0;

        if (fox.trinket.active && !fox.trinket.carried) drawDroppedTrinket(s, left, top);
        drawStealMound(s, left, top);

        ctx.save();
        /* Peek occlusion: clip out everything inside the cover card/heading's cached rect */
        if (peekRect) clipOutside(peekRect, left, top);

        /* ground shadow (skipped while airborne in flight jumps or tucked behind a card) */
        const hideShadow = fox.state === 'jump' || fox.state === 'diveArc' || fox.state === 'peekDash'
          || (fox.state === 'msgBound' && fox.bound.dropping)
          || (fox.state === 'rainDash' && fox.rainDash.dropping) || peeking;
        if (!hideShadow) {
          ctx.fillStyle = COL.shadow;
          const sleeping0 = fox.state === 'sleep';
          const airShrink = clamp(1 - fox.air / (110 * s), 0.68, 1);
          const shW = (sleeping0 ? 23 * scale : lerp(16, 30, ab) * scale * (pz.sit > 0.5 ? 0.90 : 1)) * airShrink;
          const shX = sleeping0 ? 1 * bf : pz.sit > 0.5 ? 1.5 * bf : ((pz.hx + pz.sx) * 0.5) * bf;
          ctx.beginPath();
          ctx.ellipse(OX + slideX + shX * scale, OY + 1 + fox.air, shW, 3.1 * scale * airShrink, 0, 0, TAU);
          ctx.fill();
        }

        ctx.translate(OX + slideX, OY);
        ctx.scale(scale, scale);

        /* whole-fox pitch rotation around torso center during the mousing dive arc / brake / bound */
        if (Math.abs(fox.bodyRot) > 0.004) {
          const pivX = ((pz.hx + pz.sx) * 0.5) * bf, pivY = (pz.hy + pz.sy) * 0.5;
          ctx.translate(pivX, pivY);
          ctx.rotate(fox.bodyRot * fs);
          ctx.translate(-pivX, -pivY);
        }

        const flDip = fox.state === 'rainFlinch' ? 0 : fox.rainOverlayAmt;
        const by = fox.bob, bw = pz.bw * (1 + 0.025 * Math.sin(fox.br));
        const F = feet(), legsOn = pz.legs > 0.3;
        const hx = pz.hx * bf, hy = pz.hy + by, sx = pz.sx * bf, sy = pz.sy + by + flDip * 2.4;
        const kx = lerp(pz.kx * bf, sx + 4.5 * bf, flDip * 0.42), ky = pz.ky + by * 0.6 + flDip * 7.0;
        const midDepth = ((pz.hx + pz.sx) * 0.5) * cb;
        const sleeping = fox.state === 'sleep' && pz.legs < 0.45;
        const coverFlick = fox.state === 'greetPeek' && fox.tailFlick > 0.01;
        const drape = pk.drape > 0.02;
        const sittingTail = !sleeping && !coverFlick && !drape && fox.state !== 'pickMe'
          && (pz.sit > 0.65 || fox.state === 'greetSettle' || fox.state === 'fetchHello');

        if (sleeping) {
          /* curled sleeping fox: compact round oval + tucked head with visible ear tips + wrapped bushy tail in front */
          const br = Math.sin(fox.br) * 0.35;
          const curlT = clamp((0.45 - pz.legs) / 0.30, 0, 1);
          const ovalPath = () => {
            ctx.beginPath();
            ctx.ellipse(-1.0 * bf, -10.5 + br * 0.25, 16.5, 10.2 + br * 0.35, 0, 0, TAU);
          };
          ctx.fillStyle = COL.fur;
          ovalPath();
          ctx.fill();

          ctx.save();
          ovalPath();
          ctx.clip();
          ctx.fillStyle = COL.back;
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.ellipse(-2.5 * bf, -15.5 + br * 0.2, 15.0, 5.2, -0.1 * fs, 0, TAU);
          ctx.fill();
          if (COL.frost) {
            ctx.fillStyle = COL.frost;
            ctx.globalAlpha = 0.16;
            ctx.beginPath();
            ctx.ellipse(-3.5 * bf, -17.6 + br * 0.2, 11.5, 2.1, -0.08 * fs, 0, TAU);
            ctx.fill();
            ctx.strokeStyle = COL.frost;
            ctx.globalAlpha = 0.22;
            ctx.lineWidth = 0.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-9.5 * bf, -16.2); ctx.quadraticCurveTo(-6.5 * bf, -17.4, -4.0 * bf, -16.8);
            ctx.moveTo(-1.5 * bf, -16.8); ctx.quadraticCurveTo(1.2 * bf, -17.6, 3.4 * bf, -16.8);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
          ctx.restore();

          head(lerp(kx, 8.5 * bf, curlT), lerp(ky, -13.5, curlT) + br * 0.2);
          drawSleepTail(bf);
          ctx.restore();
          return;
        }

        /* in a sit, front legs drop straight from the front of the chest under the head */
        const fzNear = pz.sx + pz.sit * 4.5, fzFar = pz.sx + pz.sit * 6.5;
        const fySit = sy + pz.sit * 4.5;
        const legList = legsOn ? [
          { z0: pz.hx,  y0: hy,    f: F.bf, side: 1,  lat: 4.8, back: true },
          { z0: fzFar,  y0: fySit, f: F.ff, side: 1,  lat: 4.5, back: false },
          { z0: pz.hx,  y0: hy,    f: F.bn, side: -1, lat: 4.8, back: true },
          { z0: fzNear, y0: fySit, f: F.fn, side: -1, lat: 4.5, back: false }
        ].map(L => {
          const zMid = (L.z0 + L.f[0]) * 0.5;
          const depth = zMid * cb - L.side * L.lat * bf;
          const x0 = L.z0 * bf + L.side * L.lat * cb;
          const x1 = L.f[0] * bf + L.side * L.lat * cb;
          return { ...L, depth, x0, x1, y1: L.f[1], near: depth >= midDepth };
        }).sort((a, b) => a.depth - b.depth) : [];

        /* tail behind body when standing/moving; tail tip flick behind cover on recognition; wrapped forward when sitting */
        if (coverFlick) drawCoverTailFlick(bf);
        else if (drape) drawDrapeTail(bf);
        else if (!sittingTail) drawTail(bf, cb);
        for (const L of legList) if (!L.near) {
          if (L.back && pz.sit > 0.55) foldedHindLeg(hx, hy, false, bf, cb, L.side);
          else leg(L.x0, L.y0, L.x1, L.y1, false, L.back, bf);
        }

        /* sleek elongated vulpine torso */
        const ax = sx - hx, ay = sy - hy, len = Math.hypot(ax, ay) || 1, ux = ax / len, uy = ay / len;
        const nx = uy * fs, ny = -ux * fs;
        const hr = bw * (1.02 + 0.24 * pz.sit), sr = bw * 1.06;
        const standing = clamp(pz.legs, 0, 1) * (1 - pz.sit);
        /* keep spine fullness constant through leaps/dives; only dip back during ground stretch */
        const backDip = (-0.9 - 2.4 * pz.reach * (1 - pz.ext)) * ab * standing + 1.2 * (1 - standing) * ab;
        const waistTuck = (2.8 - 0.8 * pz.ext) * ab * standing; /* athletic tucked fox belly */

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

        /* graceful slender neck flowing from shoulders to skull */
        const nBx = sx + nx * (sr * 0.85) - ux * 2.5, nBy = sy + ny * (sr * 0.85) - uy * 2.5;
        const nFx = sx - nx * (sr * 0.62) + ux * 5.2, nFy = sy - ny * (sr * 0.62) + uy * 5.2;
        const kBx = kx - 4.6 * bf, kBy = ky + 2.0;
        const kFx = kx + 3.4 * bf, kFy = ky + 3.6;
        ctx.beginPath();
        ctx.moveTo(nBx, nBy);
        ctx.quadraticCurveTo(lerp(nBx, kBx, 0.45) + 1.2 * bf, lerp(nBy, kBy, 0.52) + 1.0, kBx, kBy);
        ctx.lineTo(kFx, kFy);
        ctx.quadraticCurveTo(lerp(kFx, nFx, 0.5) + 2.0 * bf, lerp(kFy, nFy, 0.45), nFx, nFy);
        ctx.closePath();
        ctx.fill();

        /* clipped torso markings: darker back saddle, crisp white underbelly, soft silver frost */
        if (ab > 0.18) {
          ctx.save();
          torsoPath();
          ctx.clip();
          const fadeS = clamp((ab - 0.18) / 0.35, 0, 1);

          /* subtle rufous/dark saddle along upper spine */
          ctx.fillStyle = COL.back;
          ctx.globalAlpha = 0.65 * fadeS;
          const tMx = (hx + sx) * 0.5 + nx * (bw * 0.65), tMy = (hy + sy) * 0.5 + ny * (bw * 0.65);
          ctx.beginPath();
          ctx.ellipse(tMx, tMy, len * 0.48, bw * 0.42, Math.atan2(ay, ax), 0, TAU);
          ctx.fill();

          /* crisp white/cream belly strip */
          ctx.fillStyle = COL.cream;
          ctx.globalAlpha = 0.78 * fadeS * (1 - pz.sit * 0.45);
          const bMx = (hx + sx) * 0.5 - nx * (bw * 0.82), bMy = (hy + sy) * 0.5 - ny * (bw * 0.82);
          ctx.beginPath();
          ctx.ellipse(bMx, bMy, len * 0.48, bw * 0.36, Math.atan2(ay, ax), 0, TAU);
          ctx.fill();

          /* soft silver-tipped dorsal sheen + delicate curved guard-hair flecks (no stitches) */
          if (COL.frost) {
            ctx.fillStyle = COL.frost;
            ctx.globalAlpha = 0.16 * fadeS;
            const fMx = (hx + sx) * 0.5 + nx * (bw * 0.76), fMy = (hy + sy) * 0.5 + ny * (bw * 0.76);
            ctx.beginPath();
            ctx.ellipse(fMx, fMy, len * 0.38, bw * 0.24, Math.atan2(ay, ax), 0, TAU);
            ctx.fill();

            ctx.strokeStyle = COL.frost;
            ctx.globalAlpha = 0.24 * fadeS;
            ctx.lineWidth = 0.65;
            ctx.lineCap = 'round';
            const f0x = hx + ax * 0.28 + nx * (bw * 0.58), f0y = hy + ay * 0.28 + ny * (bw * 0.58);
            const f1x = hx + ax * 0.52 + nx * (bw * 0.64), f1y = hy + ay * 0.52 + ny * (bw * 0.64);
            const f2x = hx + ax * 0.72 + nx * (bw * 0.56), f2y = hy + ay * 0.72 + ny * (bw * 0.56);
            ctx.beginPath();
            ctx.moveTo(f0x, f0y); ctx.quadraticCurveTo(f0x - ux * 1.4 + nx * 0.7, f0y - uy * 1.4 + ny * 0.7, f0x - ux * 2.6, f0y - uy * 2.6);
            ctx.moveTo(f1x, f1y); ctx.quadraticCurveTo(f1x - ux * 1.5 + nx * 0.6, f1y - uy * 1.5 + ny * 0.6, f1x - ux * 2.8, f1y - uy * 2.8);
            ctx.moveTo(f2x, f2y); ctx.quadraticCurveTo(f2x - ux * 1.3 + nx * 0.6, f2y - uy * 1.3 + ny * 0.6, f2x - ux * 2.4, f2y - uy * 2.4);
            ctx.stroke();
          }
          ctx.restore();
        }

        /* prominent white throat & fluffy chest bib */
        ctx.fillStyle = COL.cream;
        ctx.beginPath();
        ctx.moveTo(kFx - 1.2 * bf, kFy + 0.5);
        ctx.quadraticCurveTo(lerp(kFx, nFx, 0.48) + 3.4 * bf, lerp(kFy, nFy, 0.52) + 1.8, sx + 5.2 * bf, sy + lerp(5.2, 10.5, pz.sit));
        ctx.quadraticCurveTo(sx + 0.2 * bf, sy + lerp(4.2, 8.2, pz.sit), lerp(kFx, sx, 0.52) - 1.0 * bf, lerp(kFy, sy, 0.52) + 2.2);
        ctx.closePath();
        ctx.fill();

        if (legsOn) {
          for (const L of legList) if (L.near) {
            if (L.back && pz.sit > 0.55) foldedHindLeg(hx, hy, true, bf, cb, L.side);
            else leg(L.x0, L.y0, L.x1, L.y1, true, L.back, bf);
          }
        } else {
          /* tucked dark-socked paws when loafing */
          for (const side of [-1, 1]) {
            const px = (pz.sx + 7) * bf + side * 4.2 * cb;
            ctx.fillStyle = COL.sock;
            ctx.beginPath(); ctx.ellipse(px, -1.9, lerp(3.2, 4.4, ab), 1.9, 0, 0, TAU); ctx.fill();
          }
        }

        /* wrapped bushy tail around the front paws in sit, smug, tilt, peek, and greetSettle */
        if (sittingTail) drawSitTail(bf, cb);

        if (fox.state === 'dig') drawDigDust(bf);
        else if (fox.state === 'stealDig' || (fox.state === 'stealFetch' && fox.steal.kind === 'bury')) drawDigDust(bf, COL.soil);
        else if (fox.state === 'stealCover') drawNoseSoil(bf, scale);
        if (fox.state === 'greetStartle' && fox.greetBrake > 0.08) drawBrakeDust(bf);

        head(kx, ky);

        ctx.restore();
      }

      /* touch & click grab: cancels greeting cleanly on direct grab; gentle tap calms or pets */
      function onPointerDown(e) {
        /* walking off sad: nothing to react to; at the picker, a tap on the picker is for the picker */
        if (pk.sad || core.picker.leaving) return;
        if (pk.on && e.target && e.target.closest && e.target.closest('.pet-pick')) return;
        if (fox.state === 'away' || fox.state === 'rainDash' || MSG_STATES.has(fox.state) || fox.msgLeaving) return;
        const now = fox.now;
        if (e.pointerType !== 'touch') {
          if (GREET_STATES.has(fox.state) && hit(e.clientX, e.clientY, 10)) {
            const wasT3 = fox.greetMode === 'tier3' || memory.tier >= 3;
            cancelGreeting();
            greet.done();
            if (wasT3) fox.n.calm = Math.max(fox.n.calm, 0.78);
            set('sit', rnd(2.2, 3.6));
          }
          return;
        }
        if (hit(e.clientX, e.clientY, 22)) {
          if (!isMessenger && (GREET_STATES.has(fox.state) || fox.greetEntering || greet.pending)) {
            const wasT3 = fox.greetMode === 'tier3' || memory.tier >= 3;
            cancelGreeting();
            greet.done();
            if (wasT3) fox.n.calm = Math.max(fox.n.calm, 0.78);
            set('sit', rnd(2.2, 3.6));
          }
          if (fox.state === 'sleep') { set('loaf', rnd(5, 9)); return; }
          if (fox.n.calm < petCalmMin) {
            fox.n.calm = Math.min(1, fox.n.calm + 0.22);
            shyStep();
          } else {
            fox.pleasedTo = now + 1500;
            fox.n.calm = Math.min(1, fox.n.calm + 0.08);
            if (chance(0.35)) { const h = headW(); puff('h', h.x, h.y - 16 * core.scale, 1.3); }
          }
        } else if (GREET_ACTIVE.has(fox.state)) {
          fox.greetTarget = { x: e.clientX, y: e.clientY, src: 'tap' };
          if (core.talking) setTalkTarget(e.clientX, e.clientY, 'tap');
          fox.look = { x: e.clientX, y: e.clientY };
          fox.lookT = now + 800;
        } else if (fox.state !== 'sleep') {
          if (core.talking) setTalkTarget(e.clientX, e.clientY, 'tap');
          fox.look = { x: e.clientX, y: e.clientY };
          fox.lookT = now + 800;
        }
      }

      /* switched off: a cursor it had tucked away comes back at once */
      addEventListener('pets:out', () => { pickStop(); if (fox.steal.phase || fox.steal.stashed) stealCleanup(); }, { signal: core.signal });

      return {
        pet: fox,
        decide,
        think,
        animate,
        draw,
        enter,
        onRain,
        onSurfaceLost,
        onPointerDown,
        sadLeave,
        cheer,
        /* leaving (a hand-over, a switch, a slow phone): the picker is let go */
        destroy() { pickStop(); pk.sad = false; },
        debug: {
          cat: fox,
          pz,
          tame,
          startGreeting,
          startMessenger,
          startFetched,
          rainHit,
          peek,
          dive,
          /* force the sneaky theft now (cursor must be shown); kind 'bury' or 'hide' picks the hiding place */
          steal: (kind) => heist(kind, true),
          heist: (kind) => heist(kind, true),
          flee,
          sleep,
          tilt,
          tailChase,
          dig,
          setHour,
          pk,
          /* the picker game as if the picker were open with the mouse on hoverId ('cat', 'fox', ... or null);
             it uses the real buttons when there are some, else pretend ones in the corner; pick(false) ends it */
          pick: (hoverId) => {
            if (hoverId === false) { if (pk.on) pkEnd(); return false; }
            if (pk.on && pk.simOn) { pk.simHover = hoverId || null; return true; }
            ensureOnScreen();
            if (fox.state === 'away' || BUSY.has(fox.state)) set('sit', 1);
            if (!pkStart(fox.now || performance.now(), true, hoverId)) return false;
            return true;
          },
          /* the sad goodbye as if another pet were chosen (nothing is switched; it comes back after) */
          sad: (nextId) => { ensureOnScreen(); if (fox.state === 'away') set('sit', 1); return sadLeave(nextId || 'cat'); },
          cheer
        }
      };
    }
  });
})();
