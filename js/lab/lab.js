import * as THREE from '../../vendor/three.module.js';
import { buildWorld } from './world.js';
import { SCRIPTS } from './scripts.js';
import { fmt, plain, makeRng, el, store } from '../util.js';
import { Scene, nmColor } from '../scene.js';

const params = new URLSearchParams(location.search);
const mode = params.get('mode') || 'exp';
const expId = params.get('exp') || (mode === 'burner' ? 'burner' : mode === 'open' ? 'open' : '1');
const TA_LIVE = params.get('ta') === 'live';
const SCRIPT = SCRIPTS[expId];
const rng = makeRng();

// ---------------- three.js setup ----------------
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const { scene, interactables, colliders, spots } = buildWorld();
const camera = new THREE.PerspectiveCamera(70, 1, .05, 60);
camera.position.set(0, 1.65, 5.6);
let yaw = 0, pitch = -0.08;
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// flame visual over your burner
const flameGroup = new THREE.Group(); flameGroup.position.copy(spots.burnerFlame); scene.add(flameGroup);
const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(.035, .16, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x5a78ff, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide }));
const flameInner = new THREE.Mesh(new THREE.ConeGeometry(.018, .06, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: .9, depthWrite: false }));
flameOuter.position.y = .08; flameInner.position.y = .03; flameGroup.add(flameOuter, flameInner); flameGroup.visible = false;
const flameLight = new THREE.PointLight(0x6f8cff, 0, 2); flameGroup.add(flameLight);

// ---------------- controls ----------------
const keys = {};
let locked = false, panelOpen = false;
canvas.addEventListener('click', () => { if (!panelOpen && !started.hidden) return; if (!panelOpen) canvas.requestPointerLock(); });
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; document.getElementById('hint').style.display = locked || panelOpen ? 'none' : ''; });
document.addEventListener('mousemove', e => { if (!locked) return; yaw -= e.movementX * .0022; pitch = Math.max(-1.3, Math.min(1.2, pitch - e.movementY * .0022)); });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') { if (e.key === 'Escape') closePanel(); return; }
  keys[e.code] = true;
  if (e.code === 'KeyE' && locked) useTarget();
  if (e.code === 'Tab') { e.preventDefault(); toggleSheet(); }
  if (e.code === 'KeyM') { e.preventDefault(); toggleEPS(); }
  if (e.code === 'Escape' && panelOpen) closePanel();
});
addEventListener('keyup', e => { keys[e.code] = false; });
canvas.addEventListener('mousedown', e => { if (locked && e.button === 0) useTarget(); });

function collides(x, z) {
  const r = .28;
  return colliders.some(c => x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1);
}
const ray = new THREE.Raycaster(); ray.far = 2.6;
let target = null;
function pickTarget() {
  ray.setFromCamera({ x: 0, y: 0 }, camera);
  const hits = ray.intersectObjects(interactables, true);
  const h = hits.find(h => h.object.userData.station);
  const t = h ? { id: h.object.userData.station, label: h.object.userData.label } : null;
  const pr = document.getElementById('prompt');
  if (t && locked) { pr.innerHTML = `<kbd>E</kbd> ${t.label}`; pr.style.display = ''; } else pr.style.display = 'none';
  target = t;
}

// ---------------- state ----------------
const S = {
  inv: new Set(), sheet: {}, truth: {}, recDue: [], deductions: [], notes: [], t0: Date.now(),
  task: 0, done: new Set(), burner: { gasOn: false, lit: false, air: .15, gas: .6, unlitSince: null, litAt: null }, v: {}, rng, finished: false,
  lastPos: null,
};
const api = {
  S, rng, TA_LIVE,
  deduct(pts, cat, msg, why) {
    const key = cat + msg;
    if (S.deductions.find(d => d.key === key)) return;
    S.deductions.push({ pts, cat, msg, why, key, at: Date.now() });
    if (TA_LIVE) toast(`<b>TA: −${pts}</b> ${fmt(msg)}${why ? `<div class="why">${fmt(why)}</div>` : ''}`, 'bad', 6500);
    updateHUD();
  },
  praise(msg) { if (TA_LIVE) toast(`<b>TA:</b> ${fmt(msg)}`, 'ok', 3200); },
  note(msg) { S.notes.push(msg); },
  truth(key, val) { S.truth[key] = val; },
  record(key) { S.recDue.push({ key, task: S.task, at: Date.now() }); },
  complete() { completeTask(); },
  toast, openPanel, closePanel, rerender: () => target && openStation(currentStation),
  setLiquid(color, level) { spots.liquid.material.color.set(color); spots.liquid.scale.y = Math.max(.05, level * 2.4); spots.liquid.position.y = .03 * spots.liquid.scale.y; },
  sceneSpec: null,
  ui: {},
  get panel() { return panel; },
  setStop(fn) { stopMini(); miniStop = fn; },
};

// ---------------- HUD ----------------
const hud = document.getElementById('hud');
function updateHUD() {
  const tasks = SCRIPT.tasks || [];
  const t = tasks[S.task];
  const lost = S.deductions.reduce((a, d) => a + d.pts, 0);
  document.getElementById('obj').innerHTML = SCRIPT.free ? `<div class="k">Open lab</div><div>${fmt(SCRIPT.blurb)}</div>` :
    t ? `<div class="k">Step ${S.task + 1} of ${tasks.length}</div><div>${fmt(t.title)}</div>${TA_LIVE && t.where ? `<div class="where">→ ${t.where}</div>` : ''}` : '<div class="k">Done</div><div>All steps complete.</div>';
  document.getElementById('score').innerHTML = SCRIPT.free ? '' : `<span class="k">${TA_LIVE ? 'TA watching' : 'Practice · TA marks at the end'}</span>${TA_LIVE ? `<b>${Math.max(0, 100 - lost)}</b>/100` : ''}`;
  const b = S.burner;
  document.getElementById('burnerState').innerHTML = b.lit ? `<span class="flame-dot"></span> Burner lit` : b.gasOn ? '<span class="gas-dot"></span> Gas on, not lit!' : '';
}

let toastBox;
function toast(html, kind = '', ms = 4000) {
  toastBox = toastBox || document.getElementById('toasts');
  const t = el('div', { class: 'toast ' + kind }, html);
  toastBox.prepend(t);
  setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.remove(), 400); }, ms);
}

// ---------------- panels ----------------
const panel = document.getElementById('panel');
let currentStation = null;
function openPanel(html, wide) {
  panelOpen = true; document.exitPointerLock?.();
  panel.innerHTML = `<button class="x" title="Close (Esc)">×</button>` + html;
  panel.className = 'lpanel open' + (wide ? ' wide' : '');
  panel.querySelector('.x').onclick = closePanel;
  document.getElementById('hint').style.display = 'none';
}
function closePanel() {
  panelOpen = false; panel.className = 'lpanel'; panel.innerHTML = ''; currentStation = null;
  stopMini();
  document.getElementById('hint').style.display = '';
}
let miniStop = null;
function stopMini() { if (miniStop) { miniStop(); miniStop = null; } }

function useTarget() { if (!target) return; openStation(target.id); }

function taskActionsAt(station) {
  const t = SCRIPT.tasks?.[S.task]; if (!t) return [];
  return (t.actions || []).filter(a => (Array.isArray(a.at) ? a.at : [a.at]).includes(station));
}

function openStation(id) {
  currentStation = id;
  stopMini();
  const t = SCRIPT.tasks?.[S.task];
  // special station tools
  if (SCRIPT.free && SCRIPT.stations && SCRIPT.stations[id]) return SCRIPT.stations[id](S, api);
  if (id === 'storeroom' || id === 'locker') return SCRIPT.free ? openPanel(`<h2>${id === 'storeroom' ? 'Storeroom' : 'Your locker'}</h2><p>In the open lab, every piece of glassware is already at your bench.</p>`) : gatherUI(id);
  if (id === 'bench' && !api.sceneSpec && !SCRIPT.free) api.sceneSpec = { vessel: 'beaker', liquid: null };
  if (t && t.tool && (Array.isArray(t.tool.at) ? t.tool.at : [t.tool.at]).includes(id) && !(id === 'burner' && t.tool.type === 'spectro' && !S.burner.lit)) return toolUI(t.tool, id);
  if (id === 'burner') return burnerUI();
  if (id === 'analytical' || id === 'toploader') return balanceUI(id);
  if (id === 'safety') return openPanel(`<div class="sticker">Safety station</div><h2>Shower & eyewash</h2><p>Chemical in the eye: hold it open in the eyewash for 15 minutes and call your TA. Large spill on your body or clothing on fire: pull the shower handle. Know where these are before you start.</p>`);
  const acts = taskActionsAt(id);
  const decoy = (SCRIPT.anywhere || []).filter(a => (Array.isArray(a.at) ? a.at : [a.at]).includes(id) && (!a.when || a.when(S)));
  const title = target?.label || id;
  if (!acts.length && !decoy.length) {
    const hintTxt = t ? (TA_LIVE ? `Your current step happens at: <b>${t.where || '?'}</b>.` : 'Nothing for your current step here. Check your procedure summary (press M).') : 'All steps complete.';
    return openPanel(`<div class="sticker dark">${title}</div><p>${hintTxt}</p>${stationFlavor(id)}`);
  }
  const shuffled = acts.slice().sort((a, b) => (a.order ?? rng()) - (b.order ?? rng()));
  openPanel(`<div class="sticker dark">${title}</div><h2>${fmt(t ? t.title : '')}</h2>
    ${api.sceneSpec && (id === 'bench' || id.startsWith('hood') || id === 'sink') ? '<div class="mini"><canvas id="mini"></canvas></div>' : ''}
    ${t && t.detail ? `<p class="muted">${fmt(t.detail)}</p>` : ''}
    <div class="acts">${shuffled.map((a, i) => `<button class="act" data-i="${acts.indexOf(a)}">${fmt(a.label)}</button>`).join('')}
    ${decoy.map((a, i) => `<button class="act ghost" data-d="${i}">${fmt(a.label)}</button>`).join('')}</div><div id="actfb"></div>`, true);
  if (panel.querySelector('#mini')) startMiniScene(api.sceneSpec);
  panel.querySelectorAll('[data-i]').forEach(b => b.onclick = () => doAction(acts[+b.dataset.i]));
  panel.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { decoy[+b.dataset.d].run(S, api); });
}

function stationFlavor(id) {
  const f = {
    'hood-waste': 'Waste containers: aqueous metal waste, acid/base waste, organic waste. Nothing goes down the sink unless your TA says so.',
    'hood-hg': 'The mercury lamp gives off UV that can damage your eyes. The sash stays closed.',
    'hood-acid': 'Concentrated reagents stay in this hood. Bring your own clean, labelled container.',
    reagents: 'Bottles on the side bench. Read every label twice before you pour.',
    sink: 'Sink, DI water tap and the vacuum line valve for filtration.',
  };
  return f[id] ? `<p class="muted">${f[id]}</p>` : '';
}

function doAction(a) {
  const gt = SCRIPT.tasks[S.task]; const g = (a.guard || gt?.guard)?.(S); if (g) { toast(g, 'warn'); return; }
  if (a.need && !a.need.every(n => S.inv.has(n))) {
    const missing = a.need.filter(n => !S.inv.has(n));
    if (a.needPenalty) { api.deduct(a.needPenalty.pts, a.needPenalty.cat, a.needPenalty.msg, a.needPenalty.why); }
    else { toast(`You don't have: <b>${missing.join(', ')}</b>. Get it from the storeroom or your locker first.`, 'warn'); return; }
  }
  if (a.penalty) api.deduct(a.penalty.pts, a.penalty.cat, a.penalty.msg, a.penalty.why);
  if (a.effect) a.effect(S, api);
  if (a.fb) panel.querySelector('#actfb') && (panel.querySelector('#actfb').innerHTML = `<div class="fb">${fmt(a.fb)}</div>`);
  if (a.ok) { if (a.say) toast(fmt(a.say), '', 4500); completeTask(); if (!a.stay) closePanel(); }
}

function completeTask() {
  const t = SCRIPT.tasks[S.task];
  if (!t) return;
  S.done.add(t.id);
  if (t.record) t.record.forEach(k => S.recDue.push({ key: k, task: S.task }));
  S.task++;
  if (t.after) t.after(S, api);
  // check overdue records (must be written before the task after next completes)
  S.recDue = S.recDue.filter(r => {
    if (S.sheet[r.key] != null && S.sheet[r.key] !== '') return false;
    if (S.task - r.task >= 2) { const f = SCRIPT.sheet.find(x => x.key === r.key); api.deduct(1, 'Data recording', `${f ? f.label : r.key} was not recorded on the data sheet when it was measured`, 'Appendix B: record data on the data sheet at the time of observation. Only data on your signed data sheet can be used in your report.'); return false; }
    return true;
  });
  updateHUD();
  if (S.task >= SCRIPT.tasks.length) finish();
  else if (TA_LIVE && SCRIPT.tasks[S.task].where) toast(`Next: ${fmt(SCRIPT.tasks[S.task].title)} <span class="muted">(${SCRIPT.tasks[S.task].where})</span>`, '', 3500);
}

// mini bench scene inside panels
let miniScene = null, miniRaf = null;
function startMiniScene(spec, progressFn) {
  const cv = panel.querySelector('#mini'); if (!cv) return;
  miniScene = new Scene(cv); miniScene.set(spec);
  let last = performance.now(), t = 0;
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt / 4; miniScene.draw(progressFn ? progressFn() : Math.min(1, t), dt); miniRaf = requestAnimationFrame(loop); };
  miniRaf = requestAnimationFrame(loop);
  const prev = miniStop; miniStop = () => { cancelAnimationFrame(miniRaf); prev && prev(); };
}

// ---------------- gather (storeroom / locker) ----------------
function gatherUI(id) {
  const all = SCRIPT.gear?.[id] || [];
  const opts = (SCRIPT.gearOptions?.[id] || all).slice().sort();
  const have = [...S.inv];
  openPanel(`<div class="sticker dark">${id === 'storeroom' ? 'Storeroom window' : 'Your locker'}</div>
    <h2>${id === 'storeroom' ? 'Sign out equipment' : 'Take equipment from your drawers'}</h2>
    <p class="muted">${id === 'storeroom' ? 'Your procedure lists what to sign out. Pick only what you need.' : 'Pick what you need for today.'}</p>
    <div class="checks">${opts.map(o => `<label class="${S.inv.has(o) ? 'have' : ''}"><input type="checkbox" value="${o}" ${S.inv.has(o) ? 'checked disabled' : ''}> ${fmt(o)}</label>`).join('')}</div>
    <div class="acts"><button class="act" id="take">${id === 'storeroom' ? 'Sign out selected' : 'Take selected'}</button></div>`, true);
  panel.querySelector('#take').onclick = () => {
    const picked = [...panel.querySelectorAll('input:checked:not([disabled])')].map(i => i.value);
    picked.forEach(p => S.inv.add(p));
    const wrong = picked.filter(p => !all.includes(p));
    if (wrong.length && SCRIPT.gearStrict) api.note(`Signed out items not needed: ${wrong.join(', ')}`);
    if (wrong.length && TA_LIVE) toast(`TA: You won't need ${wrong.join(', ')} today. Not a big deal, but return it.`, 'warn');
    const missing = all.filter(a => !S.inv.has(a));
    toast(picked.length ? `Got: ${picked.map(fmt).join(', ')}` : 'Nothing selected.', '', 3000);
    const t = SCRIPT.tasks[S.task];
    if (t && t.gather === id) {
      if (!missing.length) completeTask();
      else if (TA_LIVE) toast(`TA: You're still missing something for today. Check your procedure summary.`, 'warn');
    }
    closePanel();
  };
}

// ---------------- generic tool dispatcher ----------------
function toolUI(tool, station) {
  const f = { titrate: titrateUI, burette: buretteUI, spectro: spectroUI, meltemp: meltempUI, choose: chooseUI };
  (f[tool.type] || chooseUI)(tool, station);
}

function chooseUI(tool) {
  openPanel(`<h2>${fmt(tool.title || '')}</h2>${tool.html ? tool.html(S) : ''}<div class="acts">${tool.options.map((o, i) => `<button class="act" data-i="${i}">${fmt(o.label)}</button>`).join('')}</div>`, true);
  panel.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const o = tool.options[+b.dataset.i]; if (o.penalty) api.deduct(o.penalty.pts, o.penalty.cat, o.penalty.msg, o.penalty.why); o.effect && o.effect(S, api); if (o.ok) { completeTask(); closePanel(); } });
}

// ---------------- balances ----------------
function balanceUI(id) {
  const t = SCRIPT.tasks?.[S.task];
  const weigh = t && t.weigh && t.weigh.at === id ? t.weigh : null;
  const analytical = id === 'analytical';
  const st = { doors: analytical ? 'closed' : null, onPan: null, tare: 0, warm: false };
  let things = weigh ? weigh.items(S) : [];
  const read = () => {
    if (!st.onPan) return 0 - st.tare;
    let m = st.onPan.mass - st.tare;
    if (analytical && st.doors === 'open') m += (rng() - .5) * .0012;
    if (st.onPan.hot) m -= .0035 + rng() * .002;
    return m;
  };
  const fmtR = m => analytical ? m.toFixed(4) : m.toFixed(2);
  const draw = () => {
    if (weigh) { const fresh = weigh.items(S); if (st.onPan) { const same = fresh.find(f => f.label === st.onPan.label); if (same) st.onPan = same; } things = fresh; }
    openPanel(`<div class="sticker dark">${analytical ? 'Analytical balance · ±0.0001 g' : 'Top-loading balance · ±0.01 g'}</div>
      <h2>${weigh ? fmt(weigh.title) : 'Balance'}</h2>
      <div class="balance"><div class="disp" id="disp">${fmtR(read())} g</div>
        ${analytical ? `<div class="muted">Draft shield doors: <b>${st.doors}</b></div>` : ''}
        <div class="muted">On the pan: <b>${st.onPan ? fmt(st.onPan.label) : 'nothing'}</b></div></div>
      <div class="acts">
        ${analytical ? `<button class="act ghost" id="door">${st.doors === 'open' ? 'Close the doors' : 'Open the doors'}</button>` : ''}
        <button class="act ghost" id="tare">Tare (zero)</button>
        ${things.map((x, i) => `<button class="act" data-p="${i}">Place: ${fmt(x.label)}</button>`).join('')}
        ${st.onPan ? '<button class="act ghost" id="off">Remove from pan</button>' : ''}
        ${weigh && st.onPan ? '<button class="act blue" id="done">Done weighing</button>' : ''}
      </div>
      <p class="muted" style="margin-top:10px">Tip: press <kbd>Tab</kbd> to open your data sheet and record the reading.</p>`, true);
    const live = setInterval(() => { const d = panel.querySelector('#disp'); if (d) d.textContent = fmtR(read()) + ' g'; }, 400);
    miniStop = () => clearInterval(live);
    const dd = panel.querySelector('#door'); if (dd) dd.onclick = () => { st.doors = st.doors === 'open' ? 'closed' : 'open'; draw(); };
    panel.querySelector('#tare').onclick = () => { st.tare = st.onPan ? st.onPan.mass : 0; S.v.tared = true; draw(); };
    panel.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
      const x = things[+b.dataset.p];
      if (x.hot) api.deduct(2, 'Technique', 'Weighed an object that was still warm', 'A warm object sets up air currents in the balance and the reading is wrong (Appendix C, gross errors). Cool it until it is comfortable in your palm.');
      if (x.atBalanceTransfer) api.deduct(1, 'Technique', 'Transferred chemicals at the balance', 'Do not transfer chemicals at the balances. Spills there contaminate everyone\'s weighings.');
      st.onPan = x; st.tare = x.tareFirst && S.v.tared ? st.tare : st.tare; draw();
    });
    const off = panel.querySelector('#off'); if (off) off.onclick = () => { st.onPan = null; draw(); };
    const done = panel.querySelector('#done'); if (done) done.onclick = () => {
      if (analytical && st.doors === 'open') api.deduct(1, 'Technique', 'Read the analytical balance with the draft shield doors open', 'Air currents make the last digits drift. Close the doors before you read.');
      const shown = Number(fmtR(read()));
      weigh.onRead(shown, S, api, st);
      draw();
      if (weigh.complete && weigh.complete(S)) { completeTask(); closePanel(); }
    };
  };
  draw();
}

// ---------------- burette reading ----------------
function buretteUI(tool) {
  const trueV = tool.value(S);
  let eye = (rng() - .5) * 1.6; // -1..1, 0 = level
  const draw = () => {
    openPanel(`<h2>${fmt(tool.title)}</h2><p class="muted">Hold the backing card 3 divisions below the meniscus and get your eye level with it. Read the bottom of the meniscus to 0.01 mL.</p>
      <div class="burette-read"><canvas id="bcv" width="420" height="300"></canvas>
      <div class="eye"><label>Eye height</label><input type="range" min="-1" max="1" step="0.05" value="${eye}" id="eye"><div class="muted" id="eyelbl"></div></div></div>
      <div class="acts" style="align-items:center"><input id="rv" class="numin" placeholder="e.g. 0.37" inputmode="decimal"> <span>mL</span>
      <button class="act blue" id="ok">Record this reading</button></div>`, true);
    const cv = panel.querySelector('#bcv'), x = cv.getContext('2d');
    const paint = () => {
      x.fillStyle = '#f3f5f6'; x.fillRect(0, 0, 420, 300);
      const scale = 120; // px per mL
      const top = 150 - (trueV % 1) * scale - 0; // place reading near middle
      const base = Math.floor(trueV);
      const par = eye * 14; // parallax shift in px
      // tube
      x.fillStyle = 'rgba(220,235,245,.6)'; x.fillRect(150, 0, 120, 300);
      // liquid below meniscus
      const my = 150 + par * 0;
      x.fillStyle = 'rgba(180,215,240,.8)'; x.fillRect(150, my, 120, 300);
      // meniscus curve
      x.strokeStyle = '#1c1f22'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(150, my - 8); x.quadraticCurveTo(210, my + 10, 270, my - 8); x.stroke();
      // backing card black band (3 divisions below)
      x.fillStyle = '#111'; x.fillRect(150, my + 36 + 8, 120, 40);
      // graduations shifted by parallax
      x.fillStyle = '#1c1f22'; x.font = '15px IBM Plex Mono';
      for (let k = -2; k <= 3; k++) {
        for (let j = 0; j < 10; j++) {
          const val = base + k + j / 10;
          const y = 150 + (val - trueV) * scale + par;
          if (y < 0 || y > 300) continue;
          const long = j === 0, mid = j === 5;
          x.fillRect(150, y, long ? 60 : mid ? 40 : 25, 1.5);
          if (long) x.fillText(String(base + k), 222, y + 5);
        }
      }
      x.strokeStyle = 'rgba(90,110,125,.9)'; x.lineWidth = 3; x.strokeRect(150, -2, 120, 304);
      // eye indicator
      x.fillStyle = Math.abs(eye) < .12 ? '#2b8a57' : '#c98316'; x.beginPath(); x.arc(330, 150 - eye * 100, 10, 0, 7); x.fill();
      x.fillStyle = '#5e666e'; x.font = '12px IBM Plex Sans'; x.fillText('your eye', 345, 154 - eye * 100);
      panel.querySelector('#eyelbl').textContent = Math.abs(eye) < .12 ? 'Level with the meniscus' : eye > 0 ? 'Above the meniscus (parallax)' : 'Below the meniscus (parallax)';
    };
    paint();
    panel.querySelector('#eye').oninput = e => { eye = +e.target.value; paint(); };
    panel.querySelector('#ok').onclick = () => {
      const raw = panel.querySelector('#rv').value.trim(); const v = Number(raw);
      if (!raw || isNaN(v)) return toast('Type the reading first.', 'warn');
      const decs = (raw.split('.')[1] || '').length;
      if (Math.abs(eye) >= .12) api.deduct(1, 'Technique', 'Read the burette with your eye above or below the meniscus', 'Parallax error: the scale appears shifted. Your eye must be level with the bottom of the meniscus (Appendix C).');
      if (decs !== 2) api.deduct(1, 'Data recording', `Burette reading recorded as "${raw}" instead of to 0.01 mL`, 'Burettes are read to the nearest 0.01 mL: estimate the last digit between the 0.1 mL lines.');
      if (Math.abs(v - trueV) > .025) api.deduct(1, 'Technique', `Burette misread (you read ${raw}, it was ${trueV.toFixed(2)} mL)`, 'Read the bottom of the meniscus against the black band of the backing card.');
      tool.onRead(v, S, api);
      completeTask(); closePanel();
    };
  };
  draw();
}

// ---------------- titration ----------------
function titrateUI(tool) {
  const Veq = tool.veq(S); // mL needed
  const T = { V: 0, streaming: false, flash: 0, swirl: true, rinsed: false, last: performance.now(), streamNear: false };
  openPanel(`<h2>${fmt(tool.title)}</h2>
    <div class="titr"><div class="mini" style="height:300px"><canvas id="mini"></canvas></div>
    <div><div class="muted">Hold <b>Stream</b> to run titrant in fast. Use <b>1 drop</b> and <b>½ drop</b> near the end. The end point is the first faint pink that lasts.</div>
    <div class="acts col">
      <button class="act" id="stream">Hold to stream</button>
      <button class="act" id="drop">Add 1 drop</button>
      <button class="act" id="half">Add ½ drop</button>
      <button class="act ghost" id="rinse">Rinse flask walls with wash bottle</button>
      <label class="tog"><input type="checkbox" id="swirl" checked> Swirling the flask</label>
      <button class="act blue" id="stop">End point reached: stop</button>
    </div><div class="muted" id="tstat"></div></div></div>`, true);
  const pinkAt = () => {
    const over = T.V - Veq;
    if (over >= 0) return Math.min(1, .25 + over / .5);
    return T.flash;
  };
  const spec = { vessel: 'erlenmeyer', liquid: { color: '#f3f5f6', level: .25 }, burette: true, swirl: true };
  const cv = panel.querySelector('#mini'); const sc = new Scene(cv); sc.set(spec);
  let raf;
  const loop = now => {
    const dt = Math.min(.05, (now - T.last) / 1000); T.last = now;
    if (T.streaming) { const add = .9 * dt; T.V += add; if (Veq - T.V < 1.5) T.streamNear = true; if (T.V > Veq - .6) T.flash = Math.min(1, T.flash + dt * 2); }
    T.flash = Math.max(0, T.flash - dt * (T.swirl ? .9 : .15));
    const p = pinkAt();
    spec.liquid.color = mixPink(p); spec.swirl = T.swirl; spec.liquid.level = .25 + T.V / 120;
    sc.draw(1, dt);
    panel.querySelector('#tstat') && (panel.querySelector('#tstat').textContent = T.V < Veq * .5 ? 'Colourless.' : p > .7 ? 'Dark pink.' : p > .2 ? 'Pink colour persisting.' : T.flash > .05 ? 'Pink flash where the drop lands, fading as you swirl…' : 'Colourless.');
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  miniStop = () => cancelAnimationFrame(raf);
  const add = v => { T.V += v; if (T.V > Veq - 1.2) T.flash = Math.min(1, T.flash + .55 + (T.V > Veq - .35 ? .3 : 0)); };
  const sb = panel.querySelector('#stream');
  const on = () => { T.streaming = true; sb.classList.add('on'); }, off = () => { T.streaming = false; sb.classList.remove('on'); };
  sb.onmousedown = on; sb.onmouseup = off; sb.onmouseleave = off; sb.ontouchstart = on; sb.ontouchend = off;
  panel.querySelector('#drop').onclick = () => add(.05);
  panel.querySelector('#half').onclick = () => add(.025);
  panel.querySelector('#rinse').onclick = () => { T.rinsed = true; toast('Walls rinsed down with DI water. Moles unchanged.', '', 2000); };
  panel.querySelector('#swirl').onchange = e => T.swirl = e.target.checked;
  panel.querySelector('#stop').onclick = () => {
    const over = T.V - Veq;
    if (over < -0.03) api.deduct(2, 'Results', `Stopped before the end point (pink faded: ${Math.abs(over).toFixed(2)} mL short)`, 'The end point is pink that persists for 30 seconds through the whole solution. A flash that fades means acid is still left.');
    else if (over > .3) api.deduct(2, 'Technique', `Overshot the end point by ${over.toFixed(2)} mL (dark pink)`, 'Near the end point add titrant one drop or half-drop at a time. Overshooting makes the volume too large.');
    if (T.streamNear && over > .15) api.deduct(1, 'Technique', 'Ran titrant in a stream right up to the end point', 'Appendix C: rapid at first, then slow to drop-wise as the end point approaches.');
    if (!T.rinsed) api.note('Did not rinse the flask walls near the end point (recommended in Appendix C).');
    tool.onStop(T.V, S, api);
    stopMini(); completeTask(); closePanel();
  };
}
function mixPink(p) { const a = [243, 245, 246], b = [236, 92, 160]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, p))).join(',')})`; }

// ---------------- spectroscope ----------------
function spectroUI(tool) {
  const lines = tool.lines(S); // [{nm, color}]
  const calib = S.v.calib; // mm = (nm - b)/k
  const toMM = nm => (nm - calib.b) / calib.k;
  openPanel(`<h2>${fmt(tool.title)}</h2><p class="muted">Hover the scale to see the position under your cursor. Record each line's colour and scale position (±0.1 mm) on your data sheet.</p>
    <div class="spec"><canvas id="scv" width="900" height="260"></canvas><div id="pos" class="muted">Scale: —</div></div>
    <div class="acts"><button class="act blue" id="ok">Done viewing</button></div>`, true);
  const cv = panel.querySelector('#scv'), x = cv.getContext('2d');
  const mmToX = mm => 40 + mm * 82;
  const paint = () => {
    x.fillStyle = '#0c0f12'; x.fillRect(0, 0, 900, 260);
    if (tool.continuous) { const g = x.createLinearGradient(mmToX(toMM(400)), 0, mmToX(toMM(700)), 0); ['#5a00b0', '#2233ff', '#00b7ff', '#00d26a', '#c8f000', '#ffd400', '#ff8a00', '#ff1a1a'].forEach((c, i) => g.addColorStop(i / 7, c)); x.globalAlpha = .5; x.fillStyle = g; x.fillRect(mmToX(toMM(400)), 30, mmToX(toMM(700)) - mmToX(toMM(400)), 160); x.globalAlpha = 1; }
    lines.forEach(l => { const xx = mmToX(toMM(l.nm)); x.fillStyle = nmColor(l.nm); x.shadowColor = nmColor(l.nm); x.shadowBlur = 14; x.globalAlpha = l.i || 1; x.fillRect(xx - 2, 30, 4, 160); x.shadowBlur = 0; x.globalAlpha = 1; });
    x.fillStyle = '#9aa1a8'; x.font = '12px IBM Plex Mono';
    for (let mm = 0; mm <= 10; mm += .1) { const xx = mmToX(mm); const whole = Math.abs(mm - Math.round(mm)) < .01; x.fillRect(xx, 200, 1, whole ? 16 : Math.abs(mm * 10 % 5) < .01 ? 10 : 5); if (whole) x.fillText(Math.round(mm), xx - 4, 234); }
  };
  paint();
  cv.onmousemove = e => { const r = cv.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * 900; const mm = (px - 40) / 82; panel.querySelector('#pos').textContent = `Scale: ${mm.toFixed(1)} mm`; };
  panel.querySelector('#ok').onclick = () => { tool.onDone && tool.onDone(S, api); completeTask(); closePanel(); };
}

// ---------------- MelTemp ----------------
function meltempUI(tool) {
  const ranges = tool.ranges(S); // {crude:[a,b], pure:[a,b]}
  let T = 120, rate = 0, raf, last = performance.now();
  openPanel(`<h2>${fmt(tool.title)}</h2><p class="muted">Both tubes are in. Heat quickly to ~150 °C, then slowly (about 1-2 °C per minute, sped up here) and watch each sample. Record where melting starts and where it is completely liquid.</p>
    <div class="melt"><div class="disp" id="mt">120.0 °C</div><div class="tubes"><div><canvas id="t1" width="60" height="160"></canvas><div>crude</div></div><div><canvas id="t2" width="60" height="160"></canvas><div>pure</div></div></div></div>
    <div class="acts"><button class="act" id="fast">Heat fast</button><button class="act" id="slow">Heat slowly</button><button class="act ghost" id="stopH">Stop heating</button><button class="act blue" id="done">Done</button></div>`, true);
  const draw = (cv, [a, b]) => {
    const x = cv.getContext('2d'); x.clearRect(0, 0, 60, 160);
    x.strokeStyle = '#9aa1a8'; x.lineWidth = 2; x.strokeRect(22, 10, 16, 140);
    const f = T < a ? 0 : T > b ? 1 : (T - a) / (b - a);
    x.fillStyle = '#f7f3ea'; x.fillRect(24, 110, 12, 38);
    if (f > 0) { x.fillStyle = `rgba(255,220,140,${.4 + .6 * f})`; x.fillRect(24, 148 - 38 * f, 12, 38 * f); }
    if (f > 0 && f < 1) { x.fillStyle = '#c98316'; x.beginPath(); x.arc(30, 104, 3, 0, 7); x.fill(); }
  };
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; T += rate * dt; if (rate > 4 && T > 160) S.v.meltFast = true; panel.querySelector('#mt').textContent = T.toFixed(1) + ' °C'; draw(panel.querySelector('#t1'), ranges.crude); draw(panel.querySelector('#t2'), ranges.pure); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop); miniStop = () => cancelAnimationFrame(raf);
  panel.querySelector('#fast').onclick = () => rate = 8; panel.querySelector('#slow').onclick = () => rate = 1.2; panel.querySelector('#stopH').onclick = () => rate = 0;
  panel.querySelector('#done').onclick = () => { if (S.v.meltFast) api.deduct(1, 'Technique', 'Heated quickly through the melting range', 'Heating too fast near the melting point makes the thermometer lag behind the sample, so the range you record is too high and too wide.'); tool.onDone && tool.onDone(S, api); completeTask(); closePanel(); };
}

// ---------------- Bunsen burner ----------------
function burnerUI() {
  const b = S.burner;
  const t = SCRIPT.tasks?.[S.task];
  openPanel(`<div class="sticker dark">Bunsen burner (Tirrill type)</div><h2>Burner controls</h2>
    <div class="bunsen"><div class="mini" style="height:300px"><canvas id="mini"></canvas></div>
    <div>
      <div class="ctl"><label>Before lighting</label><button class="act ghost" id="hose">${S.v.hoseChecked ? '✓ Hose checked' : 'Check hose & connections'}</button></div>
      <div class="ctl"><label>Bench gas valve</label><button class="act ${b.gasOn ? 'on' : ''}" id="gas">${b.gasOn ? 'Open (handle in line with nozzle)' : 'Closed (handle across nozzle)'}</button></div>
      <div class="ctl"><label>Striker</label><button class="act" id="strike">Strike at the side of the barrel</button></div>
      <div class="ctl"><label>Barrel (air ports)</label><div class="row"><button class="act ghost" id="cw">↻ Clockwise (lower)</button><button class="act ghost" id="ccw">↺ Counterclockwise (raise)</button></div><div class="meter"><i id="airbar"></i></div><div class="muted" id="airlbl"></div></div>
      <div class="ctl"><label>Needle valve (gas flow)</label><input type="range" min="0.1" max="1" step="0.05" value="${b.gas}" id="needle"></div>
      <div class="muted" id="flamelbl"></div>
      ${SCRIPT.free && S.v.salt ? '<div class="acts"><button class="act blue" id="ftest">Flame test: hold the salt-dipped wire in the flame</button></div>' : ''}
      ${t && t.burner ? `<div class="acts"><button class="act blue" id="bdone">${fmt(t.burner.doneLabel || 'Flame is ready')}</button></div>` : ''}
    </div></div>
    <p class="muted" style="margin-top:8px">Directions follow a standard Tirrill burner. Confirm against the LEARN Bunsen burner video and your TA.</p>`, true);
  const spec = { vessel: 'burner', flame: 'off' };
  const cv = panel.querySelector('#mini'); const sc = new Scene(cv); sc.set(spec);
  let raf, last = performance.now();
  const flameKind = () => !b.lit ? 'off' : b.air < .35 ? 'yellow' : b.air > .92 ? 'blue' : 'blue';
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; spec.flame = spec.forceMetal && b.lit && b.air >= .35 ? 'metal' : flameKind(); spec.toFlame = null; sc.draw(1, dt); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop); miniStop = () => cancelAnimationFrame(raf);
  const refresh = () => {
    panel.querySelector('#gas').textContent = b.gasOn ? 'Open (handle in line with nozzle)' : 'Closed (handle across nozzle)';
    panel.querySelector('#gas').classList.toggle('on', b.gasOn);
    panel.querySelector('#airbar').style.width = (b.air * 100) + '%';
    panel.querySelector('#airlbl').textContent = b.air < .35 ? 'Air ports nearly closed' : b.air > .92 ? 'Air ports wide open' : 'Air ports partly open';
    panel.querySelector('#flamelbl').innerHTML = !b.lit ? (b.gasOn ? '<b style="color:var(--bad)">Gas is flowing and not lit.</b>' : 'Not lit.') : b.air < .35 ? 'Yellow, wavy, luminous flame: not enough air.' : b.air > .92 ? 'Flame roaring and lifting off the barrel: too much air.' : 'Blue flame with a light-blue inner cone: correct.';
    updateHUD(); syncFlame();
  };
  panel.querySelector('#gas').onclick = () => {
    b.gasOn = !b.gasOn;
    if (b.gasOn) { b.unlitSince = Date.now(); if (!S.v.hoseChecked) api.deduct(1, 'Safety', 'Turned on the gas without checking the hose', 'Before lighting, check the hose for cracks and that it is firmly attached at both ends.'); }
    else { if (b.lit) { b.lit = false; S.v.burnerOffCorrect = true; } b.unlitSince = null; }
    refresh();
  };
  panel.querySelector('#strike').onclick = () => {
    if (!b.gasOn) { toast('Spark, but no gas is flowing.', '', 2000); return; }
    if (b.unlitSince && Date.now() - b.unlitSince > 6000) api.deduct(2, 'Safety', 'Let unlit gas flow for several seconds before striking', 'Have the striker ready before you open the gas. Unlit gas builds up and can flash.');
    if (b.air > .6) { toast('The flame catches, then blows out. Too much air to light. Close the air ports first.', 'warn', 3500); return; }
    b.lit = true; b.litAt = Date.now(); b.unlitSince = null; refresh();
  };
  panel.querySelector('#cw').onclick = () => { b.air = Math.max(0, b.air - .2); refresh(); };
  panel.querySelector('#ccw').onclick = () => { b.air = Math.min(1, b.air + .2); if (b.lit && b.air > .95) { b.lit = false; b.unlitSince = Date.now(); toast('Too much air: the flame blew out and gas is still flowing!', 'bad', 3500); } refresh(); };
  panel.querySelector('#needle').oninput = e => { b.gas = +e.target.value; refresh(); };
  panel.querySelector('#hose').onclick = e => { S.v.hoseChecked = true; e.target.textContent = '✓ Hose checked'; toast('Hose is intact and firmly attached at both ends.', '', 2500); };
  const ft = panel.querySelector('#ftest'); if (ft) ft.onclick = () => { if (!b.lit) { toast('Light the burner first.', 'warn'); return; } const f = SCRIPT.flames[S.v.salt]; spec.metal = f[2]; spec.forceMetal = true; panel.querySelector('#flamelbl').innerHTML = `The flame turns <b>${f[1]}</b>: ${f[0]} ions emitting their own colours.`; };
  const bd = panel.querySelector('#bdone'); if (bd) bd.onclick = () => { const r = t.burner.check(S, api); if (r) { completeTask(); closePanel(); } };
  refresh();
}
function syncFlame() {
  const b = S.burner;
  flameGroup.visible = b.lit;
  if (b.lit) { const yellow = b.air < .35; flameOuter.material.color.set(yellow ? 0xffb43c : 0x5a78ff); flameOuter.material.opacity = yellow ? .85 : .5; flameInner.visible = !yellow; flameLight.intensity = yellow ? 1.2 : .6; flameLight.color.set(yellow ? 0xffb43c : 0x6f8cff); flameOuter.scale.y = (yellow ? 1.6 : 1) * (.6 + b.gas * .7); }
}

// ---------------- data sheet ----------------
const sheetEl = document.getElementById('sheet');
function toggleSheet() {
  if (sheetEl.classList.contains('open')) { sheetEl.classList.remove('open'); return; }
  document.exitPointerLock?.();
  const fields = SCRIPT.sheet || [];
  sheetEl.innerHTML = `<div class="sh-head"><div><div class="sticker">Data sheet</div><b>${fmt(SCRIPT.title)}</b></div><button class="x" id="shx">×</button></div>
    <p class="muted">Ink only. Record every measurement with all the digits the instrument gives, with units, at the time you measure it.</p>
    <div class="sh-fields">${fields.map(f => `<label><span>${fmt(f.label)}</span><span class="in"><input data-k="${f.key}" value="${S.sheet[f.key] ?? ''}" ${f.kind === 'text' ? 'class="txt"' : 'inputmode="decimal"'} placeholder="${f.kind === 'text' ? 'observation' : ''}">${f.unit ? `<em>${f.unit}</em>` : ''}</span></label>`).join('')}</div>
    <div class="muted" style="margin-top:8px">Press <kbd>Tab</kbd> to close.</div>`;
  sheetEl.classList.add('open');
  sheetEl.querySelectorAll('input').forEach(i => i.oninput = () => { S.sheet[i.dataset.k] = i.value; });
  sheetEl.querySelector('#shx').onclick = () => sheetEl.classList.remove('open');
  const first = [...sheetEl.querySelectorAll('input')].find(i => !i.value); first && first.focus();
}
const epsEl = document.getElementById('eps');
function toggleEPS() {
  if (epsEl.classList.contains('open')) { epsEl.classList.remove('open'); return; }
  epsEl.innerHTML = `<div class="sh-head"><div><div class="sticker">Procedure summary (EPS)</div><b>${fmt(SCRIPT.title)}</b></div><button class="x" id="epx">×</button></div>
    <ol>${(SCRIPT.tasks || []).map((t, i) => `<li class="${i < S.task ? 'done' : i === S.task ? 'cur' : ''}">${fmt(t.title)}${t.where ? ` <span class="muted">· ${t.where}</span>` : ''}</li>`).join('')}</ol>
    ${SCRIPT.gear ? `<p><b>Sign out (storeroom):</b> ${SCRIPT.gear.storeroom.map(fmt).join(', ')}<br><b>From your locker:</b> ${(SCRIPT.gear.locker || []).map(fmt).join(', ')}</p>` : ''}`;
  epsEl.classList.add('open');
  epsEl.querySelector('#epx').onclick = () => epsEl.classList.remove('open');
}
document.getElementById('btnSheet').onclick = toggleSheet;
document.getElementById('btnEPS').onclick = toggleEPS;
document.getElementById('btnTA').onclick = () => {
  const t = SCRIPT.tasks?.[S.task];
  openPanel(`<div class="sticker">Ask the TA</div><h2>${t ? fmt(t.title) : 'Open lab'}</h2>
    ${t ? `<p><b>Where:</b> ${t.where || '—'}</p><p>${fmt(t.help || t.detail || '')}</p>` : `<p>${fmt(SCRIPT.blurb || '')}</p>`}
    <div class="acts"><button class="act blue" id="ai">Still confused: ask the AI TA ↗</button></div>`);
  panel.querySelector('#ai').onclick = () => window.open('https://claude.ai/new?q=' + encodeURIComponent(`You are a TA for University of Waterloo CHEM 120L. I'm practicing ${plain(SCRIPT.title)} in a lab simulator. Current step: ${t ? plain(t.title) : 'open lab'}. ${t ? plain(t.help || t.detail || '') : ''}\nExplain simply why this step is done this way, then what could go wrong.`), '_blank');
};

// ---------------- finish & grading ----------------
function finish() {
  if (S.finished) return; S.finished = true;
  const b = S.burner;
  if (b.gasOn) api.deduct(3, 'Safety', 'Left the Bunsen burner gas on at the end', 'Turn the burner off at the bench gas valve as soon as you are done heating.');
  // data sheet checks
  const sheetChecks = (SCRIPT.sheet || []).filter(f => f.kind !== 'text').map(f => {
    const val = S.sheet[f.key];
    const truth = S.truth[f.key];
    let status = 'ok', msg = '';
    if (val == null || val === '') { status = 'miss'; msg = 'not recorded'; }
    else {
      const decs = (String(val).split('.')[1] || '').length;
      if (f.dec != null && decs !== f.dec) { status = 'warn'; msg = `recorded with ${decs} decimal${decs === 1 ? '' : 's'}; this instrument gives ${f.dec}`; }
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
  const mins = Math.round((Date.now() - S.t0) / 60000);
  openPanel(`<div class="sticker">TA report</div><h2>${fmt(SCRIPT.title)}</h2>
    <div class="report">
      <div class="big"><span>${score}</span>/100</div>
      <div class="muted">${TA_LIVE ? 'TA mode' : 'Practice mode'} · ${mins} min · ${S.deductions.length} deduction${S.deductions.length === 1 ? '' : 's'}</div>
      ${Object.keys(cats).length ? `<table class="tbl">${Object.entries(cats).map(([c, p]) => `<tr><td>${c}</td><td>−${p}</td></tr>`).join('')}</table>` : '<p>No deductions. That is a clean run.</p>'}
      ${results ? `<h3>Your results</h3>${results.html}` : ''}
      ${S.deductions.length ? `<h3>What the TA saw</h3><ul class="ded">${S.deductions.map(d => `<li><b>−${d.pts} ${d.cat}:</b> ${fmt(d.msg)}${d.why ? `<div class="why">${fmt(d.why)}</div>` : ''}</li>`).join('')}</ul>` : ''}
      ${S.notes.length ? `<h3>Notes (no marks lost)</h3><ul>${S.notes.map(n => `<li>${fmt(n)}</li>`).join('')}</ul>` : ''}
      <h3>Data sheet check</h3><table class="tbl">${sheetChecks.map(c => `<tr><td>${fmt(c.f.label)}</td><td>${c.val || '—'} ${c.f.unit || ''}</td><td class="${c.status}">${c.status === 'ok' ? '✓' : fmt(c.msg)}</td></tr>`).join('')}</table>
    </div>
    <div class="acts"><a class="act blue" href="lab.html?exp=${expId}&ta=${TA_LIVE ? 'live' : 'end'}">Run it again</a><a class="act ghost" href="experiment.html?id=${SCRIPT.expRef || expId}&tab=quiz">Take the quiz</a><a class="act ghost" href="index.html">Home</a></div>`, true);
  store(`lab:${expId}:${TA_LIVE ? 'live' : 'end'}`, Math.max(score, store(`lab:${expId}:${TA_LIVE ? 'live' : 'end'}`) || 0));
  panel.querySelectorAll('[data-calc]').forEach(inp => inp.oninput = () => {
    const k = inp.dataset.calc, r = results.calcs[k]; const v = Number(inp.value); const out = panel.querySelector(`[data-out="${k}"]`);
    if (!inp.value) { out.textContent = ''; return; }
    const ok = Math.abs(v - r.value) <= Math.abs(r.value) * (r.rel || .005) + (r.abs || 0);
    out.innerHTML = ok ? `<span class="ok">✓ matches your data</span>` : `<span class="bad">✕ from your data the TA gets ${r.show}</span>`;
  });
}

// ---------------- start screen ----------------
const started = document.getElementById('start');
started.innerHTML = `<div class="startcard"><div class="sticker">${SCRIPT.free ? 'Open lab' : TA_LIVE ? 'TA mode · graded as you go' : 'Practice · TA marks at the end'}</div>
  <h1>${fmt(SCRIPT.title)}</h1><p>${fmt(SCRIPT.intro || SCRIPT.blurb || '')}</p>
  <table class="tbl keys"><tr><td><kbd>Click</kbd></td><td>Lock mouse, look around</td></tr><tr><td><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></td><td>Walk</td></tr><tr><td><kbd>E</kbd> / click</td><td>Use what the crosshair is on</td></tr><tr><td><kbd>Tab</kbd></td><td>Data sheet</td></tr><tr><td><kbd>M</kbd></td><td>Procedure summary (EPS)</td></tr><tr><td><kbd>Esc</kbd></td><td>Release mouse / close panel</td></tr></table>
  ${TA_LIVE ? '<p class="warnline">The TA deducts marks the moment you make a safety, technique or recording mistake.</p>' : ''}
  <button class="btn red" id="go">Goggles on. Enter the lab</button></div>`;
started.querySelector('#go').onclick = () => {
  started.hidden = true;
  if (S.v.goggles !== false) S.v.goggles = true;
  SCRIPT.setup && SCRIPT.setup(S, api);
  updateHUD();
  canvas.requestPointerLock();
};

// ---------------- main loop ----------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (locked) {
    const sp = (keys.ShiftLeft ? 3.4 : 2.2) * dt;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let dx = 0, dz = 0;
    if (keys.KeyW || keys.ArrowUp) { dx += fx; dz += fz; } if (keys.KeyS || keys.ArrowDown) { dx -= fx; dz -= fz; }
    if (keys.KeyD || keys.ArrowRight) { dx += rx; dz += rz; } if (keys.KeyA || keys.ArrowLeft) { dx -= rx; dz -= rz; }
    const l = Math.hypot(dx, dz); if (l) { dx = dx / l * sp; dz = dz / l * sp; }
    if (!collides(camera.position.x + dx, camera.position.z)) camera.position.x += dx;
    if (!collides(camera.position.x, camera.position.z + dz)) camera.position.z += dz;
  }
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  // unattended burner check
  const b = S.burner;
  if (b.lit && !S.finished) {
    const d = camera.position.distanceTo(spots.burnerFlame);
    if (d > 5.5) { S.v.awayT = (S.v.awayT || 0) + dt; if (S.v.awayT > 4) api.deduct(2, 'Safety', 'Walked away from a lit Bunsen burner', 'Never leave a lit burner unattended. Turn it off at the gas valve before you leave your bench.'); }
    else S.v.awayT = 0;
    flameGroup.children[0].scale.x = 1 + Math.sin(now / 60) * .06;
  }
  if (b.gasOn && !b.lit && b.unlitSince && Date.now() - b.unlitSince > 10000 && !S.finished) api.deduct(3, 'Safety', 'Left gas flowing from an unlit burner', 'Close the bench gas valve immediately if the flame goes out.');
  if (SCRIPT.tick) SCRIPT.tick(S, api, dt, camera.position);
  pickTarget();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
updateHUD();
window.__lab = { S, api, camera, setYaw: (y, p) => { yaw = y; pitch = p ?? pitch; }, openStation, completeTask };
