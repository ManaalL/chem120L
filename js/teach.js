// "I don't know" walkthrough: turns any question into a short step-by-step lesson.
import { fmt, plain } from './util.js';
import { EXPS, GENERAL } from './content/index.js';

const L = 'ABCDE';
const words = s => plain(s).toLowerCase().match(/[a-z][a-z0-9₀-₉⁺⁻]{3,}/g) || [];
const STOP = new Set(['which', 'what', 'when', 'with', 'from', 'that', 'this', 'there', 'their', 'would', 'will', 'into', 'your', 'have', 'does', 'more', 'than', 'each', 'statement', 'choose', 'correct', 'incorrect', 'about', 'experiment', 'following', 'because', 'after', 'before']);

function expFor(q) {
  if (q.expId) return q.expId === 'gen' ? GENERAL : EXPS.find(e => e.id == q.expId);
  return EXPS.find(e => e.code === q.src) || GENERAL;
}

function bestSection(q, exp) {
  const qw = new Set(words(q.q + ' ' + (q.explain || '')).filter(w => !STOP.has(w)));
  let best = null, bs = 0;
  (exp.read || []).forEach((s, i) => { const sw = words(s.h + ' ' + s.body); let sc = 0; sw.forEach(w => { if (qw.has(w)) sc++; }); sc = sc / Math.sqrt(sw.length + 20); if (sc > bs) { bs = sc; best = { i, h: s.h }; } });
  return best;
}

function bestTerm(q, exp) {
  const qw = new Set(words(q.q + ' ' + q.options[q.answer] + ' ' + (q.explain || '')).filter(w => !STOP.has(w)));
  let best = null, bs = 0;
  (exp.terms || []).forEach(([t, d]) => { const tw = words(t); const sc = tw.filter(w => qw.has(w)).length * 3 + words(d).filter(w => qw.has(w)).length * .3; if (sc > bs) { bs = sc; best = [t, d]; } });
  return bs >= 3 ? best : null;
}

function splitSentences(text) {
  return plain(text).split(/(?<=\.)\s+(?=[A-Z(0-9n])/).map(s => s.trim()).filter(Boolean);
}

export function teachSteps(q) {
  if (q.teach) return q.teach;
  const exp = expFor(q);
  const steps = [];
  if (q.type === 'odd') {
    const wantIncorrect = /INCORRECT/.test(q.q);
    steps.push(`This is the exam's odd-one-out format. Four statements are ${wantIncorrect ? 'true' : 'false'} and one is ${wantIncorrect ? 'false' : 'true'}. Mark each one T or F in your head, then pick the one that doesn't match.`);
    q.options.forEach((o, k) => {
      const odd = k === q.answer;
      const tf = odd ? (wantIncorrect ? 'False' : 'True') : (wantIncorrect ? 'True' : 'False');
      steps.push(`<b>${L[k]}.</b> ${fmt(o)} <span class="tf ${tf === 'True' ? 't' : 'f'}">${tf}</span>${odd ? `<div class="sub">${fmt(q.explain || '')}</div>` : ''}`);
    });
    steps.push(`Only <b>${L[q.answer]}</b> is ${wantIncorrect ? 'false' : 'true'}, so the answer is <b>${L[q.answer]}</b>.`);
  } else if (q.calc) {
    steps.push(`Before touching the calculator: what does the question give you, and what does it want? Write the units you need at the end, then build a chain where the units cancel (unit analysis, one or two lines).`);
    splitSentences(q.explain || '').forEach(s => steps.push(fmt(s)));
    steps.push(`Answer: <b>${L[q.answer]}. ${fmt(q.options[q.answer])}</b>. Watch the significant figures: they follow your least precise measurement.`);
  } else {
    const term = bestTerm(q, exp);
    steps.push(term ? `Start from the key idea. <b>${fmt(term[0])}:</b> ${fmt(term[1])}` : `Start by saying, in your own words, what the question is really asking. Cover the options and try to answer before you look.`);
    const wrong = q.options.map((_, k) => k).filter(k => k !== q.answer);
    const elim = wrong.slice(0, 2);
    steps.push(`Rule out what clashes with that idea:<ul class="elim">${elim.map(k => `<li><s>${L[k]}. ${fmt(q.options[k])}</s></li>`).join('')}</ul>`);
    steps.push(`Answer: <b>${L[q.answer]}. ${fmt(q.options[q.answer])}</b><div class="sub">${fmt(q.explain || '')}</div>`);
  }
  const sec = bestSection(q, exp);
  if (sec) steps.push(`To lock it in, reread <a href="experiment.html?id=${exp.id}&tab=learn#s-${sec.i}" target="_blank">${fmt(sec.h)}</a> in ${exp.code || 'Techniques'}.`);
  return steps;
}

// Render the walkthrough into a container. onDone() fires when the student finishes it.
export function teach(container, q, { onDone, doneLabel = 'Got it' } = {}) {
  const steps = teachSteps(q);
  let n = 1;
  const draw = () => {
    container.innerHTML = `<div class="teach">
      <div class="teach-head"><span class="sticker">Step by step</span><span class="dots">${steps.map((_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</span></div>
      <ol class="tsteps">${steps.slice(0, n).map((s, k) => `<li class="${k === n - 1 ? 'new' : ''}">${s}</li>`).join('')}</ol>
      <div class="qnav">${n < steps.length ? `<button class="btn" data-a="next">Next step</button><button class="btn ghost" data-a="all">Show all</button>` : `<button class="btn" data-a="done">${doneLabel}</button>`}
      <button class="btn ghost" data-a="ai">Still lost: ask the AI TA ↗</button></div></div>`;
    container.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'next') { n++; draw(); }
      else if (a === 'all') { n = steps.length; draw(); }
      else if (a === 'done') onDone && onDone();
      else if (a === 'ai') window.open('https://claude.ai/new?q=' + encodeURIComponent(`You are a patient TA for University of Waterloo CHEM 120L. I didn't know how to answer this multiple-choice question. Teach me step by step from first principles, with a plain analogy first, and then give me one similar practice question to try.\n\nQuestion: ${plain(q.q)}\nOptions:\n${q.options.map((o, k) => `${L[k]}. ${plain(o)}`).join('\n')}\nCorrect answer: ${L[q.answer]}\nCourse explanation: ${plain(q.explain || '')}`), '_blank');
    });
    const last = container.querySelector('li.new'); last && last.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  draw();
}
