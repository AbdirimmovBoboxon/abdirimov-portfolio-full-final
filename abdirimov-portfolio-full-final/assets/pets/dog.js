/* Korgi: an eager, clumsy, attention-seeking grown Pembroke Welsh Corgi that lives on the page
   (one adult dog on every visit, no puppy stage).
   Long low sturdy body, very short white-socked legs, big upright rounded-tip ears, shorter blunt
   muzzle with a black nose, white blaze/chest/belly, fluffy round rump with a tiny nub (no tail)
   that wiggles instead of a tail wag, friendly round eyes, and a pink panting tongue.
   Follows the cursor, plays fetch (nose-nudge, scramble chase, mouth carry back to pointer, sit &
   invite again), play-bows, rolls over for belly rubs on click/tap (never swats), gets floor
   zoomies ending in a sploot, begs with hopeful hops under high headings its short legs cannot
   reach, sleeps belly-up or curled on its side, chases the #megago taxi barking, tilts its head
   in #essential, sighs & flops on fast scroll, plus corgi fluff-shakes and happy tippy-taps.
   Now and then it buries the cursor like a bone: grabs it, digs a hole on the floor away from the
   mouse, noses dirt over it, is proud of itself, and a few seconds later digs it back out (if the
   visitor tugs it out first, it is puzzled, sniffs the empty hole and play-bows).
   When the visitor opens the pet picker it runs over and stands up with its front paws on its own button,
   eyes on the mouse: nodding "me!", or with the mouse on another pet's button shaking its head "no, no",
   twirling once for attention and barking "woof woof!"; when another pet is chosen it trots off sad, with
   one look back. */
(() => {
  'use strict';
  const PC = window.PetCore;
  if (!PC || PC.reduced) return;

  const { TAU, FONT, rnd, clamp, lerp, damp, ease, chance, pickW } = PC;

  const COL = {
    fur: '#dc8538', far: '#ad6122', back: '#ce772e',
    tan: null, tanFar: null, sableTip: null, patches: null, headPatches: null,
    white: '#f7f3ec', whiteFar: '#d4cec4',
    earIn: '#eab2a8', nose: '#171518', tongue: '#f07b8e', tongueMid: '#cf5b70', mouth: '#442026',
    eyeL: '#241a15', eyeR: '#241a15',
    bandana: '#2b7a78', bandanaDark: '#1e5856',
    dust: '#c9b393', shadow: 'rgba(0,0,0,0.30)', ink: '238,240,244', lime: '#c9ef5c', heart: '#ff8aa0'
  };

  /* four coats (?coat=red|tricolor|sable|merle picks by name) */
  const COATS = {
    red: {
      fur: '#dc8538', far: '#ad6122', back: '#ce772e',
      tan: null, tanFar: null, sableTip: null, patches: null, headPatches: null,
      white: '#f7f3ec', whiteFar: '#d4cec4',
      earIn: '#eab2a8', nose: '#171518', tongue: '#f07b8e', tongueMid: '#cf5b70', mouth: '#442026',
      eyeL: '#241a15', eyeR: '#241a15', bandana: '#2b7a78', bandanaDark: '#1e5856', dust: '#c9b393'
    },
    tricolor: {
      fur: '#2a2b31', far: '#1b1c20', back: '#1d1e24',
      tan: '#d48742', tanFar: '#a6632a', sableTip: null, patches: null, headPatches: null,
      white: '#f6f3ee', whiteFar: '#cfd0d4',
      earIn: '#d89b96', nose: '#121215', tongue: '#f07b8e', tongueMid: '#cf5b70', mouth: '#442026',
      eyeL: '#211915', eyeR: '#211915', bandana: '#c84b4b', bandanaDark: '#963333', dust: '#b8b0a4'
    },
    sable: {
      fur: '#cf7430', far: '#9d511c', back: '#5a3322',
      tan: null, tanFar: null, sableTip: '#3e2318', patches: null, headPatches: null,
      white: '#f5efe6', whiteFar: '#d1c8bc',
      earIn: '#dfa59c', nose: '#161417', tongue: '#f07b8e', tongueMid: '#cf5b70', mouth: '#442026',
      eyeL: '#231914', eyeR: '#231914', bandana: '#3b6ea5', bandanaDark: '#284f7a', dust: '#bfa88a'
    },
    merle: {
      fur: '#9ea5b0', far: '#757c87', back: '#7e8692',
      tan: '#c98e5b', tanFar: '#9c6b42', sableTip: '#474f5c',
      patches: [
        { c: '#3d434e', t: 0.18, n: 0.45, w: 0.24, h: 0.62 },
        { c: '#545c69', t: 0.46, n: 0.68, w: 0.26, h: 0.56 },
        { c: '#3a404b', t: 0.74, n: 0.32, w: 0.22, h: 0.58 },
        { c: '#596170', t: 0.34, n: 0.05, w: 0.16, h: 0.42 }
      ],
      headPatches: [
        { c: '#404754', x: -4.8, y: -3.2, r: 4.5 },
        { c: '#565f6d', x: 5.2, y: -4.6, r: 3.6 }
      ],
      white: '#f6f5f2', whiteFar: '#d2d4d8',
      earIn: '#e2adb0', nose: '#1d1e22', tongue: '#f07b8e', tongueMid: '#cf5b70', mouth: '#442026',
      eyeL: '#6cb8ec', eyeR: '#241a15', bandana: '#d96b43', bandanaDark: '#a84d2c', dust: '#b8bec8'
    }
  };

  let coatName = 'red';
  {
    /* met again on another site (browser extension), it keeps its coat (window.__petLooks) */
    const looks = window.__petLooks || (window.__petLooks = {}), had = (window.__petBoot && window.__petBoot.keepLooks && looks.dog) || {};
    const asked = (location.search.match(/[?&]coat=(\w+)/) || [])[1] || had.coat, names = Object.keys(COATS);
    coatName = asked && COATS[asked] ? asked : names[Math.floor(Math.random() * names.length)];
    Object.assign(COL, COATS[coatName]);
    looks.dog = { coat: coatName };
  }

  /* corgi-local poses: facing +x, ground y = 0, up is negative.
     Spine length (hip to shoulder) stays constant (~40 units) across horizontal/dynamic poses
     so the body rotates and moves cleanly without ever stretching. */
  const POSE = {
    stand:    { hx: -21,   hy: -18.0, sx: 19,   sy: -18.8, kx: 29.0, ky: -31.2, bw: 9.4, legs: 1,   sit: 0, reach: 0,    ext: 0,    sploot: 0, tilt: 0 },
    trot:     { hx: -21,   hy: -17.6, sx: 19,   sy: -18.4, kx: 29.5, ky: -30.6, bw: 9.4, legs: 1,   sit: 0, reach: 0,    ext: 0,    sploot: 0, tilt: 0.03 },
    scramble: { hx: -21,   hy: -16.8, sx: 19,   sy: -17.5, kx: 30.5, ky: -28.0, bw: 9.2, legs: 1,   sit: 0, reach: 0.06, ext: 0.10, sploot: 0, tilt: -0.05 },
    carry:    { hx: -21,   hy: -17.8, sx: 19,   sy: -19.2, kx: 28.8, ky: -32.6, bw: 9.4, legs: 1,   sit: 0, reach: 0,    ext: 0,    sploot: 0, tilt: -0.06 },
    nudge:    { hx: -21,   hy: -18.8, sx: 19,   sy: -16.8, kx: 31.2, ky: -23.0, bw: 9.4, legs: 1,   sit: 0, reach: 0.14, ext: 0,    sploot: 0, tilt: 0.24 },
    sit:      { hx: -6.8,  hy: -11.4, sx: 4.2,  sy: -26.8, kx: 8.5,  ky: -39.4, bw: 9.6, legs: 1,   sit: 1, reach: 0,    ext: 0,    sploot: 0, tilt: 0 },
    playBow:  { hx: -19.5, hy: -22.5, sx: 19.0, sy: -11.5, kx: 29.0, ky: -20.5, bw: 9.4, legs: 1,   sit: 0, reach: 0.62, ext: 0,    sploot: 0, tilt: -0.18 },
    crouch:   { hx: -20,   hy: -14.8, sx: 20,   sy: -13.8, kx: 29.5, ky: -24.0, bw: 9.4, legs: 0.8, sit: 0, reach: 0.05, ext: 0,    sploot: 0, tilt: -0.06 },
    leap:     { hx: -20,   hy: -18.2, sx: 20,   sy: -19.5, kx: 30.0, ky: -30.6, bw: 9.3, legs: 1,   sit: 0, reach: 0,    ext: 0.85, sploot: 0, tilt: -0.08 },
    sploot:   { hx: -20,   hy: -9.8,  sx: 20,   sy: -10.2, kx: 30.0, ky: -17.8, bw: 9.4, legs: 1,   sit: 0, reach: 0.45, ext: 0,    sploot: 1, tilt: 0.06 },
    flop:     { hx: -20,   hy: -9.5,  sx: 20,   sy: -9.8,  kx: 30.2, ky: -12.4, bw: 9.5, legs: 1,   sit: 0, reach: 0.48, ext: 0,    sploot: 1, tilt: 0.26 },
    begLook:    { hx: -6.8,  hy: -11.4, sx: 4.2,  sy: -27.4, kx: 8.4,  ky: -40.2, bw: 9.5, legs: 1,    sit: 1, reach: 0,    ext: 0,    sploot: 0, tilt: -0.34 },
    begHop:     { hx: -7.5,  hy: -15.6, sx: 4.2,  sy: -32.2, kx: 8.2,  ky: -44.8, bw: 9.4, legs: 1,    sit: 0, reach: 0,    ext: 0.35, sploot: 0, tilt: -0.36 },
    sleep:      { hx: -14,   hy: -10.0, sx: 12,   sy: -10.4, kx: 14.0, ky: -12.0, bw: 9.6, legs: 0,    sit: 0, reach: 0,    ext: 0,    sploot: 0, tilt: 0.22 },
    rainFlinch: { hx: -20,   hy: -13.4, sx: 19,   sy: -12.8, kx: 24.5, ky: -19.2, bw: 9.6, legs: 0.85, sit: 0, reach: 0.06, ext: 0,    sploot: 0, tilt: 0.24 },
    /* digging: chest low over the hole, rump up, front paws reaching forward to scrabble */
    dig:        { hx: -20.5, hy: -19.6, sx: 19.5, sy: -14.2, kx: 30.0, ky: -20.5, bw: 9.4, legs: 1,    sit: 0, reach: 0.18, ext: 0,    sploot: 0, tilt: 0.10 },
    /* standing up on its short hind legs, front paws up on the picker: reshaped by begGeom() for how high it reaches */
    rear:       { hx: -12,   hy: -12.5, sx: 12,   sy: -36,   kx: 18,   ky: -48.5, bw: 9.4, legs: 1,    sit: 0, reach: 0,    ext: 0,    sploot: 0, tilt: -0.10 },
    /* the sad trot: head hung low */
    mope:       { hx: -21,   hy: -17.4, sx: 19,   sy: -17.6, kx: 30.5, ky: -25.5, bw: 9.4, legs: 1,    sit: 0, reach: 0.06, ext: 0,    sploot: 0, tilt: 0.12 }
  };
  const PK = Object.keys(POSE.stand);

  const ST_POSE = {
    away:          'stand',
    walk:          'trot',
    sit:           'sit',
    followRun:     'trot',
    followSit:     'sit',
    fetchApproach: 'trot',
    fetchNudge:    'nudge',
    fetchChase:    'scramble',
    fetchGrab:     'crouch',
    fetchReturn:   'carry',
    fetchWait:     'sit',
    playBow:       'playBow',
    playBounce:    'leap',
    bellyRub:      'sploot',
    zoomies:       'scramble',
    sploot:        'sploot',
    begApproach:   'trot',
    begLook:       'begLook',
    begHop:        'begHop',
    sleep:         'sleep',
    sleepBelly:    'sleep',
    chaseTaxi:     'scramble',
    tilt:          'sit',
    sigh:          'flop',
    shake:         'stand',
    tippyTaps:     'stand',
    greetRunIn:    'scramble',
    greetWait:     'stand',
    greetNotice:   'crouch',
    greetTippy:    'stand',
    greetCircle:   'scramble',
    greetBow:      'playBow',
    greetHop:      'leap',
    msgNotice:     'stand',
    msgCall:       'stand',
    msgLeave:      'scramble',
    rainFlinch:    'rainFlinch',
    rainScamper:   'scramble',
    rainLook:      'stand',
    rainShake:     'stand',
    prejump:       'crouch',
    jump:          'leap',
    land:          'crouch',
    buryGo:        'trot',
    buryGrab:      'crouch',
    buryCarry:     'carry',
    buryDig:       'dig',
    buryCover:     'nudge',
    burySniff:     'nudge',
    buryProud:     'stand',
    buryWander:    'trot',
    buryWait:      'sit',
    buryReturn:    'trot',
    buryDigOut:    'dig',
    buryBring:     'carry',
    buryWiggle:    'stand',
    buryHuh:       'stand',
    buryHuhGo:     'trot',
    buryHuhSniff:  'nudge',
    buryStolen:    'stand',
    pickRun:       'scramble',
    pickWait:      'sit',
    pickBeg:       'rear',
    pickBegHop:    'begLook',
    pickTwirl:     'scramble',
    pickSad:       'mope',
    pickCheer:     'scramble'
  };

  /* short-legged corgi can only hop onto low things (buttons, stat cards, chips, low paragraphs) */
  const LOW_REST_SEL = '.pill-btn, .stat, .chips, .entry, main p';
  const LOW_STEP_SEL = '.pill-btn, .stat, .chips, .entry, main p, .telemetry';
  const HIGH_SEL = 'main h1, main h2, .shot, .telemetry';

  const FLIGHT = new Set(['jump']);
  const MOVE = new Set(['walk', 'followRun', 'fetchApproach', 'fetchChase', 'fetchReturn', 'zoomies', 'begApproach', 'chaseTaxi', 'greetRunIn', 'msgLeave', 'rainScamper',
    'buryGo', 'buryCarry', 'buryWander', 'buryReturn', 'buryBring', 'buryHuhGo', 'pickRun', 'pickSad', 'pickCheer']);
  const SCRAMBLE = new Set(['fetchChase', 'zoomies', 'chaseTaxi', 'greetRunIn', 'greetCircle', 'msgLeave', 'rainScamper', 'pickRun', 'pickTwirl', 'pickCheer']);
  const SLEEP = new Set(['sleep', 'sleepBelly']);
  const GREET_ACTIVE = new Set(['greetNotice', 'greetTippy', 'greetCircle', 'greetBow', 'greetHop']);
  const GREET_STATES = new Set(['greetRunIn', 'greetWait', 'greetNotice', 'greetTippy', 'greetCircle', 'greetBow', 'greetHop']);
  const MSG_STATES = new Set(['msgNotice', 'msgCall', 'msgLeave']);
  const RAIN_STATES = new Set(['rainFlinch', 'rainScamper', 'rainLook', 'rainShake']);
  /* bury-the-cursor game: grab -> carry off -> dig -> bury -> proud wait -> dig it out (or puzzled when tugged out) */
  const BURY = new Set([
    'buryGo', 'buryGrab', 'buryCarry', 'buryDig', 'buryCover', 'burySniff', 'buryProud', 'buryWander', 'buryWait',
    'buryReturn', 'buryDigOut', 'buryBring', 'buryWiggle', 'buryHuh', 'buryHuhGo', 'buryHuhSniff', 'buryStolen'
  ]);
  const BURY_DIG = new Set(['buryDig', 'buryDigOut']);
  /* the pet picker ("pick me, not them"): run over -> stand up against its own button (nods for its own, "no"
     shakes and a twirl for a rival's);
     pickSad is the goodbye when another pet is chosen, pickCheer the turnaround when it is chosen again */
  const PICK = new Set(['pickRun', 'pickWait', 'pickBeg', 'pickBegHop', 'pickTwirl', 'pickSad', 'pickCheer']);
  /* the states of one visit to the picker (dog.pickOn); the hops and walks of its plans run in between */
  const PICK_EPISODE = new Set(['pickRun', 'pickWait', 'pickBeg', 'pickBegHop', 'pickTwirl']);
  const PICK_SETTLED = new Set(['pickWait', 'pickBeg', 'pickBegHop']);
  const PICK_TRANSIT = new Set(['prejump', 'jump', 'land', 'walk']);
  const PICK_BARK = new Set(['pickBeg', 'pickBegHop', 'pickCheer']);
  const PICK_IDS = ['cat', 'fox', 'dog', 'hedgehog', 'owl'];
  /* corgi units: how high its front paws get when it stands up on its short hind legs */
  const REACH = 58;
  /* while the cursor lies buried, the corgi only does these calm things until it digs it out again */
  const OFFSCREEN = new Set(['msgLeave']);
  const BUSY = new Set([
    'away', 'prejump', 'jump', 'land',
    'fetchApproach', 'fetchNudge', 'fetchChase', 'fetchGrab', 'fetchReturn', 'fetchWait',
    'playBow', 'playBounce', 'bellyRub', 'zoomies', 'begApproach', 'begLook', 'begHop',
    'chaseTaxi', 'sigh', 'shake', 'tippyTaps',
    'greetRunIn', 'greetWait', 'greetNotice', 'greetTippy', 'greetCircle', 'greetBow', 'greetHop',
    'msgNotice', 'msgCall', 'msgLeave',
    'rainFlinch', 'rainScamper', 'rainLook', 'rainShake',
    ...BURY, ...PICK
  ]);
  const REST = new Set(['sit', 'followSit', 'sploot', 'tilt']);
  const NO_LOOK = new Set(['sleep', 'sleepBelly', 'sigh', 'shake', 'zoomies', 'jump', 'prejump', 'tippyTaps', 'greetRunIn', 'greetCircle', 'msgCall', 'msgLeave', 'rainFlinch', 'rainScamper', 'rainLook', 'rainShake']);

  PC.start({
    id: 'dog',
    className: 'dog',
    voice: 'Woof-woof',
    sayY: 64,
    rainTop: 50,
    rainHalf: 42,
    width: 300,
    height: 260,
    ox: 150,
    oy: 215,
    jumpUp: 115,
    jumpDown: 145,
    jumpGap: 185,
    dropDown: 145,
    dropThreshold: 140,
    dropGap: 210,
    restSel: LOW_REST_SEL,
    stepSel: LOW_STEP_SEL,
    surfaceWeight: () => 1,
    floorWeight: 1.2,
    defaultSpeed: 84,
    enterSpeed: 104,
    flightStates: FLIGHT,
    moveStates: MOVE,
    sleepStates: SLEEP,
    offscreenStates: OFFSCREEN,
    trackScroll: true,
    purrText: '',
    colors: { ink: COL.ink, lime: COL.lime, heart: COL.heart },
    setup(core) {
      const {
        ctx, OX, OY, FLOOR, M, cursor, set, next, trip, goAway, dropToFloor,
        watchSurface, launch, stepArc, onScreen, carry, puff, disc, memory, greet
      } = core;

      const isMessenger = core.role === 'messenger';
      const isFetched = !!(core.entry && core.entry.handoff);

      /* one grown corgi, the same on every visit (no puppy stage): the body measures stay as names at their
         adult values so the drawing code reads the same; the bandana still comes with a long friendship */
      const age = 1;
      const hasBandana = !isMessenger && memory.fam >= 8;
      const spineScale = 1, bodyWScale = 1, legHScale = 1, lowHScale = 1, headScale = 1, headRound = 1, domeLift = 0;
      const muzzleScale = 1, eyeScale = 1, pawScale = 1, pawHScale = 1, earScale = 1;
      const gaitBounce = 1, pawLiftMul = 1, strideMul = 1;
      const barkWord = () => 'woof!';

      /* pose target (the grown corgi uses the POSE values as they are) */
      function poseVal(P, key) {
        return P[key];
      }

      const dog = core.createPet({
        coat: coatName,
        age,
        now: 0,
        hang: 0, yaw: 1, pitchY: 0, eyeX: 0, eyeY: 0, open: 1, ear: 0, earAsym: 0, twitch: 0,
        bodyRot: 0,
        wigPhase: 0, wigAmp: 0.25, wigFreq: 6,
        pant: 0, pantPhase: 0, pantT: 0,
        bellyRoll: 0,
        barkT: 0, barkText: barkWord(), barkCool: 0,
        shakePhase: 0, shakeAmt: 0,
        tapPhase: 0, spinTurns: 0, spinDir: 1,
        blinkCD: rnd(2.2, 5.2), blinkHold: 0,
        mLastX: -1e4, mLastY: -1e4, mIdle: 0, mMovedT: 0,
        coolFetch: 0, coolBow: 0, coolZoom: 0, coolBeg: 0, coolSigh: 0, coolTap: 0,
        fetchOrigin: null, fetchBall: null, fetchNudged: false, fetchRounds: 0, fetchDir: 1,
        zoomLaps: 0, zoomTarget: 0, zoomDir: 1,
        begTarget: null, begHops: 0,
        heartCD: 0,
        tiltDir: 1,
        sleepPref: 'belly',
        /* returning-visitor greeting & pseudo-3D circle run state */
        greetTarget: null, greetMode: null, greetHopsLeft: 0, greetStraightHop: false,
        greetTappedOnce: false, greetExtraHop: false, greetSaid: false, skidVx: 0,
        /* messenger & fetched / talking-look state */
        msgSide: 'left', msgTarget: null, msgCalled: false, msgCallSt: 0, msgLeaveAt: 0, msgHandedOff: false,
        fetchedOverride: false, fetchedReturningOverride: null,
        talkTarget: null, talkStart: 0,
        inCircle: false, circY: 0, circDepth: 0, circBx: 1, circBz: 0, circBank: 0,
        circHeadAz: 1.12, circHeadAz0: 1.12, circSpd: 0, circStartX: 0, circCx0: 0, circCx1: 0,
        circRx: 70, circRy: 12, circTheta0: 0, circSpin: 1, circLaps: 1,
        circHeartDone: false, circBarkDone: false,
        /* letter-rain dodge state */
        rainX: 0, rainAway: 1, rainWary: 0,
        rainFlinch: 0, rainFlinchOverlay: 0, rainTailTuck: 0,
        rainWakeStartle: false, rainNeedHopDown: false,
        /* bury-the-cursor game: buryOn for the whole game, buryOwn while the cursor lies in its hole;
           buryX/buryY = the hole on the floor line, holeA/moundA = how dug / how covered, moundAlpha fades it away */
        coolBury: rnd(14, 30), aliveT: 0, buryOn: false, buryOwn: false, buryAsk: false,
        buryX: 0, buryY: 0, buryBackAt: 0, holeA: 0, moundA: 0, moundAlpha: 0, moundFade: false,
        digPhase: 0, soilCD: 0, tugA: 0,
        /* the pet picker: pickOn for one visit to it, pickWant = it opened and the corgi should come over;
           pickRaw/pickHov = the button under the mouse (pickHov once it stayed there a moment), pickGoal = where it
           is heading ('own' or 'wait'), pickAt = where it has settled; pickRivalT/pickNoAt/pickTwirlAt/pickWoofAt =
           its "no, no", twirl and "woof woof!" with the mouse on a rival's button; pickSim = debug pick() */
        pickOn: false, pickWant: false, pickWasOpen: false, pickHeld: false, pickCool: 0,
        pickRaw: null, pickRawT: 0, pickHov: null, pickGoal: null, pickAt: null, pickSide: 1,
        pickDeadline: 0, pickMeasAt: 0, pickOutT: 0, pickIdleT: 0,
        pickRivalT: 0, pickNoAt: -1e9, pickTwirlAt: -1e9, pickTwirlT: 0, pickWoofAt: -1e9, pickWoofDue: false,
        pickUp: 40, pickPawX: 14,
        pickSadDir: 1, pickSadSpd: 80, pickLookAt: 1, pickLookBack: false, pickVy: 0, pickFall: false, pickHeart: false, pickBounce: 0, pickGeomAt: 0,
        pickSim: false, pickSimHover: null, pickSimUntil: 0,
        n: { energy: rnd(0.65, 0.95), bored: 0.22, excitement: 0.45 }
      });
      if (isFetched) dog.dur = 0.12;
      const _talkTarget = { x: 0, y: 0, src: 'viewer' };
      const _buryLook = { x: 0, y: 0 };
      /* flicked soil specks (world px), a fixed pool so digging allocates nothing per frame */
      const _soil = [];
      for (let i = 0; i < 18; i++) _soil.push({ on: false, x: 0, y: 0, gy: 0, vx: 0, vy: 0, t: 0, life: 1, sz: 2, c: 0 });
      const _msgLook = { x: 0, y: 0 };
      /* the pet picker as last measured (viewport px, refreshed ~every 200 ms while at it) */
      const MINE = core.picker.mine;
      const _pr = {};
      const _panel = { ok: false, l: 0, t: 0, r: 0, b: 0, cx: 0 };
      for (let i = 0; i < PICK_IDS.length; i++) _pr[PICK_IDS[i]] = { ok: false, l: 0, t: 0, r: 0, b: 0, cx: 0 };
      const _pickLook = { x: 0, y: 0 };
      const _sadLook = { x: 0, y: 0 };
      const pz = { ...POSE.stand };
      for (const key of PK) pz[key] = poseVal(POSE.stand, key);

      function headW() {
        const s = core.scale;
        return { x: dog.x + dog.f * s * pz.kx, y: dog.y + dog.circY + s * (pz.ky + dog.bob * 0.6) };
      }
      function mouthW() {
        const s = core.scale;
        const yaw = clamp(dog.yaw, -1, 1), th = yaw * 1.12;
        const tipX = 15.4 * Math.sin(th), tipY = 2.4 + dog.pitchY * 0.85;
        const c = Math.cos(dog.hang), sn = Math.sin(dog.hang);
        let lx = dog.f * pz.kx + tipX * c - tipY * sn;
        let ly = pz.ky + dog.bob * 0.6 + tipX * sn + tipY * c;
        if (Math.abs(dog.bodyRot) > 0.004) {
          const fs = dog.f >= 0 ? 1 : -1;
          const pivX = ((pz.hx + pz.sx) * 0.5) * dog.f, pivY = (pz.hy + pz.sy) * 0.5;
          const rc = Math.cos(dog.bodyRot * fs), rs = Math.sin(dog.bodyRot * fs);
          const dx = lx - pivX, dy = ly - pivY;
          lx = pivX + dx * rc - dy * rs;
          ly = pivY + dx * rs + dy * rc;
        }
        return { x: dog.x + lx * s, y: dog.y + ly * s };
      }
      function hit(x, y, pad = 8) {
        const fs = dog.f >= 0 ? 1 : -1, s = core.scale;
        const baseY = dog.y + dog.circY;
        if (dog.state === 'bellyRub' || dog.state === 'sleepBelly') {
          return x >= dog.x - 32 * s - pad && x <= dog.x + 32 * s + pad
            && y >= baseY - 34 * s - pad && y <= baseY + 6 + pad;
        }
        const a = dog.x + fs * s * (pz.hx - pz.bw - 6), b = dog.x + fs * s * (pz.kx + 15);
        return x >= Math.min(a, b) - pad && x <= Math.max(a, b) + pad
          && y >= baseY + s * (Math.min(pz.ky, pz.sy) - 18) - pad && y <= baseY + 5 + pad;
      }

      function clearSleepZ() {
        for (let i = core.parts.length - 1; i >= 0; i--) {
          if (core.parts[i].k === 'z') core.parts.splice(i, 1);
        }
      }
      function cancelGreeting() {
        dog.inCircle = false;
        dog.circY = 0;
        dog.circDepth = 0;
        dog.circBank = 0;
        dog.circSpd = 0;
        dog.skidVx = 0;
        dog.greetTarget = null;
        dog.greetMode = null;
        dog.greetHopsLeft = 0;
        dog.greetStraightHop = false;
        dog.greetTappedOnce = false;
        dog.greetExtraHop = false;
        dog.greetSaid = false;
        dog.air = 0;
        dog.hop = null;
      }
      function resetAction() {
        if (carry.active) carry.drop();
        buryClear();
        pickClear();
        dog.pickVy = 0;
        dog.pickFall = false;
        cancelGreeting();
        dog.plan = [];
        dog.air = 0;
        dog.bodyRot = 0;
        dog.fetchBall = null;
        dog.fetchNudged = false;
        dog.begTarget = null;
        dog.barkT = 0;
        dog.shakeAmt = 0;
        dog.rainFlinchOverlay = 0;
        dog.rainWakeStartle = false;
        dog.rainNeedHopDown = false;
        clearSleepZ();
      }
      function ensureOnScreen() {
        if (dog.state === 'away') {
          const F = FLOOR.rect();
          dog.surf = FLOOR;
          dog.x = clamp(innerWidth * 0.42, F.x0 + 70, F.x1 - 70);
          dog.y = dog.gy = F.y;
          dog.air = 0;
          dog.dir = dog.f = dog.yaw = 1;
          for (const key of PK) pz[key] = poseVal(POSE.stand, key);
        }
      }

      function enter() {
        const left = isFetched && core.entry.from ? core.entry.from === 'left' : chance(0.5), F = FLOOR.rect();
        const fastGreet = (isFetched && greet.pending)
          || (!isMessenger && memory.returning && greet.pending
            && (memory.tier >= 2 || memory.longing === 'medium' || memory.longing === 'long'));
        dog.surf = FLOOR;
        dog.x = left ? -75 : innerWidth + 75;
        dog.y = dog.gy = F.y;
        dog.air = 0;
        dog.dir = dog.f = dog.yaw = left ? 1 : -1;
        dog.bodyRot = 0;
        cancelGreeting();
        const enterPose = fastGreet ? POSE.scramble : POSE.trot;
        for (const key of PK) pz[key] = poseVal(enterPose, key);
        const destX = left ? rnd(F.x0 + 80, innerWidth * 0.44) : rnd(innerWidth * 0.56, F.x1 - 80);
        if (fastGreet) {
          dog.wx = destX;
          dog.spd = (isFetched ? (memory.longing === 'long' ? 265 : 250) : (memory.longing === 'long' ? 255 : 230)) * core.scale;
          dog.pantT = Math.max(dog.pantT, isFetched ? 3.2 : 3.0);
          dog.plan = [];
          set('greetRunIn', 2.4);
          return;
        }
        dog.plan = !isMessenger && memory.returning && greet.pending
          ? [{ t: 'walk', x: destX, spd: 108 }, { t: 'do', s: 'greetWait', d: 2.5 }]
          : [{ t: 'walk', x: destX, spd: 108 }];
        next();
      }

      function onSurfaceLost() {
        if (carry.active) carry.drop();
        if (MSG_STATES.has(dog.state)) {
          const F = FLOOR.rect();
          dog.surf = FLOOR;
          dog.y = dog.gy = F.y;
          dog.air = 0;
          return true;
        }
        if (GREET_STATES.has(dog.state)) {
          cancelGreeting();
          greet.done();
        }
        dog.fetchBall = null;
      }

      /* ---------- Messenger sequence: excited bounce -> turn & call -> full-gallop exit ---------- */
      function startMessenger(target, sideOverride) {
        if (!target) return false;
        const s = core.scale;
        ensureOnScreen();
        if (carry.active) carry.drop();
        cursor.release();
        resetAction();
        const side = (sideOverride === 'left' || sideOverride === 'right')
          ? sideOverride
          : (dog.x < innerWidth * 0.5 ? 'left' : 'right');
        dog.msgSide = side;
        dog.msgTarget = { x: target.x, y: target.y, src: target.src || 'cursor' };
        dog.msgCalled = false;
        dog.msgCallSt = 0;
        dog.msgLeaveAt = 99;
        dog.msgHandedOff = false;

        if (dog.msgTarget.src !== 'viewer' && Math.abs(dog.msgTarget.x - dog.x) > 10 * s) {
          dog.dir = Math.sign(dog.msgTarget.x - dog.x);
        }
        dog.look = dog.msgTarget;
        dog.lookT = dog.now;
        dog.pantT = Math.max(dog.pantT, 2.4);

        const stepDx = dog.msgTarget.src === 'viewer' ? 0 : dog.dir * 16 * s;
        dog.hop = { x0: dog.x, dx: stepDx };
        const h = headW();
        puff('!', h.x, h.y - 18 * s, 0.8);
        set('msgNotice', 0.62);
        return true;
      }

      function triggerMessenger(target, side) {
        ensureOnScreen();
        const cp = cursor.pos();
        const t = target || (cp
          ? { x: cp.x, y: cp.y, src: 'cursor' }
          : { x: dog.x, y: Math.max(core.headerB + 40, dog.y - 160 * core.scale), src: 'viewer' });
        return startMessenger(t, side);
      }

      function triggerFetched(from, returning) {
        resetAction();
        const F = FLOOR.rect();
        const side = (from === 'left' || from === 'right')
          ? from
          : ((core.entry && core.entry.from) || 'left');
        const left = side === 'left';
        dog.fetchedOverride = true;
        dog.fetchedReturningOverride = returning != null ? !!returning : null;
        greet.pending = true;
        greet.since = 0;
        dog.surf = FLOOR;
        dog.x = left ? -75 : innerWidth + 75;
        dog.y = dog.gy = F.y;
        dog.air = 0;
        dog.dir = dog.f = dog.yaw = left ? 1 : -1;
        dog.bodyRot = 0;
        for (const key of PK) pz[key] = poseVal(POSE.scramble, key);
        const destX = left ? rnd(F.x0 + 80, innerWidth * 0.44) : rnd(innerWidth * 0.56, F.x1 - 80);
        dog.wx = destX;
        dog.spd = (memory.longing === 'long' ? 265 : 250) * core.scale;
        dog.pantT = Math.max(dog.pantT, 3.2);
        dog.plan = [];
        set('greetRunIn', 2.4);
        return true;
      }

      /* ---------- Returning-visitor greeting choreography ---------- */
      function startGreeting(target) {
        if (!target) return false;
        const s = core.scale;
        const prevVx = dog.vx;
        if (carry.active) carry.drop();
        dog.plan = [];
        dog.air = 0;
        dog.hop = null;
        dog.fetchBall = null;
        dog.begTarget = null;
        dog.inCircle = false;
        dog.circY = 0;
        dog.circDepth = 0;
        dog.circBank = 0;
        dog.greetTarget = target;
        dog.greetTappedOnce = false;
        dog.greetExtraHop = false;
        dog.greetSaid = false;
        const isReturning = dog.fetchedReturningOverride != null ? dog.fetchedReturningOverride : memory.returning;
        dog.fetchedReturningOverride = null;
        const isFetchedHello = (isFetched || dog.fetchedOverride) && !isReturning;
        dog.fetchedOverride = false;
        dog.greetMode = isFetchedHello ? 'fetchedHello'
          : memory.longing === 'long' ? 'long'
          : memory.tier >= 3 ? 'tier3'
          : memory.tier === 2 ? 'tier2'
          : 'tier1';

        if (target.src !== 'viewer' && Math.abs(target.x - dog.x) > 10 * s) {
          dog.dir = Math.sign(target.x - dog.x);
        }
        dog.look = { x: target.x, y: target.y };
        dog.lookT = dog.now;
        dog.pantT = Math.max(dog.pantT, 4.5);

        const h = headW();
        puff('!', h.x, h.y - 18 * s, 0.85);

        if (dog.greetMode === 'fetchedHello') {
          const skidDir = Math.abs(prevVx) > 35 ? Math.sign(prevVx) : dog.dir;
          dog.skidVx = Math.abs(prevVx) > 35 ? prevVx * 0.72 : skidDir * 48 * s;
          set('greetNotice', 0.26);
        } else if (dog.greetMode === 'long') {
          /* frantic overshoot skid before 2 frantic laps */
          const skidDir = Math.abs(prevVx) > 35 ? Math.sign(prevVx)
            : (target.src !== 'viewer' && Math.abs(target.x - dog.x) > 36 * s ? Math.sign(target.x - dog.x) : dog.dir);
          dog.skidVx = skidDir * 195 * s;
          set('greetNotice', 0.50);
        } else {
          const skidDir = Math.abs(prevVx) > 35 ? Math.sign(prevVx) : dog.dir;
          dog.skidVx = Math.abs(prevVx) > 35 ? prevVx * 0.82 : skidDir * 64 * s;
          set('greetNotice', dog.greetMode === 'tier1' ? 0.35 : 0.38);
        }
        return true;
      }

      function startGreetCircle() {
        const s = core.scale;
        const r = dog.surf.rect() || FLOOR.rect();
        const span = Math.max(120, r.x1 - r.x0);
        const rx = clamp(70 * s, 32 * s, Math.max(28, (span - 44) * 0.40));
        const ry = (dog.greetMode === 'long' ? 13 : 12) * s;
        const pad = rx + 18;
        const t = dog.greetTarget;
        const tx = t ? clamp(t.x, r.x0 + pad, r.x1 - pad) : clamp(dog.x, r.x0 + pad, r.x1 - pad);

        let cx0, theta0, spinDir;
        if (dog.x >= r.x1 - pad) {
          cx0 = dog.x - rx; theta0 = 0; spinDir = 1;
        } else if (dog.x <= r.x0 + pad) {
          cx0 = dog.x + rx; theta0 = Math.PI; spinDir = -1;
        } else if (tx >= dog.x) {
          cx0 = dog.x + rx; theta0 = Math.PI; spinDir = -1;
        } else {
          cx0 = dog.x - rx; theta0 = 0; spinDir = 1;
        }
        cx0 = clamp(cx0, r.x0 + pad, r.x1 - pad);
        const cx1 = clamp(lerp(cx0, tx, 0.52), r.x0 + pad, r.x1 - pad);

        dog.inCircle = true;
        dog.circStartX = dog.x;
        dog.circCx0 = cx0;
        dog.circCx1 = cx1;
        dog.circRx = rx;
        dog.circRy = ry;
        dog.circTheta0 = theta0;
        dog.circSpin = spinDir;
        dog.circLaps = dog.greetMode === 'tier2' ? 1 : 2;
        dog.circY = 0;
        dog.circDepth = 0;
        dog.circBank = 0;
        dog.circBx = -Math.sin(theta0) * spinDir;
        dog.circBz = Math.cos(theta0) * spinDir;
        dog.circHeadAz = dog.yaw * 1.12;
        dog.circHeadAz0 = dog.circHeadAz;
        dog.circHeartDone = false;
        dog.circBarkDone = false;
        dog.pantT = Math.max(dog.pantT, 5.0);

        const dur = dog.greetMode === 'long' ? 2.32 : dog.greetMode === 'tier3' ? 2.58 : 1.62;
        set('greetCircle', dur);
      }

      function startGreetHop(count, straight) {
        const s = core.scale;
        const t = dog.greetTarget;
        if (t && t.src !== 'viewer' && Math.abs(t.x - dog.x) > 10 * s) {
          dog.dir = Math.sign(t.x - dog.x);
        }
        const total = Math.min(3, count + (dog.greetExtraHop ? 1 : 0));
        dog.greetExtraHop = false;
        dog.greetHopsLeft = total;
        dog.greetStraightHop = !!straight;
        const stepDx = straight ? 0 : dog.dir * (dog.greetMode === 'tier3' ? 10 : 22) * s;
        dog.hop = { x0: dog.x, dx: stepDx };
        const h = headW();
        puff('h', h.x + rnd(-6, 6) * s, h.y - 16 * s, 1.35);
        if (dog.greetMode === 'tier2') {
          puff('h', h.x + dog.dir * 12 * s, h.y - 24 * s, 1.5);
        }
        if (!dog.greetSaid && (dog.greetMode === 'tier1' || dog.greetMode === 'tier2' || dog.greetMode === 'fetchedHello')) {
          dog.greetSaid = true;
          if (t) {
            _talkTarget.x = t.x; _talkTarget.y = t.y; _talkTarget.src = t.src || 'cursor';
            dog.talkTarget = _talkTarget;
            dog.talkStart = dog.now;
          }
          core.say(dog.greetMode === 'fetchedHello' ? 'hello' : core.line());
        }
        set('greetHop', straight ? 0.36 : 0.38);
      }

      /* ---------- Behaviour 1: Follow cursor ---------- */
      function follow() {
        ensureOnScreen();
        resetAction();
        const r = dog.surf.rect() || FLOOR.rect();
        const cp = cursor.pos();
        const s = core.scale;
        const tx = cp ? cp.x : clamp(dog.x + dog.dir * 165 * s, r.x0 + 40, r.x1 - 40);
        const side = Math.sign(tx - dog.x) || dog.dir;
        const standX = clamp(tx - side * 48 * s, r.x0 + 18, r.x1 - 18);
        dog.dir = Math.sign(standX - dog.x) || side;
        dog.wx = standX;
        const dist = Math.abs(standX - dog.x);
        dog.spd = (dist > 190 * s ? 148 : 102) * s;
        dog.look = cp ? { x: cp.x, y: cp.y } : { x: tx, y: dog.y - 45 * s };
        dog.lookT = dog.now;
        if (dist < 18 * s) {
          dog.dir = side;
          set('followSit', rnd(3.5, 5.5));
        } else {
          set('followRun', 4.0);
        }
        return true;
      }

      /* ---------- Behaviour 2: Fetch ---------- */
      function pickThrowDir() {
        if (dog.x > innerWidth * 0.60) return -1;
        if (dog.x < innerWidth * 0.40) return 1;
        return dog.dir >= 0 ? 1 : -1;
      }
      function fetch(round = 0) {
        ensureOnScreen();
        resetAction();
        const r = dog.surf.rect() || FLOOR.rect();
        const cp = cursor.pos();
        const s = core.scale;
        dog.fetchRounds = round;
        dog.coolFetch = rnd(8, 13);
        const cx = cp ? clamp(cp.x, r.x0 + 20, r.x1 - 20) : clamp(dog.x + dog.dir * 42 * s, r.x0 + 40, r.x1 - 40);
        const cy = cp ? cp.y : dog.y - 24 * s;
        dog.fetchOrigin = { x: M.has ? clamp(M.x, r.x0 + 25, r.x1 - 25) : cx, y: M.has ? M.y : cy };
        const dist = Math.abs(cx - dog.x);
        const side = Math.sign(cx - dog.x) || dog.dir;
        if (dist > 54 * s) {
          dog.dir = side;
          dog.wx = clamp(cx - side * 34 * s, r.x0 + 16, r.x1 - 16);
          dog.spd = 135 * s;
          set('fetchApproach', 2.4);
        } else {
          dog.dir = pickThrowDir();
          dog.fetchDir = dog.dir;
          dog.fetchNudged = false;
          set('fetchNudge', 0.34);
        }
        return true;
      }

      /* ---------- Behaviour 3: Play bow ---------- */
      function playBow() {
        ensureOnScreen();
        resetAction();
        const cp = cursor.pos();
        if (cp) {
          dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
          dog.look = { x: cp.x, y: cp.y };
          dog.lookT = dog.now;
        }
        dog.coolBow = rnd(7, 12);
        dog.pantT = Math.max(dog.pantT, 2.2);
        set('playBow', rnd(1.1, 1.55));
        return true;
      }

      /* ---------- Behaviour 4: Belly rub (click / tap — NEVER swats!) ---------- */
      function bellyRub() {
        ensureOnScreen();
        const already = dog.state === 'bellyRub';
        if (!already) resetAction();
        dog.pantT = Math.max(dog.pantT, 3.2);
        dog.n.excitement = Math.min(1, dog.n.excitement + 0.25);
        dog.heartCD = 0.25;
        const h = headW();
        puff('h', h.x + rnd(-10, 10), dog.y - 26 * core.scale, 1.45);
        if (already) {
          dog.dur = Math.max(dog.dur, dog.st + 1.6);
        } else {
          set('bellyRub', rnd(2.8, 3.8));
        }
        return true;
      }

      /* ---------- Behaviour 5: Zoomies & Sploot ---------- */
      function startZoomRun() {
        const F = FLOOR.rect();
        dog.zoomLaps = 2;
        dog.zoomDir = dog.x > innerWidth * 0.5 ? -1 : 1;
        dog.zoomTarget = dog.zoomDir > 0 ? F.x1 - 70 : F.x0 + 70;
        dog.dir = dog.zoomDir;
        dog.n.bored = 0;
        dog.coolZoom = rnd(14, 22);
        dog.pantT = 7.5;
        set('zoomies', 5.2);
      }
      function zoomies() {
        ensureOnScreen();
        resetAction();
        if (!dog.surf.floor) {
          const F = FLOOR.rect();
          dog.surf = FLOOR;
          dog.x = clamp(dog.x, F.x0 + 55, F.x1 - 55);
          dog.y = dog.gy = F.y;
        }
        startZoomRun();
        return true;
      }
      function sploot() {
        ensureOnScreen();
        resetAction();
        dog.pantT = rnd(4.5, 6.8);
        dog.n.bored = 0;
        set('sploot', rnd(4.8, 7.2));
        return true;
      }

      /* ---------- Behaviour 6: Short-leg hopeful beg under a high heading ---------- */
      function findHighHeading() {
        const H = innerHeight, W = innerWidth, s = core.scale;
        let best = null, bestScore = 1e9;
        for (const el of document.querySelectorAll(HIGH_SEL)) {
          const sf = core.surf(el), r = sf.rect();
          if (!r || r.x1 - r.x0 < 70 || r.y < core.headerB + 40 || r.y > H - 150) continue;
          if (r.x1 < 50 || r.x0 > W - 50) continue;
          const up = dog.y - r.y;
          if (up < 120 * s) continue; /* reachable low things are hopped onto, not begged under */
          const cx = clamp(dog.x, r.x0 + 30, r.x1 - 30);
          const score = Math.abs(cx - dog.x) + (el.tagName === 'H1' || el.tagName === 'H2' ? 0 : 120);
          if (score < bestScore) { bestScore = score; best = { x: cx, y: r.y }; }
        }
        return best;
      }
      function beg() {
        ensureOnScreen();
        resetAction();
        const r = dog.surf.rect() || FLOOR.rect();
        const s = core.scale;
        const target = findHighHeading() || { x: clamp(dog.x + dog.dir * 28 * s, r.x0 + 50, r.x1 - 50), y: Math.max(core.headerB + 60, dog.y - 220 * s) };
        dog.begTarget = target;
        dog.begHops = 0;
        dog.coolBeg = rnd(11, 18);
        const standX = clamp(target.x, r.x0 + 30, r.x1 - 30);
        if (Math.abs(standX - dog.x) > 48 * s) {
          dog.dir = Math.sign(standX - dog.x) || dog.dir;
          dog.wx = standX;
          dog.spd = 104 * s;
          set('begApproach', 2.6);
        } else {
          dog.look = { x: target.x, y: target.y };
          dog.lookT = dog.now;
          set('begLook', 0.65);
        }
        return true;
      }

      /* ---------- Behaviour 7: Sleep (belly-up or curled on side) ---------- */
      function sleep(mode) {
        ensureOnScreen();
        resetAction();
        let chosen = mode;
        if (chosen !== 'belly' && chosen !== 'side') {
          chosen = dog.state === 'sleepBelly' ? 'side' : dog.state === 'sleep' ? 'belly' : dog.sleepPref;
          dog.sleepPref = chosen === 'belly' ? 'side' : 'belly';
        }
        dog.pantT = 0;
        set(chosen === 'belly' ? 'sleepBelly' : 'sleep', rnd(18, 32));
        return true;
      }

      /* ---------- Extra 1: Chase #megago taxi cursor, scrambling and barking ---------- */
      function chaseTaxi() {
        ensureOnScreen();
        resetAction();
        dog.barkCool = 0.08;
        dog.pantT = 4.0;
        set('chaseTaxi', rnd(3.2, 4.6));
        return true;
      }

      /* ---------- Extra 2: Curious head tilt (#essential words section) ---------- */
      function tilt() {
        ensureOnScreen();
        resetAction();
        dog.tiltDir = chance(0.5) ? 1 : -1;
        const cp = cursor.pos();
        if (cp) {
          dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
          dog.look = { x: cp.x, y: cp.y };
          dog.lookT = dog.now;
        }
        set('tilt', rnd(2.2, 3.2));
        return true;
      }

      /* ---------- Extra 3: Dramatic sigh & flop on fast scroll ---------- */
      function sigh() {
        ensureOnScreen();
        resetAction();
        dog.coolSigh = 5.5;
        dog.pantT = 0;
        const h = headW();
        puff('sigh', h.x + dog.f * 14 * core.scale, h.y - 6 * core.scale, 1.45);
        set('sigh', rnd(2.4, 3.4));
        return true;
      }

      /* ---------- Creative 1: Full-body corgi fluff shake ---------- */
      function shake() {
        ensureOnScreen();
        resetAction();
        dog.shakePhase = 0;
        dog.shakeAmt = 1;
        set('shake', 0.92);
        return true;
      }

      /* ---------- Creative 2: Happy corgi tippy-taps & spin ---------- */
      function tippyTaps() {
        ensureOnScreen();
        resetAction();
        dog.tapPhase = 0;
        dog.spinTurns = 0;
        dog.spinDir = dog.dir >= 0 ? 1 : -1;
        dog.pantT = Math.max(dog.pantT, 2.2);
        dog.coolTap = rnd(10, 16);
        set('tippyTaps', rnd(1.5, 2.0));
        return true;
      }

      /* ---------- Creative 3: bury the cursor like a bone, then dig it back out ---------- */
      const HOLE = 30; /* corgi units from the body centre to the hole in front of its front paws */
      /* ends the game: lets go of the cursor (held or buried) and lets the mound fade */
      function buryClear() {
        if (!dog.buryOn && !dog.buryOwn) return;
        if (carry.active) carry.drop();
        if (dog.buryOwn && cursor.stashed()) cursor.unstash();
        dog.buryOwn = false;
        dog.buryOn = false;
        dog.moundFade = true;
      }
      /* a calm floor moment with the cursor resting within reach (force: the debug call skips the rarity rules) */
      function buryCan(force) {
        const cp = cursor.pos();
        if (!cp || !cp.shown || cursor.busy() || carry.active) return false;
        if (isMessenger || greet.pending || !dog.surf.floor || dog.state === 'away') return false;
        if (force) return true;
        const S = core.scale, F = FLOOR.rect(), dy = cp.y - dog.y;
        return core.fine && dog.aliveT > 12 && dog.coolBury <= 0 && REST.has(dog.state) && !core.talking
          && dog.mIdle > 0.8 && F.x1 - F.x0 > 520 * S
          && dy > -230 * S && dy < 50 * S && Math.abs(cp.x - dog.x) < 560 * S;
      }
      function buryStart() {
        ensureOnScreen();
        resetAction();
        const S = core.scale, cp = cursor.pos();
        dog.coolBury = rnd(35, 80);
        dog.buryOn = true;
        dog.buryOwn = false;
        dog.moundFade = false;
        dog.moundAlpha = 1;
        dog.moundA = 0;
        dog.holeA = 0;
        dog.digPhase = 0;
        dog.spd = 150 * S;
        if (cp) dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
        dog.pantT = Math.max(dog.pantT, 1.6);
        set('buryGo', 3.4);
        return true;
      }
      /* a floor spot clearly away from the real mouse, inside the viewport, not too far to carry */
      function pickBurySpot() {
        const S = core.scale, F = FLOOR.rect();
        const lo = F.x0 + 70 * S, hi = Math.max(lo, F.x1 - 70 * S);
        const mx = M.has ? M.x : dog.x;
        let best = -1, bestScore = -1e9;
        for (let i = 0; i < 10; i++) {
          const x = rnd(lo, hi), fromMouse = Math.abs(x - mx), fromDog = Math.abs(x - dog.x);
          if (fromDog < 110 * S || fromDog > 400 * S) continue;
          const score = Math.min(fromMouse, 420 * S) - fromDog * 0.25;
          if (fromMouse > 230 * S && score > bestScore) { best = x; bestScore = score; }
        }
        if (best >= 0) return best;
        /* nothing ideal: the far side from the mouse, but within a short carry */
        const away = mx < (lo + hi) * 0.5 ? 1 : -1;
        return clamp(dog.x + away * rnd(160, 300) * S, lo, hi);
      }
      function buryWalkTo(x, spd, state, dur) {
        const S = core.scale, F = FLOOR.rect();
        dog.wx = clamp(x, F.x0 + 20, F.x1 - 20);
        dog.dir = Math.sign(dog.wx - dog.x) || dog.dir;
        dog.spd = spd * S;
        set(state, dur);
      }
      /* stand so the hole is right in front of the front paws, coming from the side the corgi is on */
      function buryStandX() {
        const side = Math.sign(dog.buryX - dog.x) || dog.dir;
        return dog.buryX - side * HOLE * core.scale;
      }
      function buryWander() {
        const S = core.scale, F = FLOOR.rect();
        const side = chance(0.5) ? 1 : -1;
        let tx = dog.buryX + side * rnd(55, 105) * S;
        if (tx < F.x0 + 30 || tx > F.x1 - 30) tx = dog.buryX - side * rnd(55, 105) * S;
        buryWalkTo(tx, 70, 'buryWander', 2.6);
      }
      /* the visitor tugged it out of the hole first: ears up, head tilt, "huh?" */
      function buryHuh() {
        dog.buryOwn = false;
        dog.vx = 0;
        dog.air = 0;
        dog.holeA = Math.max(dog.holeA, 0.75);
        dog.moundA = Math.min(dog.moundA, 0.5);
        dog.tiltDir = chance(0.5) ? 1 : -1;
        dog.dir = Math.sign(dog.buryX - dog.x) || dog.dir;
        dog.barkText = 'huh?';
        dog.barkT = 0.56;
        dog.barkCool = 1;
        set('buryHuh', 0.95);
      }
      /* pulled free out of its mouth on the way: a short surprised look, then it is a game */
      function buryStolen() {
        dog.vx = 0;
        dog.air = 0;
        const cp = cursor.pos(), mp = mouthW();
        if (cp) dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
        puff('!', mp.x, mp.y - 18 * core.scale, 0.6);
        dog.moundFade = true;
        set('buryStolen', 0.6);
      }
      function buryWiggle() {
        dog.vx = 0;
        const cp = cursor.pos();
        if (cp) dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
        dog.pantT = Math.max(dog.pantT, 2.4);
        set('buryWiggle', rnd(1.2, 1.6));
      }
      function soilFlick(hard) {
        const S = core.scale, fs = dog.f >= 0 ? 1 : -1;
        for (let i = 0; i < _soil.length; i++) {
          const p = _soil[i];
          if (p.on) continue;
          p.on = true; p.t = 0; p.life = rnd(0.55, 0.9); p.gy = dog.y;
          if (chance(0.75)) {
            /* thrown out backwards between the hind legs */
            p.x = dog.x - fs * rnd(14, 24) * S; p.y = dog.y - rnd(2, 6) * S;
            p.vx = -fs * rnd(70, 170) * S * (hard ? 1.25 : 1); p.vy = -rnd(90, 200) * S * (hard ? 1.3 : 1);
          } else {
            /* a crumb hopping out of the hole */
            p.x = dog.buryX + rnd(-4, 4) * S; p.y = dog.buryY - 2 * S;
            p.vx = rnd(-50, 50) * S; p.vy = -rnd(60, 140) * S * (hard ? 1.4 : 1);
          }
          p.sz = rnd(1.3, 2.6); p.c = chance(0.5) ? 1 : 0;
          return;
        }
      }
      function stepSoil(dt) {
        const g = 900 * core.scale;
        for (let i = 0; i < _soil.length; i++) {
          const p = _soil[i];
          if (!p.on) continue;
          p.t += dt;
          if (p.t > p.life) { p.on = false; continue; }
          p.vy += g * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y > p.gy) { p.y = p.gy; p.vy = 0; p.vx *= 0.5; }
        }
      }

      /* ---------- Creative 4: the pet picker, "pick me, not them" ---------- */
      /* debug pick() stands in for the picker: open, with the mouse on dog.pickSimHover */
      function pickOpen() { return dog.pickSim ? dog.now < dog.pickSimUntil : core.picker.open; }
      function pickHover() {
        const h = dog.pickSim ? dog.pickSimHover : core.picker.hover;
        return h && _pr[h] && _pr[h].ok ? h : null;
      }
      function pickCopy(q, r) {
        if (!r || !(r.width > 0)) { q.ok = false; return; }
        q.ok = true; q.l = r.left; q.t = r.top; q.r = r.right; q.b = r.bottom; q.cx = (r.left + r.right) * 0.5;
      }
      /* no real picker for the debug pick(): one laid out the way it sits at 1280x800 */
      function pickFake() {
        const W = innerWidth, H = innerHeight, bw = 72, gap = 8, n = PICK_IDS.length;
        const right = W - 32, rowL = right - 16 - (n * bw + (n - 1) * gap), top = H - 4 - 100;
        _panel.ok = true; _panel.l = rowL - 16; _panel.r = right; _panel.t = top - 34; _panel.b = H - 28; _panel.cx = (_panel.l + _panel.r) * 0.5;
        for (let i = 0; i < n; i++) {
          const q = _pr[PICK_IDS[i]];
          q.ok = true; q.l = rowL + i * (bw + gap); q.r = q.l + bw; q.t = top; q.b = top + 60; q.cx = (q.l + q.r) * 0.5;
        }
      }
      /* layout reads: only when asked to (force) or about every 200 ms */
      function pickMeasure(now, force) {
        if (!force && now < dog.pickMeasAt) return;
        dog.pickMeasAt = now + 200;
        const pr = core.picker.panelRect();
        if (pr && pr.width > 0) {
          pickCopy(_panel, pr);
          for (let i = 0; i < PICK_IDS.length; i++) pickCopy(_pr[PICK_IDS[i]], core.picker.rect(PICK_IDS[i]));
        } else if (dog.pickSim) {
          pickFake();
        } else {
          _panel.ok = false;
          for (let i = 0; i < PICK_IDS.length; i++) _pr[PICK_IDS[i]].ok = false;
        }
      }
      /* where it wants to be: up against its own button whatever button the mouse is on ("me, not that one"),
         or sitting under it waiting while the mouse is on no button; without a mouse (a phone) it always begs */
      function pickDesired() {
        if (dog.pickHov) return 'own';
        return M.has && core.fine ? 'wait' : 'own';
      }
      /* the mouse is on another pet's button right now (it stays leaning on its own and says "no, no") */
      function pickRival() { return !!dog.pickHov && dog.pickHov !== MINE; }
      /* all through the visit it watches the visitor's mouse (no mouse: its own button) */
      function pickLookAtMouse(cp, now) {
        if (cp) { _pickLook.x = cp.x; _pickLook.y = cp.y; }
        else { const q = _pr[MINE]; _pickLook.x = q.cx; _pickLook.y = q.t + 12; }
        dog.look = _pickLook;
        dog.lookT = now;
      }
      /* the mouse on a rival's button: a "no, no" head shake every ~1.8 s facing the mouse (animate), a "no, no"
         bark when it starts, and at most every ~4.5 s a twirl for attention, back up and a "woof woof!" */
      function pickRivalStep(dt, now) {
        if (!pickRival()) { dog.pickRivalT = 0; dog.pickWoofDue = false; return; }
        if (dog.pickRivalT === 0 && now - dog.pickNoAt > 4000) {
          dog.pickNoAt = now;
          dog.barkText = 'no, no';
          dog.barkT = 0.6;
        }
        dog.pickRivalT += dt;
        if (dog.pickWoofDue && dog.st > 0.4 && dog.air < 1) {
          dog.pickWoofDue = false;
          dog.pickNoAt = dog.pickWoofAt = now;
          dog.barkText = 'woof woof!';
          dog.barkT = 0.7;
          dog.pantT = Math.max(dog.pantT, 1.2);
        }
        if (dog.pickRivalT >= 1 && dog.st > 0.4 && dog.air < 1 && now - dog.pickTwirlAt > 4500) {
          dog.pickTwirlAt = now;
          dog.pickWoofDue = false;
          set('pickTwirl', 2);
        }
      }
      function pickTwirlOff() {
        dog.inCircle = false;
        dog.circY = 0;
        dog.circDepth = 0;
        dog.circBank = 0;
        dog.circSpd = 0;
      }
      /* round again: up against its own button, the "woof woof!" due once it is up (if the mouse still is on a rival) */
      function pickTwirlEnd() {
        pickTwirlOff();
        dog.x = dog.circCx0;
        dog.dir = Math.sign(_pr[MINE].cx - dog.x) || dog.circSpin || dog.dir;
        dog.f = dog.dir;
        const reach = begGeom();
        dog.pickGeomAt = 0;
        dog.pickRivalT = -0.7;
        dog.pickWoofDue = true;
        set(reach ? 'pickBeg' : 'pickBegHop', 99);
      }
      /* shape the stand-up pose for how high the paws must go: on its own button's lower edge if it reaches,
         else on the panel just under the button; false when even that is too high (it hops hopefully instead) */
      function begGeom() {
        const S = core.scale, F = FLOOR.rect(), q = _pr[MINE], R = POSE.rear;
        const onBtn = (F.y - (q.b - 8)) / S, under = (F.y - (q.b + 7)) / S;
        let up = REACH, ok = true;
        if (onBtn <= REACH) up = onBtn;
        else if (_panel.ok && _panel.b > q.b + 12 && under <= REACH) up = under;
        else ok = false;
        up = Math.max(up, 26);
        /* the spine keeps its length: the higher the paws, the steeper it stands, hips sinking onto the hocks;
           the front legs reach forward and up to the panel, the head held back above them so the paws show */
        const H = up - 8, k = clamp((H - 12.5) / 38, 0.05, 0.92), c = Math.sqrt(1 - k * k);
        R.hx = lerp(-19, -9, k); R.hy = -12.5;
        R.sx = R.hx + 38 * c; R.sy = -H;
        R.kx = R.sx + lerp(8, 1.5, k); R.ky = -H - 14.5;
        dog.pickUp = up;
        dog.pickPawX = R.sx + 15;
        return ok;
      }
      /* the floor spot under its own button to stand on, coming from dog.pickSide */
      function pickStandX(goal) {
        const S = core.scale, F = FLOOR.rect(), side = dog.pickSide || 1;
        let off = 18;
        if (goal === 'own') { begGeom(); off = dog.pickPawX; }
        return clamp(_pr[MINE].cx - side * off * S, F.x0 + 20, F.x1 - 20);
      }
      function pickAim(goal) {
        dog.pickGoal = goal;
        dog.pickSide = Math.sign(_pr[MINE].cx - dog.x) || dog.dir || 1;
      }
      function pickRunThen() {
        dog.spd = 260 * core.scale;
        dog.wx = pickStandX(dog.pickGoal);
        dog.dir = Math.sign(dog.wx - dog.x) || dog.dir;
      }
      /* head for a goal from wherever it is: along the floor, or down off a ledge first */
      function pickGo(goal) {
        pickAim(goal);
        dog.pickDeadline = dog.now + 4000;
        dog.pickGeomAt = 0;
        dog.vx = dog.state === 'pickRun' ? dog.vx : 0;
        if (!dog.surf.floor) {
          dropToFloor();
          dog.plan.push({ t: 'do', s: 'pickRun', d: 4, then: pickRunThen });
          return;
        }
        set('pickRun', 4);
        pickRunThen();
      }
      /* got there: hold the picker open and settle in */
      function pickSettle(at) {
        dog.pickAt = at;
        dog.pickDeadline = 0;
        if (!dog.pickHeld) { dog.pickHeld = true; core.picker.hold(true); }
      }
      function pickArrive() {
        dog.vx = 0;
        if (dog.pickGoal === 'own') pickBegStart();
        else pickWaitStart();
      }
      function pickBegStart() {
        const reach = begGeom();
        dog.vx = 0;
        dog.dir = Math.sign(_pr[MINE].cx - dog.x) || dog.pickSide || dog.dir;
        dog.pantT = Math.max(dog.pantT, 2.2);
        dog.pickRivalT = 0;
        dog.pickWoofDue = false;
        pickSettle('own');
        set(reach ? 'pickBeg' : 'pickBegHop', 99);
      }
      function pickWaitStart() {
        dog.vx = 0;
        dog.dir = Math.sign(_pr[MINE].cx - dog.x) || dog.pickSide || dog.dir;
        dog.pantT = Math.max(dog.pantT, 1.6);
        pickSettle('wait');
        set('pickWait', 99);
      }
      /* asked about each mouse click on a picker button: it never catches one; a click on its own gives a heart */
      function pickGuard(id) {
        if (dog.pickOn && !core.picker.leaving && id === MINE) {
          const h = headW();
          puff('h', h.x, h.y - 16 * core.scale, 1.3);
        }
        return false;
      }
      /* lets go of the picker (any interruption ends up here through resetAction) */
      function pickClear() {
        if (!dog.pickOn && !dog.pickHeld) return;
        dog.pickOn = false;
        dog.pickHeld = false;
        dog.pickWant = false;
        dog.pickDeadline = 0;
        core.picker.hold(false);
        core.picker.guard(null);
      }
      /* the visit is over (picker closed, mouse gone, gave up): back to normal */
      function pickEnd() {
        pickClear();
        dog.pickCool = 3.5;
        if (PICK_TRANSIT.has(dog.state)) { dog.plan = []; return; }
        if (PICK_EPISODE.has(dog.state)) {
          pickTwirlOff();
          dog.air = 0;
          if (!dog.surf.floor) dropToFloor(); else set('sit', rnd(1.4, 2.4));
        }
      }
      function pickCanCome(s, asleep, busy) {
        if (isMessenger || asleep || busy || carry.active || cursor.busy() || core.talking || greet.pending) return false;
        if (dog.pickCool > 0 || core.picker.leaving || s === 'away') return false;
        return dog.x > 10 && dog.x < innerWidth - 10 && onScreen(dog.surf);
      }
      function pickStart() {
        pickMeasure(dog.now, true);
        const own = _pr[MINE];
        if (!own.ok || own.t < core.headerB + 20 || own.b > innerHeight + 20 || own.r < 0 || own.l > innerWidth) {
          dog.pickWant = false;
          return false;
        }
        ensureOnScreen();
        resetAction();
        dog.pickOn = true;
        dog.pickWant = false;
        dog.pickHeld = false;
        dog.pickRivalT = 0;
        dog.pickTwirlAt = -1e9;
        dog.pickWoofDue = false;
        dog.pickRaw = dog.pickHov = pickHover();
        dog.pickRawT = 0;
        dog.pickOutT = 0;
        dog.pickIdleT = 0;
        dog.pickAt = null;
        core.picker.guard(pickGuard);
        const S = core.scale, h = headW();
        puff('!', h.x, h.y - 18 * S, 0.7);
        dog.pantT = Math.max(dog.pantT, 3);
        pickGo(pickDesired());
        return true;
      }
      /* each frame of a visit (before the state's own step): returns true when it changed course */
      function pickThink(dt, now, s) {
        if (dog.pickSim && now > dog.pickSimUntil) dog.pickSim = false;
        if (!pickOpen() || core.picker.leaving) { pickEnd(); return true; }
        pickMeasure(now, false);
        const own = _pr[MINE];
        if (!own.ok || own.t < core.headerB + 20 || own.b > innerHeight + 20) { pickEnd(); return true; }
        /* the mouse wandered off the panel: after ~2 s it gives up */
        if (!dog.pickSim && M.has && core.fine) {
          const P = _panel, pad = 26;
          const inside = P.ok && M.x > P.l - pad && M.x < P.r + pad && M.y > P.t - pad && M.y < P.b + pad;
          dog.pickOutT = inside ? 0 : dog.pickOutT + dt;
          if (dog.pickOutT > 2) { pickEnd(); return true; }
        }
        /* could not get there in time */
        if (dog.pickDeadline && now > dog.pickDeadline) { pickEnd(); return true; }
        /* the button under the mouse counts once it stays there ~0.35 s (no button: ~1.2 s), so it never jitters */
        const h = pickHover();
        if (h !== dog.pickRaw) { dog.pickRaw = h; dog.pickRawT = 0; } else dog.pickRawT += dt;
        if (h !== dog.pickHov && dog.pickRawT >= (h ? 0.35 : 1.2)) dog.pickHov = h;
        dog.pickIdleT = dog.pickHov ? 0 : dog.pickIdleT + dt;
        if (dog.pickIdleT > 14) { pickEnd(); return true; }
        if (PICK_SETTLED.has(s) && dog.st > 0.5 && dog.air < 1) {
          const want = pickDesired();
          if (want !== dog.pickAt) { pickGo(want); return true; }
        }
        return false;
      }
      /* each opening of the picker is one invitation to come over */
      function pickWatch() {
        const open = pickOpen();
        if (open && !dog.pickWasOpen) dog.pickWant = true;
        if (!open) dog.pickWant = false;
        dog.pickWasOpen = open;
      }

      /* another pet was chosen: head low, ears back, a sigh, a slow trot to the nearer side and one look back */
      function sadLeave(nextId) {
        const s = dog.state;
        if (s === 'away' || isMessenger || MSG_STATES.has(s) || dog.x < -40 || dog.x > innerWidth + 40) return 0;
        const S = core.scale, F = FLOOR.rect();
        pickMeasure(dog.now, true);
        /* out of a hop or off a low ledge it drops to the floor; on a high ledge it walks along it */
        if (!dog.surf.floor && (FLIGHT.has(s) || s === 'prejump' || F.y - dog.y < 170 * S)) {
          dog.surf = FLOOR;
          dog.gy = F.y;
        }
        const base = dog.surf.floor ? F.y : (dog.surf.rect() || F).y, yNow = dog.y;
        resetAction();
        dog.j = null;
        dog.hop = null;
        dog.air = Math.max(0, base - yNow);
        dog.pickFall = dog.air > 0.5;
        dog.vx = 0;
        dog.barkT = 0;
        const left = dog.x < innerWidth * 0.5;
        dog.pickSadDir = left ? -1 : 1;
        let dist;
        if (dog.surf.floor) dist = left ? dog.x + 90 * S : innerWidth - dog.x + 90 * S;
        else { const r = dog.surf.rect() || F; dist = Math.max(0, left ? dog.x - r.x0 - 6 : r.x1 - 6 - dog.x); }
        const dur = clamp(1.0 + dist / (120 * S), 1.6, 2.8);
        dog.pickSadSpd = clamp(dist / Math.max(0.6, dur - 0.85), 55 * S, 175 * S);
        dog.pickLookAt = 0.5 + (dur - 0.5) * 0.5;
        dog.pickLookBack = false;
        /* the look back goes to the chosen one's button (or the visitor's mouse) */
        const q = _pr[nextId], cp = cursor.pos();
        if (q && q.ok) { _sadLook.x = q.cx; _sadLook.y = q.t + 20; }
        else if (cp) { _sadLook.x = cp.x; _sadLook.y = cp.y; }
        else { _sadLook.x = dog.x - dog.pickSadDir * 200 * S; _sadLook.y = dog.y - 120 * S; }
        dog.look = null;
        dog.pantT = 0;
        const h = headW();
        puff('sigh', h.x + dog.f * 14 * S, h.y - 6 * S, 1.45);
        set('pickSad', dur);
        return dur;
      }
      function pickSadStep(dt, now) {
        const S = core.scale;
        if (dog.pickFall) {
          dog.pickVy += 1500 * S * dt;
          dog.air = Math.max(0, dog.air - dog.pickVy * dt);
          if (dog.air <= 0) { dog.pickFall = false; dog.pickVy = 0; }
        }
        dog.pickLookBack = dog.st > dog.pickLookAt && dog.st < dog.pickLookAt + 0.5;
        if (dog.pickLookBack) { dog.look = _sadLook; dog.lookT = now; } else dog.look = null;
        if (dog.st < 0.45) {
          dog.vx = damp(dog.vx, 0, 8, dt);
        } else {
          dog.dir = dog.pickSadDir;
          dog.vx = damp(dog.vx, dog.dir * (dog.pickLookBack ? dog.pickSadSpd * 0.3 : dog.pickSadSpd), 4.5, dt);
          dog.x += dog.vx * dt;
          if (!dog.surf.floor) { const r = dog.surf.rect(); if (r) dog.x = clamp(dog.x, r.x0, r.x1); }
        }
        /* only reached when nothing came to take its place (the debug sad()): out, and back in a moment */
        if (dog.st > dog.dur + 1.2) { dog.vx = 0; dog.air = 0; dog.pickFall = false; dog.surf = FLOOR; goAway(rnd(1, 2)); }
      }
      /* chosen again on its way out: a quick happy turnaround, zoomie bounces and a heart, then life as before */
      function cheer() {
        if (dog.state === 'away') return;
        const S = core.scale, air = dog.air, falling = dog.pickFall || air > 0.5, vy = dog.pickVy;
        resetAction();
        dog.air = air;
        dog.pickFall = falling;
        dog.pickVy = vy;
        dog.look = null;
        const r = dog.surf.rect() || FLOOR.rect();
        dog.dir = dog.x > (r.x0 + r.x1) * 0.5 ? -1 : 1;
        dog.vx = 0;
        dog.pickHeart = false;
        dog.pickBounce = 0;
        dog.barkText = barkWord();
        dog.barkT = 0.62;
        const h = headW();
        puff('h', h.x, h.y - 16 * S, 1.4);
        dog.pantT = Math.max(dog.pantT, 3.5);
        set('pickCheer', 1.5);
      }

      /* ---------- Letter-rain dodge: cringe -> fast scamper -> tilted sky look -> quick water-shake ---------- */
      function planRainEscape(away) {
        const s = core.scale;
        const F = FLOOR.rect();
        if (dog.surf.floor) {
          const mid = (F.x0 + F.x1) * 0.5;
          const lo = Math.min(F.x0 + 24, mid), hi = Math.max(F.x1 - 24, mid);
          let dir = away >= 0 ? 1 : -1;
          const roomDir = dir > 0 ? hi - dog.x : dog.x - lo;
          const roomOpp = dir > 0 ? dog.x - lo : hi - dog.x;
          if (roomDir < 105 * s && roomOpp > roomDir) dir = -dir;
          dog.rainAway = dir;
          dog.rainNeedHopDown = false;
          const dist = rnd(125, 190) * s;
          dog.wx = clamp(dog.x + dir * dist, lo, hi);
          return;
        }
        const r = dog.surf.rect();
        if (!r) {
          dog.rainAway = away >= 0 ? 1 : -1;
          dog.rainNeedHopDown = true;
          return;
        }
        const mid = (r.x0 + r.x1) * 0.5;
        const lo = Math.min(r.x0 + 16, mid), hi = Math.max(r.x1 - 16, mid);
        const dirA = away >= 0 ? 1 : -1;
        const roomA = dirA > 0 ? hi - dog.x : dog.x - lo;
        const roomB = dirA > 0 ? dog.x - lo : hi - dog.x;
        if (roomA >= 95 * s) {
          dog.rainAway = dirA;
          dog.rainNeedHopDown = false;
          const dist = rnd(125, 190) * s;
          dog.wx = clamp(dog.x + dirA * dist, lo, hi);
        } else if (roomB >= 110 * s) {
          dog.rainAway = -dirA;
          dog.rainNeedHopDown = false;
          const dist = rnd(125, 190) * s;
          dog.wx = clamp(dog.x - dirA * dist, lo, hi);
        } else {
          dog.rainAway = dirA;
          dog.rainNeedHopDown = true;
        }
      }

      function beginRainScamper() {
        const s = core.scale;
        if (dog.rainNeedHopDown) {
          dog.rainNeedHopDown = false;
          dog.dir = dog.rainAway || dog.dir;
          dropToFloor();
          if (dog.j && dog.j.s === FLOOR) {
            const F = FLOOR.rect();
            dog.j.x1 = clamp(dog.x + dog.rainAway * rnd(70, 100) * s, F.x0 + 24, F.x1 - 24);
          }
          dog.plan.push({
            t: 'do',
            s: 'rainLook',
            d: 0.65,
            then() {
              const sc = core.scale;
              dog.rainWary = Math.max(dog.rainWary, 3.2);
              if (Math.abs(dog.x - dog.rainX) < 115 * sc) {
                planRainEscape(dog.rainAway);
                if (!dog.rainNeedHopDown) {
                  dog.dir = Math.sign(dog.wx - dog.x) || dog.rainAway;
                  dog.spd = 275 * sc;
                  set('rainScamper', 1.4);
                  return;
                }
              }
              dog.tiltDir = dog.rainX >= dog.x ? 1 : -1;
            }
          });
          return;
        }
        dog.dir = Math.sign(dog.wx - dog.x) || dog.rainAway;
        dog.spd = 275 * s;
        set('rainScamper', 1.4);
      }

      function onRain(info) {
        const s = dog.state;
        const sc = core.scale;
        /* walking off sad: it only flinches, nothing else starts now */
        if (s === 'pickSad' || core.picker.leaving) {
          dog.rainFlinchOverlay = 0.3;
          return true;
        }
        if (s === 'away' || OFFSCREEN.has(s) || FLIGHT.has(s) || s === 'prejump' || s === 'playBounce' || s === 'begHop'
          || s === 'pickTwirl' || ((s === 'pickBegHop' || s === 'pickCheer') && dog.air > 1)
          || carry.active || s === 'fetchGrab' || s === 'fetchReturn') {
          return false;
        }
        /* messenger call, fetched entrance, friend greeting, or talking: light flinch only so the scene keeps working */
        if (MSG_STATES.has(s) || GREET_STATES.has(s) || core.talking) {
          dog.rainFlinchOverlay = 0.35;
          return true;
        }
        if (s === 'rainFlinch') {
          dog.rainWary = Math.max(dog.rainWary, 3.2);
          return true;
        }
        if (s === 'rainScamper') {
          dog.rainX = info.x;
          dog.rainWary = Math.max(dog.rainWary, 3.2);
          if (Math.abs(dog.wx - info.x) < 85 * sc) {
            planRainEscape(info.away);
            if (dog.rainNeedHopDown) {
              beginRainScamper();
            } else {
              dog.dir = Math.sign(dog.wx - dog.x) || dog.rainAway;
              dog.dur = Math.max(dog.dur, dog.st + 0.9);
            }
          }
          return true;
        }

        const wasAsleep = SLEEP.has(s);
        const alreadyWary = !wasAsleep && dog.rainWary > 0;

        resetAction();
        dog.rainX = info.x;
        dog.rainWary = 3.4;
        planRainEscape(info.away);

        if (alreadyWary) {
          /* still wary from a recent letter: skip the long flinch and scoot again right away */
          dog.rainFlinchOverlay = 0.12;
          beginRainScamper();
          return true;
        }

        if (wasAsleep) {
          dog.rainWakeStartle = true;
          pz.legs = Math.max(pz.legs, 0.55);
        }
        set('rainFlinch', wasAsleep ? 0.28 : 0.24);
        return true;
      }

      function rainHit(dx = 0) {
        const s = core.scale;
        const x = dog.x + dx;
        let away = dog.x >= x ? 1 : -1;
        const room = away > 0 ? innerWidth - dog.x : dog.x;
        if (room < 140 * s) away = -away;
        return onRain({ x, eta: 0.25, away, ch: 'A' });
      }

      function decide() {
        const n = dog.n;
        if (!onScreen(dog.surf)) return goAway(rnd(1, 2.2));
        /* the debug bury() asked while up on a ledge: it has climbed down, play now */
        if (dog.buryAsk) {
          dog.buryAsk = false;
          if (buryCan(true)) { buryStart(); return; }
        }
        if (core.talking && !MSG_STATES.has(dog.state)) {
          set('sit', 1.6);
          return;
        }
        if (greet.pending && !cursor.busy() && !carry.active) {
          const gt = greet.sight();
          if (gt) {
            if (isMessenger) { startMessenger(gt); return; }
            greet.done(); startGreeting(gt); return;
          }
        }
        if (core.scene() === 'words' && chance(0.45)) return tilt();
        if (n.bored > 0.62 && n.energy > 0.35 && dog.coolZoom <= 0) {
          if (dog.surf.floor) { startZoomRun(); return; }
          dropToFloor(); return;
        }
        const canBeg = dog.surf.floor && dog.coolBeg <= 0 && !!findHighHeading();
        const c = pickW([
          ['sit', 0.28 + n.energy * 0.18],
          ['sploot', 0.14 + (1 - n.energy) * 0.35],
          ['tilt', 0.14],
          ['move', 0.22 + n.bored * 1.2],
          ['beg', canBeg ? 0.26 : 0],
          ['tippyTaps', dog.coolTap <= 0 && n.energy > 0.45 ? 0.14 : 0],
          ['sleep', n.energy < 0.34 ? (1 - n.energy) * 1.6 : 0.04]
        ]);
        if (c === 'move' && trip(94)) return;
        if (c === 'sleep') { sleep(chance(0.55) ? 'belly' : 'side'); return; }
        if (c === 'sploot') { sploot(); return; }
        if (c === 'tilt') { tilt(); return; }
        if (c === 'beg') { beg(); return; }
        if (c === 'tippyTaps') { tippyTaps(); return; }
        if (chance(0.35)) dog.dir = -dog.dir;
        set('sit', rnd(2.8, 5.5));
      }

      /* ---------- the brain ---------- */
      function think(dt, now) {
        dog.now = now;
        const n = dog.n, s = dog.state, SCALE = core.scale;
        const asleep = SLEEP.has(s), busy = BUSY.has(s) || dog.pickOn;
        dog.st += dt;

        /* deterministic cooldowns & pointer idle tracker */
        dog.coolFetch = Math.max(0, dog.coolFetch - dt);
        dog.coolBow = Math.max(0, dog.coolBow - dt);
        dog.coolZoom = Math.max(0, dog.coolZoom - dt);
        dog.coolBeg = Math.max(0, dog.coolBeg - dt);
        dog.coolSigh = Math.max(0, dog.coolSigh - dt);
        dog.coolTap = Math.max(0, dog.coolTap - dt);
        dog.coolBury = Math.max(0, dog.coolBury - dt);
        dog.pickCool = Math.max(0, dog.pickCool - dt);
        dog.aliveT += dt;
        dog.pantT = Math.max(0, dog.pantT - dt);
        dog.barkT = Math.max(0, dog.barkT - dt);
        dog.barkCool = Math.max(0, dog.barkCool - dt);
        dog.rainWary = Math.max(0, dog.rainWary - dt);
        dog.rainFlinchOverlay = Math.max(0, dog.rainFlinchOverlay - dt);

        if (M.has) {
          const moved = Math.hypot(M.x - dog.mLastX, M.y - dog.mLastY);
          if (moved > 2.5) {
            dog.mIdle = 0;
            dog.mMovedT = 0.55;
            dog.mLastX = M.x; dog.mLastY = M.y;
          } else {
            dog.mIdle += dt;
            dog.mMovedT = Math.max(0, dog.mMovedT - dt);
          }
        } else {
          dog.mIdle += dt;
          dog.mMovedT = 0;
        }

        /* energy & boredom */
        const drain = SCRAMBLE.has(s) ? -0.024 : MOVE.has(s) ? -0.011 : -0.0032;
        n.energy = clamp(n.energy + dt * (asleep ? 0.048 : s === 'sploot' ? 0.018 : drain), 0, 1);
        if (REST.has(s) || asleep) n.bored = clamp(n.bored + dt * 0.022, 0, 1);

        /* any other state took over the bury game (rain, taxi, messenger, greeting, going away...): let go of the cursor */
        if ((dog.buryOn || dog.buryOwn) && !BURY.has(s)) buryClear();

        /* keep active cursor carry strictly under 6 s */
        if (carry.active) {
          const st = carry.update(now);
          if ((st === 'stolen' || st === 'timeout') && BURY.has(s)) {
            /* taken back on the way home after digging it out: that is fine, happy wiggle */
            if (s === 'buryBring') { buryWiggle(); return; }
            if (st === 'stolen') { buryStolen(); return; }
            buryClear();
            set('sit', rnd(1.8, 3.0));
            return;
          }
          if (st === 'stolen' || st === 'timeout') {
            dog.plan = [];
            dog.pantT = Math.max(dog.pantT, 2.4);
            set('sit', rnd(1.8, 3.0));
            return;
          }
          if (carry.elapsed(now) > 3.8 && s === 'fetchReturn') {
            carry.drop();
            dog.pantT = Math.max(dog.pantT, 3.0);
            set('fetchWait', rnd(2.2, 3.0));
            return;
          }
        }

        /* greeting safety & clean cancellation on cursor hold or surface loss */
        if (GREET_STATES.has(s)) {
          if (cursor.busy() || carry.active || !onScreen(dog.surf)) {
            cancelGreeting();
            greet.done();
            set('sit', rnd(1.8, 3.0));
            return;
          }
        }

        if (BURY.has(s)) {
          /* the game was ended elsewhere (e.g. switched off by the browser extension) */
          if (!dog.buryOn) { set('sit', rnd(1.6, 2.6)); return; }
          /* the visitor tugged the cursor out of its hole (or it came back on its own) before the corgi dug it out */
          if (dog.buryOwn && !cursor.stashed()) { buryHuh(); return; }
        }

        /* a twirl cut short by anything else must not leave the dog turning in 3D */
        if (dog.inCircle && s !== 'greetCircle' && s !== 'pickTwirl') pickTwirlOff();
        /* the sad goodbye: nothing else starts while it walks off */
        if (s === 'pickSad') { pickSadStep(dt, now); return; }
        /* at the pet picker: something else took over (rain, a click on it, a scroll flop, going away) lets go */
        if (dog.pickOn && !PICK_EPISODE.has(s) && !PICK_TRANSIT.has(s)) pickClear();
        if (PICK_EPISODE.has(s) && !dog.pickOn) {
          pickTwirlOff();
          dog.air = 0;
          if (!dog.surf.floor) dropToFloor(); else set('sit', rnd(1.4, 2.2));
          return;
        }
        if (dog.pickOn && pickThink(dt, now, s)) return;
        pickWatch();
        if (!dog.pickOn && dog.pickWant && pickCanCome(s, asleep, busy)) { pickStart(); return; }

        const h = headW(), cp = cursor.pos();
        const dm = cp ? Math.hypot(cp.x - h.x, cp.y - h.y) : 1e9;
        const scene = core.scene();
        const talkingToVisitor = core.talking && !MSG_STATES.has(s);

        /* look at the visitor while any non-messenger speech bubble is up */
        if (talkingToVisitor) {
          if (!dog.talkTarget) {
            dog.talkStart = now;
            if (dog.greetTarget) {
              _talkTarget.x = dog.greetTarget.x; _talkTarget.y = dog.greetTarget.y; _talkTarget.src = dog.greetTarget.src || 'cursor';
            } else if (cp) {
              _talkTarget.x = cp.x; _talkTarget.y = cp.y; _talkTarget.src = 'cursor';
            } else {
              _talkTarget.x = dog.x; _talkTarget.y = Math.max(core.headerB + 40, dog.y - 160 * SCALE); _talkTarget.src = 'viewer';
            }
            dog.talkTarget = _talkTarget;
          } else if (cp && (M.lastMove > dog.talkStart || dog.talkTarget.src === 'cursor')) {
            _talkTarget.x = cp.x; _talkTarget.y = cp.y; _talkTarget.src = 'cursor';
            dog.talkTarget = _talkTarget;
          }
          dog.look = dog.talkTarget;
          dog.lookT = now;
          if (dog.talkTarget.src !== 'viewer' && !asleep && !FLIGHT.has(s) && s !== 'prejump' && !dog.inCircle) {
            const turnThresh = s === 'bellyRub' ? 45 * SCALE : 12 * SCALE;
            if (Math.abs(dog.talkTarget.x - dog.x) > turnThresh) {
              dog.dir = Math.sign(dog.talkTarget.x - dog.x);
            }
          }
        } else {
          if (!core.talking && dog.talkTarget) {
            dog.talkTarget = null;
            dog.talkStart = 0;
          }
          /* eager eye & head tracking */
          if (!asleep && s !== 'sigh' && s !== 'shake' && !GREET_STATES.has(s) && !MSG_STATES.has(s) && !RAIN_STATES.has(s) && cp && (dm < 680 * SCALE || s === 'chaseTaxi' || s === 'fetchChase')) {
            dog.look = { x: cp.x, y: cp.y };
            dog.lookT = now;
          } else if (dog.look && s !== 'begLook' && s !== 'begHop' && !GREET_ACTIVE.has(s) && !MSG_STATES.has(s) && now - dog.lookT > 1500) {
            dog.look = null;
          }
        }

        /* fast scroll -> dramatic sigh & flop (also cancels an active greeting cleanly, never interrupts messenger or speech) */
        if (!asleep && s !== 'away' && s !== 'sigh' && !FLIGHT.has(s) && s !== 'prejump' && !carry.active
          && !MSG_STATES.has(s) && !RAIN_STATES.has(s) && !talkingToVisitor
          && core.scrollSpd > 1450 && dog.coolSigh <= 0) {
          if (GREET_STATES.has(s)) greet.done();
          sigh();
          return;
        }

        /* poll returning-visitor greeting or messenger sight once settled on a visible surface */
        if (greet.pending && !asleep && !busy && !FLIGHT.has(s) && s !== 'away' && !carry.active && !cursor.busy()) {
          const padX = Math.min(55, innerWidth * 0.15);
          const readyToCall = !isMessenger || (dog.x > padX && dog.x < innerWidth - padX);
          const gt = readyToCall ? greet.sight() : null;
          if (gt) {
            if (isMessenger) {
              startMessenger(gt);
              return;
            }
            greet.done();
            startGreeting(gt);
            return;
          }
        }

        /* long idle -> sleep (belly-up or curled) */
        if (!asleep && !busy && !carry.active && !talkingToVisitor && dog.mIdle > 20 && n.energy < 0.72 && chance(dt * 0.25)) {
          sleep(chance(0.55) ? 'belly' : 'side');
          return;
        }

        /* #megago taxi section -> chase the taxi cursor like a passing car */
        if (scene === 'taxi' && !asleep && !busy && !talkingToVisitor && cp && (dog.mMovedT > 0 || M.spd > 35) && dm < 620 * SCALE) {
          chaseTaxi();
          return;
        }

        /* #essential words section -> curious head tilt when cursor is nearby */
        if (scene === 'words' && !asleep && !busy && !talkingToVisitor && s !== 'tilt' && cp && dm < 460 * SCALE && chance(dt * 0.45)) {
          tilt();
          return;
        }

        /* organic cursor reactions when awake & not busy */
        if (!asleep && !busy && !carry.active && !talkingToVisitor && cp) {
          const r = dog.surf.rect();
          const dx = cp.x - dog.x, adx = Math.abs(dx), dy = cp.y - dog.y;
          const inReachY = dy > -220 * SCALE && dy < 70 * SCALE;

          /* now and then (rare): snatch the resting cursor and bury it like a bone */
          if (buryCan(false) && chance(dt * 0.08)) {
            buryStart();
            return;
          }

          /* slow approach or gentle hover nearby -> play bow! */
          if (dog.coolBow <= 0 && adx > 42 * SCALE && adx < 210 * SCALE && inReachY
            && ((M.spd > 15 && M.spd < 280) || (dog.mIdle > 0.6 && dog.mIdle < 2.2)) && chance(dt * 0.55)) {
            playBow();
            return;
          }

          /* cursor idling close -> invite fetch by nudging it! (never while messenger) */
          if (!isMessenger && dog.coolFetch <= 0 && !cursor.busy() && r && (r.x1 - r.x0 > 220 * SCALE) && adx < 175 * SCALE && inReachY
            && dog.mIdle > 1.3 && M.spd < 25 && n.energy > 0.28 && chance(dt * 0.55)) {
            fetch(0);
            return;
          }

          /* moving cursor -> eagerly follow! */
          if (r && (dog.mMovedT > 0 || M.spd > 45) && adx > 85 * SCALE && adx < 620 * SCALE && inReachY && s !== 'followRun') {
            follow();
            return;
          }
        }

        /* wake up eagerly if cursor moves right next to sleeping corgi */
        if (asleep && cp && dm < 110 * SCALE && M.spd > 420) {
          clearSleepZ();
          dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
          set('sit', rnd(1.8, 3.0));
          return;
        }

        if (now > dog.checkAt) { dog.checkAt = now + 350; watchSurface(); }
        if (chance(dt * (asleep ? 0.12 : 0.1))) dog.twitch = rnd(0.35, 0.8);

        /* ---------- state machine ---------- */
        switch (dog.state) {
          case 'away':
            if (dog.st > dog.dur) enter();
            break;

          case 'walk': {
            if (talkingToVisitor) { dog.vx = 0; set('sit', 1.6); break; }
            const d = dog.wx - dog.x;
            if (Math.abs(d) < 3) { dog.vx = 0; next(); break; }
            dog.dir = Math.sign(d);
            const ready = Math.max(0, dog.f * dog.dir) * clamp((pz.legs - 0.65) * 3.2, 0, 1) * clamp(1 - pz.sit * 3.2, 0, 1) * clamp(1 - pz.sploot * 3, 0, 1);
            dog.vx = damp(dog.vx, dog.dir * Math.min(dog.spd, Math.abs(d) * 3.4 + 14) * ready, 8.5, dt);
            dog.x += dog.vx * dt;
            if (Math.sign(dog.wx - dog.x) !== Math.sign(d)) dog.x = dog.wx;
            break;
          }

          case 'sit': case 'sploot': case 'tilt':
            if (dog.st > dog.dur && !talkingToVisitor) {
              if (dog.state === 'sploot' && chance(0.45)) shake();
              else next();
            }
            break;

          case 'followRun': {
            if (talkingToVisitor) { dog.vx = 0; set('sit', 1.6); break; }
            const r = dog.surf.rect() || FLOOR.rect();
            if (cp) {
              const side = Math.sign(cp.x - dog.x) || dog.dir;
              dog.wx = clamp(cp.x - side * 48 * SCALE, r.x0 + 18, r.x1 - 18);
              dog.spd = (Math.abs(dog.wx - dog.x) > 180 * SCALE ? 152 : 106) * SCALE;
            }
            const d = dog.wx - dog.x;
            if (Math.abs(d) < 8 * SCALE || dog.st > dog.dur) {
              dog.vx = 0;
              if (cp) dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
              dog.pantT = Math.max(dog.pantT, 2.0);
              set('followSit', rnd(3.2, 5.2));
              break;
            }
            dog.dir = Math.sign(d);
            const ready = Math.max(0, dog.f * dog.dir) * clamp(1 - pz.sit * 3, 0, 1);
            dog.vx = damp(dog.vx, dog.dir * Math.min(dog.spd, Math.abs(d) * 3.6 + 18) * ready, 9.5, dt);
            dog.x += dog.vx * dt;
            break;
          }

          case 'followSit': {
            dog.vx = 0;
            const r = dog.surf.rect() || FLOOR.rect();
            if (cp) {
              dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
              const dx = Math.abs(cp.x - dog.x);
              if (!talkingToVisitor && dx > 105 * SCALE && dx < 620 * SCALE && Math.abs(cp.y - dog.y) < 230 * SCALE && dog.st > 0.35) {
                dog.wx = clamp(cp.x - Math.sign(cp.x - dog.x) * 48 * SCALE, r.x0 + 18, r.x1 - 18);
                dog.spd = (dx > 200 * SCALE ? 150 : 108) * SCALE;
                set('followRun', 3.5);
                break;
              }
            }
            if (dog.st > dog.dur && !talkingToVisitor) {
              if (!isMessenger && cp && Math.abs(cp.x - dog.x) < 150 * SCALE && dog.coolFetch <= 0 && !cursor.busy() && chance(0.5)) {
                fetch(0);
              } else {
                decide();
              }
            }
            break;
          }

          /* --- Fetch loop --- */
          case 'fetchApproach': {
            const r = dog.surf.rect() || FLOOR.rect();
            const d = dog.wx - dog.x;
            if (Math.abs(d) < 8 * SCALE || dog.st > dog.dur) {
              dog.vx = 0;
              dog.dir = pickThrowDir();
              dog.fetchDir = dog.dir;
              dog.fetchNudged = false;
              set('fetchNudge', 0.34);
              break;
            }
            dog.dir = Math.sign(d);
            dog.vx = damp(dog.vx, dog.dir * dog.spd, 10, dt);
            dog.x = clamp(dog.x + dog.vx * dt, r.x0 + 10, r.x1 - 10);
            break;
          }

          case 'fetchNudge': {
            dog.vx = 0;
            if (!dog.fetchNudged && dog.st >= 0.14) {
              dog.fetchNudged = true;
              const td = dog.fetchDir || pickThrowDir();
              const vx = td * rnd(12.5, 15.5), vy = rnd(-2.8, -1.2);
              cursor.bat(vx, vy);
              /* virtual fallback ball so debug benches without play.js P.has still animate the full fetch arc */
              const mp = mouthW();
              dog.fetchBall = { x: mp.x + td * 8 * SCALE, y: mp.y, vx: vx * 60, vy: vy * 60 };
              puff('!', mp.x, mp.y - 18 * SCALE, 0.7);
            }
            if (dog.st > dog.dur) {
              dog.pantT = 6.5;
              set('fetchChase', 1.85);
            }
            break;
          }

          case 'fetchChase': {
            const r = dog.surf.rect() || FLOOR.rect();
            if (dog.fetchBall) {
              const fr = Math.exp(-4.0 * dt);
              dog.fetchBall.vx *= fr; dog.fetchBall.vy *= fr;
              dog.fetchBall.x = clamp(dog.fetchBall.x + dog.fetchBall.vx * dt, 24, innerWidth - 24);
              dog.fetchBall.y = clamp(dog.fetchBall.y + dog.fetchBall.vy * dt, 76, innerHeight - 24);
            }
            const realFlying = cursor.busy();
            const target = realFlying ? cursor.pos() : dog.fetchBall;
            if (!target) { set('fetchWait', 2.2); break; }
            const tx = clamp(target.x, r.x0 + 16, r.x1 - 16);
            const d = tx - dog.x;
            dog.dir = Math.sign(d) || dog.dir;
            dog.look = { x: target.x, y: target.y };
            dog.lookT = now;
            const rushSpd = 275 * SCALE;
            dog.vx = damp(dog.vx, dog.dir * rushSpd, 15, dt);
            dog.x = clamp(dog.x + dog.vx * dt, r.x0 + 14, r.x1 - 14);

            /* grab it in the mouth as soon as the corgi reaches it (well before play.js's 650ms rest expires) */
            const caught = dog.st > 0.22 && Math.abs(tx - dog.x) < 42 * SCALE;
            if (caught) {
              dog.vx = 0;
              dog.fetchBall = null;
              carry.start(mouthW, 4.6);
              set('fetchGrab', 0.16);
              break;
            }
            if (dog.st > dog.dur) {
              dog.vx = 0;
              dog.fetchBall = null;
              set('fetchWait', 2.0);
            }
            break;
          }

          case 'fetchGrab':
            dog.vx = 0;
            if (dog.st > dog.dur) {
              const r = dog.surf.rect() || FLOOR.rect();
              const rx = M.has ? clamp(M.x, r.x0 + 28, r.x1 - 28) : (dog.fetchOrigin ? dog.fetchOrigin.x : clamp(innerWidth * 0.45, r.x0 + 30, r.x1 - 30));
              const side = Math.sign(rx - dog.x) || dog.dir;
              dog.wx = clamp(rx - side * 38 * SCALE, r.x0 + 20, r.x1 - 20);
              dog.dir = Math.sign(dog.wx - dog.x) || side;
              dog.spd = 132 * SCALE;
              set('fetchReturn', 3.4);
            }
            break;

          case 'fetchReturn': {
            const r = dog.surf.rect() || FLOOR.rect();
            if (M.has) {
              const side = Math.sign(M.x - dog.x) || dog.dir;
              dog.wx = clamp(M.x - side * 38 * SCALE, r.x0 + 20, r.x1 - 20);
            }
            const d = dog.wx - dog.x;
            if (Math.abs(d) < 10 * SCALE || dog.st > dog.dur) {
              dog.vx = 0;
              carry.drop();
              if (M.has) dog.dir = Math.sign(M.x - dog.x) || dog.dir;
              dog.pantT = Math.max(dog.pantT, 3.6);
              const h = headW();
              puff('h', h.x, h.y - 16 * SCALE, 1.2);
              set('fetchWait', rnd(2.2, 3.0));
              break;
            }
            dog.dir = Math.sign(d);
            dog.vx = damp(dog.vx, dog.dir * Math.min(dog.spd, Math.abs(d) * 3.8 + 20), 10, dt);
            dog.x = clamp(dog.x + dog.vx * dt, r.x0 + 14, r.x1 - 14);
            break;
          }

          case 'fetchWait':
            dog.vx = 0;
            if (cp) dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
            if (dog.st > dog.dur) {
              /* after sitting panting & wiggling, nudge again to invite another throw! */
              if (dog.fetchRounds < 1 && (!cp || Math.abs(cp.x - dog.x) < 160 * SCALE)) {
                fetch(dog.fetchRounds + 1);
              } else {
                dog.fetchRounds = 0;
                set('sit', rnd(2.2, 4.0));
              }
            }
            break;

          /* --- Play bow & joyful little bounce --- */
          case 'playBow':
            dog.vx = 0;
            if (cp) dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
            if (dog.st > dog.dur) {
              dog.hop = { x0: dog.x, dx: dog.dir * 22 * SCALE };
              const mp = mouthW();
              dog.barkText = '!';
              dog.barkT = 0.45;
              puff('!', mp.x, mp.y - 18 * SCALE, 0.55);
              set('playBounce', 0.40);
            }
            break;

          case 'playBounce': {
            const u = Math.min(1, dog.st / dog.dur);
            const r = dog.surf.rect() || FLOOR.rect();
            if (dog.hop) dog.x = clamp(dog.hop.x0 + dog.hop.dx * ease(u), r.x0 + 16, r.x1 - 16);
            dog.air = Math.sin(Math.PI * u) * 16 * SCALE;
            if (u >= 1) {
              dog.air = 0;
              dog.hop = null;
              set('followSit', rnd(2.2, 3.6));
            }
            break;
          }

          /* --- Belly rub --- */
          case 'bellyRub':
            dog.vx = 0;
            dog.heartCD -= dt;
            if (dog.heartCD <= 0) {
              dog.heartCD = rnd(0.55, 0.9);
              puff('h', dog.x + rnd(-18, 18) * SCALE, dog.y - 26 * SCALE, 1.45);
            }
            if (dog.st > dog.dur && !talkingToVisitor) {
              if (chance(0.55)) shake();
              else set('sit', rnd(2.2, 3.8));
            }
            break;

          /* --- Zoomies (fast floor laps ending in a sploot) --- */
          case 'zoomies': {
            const F = FLOOR.rect();
            const d = dog.zoomTarget - dog.x;
            const zoomSpd = 290 * SCALE;
            dog.dir = Math.sign(d) || dog.zoomDir;
            dog.vx = damp(dog.vx, dog.dir * zoomSpd, 15, dt);
            dog.x = clamp(dog.x + dog.vx * dt, F.x0 + 24, F.x1 - 24);
            if (Math.abs(d) < 26 * SCALE) {
              dog.zoomLaps--;
              if (dog.zoomLaps <= 0) {
                dog.vx = 0;
                sploot();
                break;
              }
              dog.zoomDir = -dog.zoomDir;
              dog.zoomTarget = dog.zoomLaps === 1
                ? clamp(innerWidth * (dog.zoomDir > 0 ? 0.62 : 0.38), F.x0 + 80, F.x1 - 80)
                : (dog.zoomDir > 0 ? F.x1 - 58 : F.x0 + 58);
              dog.dir = dog.zoomDir;
            }
            if (dog.st > dog.dur) {
              dog.vx = 0;
              sploot();
            }
            break;
          }

          /* --- Begging under a high heading --- */
          case 'begApproach': {
            const r = dog.surf.rect() || FLOOR.rect();
            const d = dog.wx - dog.x;
            if (Math.abs(d) < 8 * SCALE || dog.st > dog.dur) {
              dog.vx = 0;
              if (dog.begTarget) {
                dog.look = { x: dog.begTarget.x, y: dog.begTarget.y };
                dog.lookT = now;
              }
              set('begLook', 0.55);
              break;
            }
            dog.dir = Math.sign(d);
            dog.vx = damp(dog.vx, dog.dir * dog.spd, 9, dt);
            dog.x = clamp(dog.x + dog.vx * dt, r.x0 + 16, r.x1 - 16);
            break;
          }

          case 'begLook':
            dog.vx = 0;
            if (dog.begTarget) {
              dog.look = { x: dog.begTarget.x, y: dog.begTarget.y };
              dog.lookT = now;
            }
            if (dog.st > dog.dur) {
              if (dog.begHops < 2) {
                dog.begHops++;
                set('begHop', 0.44);
              } else {
                tilt();
              }
            }
            break;

          case 'begHop': {
            const u = Math.min(1, dog.st / dog.dur);
            dog.air = Math.sin(Math.PI * u) * 20 * SCALE;
            if (dog.begTarget) {
              dog.look = { x: dog.begTarget.x, y: dog.begTarget.y };
              dog.lookT = now;
            }
            if (u >= 1) {
              dog.air = 0;
              set('begLook', 0.42);
            }
            break;
          }

          /* --- Sleep (curled or belly-up) --- */
          case 'sleep': case 'sleepBelly':
            dog.vx = 0;
            if (dog.st > dog.dur && n.energy > 0.72) {
              clearSleepZ();
              shake();
            }
            break;

          /* --- #megago Taxi chase --- */
          case 'chaseTaxi': {
            const r = dog.surf.rect() || FLOOR.rect();
            const targetX = cp ? clamp(cp.x, r.x0 + 24, r.x1 - 24) : clamp(dog.x + dog.dir * 180 * SCALE, r.x0 + 40, r.x1 - 40);
            const dx = targetX - dog.x;
            const stopDist = 52 * SCALE;
            if (Math.abs(dx) > stopDist) {
              dog.dir = Math.sign(dx);
              dog.vx = damp(dog.vx, dog.dir * 255 * SCALE, 14, dt);
              dog.x = clamp(dog.x + dog.vx * dt, r.x0 + 16, r.x1 - 16);
              dog.air = 0;
            } else {
              dog.vx = damp(dog.vx, 0, 14, dt);
              if (cp) dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
              /* excited little bounce while barking at the parked taxi */
              dog.air = Math.abs(Math.sin(dog.st * 11)) * 6 * SCALE;
            }
            if (dog.barkCool <= 0) {
              dog.barkCool = rnd(0.75, 1.15);
              dog.barkText = chance(0.65) ? barkWord() : '!';
              dog.barkT = 0.56;
            }
            if (dog.st > dog.dur && (scene !== 'taxi' || dog.mIdle > 1.8)) {
              dog.air = 0;
              dog.vx = 0;
              dog.pantT = 3.0;
              set('sit', rnd(2.2, 3.6));
            }
            break;
          }

          /* --- Dramatic sigh & flop --- */
          case 'sigh':
            dog.vx = 0;
            if (dog.st > dog.dur) set('sit', rnd(2.0, 3.5));
            break;

          /* --- Creative 1: Full-body corgi fluff shake --- */
          case 'shake':
            dog.vx = 0;
            dog.shakePhase += dt * 38;
            dog.shakeAmt = Math.sin(Math.PI * clamp(dog.st / dog.dur, 0, 1));
            if (dog.st > dog.dur) {
              dog.shakeAmt = 0;
              set('sit', rnd(2.0, 3.5));
            }
            break;

          /* --- Creative 2: Happy tippy-taps & 360 spin --- */
          case 'tippyTaps': {
            dog.vx = 0;
            dog.tapPhase += dt * 24;
            const u = dog.st / dog.dur;
            if (u > 0.25 && u < 0.72) {
              const su = (u - 0.25) / 0.47;
              dog.dir = su < 0.5 ? -dog.spinDir : dog.spinDir;
            }
            dog.air = Math.abs(Math.sin(dog.tapPhase * 0.5)) * 4.5 * SCALE;
            if (dog.st > dog.dur) {
              dog.air = 0;
              dog.dir = dog.spinDir;
              set('sit', rnd(2.2, 3.8));
            }
            break;
          }

          /* --- Creative 3: bury the cursor --- */
          case 'buryGo': {
            /* trot up to the resting cursor, mouth first */
            const F = FLOOR.rect();
            /* the cursor went up out of reach (or away): it gives up rather than pull it down from afar */
            if (!cp || cursor.busy() || cp.y < dog.y - 230 * SCALE || cp.y > dog.y + 60 * SCALE) { buryClear(); set('sit', rnd(1.6, 2.6)); break; }
            const tx = clamp(cp.x, F.x0 + 20, F.x1 - 20);
            const side = Math.sign(tx - dog.x) || dog.dir;
            const standX = clamp(tx - side * 45 * SCALE, F.x0 + 16, F.x1 - 16);
            const d = standX - dog.x;
            if (Math.abs(d) < 8 * SCALE) {
              dog.vx = 0;
              dog.dir = side;
              /* standing at a floor edge it may still be too far from a cursor out past the edge */
              if (Math.abs(cp.x - dog.x) > 120 * SCALE) { buryClear(); set('sit', rnd(1.6, 2.6)); break; }
              carry.start(mouthW, 6, 140);
              /* the cursor would not come (a hold lock, or no site cursor): no game after all */
              if (!cursor.busy()) { buryClear(); set('sit', rnd(1.6, 2.6)); break; }
              const mp = mouthW();
              puff('!', mp.x, mp.y - 18 * SCALE, 0.6);
              set('buryGrab', 0.24);
              break;
            }
            if (dog.st > dog.dur) { buryClear(); set('sit', rnd(1.6, 2.6)); break; }
            dog.dir = Math.sign(d);
            dog.vx = damp(dog.vx, dog.dir * Math.min(dog.spd, Math.abs(d) * 3.6 + 24), 10, dt);
            dog.x = clamp(dog.x + dog.vx * dt, F.x0 + 14, F.x1 - 14);
            break;
          }

          case 'buryGrab': {
            /* a little pounce as the jaws close, then off to a good spot */
            dog.vx = 0;
            dog.air = Math.sin(Math.PI * clamp(dog.st / dog.dur, 0, 1)) * 7 * SCALE;
            if (dog.st > dog.dur) {
              dog.air = 0;
              dog.buryX = pickBurySpot();
              dog.buryY = FLOOR.rect().y;
              buryWalkTo(buryStandX(), 150, 'buryCarry', 3.2);
            }
            break;
          }

          case 'buryCarry': {
            const F = FLOOR.rect();
            const d = dog.wx - dog.x;
            _buryLook.x = dog.buryX; _buryLook.y = dog.buryY;
            dog.look = _buryLook;
            dog.lookT = now;
            if (Math.abs(d) < 8 * SCALE || dog.st > dog.dur || carry.elapsed(now) > 3.5) {
              dog.vx = 0;
              /* ran out of time on the way: this spot will do */
              if (Math.abs(d) >= 8 * SCALE) dog.buryX = clamp(dog.x + dog.dir * HOLE * SCALE, F.x0 + 30, F.x1 - 30);
              dog.dir = Math.sign(dog.buryX - dog.x) || dog.dir;
              dog.digPhase = 0;
              set('buryDig', rnd(1.1, 1.4));
              break;
            }
            /* the visitor pulling back slows it down */
            const pull = 1 - 0.55 * clamp(dog.tugA, 0, 1);
            dog.dir = Math.sign(d);
            dog.vx = damp(dog.vx, dog.dir * Math.min(dog.spd * pull, Math.abs(d) * 3.8 + 20), 10, dt);
            dog.x = clamp(dog.x + dog.vx * dt, F.x0 + 14, F.x1 - 14);
            break;
          }

          case 'buryDig':
            /* fast front-paw scrabble, soil flying out behind; once there is a hole, in it goes */
            dog.vx = 0;
            dog.digPhase += dt * (30 + 18 * clamp(dog.tugA, 0, 1));
            dog.holeA = Math.min(1, dog.holeA + dt / Math.max(0.3, dog.dur));
            _buryLook.x = dog.buryX; _buryLook.y = dog.buryY;
            dog.look = _buryLook;
            dog.lookT = now;
            if (dog.st > dog.dur || carry.elapsed(now) > 5.0) {
              carry.drop();
              cursor.bury(dog.buryX, dog.buryY);
              dog.buryOwn = true;
              dog.buryBackAt = now + rnd(4, 9) * 1000;
              set('buryCover', 0.95);
            }
            break;

          case 'buryCover':
            /* nose the dirt back over it */
            dog.vx = 0;
            dog.holeA = Math.max(0, dog.holeA - dt * 1.6);
            dog.moundA = Math.min(1, dog.moundA + dt * 1.4);
            _buryLook.x = dog.buryX; _buryLook.y = dog.buryY;
            dog.look = _buryLook;
            dog.lookT = now;
            if (dog.st > dog.dur) {
              dog.holeA = 0;
              dog.moundA = 1;
              set('burySniff', 0.8);
            }
            break;

          case 'burySniff':
            dog.vx = 0;
            _buryLook.x = dog.buryX; _buryLook.y = dog.buryY;
            dog.look = _buryLook;
            dog.lookT = now;
            if (dog.st > dog.dur) {
              dog.tapPhase = 0;
              dog.pantT = Math.max(dog.pantT, 2.4);
              set('buryProud', rnd(1.0, 1.3));
            }
            break;

          case 'buryProud':
            /* very pleased with itself: proud tippy-taps */
            dog.vx = 0;
            dog.tapPhase += dt * 24;
            dog.air = Math.abs(Math.sin(dog.tapPhase * 0.5)) * 3.5 * SCALE;
            if (dog.st > dog.dur) {
              dog.air = 0;
              buryWander();
            }
            break;

          case 'buryWander': {
            const F = FLOOR.rect();
            if (now >= dog.buryBackAt) { buryWalkTo(buryStandX(), 125, 'buryReturn', 2.6); break; }
            const d = dog.wx - dog.x;
            if (Math.abs(d) < 4 * SCALE || dog.st > dog.dur) {
              dog.vx = 0;
              dog.dir = Math.sign(dog.buryX - dog.x) || dog.dir;
              set('buryWait', rnd(1.4, 2.6));
              break;
            }
            dog.dir = Math.sign(d);
            dog.vx = damp(dog.vx, dog.dir * Math.min(dog.spd, Math.abs(d) * 3.4 + 14), 8.5, dt);
            dog.x = clamp(dog.x + dog.vx * dt, F.x0 + 14, F.x1 - 14);
            break;
          }

          case 'buryWait':
            /* calm idle near the mound (glancing at it), no other cursor games meanwhile */
            dog.vx = 0;
            if (now >= dog.buryBackAt) { buryWalkTo(buryStandX(), 125, 'buryReturn', 2.6); break; }
            if (dog.st > dog.dur) {
              if (chance(0.4)) buryWander();
              else set('buryWait', rnd(1.2, 2.2));
            }
            break;

          case 'buryReturn': {
            const F = FLOOR.rect();
            const d = dog.wx - dog.x;
            if (Math.abs(d) < 6 * SCALE || dog.st > dog.dur) {
              dog.vx = 0;
              dog.dir = Math.sign(dog.buryX - dog.x) || dog.dir;
              dog.digPhase = 0;
              dog.pantT = Math.max(dog.pantT, 2.0);
              set('buryDigOut', rnd(0.9, 1.2));
              break;
            }
            dog.dir = Math.sign(d);
            dog.vx = damp(dog.vx, dog.dir * Math.min(dog.spd, Math.abs(d) * 3.6 + 18), 10, dt);
            dog.x = clamp(dog.x + dog.vx * dt, F.x0 + 14, F.x1 - 14);
            break;
          }

          case 'buryDigOut':
            /* dig it back out, soil flying */
            dog.vx = 0;
            dog.digPhase += dt * 38;
            dog.holeA = Math.min(1, dog.holeA + dt * 1.4);
            dog.moundA = Math.max(0.35, dog.moundA - dt * 0.9);
            _buryLook.x = dog.buryX; _buryLook.y = dog.buryY;
            dog.look = _buryLook;
            dog.lookT = now;
            if (dog.st > dog.dur) {
              cursor.unstash();
              dog.buryOwn = false;
              dog.moundFade = true;
              /* sometimes it picks it up again (lightly) and brings it back to the visitor */
              if (core.fine && M.has && chance(0.65)) {
                carry.start(mouthW, 3.6, 24);
                const r = FLOOR.rect(), side = Math.sign(M.x - dog.x) || dog.dir;
                buryWalkTo(clamp(M.x - side * 38 * SCALE, r.x0 + 20, r.x1 - 20), 132, 'buryBring', 3.0);
              } else {
                buryWiggle();
              }
            }
            break;

          case 'buryBring': {
            const F = FLOOR.rect();
            if (M.has) {
              const side = Math.sign(M.x - dog.x) || dog.dir;
              dog.wx = clamp(M.x - side * 38 * SCALE, F.x0 + 20, F.x1 - 20);
            }
            const d = dog.wx - dog.x;
            if (Math.abs(d) < 10 * SCALE || dog.st > dog.dur || carry.elapsed(now) > 3.2) {
              dog.vx = 0;
              carry.drop();
              const hh = headW();
              puff('h', hh.x, hh.y - 16 * SCALE, 1.2);
              buryWiggle();
              break;
            }
            dog.dir = Math.sign(d);
            dog.vx = damp(dog.vx, dog.dir * Math.min(dog.spd, Math.abs(d) * 3.8 + 20), 10, dt);
            dog.x = clamp(dog.x + dog.vx * dt, F.x0 + 14, F.x1 - 14);
            break;
          }

          case 'buryWiggle':
            /* happy rump wiggle at the visitor */
            dog.vx = 0;
            if (cp) dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
            if (dog.st > dog.dur) {
              buryClear();
              set('sit', rnd(2.0, 3.4));
            }
            break;

          case 'buryHuh':
            /* ears up, head tilt at the spot where it was */
            dog.vx = 0;
            _buryLook.x = dog.buryX; _buryLook.y = dog.buryY;
            dog.look = _buryLook;
            dog.lookT = now;
            if (dog.st > dog.dur) {
              const standX = buryStandX();
              if (Math.abs(standX - dog.x) > 14 * SCALE) buryWalkTo(standX, 95, 'buryHuhGo', 2.4);
              else set('buryHuhSniff', 1.1);
            }
            break;

          case 'buryHuhGo': {
            const F = FLOOR.rect();
            const d = dog.wx - dog.x;
            if (Math.abs(d) < 6 * SCALE || dog.st > dog.dur) {
              dog.vx = 0;
              dog.dir = Math.sign(dog.buryX - dog.x) || dog.dir;
              set('buryHuhSniff', 1.1);
              break;
            }
            dog.dir = Math.sign(d);
            dog.vx = damp(dog.vx, dog.dir * Math.min(dog.spd, Math.abs(d) * 3.6 + 18), 10, dt);
            dog.x = clamp(dog.x + dog.vx * dt, F.x0 + 14, F.x1 - 14);
            break;
          }

          case 'buryHuhSniff':
            /* sniffs the empty hole... then decides it was a game all along */
            dog.vx = 0;
            dog.holeA = Math.max(0.5, dog.holeA - dt * 0.3);
            _buryLook.x = dog.buryX; _buryLook.y = dog.buryY;
            dog.look = _buryLook;
            dog.lookT = now;
            if (dog.st > dog.dur) playBow();
            break;

          case 'buryStolen':
            dog.vx = 0;
            if (cp) dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
            if (dog.st > dog.dur) playBow();
            break;

          /* --- Creative 4: the pet picker --- */
          case 'pickRun': {
            /* eager scramble over to under its own button, eyes on the visitor's mouse */
            if (dog.air > 0) dog.air = Math.max(0, dog.air - 380 * SCALE * dt);
            const want = pickDesired();
            if (want !== dog.pickGoal || now > dog.pickGeomAt) {
              if (want !== dog.pickGoal) pickAim(want);
              dog.pickGeomAt = now + 200;
              dog.wx = pickStandX(dog.pickGoal);
            }
            pickLookAtMouse(cp, now);
            const d = dog.wx - dog.x;
            if (Math.abs(d) < 6 * SCALE) { pickArrive(); break; }
            dog.dir = Math.sign(d);
            const ready = Math.max(0, dog.f * dog.dir) * clamp(1 - pz.sit * 3, 0, 1) * clamp(1 - pz.sploot * 3, 0, 1);
            dog.vx = damp(dog.vx, dog.dir * Math.min(dog.spd, Math.abs(d) * 4 + 30 * SCALE) * ready, 10, dt);
            dog.x = clamp(dog.x + dog.vx * dt, 32, innerWidth - 32);
            if (Math.sign(dog.wx - dog.x) !== Math.sign(d)) dog.x = dog.wx;
            break;
          }

          case 'pickWait':
            /* sitting under its button, wiggling, eyes on the visitor's mouse */
            dog.vx = 0;
            pickLookAtMouse(cp, now);
            break;

          case 'pickBeg': {
            /* up with its front paws on its own button: the panel may still be settling, so the reach follows it */
            dog.vx = 0;
            if (now > dog.pickGeomAt) { dog.pickGeomAt = now + 200; begGeom(); }
            pickLookAtMouse(cp, now);
            pickRivalStep(dt, now);
            /* the "woof woof!" after a twirl comes with a little bounce */
            const bt = (now - dog.pickWoofAt) / 1000;
            dog.air = bt >= 0 && bt < 0.26 ? Math.sin(Math.PI * bt / 0.26) * 6 * SCALE : 0;
            break;
          }

          case 'pickBegHop': {
            /* too high for its short legs: two hopeful hops, then a look up and a nod (or a "no" shake) */
            dog.vx = 0;
            const c = dog.st % 2.0;
            dog.air = c < 0.44 ? Math.sin(Math.PI * c / 0.44) * 20 * SCALE
              : (c > 0.6 && c < 1.04) ? Math.sin(Math.PI * (c - 0.6) / 0.44) * 20 * SCALE : 0;
            pickLookAtMouse(cp, now);
            pickRivalStep(dt, now);
            break;
          }

          case 'pickTwirl': {
            /* down off the button, one quick twirl on the spot for attention, then back up against its own button */
            dog.vx = 0;
            dog.air = 0;
            if (!dog.inCircle) {
              pickLookAtMouse(cp, now);
              if (dog.st >= 0.16) {
                const sp = dog.dir || 1;
                dog.inCircle = true;
                dog.circCx0 = dog.circCx1 = dog.x;
                dog.circStartX = dog.x;
                dog.circSpin = sp;
                dog.circHeadAz = dog.circHeadAz0 = dog.yaw * 1.12;
                dog.pickTwirlT = 0;
              }
              break;
            }
            dog.pickTwirlT += dt;
            const u = clamp(dog.pickTwirlT / 0.62, 0, 1), env = Math.sin(Math.PI * u);
            const theta = -Math.PI / 2 + dog.circSpin * ease(u) * TAU;
            dog.x = dog.circCx0 + 10 * SCALE * Math.cos(theta);
            dog.circDepth = Math.sin(theta) * env;
            dog.circY = 3 * SCALE * dog.circDepth;
            dog.circBx = -Math.sin(theta) * dog.circSpin;
            dog.circBz = Math.cos(theta) * dog.circSpin;
            dog.f = dog.circBx;
            if (Math.abs(dog.circBx) > 0.12) dog.dir = Math.sign(dog.circBx);
            dog.circSpd = 10 * SCALE * (TAU / 0.62) * lerp(1, 6 * u * (1 - u), 0.3);
            dog.circBank = damp(dog.circBank, -Math.cos(theta) * 0.14 * env, 14, dt);
            if (u >= 1) pickTwirlEnd();
            break;
          }

          case 'pickCheer': {
            if (dog.pickFall) {
              dog.pickVy += 1500 * SCALE * dt;
              dog.air = Math.max(0, dog.air - dog.pickVy * dt);
              if (dog.air <= 0) { dog.pickFall = false; dog.pickVy = 0; }
            } else {
              /* five quick happy bounces, the last one landing flat */
              dog.pickBounce = Math.min(1.35, dog.pickBounce + dt);
              dog.air = Math.abs(Math.sin(dog.pickBounce * Math.PI / 0.27)) * 11 * SCALE;
            }
            const spd = dog.st < 1.05 ? 210 * SCALE : 0;
            dog.vx = damp(dog.vx, dog.dir * spd, 9, dt);
            dog.x += dog.vx * dt;
            /* coming back in from past the edge it is not pulled in; once in, it stays in */
            const r = dog.surf.floor ? null : dog.surf.rect();
            const lo = r ? r.x0 + 16 : 34, hi = r ? r.x1 - 16 : innerWidth - 34;
            if (r || (dog.x > lo && dog.x < hi)) dog.x = clamp(dog.x, lo, hi);
            if (!dog.pickHeart && dog.st > 0.75) {
              dog.pickHeart = true;
              const hh = headW();
              puff('h', hh.x + rnd(-6, 6) * SCALE, hh.y - 16 * SCALE, 1.35);
            }
            if (dog.st > dog.dur) {
              dog.air = 0;
              dog.vx = 0;
              dog.pickFall = false;
              if (cp) dog.dir = Math.sign(cp.x - dog.x) || dog.dir;
              dog.pantT = Math.max(dog.pantT, 3);
              set('sit', rnd(2.0, 3.2));
            }
            break;
          }

          /* --- Returning-visitor greeting states --- */
          case 'greetRunIn': {
            const d = dog.wx - dog.x;
            if (Math.abs(d) < 12 * SCALE || dog.st > dog.dur) {
              const residual = dog.vx;
              dog.vx = 0;
              const gt = greet.pending ? greet.sight() : null;
              if (gt) {
                dog.vx = residual;
                greet.done();
                startGreeting(gt);
              } else {
                dog.skidVx = residual * 0.45;
                set('greetWait', 2.5);
              }
              break;
            }
            dog.dir = Math.sign(d);
            dog.vx = damp(dog.vx, dog.dir * Math.min(dog.spd, Math.abs(d) * 4.2 + 45), 11, dt);
            dog.x += dog.vx * dt;
            if (Math.sign(dog.wx - dog.x) !== Math.sign(d)) dog.x = dog.wx;
            break;
          }

          case 'greetWait': {
            dog.vx = 0;
            const r = dog.surf.rect() || FLOOR.rect();
            if (Math.abs(dog.skidVx) > 2) {
              dog.x = clamp(dog.x + dog.skidVx * dt, r.x0 + 20, r.x1 - 20);
              dog.skidVx *= Math.exp(-9 * dt);
            } else {
              dog.skidVx = 0;
            }
            if (greet.pending) {
              const gt = greet.sight();
              if (gt) {
                greet.done();
                startGreeting(gt);
                break;
              }
            } else {
              decide();
              break;
            }
            if (dog.st > dog.dur) decide();
            break;
          }

          case 'greetNotice': {
            dog.vx = 0;
            const r = dog.surf.rect() || FLOOR.rect();
            if (Math.abs(dog.skidVx) > 2) {
              dog.x = clamp(dog.x + dog.skidVx * dt, r.x0 + 22, r.x1 - 22);
              dog.skidVx *= Math.exp((dog.greetMode === 'long' ? -5.8 : -8.5) * dt);
            } else {
              dog.skidVx = 0;
            }
            const t = dog.greetTarget;
            if (t) {
              dog.look = { x: t.x, y: t.y };
              dog.lookT = now;
              if (t.src !== 'viewer' && dog.st > dog.dur * 0.55 && Math.abs(t.x - dog.x) > 14 * SCALE) {
                dog.dir = Math.sign(t.x - dog.x);
              }
            }
            if (dog.st > dog.dur) {
              dog.skidVx = 0;
              if (dog.greetMode === 'fetchedHello') {
                startGreetHop(1, false);
              } else if (dog.greetMode === 'tier1') {
                dog.tapPhase = 0;
                set('greetTippy', 0.65);
              } else {
                startGreetCircle();
              }
            }
            break;
          }

          case 'greetTippy': {
            dog.vx = 0;
            dog.tapPhase += dt * 26;
            dog.air = Math.abs(Math.sin(dog.tapPhase * 0.5)) * 4.2 * SCALE;
            const t = dog.greetTarget;
            if (t) {
              dog.look = { x: t.x, y: t.y };
              dog.lookT = now;
              if (t.src !== 'viewer' && Math.abs(t.x - dog.x) > 14 * SCALE) dog.dir = Math.sign(t.x - dog.x);
            }
            if (dog.st > dog.dur) {
              dog.air = 0;
              set('greetBow', 0.45);
            }
            break;
          }

          case 'greetCircle': {
            const r = dog.surf.rect() || FLOOR.rect();
            const u = clamp(dog.st / dog.dur, 0, 1);
            const angU = lerp(u, ease(u), 0.16);
            const theta = dog.circTheta0 + dog.circSpin * angU * dog.circLaps * TAU;
            const cxNow = lerp(dog.circCx0, dog.circCx1, ease(u));
            const rawX = cxNow + dog.circRx * Math.cos(theta);
            const blendIn = ease(clamp(u / 0.10, 0, 1));
            dog.x = clamp(lerp(dog.circStartX, rawX, blendIn), r.x0 + 16, r.x1 - 16);
            dog.circDepth = Math.sin(theta);
            dog.circY = dog.circRy * dog.circDepth;
            const bx = -Math.sin(theta) * dog.circSpin;
            const bz = Math.cos(theta) * dog.circSpin;
            dog.circBx = bx;
            dog.circBz = bz;
            dog.f = bx;
            if (Math.abs(bx) > 0.12) dog.dir = Math.sign(bx);

            const omega = (dog.circLaps * TAU) / dog.dur;
            const speedEnv = lerp(1, 6 * u * (1 - u), 0.16);
            dog.circSpd = dog.circRx * omega * speedEnv;
            dog.vx = dog.circSpd * bx;
            const bankMax = dog.greetMode === 'long' ? 0.24 : 0.19;
            dog.circBank = damp(dog.circBank, -Math.cos(theta) * bankMax, 14, dt);
            dog.air = 0;

            if (dog.greetMode === 'tier3' && !dog.circHeartDone && u > 0.62) {
              dog.circHeartDone = true;
              const hh = headW();
              puff('h', hh.x, hh.y - 16 * SCALE, 1.35);
            }
            if (dog.greetMode === 'long' && !dog.circBarkDone && u > 0.80) {
              dog.circBarkDone = true;
              dog.barkText = barkWord();
              dog.barkT = 0.72;
            }

            if (u >= 1) {
              dog.inCircle = false;
              dog.circY = 0;
              dog.circDepth = 0;
              dog.circBank = 0;
              dog.circSpd = 0;
              dog.vx = 0;
              const t = dog.greetTarget;
              if (t && t.src !== 'viewer' && Math.abs(t.x - dog.x) > 12 * SCALE) {
                dog.dir = Math.sign(t.x - dog.x);
              }
              if (dog.greetMode === 'tier2') {
                set('greetBow', 0.52);
              } else if (dog.greetMode === 'tier3') {
                startGreetHop(1, false);
              } else {
                dog.barkText = barkWord();
                dog.barkT = 0.75;
                startGreetHop(2, true);
              }
            }
            break;
          }

          case 'greetBow': {
            dog.vx = 0;
            const t = dog.greetTarget;
            if (t) {
              dog.look = { x: t.x, y: t.y };
              dog.lookT = now;
              if (t.src !== 'viewer' && Math.abs(t.x - dog.x) > 12 * SCALE) dog.dir = Math.sign(t.x - dog.x);
            }
            if (dog.st > dog.dur) {
              startGreetHop(1, false);
            }
            break;
          }

          case 'greetHop': {
            const u = clamp(dog.st / dog.dur, 0, 1);
            const r = dog.surf.rect() || FLOOR.rect();
            if (dog.hop && dog.hop.dx) {
              dog.x = clamp(dog.hop.x0 + dog.hop.dx * ease(u), r.x0 + 18, r.x1 - 18);
            }
            const peak = dog.greetStraightHop ? 25 * SCALE : (dog.greetMode === 'tier3' ? 14 : 19) * SCALE;
            dog.air = Math.sin(Math.PI * u) * peak;
            const t = dog.greetTarget;
            if (t) {
              dog.look = { x: t.x, y: t.y };
              dog.lookT = now;
            }
            if (u >= 1) {
              dog.air = 0;
              if (dog.greetHopsLeft > 1) {
                dog.greetHopsLeft--;
                dog.hop = { x0: dog.x, dx: dog.greetStraightHop ? 0 : dog.dir * 12 * SCALE };
                const hh = headW();
                puff('h', hh.x + rnd(-8, 8) * SCALE, hh.y - 16 * SCALE, 1.3);
                set('greetHop', 0.36);
              } else {
                const mode = dog.greetMode;
                const target = dog.greetTarget;
                const alreadySaid = dog.greetSaid;
                cancelGreeting();
                if (mode === 'tier3') {
                  if (target && target.src !== 'viewer' && Math.abs(target.x - dog.x) > 12 * SCALE) {
                    dog.dir = Math.sign(target.x - dog.x);
                  }
                  bellyRub();
                  if (target) {
                    _talkTarget.x = target.x; _talkTarget.y = target.y; _talkTarget.src = target.src || 'cursor';
                    dog.talkTarget = _talkTarget;
                    dog.talkStart = now;
                  }
                  if (!alreadySaid) core.say(core.line(), { y: 34 });
                } else if (mode === 'long') {
                  if (target) {
                    _talkTarget.x = target.x; _talkTarget.y = target.y; _talkTarget.src = target.src || 'cursor';
                    dog.talkTarget = _talkTarget;
                    dog.talkStart = now;
                    if (target.src !== 'viewer' && Math.abs(target.x - dog.x) > 12 * SCALE) {
                      dog.dir = Math.sign(target.x - dog.x);
                    }
                  }
                  dog.pantT = 6.8;
                  dog.n.bored = 0;
                  set('sploot', rnd(5.0, 7.2));
                  if (!alreadySaid) core.say(core.line(), { y: 45 });
                } else {
                  if (target) {
                    _talkTarget.x = target.x; _talkTarget.y = target.y; _talkTarget.src = target.src || 'cursor';
                    dog.talkTarget = _talkTarget;
                    dog.talkStart = now;
                  }
                  dog.pantT = Math.max(dog.pantT, 2.4);
                  set('followSit', rnd(2.6, 4.2));
                }
              }
            }
            break;
          }

          /* --- Messenger states: excited bounce -> turn & call toward exit side -> gallop off --- */
          case 'msgNotice': {
            dog.vx = 0;
            const r = dog.surf.rect() || FLOOR.rect();
            const hopDur = 0.42;
            if (dog.st <= hopDur) {
              const u = clamp(dog.st / hopDur, 0, 1);
              if (dog.hop && dog.hop.dx) {
                dog.x = clamp(dog.hop.x0 + dog.hop.dx * ease(u), r.x0 + 18, r.x1 - 18);
              }
              dog.air = Math.sin(Math.PI * u) * 16 * SCALE;
            } else {
              dog.air = 0;
            }
            const t = dog.msgTarget;
            if (t) {
              dog.look = t;
              dog.lookT = now;
            }
            if (dog.st > dog.dur) {
              dog.air = 0;
              dog.hop = null;
              const sideDir = dog.msgSide === 'left' ? -1 : 1;
              dog.dir = sideDir;
              _msgLook.x = sideDir < 0 ? -400 : innerWidth + 400;
              _msgLook.y = dog.y - 35 * SCALE;
              dog.look = _msgLook;
              dog.lookT = now;
              dog.msgCalled = false;
              dog.msgCallSt = 0;
              dog.msgLeaveAt = 99;
              set('msgCall', 10);
            }
            break;
          }

          case 'msgCall': {
            dog.vx = 0;
            const sideDir = dog.msgSide === 'left' ? -1 : 1;
            dog.dir = sideDir;
            _msgLook.x = sideDir < 0 ? -400 : innerWidth + 400;
            _msgLook.y = dog.y - 35 * SCALE;
            dog.look = _msgLook;
            dog.lookT = now;
            if (!dog.msgCalled && ((dog.st >= 0.24 && Math.abs(dog.f - sideDir) < 0.18) || dog.st >= 0.45)) {
              dog.msgCalled = true;
              dog.msgCallSt = dog.st;
              const sayDur = core.say('call');
              dog.msgLeaveAt = dog.st + Math.max(2.5, sayDur - 1.7);
            }
            if (dog.msgCalled) {
              const bt = dog.st - dog.msgCallSt;
              if (bt < 0.24) dog.air = Math.sin(Math.PI * (bt / 0.24)) * 4.5 * SCALE;
              else if (bt > 0.34 && bt < 0.58) dog.air = Math.sin(Math.PI * ((bt - 0.34) / 0.24)) * 4.5 * SCALE;
              else dog.air = 0;
            } else {
              dog.air = 0;
            }
            if (dog.msgCalled && dog.st >= dog.msgLeaveAt) {
              dog.air = 0;
              if (!dog.surf.floor) {
                const F = FLOOR.rect();
                dog.air = Math.max(0, F.y - dog.y);
                dog.surf = FLOOR;
                dog.gy = F.y;
              }
              dog.pantT = 4.0;
              set('msgLeave', 6.0);
            }
            break;
          }

          case 'msgLeave': {
            const sideDir = dog.msgSide === 'left' ? -1 : 1;
            dog.dir = sideDir;
            dog.vx = damp(dog.vx, sideDir * 340 * SCALE, 16, dt);
            dog.x += dog.vx * dt;
            if (dog.air > 0) dog.air = Math.max(0, dog.air - 480 * SCALE * dt);
            const off = sideDir < 0 ? dog.x < -105 * SCALE : dog.x > innerWidth + 105 * SCALE;
            if ((off || dog.st > dog.dur) && !dog.msgHandedOff) {
              dog.msgHandedOff = true;
              greet.done();
              core.handoff(dog.msgSide);
            }
            break;
          }

          /* --- Letter-rain dodge: flinch -> fast scamper -> tilted sky look -> quick water-shake --- */
          case 'rainFlinch': {
            dog.vx = 0;
            if (dog.rainWakeStartle) {
              const u = clamp(dog.st / Math.max(0.01, dog.dur), 0, 1);
              dog.air = Math.sin(Math.PI * u) * 13 * SCALE;
            } else {
              dog.air = 0;
            }
            if (dog.st > dog.dur) {
              dog.air = 0;
              dog.rainWakeStartle = false;
              beginRainScamper();
            }
            break;
          }

          case 'rainScamper': {
            const r = dog.surf.rect() || FLOOR.rect();
            const pad = dog.surf.floor ? 24 : 16;
            const mid = (r.x0 + r.x1) * 0.5;
            const lo = Math.min(r.x0 + pad, mid), hi = Math.max(r.x1 - pad, mid);
            const tx = clamp(dog.wx, lo, hi);
            const d = tx - dog.x;
            if (Math.abs(d) < 6 * SCALE || dog.st > dog.dur) {
              dog.vx = 0;
              dog.rainWary = Math.max(dog.rainWary, 3.2);
              dog.tiltDir = dog.rainX >= dog.x ? 1 : -1;
              set('rainLook', 0.65);
              break;
            }
            dog.dir = Math.sign(d);
            dog.vx = damp(dog.vx, dog.dir * Math.min(dog.spd, Math.abs(d) * 5.2 + 55 * SCALE), 16, dt);
            const nextX = clamp(dog.x + dog.vx * dt, lo, hi);
            const hitEdge = (nextX === lo && dog.dir < 0) || (nextX === hi && dog.dir > 0);
            dog.x = nextX;
            if (hitEdge || Math.sign(tx - dog.x) !== Math.sign(d)) {
              dog.vx = 0;
              dog.rainWary = Math.max(dog.rainWary, 3.2);
              dog.tiltDir = dog.rainX >= dog.x ? 1 : -1;
              set('rainLook', 0.65);
            }
            break;
          }

          case 'rainLook':
            dog.vx = 0;
            dog.air = 0;
            if (dog.st > dog.dur) {
              dog.shakePhase = 0;
              dog.shakeAmt = 1;
              set('rainShake', 0.58);
            }
            break;

          case 'rainShake':
            dog.vx = 0;
            dog.air = 0;
            dog.shakePhase += dt * 46;
            dog.shakeAmt = Math.sin(Math.PI * clamp(dog.st / dog.dur, 0, 1));
            if (dog.st > dog.dur) {
              dog.shakeAmt = 0;
              dog.rainWary = 3.0;
              set('sit', rnd(1.8, 3.0));
            }
            break;

          /* --- Standard low-ledge jumping --- */
          case 'prejump': {
            const r = dog.j && dog.j.s.rect();
            const goingDown = r && r.y > dog.y + 20;
            if (dog.st > (goingDown ? 0.26 : 0.18)) launch();
            break;
          }

          case 'jump': {
            const j = dog.j, y1 = stepArc(dt);
            if (j.u >= 1) {
              dog.surf = j.s; dog.vx = 0; dog.y = dog.gy = y1;
              set('land');
            }
            break;
          }

          case 'land':
            if (dog.st > (dog.j && dog.j.down ? 0.22 : 0.14)) next();
            break;
        }
      }

      /* ---------- animation: poses, rump wiggle, panting, eyes, ears ---------- */
      function animate(dt, now) {
        dog.now = now;
        const SCALE = core.scale, s = dog.state;
        const talkingToVisitor = core.talking && !MSG_STATES.has(s);
        const flinching = s === 'rainFlinch' || dog.rainFlinchOverlay > 0;
        dog.rainFlinch = damp(dog.rainFlinch, flinching ? 1 : 0, flinching ? 28 : 14, dt);
        const tuckT = flinching ? 1 : s === 'rainScamper' ? 0.6 : s === 'pickSad' ? 0.7 : 0;
        dog.rainTailTuck = damp(dog.rainTailTuck, tuckT, flinching ? 24 : 10, dt);

        /* bury game: how hard the visitor pulls on the carried cursor, the mound fading away, flicked soil */
        dog.tugA = damp(dog.tugA, carry.active && BURY.has(s) ? clamp(cursor.tug(), 0, 1.2) : 0, 10, dt);
        if (dog.moundFade) {
          dog.moundAlpha = damp(dog.moundAlpha, 0, 2.2, dt);
          if (dog.moundAlpha < 0.02) { dog.moundAlpha = 0; dog.moundA = 0; dog.holeA = 0; dog.moundFade = false; }
        }
        if (BURY_DIG.has(s)) {
          dog.soilCD -= dt;
          if (dog.soilCD <= 0) { dog.soilCD = s === 'buryDigOut' ? 0.03 : 0.045; soilFlick(s === 'buryDigOut'); }
        } else if (s === 'buryCover' && chance(dt * 9)) {
          soilFlick(false);
        }
        stepSoil(dt);

        const poseName = (s === 'greetHop' && dog.greetStraightHop) ? 'begHop'
          : s === 'pickBegHop' ? (dog.air > 1 ? 'begHop' : 'begLook')
          : (s === 'msgNotice' && dog.st < 0.42) ? 'leap'
          : (ST_POSE[s] || 'sit');
        const k = SLEEP.has(s) || s === 'sploot' || s === 'sigh' ? 4.8 : s === 'rainFlinch' ? 22 : BUSY.has(s) ? 14 : 8.5;
        const P = POSE[poseName];
        for (const key of PK) pz[key] = damp(pz[key], poseVal(P, key), k, dt);

        /* belly-up roll blend for bellyRub and sleepBelly */
        const wantBelly = s === 'bellyRub' || s === 'sleepBelly' ? 1 : 0;
        const bellyK = (s === 'rainFlinch' || s === 'rainScamper') ? 20 : s === 'bellyRub' ? 11 : 6;
        dog.bellyRoll = damp(dog.bellyRoll, wantBelly, bellyK, dt);

        /* smooth body pitch during jumps, scrambles, skids, and playBounce (never stretches spine!) */
        let rotT = 0;
        if (s === 'jump' && dog.j) {
          rotT = lerp(-0.22, 0.20, ease(dog.j.u));
        } else if (s === 'rainFlinch' && dog.rainWakeStartle) {
          rotT = -0.12 * Math.sin(Math.PI * clamp(dog.st / Math.max(0.05, dog.dur), 0, 1));
        } else if (s === 'playBounce' || (s === 'greetHop' && !dog.greetStraightHop)) {
          rotT = -0.18 * Math.sin(Math.PI * clamp(dog.st / Math.max(0.1, dog.dur), 0, 1));
        } else if (s === 'msgNotice' && dog.st < 0.42) {
          rotT = -0.16 * Math.sin(Math.PI * clamp(dog.st / 0.42, 0, 1));
        } else if (s === 'greetNotice' && Math.abs(dog.skidVx) > 20) {
          rotT = -0.14 * clamp(Math.abs(dog.skidVx) / (125 * SCALE), 0, 1);
        } else if ((s === 'buryCarry' || s === 'buryDig') && dog.tugA > 0.05) {
          /* leaning back against the visitor's pull */
          rotT = -0.10 * clamp(dog.tugA, 0, 1);
        } else if (dog.inCircle) {
          rotT = Math.sin(dog.phase * TAU) * 0.08 * Math.abs(dog.circBx);
        } else if (SCRAMBLE.has(s) && Math.abs(dog.vx) > 40) {
          rotT = Math.sin(dog.phase * TAU) * 0.09;
        }
        dog.bodyRot = damp(dog.bodyRot, rotT, 18, dt);

        /* facing turn (smoothly driven by circle tangent during greetCircle) */
        if (!dog.inCircle) {
          const viewerFront = (GREET_ACTIVE.has(s) && dog.greetTarget && dog.greetTarget.src === 'viewer')
            || (s === 'msgNotice' && dog.msgTarget && dog.msgTarget.src === 'viewer')
            || (talkingToVisitor && dog.talkTarget && dog.talkTarget.src === 'viewer');
          const fTarget = viewerFront && (s === 'greetNotice' || s === 'greetTippy' || s === 'msgNotice' || talkingToVisitor) ? dog.dir * 0.72 : dog.dir;
          const fRate = s === 'rainScamper' ? 18 : s === 'msgCall' ? 16 : s === 'tippyTaps' || s === 'greetNotice' || s === 'msgNotice' ? 15 : SCRAMBLE.has(s) ? 14 : 10;
          dog.f = damp(dog.f, fTarget, fRate, dt);
        }

        /* bouncy short-legged trot vs rapid scramble cadence (continuous 3D speed around circle turns) */
        const scrambling = SCRAMBLE.has(s);
        const moveSpd = dog.inCircle ? dog.circSpd : Math.abs(dog.vx);
        const speedNorm = scrambling ? 1.5 : 1.05;
        dog.walk = damp(dog.walk, clamp(moveSpd / (68 * SCALE), 0, speedNorm), 13, dt);
        const strideLen = (scrambling ? 20 : 22) * SCALE * strideMul;
        dog.phase = (dog.phase + moveSpd * dt / strideLen) % 1;
        /* bouncy corgi double-beat trot bob */
        dog.bob = dog.walk * (scrambling ? 1.9 : 1.65) * gaitBounce * Math.sin(dog.phase * TAU * 2);
        dog.br += dt * TAU / (SLEEP.has(s) ? 3.2 : s === 'sigh' ? 2.8 : 1.9);

        /* Pembroke rump wiggle: faster the closer the cursor is, and spikes on greeting! */
        const cp = cursor.pos();
        const dm = cp ? Math.hypot(cp.x - dog.x, cp.y - dog.y) : 1e9;
        const prox = clamp(1 - dm / (360 * SCALE), 0, 1);
        let wf = 5.5 + prox * 12.5;
        let wa = 0.22 + prox * 0.62;
        if (SLEEP.has(s) || s === 'sigh' || flinching || s === 'rainScamper' || s === 'rainShake') { wf = 1.5; wa = 0; }
        else if (s === 'rainLook') { wf = 4.0; wa = 0.08; }
        else if (s === 'greetNotice' || s === 'msgNotice') { wf = 23.5; wa = 1.38; }
        else if (s === 'greetTippy' || s === 'greetBow' || s === 'greetCircle' || s === 'greetHop') { wf = 20.5; wa = 1.28; }
        else if (s === 'msgCall') { wf = 18.0; wa = 1.05; }
        else if (s === 'greetRunIn' || s === 'msgLeave') { wf = 17.5; wa = 0.95; }
        else if (s === 'greetWait') { wf = 8.5; wa = 0.42; }
        else if (s === 'playBow' || s === 'tippyTaps') { wf = 18.5; wa = 1.15; }
        else if (s === 'fetchWait' || s === 'followSit') { wf = 10 + prox * 10; wa = 0.55 + prox * 0.55; }
        else if (s === 'fetchReturn' || s === 'followRun') { wf = 13.5; wa = 0.65; }
        else if (s === 'buryProud' || s === 'buryWiggle') { wf = 20.5; wa = 1.3; }
        else if (s === 'buryGo' || s === 'buryCarry' || s === 'buryReturn' || s === 'buryBring') { wf = 13.5; wa = 0.65; }
        else if (BURY_DIG.has(s)) { wf = 11; wa = 0.6; }
        else if (s === 'buryHuh' || s === 'buryStolen') { wf = 3; wa = 0.06; }
        else if (s === 'buryWait') { wf = 7; wa = 0.35; }
        else if (s === 'sploot') { wf = 4.5; wa = 0.16; }
        else if ((s === 'pickBeg' || s === 'pickBegHop') && pickRival()) { wf = 6; wa = 0.22; }
        else if (s === 'pickBeg' || s === 'pickBegHop' || s === 'pickCheer') { wf = 21; wa = 1.32; }
        else if (s === 'pickWait') { wf = 12; wa = 0.75; }
        else if (s === 'pickRun') { wf = 13.5; wa = 0.65; }
        else if (s === 'pickSad') { wf = 1.5; wa = 0; }
        dog.wigFreq = damp(dog.wigFreq, wf, 9, dt);
        dog.wigAmp = damp(dog.wigAmp, wa, 9, dt);
        dog.wigPhase = (dog.wigPhase + dt * dog.wigFreq) % (TAU * 100);

        /* panting (tongue out + bobbing breath) */
        const msgBarking = s === 'msgCall' && dog.msgCalled && (dog.st - dog.msgCallSt) < 0.72;
        const wantPant = !SLEEP.has(s) && s !== 'sigh' && s !== 'shake' && s !== 'greetWait' && !msgBarking && !flinching && !RAIN_STATES.has(s)
          && s !== 'pickSad' && !((s === 'pickBeg' || s === 'pickBegHop') && pickRival() && dog.barkT <= 0) && (
          dog.pantT > 0 || s === 'sploot' || s === 'fetchWait' || s === 'playBow'
          || s === 'bellyRub' || s === 'chaseTaxi' || s === 'zoomies' || s === 'tippyTaps'
          || s === 'pickBeg' || s === 'pickBegHop' || s === 'pickWait' || s === 'pickRun' || s === 'pickCheer'
          || GREET_ACTIVE.has(s) || s === 'greetRunIn' || s === 'msgNotice' || s === 'msgLeave'
          || (s === 'msgCall' && dog.msgCalled)
          || (s === 'followSit' && prox > 0.45)
        ) ? 1 : 0;
        dog.pant = damp(dog.pant, wantPant, flinching ? 24 : 10, dt);
        const fastPant = s === 'sploot' || s === 'zoomies' || s === 'chaseTaxi' || s === 'greetCircle' || s === 'greetRunIn' || s === 'msgLeave';
        dog.pantPhase = (dog.pantPhase + dt * (fastPant ? 20 : 14)) % (TAU * 100);

        /* 2.5D head orientation + curious tilt (plus full 360° circle azimuth) */
        let yawT = dog.dir, pitchT = 0, rollT = pz.tilt * dog.f, exT = 0, eyT = 0;
        const viewerGreet = !dog.inCircle && (
          (GREET_ACTIVE.has(s) && dog.greetTarget && dog.greetTarget.src === 'viewer')
          || (s === 'msgNotice' && dog.msgTarget && dog.msgTarget.src === 'viewer')
          || (talkingToVisitor && dog.talkTarget && dog.talkTarget.src === 'viewer')
        );
        const looking = dog.look && (!NO_LOOK.has(s) || (talkingToVisitor && !SLEEP.has(s) && !FLIGHT.has(s) && s !== 'prejump')) && !viewerGreet && s !== 'greetWait';
        if (dog.inCircle) {
          /* monotonic 360° phase warp: keeps both near and far halves in crisp side profile
             (~±1.05 rad, face/eye/muzzle visible pointing the way it runs) and reserves the
             back-of-head view strictly for the short turn around the back apex */
          const rawAz = Math.atan2(dog.circBx, dog.circBz);
          const targetAz = rawAz - 0.52 * Math.sin(rawAz);
          const blendIn = ease(clamp(dog.st / Math.min(0.18, dog.dur * 0.12), 0, 1));
          if (blendIn >= 1) {
            dog.circHeadAz = targetAz;
          } else {
            let azDiff = (targetAz - dog.circHeadAz0) % TAU;
            if (azDiff > Math.PI) azDiff -= TAU;
            else if (azDiff < -Math.PI) azDiff += TAU;
            dog.circHeadAz = dog.circHeadAz0 + azDiff * blendIn;
          }
          yawT = clamp(Math.sin(dog.circHeadAz), -1, 1);
          pitchT = -0.06;
          rollT = 0;
        } else if (s === 'msgCall' || s === 'msgLeave') {
          /* messenger faces & shouts toward the exit side, never looking back at the visitor */
          const sideDir = dog.msgSide === 'left' ? -1 : 1;
          yawT = sideDir;
          if (s === 'msgCall' && dog.msgCalled) {
            const bt = dog.st - dog.msgCallSt;
            const bPulse = (bt < 0.26 || (bt > 0.34 && bt < 0.64)) ? 1 : 0;
            pitchT = bPulse ? -0.26 : -0.10;
            rollT = bPulse ? -0.14 * dog.f : 0;
          } else {
            pitchT = s === 'msgCall' ? -0.10 : -0.04;
            rollT = pz.tilt * dog.f;
          }
          exT = sideDir * 0.35;
          eyT = 0;
        } else if (s === 'greetWait') {
          /* natural sniff & curious look-around while waiting to spot the visitor */
          if (dog.st < 0.85) {
            yawT = dog.dir * (0.76 + Math.sin(dog.st * 5.2) * 0.14);
            pitchT = 0.40 + Math.sin(dog.st * 18) * 0.08;
            rollT = 0.12 * dog.f;
          } else {
            yawT = clamp(dog.dir * 0.35 + Math.sin((dog.st - 0.85) * 3.1) * 0.65, -0.95, 0.95);
            pitchT = -0.10 + Math.sin(dog.st * 2.2) * 0.10;
            rollT = Math.sin(dog.st * 2.6) * 0.16;
          }
        } else if (viewerGreet) {
          /* viewer target (no pointer): front-facing head looking straight out at you! */
          yawT = 0;
          pitchT = s === 'greetHop' && dog.greetStraightHop ? -0.34 : -0.14;
          rollT = (s === 'greetNotice' || s === 'msgNotice' ? 0.10 : 0.05) * dog.dir;
        } else if (looking) {
          const h = headW();
          const dx = dog.look.x - h.x, dy = dog.look.y - h.y;
          const canTurnBack = talkingToVisitor || s === 'sit' || s === 'followSit' || s === 'fetchWait' || s === 'tilt'
            || s === 'pickWait' || s === 'pickBeg' || s === 'pickBegHop' || s === 'pickTwirl' || (s === 'pickSad' && dog.pickLookBack)
            || s === 'sploot' || s === 'begLook' || s === 'begHop' || GREET_ACTIVE.has(s) || s === 'msgNotice'
            || s === 'buryWait' || s === 'buryHuh' || s === 'buryWiggle' || s === 'buryStolen';
          yawT = canTurnBack
            ? clamp(dx / 85, -1, 1)
            : dog.dir > 0 ? clamp(dx / 82, -0.15, 1) : clamp(dx / 82, -1, 0.15);
          pitchT = clamp(Math.atan2(dy, Math.hypot(dx, 88)), -0.68, 0.45);
          const front = Math.max(0, 1 - Math.abs(yawT) * 1.35);
          rollT = pz.tilt * dog.f + pitchT * yawT * 0.55 + clamp(dx / 120, -1, 1) * 0.12 * front;
          exT = clamp((yawT - dog.yaw) * 2.2, -1, 1);
          eyT = clamp((pitchT - dog.pitchY / 3.2) * 2.5, -1, 1);
        }
        if (s === 'tilt') {
          const wave = Math.sin(dog.st * 2.5) > -0.15 ? 1 : -0.78;
          rollT += dog.tiltDir * 0.44 * wave;
          yawT = clamp(yawT, -0.55, 0.55);
        } else if (BURY_DIG.has(s)) {
          /* nose down in the hole, head jolting with each scrabble */
          pitchT = 0.42 + Math.sin(dog.digPhase * 0.5) * 0.06;
          rollT += Math.sin(dog.digPhase) * 0.05;
        } else if (s === 'buryCover') {
          /* pushing the dirt over with the nose */
          yawT = dog.dir * (0.85 + Math.sin(dog.st * 5.5) * 0.12);
          pitchT = 0.30 + Math.sin(dog.st * 11) * 0.16;
        } else if (s === 'burySniff' || s === 'buryHuhSniff') {
          yawT = dog.dir * (0.8 + Math.sin(dog.st * 3.1) * 0.18);
          pitchT = 0.48 + Math.sin(dog.st * 24) * 0.05;
        } else if (s === 'buryHuh') {
          rollT += dog.tiltDir * 0.44;
          yawT = clamp(yawT, -0.55, 0.55);
        } else if (s === 'begLook' || s === 'begHop' || (s === 'greetHop' && dog.greetStraightHop && !viewerGreet)) {
          pitchT = -0.52;
          rollT = -0.26 * dog.f;
        } else if (s === 'pickBeg' || s === 'pickBegHop') {
          /* facing the visitor's mouse: "yes, me!" nods for its own button, a "no, no" shake for a rival's */
          yawT = clamp(yawT, -0.75, 0.75);
          rollT = -0.1 * dog.f;
          if (s === 'pickBegHop' && dog.air > 1) pitchT = -0.52;
          else if (pickRival()) {
            const c = dog.pickRivalT % 1.8;
            if (dog.pickRivalT > 0 && c < 0.85) {
              const w = Math.sin(c * 14.8);
              yawT = clamp(yawT + w * 0.75, -1, 1);
              rollT += w * 0.07;
            }
            pitchT = clamp(pitchT, -0.62, 0.1);
          } else {
            const nodOn = dog.pickHov === MINE || !core.fine || (dog.st % 2.2) < 1.1;
            pitchT = clamp(pitchT, -0.62, -0.05) + (nodOn ? Math.sin(dog.st * 8.4) * 0.3 : 0);
          }
        } else if (s === 'pickSad') {
          /* head hung low; the one look back is the looking branch above */
          if (dog.pickLookBack) pitchT = clamp(pitchT, -0.2, 0.2) + 0.12;
          else { yawT = dog.dir * 0.85; pitchT = 0.42; rollT = 0.08 * dog.f; exT = 0; eyT = 0.6; }
        } else if (s === 'pickCheer') {
          yawT = dog.dir * 0.8;
          pitchT = -0.18;
        } else if (s === 'sleep') {
          yawT = dog.dir * 0.36;
          rollT = dog.dir * 0.14;
        } else if (s === 'sigh') {
          yawT = dog.dir * 0.78;
          pitchT = 0.25;
        } else if ((s === 'chaseTaxi' || s === 'greetHop') && dog.barkT > 0.22) {
          pitchT = -0.26;
          rollT -= 0.16 * dog.f;
        } else if (s === 'rainFlinch') {
          yawT = dog.dir * 0.88;
          pitchT = 0.28;
          rollT = pz.tilt * dog.f;
        } else if (s === 'rainLook') {
          const skyDx = clamp((dog.rainX - dog.x) / (110 * SCALE), -0.62, 0.62);
          yawT = Math.abs(skyDx) > 0.12 ? skyDx : dog.dir * 0.45;
          pitchT = -0.62;
          rollT = dog.tiltDir * 0.44;
          exT = clamp(skyDx * 0.7, -0.6, 0.6);
          eyT = -0.85;
        } else if (s === 'rainShake') {
          yawT = dog.dir * 0.85;
          pitchT = 0.08;
          rollT = 0;
        }
        if (dog.rainFlinchOverlay > 0 && s !== 'rainFlinch') {
          pitchT = Math.max(pitchT, 0.28);
          rollT += 0.14 * dog.f;
        }
        dog.yaw = damp(dog.yaw, yawT, s === 'msgCall' ? 14 : 11, dt);
        dog.pitchY = damp(dog.pitchY, Math.sin(pitchT) * 3.1, flinching ? 18 : 9, dt);
        dog.hang = damp(dog.hang, rollT, flinching ? 16 : 8, dt);
        dog.eyeX = damp(dog.eyeX, exT, 13, dt);
        dog.eyeY = damp(dog.eyeY, eyT, 13, dt);

        /* deterministic blinking & happy squints */
        dog.blinkCD -= dt;
        if (dog.blinkCD <= 0) {
          dog.blinkHold = 0.12;
          dog.blinkCD = rnd(2.4, 5.6);
        }
        dog.blinkHold = Math.max(0, dog.blinkHold - dt);
        let openT = 1;
        if (SLEEP.has(s) || flinching) openT = 0;
        else if (s === 'bellyRub' || s === 'shake' || s === 'rainShake') openT = 0.25;
        else if (s === 'sigh') openT = 0.42;
        else if (s === 'pickSad') openT = 0.6;
        if (dog.blinkHold > 0 && !SLEEP.has(s)) openT = 0;
        dog.open = damp(dog.open, openT, SLEEP.has(s) ? 4.5 : flinching ? 30 : 20, dt);

        /* big corgi radar ears: pop straight up on notice, swept back on sprint, pinned flat on flinch */
        const earT = flinching ? 1.38
          : s === 'pickSad' ? 0.95
          : ((s === 'pickBeg' || s === 'pickBegHop') && pickRival() && dog.barkT <= 0) ? 0.36
          : (s === 'pickBeg' || s === 'pickBegHop' || s === 'pickWait' || s === 'pickCheer') ? -0.24
          : s === 'pickTwirl' ? 0.5
          : (s === 'buryHuh' || s === 'buryStolen') ? -0.34
          : BURY_DIG.has(s) ? 0.3
          : (s === 'buryProud' || s === 'buryWiggle') ? -0.22
          : s === 'rainScamper' ? 1.12
          : s === 'rainLook' ? -0.22
          : (s === 'greetNotice' || s === 'msgNotice') ? -0.34
          : (s === 'greetTippy' || s === 'greetBow' || s === 'greetHop' || s === 'msgCall') ? -0.24
          : s === 'greetCircle' ? 0.56
          : s === 'greetWait' ? -0.08
          : SCRAMBLE.has(s) ? 0.92
          : s === 'sigh' ? 0.72
          : s === 'sleep' ? 0.58
          : (s === 'begLook' || s === 'begHop' || s === 'playBow' || s === 'followSit') ? -0.22
          : s === 'sploot' ? 0.16 : 0;
        dog.ear = damp(dog.ear, earT, flinching ? 26 : (s === 'greetNotice' || s === 'msgNotice' || s === 'buryHuh' || s === 'buryStolen') ? 18 : 10, dt);
        dog.earAsym = damp(dog.earAsym, (s === 'tilt' || s === 'rainLook' || s === 'buryHuh') ? dog.tiltDir * 0.32 : 0, 8, dt);
        dog.twitch = damp(dog.twitch, 0, 8, dt);

        /* sleep 'z' particles (and immediate cleanup on wake!) */
        if (SLEEP.has(s)) {
          if (chance(dt * 0.58)) {
            const zx = s === 'sleepBelly' ? dog.x + dog.f * 20 * SCALE : dog.x + dog.f * 14 * SCALE;
            const zy = dog.y - 16 * SCALE;
            puff('z', zx, zy, 2.3);
          }
        } else if (core.parts.length) {
          clearSleepZ();
        }
      }

      /* ---------- drawing helpers (flat vector shapes, zero gradients/blur/shadows) ---------- */
      /* pre-allocated foot/leg buffers for zero per-frame heap allocations */
      const _feet = { fn: [0, 0], ff: [0, 0], bn: [0, 0], bf: [0, 0] };
      const _legs = [
        { z0: 0, y0: 0, f: _feet.bf, side: 1,  lat: 5.2, back: true,  depth: 0, x0: 0, x1: 0, y1: 0, near: false },
        { z0: 0, y0: 0, f: _feet.ff, side: 1,  lat: 4.8, back: false, depth: 0, x0: 0, x1: 0, y1: 0, near: false },
        { z0: 0, y0: 0, f: _feet.bn, side: -1, lat: 5.2, back: true,  depth: 0, x0: 0, x1: 0, y1: 0, near: false },
        { z0: 0, y0: 0, f: _feet.fn, side: -1, lat: 4.8, back: false, depth: 0, x0: 0, x1: 0, y1: 0, near: false }
      ];
      const _legDraw = [_legs[0], _legs[1], _legs[2], _legs[3]];
      const _ears = [
        { side: -1, x: 0, y: 0, z: 0, front: false, bright: false, lean: 0, sx: 1 },
        { side:  1, x: 0, y: 0, z: 0, front: false, bright: false, lean: 0, sx: 1 }
      ];

      function feet() {
        const s = dog.state;
        const W = dog.walk * clamp(1 - pz.sit * 4, 0, 1) * clamp(1 - pz.sploot * 4, 0, 1);
        const scramble = SCRAMBLE.has(s);
        /* a planted paw stays put on the ground: in a walk the paw sweeps back exactly as far as the body moves on
           (half a stride, since the phase advances one stride of ground per cycle); a scramble keeps its comic slip */
        const st = scramble ? 26 * spineScale * clamp(W, 0, 1.3) : 11 * strideMul * clamp(W * 3, 0, 1);
        const rawLift = (scramble ? 7.8 : 5.4) * pawLiftMul * clamp(W, 0, 1.3);
        const liftH = Math.min(rawLift, Math.abs(pz.hy) * 0.48);
        const ph = dog.phase;

        const g = (dst, off, base) => {
          const q = (ph + off) % 1;
          if (q < 0.50) { dst[0] = base + st * (0.5 - q / 0.50); dst[1] = 0; return; }
          const u = (q - 0.50) / 0.50;
          dst[0] = base + st * (-0.5 + u);
          dst[1] = -liftH * Math.sin(Math.PI * u);
        };

        /* in a sit, front paws plant straight under chest/head; skid braces front paws forward */
        const skidBrace = s === 'greetNotice' ? clamp(Math.abs(dog.skidVx) / (110 * core.scale), 0, 1) * 5.2 * spineScale : 0;
        const fb = pz.sx + (0.5 + pz.reach * 15 + pz.sit * 3.8) * spineScale + skidBrace;
        const ffBase = fb + (-2.6 + pz.sit * 4.4) * spineScale;
        const bb = pz.hx + (1 + pz.sit * 5) * spineScale;
        if (scramble) {
          g(_feet.fn, 0.0, fb); g(_feet.ff, 0.16, ffBase); g(_feet.bn, 0.50, bb); g(_feet.bf, 0.66, bb - 3 * spineScale);
        } else {
          g(_feet.fn, 0.0, fb); g(_feet.bf, 0.03, bb - 3 * spineScale); g(_feet.ff, 0.50, ffBase); g(_feet.bn, 0.53, bb);
        }

        if (pz.ext > 0.01) {
          const e = pz.ext;
          if (s === 'begHop' || s === 'pickBegHop' || (s === 'greetHop' && dog.greetStraightHop)) {
            /* hopeful little hop: front paws lifted & paddling in front of chest, short hind legs pushing down */
            const pad1 = Math.sin(dog.st * 26) * 2.8;
            _feet.fn[0] = lerp(_feet.fn[0], pz.sx + 10 * spineScale, e); _feet.fn[1] = lerp(_feet.fn[1], pz.sy + 5 * legHScale + pad1, e);
            _feet.ff[0] = lerp(_feet.ff[0], pz.sx + 7 * spineScale, e);  _feet.ff[1] = lerp(_feet.ff[1], pz.sy + 6 * legHScale - pad1, e);
            _feet.bn[0] = lerp(_feet.bn[0], pz.hx - 3 * spineScale, e);  _feet.bn[1] = lerp(_feet.bn[1], pz.hy + 14 * legHScale, e);
            _feet.bf[0] = lerp(_feet.bf[0], pz.hx - 6 * spineScale, e);  _feet.bf[1] = lerp(_feet.bf[1], pz.hy + 13 * legHScale, e);
          } else {
            const fx = pz.sx + 11 * spineScale, fy = pz.sy + 12 * legHScale;
            const bx0 = pz.hx - 10 * spineScale, by0 = pz.hy + 12 * legHScale;
            _feet.fn[0] = lerp(_feet.fn[0], fx, e);     _feet.fn[1] = lerp(_feet.fn[1], fy, e);
            _feet.ff[0] = lerp(_feet.ff[0], fx - 3, e); _feet.ff[1] = lerp(_feet.ff[1], fy + 1, e);
            _feet.bn[0] = lerp(_feet.bn[0], bx0, e);    _feet.bn[1] = lerp(_feet.bn[1], by0, e);
            _feet.bf[0] = lerp(_feet.bf[0], bx0 - 3, e); _feet.bf[1] = lerp(_feet.bf[1], by0 + 1, e);
          }
        }

        if (s === 'pickBeg') {
          /* standing up: both front paws up on the picker panel, the near one patting it now and then */
          const e = clamp(dog.st / 0.25, 0, 1), up = dog.pickUp, px = dog.pickPawX;
          const pat = Math.max(0, Math.sin(dog.st * 6.5)) * 1.6;
          _feet.fn[0] = lerp(_feet.fn[0], px, e);       _feet.fn[1] = lerp(_feet.fn[1], -up + 1 - pat, e);
          _feet.ff[0] = lerp(_feet.ff[0], px - 3.2, e); _feet.ff[1] = lerp(_feet.ff[1], -up + 2.4, e);
        }

        if (BURY_DIG.has(s)) {
          /* fast alternating front-paw scrabble: reach forward and up, rake back down through the dirt */
          const q = dog.digPhase;
          _feet.fn[0] = fb + 2 + 3.6 * Math.cos(q);           _feet.fn[1] = -Math.max(0, Math.sin(q)) * 5.0;
          _feet.ff[0] = ffBase + 2 + 3.6 * Math.cos(q + Math.PI); _feet.ff[1] = -Math.max(0, Math.sin(q + Math.PI)) * 5.0;
        }

        if (s === 'tippyTaps' || s === 'greetTippy' || s === 'buryProud') {
          /* rapid alternating excited front-paw tippy-taps */
          const t1 = Math.max(0, Math.sin(dog.tapPhase)) * 5.2 * pawLiftMul;
          const t2 = Math.max(0, Math.sin(dog.tapPhase + Math.PI)) * 5.2 * pawLiftMul;
          _feet.fn[1] = -t1;
          _feet.ff[1] = -t2;
          _feet.bn[1] = -Math.max(0, Math.sin(dog.tapPhase + 1.1)) * 2.2;
          _feet.bf[1] = -Math.max(0, Math.sin(dog.tapPhase + 4.2)) * 2.2;
        }
        return _feet;
      }

      /* very short sturdy corgi leg with white sock & plump white paw (always touching y=0) */
      function leg(x0, y0, x1, y1, near, back, bf) {
        const ab = Math.abs(bf);
        const upperCol = near ? (COL.tan || COL.fur) : (COL.tanFar || COL.far);
        const sockCol = near ? COL.white : COL.whiteFar;
        const lift = clamp(-y1 / 6, 0, 1);
        const sc = near ? 1 : 0.92;
        const pry = 2.15 * sc * pawHScale;
        const ay = y1 - pry + 0.15;

        const ldx = x1 - x0, ldy = ay - y0, ld = Math.hypot(ldx, ldy) || 1;
        const bend = back ? 3.2 : -(lerp(0.8 + lift * 1.6, 0.2, pz.sit));
        const jx = lerp(x0, x1, back ? 0.48 : 0.46) + (-ldy / ld) * bend * bf;
        const jy = lerp(y0, ay, back ? 0.50 : 0.46) + (ldx / ld) * bend * bf;

        const d0 = Math.hypot(jx - x0, jy - y0) || 1;
        const n0x = -(jy - y0) / d0, n0y = (jx - x0) / d0;
        const d2 = Math.hypot(x1 - jx, ay - jy) || 1;
        const n2x = -(ay - jy) / d2, n2y = (x1 - jx) / d2;
        const mx = n0x + n2x, my = n0y + n2y, md = Math.hypot(mx, my) || 1;
        const n1x = mx / md, n1y = my / md;
        const w0 = (back ? 5.2 : 4.4) * sc * lerp(0.95, 1.0, age);
        const w1 = (back ? 3.2 : 2.9) * sc * lerp(1.06, 1.0, age);
        const w2 = 2.35 * sc * lerp(1.18, 1.0, age);

        /* chunky short upper leg */
        ctx.fillStyle = upperCol;
        disc(x0, y0, w0 * 0.9);
        ctx.beginPath();
        ctx.moveTo(x0 + n0x * w0, y0 + n0y * w0);
        ctx.lineTo(jx + n1x * w1, jy + n1y * w1);
        ctx.lineTo(jx - n1x * w1, jy - n1y * w1);
        ctx.lineTo(x0 - n0x * w0, y0 - n0y * w0);
        ctx.closePath();
        ctx.fill();

        /* crisp white corgi sock */
        ctx.fillStyle = sockCol;
        disc(jx, jy, w1 * 0.92);
        ctx.beginPath();
        ctx.moveTo(jx + n1x * w1, jy + n1y * w1);
        ctx.lineTo(x1 + n2x * w2, ay + n2y * w2);
        ctx.lineTo(x1 - n2x * w2, ay - n2y * w2);
        ctx.lineTo(jx - n1x * w1, jy - n1y * w1);
        ctx.closePath();
        ctx.fill();

        /* plump white corgi paw (grounded cleanly at y = y1) */
        const prx = lerp(3.0, 4.1, ab) * sc * pawScale;
        ctx.save();
        ctx.translate(x1 + 1.5 * bf, ay);
        ctx.rotate(0.28 * lift * bf);
        ctx.fillStyle = sockCol;
        ctx.beginPath(); ctx.ellipse(0, 0, prx, pry, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }

      /* folded sitting hind leg: tucked under plump haunch, only the white paw shows in front */
      function foldedHindLeg(hx, hy, near, bf, cb, side) {
        const ab = Math.abs(bf);
        const sockCol = near ? COL.white : COL.whiteFar;
        const lat = side * 4.4 * cb;
        const pry = (near ? 2.0 : 1.8) * pawHScale;
        if (near) {
          ctx.strokeStyle = COL.far;
          ctx.globalAlpha = 0.42 * ab;
          ctx.lineWidth = 1.25;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(hx + 3.5 * spineScale * bf + lat, hy - 2.5);
          ctx.quadraticCurveTo(hx + 7.5 * spineScale * bf + lat, hy + 2.5, hx + 4.8 * spineScale * bf + lat, -3.4);
          ctx.stroke();
          ctx.globalAlpha = 1;

          ctx.fillStyle = sockCol;
          ctx.beginPath();
          ctx.ellipse(hx + 9.2 * spineScale * bf + lat, -pry, lerp(2.8, 3.8, ab) * pawScale, pry, 0, 0, TAU);
          ctx.fill();
        } else {
          ctx.fillStyle = sockCol;
          ctx.beginPath();
          ctx.ellipse(hx + 7.6 * spineScale * bf + lat, -pry, lerp(2.5, 3.3, ab) * pawScale, pry, 0, 0, TAU);
          ctx.fill();
        }
      }

      /* signature corgi sploot hind legs: short drumsticks stretched straight out behind! */
      function splootHindLeg(hx, hy, near, bf, cb, side) {
        const sc = near ? 1 : 0.90;
        const upperCol = near ? (COL.tan || COL.fur) : (COL.tanFar || COL.far);
        const sockCol = near ? COL.white : COL.whiteFar;
        const lat = side * 4.8 * cb + (near ? 0 : -1.2);
        const sp = lerp(0.80, 1.0, age);
        const x0 = hx - 5.2 * sp * bf + lat, y0 = hy + 4.4 * lowHScale;
        const xMid = hx - 13.8 * sp * bf + lat, yMid = -3.0 + (near ? 0 : -0.9);
        const xPaw = hx - 20.6 * sp * bf + lat, yPaw = -2.3 * pawHScale + (near ? 0 : -0.9);

        /* stretched upper drumstick */
        ctx.fillStyle = upperCol;
        ctx.beginPath();
        ctx.moveTo(x0, y0 - 3.6 * sc);
        ctx.lineTo(xMid, yMid - 2.6 * sc);
        ctx.lineTo(xMid, yMid + 2.4 * sc);
        ctx.lineTo(x0, y0 + 2.8 * sc);
        ctx.closePath();
        ctx.fill();

        /* white ankle & cute stretched paw behind */
        ctx.fillStyle = sockCol;
        ctx.beginPath();
        ctx.moveTo(xMid, yMid - 2.5 * sc);
        ctx.lineTo(xPaw, yPaw - 1.9 * sc * pawHScale);
        ctx.lineTo(xPaw, yPaw + 2.0 * sc * pawHScale);
        ctx.lineTo(xMid, yMid + 2.3 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(xPaw - 1.6 * bf, yPaw - 0.3, 3.5 * sc * pawScale, 2.3 * sc * pawHScale, 0.22 * bf, 0, TAU);
        ctx.fill();
      }

      /* big upright corgi radar ear */
      function corgiEar(cx, cy, lean, sx, showInner, brightBack = false) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(lean);
        ctx.scale(sx * earScale, earScale);

        const outerCol = showInner || brightBack ? COL.fur : COL.far;

        const earPath = () => {
          ctx.beginPath();
          ctx.moveTo(-6.2, 2.6);
          ctx.quadraticCurveTo(-5.8, -6.4, -2.0, -13.2);
          ctx.quadraticCurveTo(0.0, -15.4, 2.0, -13.2);
          ctx.quadraticCurveTo(5.8, -6.4, 6.2, 2.6);
          ctx.closePath();
        };
        ctx.fillStyle = outerCol;
        earPath();
        ctx.fill();

        if (coatName === 'sable') {
          ctx.save();
          earPath();
          ctx.clip();
          ctx.fillStyle = showInner || brightBack ? '#9b4f24' : '#7a3c1b';
          ctx.beginPath(); ctx.ellipse(0, -13.4, 6.4, 7.6, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = showInner || brightBack ? '#5a2e1c' : '#432215';
          ctx.beginPath(); ctx.ellipse(0, -14.2, 5.2, 5.4, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = COL.sableTip;
          ctx.beginPath(); ctx.ellipse(0, -14.8, 4.0, 3.4, 0, 0, TAU); ctx.fill();
          ctx.restore();
        } else if (COL.sableTip) {
          ctx.fillStyle = COL.sableTip;
          ctx.beginPath();
          ctx.moveTo(-3.4, -8.8);
          ctx.quadraticCurveTo(-1.8, -12.8, -1.6, -13.1);
          ctx.quadraticCurveTo(0.0, -15.4, 1.6, -13.1);
          ctx.quadraticCurveTo(1.8, -12.8, 3.4, -8.8);
          ctx.quadraticCurveTo(0.0, -10.8, -3.4, -8.8);
          ctx.closePath();
          ctx.fill();
        }

        if (showInner) {
          ctx.fillStyle = COL.earIn;
          ctx.beginPath();
          ctx.moveTo(-3.3, 1.4);
          ctx.quadraticCurveTo(-2.9, -4.8, -1.0, -9.8);
          ctx.quadraticCurveTo(0.0, -11.3, 1.0, -9.8);
          ctx.quadraticCurveTo(2.9, -4.8, 3.3, 1.4);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = COL.white;
          ctx.beginPath();
          ctx.ellipse(0, 1.4, 2.6, 1.3, 0, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }

      /* 2.5D friendly corgi head (supports full 360° azimuth for circle-run front & back views) */
      function head(kx, ky) {
        const in360 = dog.inCircle;
        const yaw = clamp(dog.yaw, -1, 1), py = dog.pitchY;
        const th = in360 ? dog.circHeadAz : yaw * 1.12;
        const st = Math.sin(th), ct = Math.cos(th);
        const ay = in360 ? Math.abs(st) : Math.abs(yaw);
        const proj = (x3, y3, z3) => [z3 * st + x3 * ct, y3, z3 * ct - x3 * st];
        const rx = lerp(10.4, 9.4, ay), ry = 8.3 * headRound;
        const sh = dog.shakeAmt * Math.sin(dog.shakePhase) * 2.4;
        const cringe = dog.rainFlinch * (dog.state === 'rainFlinch' || dog.rainFlinchOverlay > 0 ? Math.sin(dog.now * 0.055) * 0.75 : 0);
        const happy = dog.state === 'bellyRub' || dog.state === 'tippyTaps' || dog.state === 'greetTippy';
        const msgBarkBt = dog.state === 'msgCall' && dog.msgCalled ? dog.st - dog.msgCallSt : -1;
        const barking = ((dog.state === 'chaseTaxi' || dog.state === 'greetCircle' || dog.state === 'greetHop' || PICK_BARK.has(dog.state)) && dog.barkT > 0.25)
          || (msgBarkBt >= 0 && ((msgBarkBt < 0.24) || (msgBarkBt > 0.34 && msgBarkBt < 0.62)));
        const mz = muzzleScale;

        ctx.save();
        ctx.translate(kx + sh * 0.45 + cringe, ky);
        ctx.rotate(dog.hang + sh * 0.08);
        if (headScale !== 1) ctx.scale(headScale, headScale);

        /* big corgi ears projected in 3D (front & back views show proper inner vs coat-colored back) */
        const frontPin = clamp((ct - 0.55) / 0.45, 0, 1);
        for (let i = 0; i < 2; i++) {
          const side = i === 0 ? -1 : 1;
          const [ex0, ey0, ez0] = proj(side * 5.8, -5.8 * headRound - py * 0.16, -1.2);
          const showInner = ct >= -0.15 ? (ez0 > -2.4) : false;
          const brightBack = ct < -0.15;
          const asym = side * dog.earAsym;
          const shakeFlop = dog.shakeAmt * Math.cos(dog.shakePhase) * 0.55 * side;
          const rainPin = dog.rainFlinch * (side * 1.15 * frontPin - st * 0.32 * (1 - frontPin));
          const lean = side * 0.30 * ct + st * 0.12 - dog.ear * (st * 0.72 + side * 0.36 * ct) + rainPin + asym + shakeFlop
            + (showInner && side === (st >= 0 ? -1 : 1) ? dog.twitch * 0.42 : 0);
          const sxE = ct < -0.2
            ? lerp(0.76, 0.96, clamp(-ct, 0, 1))
            : lerp(0.74, 1, clamp((ez0 + 5.5) / 10, 0, 1));
          const e = _ears[i];
          e.x = ex0; e.y = ey0; e.z = ez0;
          e.front = showInner || (brightBack && ez0 > -0.5);
          e.bright = brightBack;
          e.lean = lean;
          e.sx = sxE;
        }
        for (let i = 0; i < 2; i++) {
          const e = _ears[i];
          if (!e.front) corgiEar(e.x, e.y, e.lean, e.sx, false, e.bright);
        }

        /* muzzle geometry (drawn behind cranium on 3/4-rear view, skipped on full back view) */
        const [cLx, cLy] = proj(-8.2, 2.5 + py * 0.22, 1.0);
        const [cRx, cRy] = proj(8.2, 2.5 + py * 0.22, 1.0);
        const [jawX, jawY] = proj(0, 6.8 + py * 0.35, 3.8 * mz);
        const [ubLx, ubLy] = proj(-4.6, 1.5 + py * 0.55, 5.4 * mz);
        const [ubRx, ubRy] = proj(4.6, 1.5 + py * 0.55, 5.4 * mz);
        const [tipTopX, tipTopY] = proj(0, 0.35 + py * 0.88, 15.6 * mz);
        const [tipMidX, tipMidY, tipZ] = proj(0, 2.35 + py * 0.88, 15.4 * mz);
        const [chinX, chinY] = proj(0, 4.45 + py * 0.88, 13.0 * mz);
        const rearMuzzle = ct < -0.18;

        const drawMuzzle = () => {
          ctx.fillStyle = COL.white;
          ctx.beginPath();
          ctx.moveTo(cLx, cLy);
          ctx.quadraticCurveTo(lerp(cLx, jawX, 0.45), jawY + 0.4, jawX, jawY);
          ctx.quadraticCurveTo(lerp(cRx, jawX, 0.45), jawY + 0.4, cRx, cRy);
          ctx.quadraticCurveTo(lerp(cRx, ubRx, 0.5), cRy - 1.2, ubRx, ubRy);
          ctx.lineTo(ubLx, ubLy);
          ctx.quadraticCurveTo(lerp(cLx, ubLx, 0.5), cLy - 1.2, cLx, cLy);
          ctx.closePath();
          ctx.fill();

          for (const side of [-1, 1]) {
            const ubX = side < 0 ? ubLx : ubRx, ubY = side < 0 ? ubLy : ubRy;
            ctx.beginPath();
            ctx.moveTo(ubX, ubY);
            ctx.quadraticCurveTo(lerp(ubX, tipTopX, 0.6), lerp(ubY, tipTopY, 0.5) - 0.5, tipTopX, tipTopY);
            ctx.quadraticCurveTo(tipMidX + side * 0.6 * ct, tipMidY + 0.6, chinX, chinY);
            ctx.quadraticCurveTo(lerp(chinX, jawX, 0.5), lerp(chinY, jawY, 0.5) + 0.4, jawX, jawY);
            ctx.closePath();
            ctx.fill();
          }

          ctx.fillStyle = COL.tan || COL.fur;
          for (const side of [-1, 1]) {
            const ubX = side < 0 ? ubLx : ubRx, ubY = side < 0 ? ubLy : ubRy;
            const [brX, brY] = proj(side * 2.2, -1.6 + py * 0.55, 7.6 * mz);
            const [snX, snY] = proj(side * 1.3, 0.6 + py * 0.82, 13.6 * mz);
            ctx.beginPath();
            ctx.moveTo(brX, brY);
            ctx.lineTo(snX, snY);
            ctx.lineTo(ubX, ubY);
            ctx.closePath();
            ctx.fill();
          }
        };

        if (rearMuzzle && tipZ > -10.5) drawMuzzle();

        /* plump corgi cranium & soft cheeks */
        ctx.fillStyle = COL.fur;
        ctx.beginPath(); ctx.ellipse(0, -0.3 - domeLift, rx, ry, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, 1.5, rx * 1.04, ry * 0.78, 0, 0, TAU); ctx.fill();

        /* merle head patches & tricolor tan cheeks (fully opaque; back of head stays solid coat colour) */
        if (COL.headPatches || (COL.tan && ct > -0.25)) {
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(0, -0.3 - domeLift, rx, ry, 0, 0, TAU);
          ctx.ellipse(0, 1.5, rx * 1.04, ry * 0.78, 0, 0, TAU);
          ctx.clip();
          if (COL.headPatches) {
            for (const p of COL.headPatches) {
              const [px, py0, pz0] = proj(p.x, p.y, ct < -0.25 ? -3.5 : 3.5);
              if (pz0 < -4) continue;
              ctx.fillStyle = p.c;
              ctx.beginPath();
              ctx.ellipse(px, py0, p.r * lerp(0.65, 1, clamp((pz0 + 4) / 8, 0, 1)), p.r * 0.9, 0, 0, TAU);
              ctx.fill();
            }
          }
          if (COL.tan && ct > -0.25) {
            /* warm tan cheeks & cute tan eyebrow pips on tricolor and merle */
            ctx.fillStyle = COL.tan;
            for (const side of [-1, 1]) {
              const [cx0, cy0, cz0] = proj(side * 6.4, 2.2 + py * 0.3, 4.2);
              if (cz0 > -2.5) {
                ctx.beginPath(); ctx.ellipse(cx0, cy0, 4.6, 3.8, 0, 0, TAU); ctx.fill();
              }
              const [bx0, by0, bz0] = proj(side * 3.8, -4.4 + py * 0.55, 7.6);
              if (bz0 > 1.2) {
                ctx.beginPath(); ctx.ellipse(bx0, by0, 1.6, 1.15, -side * 0.25, 0, TAU); ctx.fill();
              }
            }
          }
          ctx.restore();
        }

        /* smooth white forehead blaze running down between the eyes to the muzzle */
        const [blTopX, blTopY] = proj(0, -7.2 + py * 0.25, 5.2);
        const [blMidX, blMidY, blMidZ] = proj(0, -1.6 + py * 0.55, 8.8);
        if (blMidZ > 0.2) {
          const bwTop = lerp(1.5, 0.9, ay), bwBot = lerp(2.7, 1.5, ay);
          ctx.fillStyle = COL.white;
          ctx.beginPath();
          ctx.moveTo(blTopX - bwTop, blTopY);
          ctx.quadraticCurveTo(blTopX, blTopY - 1.2, blTopX + bwTop, blTopY);
          ctx.lineTo(blMidX + bwBot, blMidY + 2.4);
          ctx.lineTo(blMidX - bwBot, blMidY + 2.4);
          ctx.closePath();
          ctx.fill();
        }

        if (!rearMuzzle) drawMuzzle();

        /* panting mouth & cute bobbing pink tongue (or open bark mouth) */
        const openMouth = barking ? 1 : dog.pant;
        if (tipZ > -1) {
          if (openMouth > 0.12) {
            const bob = Math.sin(dog.pantPhase) * 0.75 * dog.pant;
            const mx = lerp(chinX, tipMidX, 0.35), my = lerp(chinY, tipMidY, 0.35) + 0.4;
            const mw = lerp(2.8, 2.2, ay) * openMouth;
            const mh = (barking ? 2.5 : 1.7) * openMouth;
            ctx.fillStyle = COL.mouth;
            ctx.beginPath();
            ctx.ellipse(mx, my, mw, mh, 0, 0, TAU);
            ctx.fill();

            if (!barking && dog.pant > 0.15) {
              const tLen = (3.4 + bob) * dog.pant;
              const tW = lerp(1.9, 1.55, ay) * dog.pant;
              ctx.fillStyle = COL.tongue;
              ctx.beginPath();
              ctx.moveTo(mx - tW, my);
              ctx.quadraticCurveTo(mx - tW * 1.05, my + tLen, mx, my + tLen + 0.9);
              ctx.quadraticCurveTo(mx + tW * 1.05, my + tLen, mx + tW, my);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = COL.tongueMid;
              ctx.lineWidth = 0.55;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(mx, my + 0.3);
              ctx.lineTo(mx, my + tLen * 0.75);
              ctx.stroke();
            }
          } else {
            /* thin short friendly smile line */
            ctx.strokeStyle = 'rgba(26,20,22,0.42)';
            ctx.lineWidth = 0.65;
            ctx.lineCap = 'round';
            if (ay < 0.32) {
              const [mLx, mLy] = proj(-2.0, 3.6 + py * 0.82, 12.2 * mz);
              const [mRx, mRy] = proj(2.0, 3.6 + py * 0.82, 12.2 * mz);
              ctx.beginPath();
              ctx.moveTo(mLx, mLy - 0.15);
              ctx.quadraticCurveTo(chinX, chinY - 0.2, mRx, mRy - 0.15);
              ctx.stroke();
            } else {
              const [m0x, m0y] = proj(st >= 0 ? -1.8 : 1.8, 3.65 + py * 0.82, 11.4 * mz);
              ctx.beginPath();
              ctx.moveTo(m0x, m0y - 0.1);
              ctx.quadraticCurveTo(lerp(m0x, chinX, 0.5), lerp(m0y, chinY, 0.5) + 0.45, chinX, chinY - 0.4);
              ctx.stroke();
            }
          }
        }

        /* plump rounded black nose */
        if (tipZ > -2) {
          const nw = lerp(2.55, 2.0, ay) * lerp(0.92, 1.0, age);
          const nx0 = lerp(tipTopX, tipMidX, 0.42), ny0 = lerp(tipTopY, tipMidY, 0.42);
          ctx.fillStyle = COL.nose;
          ctx.beginPath();
          ctx.ellipse(nx0, ny0, nw, 1.75 * lerp(0.92, 1.0, age), 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.40)';
          disc(nx0 - 0.45 * nw, ny0 - 0.5, 0.55);
        }

        /* two very faint short muzzle whiskers per visible side */
        ctx.strokeStyle = 'rgba(28,24,26,0.16)';
        ctx.lineWidth = 0.4;
        ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
          const [wx0, wy0, wz0] = proj(side * 2.4, 3.1 + py * 0.82, 11.2 * mz);
          if (wz0 < 3.2) continue;
          const [wx1, wy1] = proj(side * 6.4, 2.7 + py * 0.80, 14.2 * mz);
          const [wx2, wy2] = proj(side * 6.0, 3.9 + py * 0.80, 14.0 * mz);
          ctx.beginPath();
          ctx.moveTo(wx0, wy0 - 0.2); ctx.lineTo(wx1, wy1);
          ctx.moveTo(wx0, wy0 + 0.3); ctx.lineTo(wx2, wy2);
          ctx.stroke();
        }

        for (let i = 0; i < 2; i++) {
          const e = _ears[i];
          if (e.front) corgiEar(e.x, e.y, e.lean, e.sx, !e.bright, e.bright);
        }

        /* dark round friendly eyes (blue merle has one sky-blue eye!) */
        for (const side of [-1, 1]) {
          const [ex, ey, ez] = proj(side * 4.2, -1.5 + py * 0.76, 8.0);
          const vis = clamp((ez - 0.8) / 3.6, 0, 1);
          if (vis <= 0.05) continue;
          const sxE = lerp(0.42, 1, vis);
          const eyeCol = side < 0 ? COL.eyeL : COL.eyeR;

          if (dog.rainFlinch > 0.25) {
            /* eyes squeezed shut in a yelp-free cringe (> <) */
            const inDir = ay > 0.45 ? (st >= 0 ? 1 : -1) : -side;
            const w = 2.35 * sxE * eyeScale, h = 1.45 * eyeScale;
            ctx.strokeStyle = '#1b1614';
            ctx.lineWidth = 1.35;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - inDir * w, ey - h);
            ctx.lineTo(ex + inDir * w * 0.85, ey);
            ctx.lineTo(ex - inDir * w, ey + h);
            ctx.stroke();
          } else if (happy && dog.open < 0.45) {
            ctx.strokeStyle = '#1b1614';
            ctx.lineWidth = 1.3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - 2.3 * sxE * eyeScale, ey + 0.6);
            ctx.quadraticCurveTo(ex, ey - 1.6 * eyeScale, ex + 2.3 * sxE * eyeScale, ey + 0.6);
            ctx.stroke();
          } else if (dog.open > 0.14) {
            const erx = 2.65 * sxE * eyeScale, ery = 2.75 * dog.open * eyeScale;
            ctx.fillStyle = eyeCol;
            ctx.beginPath(); ctx.ellipse(ex, ey, erx, ery, 0, 0, TAU); ctx.fill();

            /* dark pupil center (distinct on blue merle eye, rich depth on brown eyes) */
            const pox = (st * 0.35 + dog.eyeX * 0.55) * sxE;
            const poy = dog.eyeY * 0.65 * dog.open;
            ctx.fillStyle = '#121012';
            ctx.beginPath(); ctx.ellipse(ex + pox, ey + poy, 1.35 * sxE * eyeScale, 1.45 * dog.open * eyeScale, 0, 0, TAU); ctx.fill();

            /* friendly dual catchlights */
            ctx.fillStyle = 'rgba(255,255,255,0.94)';
            disc(ex + (0.85 + pox * 0.25) * sxE * eyeScale, ey - 0.85 * dog.open * eyeScale, 0.72 * Math.sqrt(sxE) * lerp(1.16, 1.0, age));
            ctx.fillStyle = 'rgba(255,255,255,0.58)';
            disc(ex - 0.65 * sxE * eyeScale, ey + 0.75 * dog.open * eyeScale, 0.36 * Math.sqrt(sxE) * lerp(1.12, 1.0, age));
          } else {
            ctx.strokeStyle = '#1c1716';
            ctx.lineWidth = 1.15;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - 2.2 * sxE * eyeScale, ey);
            ctx.quadraticCurveTo(ex, ey + 1.5, ex + 2.2 * sxE * eyeScale, ey);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      /* tiny flat speech bubble for barking ('woof!' / 'huh?' / '!') */
      function drawBarkBubble(kx, ky, fs) {
        if (dog.barkT <= 0.02 || core.talking) return;
        const a = clamp(dog.barkT / 0.15, 0, 1);
        const pop = ease(clamp((0.56 - dog.barkT) / 0.10, 0, 1));
        const bx = kx + fs * 17, by = ky - 22 - (1 - pop) * 4;
        const txt = dog.barkText || barkWord();
        const rw = txt === '!' ? 11 : txt.length <= 4 ? 18 : 22, rh = 9.5;
        ctx.save();
        ctx.globalAlpha = a * 0.96;
        ctx.fillStyle = '#f7f3ec';
        /* universal flat rounded pill */
        const x0 = bx - rw, y0 = by - rh, w = rw * 2, h = rh * 2, rad = 7;
        ctx.beginPath();
        ctx.moveTo(x0 + rad, y0);
        ctx.lineTo(x0 + w - rad, y0);
        ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + rad);
        ctx.lineTo(x0 + w, y0 + h - rad);
        ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - rad, y0 + h);
        ctx.lineTo(x0 + rad, y0 + h);
        ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - rad);
        ctx.lineTo(x0, y0 + rad);
        ctx.quadraticCurveTo(x0, y0, x0 + rad, y0);
        ctx.closePath();
        ctx.fill();
        /* small pointer tail toward muzzle */
        ctx.beginPath();
        ctx.moveTo(bx - fs * 5, by + rh - 1);
        ctx.lineTo(bx - fs * 9, by + rh + 4.5);
        ctx.lineTo(bx - fs * 1, by + rh - 1);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#18161a';
        ctx.font = `700 10.5px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, bx, by + 0.5);
        ctx.restore();
      }

      /* procedural flat dust/fluff flecks during scramble runs, circle turns, skids, or full-body shake (zero heap allocs) */
      function drawMotionFlecks(bx, bz, mode) {
        ctx.fillStyle = mode === 'shake' ? COL.white : COL.dust;
        const count = mode === 'shake' ? 6 : mode === 'skid' ? 5 : 4;
        for (let i = 0; i < count; i++) {
          const u = (dog.st * (mode === 'shake' ? 3.2 : mode === 'skid' ? 3.8 : 2.9) + i * (1 / count)) % 1;
          let x, y, sz;
          if (mode === 'shake') {
            const ang = (i / count) * TAU + dog.st * 2;
            const r = 10 + u * 22;
            x = Math.cos(ang) * r;
            y = -18 * legHScale + Math.sin(ang) * r * 0.65;
            sz = 2.0 * (1 - u * 0.6);
          } else if (mode === 'skid') {
            const sd = Math.sign(dog.skidVx) || (bx >= 0 ? 1 : -1);
            x = (pz.sx + 4 + u * 16 + i * 2.5) * sd;
            y = -1.6 - Math.sin(Math.PI * u) * (5.5 + i * 1.3);
            sz = 1.9 - u * 0.8;
          } else {
            const trail = pz.hx - 4 - u * 24 - i * 3;
            x = trail * bx + (i - 1.5) * 3.0 * Math.abs(bz);
            y = -1.8 - Math.sin(Math.PI * u) * (6 + i * 1.6) - u * 5 * bz;
            sz = 1.8 - u * 0.7;
          }
          ctx.globalAlpha = (1 - u) * 0.75;
          ctx.fillRect(x - sz * 0.5, y - sz * 0.5, sz, sz);
        }
        ctx.globalAlpha = 1;
      }

      /* small flat coat-matched bandana (unlocked at fam >= 8) */
      function drawBandanaFront(nBx, nBy, nFx, nFy, kBx, kBy, kFx, kFy, sx, sy, bx, bz, bw) {
        if (!hasBandana) return;
        const ab = Math.abs(bx);
        const frontA = clamp((bz - 0.18) / 0.55, 0, 1);

        if (frontA > 0.55) {
          /* front / 3/4-front view: flat collar strip + crisp centered triangle bib on the white chest */
          const cx = lerp(sx + 3.5 * bx, sx, frontA);
          const cy = lerp(sy - 3.6, sy - 4.0, frontA);
          const halfW = lerp(5.8, bw * 0.88, frontA);
          const tipX = cx + 2.4 * bx * (1 - frontA);
          const tipY = cy + lerp(8.4, 10.2, frontA);
          ctx.fillStyle = COL.bandana;
          ctx.beginPath();
          ctx.moveTo(cx - halfW, cy - 0.8);
          ctx.quadraticCurveTo(cx, cy + 2.4, cx + halfW, cy - 0.8);
          ctx.lineTo(tipX, tipY);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = COL.bandanaDark;
          ctx.lineWidth = 1.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx - halfW * 0.92, cy - 0.5);
          ctx.quadraticCurveTo(cx, cy + 2.4, cx + halfW * 0.92, cy - 0.5);
          ctx.stroke();
          return;
        }

        /* side / 3/4-side view: flat collar band wrapping the neck + triangular front bib + tiny nape knot */
        const topX = lerp(nBx, kBx, 0.34), topY = lerp(nBy, kBy, 0.34);
        const botX = lerp(nFx, kFx, 0.44), botY = lerp(nFy, kFy, 0.44);
        const midX = lerp(topX, botX, 0.52) + 1.4 * bx;
        const midY = lerp(topY, botY, 0.52) + 1.8;
        const bibX = botX + 5.2 * bx, bibY = botY + 6.4;

        ctx.fillStyle = COL.bandana;
        ctx.beginPath();
        ctx.moveTo(topX, topY - 1.0);
        ctx.quadraticCurveTo(midX, midY - 1.2, botX + 1.4 * bx, botY - 0.6);
        ctx.lineTo(bibX, bibY);
        ctx.lineTo(botX - 2.6 * bx, botY + 3.0);
        ctx.quadraticCurveTo(midX - 1.0 * bx, midY + 2.4, topX - 0.8 * bx, topY + 2.2);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = COL.bandanaDark;
        ctx.lineWidth = 1.35;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(topX, topY - 0.4);
        ctx.quadraticCurveTo(midX, midY - 0.4, botX + 1.2 * bx, botY + 0.1);
        ctx.stroke();

        /* tiny knot & tail peeking at the nape in side view */
        if (ab > 0.35) {
          ctx.fillStyle = COL.bandanaDark;
          disc(topX - 1.2 * bx, topY + 0.4, 1.5);
          ctx.fillStyle = COL.bandana;
          ctx.beginPath();
          ctx.moveTo(topX - 1.6 * bx, topY + 0.2);
          ctx.lineTo(topX - 4.8 * bx, topY - 1.4);
          ctx.lineTo(topX - 3.6 * bx, topY + 1.8);
          ctx.closePath();
          ctx.fill();
        }
      }

      function drawBandanaBack(kx, ky, sx, sy, bw) {
        if (!hasBandana) return;
        const nx0 = lerp(kx, sx, 0.25), ny0 = ky + 4.4 * headScale;
        const hw = bw * 0.72;
        ctx.fillStyle = COL.bandana;
        ctx.beginPath();
        ctx.moveTo(nx0 - hw, ny0 - 1.6);
        ctx.quadraticCurveTo(nx0, ny0 + 2.0, nx0 + hw, ny0 - 1.6);
        ctx.lineTo(nx0 + hw * 0.9, ny0 + 1.8);
        ctx.quadraticCurveTo(nx0, ny0 + 5.2, nx0 - hw * 0.9, ny0 + 1.8);
        ctx.closePath();
        ctx.fill();

        /* little flat tied knot & fluttering tails on the back of the neck */
        const flut = Math.sin(dog.phase * TAU * 2) * 1.1;
        ctx.fillStyle = COL.bandanaDark;
        disc(nx0, ny0 + 2.4, 1.8);
        ctx.fillStyle = COL.bandana;
        ctx.beginPath();
        ctx.moveTo(nx0 - 0.8, ny0 + 2.8);
        ctx.lineTo(nx0 - 4.6, ny0 + 5.6 + flut);
        ctx.lineTo(nx0 - 2.2, ny0 + 6.8 + flut);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(nx0 + 0.8, ny0 + 2.8);
        ctx.lineTo(nx0 + 4.8, ny0 + 5.4 - flut);
        ctx.lineTo(nx0 + 2.4, ny0 + 6.8 - flut);
        ctx.closePath();
        ctx.fill();
      }

      /* dedicated upside-down corgi renderer for bellyRub (wiggling, hearts) & sleepBelly (limp paws, z's) */
      function drawBellyUp(bf, sleeping) {
        const fs = bf >= 0 ? 1 : -1;
        const br = Math.sin(dog.br) * 0.45;
        const rock = sleeping ? br * 0.025 : Math.sin(dog.st * 11) * 0.08;
        const wiggle = sleeping ? 0 : Math.sin(dog.st * 14) * 2.8;
        const sp = spineScale, lh = lowHScale;

        ctx.save();
        ctx.scale(fs, 1);

        /* ground shadow */
        ctx.fillStyle = COL.shadow;
        ctx.beginPath();
        ctx.ellipse(2 * sp, 1.2, 27 * sp, 3.2, 0, 0, TAU);
        ctx.fill();

        ctx.translate(0, -10 * lh);
        ctx.rotate(rock);

        /* far legs sticking up into the air (bent gently, paddling in bellyRub, limp in sleepBelly) */
        const drawAirLeg = (bx0, by0, far, phaseOff, back) => {
          const upperCol = far ? (COL.tanFar || COL.far) : (COL.tan || COL.fur);
          const sockCol = far ? COL.whiteFar : COL.white;
          const kick = sleeping ? Math.sin(dog.br + phaseOff) * 0.5 : Math.sin(dog.st * 15 + phaseOff) * 3.8;
          const curl = back ? -1 : 1;
          const kx0 = bx0 + curl * (3.2 + kick * 0.35) * legHScale, ky0 = by0 - (7.8 - kick * 0.3) * legHScale;
          const px0 = kx0 + curl * (4.0 + kick * 0.45) * legHScale, py0 = ky0 - (4.4 - (sleeping ? 2.4 : kick * 0.35)) * legHScale;

          ctx.strokeStyle = upperCol;
          ctx.lineWidth = (far ? 5.2 : 5.8) * lerp(0.95, 1, age);
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(bx0, by0); ctx.lineTo(kx0, ky0); ctx.stroke();

          ctx.strokeStyle = sockCol;
          ctx.lineWidth = (far ? 4.2 : 4.6) * lerp(1.08, 1, age);
          ctx.beginPath(); ctx.moveTo(kx0, ky0); ctx.lineTo(px0, py0); ctx.stroke();

          ctx.fillStyle = sockCol;
          ctx.beginPath(); ctx.ellipse(px0 + curl * 1.4, py0 + (sleeping ? 1.2 : 0), 3.3 * pawScale, 2.2 * pawHScale, curl * 0.35, 0, TAU); ctx.fill();
        };

        drawAirLeg(-14 * sp, -4 * lh, true, 0.5, true);
        drawAirLeg(11 * sp, -4 * lh, true, 2.4, false);

        /* little Pembroke nub peeking on the rear */
        ctx.fillStyle = COL.fur;
        disc(-22.5 * sp, 1.5 * lh + wiggle * 0.25, 3.4 * bodyWScale);

        /* upside-down loaf body: coat back resting on the floor, soft white belly facing UP! */
        const rxB = 21.5 * sp, ryB = (9.6 + br * 0.4) * lh;
        const bodyPath = () => {
          ctx.beginPath();
          ctx.ellipse(0, 0, rxB, ryB, 0, 0, TAU);
        };
        ctx.fillStyle = COL.fur;
        bodyPath();
        ctx.fill();

        ctx.save();
        bodyPath();
        ctx.clip();
        /* darker coat resting along ground */
        if (coatName === 'sable') {
          const bellyBack = () => {
            ctx.beginPath();
            ctx.ellipse(0, 0, rxB, ryB, 0, Math.PI * 0.12, Math.PI * 0.88);
          };
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#a75928'; ctx.lineWidth = 8.4 * lh; bellyBack(); ctx.stroke();
          ctx.strokeStyle = '#7c3f20'; ctx.lineWidth = 5.0 * lh; bellyBack(); ctx.stroke();
          ctx.strokeStyle = '#4b2618'; ctx.lineWidth = 2.4 * lh; bellyBack(); ctx.stroke();
        } else {
          ctx.fillStyle = COL.back;
          ctx.beginPath();
          ctx.ellipse(0, 6.2 * lh, 22 * sp, 6.2 * lh, 0, 0, TAU);
          ctx.fill();
        }
        if (COL.patches) {
          for (const p of COL.patches) {
            ctx.fillStyle = p.c;
            ctx.beginPath(); ctx.ellipse((-14 + p.t * 28) * sp, 3.5 * lh, 6.5 * sp, 4.5 * lh, 0, 0, TAU); ctx.fill();
          }
        }
        /* big soft white belly facing up */
        ctx.fillStyle = COL.white;
        ctx.beginPath();
        ctx.ellipse(1.5 * sp, (-5.2 - br * 0.25) * lh, 17.8 * sp, (6.8 + br * 0.25) * lh, 0, 0, TAU);
        ctx.fill();
        ctx.restore();

        /* bandana resting neatly across upturned chest when fam >= 8 */
        if (hasBandana) {
          ctx.fillStyle = COL.bandana;
          ctx.beginPath();
          ctx.moveTo(15.2 * sp, -7.8 * lh);
          ctx.lineTo(17.8 * sp, 3.2 * lh);
          ctx.lineTo(13.8 * sp, 4.0 * lh);
          ctx.lineTo(8.8 * sp, -5.6 * lh);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = COL.bandanaDark;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(15.2 * sp, -7.2 * lh);
          ctx.lineTo(17.0 * sp, 3.2 * lh);
          ctx.stroke();
        }

        /* near legs kicking happily (bellyRub) or drooping limply (sleepBelly) */
        drawAirLeg(-11 * sp, -3 * lh, false, 3.6, true);
        drawAirLeg(14 * sp, -3 * lh, false, 5.5, false);

        /* head resting back on the ground, big ears splayed out sideways */
        ctx.save();
        ctx.translate(21.5 * sp, 0.2 * lh);
        ctx.rotate(sleeping ? 0.28 : 0.14 + Math.sin(dog.st * 11) * 0.06);
        if (headScale !== 1) ctx.scale(headScale, headScale);

        /* splayed ears resting neatly along the floor (never clipping below ground) */
        corgiEar(-4.5, 2.0, -1.45, 0.90, false, false);
        corgiEar(1.0, 3.2, 1.68, 0.85, true, false);

        /* plump head */
        ctx.fillStyle = COL.fur;
        ctx.beginPath(); ctx.ellipse(0, 0, 9.6, 8.2 * headRound, 0, 0, TAU); ctx.fill();
        if (COL.tan) {
          ctx.fillStyle = COL.tan;
          ctx.beginPath(); ctx.ellipse(1.8, -1.5, 5.2, 4.2, 0, 0, TAU); ctx.fill();
        }
        /* white upturned muzzle & blaze */
        ctx.fillStyle = COL.white;
        ctx.beginPath(); ctx.ellipse(4.8 * muzzleScale, -3.4, 5.4 * muzzleScale, 4.2, -0.35, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-0.5, -2.5, 2.2, 4.8, -0.5, 0, TAU); ctx.fill();

        /* black nose pointing up */
        ctx.fillStyle = COL.nose;
        ctx.beginPath(); ctx.ellipse(8.2 * muzzleScale, -5.8, 2.3, 1.7, -0.3, 0, TAU); ctx.fill();

        if (sleeping) {
          /* peaceful closed eyes & soft sleeping smile */
          ctx.strokeStyle = '#1b1614';
          ctx.lineWidth = 1.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-1.8, -1.2); ctx.quadraticCurveTo(0.2, 0.4, 2.2, -1.0);
          ctx.moveTo(3.4, -3.4);  ctx.quadraticCurveTo(5.0, -2.1, 6.6, -3.5);
          ctx.stroke();
        } else if (dog.rainFlinch > 0.25) {
          /* squeezed-shut cringe eyes during talking-while-belly-up light flinch */
          ctx.strokeStyle = '#1b1614';
          ctx.lineWidth = 1.35;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(-1.4, -2.0); ctx.lineTo(0.8, -0.8); ctx.lineTo(-1.4, 0.4);
          ctx.moveTo(6.2, -4.2);  ctx.lineTo(4.0, -3.0); ctx.lineTo(6.2, -1.8);
          ctx.stroke();
        } else {
          /* happy smiling ^ eyes + pink lolling tongue */
          ctx.strokeStyle = '#1b1614';
          ctx.lineWidth = 1.3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-1.6, -0.6); ctx.quadraticCurveTo(0.4, -2.4, 2.4, -0.6);
          ctx.moveTo(3.4, -2.8);  ctx.quadraticCurveTo(5.0, -4.4, 6.6, -2.8);
          ctx.stroke();

          ctx.fillStyle = COL.mouth;
          ctx.beginPath(); ctx.ellipse(6.2 * muzzleScale, -2.2, 2.4, 1.6, -0.25, 0, TAU); ctx.fill();
          ctx.fillStyle = COL.tongue;
          ctx.beginPath();
          ctx.ellipse(7.2 * muzzleScale, -0.6 + Math.sin(dog.pantPhase) * 0.45, 2.0, 2.6, 0.35, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
        ctx.restore();
      }

      /* curled side-sleeping corgi: oval loaf, fluffy rump + nub, tucked white paws, head on paws, closed eyes */
      function drawSideSleep(bf) {
        const fs = bf >= 0 ? 1 : -1;
        const br = Math.sin(dog.br) * 0.42;
        const sp = spineScale, lh = lowHScale;

        ctx.save();
        ctx.scale(fs, 1);

        ctx.fillStyle = COL.shadow;
        ctx.beginPath();
        ctx.ellipse(-1 * sp, 1.2, 24 * sp, 3.1, 0, 0, TAU);
        ctx.fill();

        /* little Pembroke nub clearly visible on the back curve */
        ctx.fillStyle = COL.fur;
        disc(-19.5 * sp, -12.2 * lh + br * 0.2, 3.6 * bodyWScale);

        const ovalPath = () => {
          ctx.beginPath();
          ctx.ellipse(-2.0 * sp, -10.2 * lh + br * 0.25, 18.2 * sp, (9.8 + br * 0.38) * lh, 0, 0, TAU);
        };
        ctx.fillStyle = COL.fur;
        ovalPath();
        ctx.fill();

        ctx.save();
        ovalPath();
        ctx.clip();
        if (coatName === 'sable') {
          const sleepBack = () => {
            ctx.beginPath();
            ctx.ellipse(-2.0 * sp, -10.2 * lh + br * 0.25, 18.2 * sp, (9.8 + br * 0.38) * lh, 0, -Math.PI * 0.90, -Math.PI * 0.14);
          };
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#a75928'; ctx.lineWidth = 8.4 * lh; sleepBack(); ctx.stroke();
          ctx.strokeStyle = '#7c3f20'; ctx.lineWidth = 5.0 * lh; sleepBack(); ctx.stroke();
          ctx.strokeStyle = '#4b2618'; ctx.lineWidth = 2.4 * lh; sleepBack(); ctx.stroke();
        } else {
          ctx.fillStyle = COL.back;
          ctx.beginPath();
          ctx.ellipse(-3.2 * sp, -15.6 * lh + br * 0.2, 16.8 * sp, 5.4 * lh, -0.06, 0, TAU);
          ctx.fill();
        }
        if (COL.patches) {
          for (const p of COL.patches) {
            ctx.fillStyle = p.c;
            ctx.beginPath(); ctx.ellipse((-14 + p.t * 24) * sp, -12.5 * lh, 5.8 * sp, 4.4 * lh, 0, 0, TAU); ctx.fill();
          }
        }
        /* white fluffy britches & curled belly edge */
        ctx.fillStyle = COL.white;
        ctx.beginPath(); ctx.ellipse(-17.8 * sp, -6.5 * lh, 5.2 * sp, 5.6 * lh, 0.2, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, -1.6 * lh, 14.5 * sp, 3.8 * lh, 0, 0, TAU); ctx.fill();
        ctx.restore();

        if (hasBandana) {
          ctx.fillStyle = COL.bandana;
          ctx.beginPath();
          ctx.ellipse(9.2 * sp, -10.5 * lh, 3.4, 6.2 * lh, 0.3, 0, TAU);
          ctx.fill();
        }

        /* tucked white front paws resting along the floor under the chin */
        const pry = 2.0 * pawHScale;
        ctx.fillStyle = COL.whiteFar;
        ctx.beginPath(); ctx.ellipse(15.2 * sp, -pry, 4.2 * pawScale, pry, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = COL.white;
        ctx.beginPath(); ctx.ellipse(12.2 * sp, -pry - 0.1, 4.5 * pawScale, pry * 1.05, 0, 0, TAU); ctx.fill();
        ctx.restore();

        /* head resting snugly on the tucked paws (eyes closed) */
        head(11.5 * sp * fs, -11.4 * lh + br * 0.25);
      }

      /* the bury game's dirt, drawn behind the corgi in canvas px around its world spot: the hole while
         digging, a small mound while the cursor lies buried (fading out after), and the flicked soil specks */
      const SOIL = '#7b5a3c', SOIL_LIGHT = '#a07a52', SOIL_DARK = '#2e2119';
      function drawBuryGround(s) {
        if (dog.moundAlpha > 0.01 && (dog.moundA > 0.01 || dog.holeA > 0.01)) {
          const mx = OX + dog.buryX - dog.x, my = OY + dog.buryY - dog.y;
          ctx.save();
          ctx.globalAlpha = dog.moundAlpha;
          const pile = Math.max(dog.moundA, dog.holeA * 0.55);
          if (pile > 0.01) {
            const rw = (7 + 7 * pile) * s, rh = (1.5 + 5.5 * pile) * s, gy = my + 1.5 * s;
            ctx.fillStyle = SOIL;
            ctx.beginPath(); ctx.ellipse(mx, gy, rw, rh, 0, Math.PI, TAU); ctx.fill();
            ctx.fillStyle = SOIL_LIGHT;
            ctx.beginPath(); ctx.ellipse(mx - rw * 0.22, gy - rh * 0.5, rw * 0.45, rh * 0.3, -0.15, 0, TAU); ctx.fill();
            ctx.fillStyle = SOIL_DARK;
            const z = 1.3 * s;
            ctx.fillRect(mx + rw * 0.35, gy - rh * 0.35, z, z);
            ctx.fillRect(mx - rw * 0.55, gy - rh * 0.2, z, z);
            ctx.fillRect(mx + rw * 0.05, gy - rh * 0.75, z, z);
          }
          if (dog.holeA > 0.01) {
            ctx.fillStyle = SOIL_DARK;
            ctx.beginPath(); ctx.ellipse(mx, my + 0.5 * s, 7.5 * s * dog.holeA, 2.4 * s * dog.holeA, 0, 0, TAU); ctx.fill();
          }
          ctx.restore();
        }
        for (let i = 0; i < _soil.length; i++) {
          const p = _soil[i];
          if (!p.on) continue;
          const z = p.sz * s;
          ctx.globalAlpha = clamp((p.life - p.t) / 0.25, 0, 1) * 0.95;
          ctx.fillStyle = p.c ? SOIL_LIGHT : SOIL;
          ctx.fillRect(OX + p.x - dog.x - z * 0.5, OY + p.y - dog.y - z * 0.5, z, z);
        }
        ctx.globalAlpha = 1;
      }

      function draw(_, s) {
        const in360 = dog.inCircle;
        const bx = in360 ? dog.circBx : clamp(dog.f, -1, 1);
        const bz = in360 ? dog.circBz : Math.sqrt(Math.max(0, 1 - bx * bx));
        const bf = bx, ab = Math.abs(bx), cb = Math.abs(bz);
        const fs = bx >= 0 ? 1 : -1;
        const dScale = in360 ? (1 + 0.12 * dog.circDepth) : 1;

        drawBuryGround(s);

        ctx.save();
        ctx.translate(OX, OY + dog.circY);
        ctx.scale(s * dScale, s * dScale);

        /* belly-up states (bellyRub & sleepBelly) */
        if (dog.bellyRoll > 0.45) {
          drawBellyUp(bf, dog.state === 'sleepBelly');
          ctx.restore();
          return;
        }

        /* curled side-sleep state */
        if (dog.state === 'sleep' && pz.legs < 0.45) {
          drawSideSleep(bf);
          ctx.restore();
          return;
        }

        /* ground shadow (on the floor plane beneath the paws) */
        if (!FLIGHT.has(dog.state)) {
          ctx.fillStyle = COL.shadow;
          const airShrink = clamp(1 - dog.air / 45, 0.55, 1);
          const shW = lerp(16.5, 30, ab) * spineScale * (pz.sit > 0.5 ? 0.72 : pz.sploot > 0.5 ? 1.15 : 1) * airShrink;
          const shX = pz.sit > 0.5 ? -1.5 * bf : ((pz.hx + pz.sx) * 0.5) * bf;
          ctx.beginPath();
          ctx.ellipse(shX, 1.2 + dog.air / (s * dScale), shW, 3.2 * airShrink, 0, 0, TAU);
          ctx.fill();
        }

        /* inward banking lean during the circle run (pivoted at ground contact so paws stay planted!) */
        if (Math.abs(dog.circBank) > 0.003) {
          ctx.rotate(dog.circBank);
        }

        /* whole-body rotation during jumps, playBounce, skids, or fast scrambles (keeps spine length constant!) */
        if (Math.abs(dog.bodyRot) > 0.004) {
          const pivX = ((pz.hx + pz.sx) * 0.5) * bf, pivY = (pz.hy + pz.sy) * 0.5;
          ctx.translate(pivX, pivY);
          ctx.rotate(dog.bodyRot * fs);
          ctx.translate(-pivX, -pivY);
        }

        const by = dog.bob;
        const bw = pz.bw * (1 + 0.028 * Math.sin(dog.br));
        const wig = dog.wigAmp * Math.sin(dog.wigPhase) * (dog.state === 'playBow' || dog.state === 'greetBow' ? 1.45 : 1);
        const shR = dog.shakeAmt * Math.sin(dog.shakePhase - 1.6) * 2.2;
        const shS = dog.shakeAmt * Math.sin(dog.shakePhase - 0.8) * 1.6;
        const pY = in360 ? 0.085 : 0;

        const hx = pz.hx * bf + wig * 1.8 * cb + shR * 0.35;
        const hy = pz.hy + by + wig * 1.15 + pz.hx * bz * pY;
        const sx = pz.sx * bf + shS * 0.35;
        const sy = pz.sy + by + pz.sx * bz * pY;
        const flOv = dog.state !== 'rainFlinch' ? dog.rainFlinch : 0;
        const flDrop = flOv > 0.005 ? Math.min(7.2, Math.max(0, -pz.ky - 11.5)) * flOv : 0;
        const kx = (pz.kx - flOv * 2.8) * bf;
        const ky = pz.ky + by * 0.6 + pz.kx * bz * pY * 0.75 + flDrop;
        const F = feet(), legsOn = pz.legs > 0.3;
        const midDepth = ((pz.hx + pz.sx) * 0.5) * bz;

        /* in a sit, front legs drop straight from the chest under the head */
        const fzNear = pz.sx + pz.sit * 3.8 * spineScale, fzFar = pz.sx + pz.sit * 5.6 * spineScale;
        const fySit = sy + pz.sit * 7.2 * legHScale;
        const latScale = lerp(0.90, 1.0, age);
        if (legsOn) {
          _legs[0].z0 = pz.hx;  _legs[0].y0 = hy;    _legs[0].f = F.bf; _legs[0].lat = 5.2 * latScale;
          _legs[1].z0 = fzFar;  _legs[1].y0 = fySit; _legs[1].f = F.ff; _legs[1].lat = 4.8 * latScale;
          _legs[2].z0 = pz.hx;  _legs[2].y0 = hy;    _legs[2].f = F.bn; _legs[2].lat = 5.2 * latScale;
          _legs[3].z0 = fzNear; _legs[3].y0 = fySit; _legs[3].f = F.fn; _legs[3].lat = 4.8 * latScale;
          for (let i = 0; i < 4; i++) {
            const L = _legs[i];
            const zMid = (L.z0 + L.f[0]) * 0.5;
            L.depth = zMid * bz - L.side * L.lat * bf;
            L.x0 = L.z0 * bf + L.side * L.lat * bz;
            L.x1 = L.f[0] * bf + L.side * L.lat * bz;
            L.y1 = L.f[1] + (in360 ? L.f[0] * bz * 0.045 : 0);
            L.near = L.depth >= midDepth;
            _legDraw[i] = L;
          }
          _legDraw.sort((a, b) => a.depth - b.depth);
        }

        const headBehind = in360 && bz < -0.52;
        const rumpFront = in360 && bz < -0.38;

        /* far legs (occlude a far hind leg when it sits behind the front chest after the front apex) */
        if (legsOn) {
          for (let i = 0; i < 4; i++) {
            const L = _legDraw[i];
            if (L.near) continue;
            if (in360 && bz > 0.40 && L.back && (Math.abs(L.x0 - sx) < bw * 0.90 || (Math.abs(L.x1 - sx) < bw * 0.85 && L.y1 < -2.5))) continue;
            if (L.back && pz.sploot > 0.45) splootHindLeg(hx, hy, false, bf, cb, L.side);
            else if (L.back && pz.sit > 0.55) foldedHindLeg(hx, hy, false, bf, cb, L.side);
            else leg(L.x0, L.y0, L.x1, L.y1, false, L.back, bf);
          }
        }

        /* long, low, sturdy corgi loaf torso (single unified silhouette so fills & markings are fully opaque) */
        const ax = sx - hx, ay = sy - hy, rawLen = Math.hypot(ax, ay), len = rawLen || 1;
        const ux = rawLen > 0.001 ? ax / rawLen : fs, uy = rawLen > 0.001 ? ay / rawLen : 0;
        const nx = uy * fs, ny = -ux * fs;
        const hr = bw * (1.08 + 0.14 * pz.sit), sr = bw * 1.05;
        const standing = clamp(pz.legs, 0, 1) * (1 - pz.sit) * (1 - pz.sploot);
        const backDip = (-0.5 - 1.6 * pz.reach) * ab * standing + 0.9 * (1 - standing) * ab;
        const bellyTuck = 0.8 * ab * standing; /* corgis are sturdy loaves, minimal tuck */
        const midR = (hr + sr) * 0.5;
        const dorsalOff = lerp(bw + backDip, midR + 0.6, pz.sit);
        const ventralOff = lerp(bw - bellyTuck, midR + 0.2, pz.sit);
        const angTop = Math.atan2(ny, nx), angBot = Math.atan2(-ny, -nx);
        const ccw = fs < 0;

        /* Pembroke tiny nub behind rump (front/side views; drawn on top of rump in back view below) */
        if (!rumpFront) {
          const tuck = dog.rainTailTuck;
          const nubX = hx - (hr * lerp(0.92, 0.78, tuck)) * bf + wig * 2.2 * cb;
          const nubY = hy + lerp(-hr * lerp(0.34, 0.22, pz.sit), hr * 0.30, tuck) + wig * 2.1;
          const nubSc = lerp(1, 0.82, tuck);
          ctx.save();
          ctx.translate(nubX, nubY);
          ctx.rotate((wig * 0.45 + tuck * 0.65) * fs);
          ctx.fillStyle = COL.fur;
          ctx.beginPath(); ctx.ellipse(-1.2 * bf, -0.5, 3.6 * bodyWScale * nubSc, 2.7 * bodyWScale * nubSc, lerp(-0.3, 0.45, tuck) * bf, 0, TAU); ctx.fill();
          ctx.fillStyle = COL.white;
          ctx.beginPath(); ctx.ellipse(-1.4 * bf, 0.8, 2.1 * bodyWScale * nubSc, 1.2 * bodyWScale * nubSc, 0, 0, TAU); ctx.fill();
          ctx.restore();
        }

        /* neck geometry */
        const nBx = sx + nx * (sr * 0.88) - ux * 2.5, nBy = sy + ny * (sr * 0.88) - uy * 2.5;
        const nFx = sx - nx * (sr * 0.64) + ux * 5.6, nFy = sy - ny * (sr * 0.64) + uy * 5.6;
        const kBx = kx - 5.2 * bf, kBy = ky + 2.2;
        const kFx = kx + 4.0 * bf, kFy = ky + 4.0;
        const drawNeck = () => {
          ctx.fillStyle = COL.fur;
          if (ab < 0.45) {
            /* plush centered neck column at front/back apexes so neck never pinches */
            ctx.beginPath();
            ctx.ellipse((sx + kx) * 0.5, (sy + ky) * 0.5 + 1.0, bw * 0.72, Math.hypot(kx - sx, ky - sy) * 0.56 + 3.0, 0, 0, TAU);
            ctx.fill();
            return;
          }
          const neckPath = () => {
            ctx.beginPath();
            ctx.moveTo(nBx, nBy);
            ctx.quadraticCurveTo(lerp(nBx, kBx, 0.45) + 1.4 * bf, lerp(nBy, kBy, 0.52) + 1.0, kBx, kBy);
            ctx.lineTo(kFx, kFy);
            ctx.quadraticCurveTo(lerp(kFx, nFx, 0.5) + 2.2 * bf, lerp(kFy, nFy, 0.45), nFx, nFy);
            ctx.closePath();
          };
          ctx.fillStyle = COL.fur;
          neckPath();
          ctx.fill();

          if (coatName === 'sable') {
            ctx.save();
            neckPath();
            ctx.clip();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            const napeEdge = () => {
              ctx.beginPath();
              ctx.moveTo(nBx, nBy);
              ctx.quadraticCurveTo(lerp(nBx, kBx, 0.45) + 1.4 * bf, lerp(nBy, kBy, 0.52) + 1.0, kBx, kBy);
            };
            ctx.strokeStyle = '#a75928'; ctx.lineWidth = bw * 0.72; napeEdge(); ctx.stroke();
            ctx.strokeStyle = '#7c3f20'; ctx.lineWidth = bw * 0.42; napeEdge(); ctx.stroke();
            ctx.strokeStyle = '#4b2618'; ctx.lineWidth = bw * 0.20; napeEdge(); ctx.stroke();
            ctx.restore();
          }
        };

        /* when running away (back / 3/4-rear view), head & nape sit behind the shoulders and plump rump */
        if (headBehind) {
          drawNeck();
          head(kx, ky);
          drawBandanaBack(kx, ky, sx, sy, bw);
        } else {
          drawNeck();
        }

        const torsoPath = () => {
          const hTx = hx + nx * hr, hTy = hy + ny * hr, sTx = sx + nx * sr, sTy = sy + ny * sr;
          const hBx = hx - nx * hr, hBy = hy - ny * hr;
          const mx = (hx + sx) * 0.5, my = (hy + sy) * 0.5;
          ctx.beginPath();
          ctx.moveTo(hTx, hTy);
          ctx.quadraticCurveTo(mx + nx * dorsalOff, my + ny * dorsalOff, sTx, sTy);
          ctx.arc(sx, sy, sr, angTop, angBot, ccw);
          ctx.quadraticCurveTo(mx - nx * ventralOff, my - ny * ventralOff, hBx, hBy);
          ctx.arc(hx, hy, hr, angBot, angTop, ccw);
          ctx.closePath();
        };

        ctx.fillStyle = COL.fur;
        torsoPath();
        ctx.fill();

        /* single-pass clipped torso coat markings on top of opaque body fill (100% opaque, geometry-blended) */
        {
          const sideT = clamp((ab - 0.15) / 0.25, 0, 1);
          const rawDx = lerp(0, nx, sideT), rawDy = lerp(-1, ny, sideT);
          const dLen = Math.hypot(rawDx, rawDy) || 1;
          const dnx = rawDx / dLen, dny = rawDy / dLen;
          const dAng = Math.atan2(dnx, -dny);

          ctx.save();
          torsoPath();
          ctx.clip();

          if (coatName === 'sable') {
            if (ab > 0.30) {
              /* soft sable-tipped band hugging the outer dorsal line from rump to shoulder, fading into the red */
              const angRear = angTop - fs * 0.78;
              const angFront = angTop + fs * 0.56;
              const mx = (hx + sx) * 0.5, my = (hy + sy) * 0.5;
              const sTx = sx + nx * sr, sTy = sy + ny * sr;
              const dorsalEdge = () => {
                ctx.beginPath();
                ctx.arc(hx, hy, hr, angRear, angTop, ccw);
                ctx.quadraticCurveTo(mx + nx * dorsalOff, my + ny * dorsalOff, sTx, sTy);
                ctx.arc(sx, sy, sr, angTop, angFront, ccw);
              };
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.strokeStyle = '#a75928'; ctx.lineWidth = bw * 0.92; dorsalEdge(); ctx.stroke();
              ctx.strokeStyle = '#7c3f20'; ctx.lineWidth = bw * 0.56; dorsalEdge(); ctx.stroke();
              ctx.strokeStyle = '#4b2618'; ctx.lineWidth = bw * 0.26; dorsalEdge(); ctx.stroke();
            } else {
              const cxT = (hx + sx) * 0.5, cyT = Math.min(hy, sy);
              ctx.fillStyle = '#a75928';
              ctx.beginPath(); ctx.ellipse(cxT, cyT - bw * 0.48, bw * 1.02, bw * 0.64, 0, 0, TAU); ctx.fill();
              ctx.fillStyle = '#7c3f20';
              ctx.beginPath(); ctx.ellipse(cxT, cyT - bw * 0.62, bw * 0.88, bw * 0.46, 0, 0, TAU); ctx.fill();
              ctx.fillStyle = '#4b2618';
              ctx.beginPath(); ctx.ellipse(cxT, cyT - bw * 0.76, bw * 0.70, bw * 0.30, 0, 0, TAU); ctx.fill();
            }
          } else {
            /* opaque dorsal saddle */
            ctx.fillStyle = COL.back;
            const tMx = (hx + sx) * 0.5 + dnx * (bw * 0.62), tMy = (hy + sy) * 0.5 + dny * (bw * 0.62);
            ctx.beginPath();
            ctx.ellipse(tMx, tMy, Math.max(bw * 0.95, len * 0.54), bw * (coatName === 'tricolor' ? 0.62 : 0.44), dAng, 0, TAU);
            ctx.fill();
          }

          /* blue merle dark patches */
          if (COL.patches && ab > 0.14) {
            const pScale = clamp((ab - 0.14) / 0.32, 0, 1);
            for (const p of COL.patches) {
              ctx.fillStyle = p.c;
              const px = hx + ax * p.t + dnx * bw * p.n, py0 = hy + ay * p.t + dny * bw * p.n;
              ctx.beginPath();
              ctx.ellipse(px, py0, Math.max(4, len * p.w) * pScale, bw * p.h * pScale, dAng, 0, TAU);
              ctx.fill();
            }
          }

          /* tricolor warm tan flank/haunch trim */
          if (coatName === 'tricolor' && COL.tan && ab > 0.14) {
            const tScale = clamp((ab - 0.14) / 0.32, 0, 1);
            ctx.fillStyle = COL.tan;
            const fMx = (hx + sx) * 0.5 - dnx * (bw * 0.48), fMy = (hy + sy) * 0.5 - dny * (bw * 0.48);
            ctx.beginPath();
            ctx.ellipse(fMx, fMy, Math.max(3, len * 0.44) * tScale, bw * 0.30 * tScale, dAng, 0, TAU);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(
              hx + lerp(-2, 1.5, pz.sit) * bf,
              hy + lerp(2.8, 3.8, pz.sit),
              lerp(6.2, 5.2, pz.sit) * tScale,
              lerp(5.2, 4.4, pz.sit) * tScale,
              0, 0, TAU
            );
            ctx.fill();
          }

          /* crisp opaque white underbelly */
          ctx.fillStyle = COL.white;
          const bMx = (hx + sx) * 0.5 - dnx * (bw * 0.80), bMy = (hy + sy) * 0.5 - dny * (bw * 0.80);
          ctx.beginPath();
          ctx.ellipse(bMx, bMy, Math.max(bw * 0.72, len * 0.54), bw * lerp(0.42, 0.38, pz.sit), dAng, 0, TAU);
          ctx.fill();

          /* fluffy white corgi butt "britches" inside torso silhouette (tucked neatly in sit) */
          if (ab > 0.16 && !rumpFront) {
            const brScale = clamp((ab - 0.16) / 0.30, 0, 1);
            ctx.fillStyle = COL.white;
            ctx.beginPath();
            ctx.ellipse(
              hx - (hr * lerp(0.58, 0.52, pz.sit)) * bf + wig * 1.4 * cb,
              hy + lerp(2.2, 5.2, pz.sit) + wig * 0.9,
              hr * lerp(0.46, 0.34, pz.sit) * brScale,
              hr * lerp(0.62, 0.42, pz.sit) * brScale,
              0.22 * bf, 0, TAU
            );
            ctx.fill();
          }

          ctx.restore();
        }

        /* big fluffy white corgi chest ruff & neck collar (front/side views, fully opaque) */
        if (!headBehind) {
          const tuck = bz < 0 ? clamp(1 + bz / 0.52, 0, 1) : 1;
          ctx.fillStyle = COL.white;
          ctx.beginPath();
          ctx.moveTo(kFx - 1.5 * bf, kFy + 0.2);
          ctx.quadraticCurveTo(lerp(kFx, nFx, 0.45) + lerp(1.0, 4.4, tuck) * bf, lerp(kFy, nFy, 0.5) + 2.0, sx + lerp(3.4, 6.4, tuck) * bf, sy + lerp(6.8, 12.2, pz.sit));
          ctx.quadraticCurveTo(sx - 0.5 * bf, sy + lerp(6.2, 9.8, pz.sit), lerp(kFx, sx, 0.55) - lerp(0.8, 2.2, tuck) * bf, lerp(kFy, sy, 0.55) + 2.4);
          ctx.closePath();
          ctx.fill();

          /* plush front-view chest ruff bib when turning straight toward the viewer */
          if (bz > 0.2) {
            const fBib = clamp((bz - 0.2) / 0.5, 0, 1);
            ctx.beginPath();
            ctx.ellipse(sx, sy + 2.0, lerp(4.2, bw * 0.92, fBib), bw * 0.88, 0, 0, TAU);
            ctx.fill();
          }

          /* white neck collar wrap behind the cheek */
          ctx.beginPath();
          ctx.ellipse(lerp(sx, kx, 0.45) - 1.8 * bf, lerp(sy, ky, 0.45) + 1.8, lerp(2.2, 4.2, tuck), 5.2, -0.35 * bf, 0, TAU);
          ctx.fill();

          drawBandanaFront(nBx, nBy, nFx, nFy, kBx, kBy, kFx, kFy, sx, sy, bx, bz, bw);
        }

        /* back-view fluffy corgi rump, twin white britches, and wiggling Pembroke nub on top of torso */
        if (rumpFront) {
          const backAmt = clamp(-bz, 0, 1);
          const bFade = clamp((backAmt - 0.38) / 0.45, 0, 1);
          const rRx = bw * lerp(1.06, 1.15, bFade), rRy = bw * 1.07;

          const rumpPath = () => {
            ctx.beginPath();
            ctx.ellipse(hx, hy, rRx, rRy, 0, 0, TAU);
          };
          ctx.fillStyle = COL.fur;
          rumpPath();
          ctx.fill();

          ctx.save();
          rumpPath();
          ctx.clip();
          /* coat dorsal/sable/merle back wrapping over top of the rump */
          if (coatName === 'sable') {
            ctx.fillStyle = '#9b4f24';
            ctx.beginPath(); ctx.ellipse(hx, hy - rRy * 0.55, rRx * 0.98, rRy * 0.62, 0, 0, TAU); ctx.fill();
            ctx.fillStyle = '#5a2e1c';
            ctx.beginPath(); ctx.ellipse(hx, hy - rRy * 0.72, rRx * 0.82, rRy * 0.42, 0, 0, TAU); ctx.fill();
          } else {
            ctx.fillStyle = COL.back;
            ctx.beginPath(); ctx.ellipse(hx, hy - rRy * 0.56, rRx * 0.94, rRy * 0.56, 0, 0, TAU); ctx.fill();
          }
          if (COL.patches) {
            ctx.fillStyle = COL.patches[0].c;
            ctx.beginPath(); ctx.ellipse(hx - rRx * 0.35, hy - rRy * 0.15, rRx * 0.42, rRy * 0.48, 0, 0, TAU); ctx.fill();
            ctx.fillStyle = COL.patches[2].c;
            ctx.beginPath(); ctx.ellipse(hx + rRx * 0.38, hy - rRy * 0.28, rRx * 0.36, rRy * 0.42, 0, 0, TAU); ctx.fill();
          }
          if (coatName === 'tricolor' && COL.tan) {
            ctx.fillStyle = COL.tan;
            ctx.beginPath(); ctx.ellipse(hx - rRx * 0.58, hy + rRy * 0.18, rRx * 0.44, rRy * 0.46, 0, 0, TAU); ctx.fill();
            ctx.beginPath(); ctx.ellipse(hx + rRx * 0.58, hy + rRy * 0.18, rRx * 0.44, rRy * 0.46, 0, 0, TAU); ctx.fill();
          }

          /* iconic fluffy white corgi britches ("peach" cheeks on lower rump) */
          ctx.fillStyle = COL.white;
          const bOffX = -(1 - bFade) * rRx * 0.48 * bf;
          const bSpread = 3.8 * bFade * bodyWScale;
          ctx.beginPath();
          ctx.ellipse(hx + bOffX - bSpread, hy + rRy * 0.34, rRx * 0.48, rRy * 0.58, 0.16, 0, TAU);
          ctx.ellipse(hx + bOffX + bSpread, hy + rRy * 0.34, rRx * 0.48, rRy * 0.58, -0.16, 0, TAU);
          ctx.fill();

          if (bFade > 0.55) {
            ctx.strokeStyle = COL.whiteFar;
            ctx.lineWidth = 1.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(hx + bOffX, hy + rRy * 0.20);
            ctx.lineTo(hx + bOffX, hy + rRy * 0.84);
            ctx.stroke();
          }
          ctx.restore();

          /* wiggling Pembroke nub right atop the fluffy corgi butt! */
          const tuck = dog.rainTailTuck;
          const nubX = hx - (hr * lerp(0.92, 0.82, tuck)) * bf + wig * 2.8 * backAmt;
          const nubY = hy + lerp(-hr * lerp(0.34, 0.42, bFade), hr * 0.24, tuck) + wig * (1 - 0.55 * bFade);
          const nubSc = lerp(1, 0.82, tuck);
          ctx.save();
          ctx.translate(nubX, nubY);
          ctx.rotate((wig * 0.52 + tuck * 0.55) * (bFade > 0.5 ? 1 : fs));
          ctx.fillStyle = COL.fur;
          ctx.beginPath(); ctx.ellipse(-1.2 * bf * (1 - bFade), -0.4, lerp(3.6, 3.8, bFade) * bodyWScale * nubSc, 2.9 * bodyWScale * nubSc, lerp(-0.3, 0.4, tuck) * bf, 0, TAU); ctx.fill();
          ctx.fillStyle = COL.white;
          ctx.beginPath(); ctx.ellipse(-1.4 * bf * (1 - bFade), 0.9, 2.2 * bodyWScale * nubSc, 1.3 * bodyWScale * nubSc, 0, 0, TAU); ctx.fill();
          ctx.restore();
        }

        /* near legs */
        if (legsOn) {
          for (let i = 0; i < 4; i++) {
            const L = _legDraw[i];
            if (!L.near) continue;
            if (L.back && pz.sploot > 0.45) splootHindLeg(hx, hy, true, bf, cb, L.side);
            else if (L.back && pz.sit > 0.55) foldedHindLeg(hx, hy, true, bf, cb, L.side);
            else leg(L.x0, L.y0, L.x1, L.y1, true, L.back, bf);
          }
        }

        if (dog.state === 'greetNotice' && Math.abs(dog.skidVx) > 25) drawMotionFlecks(bf, bz, 'skid');
        else if ((SCRAMBLE.has(dog.state) && Math.abs(dog.vx) > 90) || (in360 && dog.circSpd > 90) || BURY_DIG.has(dog.state)) drawMotionFlecks(bf, bz, 'dust');
        if ((dog.state === 'shake' || dog.state === 'rainShake') && dog.shakeAmt > 0.2) drawMotionFlecks(bf, bz, 'shake');

        if (!headBehind) head(kx, ky);
        drawBarkBubble(kx, ky, fs);

        ctx.restore();
      }

      /* click (mouse) or tap (touch) on the dog -> belly rub (cancels greeting cleanly).
         A tap elsewhere during an active greeting adds one extra joyful hop & heart! */
      function onPointerDown(e) {
        if (dog.state === 'away' || MSG_STATES.has(dog.state)) return;
        /* walking off sad: it does not turn for a rub now */
        if (dog.state === 'pickSad' || core.picker.leaving) return;
        /* a press on the picker under it is a click on a button: the picker's guard deals with that one */
        if (dog.pickOn && e.target && e.target.closest && e.target.closest('.pet-pick')) return;
        const isTouch = e.pointerType === 'touch';
        if (!isTouch && e.button !== 0) return;
        const pad = isTouch ? 24 : 10;
        if (hit(e.clientX, e.clientY, pad)) {
          if (isMessenger && greet.pending) {
            startMessenger({ x: e.clientX, y: e.clientY, src: 'tap' });
            return;
          }
          if (GREET_STATES.has(dog.state) || greet.pending) greet.done();
          bellyRub();
          return;
        }
        if (GREET_ACTIVE.has(dog.state)) {
          dog.greetTarget = { x: e.clientX, y: e.clientY, src: 'tap' };
          dog.look = { x: e.clientX, y: e.clientY };
          dog.lookT = dog.now;
          const h = headW();
          puff('h', h.x + rnd(-10, 10) * core.scale, h.y - 16 * core.scale, 1.35);
          if (!dog.greetTappedOnce) {
            dog.greetTappedOnce = true;
            if (dog.state === 'greetHop') dog.greetHopsLeft = Math.min(dog.greetHopsLeft + 1, 3);
            else dog.greetExtraHop = true;
          }
          return;
        }
        if (isTouch && !SLEEP.has(dog.state) && !BUSY.has(dog.state) && !core.talking) {
          dog.look = { x: e.clientX, y: e.clientY };
          dog.lookT = dog.now;
          const r = dog.surf.rect();
          if (r && Math.abs(e.clientY - dog.y) < 220 * core.scale && Math.abs(e.clientX - dog.x) > 65 * core.scale) {
            dog.wx = clamp(e.clientX - Math.sign(e.clientX - dog.x) * 44 * core.scale, r.x0 + 18, r.x1 - 18);
            dog.dir = Math.sign(dog.wx - dog.x) || dog.dir;
            dog.spd = 112 * core.scale;
            set('followRun', 3.0);
          }
        }
      }

      function destroy() {
        pickClear();
        dog.pickSim = false;
        if (carry.active) carry.drop();
        if (dog.buryOwn && cursor.stashed()) cursor.unstash();
        dog.buryOwn = false;
        dog.buryOn = false;
      }
      /* switched off: it gives the buried cursor back too, and lets go of the picker */
      addEventListener('pets:out', () => { buryClear(); pickClear(); }, { signal: core.signal });
      /* tab hidden: core lets go of the picker for it, so the visit ends (it comes again if the picker is reopened) */
      document.addEventListener('visibilitychange', () => { if (document.hidden) pickClear(); }, { signal: core.signal });

      return {
        pet: dog,
        decide,
        think,
        animate,
        draw,
        enter,
        onRain,
        onSurfaceLost,
        onPointerDown,
        destroy,
        sadLeave,
        cheer,
        debug: {
          cat: dog,
          pz,
          age,
          hasBandana,
          startGreeting,
          startMessenger,
          triggerMessenger,
          triggerFetched,
          follow,
          fetch,
          playBow,
          bellyRub,
          zoomies,
          sploot,
          beg,
          sleep,
          chaseTaxi,
          tilt,
          sigh,
          shake,
          tippyTaps,
          rainHit,
          /* force the bury-the-cursor game now (needs a shown cursor; climbs down to the floor first if up high) */
          bury() {
            const cp = cursor.pos();
            if (!cp || cursor.busy() || carry.active || isMessenger) return false;
            ensureOnScreen();
            if (!dog.surf.floor) {
              resetAction();
              dog.buryAsk = true;
              dropToFloor();
              return 'to the floor first';
            }
            return buryStart();
          },
          /* the pet picker without a real one (or over the real one's buttons): pick('fox') = open with the mouse
             on the fox's button, pick('dog') = on its own, pick(null) = open with the mouse on no button,
             pick(false) = closed again; it also ends by itself after 30 s */
          pick(hoverId) {
            if (hoverId === false) { dog.pickSim = false; return 'closed'; }
            if (isMessenger) return false;
            dog.pickSim = true;
            dog.pickSimHover = hoverId || null;
            dog.pickSimUntil = dog.now + 30000;
            dog.pickCool = 0;
            pickMeasure(dog.now, true);
            if (!dog.pickOn) { ensureOnScreen(); dog.pickWasOpen = true; pickStart(); }
            return { on: dog.pickOn, hover: dog.pickSimHover, state: dog.state };
          },
          /* the sad goodbye, as if the visitor chose another pet (here it walks off and comes back in) */
          sad(nextId = 'cat') { return sadLeave(nextId); },
          cheer,
          pickInfo() {
            return {
              state: dog.state, on: dog.pickOn, sim: dog.pickSim, held: dog.pickHeld, goal: dog.pickGoal, at: dog.pickAt,
              hover: dog.pickHov, raw: dog.pickRaw, rival: pickRival(), twirlAt: dog.pickTwirlAt, up: dog.pickUp, surf: dog.surf.floor ? 'floor' : 'ledge',
              own: _pr[MINE].ok ? { l: _pr[MINE].l, t: _pr[MINE].t, r: _pr[MINE].r, b: _pr[MINE].b } : null
            };
          },
          buryInfo() {
            return {
              state: dog.state, on: dog.buryOn, own: dog.buryOwn, stashed: cursor.stashed(), x: dog.buryX, y: dog.buryY,
              backIn: dog.buryOwn ? Math.max(0, (dog.buryBackAt - dog.now) / 1000) : 0, cool: dog.coolBury, mound: dog.moundAlpha
            };
          }
        }
      };
    }
  });
})();
