/* Die Glocken vom Reschensee – Handy-App für das Krimidinner.
   Inhalte liegen verschlüsselt in d/. Der Schlüssel steckt im persönlichen Link (#...). */
{
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const para = s => esc(s).split(/\n\n+/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
const app = $('#app'), ov = $('#overlay'), toastEl = $('#toast');

/* ---------------- crypto ---------------- */
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function sha16(str) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16) + '.bin'; }
async function decrypt(keyB64, buf) {
  const k = await crypto.subtle.importKey('raw', unb64(keyB64), 'AES-GCM', false, ['decrypt']);
  const b = new Uint8Array(buf);
  return crypto.subtle.decrypt({name: 'AES-GCM', iv: b.slice(0, 12)}, k, b.slice(12));
}
async function getBin(path) { const r = await fetch('d/' + path); if (!r.ok) throw new Error('fehlt: ' + path); return r.arrayBuffer(); }
async function getJSON(keyB64, path) { return JSON.parse(new TextDecoder().decode(await decrypt(keyB64, await getBin(path)))); }

/* ---------------- icons ---------------- */
const I = {
  haus: '<path d="M8 30L32 10l24 20v24H8z" fill="#c98a4b" stroke="#2a1d16" stroke-width="3"/><path d="M4 32L32 8l28 24" fill="none" stroke="#f3ebd9" stroke-width="5" stroke-linecap="round"/><rect x="26" y="38" width="12" height="16" fill="#2a1d16"/><rect x="14" y="34" width="8" height="8" fill="#d4a94f"/><rect x="42" y="34" width="8" height="8" fill="#d4a94f"/>',
  koffer: '<rect x="8" y="22" width="48" height="32" rx="5" fill="#1f4e79" stroke="#f3ebd9" stroke-width="3"/><path d="M24 22v-6h16v6" fill="none" stroke="#f3ebd9" stroke-width="3"/><path d="M8 36h48" stroke="#d4a94f" stroke-width="3"/><circle cx="32" cy="36" r="4" fill="#d4a94f"/>',
  berg: '<path d="M4 54L24 18l10 16 8-12 18 32z" fill="#c98a4b" stroke="#2a1d16" stroke-width="3"/><path d="M24 18l-6 11 6-3 4 5 3-5z" fill="#f3ebd9"/><path d="M42 22l-4 7 4-2 3 3 2-3z" fill="#f3ebd9"/>',
  geweih: '<g fill="none" stroke="#f3ebd9" stroke-width="4" stroke-linecap="round"><path d="M28 52C18 44 12 32 12 14M15 32L4 26M13 22L6 12M30 52C30 40 26 32 22 24"/><path d="M36 52C46 44 52 32 52 14M49 32L60 26M51 22L58 12M34 52C34 40 38 32 42 24"/></g><circle cx="32" cy="54" r="5" fill="#9a2f2f"/>',
  feder: '<path d="M50 6C30 10 16 26 14 50l6-6c2-12 10-22 22-28C34 26 26 34 22 44c14-4 26-16 28-38z" fill="#f3ebd9" stroke="#2a1d16" stroke-width="2"/><path d="M14 50L8 58" stroke="#d4a94f" stroke-width="4" stroke-linecap="round"/>',
  pfote: '<g fill="#f3ebd9"><ellipse cx="32" cy="42" rx="13" ry="11"/><ellipse cx="16" cy="28" rx="6" ry="8"/><ellipse cx="26" cy="18" rx="6" ry="8"/><ellipse cx="38" cy="18" rx="6" ry="8"/><ellipse cx="48" cy="28" rx="6" ry="8"/></g>',
  kamera: '<rect x="6" y="18" width="52" height="36" rx="6" fill="#d45d8a" stroke="#f3ebd9" stroke-width="3"/><circle cx="32" cy="36" r="11" fill="#0b1a33" stroke="#f3ebd9" stroke-width="3"/><rect x="20" y="10" width="16" height="10" rx="3" fill="#f3ebd9"/><circle cx="48" cy="26" r="3" fill="#d4a94f"/>',
  kreuz: '<path d="M27 6h10v16h14v10H37v26H27V32H13V22h14z" fill="#d4a94f" stroke="#2a1d16" stroke-width="2"/>',
  damm: '<path d="M6 16h52l-8 40H14z" fill="#a9b6cc" stroke="#f3ebd9" stroke-width="3"/><path d="M6 30c8-4 12 4 20 0s12 4 20 0 8 2 12 0" stroke="#3d6fa8" stroke-width="4" fill="none"/><path d="M18 22h28M20 42h24" stroke="#2a1d16" stroke-width="2"/>',
  wolf: '<path d="M10 10l12 14h20l12-14v22c0 14-10 24-22 24S10 46 10 32z" fill="#a9b6cc" stroke="#f3ebd9" stroke-width="3"/><circle cx="24" cy="34" r="3" fill="#0b1a33"/><circle cx="40" cy="34" r="3" fill="#0b1a33"/><path d="M28 44h8l-4 5z" fill="#0b1a33"/>',
  cara: '<path d="M32 4l22 8v18c0 14-10 24-22 30C20 54 10 44 10 30V12z" fill="#16213f" stroke="#d4a94f" stroke-width="3"/><path d="M32 16l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#d4a94f"/><path d="M20 44h24" stroke="#9a2f2f" stroke-width="4"/>',
  phone: '<path d="M18 8c4 0 6 8 7 12 1 3-3 5-3 8 3 6 8 11 14 14 3 0 5-4 8-3 4 1 12 3 12 7 0 6-6 10-10 10C24 56 8 40 8 18c0-4 4-10 10-10z" fill="currentColor"/>',
  hang: '<path d="M14 50c10 0 26 0 36 0" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M8 34c16-12 32-12 48 0l-6 8-10-4v-6c-6-2-10-2-16 0v6l-10 4z" fill="currentColor"/>',
  glocke: '<path d="M32 8c-10 0-16 8-16 18v12l-6 8h44l-6-8V26c0-10-6-18-16-18z" fill="#d4a94f" stroke="#2a1d16" stroke-width="2"/><circle cx="32" cy="52" r="5" fill="#d4a94f" stroke="#2a1d16" stroke-width="2"/>',
  lupe: '<circle cx="26" cy="26" r="16" fill="none" stroke="#d4a94f" stroke-width="6"/><path d="M38 38l16 16" stroke="#d4a94f" stroke-width="8" stroke-linecap="round"/>',
  geruecht: '<path d="M8 14h40v26H24l-12 10v-10H8z" fill="#f3ebd9" stroke="#2a1d16" stroke-width="2"/><path d="M16 24h24M16 32h16" stroke="#9a2f2f" stroke-width="3"/>',
  // tab icons
  t_now: '<path d="M12 4v4M12 16v4M4 12h4M16 12h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/>',
  t_role: '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7" fill="none" stroke="currentColor" stroke-width="2"/>',
  t_ev: '<circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15l6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  t_guests: '<circle cx="8" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2 20c1-4 3-6 6-6s5 2 6 6M10 20c1-4 3-6 6-6s5 2 6 6" fill="none" stroke="currentColor" stroke-width="2"/>',
  t_notes: '<path d="M5 3h10l4 4v14H5z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11h8M8 15h8" stroke="currentColor" stroke-width="2"/>',
};
const svg = (k, vb = '0 0 64 64') => `<svg viewBox="${vb}" aria-hidden="true">${I[k] || ''}</svg>`;
const medal = r => `<div class="medal pic" style="background:${esc(r.color)}">${svg(r.emblem)}<img src="p/${esc(r.id)}.jpg" alt="" onerror="this.remove()"></div>`;
const tsvg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;

/* ---------------- state ---------------- */
let C, P, ME, KEY, OPT = {}, CAST = {}, SPEED = 1, ST, view = 'now';
const SK = () => 'krimi:' + ME.id;
function save() { try { localStorage.setItem(SK(), JSON.stringify(ST)); } catch (e) {} }
function loadState() { try { return JSON.parse(localStorage.getItem(SK())) || {}; } catch (e) { return {}; } }

/* ---------------- audio ---------------- */
let AC, master, buffers = {}, ringNode = null, playing = null;
function ac() {
  if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.connect(AC.destination); }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
async function buf(id) {
  if (buffers[id]) return buffers[id];
  const fn = C.audio[id]; if (!fn) return null;
  const key = id === 'call_epilog' ? C.S : P.G;
  const raw = await decrypt(key, await getBin(fn));
  buffers[id] = await new Promise((res, rej) => ac().decodeAudioData(raw, res, rej));
  return buffers[id];
}
async function play(id, {loop = false, vol = 1, onend} = {}) {
  const b = await buf(id); if (!b) return null;
  const a = ac(), s = a.createBufferSource(), g = a.createGain(), an = a.createAnalyser();
  s.buffer = b; s.loop = loop; g.gain.value = vol; an.fftSize = 64;
  s.connect(g); g.connect(an); an.connect(master);
  s.onended = () => onend && onend();
  s.start();
  return {stop() { try { s.stop(); } catch (e) {} }, an, dur: b.duration};
}
function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

/* ---------------- wake lock ---------------- */
let wl = null;
async function wake() { try { if ('wakeLock' in navigator && document.visibilityState === 'visible') { wl = await navigator.wakeLock.request('screen'); } } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (ST && ST.start) wake(); if (AC && AC.state !== 'running') AC.resume().catch(() => {}); tick(); } });

/* ---------------- boot ---------------- */
async function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const h = location.hash.slice(1);
  if (h === 'spielleiter') return leader();
  if (!h) return landing();
  const parts = h.split('~');
  KEY = parts[0];
  OPT = {lisa: parts[1] !== '0'};
  try { CAST = parts[2] ? JSON.parse(new TextDecoder().decode(unb64(parts[2]))) : {}; } catch (e) { CAST = {}; }
  SPEED = +(parts[3] || 1) || 1;
  try {
    P = await getJSON(KEY, await sha16('role:' + KEY));
    C = await getJSON(P.G, 'c.bin');
  } catch (e) {
    console.error(e);
    return landing('Dieser Link funktioniert nicht. Bitte frag den Gastgeber nach deinem persönlichen Link.');
  }
  ME = P; ST = loadState();
  document.title = C.title + ' · ' + ME.short;
  if (!ST.start) intro(); else shell();
}
function landing(msg) {
  $('#lmsg').textContent = msg || 'Am Silvesterabend bekommst du vom Gastgeber deinen persönlichen Link. Damit öffnest du hier deine Figur.';
  const f = document.createElement('div'); f.className = 'pfoot';
  f.innerHTML = '<a href="#spielleiter" class="muted">Für den Spielleiter</a>';
  $('#landing').append(f);
  addEventListener('hashchange', () => location.reload());
}

/* roster helpers */
const present = r => !(r.optional && !OPT[r.id]);
const roster = () => C.roster.filter(present);
const byId = id => C.roster.find(r => r.id === id);
const player = id => CAST[id] ? ` (${CAST[id]})` : '';

/* ---------------- intro (before start) ---------------- */
function intro() {
  const name = CAST[ME.id];
  app.innerHTML = `
  <section class="poster">
    <div class="art"><img src="poster.jpg" width="900" height="1273" alt="Plakat: Die Glocken vom Reschensee"></div>
    <div class="ptitle">
      <h1 class="sr">Die Glocken vom Reschensee</h1>
      <p class="lede">${name ? `Servus ${esc(name)}! ` : ''}Heute Abend bist du <b>${esc(ME.name)}</b>, ${esc(ME.job)}.</p>
    </div>
    <div class="pfoot">
      <button class="btn" id="readRole">Meine Rolle lesen</button>
      <button class="btn ghost small" id="howto">So läuft der Abend</button>
    </div>
  </section>`;
  $('#readRole').onclick = () => { view = 'role'; preShell(); };
  $('#howto').onclick = () => { view = 'rules'; preShell(); };
}
function preShell() {
  app.innerHTML = `<div class="shell"><header class="top"><div class="row"><div class="who"><b>${esc(ME.short)}</b><small>Vor dem Spiel</small></div></div></header>
   <main id="main"></main></div>`;
  const m = $('#main');
  m.innerHTML = `${startCard()}${view === 'rules' ? rulesHTML() : ''}${roleHTML()}${guestsHTML(false)}`;
  bindStart();
  if (view === 'rules') m.querySelector('#rules').scrollIntoView();
}
function startCard() {
  return `<div class="card red"><h3>Spielstart</h3>
  <p>Erst tippen, wenn alle am Tisch sitzen. Der Gastgeber zählt „3, 2, 1“, und dann tippen alle gleichzeitig. Ab dann kommen Hinweise, Anrufe und Geräusche automatisch.</p>
  <div class="check"><i>1</i><span>Ton laut, Handy nicht stumm. Anrufe bitte auf Lautsprecher.</span></div>
  <div class="check"><i>2</i><span>Diese Seite offen lassen. Der Bildschirm bleibt an, wenn möglich. Ein Ladekabel hilft.</span></div>
  <div class="check"><i>3</i><span>Tipp: Zum Home-Bildschirm hinzufügen, dann läuft es auch ohne Netz.</span></div>
  <p id="pre" class="muted" style="color:#f3ebd9">Lade Töne …</p>
  <button class="btn gold wide" id="go">Spiel starten</button></div>`;
}
async function preload() {
  const ids = Object.keys(C.audio).filter(i => i !== 'call_epilog');
  let n = 0; const el = () => $('#pre');
  for (const i of ids) { try { await getBin(C.audio[i]); } catch (e) {} n++; if (el()) el().textContent = `Töne geladen: ${n} von ${ids.length}`; }
  if (el()) el().textContent = 'Alles geladen. Das Spiel läuft jetzt auch ohne Netz.';
}
function bindStart() {
  preload();
  $('#go').onclick = () => confirmBox('Alle gleichzeitig?', 'Startet das Spiel jetzt auf deinem Handy. Am besten alle auf „3, 2, 1“.', 'Los geht’s', () => {
    ac(); play('sfx_notify', {vol: 0.01});
    ST = {start: Date.now(), rs: {r0: Date.now()}, fired: {}, seen: {}, done: {}, sus: {}, notes: '', feed: []};
    save(); wake(); view = 'now'; shell();
  });
}

/* ---------------- timeline ---------------- */
const ORDER = () => [...C.rounds.map(r => r.id), 'ak'];
const roundById = id => C.rounds.find(r => r.id === id);
const MIN = () => 60000 / SPEED;
function curRound() { const o = ORDER(); let c = 'r0'; for (const id of o) if (ST.rs[id]) c = id; return c; }
function nextDue() {
  const c = curRound(); if (c === 'ak') return null;
  const r = roundById(c); return ST.rs[c] + r.dur * MIN();
}
function startRound(id) { if (!ST.rs[id]) { ST.rs[id] = Date.now(); save(); onRound(id); } }
function onRound(id) {
  if (id === 'ak') { play('sfx_glocke'); vibrate([300, 200, 300]); toast('Die Anklage beginnt.'); }
  else { vibrate([200, 100, 200]); toast(`Neue Runde: ${roundById(id).course}. Lies deine neuen Hinweise.`); }
  ST.seen.now = false; render();
}
function myEvents(rid) {
  const out = [...roundById(rid).events.map(e => ({...e}))];
  const mine = P.rounds[rid]; if (mine) out.push(...mine.events);
  for (const f of P.fb) if (f.rid === rid && f.kind === 'event' && !OPT[f.absent]) out.push(f.item);
  return out.sort((a, b) => a.t - b.t);
}
function myHints(rid) {
  const h = [...(P.rounds[rid]?.hints || [])];
  for (const f of P.fb) if (f.rid === rid && f.kind === 'hint' && !OPT[f.absent]) h.push(f.item);
  return h;
}
let busy = false, queue = [];
function tick() {
  if (!ST || !ST.start) return;
  const o = ORDER(), now = Date.now();
  // auto advance
  for (let i = 1; i < o.length; i++) {
    const prev = o[i - 1], id = o[i];
    if (ST.rs[prev] && !ST.rs[id]) {
      const due = ST.rs[prev] + roundById(prev).dur * MIN();
      if (now >= due) startRound(id);
      break;
    }
  }
  // events
  for (const rid of o) {
    if (rid === 'ak' || !ST.rs[rid]) continue;
    for (const e of myEvents(rid)) {
      if (ST.fired[e.id]) continue;
      const due = ST.rs[rid] + e.t * MIN();
      if (now < due) continue;
      const late = now - due > 4 * 60000;
      ST.fired[e.id] = now; save();
      queue.push({e, late});
    }
  }
  runQueue();
  updClock();
}
async function runQueue() {
  if (busy || !queue.length) return;
  busy = true;
  const {e, late} = queue.shift();
  try { await fire(e, late); } catch (err) { console.error(err); }
  busy = false; render(); runQueue();
}
function fire(e, late) {
  ST.feed.unshift(e.id); ST.seen.now = false; save();
  if (late) { if (e.type === 'call') ST.missed = {...(ST.missed || {}), [e.id]: 1}; save(); return Promise.resolve(); }
  if (e.type === 'call') return incoming(e);
  if (e.type === 'sound') return atmo(e);
  if (e.type === 'evidence') { play('sfx_notify'); vibrate(120); toast('Neuer Beweis: ' + e.title); ST.seen.ev = false; save(); return Promise.resolve(); }
  if (e.type === 'rumor') { play('sfx_notify'); vibrate([100, 80, 100]); toast('Gerüchte-Runde! Lies dein Gerücht vor.'); return Promise.resolve(); }
  return Promise.resolve();
}
const findEvent = id => { for (const rid of ORDER()) { if (rid === 'ak') continue; for (const e of myEvents(rid)) if (e.id === id) return e; } return null; };

/* ---------------- call / atmosphere ---------------- */
function incoming(e) {
  return new Promise(done => {
    const el = document.createElement('div'); el.className = 'call ring';
    el.innerHTML = `<div><p class="st">Eingehender Anruf</p><div class="ava pic"><img src="p/commissario.jpg" alt=""></div><h2>Commissario Tappeiner</h2><p class="st">Carabinieri Mals</p>
      <p style="margin-top:14px">${esc(e.text || '')}</p><div class="bars" hidden>${'<i></i>'.repeat(18)}</div><div class="after" hidden></div></div>
      <div class="acts"><div><button class="no" aria-label="Später">${svg('hang')}</button><span>Später</span></div><div><button class="ok" aria-label="Annehmen">${svg('phone')}</button><span>Annehmen</span></div></div>`;
    document.body.append(el);
    let ring; play('sfx_ring', {loop: true, vol: 0.9}).then(r => ring = r);
    const vi = setInterval(() => vibrate([700, 300, 700]), 2000); vibrate([700, 300, 700]);
    const auto = setTimeout(() => later(), 75000);
    const stopRing = () => { clearInterval(vi); clearTimeout(auto); ring && ring.stop(); vibrate(0); };
    const close = () => { el.remove(); done(); };
    const later = () => { stopRing(); ST.missed = {...(ST.missed || {}), [e.id]: 1}; save(); close(); toast('Verpasster Anruf. Du kannst ihn unter „Jetzt“ anhören.'); };
    el.querySelector('.no').onclick = later;
    el.querySelector('.ok').onclick = () => { stopRing(); el.classList.remove('ring'); talk(e, el, close); };
  });
}
async function talk(e, el, close) {
  const st0 = el.querySelector('.st'); if (st0) st0.textContent = 'Im Gespräch';
  if (ST.missed) { delete ST.missed[e.id]; save(); }
  el.querySelector('.acts').innerHTML = `<div style="width:100%"><span class="speak">🔊 Lautsprecher an, alle hören zu</span><p style="margin-top:12px"><button class="btn ghost small" id="trB">Mitlesen</button> <button class="btn ghost small" id="endB">Auflegen</button></p></div>`;
  const bars = el.querySelector('.bars'); bars.hidden = false;
  const after = el.querySelector('.after');
  const tr = document.createElement('div'); tr.className = 'trans'; tr.hidden = true; tr.textContent = e.tr || ''; after.before(tr);
  el.querySelector('#trB').onclick = () => { tr.hidden = !tr.hidden; };
  let p, raf;
  const fin = () => { cancelAnimationFrame(raf); bars.hidden = true; after.hidden = false;
    after.innerHTML = `<b>Jetzt du:</b> ${esc(e.after || 'Erzähl den anderen, was der Commissario gesagt hat.')}`;
    el.querySelector('#endB').textContent = 'Schließen'; el.querySelector('#endB').onclick = close; ST.heard = {...(ST.heard || {}), [e.id]: 1}; save(); };
  el.querySelector('#endB').onclick = () => { p && p.stop(); fin(); };
  p = await play(e.audio, {onend: fin});
  if (!p) return fin();
  const d = new Uint8Array(p.an.frequencyBinCount), is = bars.querySelectorAll('i');
  const loop = () => { p.an.getByteFrequencyData(d); is.forEach((x, i) => x.style.height = (6 + d[(i % 16) + 1] / 6) + 'px'); raf = requestAnimationFrame(loop); };
  loop();
}
function atmo(e) {
  return new Promise(done => {
    if (e.flicker) { const f = document.createElement('div'); f.className = 'flicker'; document.body.append(f); setTimeout(() => f.remove(), 2600); }
    play(e.audio, {vol: 0.9});
    vibrate(e.flicker ? [60, 80, 60, 300, 60] : 80);
    if (!e.text) return done();
    const el = document.createElement('div'); el.className = 'atmo';
    el.innerHTML = `<div class="box">${svg(e.audio === 'sfx_seeglocken' ? 'glocke' : 'geweih')}<p>${esc(e.text)}</p><button class="btn small">Weiter</button></div>`;
    el.querySelector('svg').style.cssText = 'width:80px;height:80px';
    document.body.append(el);
    const t = setTimeout(() => { el.remove(); done(); }, 25000);
    el.querySelector('button').onclick = () => { clearTimeout(t); el.remove(); done(); };
  });
}
async function replay(id) {
  const e = findEvent(id); if (!e) return;
  if (e.type === 'call') {
    const el = document.createElement('div'); el.className = 'call';
    el.innerHTML = `<div><p class="st">${ST.missed && ST.missed[id] ? 'Verpasster Anruf' : 'Anruf noch einmal anhören'}</p><div class="ava pic"><img src="p/commissario.jpg" alt=""></div><h2>Commissario Tappeiner</h2><p style="margin-top:14px">${esc(e.text || '')}</p><div class="bars" hidden>${'<i></i>'.repeat(18)}</div><div class="after" hidden></div></div><div class="acts"></div>`;
    document.body.append(el);
    talk(e, el, () => { el.remove(); render(); });
  } else if (e.type === 'evidence') evModal(e);
  else if (e.type === 'sound') play(e.audio);
}

/* ---------------- modal helpers ---------------- */
function modal(html, bind) { ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`; ov.hidden = false; bind && bind(ov.firstElementChild); }
function closeModal() { ov.hidden = true; ov.innerHTML = ''; }
ov.addEventListener('click', e => { if (e.target === ov) closeModal(); });
function confirmBox(title, text, ok, fn) {
  modal(`<h3>${esc(title)}</h3><p>${esc(text)}</p><div class="row"><button class="btn ghost" style="color:var(--ink);border-color:#c9b28c" id="mx">Abbrechen</button><button class="btn" id="mo">${esc(ok)}</button></div>`, m => {
    $('#mx', m).onclick = closeModal; $('#mo', m).onclick = () => { closeModal(); fn(); };
  });
}
let tt;
function toast(t) { toastEl.textContent = t; toastEl.hidden = false; clearTimeout(tt); tt = setTimeout(() => toastEl.hidden = true, 6000); }
toastEl.onclick = () => toastEl.hidden = true;
function evModal(e) {
  modal(`<p class="lab" style="color:#7a5a3e;font-weight:700;margin:0">Beweisstück</p><h3>${esc(e.title)}</h3><div class="pic">${e.svg || ''}</div><p>${esc(e.text || '')}</p>
    ${e.audio ? '<button class="btn small" id="pa">▶ Ton abspielen</button>' : ''}<div class="row"><button class="btn gold" id="mc">Schließen</button></div>`, m => {
    $('#mc', m).onclick = closeModal;
    const pa = $('#pa', m); if (pa) { let pl; pa.onclick = async () => { if (pl) { pl.stop(); pl = null; pa.textContent = '▶ Ton abspielen'; return; } pa.textContent = '■ Stopp'; pl = await play(e.audio, {onend: () => { pl = null; pa.textContent = '▶ Ton abspielen'; }}); }; }
  });
}

/* ---------------- shell ---------------- */
function shell() {
  app.innerHTML = `<div class="shell"><header class="top"><div class="row"><div class="who"><b>${esc(ME.short)}</b><small id="rname"></small></div><div class="clock" id="clk"></div></div><div class="steps" id="steps"></div></header>
  <main id="main"></main>
  <nav class="tabs" aria-label="Bereiche">
   ${[['now', 't_now', 'Jetzt'], ['role', 't_role', 'Rolle'], ['ev', 't_ev', 'Beweise'], ['guests', 't_guests', 'Gäste'], ['notes', 't_notes', 'Notizen']].map(([k, ic, l]) => `<button data-v="${k}">${tsvg(ic)}${l}<span class="dot" hidden></span></button>`).join('')}
  </nav></div>`;
  app.querySelectorAll('nav.tabs button').forEach(b => b.onclick = () => { view = b.dataset.v; ST.seen[view] = true; save(); render(); scrollTo(0, 0); });
  if (!window.__t) { window.__t = setInterval(tick, 1000); }
  render(); tick();
  if (AC && AC.state !== 'running') soundBanner(); else if (!AC) soundBanner();
}
function soundBanner() {
  toastEl.innerHTML = '🔈 Tippe hier, damit Töne und Anrufe funktionieren.'; toastEl.hidden = false;
  toastEl.onclick = () => { ac(); play('sfx_notify', {vol: 0.3}); toastEl.hidden = true; toastEl.onclick = () => toastEl.hidden = true; wake(); };
}
function updClock() {
  const c = $('#clk'); if (!c) return;
  const due = nextDue(), cur = curRound();
  if (!due) { c.innerHTML = `<b>Anklage</b>`; return; }
  const s = Math.max(0, Math.round((due - Date.now()) / 1000 * SPEED));
  c.innerHTML = `nächste Runde<b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b>`;
}
function render() {
  if (!$('#main')) return;
  const cur = curRound(), o = ORDER(), idx = o.indexOf(cur);
  $('#steps').innerHTML = o.map((id, i) => `<i class="${i < idx ? 'on' : i === idx ? 'now' : ''}"></i>`).join('');
  $('#rname').textContent = cur === 'ak' ? 'Die Anklage' : `${roundById(cur).course}: ${roundById(cur).title}`;
  app.querySelectorAll('nav.tabs button').forEach(b => {
    b.setAttribute('aria-current', b.dataset.v === view ? 'page' : 'false');
    const dot = b.querySelector('.dot'); dot.hidden = !((b.dataset.v === 'now' && ST.seen.now === false && view !== 'now') || (b.dataset.v === 'ev' && ST.seen.ev === false && view !== 'ev'));
  });
  if (view === 'now') ST.seen.now = true; if (view === 'ev') ST.seen.ev = true;
  const m = $('#main');
  const keepScroll = scrollY;
  if (view === 'now') m.innerHTML = cur === 'ak' ? anklageHTML() : nowHTML(cur);
  else if (view === 'role') m.innerHTML = roleHTML();
  else if (view === 'ev') m.innerHTML = evHTML();
  else if (view === 'guests') m.innerHTML = guestsHTML(true);
  else if (view === 'notes') m.innerHTML = notesHTML();
  bindView();
  scrollTo(0, keepScroll);
  updClock();
}

/* ---------------- views ---------------- */
function nowHTML(cur) {
  const r = roundById(cur), mine = P.rounds[cur] || {}, n = ORDER().indexOf(cur);
  const hints = myHints(cur);
  const fired = ST.feed.map(findEvent).filter(Boolean).filter(e => e.id.startsWith(cur + '-'));
  const rumorOn = fired.some(e => e.type === 'rumor');
  const older = ST.feed.map(findEvent).filter(Boolean).filter(e => !e.id.startsWith(cur + '-'));
  const nx = ORDER()[n + 1];
  return `<div class="round-head"><div class="num">${n === 0 ? '✦' : n}</div><div><small>${esc(r.course)}</small><h2>${esc(r.title)}</h2></div></div>
  <div class="card dark"><p>${esc(r.intro)}</p></div>
  ${hints.length ? `<div class="card"><p class="lab">Deine Hinweise</p>${hints.map(h => `<div class="hint ${h.self ? 'self' : ''}"><div class="ic">${h.self ? '★' : '!'}</div><div><span class="tag">${h.self ? 'Über dich, darfst du verschweigen' : 'Musst du erzählen'}</span><div>${esc(h.t)}</div></div></div>`).join('')}</div>` : ''}
  ${rumorOn && mine.rumor ? `<div class="card red"><p class="lab">Dein Gerücht, laut vorlesen</p><p class="big">${esc(mine.rumor)}</p></div>` : ''}
  ${mine.task ? `<div class="card"><p class="lab">Geheime Aufgabe, nicht verraten</p><label class="task"><input type="checkbox" data-task="${cur}" ${ST.done[cur] ? 'checked' : ''}><span>${esc(mine.task)}</span></label></div>` : ''}
  ${fired.length ? `<p class="lab" style="color:var(--gold);font-weight:700">Diese Runde</p><div class="feed">${fired.map(feedItem).join('')}</div>` : ''}
  ${older.length ? `<p class="lab" style="color:var(--gold);font-weight:700;margin-top:16px">Vorher</p><div class="feed">${older.map(feedItem).join('')}</div>` : ''}
  <div class="next">${nx ? `<button class="btn ghost small" id="adv">${nx === 'ak' ? 'Anklage jetzt starten' : 'Nächste Runde jetzt starten'}</button><p>Startet automatisch, wenn die Zeit oben abgelaufen ist.</p>` : ''}
  <p><button class="btn ghost small" id="sndT">🔈 Ton testen</button></p></div>`;
}
function feedItem(e) {
  const missed = ST.missed && ST.missed[e.id];
  const ic = e.type === 'call' ? 'cara' : e.type === 'evidence' ? 'lupe' : e.type === 'rumor' ? 'geruecht' : 'glocke';
  const t = e.type === 'call' ? (missed ? 'Verpasster Anruf: Commissario' : 'Anruf vom Commissario') : e.type === 'evidence' ? e.title : e.type === 'rumor' ? 'Gerüchte-Runde' : 'Geräusch';
  const sub = e.type === 'call' ? (missed ? 'Tippen zum Anhören, Lautsprecher an!' : 'Noch einmal anhören') : e.type === 'evidence' ? 'Ansehen' : e.type === 'rumor' ? 'Lies dein Gerücht oben vor' : (e.text ? e.text.slice(0, 60) + '…' : 'Abspielen');
  return `<button class="fi" data-ev="${e.id}"><span class="em">${svg(ic)}</span><span><b>${esc(t)}</b><small>${esc(sub)}</small></span><span class="go">›</span></button>`;
}
function roleHTML() {
  const r = ME;
  return `<div class="rolehead">${medal(r)}<div><h2>${esc(r.name)}</h2><p>${esc(r.age)} Jahre · ${esc(r.job)}</p></div></div>
  ${r.murderer ? `<div class="mur">Du bist die Täterin.</div>` : ''}
  <div class="card"><p class="lab">Wer du bist</p>${para(r.bio)}</div>
  <div class="card"><p class="lab">Das Opfer</p><h3>${esc(C.victim.name)}</h3><p>${esc(C.victim.text)}</p></div>
  <div class="card"><p class="lab">Dein Abend, wie er wirklich war</p><ul class="tl">${r.evening.map(([t, x]) => `<li><b>${esc(t)}</b><span>${esc(x)}</span></li>`).join('')}</ul></div>
  <div class="card secret"><h3>Deine Geheimnisse</h3><ul>${r.secrets.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
  ${r.lie ? `<div class="card red"><p class="lab">So lügst du dich durch</p><ul class="clean">${r.lie.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
  <div class="card"><p class="lab">Deine Ziele</p><ul class="clean">${r.goals.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
  <div class="card"><p class="lab">Was du über die anderen weißt</p><div class="know">${roster().filter(x => x.id !== r.id).map(x => `<div><b>${esc(x.short)}</b><span>${esc(r.others[x.id] || '')}</span></div>`).join('')}</div></div>
  <div class="card"><p class="lab">Kostüm-Tipp</p><p>${esc(r.costume)}</p></div>
  ${rulesHTML()}`;
}
function rulesHTML() {
  return `<div class="card dark" id="rules"><h3>Spielregeln</h3><ul class="clean">
  <li>Nur der Täter darf lügen. Er sollte aber nah an der Wahrheit bleiben.</li>
  <li>Der Täter sitzt sicher am Tisch. Der Commissario und Leute, die nicht mitspielen, sind unschuldig.</li>
  <li>Hinweise über andere musst du erzählen. Hinweise über dich darfst du verschweigen. Fragt dich jemand direkt, musst du ehrlich antworten (außer du bist der Täter).</li>
  <li>Was nicht in deiner Rolle steht, darfst du erfinden. Manche irren sich auch, ohne zu lügen. Wer lügt, ist also nicht automatisch der Mörder.</li>
  <li>Bleib den ganzen Abend in deiner Rolle und sprich alle mit ihrem Rollennamen an.</li>
  <li>Zeig niemandem dein Handy, außer ein Hinweis oder Beweis sagt, dass du es zeigen sollst.</li>
  <li>Ablauf: Ankunft, dann je eine Hinweisrunde zu Vorspeise, Hauptgang und Dessert, zum Schluss die Anklage. Zusammen etwa 2½ Stunden.</li></ul></div>`;
}
function guestsHTML(live) {
  return `<h2 style="margin:8px 0 12px">Die Gäste</h2><div class="guests">${roster().map(r => `<div class="card guest">${medal(r)}<div>
   <h3>${esc(r.name)}</h3>${CAST[r.id] ? `<div class="pl">gespielt von ${esc(CAST[r.id])}${r.id === ME.id ? ' (du)' : ''}</div>` : r.id === ME.id ? '<div class="pl">das bist du</div>' : ''}
   <p>${esc(r.public)}</p>
   ${live && r.id !== ME.id ? `<div class="sus">Dein Verdacht <span>${[1, 2, 3].map(v => `<button data-sus="${r.id}" data-v="${(ST.sus[r.id] || 0) === v ? v - 1 : v}" class="${(ST.sus[r.id] || 0) >= v ? 'on' : ''}" aria-label="Verdacht Stufe ${v}">${(ST.sus[r.id] || 0) >= v ? '●' : '○'}</button>`).join(' ')}</span></div>` : ''}
   </div></div>`).join('')}</div>
   <div class="card"><p class="lab">Das Opfer</p><h3>${esc(C.victim.name)}</h3><p>${esc(C.victim.text)}</p></div>`;
}
function evHTML() {
  const evs = ST.feed.map(findEvent).filter(e => e && e.type === 'evidence');
  return `<h2 style="margin:8px 0 12px">Beweise</h2><div class="evs">
  <button class="card ev" data-plan="1"><div class="pic">${C.plan}</div><div class="cap"><b>Grundriss der Jägerstube</b><small>Immer verfügbar</small></div></button>
  ${evs.map(e => `<button class="card ev" data-ev="${e.id}"><div class="pic">${e.svg}</div><div class="cap"><b>${esc(e.title)}</b><small>${esc((e.text || '').slice(0, 80))}</small></div></button>`).join('')}</div>
  ${evs.length ? '' : '<p class="muted">Neue Beweise erscheinen hier im Laufe des Abends.</p>'}
  <div class="card dark"><p class="lab">Die Ausgangslage</p>${para(C.prolog)}<button class="btn small" id="pro">▶ Prolog anhören</button></div>`;
}
function notesHTML() {
  return `<h2 style="margin:8px 0 12px">Notizen</h2><div class="card notes"><label class="f" for="nt">Deine Notizen (bleiben auf diesem Handy)</label><textarea id="nt" placeholder="Wer war wann wo? Was passt nicht zusammen?">${esc(ST.notes || '')}</textarea></div>
  <div class="card"><p class="lab">Zeitleiste zum Ausfüllen</p><p class="muted">Tipp: Schreib zu jeder Uhrzeit, wer wo war. 17:50 · 18:00 · 18:10 · 18:20 · 18:22 · 18:30 · 18:36 · 18:40 · 18:47 · 19:05</p></div>
  <div class="card dark"><p class="lab">Hilfe</p><p>Spielt das Handy keinen Ton, tippe unter „Jetzt“ auf „Ton testen“. Hast du einen Anruf verpasst, findest du ihn unter „Jetzt“.</p>
  <button class="btn ghost small" id="reset">Spiel auf diesem Handy zurücksetzen</button></div>`;
}
function anklageHTML() {
  const v = ST.vote || {};
  const opts = roster().map(r => `<option value="${r.id}" ${v.who === r.id ? 'selected' : ''}>${esc(r.name)}${r.id === ME.id ? ' (ich)' : ''}</option>`).join('');
  if (ST.solved) return solutionHTML();
  return `<div class="round-head"><div class="num">⚖</div><div><small>Nach dem Dessert</small><h2>Die Anklage</h2></div></div>
  <div class="card dark"><p>${esc(C.anklage.text)}</p></div>
  <div class="card"><p class="lab">Dein Verdacht</p>
   <label class="f" for="vw">Wer hat Alois Plangger ermordet?</label><select id="vw"><option value="">Bitte wählen</option>${opts}</select>
   <label class="f" for="vt">Wann ist Alois wirklich gestorben?</label><select id="vt">${['', '18:00', '18:22', '18:36', '18:41', '18:47', '19:05'].map(t => `<option ${v.time === t ? 'selected' : ''} value="${t}">${t || 'Bitte wählen'}</option>`).join('')}</select>
   <label class="f" for="vm">Motiv</label><textarea id="vm" placeholder="Warum?">${esc(v.motive || '')}</textarea>
   <label class="f" for="vh">Wie hat der Täter getäuscht?</label><textarea id="vh" placeholder="Alibi, Uhr, Weg ins Haus …">${esc(v.how || '')}</textarea>
   <p style="margin-top:12px"><button class="btn wide" id="vs">Verdacht festhalten</button></p></div>
  ${v.who ? `<div class="card red"><p class="lab">Lies das laut vor</p><p class="big">Ich klage ${esc(byId(v.who).name)} an. ${v.time ? `Alois starb um ${esc(v.time)} Uhr. ` : ''}${esc(v.motive || '')} ${esc(v.how || '')}</p></div>` : ''}
  <div class="card dark center"><p>Erst wenn alle ihren Verdacht gesagt haben:</p><button class="btn gold" id="sol">Auflösung</button></div>`;
}
let SOL;
function solutionHTML() {
  if (!SOL) return '<p>Lade …</p>';
  const s = SOL.solution, mur = s.murderer === ME.id, v = ST.vote || {};
  const right = v.who === s.murderer;
  return `<div class="round-head"><div class="num">✦</div><div><small>Die Wahrheit</small><h2>Auflösung</h2></div></div>
  ${mur ? `<div class="card red"><p class="lab">Steh jetzt auf und lies dein Geständnis laut vor</p>${para(SOL.confession)}<button class="btn gold" id="epi">Danach: Commissario anrufen lassen</button></div>` :
    `<div class="card dark center"><p class="big">Der Täter oder die Täterin steht jetzt auf und gesteht. Hört zu!</p></div>`}
  <div class="card"><p class="lab">Die Lösung</p><h3>${esc(s.summary)}</h3>${s.points.map(([h, t]) => `<p><b>${esc(h)}.</b> ${esc(t)}</p>`).join('')}</div>
  ${v.who ? `<div class="card ${right ? 'red' : 'dark'} center"><p class="big">${right ? 'Du hattest recht. Meisterdetektiv!' : `Dein Tipp war ${esc(byId(v.who).name)}. Knapp daneben.`}</p><p>Geheime Aufgaben geschafft: ${Object.values(ST.done).filter(Boolean).length} von ${Object.keys(P.rounds).filter(k => P.rounds[k].task).length}</p></div>` : ''}
  <div class="card dark"><p class="lab">Epilog</p><p>${esc(s.epilog)}</p>${mur ? '' : '<button class="btn small" id="epi">▶ Letzter Anruf des Commissario</button>'}</div>
  <div class="card center"><h3>Ein gutes neues Jahr 2027!</h3><p>Danke fürs Mitspielen.</p></div>`;
}

/* ---------------- bindings ---------------- */
function bindView() {
  const m = $('#main');
  m.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => replay(b.dataset.ev));
  const pl = m.querySelector('[data-plan]'); if (pl) pl.onclick = () => evModal({title: 'Grundriss der Jägerstube', svg: C.plan, text: 'Erdgeschoss, 1. Stock und Keller. Die hintere Stiege führt außen vom Trophäenzimmer hinunter zum Schupfen.'});
  m.querySelectorAll('[data-task]').forEach(c => c.onchange = () => { ST.done[c.dataset.task] = c.checked; save(); });
  m.querySelectorAll('[data-sus]').forEach(b => b.onclick = () => { ST.sus[b.dataset.sus] = +b.dataset.v; save(); render(); });
  const adv = $('#adv', m); if (adv) adv.onclick = () => confirmBox('Nächste Runde starten?', 'Am besten alle gleichzeitig, wenn der nächste Gang kommt. Sonst startet sie automatisch.', 'Starten', () => { const o = ORDER(); startRound(o[o.indexOf(curRound()) + 1]); });
  const snd = $('#sndT', m); if (snd) snd.onclick = () => { ac(); play('sfx_glocke'); wake(); };
  const nt = $('#nt', m); if (nt) nt.oninput = () => { ST.notes = nt.value; save(); };
  const rs = $('#reset', m); if (rs) rs.onclick = () => confirmBox('Wirklich zurücksetzen?', 'Alle Notizen und der Spielstand auf diesem Handy werden gelöscht.', 'Zurücksetzen', () => { localStorage.removeItem(SK()); location.reload(); });
  const pro = $('#pro', m); if (pro) pro.onclick = () => play(C.prologAudio);
  const vs = $('#vs', m); if (vs) vs.onclick = () => { ST.vote = {who: $('#vw').value, time: $('#vt').value, motive: $('#vm').value.trim(), how: $('#vh').value.trim()}; save(); render(); };
  ['vw', 'vt', 'vm', 'vh'].forEach(i => { const el = $('#' + i, m); if (el) el.onchange = () => { ST.vote = {...(ST.vote || {}), who: $('#vw').value, time: $('#vt').value, motive: $('#vm').value.trim(), how: $('#vh').value.trim()}; save(); }; });
  const so = $('#sol', m); if (so) so.onclick = () => confirmBox('Auflösung zeigen?', 'Haben alle ihren Verdacht laut gesagt?', 'Ja, Auflösung', async () => { await loadSol(); ST.solved = Date.now(); save(); play('sfx_seeglocken', {vol: 0.6}); render(); });
  const ep = $('#epi', m); if (ep) ep.onclick = () => { const el = document.createElement('div'); el.className = 'call'; el.innerHTML = `<div><p class="st">Anruf</p><div class="ava pic"><img src="p/commissario.jpg" alt=""></div><h2>Commissario Tappeiner</h2><div class="bars" hidden>${'<i></i>'.repeat(18)}</div><div class="after" hidden></div></div><div class="acts"></div>`; document.body.append(el); talk({id: 'epilog', audio: 'call_epilog', tr: '', after: 'Prost Neujahr!'}, el, () => el.remove()); };
}
async function loadSol() { if (!SOL) SOL = await getJSON(C.S, 's.bin'); }

/* ---------------- Spielleiter ---------------- */
function leader() {
  app.innerHTML = `<div class="shell"><header class="top"><div class="row"><div class="who"><b>Spielleiter</b><small>Links für alle Gäste erstellen</small></div></div></header><main id="main">
  <div class="card"><h3>Passwort</h3><p>Hier erstellst du die persönlichen Links. Du siehst nur Namen und Berufe der Figuren, keine Geheimnisse.</p>
  <label class="f" for="pw">Spielleiter-Passwort</label><input type="password" id="pw" autocomplete="off"><p style="margin-top:12px"><button class="btn" id="pwb">Öffnen</button></p><p id="pwe" class="muted"></p></div></main></div>`;
  $('#pwb').onclick = async () => {
    try {
      const salt = (await (await fetch('d/salt.txt')).text()).trim();
      const base = await crypto.subtle.importKey('raw', new TextEncoder().encode($('#pw').value), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: 150000}, base, 256);
      const L = await getJSON(b64u(bits), 'l.bin');
      leaderForm(L.roles);
    } catch (e) { $('#pwe').textContent = 'Falsches Passwort.'; }
  };
}
function leaderForm(roles) {
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('krimi:cast') || '{}'); } catch (e) {}
  const m = $('#main');
  const draw = () => {
    const lisa = saved.__lisa !== false;
    m.innerHTML = `<div class="card"><h3>1. Wer spielt wen?</h3><p>Trag zu jeder Figur den Namen ein. Frauenrollen: ${roles.filter(r => r.sex === 'w').map(r => esc(r.short)).join(', ')}. ${esc(roles.find(r => r.optional)?.short || '')} ist optional.</p>
    <label class="check"><input type="checkbox" id="lisa" ${lisa ? 'checked' : ''} style="width:22px;height:22px"> <span>${esc(roles.find(r => r.optional)?.name || '')} spielt mit (10. Person)</span></label>
    ${roles.filter(r => lisa || !r.optional).map(r => `<div class="leader-row"><label for="n_${r.id}"><b>${esc(r.name)}</b> · ${r.sex === 'w' ? 'Frau' : 'Mann'} · ${esc(r.job)}</label><input type="text" id="n_${r.id}" value="${esc(saved[r.id] || '')}" placeholder="Name des Gastes"></div>`).join('')}
    <p style="margin-top:12px"><button class="btn" id="mk">Links erstellen</button></p></div><div id="links"></div>
    <div class="card dark"><h3>Am Abend</h3><ul class="clean"><li>Schick jedem am Nachmittag seinen Link (WhatsApp-Knopf unten).</li><li>Alle lesen ihre Rolle vorher und ziehen sich passend an.</li><li>Beim Aperitif zählst du „3, 2, 1“, und alle tippen gleichzeitig auf „Spiel starten“.</li><li>Ein Gang pro Runde: Vorspeise etwa 20 Minuten nach dem Start, Hauptgang nach etwa 55, Dessert nach etwa 95 Minuten.</li></ul></div>`;
    $('#lisa').onchange = e => { saved.__lisa = e.target.checked; localStorage.setItem('krimi:cast', JSON.stringify(saved)); draw(); };
    $('#mk').onclick = () => {
      const act = roles.filter(r => lisa || !r.optional);
      act.forEach(r => saved[r.id] = $('#n_' + r.id).value.trim()); localStorage.setItem('krimi:cast', JSON.stringify(saved));
      const cast = {}; act.forEach(r => { if (saved[r.id]) cast[r.id] = saved[r.id]; });
      const castB = b64u(new TextEncoder().encode(JSON.stringify(cast)));
      const base = location.href.split('#')[0];
      $('#links').innerHTML = `<div class="card"><h3>2. Links verschicken</h3><p>Jeder Link ist geheim und gehört nur dieser Person. Öffne keinen fremden Link, sonst siehst du deren Geheimnisse.</p>${act.map(r => {
        const url = `${base}#${r.key}~${lisa ? 1 : 0}~${castB}`;
        const who = saved[r.id] || r.short;
        const msg = `Servus ${who}! Silvester-Krimi in der Jägerstube: Du spielst ${r.name}. Lies deine Rolle vorher, aber zeig sie niemandem. Hier ist dein geheimer Link: ${url}`;
        return `<div class="leader-row"><b>${esc(who)} → ${esc(r.name)}</b><div class="acts"><a class="btn small" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a><button class="btn ghost small" style="color:var(--ink);border-color:#c9b28c" data-copy="${esc(url)}">Link kopieren</button></div></div>`;
      }).join('')}</div>`;
      $('#links').querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Kopiert ✓'; } catch (e) { prompt('Link kopieren:', b.dataset.copy); } });
      $('#links').scrollIntoView({behavior: 'smooth'});
    };
  };
  draw();
}

boot();
}
