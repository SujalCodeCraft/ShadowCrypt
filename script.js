/* ================================================================
   Birthday Journey — main script
   ================================================================ */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ── Screens ── */
const screens = {
  entry:   $('#screen-entry'),
  ready:   $('#screen-ready'),
  clock:   $('#screen-clock'),
  today:   $('#screen-today'),
  belated: $('#screen-belated'),
  advance: $('#screen-advance'),
};

let friendName   = '';
let scenario     = '';
let birthdayDate = null;
const DEFAULT_SONG_URL  = 'ElevenLabs_A_Cheerful_Ukulele_Waltz.mp3';
const DEFAULT_SONG_NAME = 'A Cheerful Ukulele Waltz 🎵';
const INTRO_SONG_URL    = 'universfield-scary-music-box-165983.mp3';

/* ================================================================
   MUSIC PLAYER
   ================================================================ */
const bgMusic    = $('#bgMusic');
const introMusic = $('#introMusic');

bgMusic.volume = 0.5;
loadSong(DEFAULT_SONG_URL, DEFAULT_SONG_NAME);

/* Scary intro music — plays from page load until the birthday music begins */
introMusic.volume = 0.5;
introMusic.src = INTRO_SONG_URL;
introMusic.load();

function playIntroMusic() {
  introMusic.play().catch(() => {});
}
/* Try immediately on load; if the browser blocks autoplay,
   start on the very first user interaction instead. */
playIntroMusic();
function _introKick() {
  if (introMusic.paused && !introMusic.ended) playIntroMusic();
  window.removeEventListener('pointerdown', _introKick);
  window.removeEventListener('keydown', _introKick);
}
window.addEventListener('pointerdown', _introKick);
window.addEventListener('keydown', _introKick);

function stopIntroMusic() {
  introMusic.pause();
  introMusic.currentTime = 0;
}

function loadSong(url, name) {
  if (!url) return;
  bgMusic.src = url;
  bgMusic.load();
}

function playMusic() {
  /* Birthday music starts → end the scary intro music */
  stopIntroMusic();
  if (!bgMusic.src || bgMusic.src === window.location.href) return;
  bgMusic.play().catch(() => {});
}

function pauseMusic() {
  bgMusic.pause();
}

bgMusic.addEventListener('ended', () => { bgMusic.currentTime = 0; bgMusic.play().catch(() => {}); });

/* ================================================================
   HORROR SOUND EFFECT (synthesized — no audio file needed)
   Used at exactly TWO steps of the "jumping ahead" flow.
   ================================================================ */
let _actx = null;
function playHorrorSting() {
  try {
    _actx = _actx || new (window.AudioContext || window.webkitAudioContext)();
    const ctx = _actx;
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;

    /* Master gain */
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, t);
    master.gain.exponentialRampToValueAtTime(0.9, t + 0.04);
    master.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    master.connect(ctx.destination);

    /* Two detuned saws sliding down — the "dread" drone */
    [55, 58].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 4, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 1.6);
      o.detune.value = i * 12;
      o.connect(master);
      o.start(t);
      o.stop(t + 1.8);
    });

    /* High dissonant screech — the "stinger" */
    const screech = ctx.createOscillator();
    screech.type = 'square';
    screech.frequency.setValueAtTime(1800, t);
    screech.frequency.exponentialRampToValueAtTime(420, t + 0.5);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t);
    sg.gain.exponentialRampToValueAtTime(0.25, t + 0.03);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    screech.connect(sg).connect(ctx.destination);
    screech.start(t);
    screech.stop(t + 0.6);

    /* Noise burst — the "whoosh / impact" */
    const dur = 0.7;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const nf = ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.setValueAtTime(1200, t);
    nf.frequency.exponentialRampToValueAtTime(200, t + dur);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.5, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    noise.connect(nf).connect(ng).connect(ctx.destination);
    noise.start(t);
    noise.stop(t + dur);
  } catch (e) { /* audio not available — fail silently */ }
}

/* Red screen flash that pairs with the sting */
function horrorFlash() {
  const f = document.createElement('div');
  f.className = 'horror-flash';
  document.body.appendChild(f);
  requestAnimationFrame(() => f.classList.add('on'));
  setTimeout(() => f.remove(), 700);
}

/* ================================================================
   SCREEN TRANSITIONS
   ================================================================ */
function showScreen(name) {
  Object.entries(screens).forEach(([k, el]) => {
    if (k === name) {
      el.style.display = el.classList.contains('wish-screen') ? 'block' : 'flex';
      requestAnimationFrame(() => { el.style.opacity = '1'; el.classList.add('active'); });
      if (el.classList.contains('wish-screen')) { el.scrollTop = 0; window.scrollTo({ top: 0 }); }
    } else {
      el.classList.remove('active');
      el.style.opacity = '0';
      setTimeout(() => { el.style.display = 'none'; }, 700);
    }
  });
}

/* ================================================================
   SCREEN 0 — ENTRY
   ================================================================ */

const BIRTHDAY = { day: 25, month: 6 };

/* Particles */
(function spawnParticles() {
  const field = $('#entryParticles');
  const colors = ['#ff4d8d','#ffd700','#a14dff','#4dffb3','#4d9fff','#ff7c4d'];
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = 4 + Math.random() * 10;
    Object.assign(p.style, {
      left: Math.random() * 100 + '%',
      bottom: Math.random() * 30 + '%',
      width: size + 'px', height: size + 'px',
      background: colors[Math.floor(Math.random() * colors.length)],
      '--pd': (6 + Math.random() * 8) + 's',
      '--pde': (Math.random() * 8) + 's',
    });
    field.appendChild(p);
  }

  /* Floating scary avatars */
  const spooks = ['👻','💀','🎃','👹','👺','🦇','🕷️','🕸️','☠️','🧟','🧛','😈'];
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('div');
    s.className = 'spook';
    s.textContent = spooks[Math.floor(Math.random() * spooks.length)];
    Object.assign(s.style, {
      left: Math.random() * 92 + '%',
      top: Math.random() * 85 + '%',
      fontSize: (1.6 + Math.random() * 2.4) + 'rem',
      '--sd': (10 + Math.random() * 10) + 's',
      '--sde': (Math.random() * 10) + 's',
      '--sx': (Math.random() * 60 - 30) + 'px',
      '--so': (0.35 + Math.random() * 0.45).toFixed(2),
    });
    field.appendChild(s);
  }
})();

$('#startJourney').addEventListener('click', () => {
  const name = $('#nameInput').value.trim();
  const err  = $('#entryError');

  if (!name) { showError('I already know who you are… now type your name 💀'); return; }

  /* Only "kajal sahu" may pass — anyone else is turned away */
  const normalized = name.toLowerCase().replace(/\s+/g, ' ').trim();
  if (normalized !== 'kajal sahu') { showError('That\'s not you… I know your real name. Try again 👻'); return; }

  err.textContent = '';
  friendName      = name;
  birthdayDate    = BIRTHDAY;
  scenario        = detectScenario(BIRTHDAY.day, BIRTHDAY.month);

  showScreen('ready');
  runReadySequence();
});

/* ================================================================
   SCARY "ARE YOU READY?" COUNTDOWN
   ================================================================ */
function runReadySequence() {
  const icon  = $('#readyIcon');
  const text  = $('#readyText');
  const count = $('#readyCount');

  /* reset */
  icon.className = 'ready-icon';
  text.className = 'ready-text';
  count.textContent = '';
  count.className = 'ready-count';

  /* scary floating icons crawl across the dark — NO sound on this screen */
  spawnReadySpooks();

  /* 1) scary icon emerges from the black (silent) */
  setTimeout(() => icon.classList.add('reveal'), 400);

  /* 2) "Are you ready?" appears */
  setTimeout(() => text.classList.add('show'), 1500);

  /* 3) countdown 5 → 1 (silent) */
  let n = 5;
  setTimeout(function tick() {
    if (n >= 1) {
      count.textContent = n;
      count.classList.remove('pop');
      void count.offsetWidth;
      count.classList.add('pop');
      n--;
      setTimeout(tick, 1000);
    } else {
      /* 4) start the watch — birthday sounds begin here */
      showScreen('clock');
      runClockJourney();
    }
  }, 3000);
}

/* Scary animated icons for the countdown screen */
function spawnReadySpooks() {
  const field = $('#readySpooks');
  if (!field) return;
  field.innerHTML = '';
  const spooks = ['👻','💀','🎃','👹','👺','🦇','🕷️','🕸️','☠️','🧟','🧛','😈','🩸','🕯️'];
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('div');
    s.className = 'ready-spook';
    s.textContent = spooks[Math.floor(Math.random() * spooks.length)];
    Object.assign(s.style, {
      left: Math.random() * 92 + '%',
      top:  Math.random() * 88 + '%',
      fontSize: (1.4 + Math.random() * 2.8) + 'rem',
      '--rsd':  (5 + Math.random() * 6) + 's',
      '--rsde': (Math.random() * 4) + 's',
      '--rsx':  (Math.random() * 80 - 40) + 'px',
      '--rsr':  (Math.random() * 40 - 20) + 'deg',
      '--rso':  (0.3 + Math.random() * 0.5).toFixed(2),
    });
    field.appendChild(s);
  }
}

function showError(msg) {
  const e = $('#entryError');
  e.textContent = msg;
  e.style.animation = 'none';
  requestAnimationFrame(() => { e.style.animation = 'shake .4s ease'; });
}

/* ================================================================
   DETECT SCENARIO
   ================================================================ */
function detectScenario(day, month) {
  const now      = new Date();
  const todayD   = now.getDate();
  const todayM   = now.getMonth() + 1;
  const todayY   = now.getFullYear();

  if (day === todayD && month === todayM) return 'today';

  const bThisYear = new Date(todayY, month - 1, day);
  const today     = new Date(todayY, todayM - 1, todayD);
  return bThisYear >= today ? 'advance' : 'belated';
}

/* ================================================================
   SCREEN 1 — CLOCK JOURNEY
   ================================================================ */

/* Build clock face marks */
(function buildClockFace() {
  const marksG = $('#hourMarks');
  const numsG  = $('#hourNums');
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * 360 - 90;
    const rad   = angle * Math.PI / 180;
    const isMaj = i % 5 === 0;
    const r1    = isMaj ? 78 : 82;
    const r2    = isMaj ? 88 : 85;
    const x1 = 100 + r1 * Math.cos(rad);
    const y1 = 100 + r1 * Math.sin(rad);
    const x2 = 100 + r2 * Math.cos(rad);
    const y2 = 100 + r2 * Math.sin(rad);
    const line = document.createElementNS('http://www.w3.org/2000/svg','line');
    line.setAttribute('x1', x1); line.setAttribute('y1', y1);
    line.setAttribute('x2', x2); line.setAttribute('y2', y2);
    line.setAttribute('stroke', isMaj ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.2)');
    line.setAttribute('stroke-width', isMaj ? '2' : '1');
    marksG.appendChild(line);
    if (isMaj) {
      const hr  = i / 5 || 12;
      const rn  = 68;
      const nx  = 100 + rn * Math.cos(rad);
      const ny  = 100 + rn * Math.sin(rad);
      const txt = document.createElementNS('http://www.w3.org/2000/svg','text');
      txt.setAttribute('x', nx); txt.setAttribute('y', ny);
      txt.setAttribute('text-anchor','middle');
      txt.setAttribute('dominant-baseline','central');
      txt.setAttribute('fill','rgba(255,255,255,.55)');
      txt.setAttribute('font-size','9');
      txt.setAttribute('font-family','Quicksand,sans-serif');
      txt.textContent = hr;
      numsG.appendChild(txt);
    }
  }
})();

function setClockHands(h, m, s) {
  const hourDeg   = ((h % 12) / 12) * 360 + (m / 60) * 30 - 90;
  const minuteDeg = (m / 60) * 360 + (s / 60) * 6 - 90;
  const secondDeg = (s / 60) * 360 - 90;
  const toXY = (deg, r) => ({
    x: 100 + r * Math.cos(deg * Math.PI / 180),
    y: 100 + r * Math.sin(deg * Math.PI / 180)
  });
  const hp = toXY(hourDeg,   48);
  const mp = toXY(minuteDeg, 32);
  const sp = toXY(secondDeg, 26);
  const hb = toXY(hourDeg + 180, 12);
  const mb = toXY(minuteDeg + 180, 14);
  const sb = toXY(secondDeg + 180, 16);

  function setLine(id, x1, y1, x2, y2) {
    const el = document.getElementById(id);
    el.setAttribute('x1', x1); el.setAttribute('y1', y1);
    el.setAttribute('x2', x2); el.setAttribute('y2', y2);
  }
  setLine('hourHand',   hb.x, hb.y, hp.x, hp.y);
  setLine('minuteHand', mb.x, mb.y, mp.x, mp.y);
  setLine('secondHand', sb.x, sb.y, sp.x, sp.y);
}

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function runClockJourney() {
  const badge   = $('#clockDateBadge');
  const title   = $('#clockTitle');
  const sub     = $('#clockSubtitle');
  const { day, month } = birthdayDate;
  const now     = new Date();

  /* The watch stays dark & scary — the scary intro music keeps playing.
     The birthday song begins later, the moment the wish screen is revealed. */
  screens.clock.classList.add('scary');
  spawnClockSpooks();

  const messages = {
    today:   ['The hour is here…',        'The clock stops at your birthday…'],
    belated: ['Winding back the dark…',   'Rewinding to your birthday…'],
    advance: ['Dragging time forward…',   'The hands race toward your birthday…'],
  };
  title.textContent = messages[scenario][0];
  sub.textContent   = messages[scenario][1];

  /* Animate clock hands fast then slow to stop */
  let progress = 0;
  const totalFrames = 130;
  let frame = 0;

  const interval = setInterval(() => {
    frame++;
    const speed = frame < 87 ? 8 : (frame < 116 ? 4 : 1);
    progress += speed;

    const h = Math.floor(progress / 60) % 12;
    const m = progress % 60;
    const s = (progress * 3) % 60;
    setClockHands(h, m, s);

    badge.textContent = `${day} ${MONTHS[month - 1]}`;
    badge.style.background = scenario === 'advance'
      ? 'rgba(255,215,0,.2)' : scenario === 'belated'
      ? 'rgba(255,77,141,.2)' : 'rgba(77,255,179,.2)';

    if (frame >= totalFrames) {
      clearInterval(interval);
      const finalH = scenario === 'today' ? new Date().getHours() : 12;
      const finalM = scenario === 'today' ? new Date().getMinutes() : 0;
      setClockHands(finalH, finalM, 0);

      /* Flash the badge */
      badge.style.transform = 'translateX(-50%) scale(1.2)';
      badge.style.boxShadow = '0 0 30px rgba(255,215,0,.5)';
      setTimeout(() => { badge.style.transform = ''; badge.style.boxShadow = ''; }, 300);

      /* Go to wish screen */
      setTimeout(() => launchWishScreen(), 400);
    }
  }, 20);

  /* Stars */
  spawnClockStars();
}

function spawnClockStars() {
  const field = $('#clockStars');
  field.innerHTML = '';
  for (let i = 0; i < 80; i++) {
    const s = document.createElement('div');
    s.className = 'star';
    const size = 1 + Math.random() * 3;
    Object.assign(s.style, {
      left: Math.random() * 100 + '%',
      top:  Math.random() * 100 + '%',
      width: size + 'px', height: size + 'px',
      '--tw': (2 + Math.random() * 4) + 's',
      '--td': (Math.random() * 4) + 's',
    });
    field.appendChild(s);
  }
}

/* Scary floating icons over the dark watch */
function spawnClockSpooks() {
  const field = $('#clockSpooks');
  if (!field) return;
  field.innerHTML = '';
  const spooks = ['👻','💀','🎃','👹','👺','🦇','🕷️','🕸️','☠️','🧟','🧛','😈','🩸','🕯️'];
  for (let i = 0; i < 16; i++) {
    const s = document.createElement('div');
    s.className = 'ready-spook';
    s.textContent = spooks[Math.floor(Math.random() * spooks.length)];
    Object.assign(s.style, {
      left: Math.random() * 92 + '%',
      top:  Math.random() * 88 + '%',
      fontSize: (1.4 + Math.random() * 2.6) + 'rem',
      '--rsd':  (5 + Math.random() * 6) + 's',
      '--rsde': (Math.random() * 4) + 's',
      '--rsx':  (Math.random() * 80 - 40) + 'px',
      '--rsr':  (Math.random() * 40 - 20) + 'deg',
      '--rso':  (0.3 + Math.random() * 0.5).toFixed(2),
    });
    field.appendChild(s);
  }
}

/* ================================================================
   LAUNCH WISH SCREENS — sudden bright reveal + birthday song
   ================================================================ */
function launchWishScreen() {
  /* Clear the scary watch theme so the birthday screen is bright */
  screens.clock.classList.remove('scary');

  /* Sudden white flash, then the birthday song + cheerful screen burst in */
  revealFlash();
  playMusic();

  if (scenario === 'today')   { setupToday();   showScreen('today');   }
  if (scenario === 'belated') { setupBelated(); showScreen('belated'); }
  if (scenario === 'advance') { setupAdvance(); showScreen('advance'); }
}

/* Bright flash used for the sudden scary→birthday reveal */
function revealFlash() {
  const f = document.createElement('div');
  f.className = 'reveal-flash';
  document.body.appendChild(f);
  requestAnimationFrame(() => f.classList.add('on'));
  setTimeout(() => f.remove(), 650);
}

/* ======================== TODAY ======================== */
function setupToday() {
  $('#todayH1').textContent = '🎉 Happy Birthday!';
  $('#todayName').textContent = friendName + '! 🎉';

  /* Screen flash on entry */
  setTimeout(() => {
    const f = $('#screenFlash');
    f.classList.add('flash');
    setTimeout(() => f.classList.remove('flash'), 200);
  }, 600);

  /* Confetti burst */
  setTimeout(() => { confettiBurst($('#cvToday'), 300); startConfettiTrickle($('#cvToday')); }, 800);

  /* Candle logic */
  let blown = 0;
  $$('.bc-candle').forEach(c => {
    c.addEventListener('click', () => {
      if (c.classList.contains('blown')) return;
      c.classList.add('blown');
      blown++;
      confettiBurst($('#cvToday'), 80);
      const wc = $('#wishCounter');
      wc.textContent = `${blown} / 3 wishes made`;
      if (blown === 3) {
        wc.classList.add('done');
        wc.textContent = '🌟 All 3 wishes made! ✨';
        confettiBurst($('#cvToday'), 300);
        showBoomEffect('🎂 All wishes granted! 🌟');
      }
    });
  });

  /* Typewriter */
  const msg = `No matter when this message reaches you, my wishes are always on time ❤️\n\nHappy Birthday, ${friendName}! Today is YOUR day — eat the cake, dance, and remember how loved you are!`;
  setTimeout(() => typewrite($('#hwToday'), msg), 4600);
}

/* ======================== BELATED ======================== */
function setupBelated() {
  $('#belatedName').textContent = friendName + '! 💗';

  /* Rewind stamp */
  setTimeout(() => $('#rewindStamp').classList.add('show'), 500);

  /* Confetti */
  setTimeout(() => { confettiBurst($('#cvBelated'), 200); startConfettiTrickle($('#cvBelated')); }, 1200);

  /* Gift open */
  $('#lateGift').addEventListener('click', () => {
    const g = $('#lateGift');
    if (g.classList.contains('opened')) return;
    g.classList.add('opened');
    confettiBurst($('#cvBelated'), 200);
    showBoomEffect('💝 Unwrapped with love!');
  });

  const msg = `No matter when this message reaches you, my wishes are always on time ❤️\n\nI know I'm late, ${friendName} — but this wish comes loaded with extra love. Hope your birthday was magical!`;
  setTimeout(() => typewrite($('#hwBelated'), msg), 4600);
}

/* ======================== ADVANCE ======================== */
function setupAdvance() {
  $('#advanceName').textContent = friendName + '! 🌟';

  /* Fast-forward stamp */
  setTimeout(() => $('#ffStamp').classList.add('show'), 500);

  /* Confetti */
  setTimeout(() => { confettiBurst($('#cvAdvance'), 150); }, 1200);

  /* Countdown timer */
  const { day, month } = birthdayDate;
  startCountdown(day, month);

  /* Floating stars */
  spawnAdvanceStars();

  /* Gift unlock → open popup modal */
  $('#lockedGift').addEventListener('click', () => {
    const girlEmoji = $('#girlEmoji');
    if (girlEmoji) girlEmoji.textContent = '🤩';
    openGiftModal();
  });

  const msg = `No matter when this message reaches you, my wishes are always on time ❤️\n\nI couldn't wait, ${friendName}! Your birthday is almost here, and I already know this year is going to be incredible for you!`;
  setTimeout(() => typewrite($('#hwAdvance'), msg), 4600);
}

/* ================================================================
   COUNTDOWN TIMER
   ================================================================ */
function startCountdown(day, month) {
  function update() {
    const now  = new Date();
    const year = now.getFullYear();
    let bday   = new Date(year, month - 1, day, 0, 0, 0);
    if (bday <= now) bday = new Date(year + 1, month - 1, day, 0, 0, 0);

    const diff = bday - now;
    const d    = Math.floor(diff / 86400000);
    const h    = Math.floor((diff % 86400000) / 3600000);
    const m    = Math.floor((diff % 3600000) / 60000);
    const s    = Math.floor((diff % 60000) / 1000);

    const pad = n => String(n).padStart(2, '0');
    updateDial('cdDays',  pad(d));
    updateDial('cdHours', pad(h));
    updateDial('cdMins',  pad(m));
    updateDial('cdSecs',  pad(s));
  }
  update();
  setInterval(update, 1000);
}

let prevVals = {};
function updateDial(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  if (prevVals[id] !== val) {
    el.classList.remove('tick');
    void el.offsetWidth;
    el.classList.add('tick');
    prevVals[id] = val;
  }
  el.textContent = val;
}

/* ================================================================
   ADVANCE STARS
   ================================================================ */
function spawnAdvanceStars() {
  const field = $('#advanceStars');
  const emojis = ['⭐','🌟','💫','✨'];
  for (let i = 0; i < 20; i++) {
    const s = document.createElement('span');
    s.className = 'adv-star';
    s.textContent = emojis[i % 4];
    Object.assign(s.style, {
      left: Math.random() * 95 + '%',
      top:  Math.random() * 90 + '%',
      '--sd':  (4 + Math.random() * 5) + 's',
      '--sde': (Math.random() * 5) + 's',
    });
    field.appendChild(s);
  }
}

/* ================================================================
   TYPEWRITER
   ================================================================ */
function typewrite(el, text, speed = 32) {
  el.innerHTML = '';
  const cursor = document.createElement('span');
  cursor.className = 'cursor';
  el.appendChild(cursor);

  let i = 0;
  const lines = text.split('\n');
  let lineIdx = 0, charIdx = 0;

  function tick() {
    if (lineIdx >= lines.length) { cursor.remove(); return; }
    const line = lines[lineIdx];
    if (charIdx < line.length) {
      el.insertBefore(document.createTextNode(line[charIdx]), cursor);
      charIdx++;
      setTimeout(tick, speed + Math.random() * 20);
    } else {
      lineIdx++; charIdx = 0;
      if (lineIdx < lines.length) {
        el.insertBefore(document.createElement('br'), cursor);
        el.insertBefore(document.createElement('br'), cursor);
        setTimeout(tick, speed * 4);
      } else {
        cursor.remove();
      }
    }
  }
  tick();
}

/* ================================================================
   BOOM EFFECT (floating popup)
   ================================================================ */
function showBoomEffect(msg) {
  const el = document.createElement('div');
  el.textContent = msg;
  Object.assign(el.style, {
    position: 'fixed',
    top: '50%', left: '50%',
    transform: 'translate(-50%, -50%) scale(.4)',
    fontFamily: 'Lobster, cursive',
    fontSize: 'clamp(1.4rem, 4vw, 2.5rem)',
    color: '#ffd700',
    textShadow: '0 0 25px #ffae00, 0 0 50px #ff4d8d',
    zIndex: '99999',
    opacity: '0',
    transition: 'all .7s cubic-bezier(.4,1.5,.5,1)',
    pointerEvents: 'none',
    textAlign: 'center',
    padding: '0 20px',
  });
  document.body.appendChild(el);
  requestAnimationFrame(() => {
    el.style.opacity = '1';
    el.style.transform = 'translate(-50%, -50%) scale(1)';
  });
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translate(-50%, -80%) scale(1.1)';
  }, 1600);
  setTimeout(() => el.remove(), 2400);
}

/* ================================================================
   CONFETTI (canvas-based)
   ================================================================ */
const CONFETTI_COLORS = ['#ff4d8d','#ffd700','#4d9fff','#a14dff','#4dffb3','#ff7c4d','#fff','#ff9ec7'];

function setupCanvas(canvas) {
  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);
  return canvas.getContext('2d');
}

function confettiBurst(canvas, count = 180) {
  if (!canvas) return;
  const ctx    = canvas._ctx || (canvas._ctx = setupCanvas(canvas));
  const pieces = canvas._pieces || (canvas._pieces = []);
  canvas._pieces = pieces;

  for (let i = 0; i < count; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * .4,
      w: 5 + Math.random() * 9,
      h: 7 + Math.random() * 11,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      vx: -3 + Math.random() * 6,
      vy: 2 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vr: -.25 + Math.random() * .5,
      shape: Math.random() > .5 ? 'rect' : 'circle',
    });
  }

  if (!canvas._rafActive) animateCanvas(canvas, ctx);
}

function startConfettiTrickle(canvas) {
  if (!canvas || canvas._trickle) return;
  canvas._trickle = setInterval(() => confettiBurst(canvas, 6), 700);

  new MutationObserver(() => {
    const screen = canvas.closest('.screen');
    if (!screen || !screen.classList.contains('active')) {
      clearInterval(canvas._trickle); canvas._trickle = null;
    }
  }).observe(canvas.closest('.screen') || document.body, { attributes: true, attributeFilter: ['class'] });
}

function animateCanvas(canvas, ctx) {
  canvas._rafActive = true;
  const pieces = canvas._pieces;

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      p.x += p.vx; p.y += p.vy; p.vy += .04; p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.min(1, (canvas.height - p.y) / 80);
      if (p.shape === 'rect') ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
      else { ctx.beginPath(); ctx.arc(0, 0, p.w/2, 0, Math.PI*2); ctx.fill(); }
      ctx.restore();
      if (p.y > canvas.height + 40) pieces.splice(i, 1);
    }
    if (pieces.length > 0) requestAnimationFrame(draw);
    else { canvas._rafActive = false; ctx.clearRect(0, 0, canvas.width, canvas.height); }
  }
  draw();
}

/* ================================================================
   GIFT POPUP MODAL — fully interactive
   ================================================================ */
const gpo         = $('#giftPopupOverlay');
const gpCard      = $('#gpCard');
const gpBoxWrap   = $('#gpBoxWrap');
const gpLock      = $('#gpLock');
const bouquetWrap = $('#bouquetWrap');
const gpMsg       = $('#gpMsg');
const gpX         = $('#gpClose');
const gpCloseBtn  = $('#gpCloseBtn');
const popupCv     = $('#popupCv');
const petalCv     = $('#petalCv');
const shakeBtn    = $('#shakeBtn');
const bouquetSvg  = $('.bouquet-svg');
const bloomHint   = $('#bloomHint');
const wdEmoji     = $('#wdEmoji');
const wdTitle     = $('#wdTitle');
const wdText      = $('#wdText');
const wishDisplay = $('#wishDisplay');

const ROSE_MSGS = [
  { emoji:'🌸', title:'You Radiate Light',      text:'Like a star, you light up every room you walk into.' },
  { emoji:'💖', title:'You Are Cherished',       text:'Every wish in this orb was made with love, just for you.' },
  { emoji:'✨', title:'Dream Without Limits',    text:'Your birthday is a new chapter — go write it beautifully!' },
];
const PETAL_COLORS = ['#e91e63','#f06292','#e53935','#ff5722','#ff8a65','#ffd700','#f48fb1','#ffccbc','#fff','#ff9ec7'];

let modalOpen  = false;
let bloomedSet = new Set();

/* ── Canvas setup (both popup canvases) ── */
function initModalCanvas(cv) {
  function resize() { cv.width = window.innerWidth; cv.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);
  cv._ctx    = cv.getContext('2d');
  cv._pieces = [];
  return cv._ctx;
}
initModalCanvas(popupCv);
initModalCanvas(petalCv);

/* ── Open modal ── */
function openGiftModal() {
  if (modalOpen) return;
  modalOpen  = true;
  bloomedSet = new Set();

  /* Reset rose states */
  $$('.rose-grp').forEach(r => r.classList.remove('bloomed'));
  $$('.bp-rose').forEach(d => d.classList.remove('lit'));
  $$('.bp-rose').forEach(d => { d.textContent = '🔮'; });
  gpMsg.classList.remove('show');
  gpX.classList.remove('show');
  gpCard.classList.remove('revealed');
  bouquetWrap.classList.remove('reveal');
  gpBoxWrap.classList.remove('unlocked','opened','dismissed');
  gpLock.classList.remove('shake');
  bloomHint.style.opacity = '1';

  /* Reset the single wish panel */
  wishDisplay.classList.remove('filled');
  wdEmoji.textContent = '💫';
  wdTitle.textContent = 'Your wish appears here';
  wdText.textContent  = 'Tap any orb above to reveal it.';
  bloomHint.textContent = '0 of 3 wishes revealed';
  if (popupCv._pieces) popupCv._pieces.length = 0;
  if (petalCv._pieces) petalCv._pieces.length = 0;

  gpo.classList.add('open');
  requestAnimationFrame(() => gpo.classList.add('visible'));

  /* 1) Box appears centered → unlocks → opens with a burst */
  setTimeout(() => gpLock.classList.add('shake'),       600);
  setTimeout(() => gpBoxWrap.classList.add('unlocked'), 1050);
  setTimeout(() => {
    gpBoxWrap.classList.add('opened');
    burstFromCenter(popupCv, 260);
    startPetalRain();
  }, 1450);

  /* 2) Box hands off → the rest of the screen (wishes) takes over */
  setTimeout(() => {
    gpBoxWrap.classList.add('dismissed');
    gpCard.classList.add('revealed');
    bouquetWrap.classList.add('reveal');
  }, 2150);
  setTimeout(() => { gpX.classList.add('show'); }, 2600);
}

/* ── Close modal ── */
function closeGiftModal() {
  stopPetalRain();
  stopMouseTrail();
  gpo.classList.remove('visible');
  setTimeout(() => {
    gpo.classList.remove('open');
    modalOpen = false;
    clearCanvas(popupCv);
    clearCanvas(petalCv);
  }, 480);

  const lg = $('#lockedGift');
  if (lg && !lg.classList.contains('unlocked')) {
    lg.classList.add('unlocked');
    $('#advOpenMsg').style.display = 'flex';
    confettiBurst($('#cvAdvance'), 120);
  }
}

function clearCanvas(cv) {
  if (cv._ctx) cv._ctx.clearRect(0, 0, cv.width, cv.height);
  if (cv._pieces) cv._pieces.length = 0;
  cv._rafActive = false;
}

/* ── ROSE CLICK interactions ── */
$$('.rose-grp').forEach(rg => {
  const idx = parseInt(rg.dataset.idx);

  rg.addEventListener('click', (e) => {
    if (bloomedSet.has(idx)) return;
    bloomedSet.add(idx);

    /* Bloom the rose */
    rg.classList.add('bloomed');

    /* Petal burst from rose SVG position */
    const rect = rg.getBoundingClientRect();
    const cx = rect.left + rect.width  / 2;
    const cy = rect.top  + rect.height / 2;
    petalBurst(popupCv, cx, cy, 55);

    /* Fill the single wish panel with this orb's wish */
    const wish = ROSE_MSGS[idx];
    if (wish) {
      wishDisplay.classList.remove('filled');
      void wishDisplay.offsetWidth;
      wdEmoji.textContent = wish.emoji;
      wdTitle.textContent = wish.title;
      wdText.textContent  = wish.text;
      wishDisplay.classList.add('filled');
    }

    /* Light up progress dot + update count */
    const dot = $(`.bp${idx}`);
    if (dot) {
      dot.textContent = '💫';
      dot.classList.add('lit');
    }
    bloomHint.textContent = `${bloomedSet.size} of 3 wishes revealed`;

    /* All 3 bloomed? */
    if (bloomedSet.size === 3) {
      bloomHint.textContent = '🎉 All 3 wishes revealed!';
      setTimeout(allRosesBloomed, 900);
    }
  });

  /* Hover: petal trail on SVG hover */
  rg.addEventListener('mousemove', (e) => {
    if (!bloomedSet.has(idx)) spawnTrailPetal(e.clientX, e.clientY);
  });
});

/* ── All roses bloomed finale ── */
function allRosesBloomed() {
  burstFromCenter(popupCv, 400);
  burstFromCenter(popupCv, 300);
  petalBurst(popupCv, window.innerWidth  * .25, window.innerHeight * .4, 60);
  petalBurst(popupCv, window.innerWidth  * .75, window.innerHeight * .4, 60);
  showBoomEffect('✨ All Wishes Released for You! ✨');
  setTimeout(() => gpMsg.classList.add('show'), 600);
}

/* ── SHAKE button ── */
shakeBtn.addEventListener('click', () => {
  if (shakeBtn.classList.contains('shaking')) return;
  shakeBtn.classList.add('shaking');
  bouquetSvg.classList.add('shaking');

  /* Scatter petals from multiple rose positions */
  const svgRect = bouquetSvg.getBoundingClientRect();
  const roseOffsets = [
    { x: .29, y: .39 },
    { x: .50, y: .38 },
    { x: .71, y: .39 },
  ];
  roseOffsets.forEach((o, i) => {
    setTimeout(() => {
      petalBurst(popupCv,
        svgRect.left + svgRect.width  * o.x,
        svgRect.top  + svgRect.height * o.y,
        35
      );
    }, i * 80);
  });
  burstFromCenter(popupCv, 120);

  setTimeout(() => {
    shakeBtn.classList.remove('shaking');
    bouquetSvg.classList.remove('shaking');
  }, 700);
});

/* ── PETAL RAIN (gentle falling petals) ── */
let petalRainInterval = null;

function startPetalRain() {
  if (petalRainInterval) return;
  petalRainInterval = setInterval(() => {
    spawnFallingPetal(petalCv);
  }, 180);
  if (!petalCv._rafActive) animatePetalCanvas();
}

function stopPetalRain() {
  clearInterval(petalRainInterval);
  petalRainInterval = null;
}

function spawnFallingPetal(cv) {
  const color = PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)];
  cv._pieces.push({
    x:   Math.random() * cv.width,
    y:   -14,
    w:   6 + Math.random() * 8,
    h:   9 + Math.random() * 10,
    vx:  -1 + Math.random() * 2,
    vy:  1.2 + Math.random() * 2,
    rot: Math.random() * Math.PI * 2,
    vr:  -.06 + Math.random() * .12,
    color,
    swing: Math.random() * Math.PI * 2,
    swingSpeed: .025 + Math.random() * .03,
    swingAmp:   .6  + Math.random() * .8,
    type: 'petal',
  });
}

function animatePetalCanvas() {
  petalCv._rafActive = true;
  const ctx    = petalCv._ctx;
  const pieces = petalCv._pieces;

  function draw() {
    ctx.clearRect(0, 0, petalCv.width, petalCv.height);
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      p.swing += p.swingSpeed;
      p.x     += p.vx + Math.sin(p.swing) * p.swingAmp;
      p.y     += p.vy;
      p.rot   += p.vr;

      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.min(p.y / 30, (petalCv.height - p.y) / 60));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.h / 2);
      ctx.bezierCurveTo( p.w / 2, -p.h / 4,  p.w / 2, p.h / 4, 0, p.h / 2);
      ctx.bezierCurveTo(-p.w / 2,  p.h / 4, -p.w / 2, -p.h / 4, 0, -p.h / 2);
      ctx.fill();
      ctx.restore();

      if (p.y > petalCv.height + 20) pieces.splice(i, 1);
    }
    if (petalCv._rafActive) requestAnimationFrame(draw);
  }
  draw();
}

/* ── PETAL BURST (exploding from a point) ── */
function petalBurst(cv, cx, cy, count = 40) {
  if (!cv._ctx) return;
  const pieces = cv._pieces;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 3 + Math.random() * 9;
    const color = PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)];
    pieces.push({
      x: cx + (Math.random() - .5) * 20,
      y: cy + (Math.random() - .5) * 20,
      w: 5 + Math.random() * 8,
      h: 8 + Math.random() * 11,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3,
      rot: Math.random() * Math.PI * 2,
      vr: -.2 + Math.random() * .4,
      color,
      swing: 0, swingSpeed: 0, swingAmp: 0,
      type: 'burst',
    });
  }
  if (!cv._rafActive) animatePopupCanvas(cv);
}

function animatePopupCanvas(cv) {
  cv._rafActive = true;
  const ctx    = cv._ctx;
  const pieces = cv._pieces;

  function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      p.x  += p.vx; p.y += p.vy; p.vy += .06; p.rot += p.vr;

      ctx.save();
      ctx.globalAlpha = Math.min(1, (cv.height - p.y) / 100);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.h / 2);
      ctx.bezierCurveTo( p.w / 2, -p.h / 4,  p.w / 2, p.h / 4, 0, p.h / 2);
      ctx.bezierCurveTo(-p.w / 2,  p.h / 4, -p.w / 2, -p.h / 4, 0, -p.h / 2);
      ctx.fill();
      ctx.restore();

      if (p.y > cv.height + 40) pieces.splice(i, 1);
    }
    if (pieces.length > 0) { requestAnimationFrame(draw); }
    else { cv._rafActive = false; ctx.clearRect(0, 0, cv.width, cv.height); }
  }
  draw();
}

/* ── Confetti burst from center (rectangular pieces) ── */
function burstFromCenter(cv, count) {
  if (!cv._ctx) return;
  const cx = cv.width / 2, cy = cv.height / 2;
  const pieces = cv._pieces;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 4 + Math.random() * 9;
    pieces.push({
      x: cx + (Math.random() - .5) * 60,
      y: cy + (Math.random() - .5) * 40,
      w: 5 + Math.random() * 8, h: 7 + Math.random() * 10,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 5,
      rot: Math.random() * Math.PI * 2,
      vr: -.25 + Math.random() * .5,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      swing: 0, swingSpeed: 0, swingAmp: 0,
      type: 'burst',
    });
  }
  if (!cv._rafActive) animatePopupCanvas(cv);
}

/* ── MOUSE TRAIL (petals follow cursor inside modal) ── */
let trailActive = false;
let lastTrailX = 0, lastTrailY = 0;

function startMouseTrail() {
  trailActive = true;
  gpo.addEventListener('mousemove', onModalMouseMove);
}
function stopMouseTrail() {
  trailActive = false;
  gpo.removeEventListener('mousemove', onModalMouseMove);
}

function onModalMouseMove(e) {
  if (!trailActive) return;
  const dx = e.clientX - lastTrailX;
  const dy = e.clientY - lastTrailY;
  if (dx * dx + dy * dy < 300) return; /* min distance threshold */
  lastTrailX = e.clientX;
  lastTrailY = e.clientY;
  spawnTrailPetal(e.clientX, e.clientY);
}

function spawnTrailPetal(x, y) {
  const el = document.createElement('span');
  el.className = 'trail-petal';
  const size = 8 + Math.random() * 10;
  const color = PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)];
  const rot   = Math.random() * 360;
  const dur   = (.6 + Math.random() * .5).toFixed(2);
  Object.assign(el.style, {
    left:   x + (Math.random() - .5) * 20 + 'px',
    top:    y + (Math.random() - .5) * 20 + 'px',
    width:  size + 'px',
    height: size * 1.4 + 'px',
    background: color,
    '--tf-r':   rot + 'deg',
    '--tf-dur': dur + 's',
  });
  document.body.appendChild(el);
  setTimeout(() => el.remove(), parseFloat(dur) * 1000 + 100);
}

/* ── Wire up close buttons & backdrop ── */
gpX.addEventListener('click', closeGiftModal);
gpCloseBtn.addEventListener('click', closeGiftModal);
gpo.addEventListener('click', (e) => { if (e.target === gpo) closeGiftModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modalOpen) closeGiftModal(); });

/* Start mouse trail once bouquet is visible */
const trailObserver = new MutationObserver(() => {
  if (bouquetWrap.classList.contains('reveal') && !trailActive) startMouseTrail();
  if (!gpo.classList.contains('open')) stopMouseTrail();
});
trailObserver.observe(bouquetWrap, { attributes: true, attributeFilter: ['class'] });
trailObserver.observe(gpo,        { attributes: true, attributeFilter: ['class'] });
