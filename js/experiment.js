import { chrome, setTAContext, openTA } from './common.js';
import { getExp, GENERAL, EXPS } from './content/index.js';
import { fmt, plain, makeRng, shuffle, store } from './util.js';
import { prepare, runPractice, runExam } from './quiz.js';
import { Scene } from './scene.js';
import { Molecular } from './molecular.js';
import { BUNSEN, GLASSWARE } from './content/general.js';

const params = new URLSearchParams(location.search);
const id = params.get('id') || '1';
const isGen = id === 'gen';
const E = isGen ? GENERAL : getExp(id);
chrome(isGen ? 'gen' : 'e' + id);
setTAContext({ exp: E, step: null });
document.title = `${isGen ? 'Safety & Techniques' : E.code + ': ' + E.title} · CHEM 120L Lab Sim`;
document.documentElement.style.setProperty('--c', E.color || '#4f7db5');

const main = document.getElementById('main');
const tabs = isGen
  ? [['learn', 'Learn'], ['burner', 'Bunsen burner'], ['quiz', 'Quiz']]
  : [['learn', 'Learn'], ['watch', 'Watch the lab'], ['practice', 'Do the lab (3D)'], ['quiz', 'Quiz'], ['test', 'Test']];

main.innerHTML = `<div class="exphead"><div>
  <div class="sticker" style="color:var(--c)">${isGen ? 'All experiments' : E.code}</div>
  <h1>${isGen ? 'Safety, Techniques & Reports' : fmt(E.title)}</h1>
  <p class="lead" style="margin:0">${isGen ? 'Safety rules, glassware accuracy, significant figures, the Bunsen burner and report writing. All of it is fair game on the exam.' : fmt(E.subtitle)}</p></div>
  ${isGen ? '' : `<div style="text-align:right;font-size:14px;color:var(--muted)">Report: ${E.report}</div>`}</div>
  <div class="tabs">${tabs.map(([k, t]) => `<button data-t="${k}">${t}</button>`).join('')}</div>
  <div id="pane"></div>`;
const pane = document.getElementById('pane');
let stopPlayer = null;
function show(t) {
  if (stopPlayer) { stopPlayer(); stopPlayer = null; }
  main.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  history.replaceState(null, '', `?id=${id}&tab=${t}`);
  ({ learn, watch, practice, quiz, test, burner })[t]();
}
main.querySelectorAll('.tabs button').forEach(b => b.onclick = () => show(b.dataset.t));
show(params.get('tab') && tabs.find(t => t[0] === params.get('tab')) ? params.get('tab') : 'learn');

function learn() {
  setTAContext({ step: null });
  const secs = E.read.map((s, i) => ({ ...s, i }));
  pane.innerHTML = `<div class="reader"><nav class="toc">
    ${isGen ? '' : '<a href="#s-focus">On the exam</a><a href="#s-terms">Key terms</a>'}
    ${secs.map(s => `<a href="#s-${s.i}">${fmt(s.h)}</a>`).join('')}</nav>
    <div>
    ${isGen ? '' : `<div class="cab pad section" id="s-focus"><div class="sticker">On the exam</div><ul class="focus">${E.examFocus.map(f => `<li>${fmt(f)}</li>`).join('')}</ul>
      <div style="font-size:14px;color:var(--muted)">Techniques to know: ${E.techniques.join(' · ')}</div></div>`}
    ${secs.map(s => `<div class="cab pad section" id="s-${s.i}"><h3>${fmt(s.h)}</h3><div>${fmt(s.body)}</div></div>`).join('')}
    ${E.terms ? `<div class="cab pad section" id="s-terms"><h3>Key terms</h3><dl class="terms">${E.terms.map(([t, d]) => `<dt>${fmt(t)}</dt><dd>${fmt(d)}</dd>`).join('')}</dl></div>` : ''}
    ${E.affinity ? `<div class="cab pad section"><h3>Relative binding affinity (Dowex 50WX8)</h3>
      <table class="tbl"><tr><th>Ion</th><th>Relative affinity</th><th></th></tr>${E.affinity.slice().sort((a, b) => a[1] - b[1]).map(([ion, v]) => `<tr><td>${fmt('{' + ion + '}')}</td><td style="font-family:var(--mono)">${v}</td><td><div class="progress" style="width:160px"><i style="width:${v / 9 * 100}%;background:var(--c)"></i></div></td></tr>`).join('')}</table>
      <p class="note">Placeholder values: published selectivities for 8% cross-linked sulfonic acid resin. Your exam uses the table on LEARN, which may have different numbers. The rule is the same: a higher value displaces a lower one.</p></div>` : ''}
    ${isGen ? '' : `<div class="qnav"><button class="btn" onclick="document.querySelector('[data-t=watch]').click();scrollTo(0,0)">Watch the lab next →</button></div>`}
    </div></div>`;
}

function watch() {
  pane.innerHTML = `<div class="cab player" style="--c:${E.color}">
    <div class="stage" id="stage"><canvas id="cv-scene"></canvas><canvas id="cv-mol" style="display:none"></canvas>
      <div class="loc sticker dark" id="loc"></div><div class="zoomtag" id="ztag" style="display:none">MOLECULAR VIEW · ×10,000,000</div>
      <div class="cap" id="cap"></div></div>
    <div class="side"><div class="body" id="sbody"></div>
      <div class="controls">
        <button class="btn ghost sm" id="prev">◀</button>
        <button class="btn sm" id="play">❚❚ Pause</button>
        <button class="btn ghost sm" id="next">▶</button>
        <button class="btn blue sm" id="zoom">🔬 Zoom in</button>
        <button class="btn ghost sm" id="why">Why?</button>
        <button class="btn ghost sm" id="ask">Ask TA</button>
        <button class="btn ghost sm" id="voice" title="Read aloud">🔈 Voice off</button>
        <button class="btn ghost sm" id="auto"></button>
      </div></div>
    <div class="timeline" id="tl" style="grid-column:1/-1">${E.steps.map((_, i) => `<button data-i="${i}" title="${plain(E.steps[i].title)}"></button>`).join('')}</div></div>
    <p style="font-size:14px;color:var(--muted);margin-top:10px">Use ▶ for the next step (or turn on auto-advance). "Zoom in" shows the molecules, "Why?" explains the reason for the step. When you have watched it, do it yourself in the 3D lab tutorial.</p>`;
  const cvS = pane.querySelector('#cv-scene'), cvM = pane.querySelector('#cv-mol');
  const scene = new Scene(cvS), mol = new Molecular(cvM);
  let i = 0, playing = true, auto = store('autoAdvance') || false, zoomed = false, t = 0, voice = store('voice') || false, raf, last = performance.now();
  const DUR = 11;
  const resize = () => { scene.resize(); mol.resize(); };
  window.addEventListener('resize', resize);
  const speak = txt => { if (!voice || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(plain(txt)); u.rate = 1.02; speechSynthesis.speak(u); };
  const load = (k, auto = true) => {
    i = Math.max(0, Math.min(E.steps.length - 1, k)); t = 0;
    const s = E.steps[i];
    scene.set(s.scene); mol.set(s.zoom);
    setTAContext({ step: s });
    pane.querySelector('#loc').textContent = s.where || '';
    pane.querySelector('#sbody').innerHTML = `<div class="stepnum">STEP ${i + 1} OF ${E.steps.length}</div><h3>${fmt(s.title)}</h3>
      <p>${fmt(s.do)}</p>
      <div class="box why" id="whybox"><span class="k">Why</span>${fmt(s.why)}</div>
      ${s.record ? `<div class="box rec"><span class="k">Write on your data sheet</span>${fmt(s.record)}</div>` : ''}
      ${s.zoom ? `<div class="box" style="background:linear-gradient(135deg,#1b2a44,#243a5e);color:#dce8f6"><span class="k" style="color:#a9cdf2">Molecular view</span>${fmt(s.zoom.caption)}</div>` : ''}`;
    pane.querySelectorAll('#tl button').forEach((b, j) => { b.className = j < i ? 'done' : j === i ? 'cur' : ''; });
    updateCap();
    if (auto) speak(s.title + '. ' + s.do + (zoomed && s.zoom ? ' ' + s.zoom.caption : ''));
  };
  const updateCap = () => { const s = E.steps[i]; pane.querySelector('#cap').innerHTML = zoomed && s.zoom ? fmt(s.zoom.caption) : fmt(s.do); };
  const setZoom = z => {
    zoomed = z; cvS.style.display = z ? 'none' : ''; cvM.style.display = z ? '' : 'none';
    pane.querySelector('#stage').classList.toggle('molecular', z); pane.querySelector('#ztag').style.display = z ? '' : 'none';
    pane.querySelector('#zoom').textContent = z ? '🧪 Bench view' : '🔬 Zoom in';
    if (z) { mol.resize(); mol.set(E.steps[i].zoom); } else scene.resize();
    updateCap();
  };
  const setPlay = pl => { playing = pl; pane.querySelector('#play').textContent = pl ? '❚❚ Pause' : '▶ Play'; if (!pl && window.speechSynthesis) speechSynthesis.pause(); else if (window.speechSynthesis) speechSynthesis.resume(); };
  pane.querySelector('#prev').onclick = () => load(i - 1);
  pane.querySelector('#next').onclick = () => load(i + 1);
  pane.querySelector('#play').onclick = () => setPlay(!playing);
  pane.querySelector('#zoom').onclick = () => setZoom(!zoomed);
  pane.querySelector('#why').onclick = () => { setPlay(false); const w = pane.querySelector('#whybox'); w.scrollIntoView({ block: 'nearest' }); w.animate([{ background: '#cfe1f5' }, { background: '#eef4fb' }], 900); voice && speak(E.steps[i].why); };
  pane.querySelector('#ask').onclick = () => { setPlay(false); openTA(''); };
  const vb = pane.querySelector('#voice'); const vlabel = () => vb.textContent = voice ? '🔊 Voice on' : '🔈 Voice off'; vlabel();
  vb.onclick = () => { voice = !voice; store('voice', voice); vlabel(); if (!voice && window.speechSynthesis) speechSynthesis.cancel(); else speak(E.steps[i].do); };
  const ab = pane.querySelector('#auto'); const alabel = () => ab.textContent = auto ? '⏭ Auto-advance on' : '⏸ Auto-advance off'; alabel(); ab.onclick = () => { auto = !auto; store('autoAdvance', auto); alabel(); };
  pane.querySelectorAll('#tl button').forEach(b => b.onclick = () => load(+b.dataset.i));
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (playing) { t += dt / DUR; if (t >= 1 && !auto) t = 1; if (auto && t >= 1 && i < E.steps.length - 1) { const speakingNow = voice && window.speechSynthesis && speechSynthesis.speaking; if (!speakingNow) load(i + 1); else t = 1; } }
    const prog = Math.min(1, t * 1.15);
    if (zoomed) mol.draw(prog, dt); else scene.draw(prog, dt);
    raf = requestAnimationFrame(loop);
  };
  load(0, false); resize(); raf = requestAnimationFrame(loop);
  stopPlayer = () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.speechSynthesis && speechSynthesis.cancel(); };
}

function practice() {
  setTAContext({ step: null });
  pane.innerHTML = `<div class="grid g3">
    <div class="cab pad"><span class="pill">Start here</span><h3 style="margin-top:8px">Tutorial</h3>
      <p>A purple marker shows where to go, each step tells you what to do and why, and wrong choices are explained instead of marked. You type your measurements as you take them.</p>
      <a class="btn" href="lab.html?exp=${E.id}&ta=tutor">Start the tutorial</a></div>
    <div class="cab pad"><span class="pill">Then</span><h3 style="margin-top:8px">Practice on your own</h3>
      <p>No markers, no hints. Use your procedure summary (M) like on the real day. The TA marks your technique, safety, data sheet and final result at the end.</p>
      <a class="btn blue" href="lab.html?exp=${E.id}&ta=end">Practice run</a></div>
    <div class="cab pad"><span class="pill">Last</span><h3 style="margin-top:8px">TA watching</h3>
      <p>Marks come off the moment something goes wrong: acid outside the hood, burner left on, reading at an angle, a value you didn't write down.</p>
      <a class="btn red" href="lab.html?exp=${E.id}&ta=live">Run it with the TA</a></div></div>
    <div class="cab pad" style="margin-top:18px"><h3>How to move</h3>
    <table class="tbl"><tr><td><b>W A S D</b> or arrow keys</td><td>Walk (arrow keys left/right turn)</td></tr>
    <tr><td><b>Drag</b> with the mouse</td><td>Look around. Press <b>L</b> for mouse-look without dragging, <b>Esc</b> to leave it.</td></tr>
    <tr><td><b>E</b> or click</td><td>Use whatever is in the middle of the screen (cabinets, storeroom window, bottles, balance, your bench)</td></tr>
    <tr><td><b>1-9</b>, <b>G</b>, <b>Q</b></td><td>Hold a piece of equipment, put it down on a bench, empty your hand</td></tr>
    <tr><td><b>Tab</b> / <b>M</b></td><td>Data sheet / procedure summary</td></tr></table>
    <p style="font-size:14px;color:var(--muted);margin:0">Needs a laptop or desktop. It won't work well on a phone.</p></div>`;
}

function quiz() {
  setTAContext({ step: null });
  const rng = makeRng();
  const bank = (E.quiz || []).map(q => prepare(q, rng));
  const bank2 = bank.map(q => ({ ...q, expId: E.id, src: E.code }));
  const gen = (E.gens || []).map(g => ({ ...g(rng), regen: () => g(rng), expId: E.id, src: E.code }));
  const qs = shuffle([...shuffle(bank2, rng).slice(0, 8), ...shuffle(gen, rng).slice(0, 2)], rng);
  runPractice(pane, qs, { key: `quiz:${id}`, title: 'Quiz', onDone: () => quiz() });
}

function test() {
  setTAContext({ step: null });
  const rng = makeRng();
  const pool = [...(E.quiz || []), ...(E.test || [])].map(q => ({ ...prepare(q, rng), src: E.code, expId: E.id }));
  const gen = [];
  (E.gens || []).forEach(g => { gen.push({ ...g(rng), src: E.code, expId: E.id }); gen.push({ ...g(rng), src: E.code, expId: E.id }); });
  const qs = shuffle([...shuffle(pool, rng).slice(0, 14), ...shuffle(gen, rng).slice(0, 6)], rng);
  pane.innerHTML = '';
  const intro = document.createElement('div');
  intro.innerHTML = `<p class="lead">20 questions in exam format: no feedback until you submit. About 2.4 minutes per question, same pace as the real exam (50 questions in 2 hours). Calculation questions use new numbers every time.</p>`;
  pane.append(intro);
  const box = document.createElement('div'); pane.append(box);
  runExam(box, qs, { key: `test:${id}`, title: E.code + ' test', minutes: 48, onDone: () => test() });
}

function burner() {
  pane.innerHTML = `<div class="grid g2"><div class="cab pad"><h3>Parts</h3><dl class="terms">${BUNSEN.parts.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>
    <div class="cab pad"><h3>Lighting and adjusting</h3><ol>${BUNSEN.steps.map(s => `<li>${s}</li>`).join('')}</ol>
    <h3>Reading the flame</h3><table class="tbl">${BUNSEN.flames.map(([a, b]) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join('')}</table>
    <p class="note">${BUNSEN.note}</p>
    <a class="btn red" href="lab.html?mode=burner&ta=live">Practice the burner in 3D with a TA</a></div></div>`;
}
