const CIRC = 2 * Math.PI * 104;

const config = {
  focus: 25,
  short: 5,
  long: 15,
  cycle: 4,
};

const accentColors = {
  focus: '#1D9E75',
  short: '#185FA5',
  long: '#7F77DD',
};

const accentLights = {
  focus: '#E1F5EE',
  short: '#E6F1FB',
  long: '#EEEDFE',
};

const modeLabels = {
  focus: 'Focus',
  short: 'Short Break',
  long: 'Long Break',
};

const modeRanges = {
  focus: [1, 60],
  short: [1, 30],
  long: [1, 60],
  cycle: [1, 8],
};

// ── State ──
let mode = 'focus';
let running = false;
let remaining = config.focus * 60;
let total = remaining;
let intervalId = null;
let sessions = 0;
let focusMins = 0;
let streak = 0;

// ── Helpers ──
const $ = (id) => document.getElementById(id);

function pad(n) {
  return String(n).padStart(2, '0');
}

function fmt(seconds) {
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}

// ── UI Updates ──
function setAccent(m) {
  document.documentElement.style.setProperty('--accent', accentColors[m]);
  document.documentElement.style.setProperty('--accent-light', accentLights[m]);
  $('ring').setAttribute('stroke', accentColors[m]);
}

function updateRing() {
  const pct = remaining / total;
  $('ring').setAttribute('stroke-dashoffset', CIRC * (1 - pct));
}

function renderDots() {
  const wrap = $('dots');
  wrap.innerHTML = '';
  const completed = sessions % config.cycle;

  for (let i = 0; i < config.cycle; i++) {
    const dot = document.createElement('div');
    if (i < completed) {
      dot.className = 'dot done';
    } else if (i === completed && mode === 'focus') {
      dot.className = 'dot current';
    } else {
      dot.className = 'dot';
    }
    wrap.appendChild(dot);
  }
}

// ── Timer Logic ──
function applyMode(m, resetTimer = true) {
  mode = m;
  document.querySelectorAll('.tab').forEach((t) =>
    t.classList.toggle('active', t.dataset.mode === m)
  );
  $('mode-label').textContent = modeLabels[m];
  setAccent(m);

  if (resetTimer) {
    remaining = config[m] * 60;
    total = remaining;
    $('display').textContent = fmt(remaining);
    updateRing();
  }

  stopTimer();
}

function stopTimer() {
  running = false;
  clearInterval(intervalId);
  $('btn-start').textContent = 'Start';
  $('btn-start').classList.remove('running');
}

function startTimer() {
  running = true;
  $('btn-start').textContent = 'Pause';
  $('btn-start').classList.add('running');

  intervalId = setInterval(() => {
    remaining--;
    $('display').textContent = fmt(remaining);
    updateRing();

    if (remaining <= 0) {
      clearInterval(intervalId);
      onTimerEnd();
    }
  }, 1000);
}

function onTimerEnd() {
  const wrap = $('ring-wrap');
  wrap.classList.add('pulsing');
  setTimeout(() => wrap.classList.remove('pulsing'), 2000);

  if (mode === 'focus') {
    sessions++;
    focusMins += config.focus;
    streak++;
    $('stat-sessions').textContent = sessions;
    $('stat-focus').textContent = focusMins + 'm';
    $('stat-streak').textContent = streak;
    const next = sessions % config.cycle === 0 ? 'long' : 'short';
    applyMode(next);
  } else {
    applyMode('focus');
  }

  renderDots();
}

// ── Event Listeners ──
$('btn-start').onclick = () => {
  running ? stopTimer() : startTimer();
};

$('btn-reset').onclick = () => {
  stopTimer();
  remaining = config[mode] * 60;
  total = remaining;
  $('display').textContent = fmt(remaining);
  updateRing();
};

$('btn-skip').onclick = () => {
  stopTimer();
  onTimerEnd();
};

document.querySelectorAll('.tab').forEach((t) => {
  t.onclick = () => {
    stopTimer();
    applyMode(t.dataset.mode);
    renderDots();
  };
});

$('settings-toggle').onclick = () => {
  $('settings-panel').classList.toggle('open');
};

document.querySelectorAll('.num-btn').forEach((btn) => {
  btn.onclick = () => {
    const s = btn.dataset.setting;
    const dir = parseInt(btn.dataset.dir);
    const [mn, mx] = modeRanges[s];
    config[s] = Math.min(mx, Math.max(mn, config[s] + dir));
    $('set-' + s).textContent = config[s];

    if (s === 'cycle') {
      renderDots();
      return;
    }

    if (s === mode) {
      stopTimer();
      remaining = config[mode] * 60;
      total = remaining;
      $('display').textContent = fmt(remaining);
      updateRing();
    }
  };
});

// ── Init ──
setAccent('focus');
updateRing();
renderDots();