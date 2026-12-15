import * as THREE from 'three';
import { RoomEnvironment } from '../../vendor/addons/RoomEnvironment.js';
import { buildWorld } from './world.js';
import { SCRIPTS } from './scripts.js';
import { fmt, plain, makeRng, el, store } from '../util.js';
import { Scene, nmColor } from '../scene.js';
import { buildItem, icon, HandView, typeOf } from './items.js';
import { Marker, stationPositions, taskStations, bestAction, STATION_NAMES } from './tutor.js';

const params = new URLSearchParams(location.search);
const pmode = params.get('mode') || 'exp';
const expId = params.get('exp') || (pmode === 'burner' ? 'burner' : pmode === 'open' ? 'open' : '1');
const MODE = params.get('ta') || (expId === 'open' ? 'free' : 'tutor'); // tutor | live | end
const TA_LIVE = MODE === 'live', TUTOR = MODE === 'tutor';
const SCRIPT = SCRIPTS[expId];
const rng = makeRng();

// ---------------- renderer & world ----------------
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const { scene, interactables, colliders, spots, surfaces } = buildWorld();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
const camera = new THREE.PerspectiveCamera(68, 1, .05, 60);
camera.position.set(0, 1.62, 5.6);
let yaw = 0, pitch = -0.1;
const hand = new HandView();
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); hand.resize(w, h); }
addEventListener('resize', resize); resize();
const POS = stationPositions(interactables);
const marker = new Marker(scene);

// flame on your burner
const flameGroup = new THREE.Group(); flameGroup.position.copy(spots.burnerFlame); scene.add(flameGroup);
const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(.035, .16, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x5a78ff, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide }));
const flameInner = new THREE.Mesh(new THREE.ConeGeometry(.018, .06, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: .9, depthWrite: false }));
flameOuter.position.y = .08; flameInner.position.y = .03; flameGroup.add(flameOuter, flameInner); flameGroup.visible = false;
const flameLight = new THREE.PointLight(0x6f8cff, 0, 2); flameGroup.add(flameLight);

// ---------------- state ----------------
const S = {
  inv: new Set(), placed: new Map(), held: null, sheet: {}, truth: {}, recDue: [], deductions: [], notes: [], t0: Date.now(),
  task: 0, done: new Set(), burner: { gasOn: false, lit: false, air: .15, gas: .6, unlitSince: null }, v: {}, rng, finished: false,
};
const owns = n => S.inv.has(n) || S.placed.has(n);

// ---------------- controls ----------------
const keys = {};
let locked = false, panelOpen = false, drag = null;
canvas.addEventListener('mousedown', e => { if (panelOpen || !document.getElementById('start').hidden) return; drag = { x: e.clientX, y: e.clientY, moved: false }; });
addEventListener('mousemove', e => {
  if (locked) { yaw -= e.movementX * .0022; pitch = clampP(pitch - e.movementY * .0022); return; }
  if (drag && e.buttons) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true; yaw -= dx * .004; pitch = clampP(pitch - dy * .004); drag.x = e.clientX; drag.y = e.clientY; }
});
addEventListener('mouseup', () => { if (drag && !drag.moved && !panelOpen && target) useTarget(); drag = null; });
canvas.addEventListener('mousedown', e => { if (locked && e.button === 0) useTarget(); });
const clampP = p => Math.max(-1.3, Math.min(1.2, p));
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; showHint(); });
addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) { if (e.key === 'Escape') { e.target.blur(); closePanel(); } if (e.key === 'Tab' && e.target.closest('#sheet')) { e.preventDefault(); toggleSheet(); } return; }
  keys[e.code] = true;
  if (e.code === 'KeyE' && !panelOpen) useTarget();
  if (e.code === 'Tab') { e.preventDefault(); toggleSheet(); }
  if (e.code === 'KeyM') toggleEPS();
  if (e.code === 'KeyL' && !panelOpen) { if (locked) document.exitPointerLock(); else canvas.requestPointerLock?.(); }
  if (e.code === 'KeyG' && !panelOpen) placeHeld();
  if (e.code === 'KeyQ' && !panelOpen) equip(null);
  if (/^Digit[1-9]$/.test(e.code) && !panelOpen) { const list = hotbarItems(); const it = list[+e.code.slice(5) - 1]; if (it) equip(it); }
  if (e.code === 'Escape' && panelOpen) closePanel();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('wheel', e => { if (panelOpen || !locked) return; const list = hotbarItems(); if (!list.length) return; let k = list.indexOf(S.held); k = (k + (e.deltaY > 0 ? 1 : -1) + list.length) % list.length; equip(list[k]); });

function collides(x, z) { const r = .28; return colliders.some(c => x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1); }
const ray = new THREE.Raycaster(); ray.far = 2.8;
let target = null;
function pickTarget() {
  ray.setFromCamera({ x: 0, y: 0 }, camera);
  const hits = ray.intersectObjects([...interactables, ...[...S.placed.values()]], true);
  const h = hits.find(h => h.object.userData.station);
  target = h ? { id: h.object.userData.station, label: h.object.userData.label } : null;
  const pr = document.getElementById('prompt');
  if (target && !panelOpen) {
    const isGoal = TUTOR && taskStations(SCRIPT.tasks?.[S.task]).includes(target.id);
    pr.innerHTML = `<kbd>E</kbd> ${target.label}${isGoal ? ' <span class="goal">your next step is here</span>' : ''}`; pr.style.display = '';
  } else pr.style.display = 'none';
}

// ---------------- holding equipment ----------------
const hotbar = document.getElementById('hotbar');
function hotbarItems() { return [...S.inv].filter(n => !S.placed.has(n)); }
function renderHotbar() {
  const list = hotbarItems();
  hotbar.innerHTML = list.length ? list.slice(0, 12).map((n, i) => `<button class="slot ${S.held === n ? 'on' : ''}" data-n="${encodeURIComponent(n)}" title="${n}">${icon(n)}<span class="num">${i < 9 ? i + 1 : ''}</span><span class="nm">${fmt(n)}</span></button>`).join('') + (S.held ? '<div class="hb-hint"><kbd>G</kbd> put it down here · <kbd>Q</kbd> empty hand</div>' : '<div class="hb-hint">Press 1-9 or click to hold something</div>') : '';
  hotbar.querySelectorAll('.slot').forEach(b => b.onclick = () => { const n = decodeURIComponent(b.dataset.n); equip(S.held === n ? null : n); });
  document.getElementById('heldname').innerHTML = S.held ? `Holding: <b>${fmt(S.held)}</b>` : '';
}
function equip(name, silent) {
  if (name && !S.inv.has(name)) return;
  S.held = name; hand.set(name, name && typeOf(name) === 'beaker' && S.v.liquid ? S.v.liquid : null); renderHotbar();
  if (name && !silent && TUTOR && !S.v.tipHeld) { S.v.tipHeld = true; toast('You are holding it now (bottom right). Press <kbd>G</kbd> while looking at a benchtop to put it down, <kbd>E</kbd> on it to pick it back up.', '', 6000); }
}
function placeHeld() {
  if (!S.held) return;
  ray.setFromCamera({ x: 0, y: 0 }, camera);
  const hit = ray.intersectObjects(surfaces, false)[0];
  if (!hit) { toast('Look at a benchtop or counter to put it down.', 'warn', 2500); return; }
  const m = buildItem(S.held, typeOf(S.held) === 'beaker' ? S.v.liquid : null);
  m.position.copy(hit.point); m.rotation.y = yaw;
  const name = S.held;
  m.traverse(o => { o.userData.station = 'item'; o.userData.label = `Pick up: ${plain(name)}`; o.userData.item = name; });
  scene.add(m); S.placed.set(name, m);
  S.held = null; hand.set(null); renderHotbar();
}
function pickUp(name) {
  const m = S.placed.get(name); if (!m) return;
  scene.remove(m); S.placed.delete(name); equip(name, true);
}
// when an action uses equipment, take it in hand automatically
function useItems(names) {
  const need = names.filter(n => owns(n));
  if (!need.length) return;
  const n = need[0];
  if (S.placed.has(n)) pickUp(n); else if (S.held !== n) equip(n, true);
}

// ---------------- API used by scripts ----------------
const api = {
  S, rng, TA_LIVE, TUTOR,
  deduct(pts, cat, msg, why) {
    if (TUTOR) { toast(`<b>Careful:</b> ${fmt(msg)}${why ? `<div class="why">${fmt(why)}</div>` : ''}`, 'warn', 7000); S.notes.push(msg); return; }
    const key = cat + msg; if (S.deductions.find(d => d.key === key)) return;
    S.deductions.push({ pts, cat, msg, why, key, at: Date.now() });
    if (TA_LIVE) toast(`<b>TA: −${pts}</b> ${fmt(msg)}${why ? `<div class="why">${fmt(why)}</div>` : ''}`, 'bad', 7000);
    updateHUD();
  },
  praise(msg) { if (TA_LIVE || TUTOR) toast(`<b>TA:</b> ${fmt(msg)}`, 'ok', 3200); },
  note(msg) { S.notes.push(msg); if (TUTOR) toast(fmt(msg), 'warn', 6000); },
  truth(key, val) { S.truth[key] = val; },
  complete() { completeTask(); },
  toast, openPanel, closePanel,
  setLiquid(color, level) { S.v.liquid = color; spots.liquid.material.color.set(color); spots.liquid.scale.y = Math.max(.05, level * 2.4); spots.liquid.position.y = .03 * spots.liquid.scale.y; },
  sceneSpec: null,
  get panel() { return panel; },
  setStop(fn) { stopMini(); miniStop = fn; },
};

// ---------------- HUD ----------------
function updateHUD() {
  const tasks = SCRIPT.tasks || [];
  const t = tasks[S.task];
  const lost = S.deductions.reduce((a, d) => a + d.pts, 0);
  const obj = document.getElementById('obj');
  if (SCRIPT.free) obj.innerHTML = SCRIPT.hud(S);
  else if (!t) obj.innerHTML = '<div class="k">Done</div><div>All steps complete.</div>';
  else {
    const where = taskStations(t).map(s => STATION_NAMES[s]).filter(Boolean)[0];
    obj.innerHTML = `<div class="k">Step ${S.task + 1} of ${tasks.length}</div><div class="ttl">${fmt(t.title)}</div>
      ${TUTOR ? `<div class="where">Go to ${where || 'the marked spot'}. Follow the purple marker.</div>${t.help || t.detail ? `<div class="how">${fmt(t.help || t.detail)}</div>` : ''}` : t.where ? `<div class="where">${t.where}</div>` : ''}
      <div class="prog"><i style="width:${S.task / tasks.length * 100}%"></i></div>`;
  }
  document.getElementById('score').innerHTML = SCRIPT.free ? '' : TUTOR ? '<span class="k">Tutorial</span> Mistakes are explained, not marked' : `<span class="k">${TA_LIVE ? 'TA watching' : 'Practice · marked at the end'}</span>${TA_LIVE ? `<b>${Math.max(0, 100 - lost)}</b>/100` : ''}`;
  const b = S.burner;
  document.getElementById('burnerState').innerHTML = b.lit ? `<span class="flame-dot"></span> Burner lit` : b.gasOn ? '<span class="gas-dot"></span> Gas on, not lit!' : '';
  // tutorial marker
  const st = SCRIPT.free ? SCRIPT.goal?.(S) : TUTOR ? taskStations(t)[0] : null;
  marker.show(st && POS[st] ? POS[st] : null);
  S.v.goal = st && POS[st] ? POS[st] : null;
}
function showHint() {
  const h = document.getElementById('hint');
  h.style.display = locked || panelOpen || S.v.hintGone || !document.getElementById('start').hidden ? 'none' : '';
}

const toastBox = document.getElementById('toasts');
function toast(html, kind = '', ms = 4500) {
  const t = el('div', { class: 'toast ' + kind }, html);
  toastBox.prepend(t);
  while (toastBox.children.length > 4) toastBox.lastChild.remove();
  setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.remove(), 400); }, ms);
}

// edge arrow toward the goal when it is off screen
const edge = document.getElementById('edge');
const tmpV = new THREE.Vector3();
function updateEdge() {
  if (!S.v.goal || panelOpen) { edge.style.display = 'none'; return; }
  tmpV.copy(S.v.goal); tmpV.y = 1.1;
  const dist = Math.hypot(tmpV.x - camera.position.x, tmpV.z - camera.position.z);
  tmpV.project(camera);
  const behind = tmpV.z > 1;
  let x = tmpV.x, y = tmpV.y;
  if (behind) { x = -x; y = -y; }
  const onScreen = !behind && Math.abs(x) < .85 && Math.abs(y) < .85;
  if (onScreen) { edge.style.display = 'none'; return; }
  const ang = Math.atan2(y, x), r = .86;
  const px = (Math.cos(ang) * r * .5 + .5) * innerWidth, py = (-Math.sin(ang) * r * .5 + .5) * innerHeight;
  edge.style.display = ''; edge.style.left = px + 'px'; edge.style.top = py + 'px';
  edge.querySelector('.ar').style.transform = `rotate(${-ang}rad)`;
  edge.querySelector('.d').textContent = `${dist.toFixed(0)} m`;
}

// ---------------- panels ----------------
const panel = document.getElementById('panel');
let miniStop = null;
function stopMini() { if (miniStop) { const f = miniStop; miniStop = null; f(); } }
function openPanel(html, wide) {
  stopMini();
  panelOpen = true; document.exitPointerLock?.();
  panel.innerHTML = `<button class="x" title="Close (Esc)">×</button>` + html;
  panel.className = 'lpanel open' + (wide ? ' wide' : '');
  panel.querySelector('.x').onclick = closePanel;
  showHint(); document.getElementById('prompt').style.display = 'none';
}
function closePanel() {
  panelOpen = false; panel.className = 'lpanel'; panel.innerHTML = '';
  stopMini(); showHint();
}

function useTarget() {
  if (!target) return;
  if (target.id === 'item') { const hit = [...S.placed.entries()].find(([n]) => target.label.endsWith(plain(n))); if (hit) pickUp(hit[0]); return; }
  openStation(target.id);
}

// stable order of choices per task
function ordered(t, acts) {
  S.v.order = S.v.order || {};
  if (!S.v.order[t.id]) S.v.order[t.id] = acts.map(() => rng());
  return acts.map((a, i) => [a, S.v.order[t.id][i] ?? i]).sort((x, y) => x[1] - y[1]).map(x => x[0]);
}

function openStation(id) {
  const t = SCRIPT.tasks?.[S.task];
  if (SCRIPT.free && SCRIPT.stations && SCRIPT.stations[id]) return SCRIPT.stations[id](S, api);
  if (id === 'storeroom' || id === 'locker') return SCRIPT.free ? openPanel(`<h2>${id === 'storeroom' ? 'Storeroom' : 'Your locker'}</h2><p>In the open lab all the glassware you need is already at your bench.</p>`) : gatherUI(id);
  if (id === 'analytical' || id === 'toploader') return balanceUI(id);
  if (id === 'safety') return openPanel(`<div class="sticker">Safety station</div><h2>Shower and eyewash</h2><p>Chemical in your eye: hold it open in the eyewash for 15 minutes and call your TA. Large spill on your body or clothing on fire: pull the shower handle. Find these before you start any lab.</p>`);
  if (id === 'bench' && !api.sceneSpec && !SCRIPT.free) api.sceneSpec = { vessel: 'beaker', liquid: null };
  if (t && t.tool && (Array.isArray(t.tool.at) ? t.tool.at : [t.tool.at]).includes(id) && !(id === 'burner' && t.tool.type === 'spectro' && !S.burner.lit)) return toolUI(t.tool, id);
  if (id === 'burner') return burnerUI();
  const acts = (t?.actions || []).filter(a => (Array.isArray(a.at) ? a.at : [a.at]).includes(id));
  const title = POS[id] ? (interactables.find(m => { let x; m.traverse(o => { if (o.userData.station === id) x = o.userData.label; }); return x; }) ? labelOf(id) : id) : id;
  if (!acts.length) {
    const goal = taskStations(t)[0];
    const msg = !t ? 'All steps are done.' : TUTOR || TA_LIVE ? `Nothing to do here for this step. Head to <b>${STATION_NAMES[goal] || t.where}</b>.` : 'Nothing to do here for your current step. Check your procedure (press M).';
    return openPanel(`<div class="sticker dark">${labelOf(id)}</div><p>${msg}</p>${stationFlavor(id)}`);
  }
  const best = bestAction(t);
  const list = TUTOR ? [best, ...acts.filter(a => a !== best)].filter(a => acts.includes(a)) : ordered(t, acts);
  openPanel(`<div class="sticker dark">${labelOf(id)}</div><h2>${fmt(t.title)}</h2>
    ${api.sceneSpec && (id === 'bench' || id.startsWith('hood') || id === 'sink') ? '<div class="mini"><canvas id="mini"></canvas></div>' : ''}
    ${t.detail ? `<p class="muted">${fmt(t.detail)}</p>` : ''}
    <div class="acts col">${list.map(a => `<button class="act ${TUTOR ? (a === best ? 'rec' : 'mist') : ''}" data-i="${t.actions.indexOf(a)}">${TUTOR ? (a === best ? '<span class="tag ok">Do this</span>' : '<span class="tag">Common mistake</span>') : ''}${fmt(a.label)}</button>`).join('')}</div><div id="actfb"></div>`, true);
  if (panel.querySelector('#mini')) startMiniScene(api.sceneSpec);
  panel.querySelectorAll('[data-i]').forEach(b => b.onclick = () => doAction(t.actions[+b.dataset.i], t));
}
function labelOf(id) { let x = id; interactables.some(m => { let f; m.traverse(o => { if (!f && o.userData.station === id) f = o.userData.label; }); if (f) { x = f; return true; } return false; }); return x; }
function stationFlavor(id) {
  const f = {
    'hood-waste': 'Waste containers: aqueous metal waste, acid/base waste, organic waste. Nothing goes down the sink unless your TA says so.',
    'hood-hg': 'The mercury lamp gives off UV that can damage your eyes. The sash stays closed.',
    'hood-acid': 'Concentrated reagents stay in this hood. Bring your own clean, labelled container.',
    reagents: 'Bottles on the side bench. Read every label twice before you pour.',
    sink: 'Sink, DI water and the vacuum line valve for filtration.',
  };
  return f[id] ? `<p class="muted">${f[id]}</p>` : '';
}

function explainMistake(a) {
  if (a.penalty) return a.penalty.why || a.penalty.msg;
  if (a.fb) return a.fb;
  return 'It looks fine in the moment, but it changes your final result. That is exactly the kind of error your report discussion asks about.';
}

function doAction(a, t) {
  const g = (a.guard || t?.guard)?.(S); if (g) { toast(g, 'warn'); return; }
  if (TUTOR && a !== bestAction(t)) {
    panel.querySelector('#actfb').innerHTML = `<div class="fb"><b>Why this is a mistake:</b> ${fmt(explainMistake(a))}<br><span class="muted">In a real lab you could do it. Here, pick the highlighted option.</span></div>`;
    return;
  }
  if (a.need) {
    const missing = a.need.filter(n => !owns(n));
    if (missing.length) {
      const where = SCRIPT.gear?.storeroom?.some(x => missing.includes(x)) ? 'the storeroom' : 'your locker';
      toast(`You need <b>${missing.map(fmt).join(', ')}</b> first. Get it from ${where}.`, 'warn', 5000); return;
    }
    useItems(a.need);
  }
  if (a.penalty) api.deduct(a.penalty.pts, a.penalty.cat, a.penalty.msg, a.penalty.why);
  if (a.effect) a.effect(S, api);
  if (!a.ok) { panel.querySelector('#actfb').innerHTML = `<div class="fb">${fmt(a.fb || 'That won\'t work here.')}</div>`; return; }
  if (a.say) toast(fmt(a.say), 'obs', 6000);
  // record observations right here before moving on
  const keysToWrite = (t.record || []).filter(k => (S.sheet[k] == null || S.sheet[k] === '') && SCRIPT.sheet.find(f => f.key === k));
  if (keysToWrite.length) return recordStep(t, keysToWrite, a.say);
  completeTask(); closePanel();
}

// inline data sheet fields
function fieldsHTML(keys, hints = {}) {
  return `<div class="recbox"><div class="rk">Write it on your data sheet</div>${keys.map(k => { const f = SCRIPT.sheet.find(x => x.key === k); if (!f) return ''; return `<label class="recf"><span>${fmt(f.label)}</span><span class="in">${f.kind === 'text' ? `<textarea data-k="${k}" rows="2" placeholder="What did you see, hear, feel?">${S.sheet[k] || ''}</textarea>` : `<input data-k="${k}" value="${S.sheet[k] || ''}" inputmode="decimal" placeholder="${TUTOR && f.dec != null ? `${f.dec} decimal${f.dec === 1 ? '' : 's'}` : ''}">${f.unit ? `<em>${f.unit}</em>` : ''}`}<i class="chk" data-c="${k}"></i></span>${hints[k] ? `<span class="hintline">${hints[k]}</span>` : ''}</label>`; }).join('')}</div>`;
}
function bindFields(root, onChange) {
  root.querySelectorAll('[data-k]').forEach(inp => {
    const k = inp.dataset.k;
    const check = () => {
      S.sheet[k] = inp.value; const f = SCRIPT.sheet.find(x => x.key === k); const c = root.querySelector(`[data-c="${k}"]`);
      if (!c || !f) return;
      if (f.kind === 'text') { c.className = 'chk ' + (inp.value.trim().length > 3 ? 'ok' : ''); return; }
      const tr = S.truth[k];
      if (!TUTOR || tr == null || !inp.value) { c.className = 'chk ' + (inp.value ? 'ok' : ''); return; }
      const decs = (inp.value.split('.')[1] || '').length;
      const good = Math.abs(Number(inp.value) - tr) <= (f.tol ?? Math.pow(10, -(f.dec ?? 2)) * 1.5) && (f.dec == null || decs === f.dec);
      c.className = 'chk ' + (good ? 'ok' : 'no'); c.title = good ? 'Matches' : `Expected ${tr.toFixed(f.dec ?? 2)}`;
    };
    inp.addEventListener('input', () => { check(); onChange && onChange(); });
    check();
  });
}
function recordStep(t, keys, say) {
  const tf = keys.filter(k => SCRIPT.sheet.find(f => f.key === k)?.kind === 'text');
  openPanel(`<div class="sticker">Record it now</div><h2>${fmt(t.title)}</h2>
    ${say ? `<div class="obs">${fmt(say)}</div>` : ''}
    <p class="muted">Data goes on the data sheet at the moment you observe it, in ink. Only what is on your signed data sheet can be used in your report.</p>
    ${fieldsHTML(keys)}
    <div class="acts">${TUTOR && say && tf.length ? '<button class="act ghost" id="usesay">Use what I just saw</button>' : ''}<button class="act blue" id="save">Save and continue</button><button class="act ghost" id="skip">Skip</button></div>`, true);
  bindFields(panel);
  const us = panel.querySelector('#usesay'); if (us) us.onclick = () => { tf.forEach(k => { const ta = panel.querySelector(`[data-k="${k}"]`); ta.value = plain(say); ta.dispatchEvent(new Event('input')); }); };
  panel.querySelector('#save').onclick = () => { completeTask(); closePanel(); };
  panel.querySelector('#skip').onclick = () => { completeTask(); closePanel(); };
}

function completeTask() {
  const t = SCRIPT.tasks[S.task]; if (!t) return;
  S.done.add(t.id);
  if (t.record) t.record.forEach(k => S.recDue.push({ key: k, task: S.task }));
  S.task++;
  if (t.after) t.after(S, api);
  S.recDue = S.recDue.filter(r => {
    if (S.sheet[r.key] != null && S.sheet[r.key] !== '') return false;
    if (S.task - r.task >= 2) { const f = SCRIPT.sheet.find(x => x.key === r.key); if (f && !f.optional) api.deduct(1, 'Data recording', `${f.label} was not recorded on the data sheet when it was measured`, 'Appendix B: record data on the data sheet at the time of observation.'); return false; }
    return true;
  });
  updateHUD();
  if (S.task >= SCRIPT.tasks.length) finish();
  else if (TUTOR) { const n = SCRIPT.tasks[S.task]; toast(`<b>Next:</b> ${fmt(n.title)}`, 'next', 4500); }
}

let miniRaf;
function startMiniScene(spec, progressFn) {
  const cv = panel.querySelector('#mini'); if (!cv) return;
  const sc = new Scene(cv); sc.set(spec);
  let last = performance.now(), t = 0;
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt / 4; sc.draw(progressFn ? progressFn() : Math.min(1, t), dt); miniRaf = requestAnimationFrame(loop); };
  miniRaf = requestAnimationFrame(loop);
  miniStop = () => cancelAnimationFrame(miniRaf);
}

// ---------------- gather (storeroom / locker) ----------------
function gatherUI(id) {
  const all = SCRIPT.gear?.[id] || [];
  const opts = (SCRIPT.gearOptions?.[id] || all).slice().sort();
  const t = SCRIPT.tasks[S.task];
  const here = t && t.gather === id;
  openPanel(`<div class="sticker dark">${id === 'storeroom' ? 'Storeroom window' : 'Your locker'}</div>
    <h2>${id === 'storeroom' ? 'Sign out equipment' : 'Take equipment from your drawers'}</h2>
    <p class="muted">${TUTOR && here ? 'The items you need today are ticked for you. Look at what each one is for; on the real day you will choose them yourself from your procedure summary.' : 'Your procedure summary lists what you need. Pick only that.'}</p>
    <div class="checks">${opts.map(o => `<label class="${S.inv.has(o) ? 'have' : ''} ${TUTOR && here && all.includes(o) ? 'need' : ''}"><input type="checkbox" value="${o}" ${S.inv.has(o) || (TUTOR && here && all.includes(o)) ? 'checked' : ''} ${S.inv.has(o) ? 'disabled' : ''}><span class="ic">${icon(o)}</span><span>${fmt(o)}</span></label>`).join('')}</div>
    <div class="acts"><button class="act blue" id="take">${id === 'storeroom' ? 'Sign out selected' : 'Take selected'}</button></div>`, true);
  panel.querySelector('#take').onclick = () => {
    const picked = [...panel.querySelectorAll('input:checked:not([disabled])')].map(i => i.value);
    picked.forEach(p => S.inv.add(p));
    const wrong = picked.filter(p => !all.includes(p));
    if (wrong.length) { api.note(`Took items not needed today: ${wrong.join(', ')}`); }
    const missing = all.filter(a => !owns(a));
    renderHotbar();
    if (picked.length) toast(`Got ${picked.length} item${picked.length > 1 ? 's' : ''}. They're in your hotbar at the bottom of the screen.`, '', 3500);
    if (here) {
      if (!missing.length) { completeTask(); }
      else toast(`Still missing something you need today (${missing.length} item${missing.length > 1 ? 's' : ''}). ${TA_LIVE ? '' : 'Check your procedure (M).'}`, 'warn', 5000);
    }
    closePanel();
  };
}

// ---------------- tools ----------------
function toolUI(tool, station) {
  const f = { titrate: titrateUI, burette: buretteUI, spectro: spectroUI, meltemp: meltempUI }[tool.type];
  if (f) f(tool, station); else chooseUI(tool);
}
function chooseUI(tool) {
  const t = SCRIPT.tasks[S.task];
  const rk = (t.record || []).filter(k => SCRIPT.sheet.find(f => f.key === k));
  openPanel(`<h2>${fmt(tool.title || t.title)}</h2>${tool.html ? tool.html(S) : ''}${rk.length ? fieldsHTML(rk) : ''}<div class="acts col">${tool.options.map((o, i) => `<button class="act" data-i="${i}">${fmt(o.label)}</button>`).join('')}</div><div id="actfb"></div>`, true);
  if (rk.length) {
    tool.options.forEach(o => { if (o.ok && o.effect && /truth/.test(o.effect.toString())) { /* fill truths before checking */ } });
    const okOpt = tool.options.find(o => o.ok && o.effect); if (okOpt && /api\.truth/.test(okOpt.effect.toString())) okOpt.effect(S, api);
    bindFields(panel);
  }
  panel.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    const o = tool.options[+b.dataset.i];
    if (o.penalty) { api.deduct(o.penalty.pts, o.penalty.cat, o.penalty.msg, o.penalty.why); if (!o.ok) { panel.querySelector('#actfb').innerHTML = `<div class="fb">${fmt(o.penalty.why || o.penalty.msg)}</div>`; } }
    o.effect && o.effect(S, api);
    if (o.ok) { completeTask(); closePanel(); }
  });
}

// ---------------- balances (rewritten) ----------------
function balanceUI(id) {
  const t = SCRIPT.tasks?.[S.task];
  const weigh = t && t.weigh && t.weigh.at === id ? t.weigh : null;
  const analytical = id === 'analytical';
  const dec = analytical ? 4 : 2;
  S.v.bal = S.v.bal || {};
  if (!S.v.bal[id] || S.v.bal[id].task !== S.task) S.v.bal[id] = { doors: 'closed', onPan: null, tare: 0, shown: 0, task: S.task };
  const st = S.v.bal[id];
  const rk = (t?.record || []).filter(k => SCRIPT.sheet.find(f => f.key === k));
  const target = () => (st.onPan ? st.onPan.mass : 0) - st.tare;
  let stableFor = 0, lastT = performance.now(), raf;
  const draw = () => {
    const items = weigh ? weigh.items(S) : [];
    if (st.onPan) st.onPan = items.find(x => x.label === st.onPan.label) || st.onPan;
    wrap.innerHTML = `
      <div class="bal">
        <div class="balviz">
          <canvas id="bcv" width="440" height="300"></canvas>
          <div class="disp"><span id="rd">${st.shown.toFixed(dec)}</span> g <span id="stab" class="stab"></span></div>
        </div>
        <div class="balctl">
          ${TUTOR && weigh ? `<ol class="howto">${analytical ? '<li>Doors closed</li>' : ''}<li>${t.id === 'an' ? 'Place the empty beaker, press Tare, then place the beaker with the solid' : 'Place your item on the pan'}</li><li>Wait for the <b>stable</b> mark</li><li>Take the reading and write every digit</li></ol>` : ''}
          ${analytical ? `<button class="act ghost" id="door">${st.doors === 'open' ? 'Close the draft shield doors' : 'Open the doors'}</button>` : ''}
          <div class="lbl">Put on the pan</div>
          ${items.length ? items.map((x, i) => `<button class="act ${st.onPan && st.onPan.label === x.label ? 'on' : ''}" data-p="${i}">${fmt(x.label)}</button>`).join('') : '<p class="muted">Nothing to weigh for this step.</p>'}
          ${st.onPan ? '<button class="act ghost" id="off">Take it off the pan</button>' : ''}
          <div class="row"><button class="act ghost" id="tare">Tare (zero)</button>${weigh && st.onPan ? '<button class="act blue" id="read">Take the reading</button>' : ''}</div>
        </div>
      </div>
      ${rk.length ? fieldsHTML(rk, Object.fromEntries(rk.map(k => [k, TUTOR ? 'Copy exactly what the display shows, every digit.' : '']))) : ''}
      <div id="actfb"></div>`;
    if (rk.length) bindFields(panel);
    paint();
    const q = s => panel.querySelector(s);
    if (q('#door')) q('#door').onclick = () => { st.doors = st.doors === 'open' ? 'closed' : 'open'; stableFor = 0; draw(); };
    q('#tare').onclick = () => { st.tare = st.onPan ? st.onPan.mass : 0; st.shown = 0; stableFor = 0; st.tared = true; paint(); };
    panel.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
      const x = items[+b.dataset.p];
      if (x.hot) api.deduct(2, 'Technique', 'Weighed an object that was still warm', 'A warm object sets up air currents in the balance and the reading is wrong. Cool it until it is comfortable in your palm.');
      if (st.onPan && st.onPan.label !== x.label && !st.tared) {/* swapping is fine */}
      st.onPan = x; stableFor = 0; draw();
    });
    if (q('#off')) q('#off').onclick = () => { st.onPan = null; stableFor = 0; draw(); };
    if (q('#read')) q('#read').onclick = () => {
      if (analytical && st.doors === 'open') api.deduct(1, 'Technique', 'Read the analytical balance with the draft shield doors open', 'Air currents make the last digits drift. Close the doors before you read.');
      if (TUTOR && stableFor < .8) { q('#actfb').innerHTML = '<div class="fb">Wait until the display says <b>stable</b>. The last digit is still changing.</div>'; return; }
      if (stableFor < .8) api.deduct(.5, 'Technique', 'Took a reading before the balance settled', 'Wait for the stable indicator; until then the last digit is still moving.');
      const shown = Number(st.shown.toFixed(dec));
      weigh.onRead(shown, S, api, st);
      const done = weigh.complete && weigh.complete(S);
      if (rk.length) { bindFields(panel); }
      if (done) {
        const missing = rk.filter(k => !S.sheet[k]);
        q('#actfb').innerHTML = `<div class="fb ok">Reading taken: <b>${shown.toFixed(dec)} g</b>. ${missing.length ? 'Write it in the field above, then continue.' : ''}</div><div class="acts"><button class="act blue" id="cont">Continue</button></div>`;
        q('#read').remove();
        q('#cont').onclick = () => { completeTask(); closePanel(); };
      } else { q('#actfb').innerHTML = `<div class="fb ok">Reading taken: <b>${shown.toFixed(dec)} g</b>. Write it down, then do the next weighing.</div>`; setTimeout(draw, 900); }
    };
  };
  const paint = () => {
    const cv = panel.querySelector('#bcv'); if (!cv) return; const x = cv.getContext('2d');
    x.clearRect(0, 0, 440, 300);
    // body
    const g = x.createLinearGradient(0, 200, 0, 290); g.addColorStop(0, '#eef2f7'); g.addColorStop(1, '#d6dee8');
    x.fillStyle = g; x.beginPath(); x.roundRect(30, 205, 380, 80, 14); x.fill();
    x.fillStyle = '#c7d0db'; x.beginPath(); x.roundRect(150, 190, 140, 16, 6); x.fill();
    // pan
    x.fillStyle = '#b9c3ce'; x.beginPath(); x.ellipse(220, 186, 74, 9, 0, 0, 7); x.fill();
    // item on pan
    if (st.onPan) {
      const L = st.onPan.label.toLowerCase();
      if (L.includes('wire')) { x.strokeStyle = '#c97a43'; x.lineWidth = 4; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(220, 178, 40 - i * 8, 6, 0, 0, 7); x.stroke(); } }
      else if (L.includes('dish')) { x.fillStyle = '#faf6ee'; x.beginPath(); x.ellipse(220, 172, 56, 14, 0, 0, Math.PI); x.fill(); if (L.includes('copper')) { x.fillStyle = '#b2602f'; x.beginPath(); x.ellipse(220, 172, 34, 6, 0, 0, 7); x.fill(); } }
      else { x.fillStyle = 'rgba(220,235,248,.75)'; x.strokeStyle = '#8fa6bd'; x.lineWidth = 2; x.beginPath(); x.roundRect(186, 110, 68, 70, 6); x.fill(); x.stroke(); if (!/empty/.test(L)) { x.fillStyle = L.includes('zinc') ? '#9aa1a8' : L.includes('crude') || L.includes('pure') || L.includes('amino') ? '#efe7d6' : '#f2f2f0'; x.beginPath(); x.ellipse(220, 172, 26, 6, 0, 0, 7); x.fill(); } }
    }
    // draft shield
    if (analytical) {
      x.strokeStyle = 'rgba(120,150,180,.55)'; x.lineWidth = 2; x.fillStyle = 'rgba(210,230,248,.22)';
      x.beginPath(); x.roundRect(80, 40, 280, 150, 8); x.fill(); x.stroke();
      if (st.doors === 'open') { x.fillStyle = 'rgba(210,230,248,.35)'; x.beginPath(); x.roundRect(360, 40, 60, 150, 6); x.fill(); x.stroke(); x.fillStyle = '#c48a2c'; x.font = '600 13px DM Sans'; x.fillText('door open', 362, 34); }
      else { x.beginPath(); x.moveTo(220, 40); x.lineTo(220, 190); x.stroke(); }
    }
    x.fillStyle = '#5f6f82'; x.font = '13px DM Sans'; if (st.tare) x.fillText('TARED', 40, 228);
  };
  const tick = now => {
    const dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
    const tg = target();
    const noise = (analytical ? (st.doors === 'open' ? .0007 : .00004) : .004) * (rng() - .5);
    const hotDrift = st.onPan && st.onPan.hot ? -.002 * (1 + Math.sin(now / 700)) : 0;
    st.shown += (tg + hotDrift - st.shown) * Math.min(1, dt * (analytical ? 5 : 8)) + noise * dt * 8;
    const settled = Math.abs(tg - st.shown) < (analytical ? .00006 : .006) && !(analytical && st.doors === 'open') && !(st.onPan && st.onPan.hot);
    stableFor = settled ? stableFor + dt : 0;
    if (stableFor > .8) st.shown = Math.round(tg * 10 ** dec) / 10 ** dec;
    const rd = panel.querySelector('#rd'); if (rd) rd.textContent = st.shown.toFixed(dec);
    const sb = panel.querySelector('#stab'); if (sb) { sb.textContent = stableFor > .8 ? 'stable' : '~'; sb.className = 'stab ' + (stableFor > .8 ? 'ok' : ''); }
    raf = requestAnimationFrame(tick);
  };
  openPanel(`<div class="sticker dark">${analytical ? 'Analytical balance · reads to 0.0001 g' : 'Top-loading balance · reads to 0.01 g'}</div><h2>${weigh ? fmt(weigh.title) : 'Balance'}</h2><div id="balwrap"></div>`, true);
  const wrap = panel.querySelector('#balwrap');
  draw();
  raf = requestAnimationFrame(tick);
  miniStop = () => cancelAnimationFrame(raf);
}

// ---------------- burette reading ----------------
function buretteUI(tool) {
  const t = SCRIPT.tasks[S.task];
  const trueV = tool.value(S);
  const key = (t.record || [])[0];
  if (key) S.truth[key] = trueV;
  let eye = TUTOR ? .6 : (rng() - .5) * 1.6;
  openPanel(`<h2>${fmt(tool.title)}</h2>
    <p class="muted">${TUTOR ? 'Drag the eye slider until the dot turns green (eye level with the meniscus). Read the <b>bottom</b> of the curve against the scale. Each small line is 0.1 mL, so estimate one more digit: the answer has 2 decimals.' : 'Get your eye level with the meniscus and read the bottom of the curve to 0.01 mL.'}</p>
    <div class="burette-read"><canvas id="bcv" width="420" height="300"></canvas>
    <div class="eye"><label>Eye height</label><input type="range" min="-1" max="1" step="0.05" value="${eye}" id="eye"><div class="muted" id="eyelbl"></div>
    <div class="recbox" style="margin-top:14px"><div class="rk">Data sheet</div><label class="recf"><span>${fmt(SCRIPT.sheet.find(f => f.key === key)?.label || 'Burette reading')}</span><span class="in"><input id="rv" placeholder="e.g. 0.37" inputmode="decimal"><em>mL</em><i class="chk" id="rvc"></i></span></label></div>
    <div class="acts"><button class="act blue" id="ok">Record this reading</button></div></div></div>`, true);
  const cv = panel.querySelector('#bcv'), x = cv.getContext('2d');
  const paint = () => {
    x.fillStyle = '#f3f6fa'; x.fillRect(0, 0, 420, 300);
    const scale = 120, base = Math.floor(trueV), par = eye * 14, my = 150;
    x.fillStyle = 'rgba(220,235,245,.7)'; x.fillRect(150, 0, 120, 300);
    x.fillStyle = 'rgba(180,215,240,.85)'; x.fillRect(150, my, 120, 300);
    x.strokeStyle = '#1d2a3a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(150, my - 8); x.quadraticCurveTo(210, my + 10, 270, my - 8); x.stroke();
    x.fillStyle = '#111'; x.fillRect(150, my + 44, 120, 40);
    x.fillStyle = '#1d2a3a'; x.font = '15px DM Sans';
    for (let k = -2; k <= 3; k++) for (let j = 0; j < 10; j++) {
      const val = base + k + j / 10, y = 150 + (val - trueV) * scale + par;
      if (y < 0 || y > 300) continue;
      x.fillRect(150, y, j === 0 ? 60 : j === 5 ? 40 : 25, 1.5);
      if (j === 0) x.fillText(String(base + k), 222, y + 5);
    }
    x.strokeStyle = 'rgba(90,110,125,.9)'; x.lineWidth = 3; x.strokeRect(150, -2, 120, 304);
    x.fillStyle = Math.abs(eye) < .12 ? '#3c9a74' : '#c48a2c'; x.beginPath(); x.arc(330, 150 - eye * 100, 10, 0, 7); x.fill();
    x.fillStyle = '#5f6f82'; x.font = '12px DM Sans'; x.fillText('your eye', 345, 154 - eye * 100);
    panel.querySelector('#eyelbl').textContent = Math.abs(eye) < .12 ? 'Level with the meniscus' : eye > 0 ? 'Above the meniscus: the scale looks shifted (parallax)' : 'Below the meniscus: the scale looks shifted (parallax)';
  };
  paint();
  panel.querySelector('#eye').oninput = e => { eye = +e.target.value; paint(); };
  panel.querySelector('#rv').oninput = e => { if (!TUTOR) return; const v = Number(e.target.value), d = (e.target.value.split('.')[1] || '').length; panel.querySelector('#rvc').className = 'chk ' + (e.target.value ? (Math.abs(v - trueV) <= .02 && d === 2 ? 'ok' : 'no') : ''); };
  panel.querySelector('#ok').onclick = () => {
    const raw = panel.querySelector('#rv').value.trim(); const v = Number(raw);
    if (!raw || isNaN(v)) return toast('Type the reading first.', 'warn');
    const decs = (raw.split('.')[1] || '').length;
    if (TUTOR && (Math.abs(v - trueV) > .025 || decs !== 2 || Math.abs(eye) >= .12)) { toast(Math.abs(eye) >= .12 ? 'Get your eye level first (green dot).' : decs !== 2 ? 'Burette readings have exactly 2 decimals, e.g. 12.34.' : `Close, but not quite. Read the bottom of the curve. It is ${trueV.toFixed(2)} mL.`, 'warn', 6000); return; }
    if (Math.abs(eye) >= .12) api.deduct(1, 'Technique', 'Read the burette with your eye above or below the meniscus', 'Parallax error: your eye must be level with the bottom of the meniscus (Appendix C).');
    if (decs !== 2) api.deduct(1, 'Data recording', `Burette reading recorded as "${raw}" instead of to 0.01 mL`, 'Burettes are read to the nearest 0.01 mL.');
    if (Math.abs(v - trueV) > .025) api.deduct(1, 'Technique', `Burette misread (you read ${raw}, it was ${trueV.toFixed(2)} mL)`, 'Read the bottom of the meniscus against the black band of the backing card.');
    if (key) S.sheet[key] = raw;
    tool.onRead(v, S, api);
    completeTask(); closePanel();
  };
}

// ---------------- titration ----------------
function titrateUI(tool) {
  const Veq = tool.veq(S);
  const T = { V: 0, streaming: false, flash: 0, swirl: true, rinsed: false, last: performance.now(), streamNear: false };
  openPanel(`<h2>${fmt(tool.title)}</h2>
    <div class="titr"><div class="mini" style="height:320px"><canvas id="mini"></canvas></div>
    <div>${TUTOR ? `<div class="obs">From the stoichiometry, expect the end point around <b>${Veq.toFixed(1)} mL</b>. Stream to about ${Math.max(0, Veq - 2).toFixed(0)} mL, then add single drops and swirl after each.</div>` : ''}
    <div class="muted">Hold <b>Stream</b> to run titrant in fast. Use <b>1 drop</b> and <b>½ drop</b> near the end. The end point is the first faint pink that lasts.</div>
    <div class="acts col">
      <button class="act" id="stream">Hold to stream</button>
      <div class="row"><button class="act" id="drop">Add 1 drop</button><button class="act" id="half">Add ½ drop</button></div>
      <button class="act ghost" id="rinse">Rinse flask walls with wash bottle</button>
      <label class="tog"><input type="checkbox" id="swirl" checked> Swirling the flask</label>
      <button class="act blue" id="stop">End point reached: stop</button>
    </div><div class="muted" id="tstat"></div>${TUTOR ? '<div class="muted" id="tvol"></div>' : ''}</div></div>`, true);
  const spec = { vessel: 'erlenmeyer', liquid: { color: '#f3f5f6', level: .25 }, burette: true, swirl: true };
  const sc = new Scene(panel.querySelector('#mini')); sc.set(spec);
  let raf;
  const pinkAt = () => { const over = T.V - Veq; return over >= 0 ? Math.min(1, .25 + over / .5) : T.flash; };
  const loop = now => {
    const dt = Math.min(.05, (now - T.last) / 1000); T.last = now;
    if (T.streaming) { T.V += .9 * dt; if (Veq - T.V < 1.5) T.streamNear = true; if (T.V > Veq - .6) T.flash = Math.min(1, T.flash + dt * 2); }
    T.flash = Math.max(0, T.flash - dt * (T.swirl ? .9 : .15));
    const p = pinkAt();
    spec.liquid.color = mixPink(p); spec.swirl = T.swirl; spec.liquid.level = .25 + T.V / 120;
    sc.draw(1, dt);
    const ts = panel.querySelector('#tstat'); if (ts) ts.textContent = p > .7 ? 'Dark pink: you have gone past the end point.' : p > .2 ? 'Faint pink that stays: this is the end point.' : T.flash > .05 ? 'Pink where the drop lands, fading as you swirl. Getting close.' : 'Colourless.';
    const tv = panel.querySelector('#tvol'); if (tv) tv.textContent = `Delivered so far: ${T.V.toFixed(2)} mL (shown in tutorial only)`;
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  miniStop = () => cancelAnimationFrame(raf);
  const add = v => { T.V += v; if (T.V > Veq - 1.2) T.flash = Math.min(1, T.flash + .55 + (T.V > Veq - .35 ? .3 : 0)); };
  const sb = panel.querySelector('#stream');
  const on = e => { e.preventDefault(); T.streaming = true; sb.classList.add('on'); }, off = () => { T.streaming = false; sb.classList.remove('on'); };
  sb.addEventListener('pointerdown', on); sb.addEventListener('pointerup', off); sb.addEventListener('pointerleave', off);
  panel.querySelector('#drop').onclick = () => add(.05);
  panel.querySelector('#half').onclick = () => add(.025);
  panel.querySelector('#rinse').onclick = () => { T.rinsed = true; toast('Walls rinsed down with DI water. Moles unchanged.', '', 2000); };
  panel.querySelector('#swirl').onchange = e => T.swirl = e.target.checked;
  panel.querySelector('#stop').onclick = () => {
    const over = T.V - Veq;
    if (TUTOR && over < -0.03) { toast('Not yet: the pink fades when you swirl, so acid is still left. Add another drop.', 'warn', 5000); return; }
    if (over < -0.03) api.deduct(2, 'Results', `Stopped before the end point (${Math.abs(over).toFixed(2)} mL short)`, 'The end point is pink that persists for 30 seconds through the whole solution.');
    else if (over > .3) api.deduct(2, 'Technique', `Overshot the end point by ${over.toFixed(2)} mL (dark pink)`, 'Near the end point add titrant one drop or half-drop at a time.');
    if (T.streamNear && over > .15) api.deduct(1, 'Technique', 'Ran titrant in a stream right up to the end point', 'Appendix C: rapid at first, then drop-wise as the end point approaches.');
    if (!T.rinsed) api.note('You did not rinse the flask walls near the end point (recommended in Appendix C).');
    tool.onStop(T.V, S, api);
    completeTask(); closePanel();
  };
}
function mixPink(p) { const a = [243, 245, 246], b = [236, 92, 160]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, p))).join(',')})`; }

// ---------------- spectroscope ----------------
function spectroUI(tool) {
  const t = SCRIPT.tasks[S.task];
  const lines = tool.lines(S);
  const calib = S.v.calib;
  const toMM = nm => (nm - calib.b) / calib.k;
  if (tool.onDone) { /* set truths early so the inline check works */ tool.onDone({ ...S, v: S.v }, { ...api, toast: () => {}, truth: (k, v) => S.truth[k] = v }); }
  const rk = (t.record || []).filter(k => SCRIPT.sheet.find(f => f.key === k));
  openPanel(`<h2>${fmt(tool.title)}</h2><p class="muted">Move your cursor over the scale: the position under it shows below. ${TUTOR ? 'Hover right on each line, then type its position to one decimal place.' : 'Record each line\'s colour and position (±0.1 mm).'}</p>
    <div class="spec"><canvas id="scv" width="900" height="260"></canvas><div id="pos" class="muted">Scale: move over the lines</div></div>
    ${rk.length ? fieldsHTML(rk) : ''}
    <div class="acts"><button class="act blue" id="ok">Done viewing</button></div>`, true);
  if (rk.length) bindFields(panel);
  const cv = panel.querySelector('#scv'), x = cv.getContext('2d');
  const mmToX = mm => 40 + mm * 82;
  x.fillStyle = '#0c1220'; x.fillRect(0, 0, 900, 260);
  if (tool.continuous) { const g = x.createLinearGradient(mmToX(toMM(400)), 0, mmToX(toMM(700)), 0); ['#5a00b0', '#2233ff', '#00b7ff', '#00d26a', '#c8f000', '#ffd400', '#ff8a00', '#ff1a1a'].forEach((c, i) => g.addColorStop(i / 7, c)); x.globalAlpha = .5; x.fillStyle = g; x.fillRect(mmToX(toMM(400)), 30, mmToX(toMM(700)) - mmToX(toMM(400)), 160); x.globalAlpha = 1; }
  lines.forEach(l => { const xx = mmToX(toMM(l.nm)); x.fillStyle = nmColor(l.nm); x.shadowColor = nmColor(l.nm); x.shadowBlur = 14; x.globalAlpha = l.i || 1; x.fillRect(xx - 2, 30, 4, 160); x.shadowBlur = 0; x.globalAlpha = 1; });
  x.fillStyle = '#9aa1a8'; x.font = '12px DM Sans';
  for (let mm = 0; mm <= 10.001; mm += .1) { const xx = mmToX(mm); const whole = Math.abs(mm - Math.round(mm)) < .01; x.fillRect(xx, 200, 1, whole ? 16 : Math.abs(mm * 10 % 5) < .01 ? 10 : 5); if (whole) x.fillText(Math.round(mm), xx - 4, 234); }
  cv.onmousemove = e => { const r = cv.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * 900; const mm = (px - 40) / 82; panel.querySelector('#pos').innerHTML = `Scale: <b>${mm.toFixed(1)} mm</b>`; };
  panel.querySelector('#ok').onclick = () => { tool.onDone && tool.onDone(S, api); completeTask(); closePanel(); };
}

// ---------------- MelTemp ----------------
function meltempUI(tool) {
  const t = SCRIPT.tasks[S.task];
  const ranges = tool.ranges(S);
  let T = 120, rate = 0, raf, last = performance.now();
  const rk = (t.record || []).filter(k => SCRIPT.sheet.find(f => f.key === k));
  openPanel(`<h2>${fmt(tool.title)}</h2><p class="muted">Both tubes are in. Heat fast to about 150 °C, then switch to slow and watch. Write the temperature where each sample <b>starts</b> to melt and where it is <b>fully</b> liquid.</p>
    <div class="melt"><div class="disp" id="mt">120.0 °C</div><div class="tubes"><div><canvas id="t1" width="60" height="160"></canvas><div>crude</div></div><div><canvas id="t2" width="60" height="160"></canvas><div>pure</div></div></div></div>
    <div class="acts"><button class="act" id="fast">Heat fast</button><button class="act" id="slow">Heat slowly</button><button class="act ghost" id="stopH">Stop heating</button></div>
    ${rk.length ? fieldsHTML(rk) : ''}<div class="acts"><button class="act blue" id="done">Done</button></div>`, true);
  if (rk.length) bindFields(panel);
  const draw = (cv, [a, b]) => {
    const x = cv.getContext('2d'); x.clearRect(0, 0, 60, 160);
    x.strokeStyle = '#9aa1a8'; x.lineWidth = 2; x.strokeRect(22, 10, 16, 140);
    const f = T < a ? 0 : T > b ? 1 : (T - a) / (b - a);
    x.fillStyle = '#f7f3ea'; x.fillRect(24, 110, 12, 38);
    if (f > 0) { x.fillStyle = `rgba(255,220,140,${.4 + .6 * f})`; x.fillRect(24, 148 - 38 * f, 12, 38 * f); }
  };
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; T += rate * dt; if (rate > 4 && T > 158) { S.v.meltFast = true; if (TUTOR && !S.v.mfTip) { S.v.mfTip = true; toast('Slow down now: heating fast through the melting range makes your readings too high.', 'warn'); } } const m = panel.querySelector('#mt'); if (m) m.textContent = T.toFixed(1) + ' °C'; draw(panel.querySelector('#t1'), ranges.crude); draw(panel.querySelector('#t2'), ranges.pure); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop); miniStop = () => cancelAnimationFrame(raf);
  panel.querySelector('#fast').onclick = () => rate = 8; panel.querySelector('#slow').onclick = () => rate = 1.2; panel.querySelector('#stopH').onclick = () => rate = 0;
  panel.querySelector('#done').onclick = () => { if (S.v.meltFast) api.deduct(1, 'Technique', 'Heated quickly through the melting range', 'Heating too fast near the melting point makes the range you record too high and too wide.'); tool.onDone && tool.onDone(S, api); completeTask(); closePanel(); };
}

// ---------------- Bunsen burner ----------------
function burnerUI() {
  const b = S.burner;
  const t = SCRIPT.tasks?.[S.task];
  const steps = TUTOR && t?.burner ? (t.id === 'burner-off' ? ['Close the bench gas valve'] : ['Check the hose', 'Air ports nearly closed (they start closed)', 'Open the bench gas valve', 'Strike right away', 'Turn the barrel counterclockwise until the flame is blue with an inner cone']) : null;
  openPanel(`<div class="sticker dark">Bunsen burner</div><h2>${t?.burner ? fmt(t.title) : 'Burner controls'}</h2>
    <div class="bunsen"><div class="mini" style="height:320px"><canvas id="mini"></canvas></div>
    <div>
      ${steps ? `<ol class="howto">${steps.map(s => `<li>${s}</li>`).join('')}</ol>` : ''}
      <div class="ctl"><label>Before lighting</label><button class="act ghost" id="hose">${S.v.hoseChecked ? '✓ Hose checked' : 'Check hose and connections'}</button></div>
      <div class="ctl"><label>Bench gas valve</label><button class="act ${b.gasOn ? 'on' : ''}" id="gas"></button></div>
      <div class="ctl"><label>Striker</label><button class="act" id="strike">Strike at the side of the barrel</button></div>
      <div class="ctl"><label>Barrel (air ports)</label><div class="row"><button class="act ghost" id="cw">↻ Clockwise (less air)</button><button class="act ghost" id="ccw">↺ Counterclockwise (more air)</button></div><div class="meter"><i id="airbar"></i></div><div class="muted" id="airlbl"></div></div>
      <div class="ctl"><label>Needle valve (gas flow)</label><input type="range" min="0.1" max="1" step="0.05" value="${b.gas}" id="needle"></div>
      <div class="flamelbl" id="flamelbl"></div>
      ${SCRIPT.free && S.v.salt ? '<div class="acts"><button class="act blue" id="ftest">Flame test: hold the salt-dipped wire in the flame</button></div>' : ''}
      ${t && t.burner ? `<div class="acts"><button class="act blue" id="bdone">${fmt(t.burner.doneLabel || 'Done')}</button></div>` : ''}
    </div></div>
    <p class="muted" style="margin-top:8px">Directions follow a standard Tirrill burner. Confirm against the LEARN Bunsen burner video.</p>`, true);
  const spec = { vessel: 'burner', flame: 'off' };
  const sc = new Scene(panel.querySelector('#mini')); sc.set(spec);
  let raf, last = performance.now();
  const flameKind = () => !b.lit ? 'off' : b.air < .35 ? 'yellow' : 'blue';
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; spec.flame = spec.forceMetal && b.lit && b.air >= .35 ? 'metal' : flameKind(); spec.toFlame = null; sc.draw(1, dt); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop); miniStop = () => cancelAnimationFrame(raf);
  const q = s => panel.querySelector(s);
  const refresh = () => {
    q('#gas').textContent = b.gasOn ? 'Open: handle in line with the nozzle (click to close)' : 'Closed: handle across the nozzle (click to open)';
    q('#gas').classList.toggle('on', b.gasOn);
    q('#airbar').style.width = (b.air * 100) + '%';
    q('#airlbl').textContent = b.air < .35 ? 'Air ports nearly closed' : b.air > .92 ? 'Air ports wide open' : 'Air ports partly open';
    q('#flamelbl').innerHTML = !b.lit ? (b.gasOn ? '<b class="bad">Gas is flowing and not lit. Strike now or close the valve.</b>' : 'Not lit.') : b.air < .35 ? 'Yellow, wavy, sooty flame: not enough air. Turn the barrel counterclockwise.' : b.air > .92 ? 'Roaring, lifting flame: too much air.' : '<b class="ok">Blue flame with a light-blue inner cone. Correct.</b>';
    if (steps) panel.querySelectorAll('.howto li').forEach((li, i) => { const done = t.id === 'burner-off' ? !b.gasOn : [S.v.hoseChecked, b.air < .35 || b.lit, b.gasOn, b.lit, b.lit && b.air >= .35 && b.air <= .92][i]; li.classList.toggle('done', !!done); });
    updateHUD(); syncFlame();
  };
  q('#hose').onclick = e => { S.v.hoseChecked = true; e.target.textContent = '✓ Hose checked'; refresh(); };
  q('#gas').onclick = () => {
    b.gasOn = !b.gasOn;
    if (b.gasOn) { b.unlitSince = Date.now(); if (!S.v.hoseChecked) api.deduct(1, 'Safety', 'Turned on the gas without checking the hose', 'Check the hose for cracks and that it is firmly attached at both ends.'); }
    else { b.lit = false; b.unlitSince = null; }
    refresh();
  };
  q('#strike').onclick = () => {
    if (!b.gasOn) { toast('Spark, but no gas is flowing. Open the bench gas valve first.', '', 2500); return; }
    if (b.unlitSince && Date.now() - b.unlitSince > 6000) api.deduct(2, 'Safety', 'Let unlit gas flow for several seconds before striking', 'Have the striker ready before you open the gas.');
    if (b.air > .6) { toast('The flame catches, then blows out: too much air to light. Turn the barrel clockwise first.', 'warn', 4000); return; }
    b.lit = true; b.unlitSince = null; refresh();
  };
  q('#cw').onclick = () => { b.air = Math.max(0, b.air - .2); refresh(); };
  q('#ccw').onclick = () => { b.air = Math.min(1, b.air + .2); if (b.lit && b.air > .95) { b.lit = false; b.unlitSince = Date.now(); toast('Too much air: the flame blew out and gas is still flowing!', 'bad', 4000); } refresh(); };
  q('#needle').oninput = e => { b.gas = +e.target.value; refresh(); };
  const ft = q('#ftest'); if (ft) ft.onclick = () => { if (!b.lit) { toast('Light the burner first.', 'warn'); return; } const f = SCRIPT.flames[S.v.salt]; spec.metal = f[2]; spec.forceMetal = true; q('#flamelbl').innerHTML = `The flame turns <b>${f[1]}</b>: ${f[0]} ions giving off their own colours.`; SCRIPT.onEvent && SCRIPT.onEvent(S, api, 'flame:' + S.v.salt); };
  const bd = q('#bdone'); if (bd) bd.onclick = () => { if (t.burner.check(S, api)) { completeTask(); closePanel(); } };
  refresh();
}
function syncFlame() {
  const b = S.burner;
  flameGroup.visible = b.lit;
  if (b.lit) { const yellow = b.air < .35; flameOuter.material.color.set(yellow ? 0xffb43c : 0x5a78ff); flameOuter.material.opacity = yellow ? .85 : .5; flameInner.visible = !yellow; flameLight.intensity = yellow ? 1.2 : .6; flameLight.color.set(yellow ? 0xffb43c : 0x6f8cff); flameOuter.scale.y = (yellow ? 1.6 : 1) * (.6 + b.gas * .7); }
}

// ---------------- data sheet + procedure drawers ----------------
const sheetEl = document.getElementById('sheet');
function toggleSheet() {
  if (sheetEl.classList.contains('open')) { sheetEl.classList.remove('open'); return; }
  document.exitPointerLock?.();
  const fields = SCRIPT.sheet || [];
  sheetEl.innerHTML = `<div class="sh-head"><div><div class="sticker">Data sheet</div><b>${fmt(SCRIPT.title)}</b></div><button class="x" id="shx">×</button></div>
    <p class="muted">Every measurement with all the digits the instrument shows, with units, at the moment you measure it.</p>
    ${fields.length ? fieldsHTML(fields.map(f => f.key)) : '<p>No data sheet for this one.</p>'}
    <div class="muted" style="margin-top:8px">Press <kbd>Tab</kbd> to close.</div>`;
  sheetEl.classList.add('open');
  bindFields(sheetEl);
  sheetEl.querySelector('#shx').onclick = () => sheetEl.classList.remove('open');
}
const epsEl = document.getElementById('eps');
function toggleEPS() {
  if (epsEl.classList.contains('open')) { epsEl.classList.remove('open'); return; }
  if (SCRIPT.free) { SCRIPT.manual && SCRIPT.manual(S, api); return; }
  epsEl.innerHTML = `<div class="sh-head"><div><div class="sticker">Procedure summary</div><b>${fmt(SCRIPT.title)}</b></div><button class="x" id="epx">×</button></div>
    <ol>${(SCRIPT.tasks || []).map((t, i) => `<li class="${i < S.task ? 'done' : i === S.task ? 'cur' : ''}">${fmt(t.title)}${t.where ? ` <span class="muted">· ${t.where}</span>` : ''}</li>`).join('')}</ol>
    ${SCRIPT.gear ? `<p><b>Sign out (storeroom):</b> ${SCRIPT.gear.storeroom.map(fmt).join(', ')}<br><b>From your locker:</b> ${(SCRIPT.gear.locker || []).map(fmt).join(', ')}</p>` : ''}`;
  epsEl.classList.add('open');
  epsEl.querySelector('#epx').onclick = () => epsEl.classList.remove('open');
}
document.getElementById('btnSheet').onclick = toggleSheet;
document.getElementById('btnEPS').onclick = toggleEPS;
document.getElementById('btnEPS').innerHTML = SCRIPT.free ? 'Lab manual <kbd>M</kbd>' : 'Procedure <kbd>M</kbd>';
if (SCRIPT.free) document.getElementById('btnSheet').style.display = 'none';
document.getElementById('btnTA').onclick = () => {
  const t = SCRIPT.tasks?.[S.task];
  const goal = taskStations(t)[0];
  openPanel(`<div class="sticker">Ask the TA</div><h2>${t ? fmt(t.title) : 'Open lab'}</h2>
    ${t ? `<p><b>Where:</b> ${STATION_NAMES[goal] || t.where || '—'}</p><p>${fmt(t.help || t.detail || '')}</p>${bestAction(t) ? `<p><b>What a careful student does:</b> ${fmt(bestAction(t).label)}</p>` : ''}` : `<p>${fmt(SCRIPT.blurb || '')}</p>`}
    <div class="acts"><button class="act blue" id="ai">Still confused: ask the AI TA ↗</button></div>`);
  panel.querySelector('#ai').onclick = () => window.open('https://claude.ai/new?q=' + encodeURIComponent(`You are a TA for University of Waterloo CHEM 120L. I'm practicing ${plain(SCRIPT.title)} in a lab simulator. Current step: ${t ? plain(t.title) : 'open lab'}. ${t ? plain(t.help || t.detail || '') : ''}\nExplain simply why this step is done this way, then what could go wrong.`), '_blank');
};

// ---------------- finish & grading ----------------
function finish() {
  if (S.finished) return; S.finished = true;
  if (S.burner.gasOn) api.deduct(3, 'Safety', 'Left the Bunsen burner gas on at the end', 'Turn the burner off at the bench gas valve as soon as you are done heating.');
  const sheetChecks = (SCRIPT.sheet || []).filter(f => f.kind !== 'text').map(f => {
    const val = S.sheet[f.key], truth = S.truth[f.key];
    let status = 'ok', msg = '';
    if (val == null || val === '') { status = 'miss'; msg = 'not recorded'; }
    else {
      const decs = (String(val).split('.')[1] || '').length;
      if (f.dec != null && decs !== f.dec) { status = 'warn'; msg = `written with ${decs} decimal${decs === 1 ? '' : 's'}; the instrument gives ${f.dec}`; }
      if (truth != null && Math.abs(Number(val) - truth) > (f.tol ?? Math.pow(10, -(f.dec ?? 2)) * 2.5)) { status = 'bad'; msg = `does not match the measurement (${truth.toFixed(f.dec ?? 2)})`; }
    }
    return { f, val, status, msg };
  });
  sheetChecks.forEach(c => { if (c.status === 'warn') api.deduct(.5, 'Data recording', `${c.f.label}: ${c.msg}`, 'Record data to the precision of the instrument (Appendix B).'); if (c.status === 'bad') api.deduct(1, 'Data recording', `${c.f.label} ${c.msg}`, 'Transfer numbers exactly as the instrument shows them.'); if (c.status === 'miss' && !c.f.optional) api.deduct(1, 'Data recording', `${c.f.label} was never recorded`, 'Without it you cannot complete the report.'); });
  const results = SCRIPT.results ? SCRIPT.results(S, api) : null;
  setTimeout(() => showReport(results, sheetChecks), 60);
}
function showReport(results, sheetChecks) {
  const lost = S.deductions.reduce((a, d) => a + d.pts, 0);
  const score = Math.max(0, Math.round((100 - lost) * 10) / 10);
  const cats = {}; S.deductions.forEach(d => { cats[d.cat] = (cats[d.cat] || 0) + d.pts; });
  const mins = Math.max(1, Math.round((Date.now() - S.t0) / 60000));
  openPanel(`<div class="sticker">${TUTOR ? 'Tutorial complete' : 'TA report'}</div><h2>${fmt(SCRIPT.title)}</h2>
    <div class="report">
      ${TUTOR ? `<p>You've walked through the whole procedure. Next, try it in <b>practice mode</b> with no hints, then with the <b>TA watching</b>.</p>` : `<div class="big"><span>${score}</span>/100</div>
      <div class="muted">${TA_LIVE ? 'TA mode' : 'Practice mode'} · ${mins} min · ${S.deductions.length} deduction${S.deductions.length === 1 ? '' : 's'}</div>
      ${Object.keys(cats).length ? `<table class="tbl">${Object.entries(cats).map(([c, p]) => `<tr><td>${c}</td><td>−${p}</td></tr>`).join('')}</table>` : '<p>No deductions. That is a clean run.</p>'}`}
      ${results ? `<h3>Your results</h3>${results.html}` : ''}
      ${S.deductions.length ? `<h3>What the TA saw</h3><ul class="ded">${S.deductions.map(d => `<li><b>−${d.pts} ${d.cat}:</b> ${fmt(d.msg)}${d.why ? `<div class="why">${fmt(d.why)}</div>` : ''}</li>`).join('')}</ul>` : ''}
      ${S.notes.length ? `<h3>${TUTOR ? 'Things to watch for' : 'Notes (no marks lost)'}</h3><ul>${S.notes.map(n => `<li>${fmt(n)}</li>`).join('')}</ul>` : ''}
      ${sheetChecks.length ? `<h3>Data sheet check</h3><table class="tbl">${sheetChecks.map(c => `<tr><td>${fmt(c.f.label)}</td><td>${c.val || '—'} ${c.f.unit || ''}</td><td class="${c.status}">${c.status === 'ok' ? '✓' : fmt(c.msg)}</td></tr>`).join('')}</table>` : ''}
    </div>
    <div class="acts">${TUTOR ? `<a class="act blue" href="lab.html?exp=${expId}&ta=end">Practice without hints</a><a class="act" href="lab.html?exp=${expId}&ta=live">Try it with the TA watching</a>` : `<a class="act blue" href="lab.html?exp=${expId}&ta=${MODE}">Run it again</a>`}<a class="act ghost" href="experiment.html?id=${SCRIPT.expRef || expId}&tab=quiz">Take the quiz</a><a class="act ghost" href="index.html">Home</a></div>`, true);
  if (!TUTOR) store(`lab:${expId}:${MODE}`, Math.max(score, store(`lab:${expId}:${MODE}`) || 0));
  panel.querySelectorAll('[data-calc]').forEach(inp => inp.oninput = () => {
    const k = inp.dataset.calc, r = results.calcs[k]; const v = Number(inp.value); const out = panel.querySelector(`[data-out="${k}"]`);
    if (!inp.value) { out.textContent = ''; return; }
    const ok = Math.abs(v - r.value) <= Math.abs(r.value) * (r.rel || .005) + (r.abs || 0);
    out.innerHTML = ok ? `<span class="ok">✓ matches your data</span>` : `<span class="bad">✕ from your data the TA gets ${r.show}</span>`;
  });
}

// ---------------- start screen ----------------
const started = document.getElementById('start');
const modeLabel = SCRIPT.free ? 'Open lab' : TUTOR ? 'Tutorial · guided step by step' : TA_LIVE ? 'TA mode · marked as you go' : 'Practice · marked at the end';
started.innerHTML = `${innerWidth < 760 ? '<div class="note" style="position:fixed;top:10px;left:10px;right:10px;z-index:70">The 3D lab needs a keyboard and a bigger screen. Try it on a laptop.</div>' : ''}<div class="startcard"><div class="sticker">${modeLabel}</div>
  <h1>${fmt(SCRIPT.title)}</h1><p>${fmt(SCRIPT.intro || SCRIPT.blurb || '')}</p>
  ${TUTOR ? '<p class="tipline">A purple marker shows where to go for each step, and the card on the left tells you what to do and why. Mistakes are explained, not marked.</p>' : ''}
  <div class="keys"><div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk</div><div><kbd>Drag</kbd> to look around (<kbd>L</kbd> for mouse-look)</div><div><kbd>E</kbd> use what's in the middle of the screen</div><div><kbd>1</kbd>-<kbd>9</kbd> hold equipment · <kbd>G</kbd> put it down</div><div><kbd>Tab</kbd> data sheet · <kbd>M</kbd> ${SCRIPT.free ? 'lab manual' : 'procedure'}</div><div><kbd>Esc</kbd> close a panel / free the mouse</div></div>
  ${TA_LIVE ? '<p class="warnline">The TA takes marks off the moment you make a safety, technique or recording mistake.</p>' : ''}
  ${!SCRIPT.free ? `<div class="modes"><a class="${TUTOR ? 'on' : ''}" href="lab.html?exp=${expId}&ta=tutor">Tutorial</a><a class="${MODE === 'end' ? 'on' : ''}" href="lab.html?exp=${expId}&ta=end">Practice</a><a class="${TA_LIVE ? 'on' : ''}" href="lab.html?exp=${expId}&ta=live">TA watching</a></div>` : ''}
  <button class="btn" id="go">Goggles on. Enter the lab</button></div>`;
started.querySelector('#go').onclick = () => {
  started.hidden = true;
  SCRIPT.setup && SCRIPT.setup(S, api);
  updateHUD(); renderHotbar(); showHint();
  setTimeout(() => { S.v.hintGone = true; showHint(); }, 12000);
  if (TUTOR) toast('Look for the purple marker. Walk to it and press <kbd>E</kbd>.', 'next', 6000);
  if (SCRIPT.free) setTimeout(() => SCRIPT.manual(S, api), 300);
};

// ---------------- main loop ----------------
let last = performance.now();
const camDir = new THREE.Vector3();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  let moving = false;
  if (!panelOpen && started.hidden) {
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 3.6 : 2.3) * dt;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let dx = 0, dz = 0;
    if (keys.KeyW || keys.ArrowUp) { dx += fx; dz += fz; } if (keys.KeyS || keys.ArrowDown) { dx -= fx; dz -= fz; }
    if (keys.KeyD) { dx += rx; dz += rz; } if (keys.KeyA) { dx -= rx; dz -= rz; }
    if (keys.ArrowLeft) yaw += 1.8 * dt; if (keys.ArrowRight) yaw -= 1.8 * dt;
    const l = Math.hypot(dx, dz); if (l) { moving = true; dx = dx / l * sp; dz = dz / l * sp; }
    if (!collides(camera.position.x + dx, camera.position.z)) camera.position.x += dx;
    if (!collides(camera.position.x, camera.position.z + dz)) camera.position.z += dz;
  }
  camera.position.y = 1.62 + (moving ? Math.sin(now / 140) * .012 : 0);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  const b = S.burner;
  if (b.lit && !S.finished) {
    const d = camera.position.distanceTo(spots.burnerFlame);
    if (d > 5.5) { S.v.awayT = (S.v.awayT || 0) + dt; if (S.v.awayT > 4 && !S.v.awayWarned) { S.v.awayWarned = true; api.deduct(2, 'Safety', 'Walked away from a lit Bunsen burner', 'Never leave a lit burner unattended. Turn it off at the gas valve before you leave your bench.'); } }
    else S.v.awayT = 0;
    flameOuter.scale.x = 1 + Math.sin(now / 60) * .06;
  }
  if (b.gasOn && !b.lit && b.unlitSince && Date.now() - b.unlitSince > 10000 && !S.finished && !S.v.gasWarned) { S.v.gasWarned = true; api.deduct(3, 'Safety', 'Left gas flowing from an unlit burner', 'Close the bench gas valve immediately if the flame goes out.'); }
  marker.update(dt);
  if (!panelOpen) pickTarget();
  updateEdge();
  renderer.render(scene, camera);
  hand.render(renderer, dt, moving);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
updateHUD();
api.updateHUD = updateHUD;
window.__lab = { S, api, camera, setYaw: (y, p) => { yaw = y; pitch = p ?? pitch; }, openStation, completeTask, equip, POS };
