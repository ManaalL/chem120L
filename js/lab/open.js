// Open lab: a free bench. Add any reagent from the course to your beaker, heat it, cool it,
// and see what actually happens, with a molecular view of the reaction.
import { Scene } from '../scene.js';
import { Molecular } from '../molecular.js';
import { EXPS } from '../content/index.js';
import { fmt } from '../util.js';

const z = (e, s) => EXPS[e - 1].steps[s].zoom;

const REAGENTS = {
  reagents: [
    ['water', 'DI water (25 mL)'], ['cu', 'Copper wire (~1 g)'], ['zn', 'Zinc granules (~2 g)'], ['naoh6', 'NaOH 6.0 M (25 mL)'], ['naoh01', 'NaOH 0.10 M (10 mL)'],
    ['phph', 'Phenolphthalein (2 drops)'], ['ox', 'Oxalic acid dihydrate (~0.3 g)'], ['cuso4', 'CuSO₄ solution 0.1 M (10 mL)'], ['pap', 'p-Aminophenol (~3 g)'],
    ['nacl', 'NaCl solution (flame test)'], ['licl', 'LiCl solution (flame test)'], ['srcl', 'SrCl₂ solution (flame test)'], ['kcl', 'KCl solution (flame test)'], ['cucl', 'CuCl₂ solution (flame test)'],
  ],
  'hood-acid': [['hno3', 'HNO₃ 15.8 M (10 mL)'], ['h2so4', 'H₂SO₄ 3 M (20 mL)'], ['hcl', 'HCl 6 M (10 mL)'], ['ac2o', 'Acetic anhydride (4.0 mL)']],
};
const FLAMES = { nacl: ['sodium', 'intense yellow-orange', 'rgba(255,190,40,.9)'], licl: ['lithium', 'crimson red', 'rgba(230,40,70,.85)'], srcl: ['strontium', 'red', 'rgba(240,60,50,.85)'], kcl: ['potassium', 'pale lilac', 'rgba(190,140,255,.75)'], cucl: ['copper', 'green to blue-green', 'rgba(60,220,150,.85)'] };

function fresh() { return { H: 0, OH: 0, Cu: 0, Cu2: 0, CuOH2: 0, CuO: 0, Zn: 0, Zn2: 0, nitrate: false, phph: false, ox: 0, pAP: 0, Ac2O: 0, APAP: 0, cryst: 0, vol: 0, hot: false, cold: false, log: [] }; }

function color(b) {
  if (b.phph && b.OH > .0005) return '#f28fbf';
  if (b.Cu2 > .002) return '#3c9bd1';
  if (b.APAP > 0 || b.pAP > 0) return '#f1ece2';
  return '#e6f0f6';
}

export function react(b, inHood) {
  const out = []; let zoom = null, gas = null, bubbles = false;
  // acid-base neutralization first
  if (b.H > 0 && b.OH > 0) { const n = Math.min(b.H, b.OH); b.H -= n; b.OH -= n; if (n > .01) out.push('Neutralization: H⁺ + OH⁻ → H₂O. The beaker gets warm.'); }
  if (b.Cu > 0 && b.nitrate && b.H > .02) { const n = Math.min(b.Cu, b.H / 4); b.Cu -= n; b.Cu2 += n; b.H -= 4 * n; gas = '#b4532a'; zoom = z(1, 1); out.push(inHood ? 'Copper dissolves in concentrated nitric acid. Brown NO₂ pours off and the solution turns blue.' : '⚠ Copper dissolves and brown, toxic NO₂ pours out at your open bench. In the real lab this reaction must be in the fume hood.'); }
  else if (b.Cu > 0 && b.H > 0 && !b.nitrate && b.Cu2 === 0 && !b.log.includes('noCu')) { b.log.push('noCu'); out.push('No reaction. Copper sits in the acid unchanged: it is below hydrogen in the activity series, so H⁺ can not oxidize it. Only an oxidizing acid like HNO₃ dissolves copper.'); }
  if (b.Zn > 0 && b.Cu2 > 0) { const n = Math.min(b.Zn, b.Cu2); b.Zn -= n; b.Cu2 -= n; b.Cu += n; b.Zn2 += n; zoom = z(1, 9); out.push('Zinc gives its electrons to Cu²⁺: red-brown copper forms and the blue fades.'); }
  if (b.Zn > 0 && b.H > .001) { const n = Math.min(b.Zn, b.H / 2); b.Zn -= n; b.H -= 2 * n; b.Zn2 += n; bubbles = true; zoom = zoom || z(1, 10); out.push('Zinc fizzes in the acid: Zn + 2H⁺ → Zn²⁺ + H₂(g). Use a snorkel for the acid mist.'); }
  if (b.Cu2 > 0 && b.OH > 0) { const n = Math.min(b.Cu2, b.OH / 2); b.Cu2 -= n; b.OH -= 2 * n; b.CuOH2 += n; zoom = z(1, 4); out.push('A pale blue, jelly-like precipitate forms: Cu²⁺ + 2OH⁻ → Cu(OH)₂(s).'); }
  if (b.CuOH2 > 0 && b.hot) { b.CuO += b.CuOH2; b.CuOH2 = 0; zoom = z(1, 5); out.push('On heating, blue Cu(OH)₂ turns into black CuO and water.'); }
  if (b.CuO > 0 && b.H > .002) { const n = Math.min(b.CuO, b.H / 2); b.CuO -= n; b.H -= 2 * n; b.Cu2 += n; zoom = z(1, 7); out.push('Black CuO dissolves in the acid to give blue Cu²⁺(aq).'); }
  if (b.ox > 0 && b.OH > 0) { const n = Math.min(b.ox, b.OH / 2); b.ox -= n; b.OH -= 2 * n; zoom = z(2, 5); out.push('Oxalic acid is neutralized by OH⁻ (2 mol OH⁻ per mol acid).'); }
  if (b.pAP > 0 && b.Ac2O > 0 && b.hot) { const n = Math.min(b.pAP, b.Ac2O); b.pAP -= n; b.Ac2O -= n; b.APAP += n; zoom = z(4, 2); out.push('Acetylation: the amine on p-aminophenol becomes an amide. You now have acetaminophen and acetic acid in solution.'); }
  else if (b.pAP > 0 && b.Ac2O > 0 && !b.hot && !b.log.includes('slow')) { b.log.push('slow'); out.push('At room temperature the reaction is slow. Warm it in a 65-75 °C water bath.'); }
  if (b.APAP > 0 && b.cold) { b.cryst = b.APAP * .8; zoom = z(4, 3); out.push('In the ice bath, acetaminophen crystals come out of solution.'); }
  if (b.phph && b.OH > .0005) out.push('The solution is pink: excess OH⁻ deprotonated the phenolphthalein.');
  b.color = color(b);
  return { out, zoom, gas, bubbles };
}

function spec(b, extra = {}) {
  const solidAmt = Math.min(.8, (b.Cu + b.CuO + b.CuOH2 + b.Zn) * 25 + b.cryst * 15 + b.pAP * 10);
  let kind = 'powder', col = '#d8cdb8';
  if (b.CuOH2 > 0) { kind = 'ppt'; col = '#6fb6dd'; } else if (b.CuO > 0) { col = '#1d1d1d'; } else if (b.Cu > 0) { kind = b.Cu < .01 ? 'chunks' : 'wire'; col = '#b2602f'; } else if (b.Zn > 0) { kind = 'chunks'; col = '#9aa1a8'; } else if (b.cryst > 0) { kind = 'crystals'; col = '#fbfaf6'; }
  return { vessel: 'beaker', liquid: b.vol > 0 ? { color: b.color || '#e6f0f6', level: Math.min(.8, b.vol / 90) } : null, solid: solidAmt > .02 ? { kind, color: col, amount: Math.max(.15, solidAmt) } : null, ...extra };
}

export const OPEN = {
  title: 'Open lab', free: true, sheet: [], tasks: [],
  blurb: 'Every reagent from the course is on the dispensing bench and in the dispensing hood. Add anything to your beaker at your bench, heat it with the burner, cool it on ice, and zoom in to see the molecules. Reactions that make toxic gas warn you if you are not in a fume hood.',
  intro: 'Concentrated acids are in the dispensing hood (east wall); everything else is on the dispensing bench (back wall). Your beaker is on Bench 6. Do gas-producing reactions in the reaction hood.',
  setup(S) { S.v.b = fresh(); S.v.inHood = false; },
  stations: {
    reagents: (S, api) => addUI(S, api, 'reagents'),
    'hood-acid': (S, api) => addUI(S, api, 'hood-acid'),
    bench: (S, api) => benchUI(S, api, false),
    'hood-rxn': (S, api) => benchUI(S, api, true),
    'hood-waste': (S, api) => { S.v.b = fresh(); api.setLiquid('#e6f0f6', .01); api.openPanel(`<h2>Waste</h2><p>Your beaker went into the labelled waste container and was rinsed. You have a clean, empty beaker.</p>`); },
    sink: (S, api) => api.openPanel(`<h2>Sink</h2><p>In the real lab, chemical waste never goes down the sink. Take your beaker to the waste hood to empty it.</p>`),
  },
};

function addUI(S, api, where) {
  const list = REAGENTS[where];
  api.openPanel(`<div class="sticker">${where === 'reagents' ? 'Dispensing bench' : 'Dispensing hood'}</div><h2>Add to your beaker</h2>
    <p class="muted">Pick a reagent. It is measured into a clean container and you carry it to your beaker.</p>
    <div class="acts">${list.map(([k, l]) => `<button class="act" data-k="${k}">${fmt(l)}</button>`).join('')}</div>`, true);
  api.panel.querySelectorAll('[data-k]').forEach(btn => btn.onclick = () => {
    const k = btn.dataset.k, b = S.v.b;
    S.v.pending = S.v.pending || [];
    if (FLAMES[k]) { S.v.salt = k; api.toast(`You have ${FLAMES[k][0]} chloride solution and a nickel wire loop. Go to your Bunsen burner and use "Flame test".`, '', 5000); return; }
    S.v.pending.push(k);
    api.toast(`Carrying ${btn.textContent} to your bench. Add it at your beaker.`, '', 3000);
  });
}

function add(b, k) {
  const v = { water: 25, cu: 0, zn: 0, naoh6: 25, naoh01: 10, phph: .1, ox: 0, cuso4: 10, pap: 0, hno3: 10, h2so4: 20, hcl: 10, ac2o: 4 }[k] || 0;
  b.vol += v;
  if (k === 'cu') b.Cu += .017; if (k === 'zn') b.Zn += .03;
  if (k === 'naoh6') b.OH += .15; if (k === 'naoh01') b.OH += .001;
  if (k === 'phph') b.phph = true; if (k === 'ox') b.ox += .0024;
  if (k === 'cuso4') b.Cu2 += .001; if (k === 'pap') { b.pAP += .0275; b.vol += 10; }
  if (k === 'hno3') { b.H += .158; b.nitrate = true; } if (k === 'h2so4') b.H += .12; if (k === 'hcl') b.H += .06; if (k === 'ac2o') b.Ac2O += .042;
}

function benchUI(S, api, inHood) {
  const b = S.v.b;
  const pend = S.v.pending || [];
  const draw = (msgs = [], zoomSpec = null, fx = {}) => {
    api.openPanel(`<div class="sticker">${inHood ? 'Reaction hood' : 'Your bench'}</div><h2>Your beaker</h2>
      <div class="obench"><div class="mini" id="mwrap"><canvas id="mini"></canvas><button class="zbtn" id="zt">${S.v.zoomed ? 'Bench view' : 'Zoom in'}</button></div>
      <div><div class="acts col">
        ${pend.map((k, i) => `<button class="act" data-p="${i}">Pour in: ${k}</button>`).join('') || '<p class="muted">Get reagents from the dispensing bench or hood, then come back.</p>'}
        <button class="act ghost" id="heat">Heat (burner ${S.burner.lit ? 'on' : 'off'})</button>
        <button class="act ghost" id="ice">Cool in an ice bath</button>
        <button class="act ghost" id="stir">Stir</button>
      </div>
      <div class="log">${msgs.map(m => `<p>${fmt(m)}</p>`).join('') || `<p class="muted">Contents: ${describe(b)}</p>`}</div></div></div>`, true);
    const cv = api.panel.querySelector('#mini');
    let stop;
    if (S.v.zoomed && (zoomSpec || S.v.lastZoom)) { const m = new Molecular(cv); m.set(zoomSpec || S.v.lastZoom); let last = performance.now(), t = 0; const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt / 5; m.draw(Math.min(1, t), dt); stop = requestAnimationFrame(loop); }; stop = requestAnimationFrame(loop); api.setStop(() => cancelAnimationFrame(stop)); }
    else { const sc = new Scene(cv); sc.set(spec(b, { hood: inHood, ...fx })); let last = performance.now(), t = 0; const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt / 3; sc.draw(Math.min(1, t), dt); stop = requestAnimationFrame(loop); }; stop = requestAnimationFrame(loop); api.setStop(() => cancelAnimationFrame(stop)); }
    api.panel.querySelector('#zt').onclick = () => { S.v.zoomed = !S.v.zoomed; if (S.v.zoomed && !S.v.lastZoom) { api.toast('Nothing has reacted yet. Add something first.', '', 2500); S.v.zoomed = false; } draw(msgs, zoomSpec, fx); };
    api.panel.querySelectorAll('[data-p]').forEach(btn => btn.onclick = () => {
      const k = pend.splice(+btn.dataset.p, 1)[0]; add(b, k);
      if (['hno3', 'h2so4', 'hcl', 'ac2o'].includes(k) && !inHood && k === 'ac2o') api.toast('Acetic anhydride is corrosive: gloves on.', 'warn');
      const r = react(b, inHood); if (r.zoom) S.v.lastZoom = r.zoom;
      api.setLiquid(b.color, Math.min(.8, b.vol / 90));
      draw(r.out.length ? r.out : ['Mixed. No visible change.'], r.zoom, { gas: r.gas, bubbles: r.bubbles ? 1 : 0 });
    });
    api.panel.querySelector('#heat').onclick = () => {
      if (!S.burner.lit) { api.toast('Light your Bunsen burner first.', 'warn'); return; }
      b.hot = true; b.cold = false; const r = react(b, inHood); if (r.zoom) S.v.lastZoom = r.zoom;
      draw(r.out.length ? r.out : ['Warmed. No reaction from heating alone.'], r.zoom, { heat: 'burner', bubbles: 1 });
    };
    api.panel.querySelector('#ice').onclick = () => { b.cold = true; b.hot = false; const r = react(b, inHood); if (r.zoom) S.v.lastZoom = r.zoom; draw(r.out.length ? r.out : ['Cooled. Nothing crystallizes.'], r.zoom, { ice: true }); };
    api.panel.querySelector('#stir').onclick = () => draw(['Stirred.'], null, { stir: true });
  };
  draw();
}

function describe(b) {
  const parts = [];
  if (b.vol) parts.push(`~${Math.round(b.vol)} mL of liquid`);
  if (b.Cu > 0) parts.push('copper metal'); if (b.Zn > 0) parts.push('zinc'); if (b.Cu2 > 0) parts.push('Cu²⁺ (blue)'); if (b.CuOH2 > 0) parts.push('Cu(OH)₂ precipitate'); if (b.CuO > 0) parts.push('black CuO');
  if (b.H > .001) parts.push('excess acid'); if (b.OH > .001) parts.push('excess base'); if (b.phph) parts.push('phenolphthalein'); if (b.pAP > 0) parts.push('p-aminophenol'); if (b.APAP > 0) parts.push('acetaminophen');
  return parts.length ? parts.join(', ') : 'empty';
}

export { FLAMES };
