'use strict';
// KeyPace: a typing speed test. Text goes into a hidden input (so phone keyboards work too);
// the words on screen are redrawn from what was typed.

const WORDS = ('the be of and a to in he have it that for they with as not on she at by this we you do but from or which one would all will there say who make ' +
  'when can more if no man out other so what time up go about than into could state only new year some take come these know see use get like then first any work ' +
  'now may such give over think most even find day also after way many must look before great back through long where much should well people down own just ' +
  'because good each those feel seem how high too place little world very still nation hand old life tell write become here show house both between need mean ' +
  'call develop under last right move thing general school never same another begin while number part turn real leave might want point form off child few small ' +
  'since against ask late home interest large person end open public follow during present without again hold around possible head consider word program ' +
  'problem however lead system set order eye plan run keep face fact group play stand increase early course change help line city river light music friend ' +
  'story water paper morning garden market window travel simple happy minute question answer study learn teach build carry color').split(' ');

const $ = (id) => document.getElementById(id);
const typer = $('typer'), board = $('board'), wordsEl = $('words'), caret = $('caret');
const store = {
  get(k, d) { try { const v = localStorage.getItem('keypace-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('keypace-' + k, JSON.stringify(v)); } catch (e) { /* blocked */ } },
};

const S = Object.assign({ mode: 'time', n: 30, punct: false, nums: false }, store.get('settings', {}));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const esc = (s) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// ---------- words ----------
function genWords(count) {
  const out = [];
  for (let k = 0; k < count; k++) {
    let w;
    if (S.nums && Math.random() < 0.12) w = String(Math.floor(Math.random() * (Math.random() < 0.5 ? 100 : 10000)));
    else { do { w = pick(WORDS); } while (w === S.prevWord); }
    S.prevWord = w;
    if (S.punct) {
      if (S.capNext) w = w[0].toUpperCase() + w.slice(1);
      S.capNext = false;
      const r = Math.random();
      if (r < 0.09) { w += '.'; S.capNext = true; }
      else if (r < 0.16) w += ',';
      else if (r < 0.18) { w += '?'; S.capNext = true; }
    }
    out.push(w);
  }
  return out;
}

function wordHTML(w, i) {
  return `<div class="word" data-i="${i}">${[...w].map((ch) => `<span class="l">${ch}</span>`).join('')}</div>`;
}

function renderWord(i) {
  const el = wordsEl.children[i + 1]; // +1: the caret is the first child
  if (!el) return;
  const w = S.words[i], t = S.typed[i] || '';
  let html = '';
  for (let k = 0; k < Math.max(w.length, t.length); k++) {
    if (k < w.length) html += `<span class="l${k < t.length ? (t[k] === w[k] ? ' ok' : ' no') : ''}">${w[k]}</span>`;
    else html += `<span class="l ex">${esc(t[k])}</span>`;
  }
  el.innerHTML = html;
  el.classList.toggle('bad', i < S.wi && t !== w);
}

function moveCaret() {
  const el = wordsEl.children[S.wi + 1];
  if (!el) return;
  const letters = el.children, pos = (S.typed[S.wi] || '').length;
  let x;
  if (pos < letters.length) x = el.offsetLeft + letters[pos].offsetLeft;
  else { const last = letters[letters.length - 1]; x = el.offsetLeft + last.offsetLeft + last.offsetWidth; }
  const lh = el.offsetHeight;
  caret.style.left = x - 1 + 'px';
  caret.style.top = el.offsetTop + (lh - caret.offsetHeight) / 2 + 'px';
  // keep the current line as the second visible line
  const line = Math.round(el.offsetTop / lh);
  wordsEl.style.transform = `translateY(${-Math.max(0, line - 1) * lh}px)`;
}

// ---------- test flow ----------
function restart() {
  clearInterval(S.timer);
  Object.assign(S, { typed: [''], wi: 0, started: false, done: false, keys: 0, okKeys: 0, hist: [], secErr: 0, lastSec: 0, prevWord: '', capNext: true, t0: 0 });
  S.words = genWords(S.mode === 'time' ? 90 : S.n);
  wordsEl.innerHTML = '';
  wordsEl.appendChild(caret);
  wordsEl.insertAdjacentHTML('beforeend', S.words.map(wordHTML).join(''));
  wordsEl.style.transform = '';
  caret.classList.add('idle');
  typer.value = '';
  $('result').hidden = true;
  $('test').hidden = false;
  $('liveMain').textContent = S.mode === 'time' ? S.n : `0/${S.n}`;
  $('liveWpm').textContent = '';
  syncModes();
  requestAnimationFrame(() => { moveCaret(); typer.focus(); });
}

function appendWords(k) {
  const more = genWords(k), from = S.words.length;
  S.words.push(...more);
  wordsEl.insertAdjacentHTML('beforeend', more.map((w, j) => wordHTML(w, from + j)).join(''));
}

function start() {
  S.started = true;
  S.t0 = performance.now();
  caret.classList.remove('idle');
  S.timer = setInterval(tick, 100);
}

function elapsed() { return (performance.now() - S.t0) / 1000; }

function correctChars() {
  let n = 0;
  for (let i = 0; i < S.wi; i++) if (S.typed[i] === S.words[i]) n += S.words[i].length + 1;
  const t = S.typed[S.wi] || '', w = S.words[S.wi] || '';
  for (let k = 0; k < t.length && t[k] === w[k]; k++) n++;
  return n;
}
function typedChars() {
  let n = 0;
  for (let i = 0; i < S.wi; i++) n += (S.typed[i] || '').length + 1;
  return n + (S.typed[S.wi] || '').length;
}
function record(sec) {
  const min = sec / 60;
  S.hist.push({ s: sec, wpm: correctChars() / 5 / min, raw: typedChars() / 5 / min, err: S.secErr });
  S.secErr = 0;
}

function tick() {
  const el = elapsed();
  while (S.lastSec < Math.floor(el)) { S.lastSec++; record(S.lastSec); }
  if (S.mode === 'time') {
    const left = S.n - el;
    $('liveMain').textContent = Math.max(0, Math.ceil(left));
    if (left <= 0) return finish();
  } else $('liveMain').textContent = `${S.wi}/${S.n}`;
  if (el >= 1) $('liveWpm').textContent = Math.round(correctChars() / 5 / (el / 60)) + ' wpm';
}

function countKeys(prev, next) {
  if (next.length <= prev.length) return;
  const w = S.words[S.wi];
  const from = next.startsWith(prev) ? prev.length : next.length - 1;
  for (let k = from; k < next.length; k++) {
    S.keys++;
    if (next[k] === w[k]) S.okKeys++; else S.secErr++;
  }
}

function commitWord() {
  const ok = S.typed[S.wi] === S.words[S.wi];
  S.keys++;
  if (ok) S.okKeys++; else S.secErr++;
  S.wi++;
  S.typed[S.wi] = S.typed[S.wi] || '';
  renderWord(S.wi - 1);
  if (S.mode === 'words' && S.wi >= S.words.length) { S.wi--; return finish(); }
  if (S.mode === 'time' && S.words.length - S.wi < 40) appendWords(50);
  renderWord(S.wi);
  moveCaret();
  if (S.mode === 'words') $('liveMain').textContent = `${S.wi}/${S.n}`;
}

typer.addEventListener('input', () => {
  if (S.done) { typer.value = ''; return; }
  const v = typer.value, cur = S.typed[S.wi] || '';
  if (!S.started && v.trim()) start();
  const sp = v.indexOf(' ');
  if (sp >= 0) {
    const before = v.slice(0, sp);
    typer.value = '';
    if (!before) { S.typed[S.wi] = ''; renderWord(S.wi); moveCaret(); return; } // a space on an empty word does nothing
    countKeys(cur, before);
    S.typed[S.wi] = before;
    commitWord();
    return;
  }
  countKeys(cur, v);
  S.typed[S.wi] = v;
  renderWord(S.wi);
  moveCaret();
  if (S.mode === 'words' && S.wi === S.words.length - 1 && v === S.words[S.wi]) finish();
});

typer.addEventListener('keydown', (e) => {
  // Backspace at the start of a word goes back into the previous word, but only if it has a mistake
  if (e.key === 'Backspace' && typer.value === '' && S.wi > 0 && S.typed[S.wi - 1] !== S.words[S.wi - 1] && !S.done) {
    e.preventDefault();
    S.typed[S.wi] = '';
    renderWord(S.wi);
    S.wi--;
    if (e.ctrlKey || e.altKey) S.typed[S.wi] = '';
    typer.value = S.typed[S.wi];
    renderWord(S.wi);
    moveCaret();
  }
});

function finish() {
  if (S.done) return;
  S.done = true;
  clearInterval(S.timer);
  const el = S.mode === 'time' ? S.n : elapsed();
  while (S.lastSec < Math.floor(el)) { S.lastSec++; record(S.lastSec); }
  if (!S.hist.length || el - S.hist[S.hist.length - 1].s > 0.25) record(Math.round(el * 10) / 10);
  const min = el / 60;
  const wpm = correctChars() / 5 / min, raw = typedChars() / 5 / min;
  const acc = S.keys ? (S.okKeys / S.keys) * 100 : 0;
  let c = 0, inc = 0, ext = 0, mis = 0;
  for (let i = 0; i <= Math.min(S.wi, S.words.length - 1); i++) {
    const w = S.words[i], t = S.typed[i] || '';
    for (let k = 0; k < Math.max(w.length, t.length); k++) {
      if (k >= w.length) ext++;
      else if (k < t.length) (t[k] === w[k] ? c++ : inc++);
      else if (i < S.wi) mis++;
    }
  }
  const key = `${S.mode}-${S.n}${S.punct ? '-p' : ''}${S.nums ? '-n' : ''}`;
  const best = store.get('best', {});
  const isPb = el >= 5 && acc >= 50 && Math.round(wpm) > (best[key] || 0);
  if (isPb) { best[key] = Math.round(wpm); store.set('best', best); }

  $('rWpm').textContent = Math.round(wpm);
  $('rAcc').textContent = Math.round(acc) + '%';
  $('rPb').textContent = isPb ? 'New personal best!' : '';
  $('rMode').textContent = (S.mode === 'time' ? `${S.n}s` : `${S.n} words`) + (S.punct ? ' · punct' : '') + (S.nums ? ' · 123' : '');
  $('rRaw').textContent = Math.round(raw);
  $('rChars').textContent = `${c}/${inc}/${ext}/${mis}`;
  $('rTime').textContent = (Math.round(el * 10) / 10) + 's';
  $('rBest').textContent = best[key] ? best[key] + ' wpm' : '—';
  $('test').hidden = true;
  $('result').hidden = false;
  drawChart();
  // focus the result panel, not the button: a space typed out of habit must not start a new test
  $('result').focus({ preventScroll: true });
}

// ---------- result chart ----------
function drawChart() {
  const svg = $('chart'), H = svg.clientHeight || 210, W = svg.clientWidth || 700;
  const P = { l: 34, r: 8, t: 10, b: 24 };
  const pts = S.hist;
  if (!pts.length) { svg.innerHTML = ''; return; }
  const maxS = pts[pts.length - 1].s;
  const top = Math.max(40, Math.ceil(Math.max(...pts.map((p) => Math.max(p.wpm, p.raw))) / 40) * 40);
  const x = (s) => P.l + (maxS <= 1 ? 0.5 : (s - 1) / (maxS - 1)) * (W - P.l - P.r);
  const y = (v) => P.t + (1 - v / top) * (H - P.t - P.b);
  let g = '';
  for (let k = 0; k <= 4; k++) {
    const v = (top / 4) * k, yy = y(v).toFixed(1);
    g += `<line x1="${P.l}" x2="${W - P.r}" y1="${yy}" y2="${yy}" stroke="#e4ddd0" stroke-width="1"/><text x="${P.l - 8}" y="${+yy + 4}" text-anchor="end">${Math.round(v)}</text>`;
  }
  const step = Math.max(1, Math.ceil(pts.length / 10));
  pts.forEach((p, i) => { if (i % step === 0 || i === pts.length - 1) g += `<text x="${x(p.s).toFixed(1)}" y="${H - 6}" text-anchor="middle">${Math.round(p.s)}</text>`; });
  const line = (key) => pts.map((p) => `${x(p.s).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ');
  g += `<polyline points="${line('raw')}" fill="none" stroke="#b8b0a3" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  g += `<polyline points="${line('wpm')}" fill="none" stroke="#ff6b3d" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  pts.forEach((p) => { if (p.err) g += `<circle cx="${x(p.s).toFixed(1)}" cy="${y(p.raw).toFixed(1)}" r="${Math.min(6, 2.5 + p.err)}" fill="#d62f2f"><title>${p.err} error${p.err > 1 ? 's' : ''} at ${Math.round(p.s)}s</title></circle>`; });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = g;
}

// ---------- settings ----------
function syncModes() {
  document.querySelectorAll('#modes [data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === S.mode && +b.dataset.n === S.n)));
  document.querySelectorAll('#modes [data-opt]').forEach((b) => b.setAttribute('aria-pressed', String(!!S[b.dataset.opt])));
}
$('modes').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.mode) { S.mode = b.dataset.mode; S.n = +b.dataset.n; }
  else S[b.dataset.opt] = !S[b.dataset.opt];
  store.set('settings', { mode: S.mode, n: S.n, punct: S.punct, nums: S.nums });
  restart();
});

// ---------- focus + keys ----------
board.addEventListener('mousedown', (e) => e.preventDefault());
board.addEventListener('click', () => typer.focus()); // focus inside the tap so phones open the keyboard
typer.addEventListener('focus', () => board.classList.remove('blurred'));
typer.addEventListener('blur', () => board.classList.add('blurred'));
$('restart').addEventListener('click', restart);
$('again').addEventListener('click', restart);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.preventDefault(); restart(); return; }
  if (e.key === 'Tab') { e.preventDefault(); (S.done ? $('again') : $('restart')).focus(); return; }
  if (document.activeElement === typer || S.done) return;
  if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && !document.activeElement.matches('button')) typer.focus();
});
addEventListener('resize', () => { if (!S.done) moveCaret(); else drawChart(); });

restart();
