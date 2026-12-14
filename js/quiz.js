import { fmt, store, shuffle } from './util.js';
import { teach } from './teach.js';

const L = 'ABCDE';

// Shuffle options unless the question is an odd-one-out (keep A-E order like the exam)
export function prepare(q, rng = Math.random) {
  if (q.type === 'odd' || q.calc) return { ...q };
  const idx = shuffle(q.options.map((_, i) => i), rng);
  return { ...q, options: idx.map(i => q.options[i]), answer: idx.indexOf(q.answer) };
}

// Practice mode: one at a time, instant feedback
export function runPractice(root, questions, { key, title, onDone } = {}) {
  let i = 0, right = 0;
  const answered = [];
  const draw = () => {
    if (i >= questions.length) return finish();
    const q = questions[i];
    root.innerHTML = `<div class="qwrap">
      <div class="qhead"><span>${title || ''} · Question ${i + 1} of ${questions.length}</span><span>${right} correct</span></div>
      ${q.type === 'odd' ? '<div class="sticker blue" style="margin-bottom:6px">Odd one out</div>' : ''}
      <div class="question">${fmt(q.q)}</div>
      <div class="opts">${q.options.map((o, k) => `<button class="opt" data-k="${k}"><span class="l">${L[k]}</span><span>${fmt(o)}</span></button>`).join('')}</div>
      <div class="qnav idk-row"><button class="btn ghost sm" id="idk">I don't know: walk me through it</button></div>
      <div class="fb"></div></div>`;
    if (q.retry) root.querySelector('.question').insertAdjacentHTML('beforebegin', '<div class="pill" style="margin-bottom:8px">Your turn: same idea as one you walked through</div>');
    root.querySelector('#idk').onclick = () => {
      if (answered[i] != null) return;
      answered[i] = -1;
      root.querySelector('.idk-row').remove();
      root.querySelectorAll('.opt').forEach(x => { x.disabled = true; x.style.opacity = .7; });
      const nextLabel = i + 1 < questions.length ? 'Got it, next question' : 'See results';
      // bring a fresh version back a few questions later
      if (!q.retry) { const again = q.regen ? { ...q.regen(), regen: q.regen } : { ...q }; again.retry = true; again.src = q.src; again.expId = q.expId; questions.splice(Math.min(questions.length, i + 3), 0, again); }
      teach(root.querySelector('.fb'), q, { doneLabel: nextLabel, onDone: () => { i++; draw(); } });
      root.querySelector('.qhead span').textContent = `${title || ''} · Question ${i + 1} of ${questions.length}`;
    };
    root.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      if (root.querySelector('.idk-row')) root.querySelector('.idk-row').remove();
      if (answered[i] != null) return;
      const k = +b.dataset.k; answered[i] = k;
      const ok = k === q.answer; if (ok) right++;
      root.querySelectorAll('.opt').forEach(x => {
        const kk = +x.dataset.k;
        if (kk === q.answer) x.classList.add('right'); else if (kk === k) x.classList.add('wrong');
      });
      root.querySelector('.fb').innerHTML = `<div class="explain"><b class="${ok ? 'ok' : 'no'}">${ok ? 'Correct.' : 'Not quite. Answer: ' + L[q.answer] + '.'}</b> ${fmt(q.explain || '')}</div>
        <div class="qnav"><button class="btn" id="nx">${i + 1 < questions.length ? 'Next question' : 'See results'}</button>${ok ? '' : '<button class="btn ghost" id="wt">Walk me through it</button>'}</div><div class="wt"></div>`;
      root.querySelector('#nx').onclick = () => { i++; draw(); };
      const wt = root.querySelector('#wt'); if (wt) wt.onclick = () => { wt.remove(); teach(root.querySelector('.wt'), q, { doneLabel: i + 1 < questions.length ? 'Next question' : 'See results', onDone: () => { i++; draw(); } }); };
      root.querySelector('.qhead span:last-child').textContent = `${right} correct`;
    });
  };
  const finish = () => {
    const pct = Math.round(right / questions.length * 100);
    const idk = answered.filter(a => a === -1).length;
    if (key) { const best = store(key) || 0; if (pct > best) store(key, pct); }
    root.innerHTML = `<div class="qwrap"><div class="sticker">Result</div><div class="score">${right} / ${questions.length}</div>
      ${idk ? `<p>You walked through ${idk} question${idk > 1 ? 's' : ''} step by step.</p>` : ''}<p class="lead">${pct >= 85 ? 'Solid. Try the test next.' : pct >= 60 ? 'Getting there. Reread the sections you missed, then retry.' : 'Go back to the Learn and Watch tabs for this one, then retry.'}</p>
      <div class="qnav"><button class="btn" id="again">New set of questions</button></div></div>`;
    root.querySelector('#again').onclick = () => onDone && onDone('again');
  };
  draw();
}

// Exam mode: navigate freely, flag, timer, submit, review
export function runExam(root, questions, { key, title, minutes, onDone } = {}) {
  const ans = new Array(questions.length).fill(null);
  const flags = new Set();
  let i = 0, t0 = Date.now(), timerId;
  const left = () => Math.max(0, minutes * 60 - Math.floor((Date.now() - t0) / 1000));
  const draw = () => {
    const q = questions[i];
    root.innerHTML = `<div class="qwrap" style="max-width:880px">
      <div class="qhead"><span>${title || 'Exam'} · ${ans.filter(a => a != null).length} of ${questions.length} answered</span>
      ${minutes ? `<span class="timer" id="tm"></span>` : ''}</div>
      <div class="qgrid">${questions.map((_, k) => `<button class="${ans[k] === -1 ? 'flag' : ans[k] != null ? 'ans' : ''} ${k === i ? 'cur' : ''} ${flags.has(k) ? 'flag' : ''}" data-k="${k}">${k + 1}</button>`).join('')}</div>
      <div class="cab pad">
      ${q.type === 'odd' ? '<div class="sticker blue" style="margin-bottom:6px">Odd one out</div>' : ''}
      <div class="question">${i + 1}. ${fmt(q.q)}</div>
      <div class="opts">${q.options.map((o, k) => `<button class="opt ${ans[i] === k ? 'sel' : ''}" data-o="${k}"><span class="l">${L[k]}</span><span>${fmt(o)}</span></button>`).join('')}</div>
      <div class="qnav"><button class="btn ghost" id="prev" ${i === 0 ? 'disabled' : ''}>Previous</button>
      <button class="btn ghost" id="flag">${flags.has(i) ? 'Unflag' : 'Flag'}</button>
      <button class="btn ghost" id="idk">I don't know</button>
      <button class="btn" id="next">${i + 1 < questions.length ? 'Next' : 'Review & submit'}</button>
      <button class="btn red" id="sub" style="margin-left:auto">Submit exam</button></div></div></div>`;
    root.querySelectorAll('.qgrid button').forEach(b => b.onclick = () => { i = +b.dataset.k; draw(); });
    root.querySelectorAll('.opt').forEach(b => b.onclick = () => { ans[i] = +b.dataset.o; draw(); });
    root.querySelector('#prev').onclick = () => { i--; draw(); };
    root.querySelector('#next').onclick = () => { if (i + 1 < questions.length) { i++; draw(); } else submit(); };
    root.querySelector('#flag').onclick = () => { flags.has(i) ? flags.delete(i) : flags.add(i); draw(); };
    root.querySelector('#idk').onclick = () => { ans[i] = -1; if (i + 1 < questions.length) i++; draw(); };
    root.querySelector('#sub').onclick = () => { const un = ans.filter(a => a == null).length; if (!un || confirm(`${un} unanswered. Submit anyway?`)) submit(); };
    tick();
  };
  const tick = () => {
    const tm = root.querySelector('#tm'); if (!tm) return;
    const s = left(); tm.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} left`;
    if (s <= 0) submit();
  };
  if (minutes) timerId = setInterval(tick, 1000);
  const submit = () => {
    clearInterval(timerId);
    const right = questions.filter((q, k) => ans[k] === q.answer).length;
    const pct = Math.round(right / questions.length * 100);
    if (key) { const hist = store(key + ':hist') || []; hist.push({ pct, at: Date.now() }); store(key + ':hist', hist.slice(-20)); const best = store(key) || 0; if (pct > best) store(key, pct); }
    const byTag = {};
    questions.forEach((q, k) => { const t = q.src || 'General'; byTag[t] = byTag[t] || [0, 0]; byTag[t][1]++; if (ans[k] === q.answer) byTag[t][0]++; });
    root.innerHTML = `<div class="qwrap" style="max-width:880px"><div class="sticker">Result</div>
      <div class="score">${right} / ${questions.length} <span style="font-size:22px;color:var(--muted)">(${pct}%)</span></div>
      <table class="tbl" style="max-width:420px">${Object.entries(byTag).map(([t, [a, b]]) => `<tr><td>${t}</td><td style="font-family:var(--mono)">${a}/${b}</td><td><div class="progress" style="width:120px"><i style="width:${a / b * 100}%"></i></div></td></tr>`).join('')}</table>
      <div class="qnav"><button class="btn" id="again">New exam</button><button class="btn ghost" id="onlymiss">Show only missed</button></div>
      <div id="rev">${questions.map((q, k) => `<div class="review-item ${ans[k] === q.answer ? 'hit' : 'miss'}"><div class="rq"><b>${k + 1}.</b> ${fmt(q.q)} <span class="pill">${q.src || ''}</span></div>
        <div style="font-size:14px;margin-top:4px">Your answer: <b>${ans[k] == null ? '—' : ans[k] === -1 ? "I don't know" : L[ans[k]] + '. ' + fmt(q.options[ans[k]])}</b>${ans[k] !== q.answer ? `<br>Correct: <b>${L[q.answer]}. ${fmt(q.options[q.answer])}</b>` : ''}</div>
        <div class="explain">${fmt(q.explain || '')}</div>${ans[k] !== q.answer ? `<button class="btn ghost sm wtb" data-k="${k}" style="margin-top:8px">Walk me through it</button><div class="wt"></div>` : ''}</div>`).join('')}</div></div>`;
    root.querySelectorAll('.wtb').forEach(b => b.onclick = () => { const box = b.nextElementSibling; b.remove(); teach(box, questions[+b.dataset.k], { doneLabel: 'Done', onDone: () => { box.innerHTML = ''; } }); });
    root.querySelector('#again').onclick = () => onDone && onDone('again');
    root.querySelector('#onlymiss').onclick = () => root.querySelectorAll('.review-item.hit').forEach(x => x.style.display = 'none');
    window.scrollTo(0, 0);
  };
  draw();
}
