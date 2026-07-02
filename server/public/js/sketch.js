'use strict';

const eyeL   = document.getElementById('eyeL');
const eyeR   = document.getElementById('eyeR');
const pupilL = document.getElementById('pupilL');
const pupilR = document.getElementById('pupilR');

function trackEye(eye, pupil, mx, my) {
  const r   = eye.getBoundingClientRect();
  const ecx = r.left + r.width  / 2;
  const ecy = r.top  + r.height / 2;
  const dx  = mx - ecx;
  const dy  = my - ecy;
  const dist = Math.min(Math.hypot(dx, dy), r.width * .28);
  const ang  = Math.atan2(dy, dx);
  pupil.style.transform = `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px)`;
}

window.addEventListener('mousemove', e => {
  trackEye(eyeL, pupilL, e.clientX, e.clientY);
  trackEye(eyeR, pupilR, e.clientX, e.clientY);
  updateMood(e.clientX, e.clientY);
});

window.addEventListener('touchmove', e => {
  const t = e.touches[0];
  trackEye(eyeL, pupilL, t.clientX, t.clientY);
  trackEye(eyeR, pupilR, t.clientX, t.clientY);
  updateMood(t.clientX, t.clientY);
}, { passive: true });

const mouthPath = document.getElementById('mouthPath');
const browL     = document.getElementById('browL');
const browR     = document.getElementById('browR');
const moodTag   = document.getElementById('moodTag');

const MOODS = [
  {
    mouth:    'M 10 32 Q 60 10 110 32',
    bl:       'M 5 12 Q 25 4  45 14',
    br:       'M 55 14 Q 75 4  95 12',
    label:    'devastated 😭',
    reversed: true
  },
  {
    mouth:    'M 10 28 Q 60 12 110 28',
    bl:       'M 5 13 Q 25 5  45 13',
    br:       'M 55 13 Q 75 5  95 13',
    label:    'sad :(',
    reversed: true
  },
  {
    mouth:    'M 15 20 Q 60 20 105 20',
    bl:       'M 5 10 Q 25 8  45 10',
    br:       'M 55 10 Q 75 8  95 10',
    label:    'meh :|',
    reversed: false
  },
  {
    mouth:    'M 10 14 Q 60 36 110 14',
    bl:       'M 5 10 Q 25 4  45 10',
    br:       'M 55 10 Q 75 4  95 10',
    label:    'happy :)',
    reversed: false
  },
  {
    mouth:    'M 8 10 Q 60 42 112 10',
    bl:       'M 5 12 Q 25 3  45 8',
    br:       'M 55 8  Q 75 3  95 12',
    label:    'ecstatic 🥳',
    reversed: false
  }
];

let lastMood = -1;

function updateMood(mx, my) {
  const frac = my / window.innerHeight;
  const idx  = Math.round(frac * (MOODS.length - 1));
  if (idx === lastMood) return;
  lastMood = idx;
  applyMood(MOODS[idx]);

  moodTag.textContent = MOODS[idx].label;
  moodTag.classList.add('show');
  clearTimeout(moodTag._t);
  moodTag._t = setTimeout(() => moodTag.classList.remove('show'), 1400);
}

function applyMood(m) {
  mouthPath.setAttribute('d', m.mouth);
  browL.setAttribute('d', m.bl);
  browR.setAttribute('d', m.br);
  mouthPath.style.transform = m.reversed
    ? 'scaleY(-1) translateY(-40px)'
    : 'none';
}

applyMood(MOODS[1]);

function scheduleBlink() {
  const delay = 2000 + Math.random() * 3500;
  setTimeout(() => {
    blink();
    scheduleBlink();
  }, delay);
}

function blink() {
  eyeL.classList.add('blink');
  eyeR.classList.add('blink');
  setTimeout(() => {
    eyeL.classList.remove('blink');
    eyeR.classList.remove('blink');
  }, 150);
}

scheduleBlink();

const head = document.getElementById('head');

head.addEventListener('click', () => {
  head.style.transition = 'transform .15s';
  head.style.transform  = 'scale(1.18) rotate(-4deg)';

  mouthPath.setAttribute('d', 'M 30 12 Q 60 12 90 12');
  mouthPath.style.transform = 'none';
  browL.setAttribute('d', 'M 5 16 Q 25 3 45 16');
  browR.setAttribute('d', 'M 55 16 Q 75 3 95 16');

  eyeL.style.transform = 'scale(1.5)';
  eyeR.style.transform = 'scale(1.5)';

  setTimeout(() => {
    head.style.transform = '';
    eyeL.style.transform = '';
    eyeR.style.transform = '';
    applyMood(MOODS[lastMood > -1 ? lastMood : 1]);
  }, 500);
});

window.addEventListener('touchstart', e => {
  const t = e.touches[0];
  updateMood(t.clientX, t.clientY);
}, { passive: true });