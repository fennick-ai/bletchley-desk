(function () {
'use strict';
const E = EnigmaCore, C = EnigmaClimb, A = E.A;
const $ = id => document.getElementById(id);
const ROWS = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML'];
const PALETTE = ['#e0705a','#e0b24a','#8fc16a','#58b7c9','#7d8fe0','#c27ad9','#e07aa9','#b9c46a','#6ac9a0','#d99a5f','#8a9fd0','#d06a6a','#9ad0d0'];
const WHEELS = ['I','II','III','IV','V'];
let M = { order: ['I','II','III'], refl: 'B', rings: [0,0,0], start: [0,0,0], plugs: [] };
let live = null, tapeIn = '', tapeOut = '', locked = '';
let mission = null, cipher = '';
let solved = {};
try { solved = JSON.parse(localStorage.getItem('bd_solved') || '{}'); } catch (e) {}
fetch('quad.json').then(r => r.json()).then(m => { C.setModel(m); modelReady = true; }).catch(() => {});
let modelReady = false;

function cfg() { return { rotors: M.order.slice(), refl: M.refl, rings: M.rings.slice(), pos: M.start.slice(), plugs: M.plugs.join(' ') }; }
function rebuild() { live = new E.Enigma(cfg()); tapeIn = ''; tapeOut = ''; renderMachine(); }

// ---------- audio ----------
let AC = null;
function clack(freq) {
  if (!$('snd').checked) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime, n = AC.createBufferSource(), b = AC.createBuffer(1, 2200, AC.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260);
    n.buffer = b; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1800; f.Q.value = 1.2;
    const g = AC.createGain(); g.gain.value = .5; n.connect(f); f.connect(g); g.connect(AC.destination); n.start(t);
    const o = AC.createOscillator(), og = AC.createGain(); o.frequency.value = 140; og.gain.setValueAtTime(.25, t); og.gain.exponentialRampToValueAtTime(.001, t + .08);
    o.connect(og); og.connect(AC.destination); o.start(t); o.stop(t + .09);
  } catch (e) {}
}

// ---------- tabs ----------
function tab(name) {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.t === name));
  document.querySelectorAll('section').forEach(s => s.classList.toggle('on', s.id === name));
  if (name === 'bombe') { renderDrag(); renderMenu(); }
}
$('nav').onclick = e => { if (e.target.dataset.t) tab(e.target.dataset.t); };

// ---------- machine UI ----------
function buildMachine() {
  const r = $('rotors'); r.innerHTML = '';
  const names = ['Left', 'Middle', 'Right'];
  for (let i = 0; i < 3; i++) {
    const d = document.createElement('div'); d.className = 'rotor';
    d.innerHTML = `<small>${names[i]}</small><select class="wh">${WHEELS.map(w => `<option>${w}</option>`).join('')}</select>
      <button class="up">▲</button><div class="win">A</div><button class="dn">▼</button>
      <small>ring</small><select class="rg">${[...A].map((a, k) => `<option value="${k}">${a}</option>`).join('')}</select>`;
    const wh = d.querySelector('.wh'), rg = d.querySelector('.rg');
    wh.onchange = () => { const v = wh.value, j = M.order.indexOf(v); if (j >= 0 && j !== i) M.order[j] = M.order[i]; M.order[i] = v; rebuild(); };
    rg.onchange = () => { M.rings[i] = +rg.value; rebuild(); };
    d.querySelector('.up').onclick = () => { M.start[i] = (M.start[i] + 1) % 26; rebuild(); clack(900); };
    d.querySelector('.dn').onclick = () => { M.start[i] = (M.start[i] + 25) % 26; rebuild(); clack(900); };
    r.appendChild(d);
  }
  for (const [id, rows, cls] of [['lamps', ROWS, 'lamp'], ['keys', ROWS, 'key']]) {
    const el = $(id); el.innerHTML = '';
    for (const row of rows) {
      const rd = document.createElement('div'); rd.className = 'r';
      for (const ch of row) { const k = document.createElement('div'); k.className = cls; k.textContent = ch; k.dataset.c = ch; rd.appendChild(k); }
      el.appendChild(rd);
    }
  }
  $('keys').addEventListener('mousedown', e => { if (e.target.dataset.c) { e.preventDefault(); press(e.target.dataset.c); } });
  $('keys').addEventListener('touchstart', e => { const t = e.target; if (t.dataset && t.dataset.c) { e.preventDefault(); press(t.dataset.c); } }, { passive: false });
  document.addEventListener('mouseup', releaseAll);
  document.addEventListener('touchend', releaseAll);
  const pg = $('plugs'); pg.innerHTML = '';
  for (const row of ROWS) {
    const rd = document.createElement('div'); rd.className = 'plugrow';
    for (const ch of row) { const s = document.createElement('div'); s.className = 'sock'; s.textContent = ch; s.dataset.c = ch; rd.appendChild(s); }
    pg.appendChild(rd);
  }
  let pend = null;
  pg.onclick = e => {
    const c = e.target.dataset.c; if (!c) return;
    const idx = M.plugs.findIndex(p => p.includes(c));
    if (idx >= 0) { M.plugs.splice(idx, 1); pend = null; rebuild(); return; }
    if (pend === null) { pend = c; renderPlugs(pend); return; }
    if (pend === c) { pend = null; renderPlugs(); return; }
    if (M.plugs.length >= 13) return;
    M.plugs.push(pend < c ? pend + c : c + pend); pend = null; locked = ''; rebuild();
  };
  $('plugclr').onclick = () => { M.plugs = []; locked = ''; rebuild(); };
  $('refl').onchange = () => { M.refl = $('refl').value; rebuild(); };
  $('rst').onclick = rebuild;
  $('clr').onclick = rebuild;
  document.addEventListener('keydown', e => {
    if (!$('machine').classList.contains('on')) return;
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const c = e.key.toUpperCase(); if (c.length === 1 && c >= 'A' && c <= 'Z') { e.preventDefault(); press(c); }
  });
  document.addEventListener('keyup', releaseAll);
  $('decr').onclick = decryptIntercept;
  $('refine').onclick = refinePlugs;
}
function releaseAll() { document.querySelectorAll('.lamp.on,.key.dn').forEach(x => x.classList.remove('on', 'dn')); }
function press(ch) {
  const x = E.ci(ch); releaseAll();
  const r = live.press(x);
  const out = A[r.out]; tapeIn += ch; tapeOut += out;
  clack(1500 + Math.random() * 600);
  document.querySelector(`.lamp[data-c="${out}"]`).classList.add('on');
  document.querySelector(`.key[data-c="${ch}"]`).classList.add('dn');
  renderMachine(r.trace);
  setTimeout(() => { if (tapeOut.endsWith(out)) document.querySelectorAll('.lamp.on').forEach(l => l.classList.remove('on')); }, 380);
}
function group(s) { return s.replace(/(.{5})/g, '$1 ').trim(); }
function renderPlugs(pend) {
  document.querySelectorAll('.sock').forEach(s => {
    const c = s.dataset.c, i = M.plugs.findIndex(p => p.includes(c));
    s.style.background = i >= 0 ? PALETTE[i % PALETTE.length] + '55' : '';
    s.style.borderColor = i >= 0 ? PALETTE[i % PALETTE.length] : '';
    s.style.color = i >= 0 ? '#fff' : '';
    s.classList.toggle('sel', c === pend);
  });
  $('plugtxt').textContent = M.plugs.length ? M.plugs.join(' ') : '(no cables)';
}
function renderMachine(trace) {
  document.querySelectorAll('.rotor').forEach((d, i) => {
    d.querySelector('.win').textContent = A[live.pos[i]];
    d.querySelector('.wh').value = M.order[i];
    d.querySelector('.rg').value = M.rings[i];
  });
  $('refl').value = M.refl;
  renderPlugs();
  $('tin').textContent = group(tapeIn) || '—';
  $('tout').textContent = group(tapeOut) || '—';
  const p = $('path');
  if (trace) {
    const lab = ['Key', 'Plug', 'R·' + M.order[2], 'M·' + M.order[1], 'L·' + M.order[0], 'UKW ' + M.refl, 'L·' + M.order[0], 'M·' + M.order[1], 'R·' + M.order[2], 'Lamp'];
    p.innerHTML = trace.map((t, i) => `<span class="n${i === 0 || i === 9 ? ' hot' : ''}"><small>${lab[i]}</small>${A[t]}</span>`).join('<i>›</i>');
  } else p.innerHTML = '<span class="dim">Press a key.</span>';
}
function plain2text(s) { return s.replace(/X/g, ' '); }
function decryptIntercept() {
  if (!cipher) { $('result').innerHTML = '<p class="dim">No intercept loaded. Pick a mission.</p>'; return; }
  const out = new E.Enigma(cfg()).encode(cipher);
  $('result').innerHTML = `<div class="tape">${plain2text(out)}</div>`;
  if (out === mission.plain) win();
  else if (modelReady) {
    const sc = C.score(out), pct = Math.round(Math.max(0, Math.min(1, (sc + 7.2) / 2.8)) * 100);
    $('result').innerHTML += `<div class="row"><span class="dim">readability</span><div class="bar" style="width:140px"><div style="width:${pct}%"></div></div><span class="dim">${pct}%</span></div>`;
  }
}
function refinePlugs() {
  if (!cipher || !modelReady) return;
  $('refine').disabled = true; $('refine').textContent = 'working…';
  setTimeout(() => {
    const r = C.refine(cfg(), M.plugs.join(' '), cipher, locked, 14);
    M.plugs = r.plugs.split(' ').filter(Boolean).map(p => p[0] < p[1] ? p : p[1] + p[0]);
    $('refine').disabled = false; $('refine').textContent = 'Auto‑refine cables';
    rebuild(); decryptIntercept();
  }, 30);
}
function win() {
  if (!solved[mission.id]) { solved[mission.id] = 1; try { localStorage.setItem('bd_solved', JSON.stringify(solved)); } catch (e) {} }
  renderMissions();
  $('dh').textContent = 'Intercept broken — ' + mission.title;
  const k = mission.key;
  $('db').innerHTML = `<div class="tape">${plain2text(mission.plain)}</div><p class="dim">Key: wheels ${k.rotors.join('‑')}, reflector ${k.refl}, start ${k.pos.map(p => A[p]).join('')}, cables ${k.plugs || 'none'}.</p>` +
    (mission.id < MISSIONS.length ? '<p>Next intercept is waiting.</p>' : '<p><b>That was the lot.</b> Every set‑up here is one the real machine could produce. The only difference in 1941 was that the settings changed every day.</p>');
  $('dlg').showModal();
}
$('dok').onclick = () => { $('dlg').close(); if (mission && mission.id < MISSIONS.length) { selectMission(mission.id + 1); tab('missions'); } };

// ---------- missions ----------
function renderMissions() {
  const el = $('msgs'); el.innerHTML = '';
  MISSIONS.forEach(m => {
    const b = document.createElement('button');
    b.className = (mission && mission.id === m.id ? 'cur ' : '') + (solved[m.id] ? 'done' : '');
    b.innerHTML = `<b>${m.id}. ${m.title}</b><br><span class="dim">${m.blurb}</span>`;
    b.onclick = () => selectMission(m.id);
    el.appendChild(b);
  });
}
function selectMission(id) {
  mission = MISSIONS[id - 1];
  cipher = E.encrypt(mission.key, mission.plain);
  $('mtitle').textContent = id + '. ' + mission.title;
  $('mct').textContent = group(cipher).slice(0, 80) + (cipher.length > 80 ? ' … (' + cipher.length + ' letters)' : '');
  $('ctape').textContent = group(cipher);
  $('brief').innerHTML = `<h3 style="margin-top:0">${mission.title}</h3><p>${mission.brief}</p>` +
    `<div class="row"><button class="pri" id="gomach">Open machine</button>${mission.intel.crib ? '<button id="gobomb">Open Bombe</button>' : ''}</div>`;
  $('gomach').onclick = () => tab('machine');
  if ($('gobomb')) $('gobomb').onclick = () => tab('bombe');
  M = { order: ['I','II','III'], refl: 'B', rings: mission.key.rings.slice(), start: [0,0,0], plugs: [] }; locked = '';
  $('result').innerHTML = '';
  rebuild();
  const it = mission.intel;
  document.querySelectorAll('#wheelsel input').forEach(c => { c.checked = it.rotors ? it.rotors.includes(c.dataset.w) : true; });
  $('rB').checked = !it.refl || it.refl.includes('B'); $('rC').checked = !!it.refl && it.refl.includes('C');
  $('crib').value = it.crib || '';
  const maxo = Math.max(0, cipher.length - (it.crib || '').length);
  let lo = 0, hi = maxo;
  if (it.offset === 'end') lo = hi = maxo; else if (it.offset) { lo = Math.min(it.offset[0], maxo); hi = Math.min(it.offset[1], maxo); }
  $('ofrom').value = lo; $('oto').value = hi; $('off').value = lo;
  clearStops(); renderMissions(); updateCost(); renderDrag(); renderMenu();
}

// ---------- crib drag ----------
function crib() { return $('crib').value.toUpperCase().replace(/[^A-Z]/g, ''); }
function renderDrag() {
  const el = $('drag'), cr = crib();
  if (!cipher) { el.textContent = 'Pick a mission first.'; $('slotinfo').textContent = ''; return; }
  const off = Math.max(0, +$('off').value || 0);
  const slots = cr ? E.cribSlots(cipher, cr) : [];
  const ok = slots.includes(off);
  $('slotinfo').textContent = cr ? `${slots.length} of ${cipher.length - cr.length + 1} slots are possible. This one is ${ok ? 'possible' : 'IMPOSSIBLE'}.` : '';
  let h = '';
  const W = 36;
  for (let s = 0; s < cipher.length; s += W) {
    let l1 = '', l2 = '';
    for (let i = s; i < Math.min(cipher.length, s + W); i++) {
      l1 += cipher[i];
      const j = i - off;
      if (cr && j >= 0 && j < cr.length) l2 += cipher[i] === cr[j] ? `<span class="bad">${cr[j]}</span>` : `<span class="good">${cr[j]}</span>`; else l2 += ' ';
    }
    h += `<div>${String(s).padStart(3, ' ')} ${l1}</div><div>    ${l2}</div>`;
  }
  el.innerHTML = h;
}
['crib', 'off'].forEach(id => $(id).oninput = () => { renderDrag(); renderMenu(); updateCost(); });
$('o-').onclick = () => { $('off').value = Math.max(0, (+$('off').value || 0) - 1); renderDrag(); };
$('o+').onclick = () => { $('off').value = (+$('off').value || 0) + 1; renderDrag(); };
$('onext').onclick = () => {
  const s = E.cribSlots(cipher, crib()); if (!s.length) return;
  const cur = +$('off').value || 0; $('off').value = s.find(x => x > cur) ?? s[0]; renderDrag(); renderMenu();
};

function renderMenu() {
  const cv = $('menu'), g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
  const cr = crib(); if (!cipher || !cr) return;
  const off = Math.max(0, +$('off').value || 0), seg = cipher.substr(off, cr.length);
  if (seg.length < cr.length) return;
  const letters = [...new Set((cr + seg).split(''))].sort();
  const cx = 200, cy = 150, R = 115, pos = {};
  letters.forEach((l, i) => { const a = i / letters.length * Math.PI * 2 - Math.PI / 2; pos[l] = [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
  g.font = '11px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < cr.length; i++) {
    const [x1, y1] = pos[cr[i]], [x2, y2] = pos[seg[i]];
    g.strokeStyle = '#c9a44c88'; g.lineWidth = 1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.fillStyle = '#e6e0c8'; g.fillText(i + 1, (x1 + x2) / 2 + (i % 3 - 1) * 4, (y1 + y2) / 2 + (i % 3 - 1) * 3);
  }
  g.font = 'bold 15px monospace';
  for (const l of letters) { const [x, y] = pos[l]; g.fillStyle = '#14160f'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.strokeStyle = '#c9a44c'; g.stroke(); g.fillStyle = '#ffe28a'; g.fillText(l, x, y); }
  // loops
  const par = {}; const f = a => par[a] === a ? a : (par[a] = f(par[a])); letters.forEach(l => par[l] = l);
  let cyc = 0; for (let i = 0; i < cr.length; i++) { const a = f(cr[i]), b = f(seg[i]); if (a === b) cyc++; else par[a] = b; }
  g.fillStyle = '#8f927c'; g.font = '12px Georgia'; g.textAlign = 'left'; g.fillText(`${letters.length} letters, ${cr.length} links, ${cyc} loop${cyc === 1 ? '' : 's'}`, 6, 292);
}

// ---------- bombe ----------
let workers = [], jobs = [], pending = 0, totalJobs = 0, stops = [], running = false;
(function buildWheelSel() {
  const w = $('wheelsel');
  WHEELS.forEach(n => { const l = document.createElement('label'); l.innerHTML = `<input type="checkbox" data-w="${n}" checked> ${n}`; w.appendChild(l); });
  w.onchange = updateCost; $('rB').onchange = $('rC').onchange = updateCost; $('ofrom').oninput = $('oto').oninput = updateCost;
})();
function wheelsOn() { return [...document.querySelectorAll('#wheelsel input')].filter(c => c.checked).map(c => c.dataset.w); }
function reflsOn() { return [$('rB').checked ? 'B' : null, $('rC').checked ? 'C' : null].filter(Boolean); }
function orders(ws) { const o = []; for (const a of ws) for (const b of ws) for (const c of ws) if (a !== b && b !== c && a !== c) o.push([a, b, c]); return o; }
const NW = Math.max(2, Math.min(8, (navigator.hardwareConcurrency || 4)));
function nJobs() { const lo = +$('ofrom').value || 0, hi = Math.max(lo, +$('oto').value || 0), cr = crib(); const sl = cipher && cr ? E.cribSlots(cipher, cr).filter(o => o >= lo && o <= hi).length : hi - lo + 1; return orders(wheelsOn()).length * reflsOn().length * sl; }
function updateCost() {
  const n = nJobs(), cr = crib().length;
  $('cost').textContent = cr ? `${n} wheel/offset set‑ups × 17,576 positions · roughly ${Math.ceil(n * (cr / 13) / NW)} s on ${NW} threads` : 'Enter a crib first.';
}
function clearStops() { stops = []; renderStops(); $('prog').firstChild.style.width = '0'; $('jobinfo').textContent = ''; }
$('run').onclick = () => {
  if (!cipher) { alert('Pick a mission first.'); return; }
  const cr = crib(); if (cr.length < 6) { $('cost').textContent = 'The crib needs at least 6 letters.'; return; }
  if (wheelsOn().length < 3 || !reflsOn().length) { $('cost').textContent = 'Select at least three wheels and one reflector.'; return; }
  clearStops();
  const lo = +$('ofrom').value || 0, hi = Math.max(lo, +$('oto').value || 0);
  jobs = [];
  const slots = new Set(E.cribSlots(cipher, cr));
  for (let off = lo; off <= hi; off++) {
    if (!slots.has(off)) continue; // impossible slot: skipped, as a good clerk would
    for (const r of reflsOn()) for (const o of orders(wheelsOn()))
      jobs.push({ cfg: { rotors: o, refl: r, rings: M.rings.slice(), pos: [0,0,0], plugs: '' }, cipher, crib: cr, offset: off });
  }
  if (!jobs.length) { $('cost').textContent = 'No possible slot in that range: the crib collides with the ciphertext everywhere.'; return; }
  totalJobs = jobs.length; pending = 0; running = true;
  $('run').disabled = true; $('stop').disabled = false; $('drums').classList.add('run');
  workers.forEach(w => w.terminate()); workers = [];
  for (let i = 0; i < Math.min(NW, jobs.length); i++) {
    const w = new Worker('bworker.js'); w.onmessage = ev => done(w, ev.data); workers.push(w); next(w);
  }
};
function next(w) {
  const j = jobs.shift(); if (!j) { if (!pending) finish(); return; }
  pending++; w.postMessage(j);
  const d = document.querySelectorAll('.drum'); j.cfg.rotors.forEach((r, i) => d[i].textContent = r);
}
function done(w, r) {
  pending--;
  for (const s of r.stops) {
    const plugs = []; for (let a = 0; a < 26; a++) if (s.S[a] > a) plugs.push(A[a] + A[s.S[a]]);
    const known = s.S.filter(v => v >= 0).length;
    const dec = E.encrypt({ rotors: r.cfg.rotors, refl: r.cfg.refl, rings: r.cfg.rings, pos: s.pos, plugs: plugs.join(' ') }, cipher);
    stops.push({ order: r.cfg.rotors, refl: r.cfg.refl, pos: s.pos, offset: r.offset, S: s.S, plugs, known, read: modelReady ? C.score(dec) : -9 });
  }
  const dn = totalJobs - jobs.length - pending;
  $('prog').firstChild.style.width = (100 * dn / totalJobs) + '%';
  $('jobinfo').textContent = `${dn}/${totalJobs} set‑ups · ${stops.length} stop${stops.length === 1 ? '' : 's'}`;
  renderStops();
  if (running) next(w);
}
function finish() {
  running = false; $('run').disabled = false; $('stop').disabled = true; $('drums').classList.remove('run');
  workers.forEach(w => w.terminate()); workers = [];
  $('jobinfo').textContent += ' · finished';
  document.querySelectorAll('.drum').forEach(d => d.textContent = '?');
}
$('stop').onclick = () => { jobs = []; pending = 0; finish(); };
function renderStops() {
  const tb = $('stops').tBodies[0]; tb.innerHTML = '';
  const list = stops.slice().sort((a, b) => b.read - a.read).slice(0, 40);
  for (const s of list) {
    const pct = Math.round(Math.max(0, Math.min(1, (s.read + 7.2) / 2.8)) * 100);
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${s.order.join('‑')}${s.refl === 'C' ? ' <b>C</b>' : ''}</td><td class="mono">${s.pos.map(p => A[p]).join('')}</td><td>${s.offset}</td><td class="mono">${s.plugs.join(' ') || '–'}</td><td><div class="bar"><div style="width:${pct}%"></div></div></td><td><button>Test</button></td>`;
    tr.querySelector('button').onclick = () => loadStop(s);
    tb.appendChild(tr);
  }
}
function loadStop(s) {
  M.order = s.order.slice(); M.refl = s.refl; M.start = s.pos.slice(); M.plugs = s.plugs.slice();
  locked = ''; s.S.forEach((v, i) => { if (v >= 0) locked += A[i]; });
  rebuild(); tab('machine'); decryptIntercept();
}

// ---------- hooks / init ----------
window.__bd = { E, C, M: () => M, cfg, selectMission, stops: () => stops, press, tab, loadStop };
buildMachine(); rebuild(); renderMissions(); selectMission(1);
})();
