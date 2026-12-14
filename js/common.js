import { EXPS, GENERAL } from './content/index.js';
import { fmt, plain, el } from './util.js';

export function chrome(active) {
  const links = [
    ['index.html', 'Home', 'home'],
    ...EXPS.map(e => [`experiment.html?id=${e.id}`, e.code, 'e' + e.id]),
    ['lab.html?mode=open', 'Open Lab', 'open'],
    ['experiment.html?id=gen', 'Safety & Techniques', 'gen'],
    ['exam.html', 'Exam Practice', 'exam'],
  ];
  const top = el('header', { class: 'topbar' }, `<div class="in">
    <a class="brand" href="index.html"><span class="mark">CHEM 120L</span><span class="tag">LAB SIM</span></a>
    <nav class="nav">${links.map(([h, t, k]) => `<a href="${h}" class="${k === active ? 'on' : ''}">${t}</a>`).join('')}</nav></div>`);
  document.body.prepend(top);
  const foot = el('footer', { class: 'foot' }, `Built for University of Waterloo CHEM 120L students. Content follows the CHEM 120L lab manual (Experiments 1-5, Appendices A-C). Not an official course resource: when this site and your manual or TA disagree, your manual and TA win.`);
  document.body.append(foot);
  initTA();
}

// ---------- Ask the TA ----------
let taContext = { exp: null, step: null, extra: '' };
export function setTAContext(ctx) { taContext = { ...taContext, ...ctx }; renderTA(); }

function allFaq() {
  const out = [];
  const exps = taContext.exp && taContext.exp.id !== 'gen' ? [taContext.exp] : EXPS;
  exps.forEach(e => {
    (e.faq || []).forEach(([q, a]) => out.push({ q, a, src: e.code }));
    (e.steps || []).forEach(s => out.push({ q: `Why: ${s.title}?`, a: s.why, src: e.code }));
    (e.terms || []).forEach(([t, d]) => out.push({ q: `What is "${plain(t)}"?`, a: d, src: e.code }));
  });
  (GENERAL.faq || []).forEach(([q, a]) => out.push({ q, a, src: 'General' }));
  return out;
}

function score(item, words) {
  const hay = (item.q + ' ' + item.a).toLowerCase();
  let s = 0;
  words.forEach(w => { if (w.length > 2 && hay.includes(w)) s += item.q.toLowerCase().includes(w) ? 3 : 1; });
  return s;
}

let panel, fab;
function initTA() {
  fab = el('button', { class: 'ta-fab', onclick: () => { panel.classList.toggle('open'); renderTA(); } }, '<span class="dot"></span>Ask the TA');
  panel = el('div', { class: 'ta-panel cab' });
  document.body.append(fab, panel);
}

export function openTA(question = '') {
  panel.classList.add('open');
  renderTA(question);
}

function renderTA(prefill) {
  if (!panel) return;
  const prev = panel.querySelector('#taq');
  const qv = prefill != null ? prefill : (prev ? prev.value : '');
  const ctxLine = taContext.step ? `${taContext.exp.code} · ${taContext.step.title}` : taContext.exp ? (taContext.exp.code || taContext.exp.title) : 'All experiments';
  panel.innerHTML = `<header><b>Ask the TA</b><button aria-label="close">×</button></header>
    <div class="tabody">
      <div class="ctx">Context: ${fmt(ctxLine)}</div>
      <input id="taq" placeholder="Type your question, e.g. why add water quickly?" value="${qv.replace(/"/g, '&quot;')}">
      <div id="taans" style="margin-top:10px"></div>
      <div style="margin-top:14px;border-top:1px solid var(--cabinet-edge);padding-top:12px">
        <div style="font-size:13px;color:var(--muted);margin-bottom:8px">Still confused? Send your question, with this step's context, to an AI TA in Claude.</div>
        <button class="btn blue sm" id="taai">Ask the AI TA ↗</button>
        <button class="btn ghost sm" id="tacopy">Copy question</button>
      </div>
    </div>`;
  panel.querySelector('header button').onclick = () => panel.classList.remove('open');
  const inp = panel.querySelector('#taq');
  const ans = panel.querySelector('#taans');
  const show = () => {
    const words = inp.value.toLowerCase().split(/\W+/).filter(Boolean);
    let items = allFaq();
    if (words.length) items = items.map(i => ({ ...i, s: score(i, words) })).filter(i => i.s > 0).sort((a, b) => b.s - a.s);
    else if (taContext.step) items = [{ q: `Why: ${taContext.step.title}?`, a: taContext.step.why, src: taContext.exp.code }, ...items.filter(i => i.src === taContext.exp.code && !i.q.startsWith('Why:') && !i.q.startsWith('What is'))];
    else items = items.filter(i => !i.q.startsWith('Why:') && !i.q.startsWith('What is'));
    items = items.slice(0, 7);
    ans.innerHTML = items.length ? items.map((i, k) => `<details class="faq" ${k === 0 && words.length ? 'open' : ''}><summary>${fmt(i.q)}</summary><p>${fmt(i.a)}</p></details>`).join('')
      : '<p style="color:var(--muted)">No set answer matches. Try the AI TA below.</p>';
  };
  inp.oninput = show;
  show();
  const prompt = () => {
    const s = taContext.step;
    return `You are a friendly, precise TA for University of Waterloo CHEM 120L (first-year chemistry lab). Explain from first principles with a plain analogy first, then the chemistry. Keep it short.\n\n` +
      (taContext.exp ? `Experiment: ${taContext.exp.code} ${plain(taContext.exp.title || '')}\n` : '') +
      (s ? `Step: ${s.title}\nWhat the student does: ${plain(s.do)}\nWhy (from the course): ${plain(s.why)}\n` : '') +
      (taContext.extra ? `Extra context: ${plain(taContext.extra)}\n` : '') +
      `\nStudent question: ${inp.value || '(explain this step more simply)'}`;
  };
  panel.querySelector('#taai').onclick = () => window.open('https://claude.ai/new?q=' + encodeURIComponent(prompt()), '_blank');
  panel.querySelector('#tacopy').onclick = e => { navigator.clipboard?.writeText(prompt()); e.target.textContent = 'Copied'; };
}
