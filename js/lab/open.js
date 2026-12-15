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
    ['ki', 'Potassium iodide, KI (~2 g)'], ['soap', 'Dish soap (a squirt)'], ['nahco3', 'Baking soda, NaHCO₃ (~2 g)'], ['univ', 'Universal indicator (5 drops)'], ['mg', 'Magnesium ribbon (5 cm)'],
    ['nacl', 'NaCl solution (flame test)'], ['licl', 'LiCl solution (flame test)'], ['srcl', 'SrCl₂ solution (flame test)'], ['kcl', 'KCl solution (flame test)'], ['cucl', 'CuCl₂ solution (flame test)'],
  ],
  'hood-acid': [['h2o2', 'Hydrogen peroxide 30% (20 mL)'], ['hno3', 'HNO₃ 15.8 M (10 mL)'], ['h2so4', 'H₂SO₄ 3 M (20 mL)'], ['hcl', 'HCl 6 M (10 mL)'], ['ac2o', 'Acetic anhydride (4.0 mL)'], ['nh3', 'Ammonia NH₃ 6 M (10 mL)']],
};
const LABEL = Object.fromEntries([...REAGENTS.reagents, ...REAGENTS['hood-acid']]);
const FLAMES = { nacl: ['sodium', 'intense yellow-orange', 'rgba(255,190,40,.9)'], licl: ['lithium', 'crimson red', 'rgba(230,40,70,.85)'], srcl: ['strontium', 'red', 'rgba(240,60,50,.85)'], kcl: ['potassium', 'pale lilac', 'rgba(190,140,255,.75)'], cucl: ['copper', 'green to blue-green', 'rgba(60,220,150,.85)'] };

function fresh() { return { h2o2: 0, ki: false, soap: false, nh3: 0, CuNH3: 0, mg: 0, co3: 0, univ: false, ev: [], H: 0, OH: 0, Cu: 0, Cu2: 0, CuOH2: 0, CuO: 0, Zn: 0, Zn2: 0, nitrate: false, phph: false, ox: 0, pAP: 0, Ac2O: 0, APAP: 0, cryst: 0, vol: 0, hot: false, cold: false, log: [] }; }

function color(b) {
  if (b.CuNH3 > 0) return '#2a4fc9';
  if (b.univ) { const x = b.OH - b.H; return x > .01 ? '#7b4fc0' : x > .0005 ? '#3f7fd0' : x < -.01 ? '#e2453a' : x < -.0005 ? '#f29a38' : '#4fb35a'; }
  if (b.ki && b.h2o2 === 0 && b.ev.includes('foam')) return '#e8c46a';
  if (b.phph && b.OH > .0005) return '#f28fbf';
  if (b.Cu2 > .002) return '#3c9bd1';
  if (b.APAP > 0 || b.pAP > 0) return '#f1ece2';
  return '#e6f0f6';
}

const zf = (cap, a, bb, c) => ({ caption: cap, species: [a, bb, c].filter(Boolean), changes: [{ from: a.id, to: c ? c.id : null }] });
export function react(b, inHood) {
  const out = []; let zoom = null, gas = null, bubbles = false; const ev = e => { if (!b.ev.includes(e)) b.ev.push(e); };
  // elephant toothpaste
  if (b.h2o2 > 0 && b.ki) { b.h2o2 = 0; ev('foam'); gas = '#ffffff'; bubbles = true; zoom = zf('Iodide ions catalyze 2 H₂O₂ → 2 H₂O + O₂. The oxygen gas is trapped by the soap as foam; some iodide is oxidized to iodine, which turns it yellow-brown. The reaction gives off a lot of heat.', { id: 'p', label: 'H₂O₂', color: '#cfe6f5', n: 18, mode: 'free' }, { id: 'i', label: 'I⁻', color: '#a36bd1', n: 4, mode: 'free' }, { id: 'o', label: 'O₂', color: '#ff8a80', n: 0, mode: 'gas' }); out.push(b.soap ? 'WHOOSH. A huge column of warm, yellow foam shoots out of the beaker: elephant toothpaste. Iodide catalyzes the decomposition of hydrogen peroxide into water and oxygen, and the soap traps the oxygen as foam.' : 'Fast fizzing and the beaker gets hot: iodide catalyzes 2H₂O₂ → 2H₂O + O₂. Add dish soap next time to trap the oxygen as foam.'); }
  // ammonia with copper
  if (b.nh3 > 0 && b.Cu2 > 0) { if (b.nh3 < b.Cu2 * 3) { b.CuOH2 += b.Cu2; b.Cu2 = 0; out.push('A little ammonia makes a pale blue precipitate of Cu(OH)₂ first.'); } else { const n = b.Cu2 + b.CuOH2; b.CuNH3 += n; b.Cu2 = 0; b.CuOH2 = 0; ev('deepblue'); zoom = zf('Four NH₃ molecules bond to each Cu²⁺, forming the tetraammine copper(II) ion. It absorbs more strongly than hydrated Cu²⁺, so the blue deepens dramatically.', { id: 'c', label: 'Cu²⁺', color: '#3c9bd1', n: 8, mode: 'free' }, { id: 'n', label: 'NH₃', color: '#d9f0e4', n: 20, mode: 'free' }, { id: 'k', label: '[Cu(NH₃)₄]²⁺', color: '#2a4fc9', n: 0, mode: 'free' }); out.push('Excess ammonia dissolves the precipitate into an intense royal-blue solution: [Cu(NH₃)₄]²⁺, the tetraammine copper(II) complex.'); } }
  if (b.nh3 > 0 && b.CuOH2 > 0 && b.nh3 > b.CuOH2 * 4) { b.CuNH3 += b.CuOH2; b.CuOH2 = 0; ev('deepblue'); out.push('The pale blue precipitate dissolves in excess ammonia: deep royal blue [Cu(NH₃)₄]²⁺.'); }
  // carbonate + acid
  if (b.co3 > 0 && b.H > .001) { const n = Math.min(b.co3, b.H); b.co3 -= n; b.H -= n; ev('co2'); bubbles = true; gas = '#f4f8fb'; zoom = zf('H⁺ + HCO₃⁻ → H₂O + CO₂(g). The carbon dioxide escapes as bubbles.', { id: 'h', label: 'HCO₃⁻', color: '#f4f1e8', n: 14, mode: 'free' }, null, { id: 'c', label: 'CO₂', color: '#cfd8dc', n: 0, mode: 'gas' }); out.push('Vigorous fizzing: the acid turns hydrogen carbonate into carbon dioxide gas.'); }
  // magnesium + acid
  if (b.mg > 0 && b.H > .001) { const n = Math.min(b.mg, b.H / 2); b.mg -= n; b.H -= 2 * n; ev('mg'); bubbles = true; zoom = zf('Mg + 2H⁺ → Mg²⁺ + H₂(g). Magnesium is very active, so this is fast and noticeably exothermic.', { id: 'm', label: 'Mg', color: '#d5d9dd', n: 12, mode: 'lattice' }, null, { id: 'g', label: 'H₂', color: '#ffffff', n: 0, mode: 'gas' }); out.push('The magnesium ribbon fizzes hard, dances around and disappears. The beaker gets hot. Hydrogen gas is released.'); }
  // acid-base neutralization first
  if (b.H > 0 && b.OH > 0) { const n = Math.min(b.H, b.OH); b.H -= n; b.OH -= n; if (n > .01) out.push('Neutralization: H⁺ + OH⁻ → H₂O. The beaker gets warm.'); }
  if (b.Cu > 0 && b.nitrate && b.H > .02) { const n = Math.min(b.Cu, b.H / 4); b.Cu -= n; b.Cu2 += n; b.H -= 4 * n; gas = '#b4532a'; ev(inHood ? 'cuHood' : 'cuBench'); zoom = z(1, 1); out.push(inHood ? 'Copper dissolves in concentrated nitric acid. Brown NO₂ pours off and the solution turns blue.' : '⚠ Copper dissolves and brown, toxic NO₂ pours out at your open bench. In the real lab this reaction must be in the fume hood.'); }
  else if (b.Cu > 0 && b.H > 0 && !b.nitrate && b.Cu2 === 0 && !b.log.includes('noCu')) { b.log.push('noCu'); ev('noCu'); out.push('No reaction. Copper sits in the acid unchanged: it is below hydrogen in the activity series, so H⁺ can not oxidize it. Only an oxidizing acid like HNO₃ dissolves copper.'); }
  if (b.Zn > 0 && b.Cu2 > 0) { const n = Math.min(b.Zn, b.Cu2); b.Zn -= n; b.Cu2 -= n; b.Cu += n; b.Zn2 += n; zoom = z(1, 9); ev('plate'); out.push('Zinc gives its electrons to Cu²⁺: red-brown copper forms and the blue fades.'); }
  if (b.Zn > 0 && b.H > .001) { const n = Math.min(b.Zn, b.H / 2); b.Zn -= n; b.H -= 2 * n; b.Zn2 += n; bubbles = true; ev('znH2'); zoom = zoom || z(1, 10); out.push('Zinc fizzes in the acid: Zn + 2H⁺ → Zn²⁺ + H₂(g). Use a snorkel for the acid mist.'); }
  if (b.Cu2 > 0 && b.OH > 0) { const n = Math.min(b.Cu2, b.OH / 2); b.Cu2 -= n; b.OH -= 2 * n; b.CuOH2 += n; zoom = z(1, 4); ev('ppt'); out.push('A pale blue, jelly-like precipitate forms: Cu²⁺ + 2OH⁻ → Cu(OH)₂(s).'); }
  if (b.CuOH2 > 0 && b.hot) { b.CuO += b.CuOH2; b.CuOH2 = 0; zoom = z(1, 5); ev('cuo'); out.push('On heating, blue Cu(OH)₂ turns into black CuO and water.'); }
  if (b.CuO > 0 && b.H > .002) { const n = Math.min(b.CuO, b.H / 2); b.CuO -= n; b.H -= 2 * n; b.Cu2 += n; zoom = z(1, 7); ev('cuso4'); out.push('Black CuO dissolves in the acid to give blue Cu²⁺(aq).'); }
  if (b.ox > 0 && b.OH > 0) { const n = Math.min(b.ox, b.OH / 2); b.ox -= n; b.OH -= 2 * n; zoom = z(2, 5); out.push('Oxalic acid is neutralized by OH⁻ (2 mol OH⁻ per mol acid).'); }
  if (b.pAP > 0 && b.Ac2O > 0 && b.hot) { const n = Math.min(b.pAP, b.Ac2O); b.pAP -= n; b.Ac2O -= n; b.APAP += n; zoom = z(4, 2); ev('apap'); out.push('Acetylation: the amine on p-aminophenol becomes an amide. You now have acetaminophen and acetic acid in solution.'); }
  else if (b.pAP > 0 && b.Ac2O > 0 && !b.hot && !b.log.includes('slow')) { b.log.push('slow'); out.push('At room temperature the reaction is slow. Warm it in a 65-75 °C water bath.'); }
  if (b.APAP > 0 && b.cold) { b.cryst = b.APAP * .8; zoom = z(4, 3); ev('cryst'); out.push('In the ice bath, acetaminophen crystals come out of solution.'); }
  if (b.phph && b.OH > .0005) ev('pink');
  if (b.phph && b.OH <= .0005 && b.ev.includes('pink')) ev('unpink');
  if (b.univ) { const x = b.OH - b.H; ev(x > .0005 ? 'univB' : x < -.0005 ? 'univA' : 'univN'); out.push(`Universal indicator colour: ${x > .01 ? 'purple (strongly basic)' : x > .0005 ? 'blue (basic)' : x < -.01 ? 'red (strongly acidic)' : x < -.0005 ? 'orange (acidic)' : 'green (neutral)'}.`); }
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
    'hood-waste': (S, api) => { S.v.wasted = true; api.updateHUD(); S.v.b = fresh(); api.setLiquid('#e6f0f6', .01); api.openPanel(`<h2>Waste</h2><p>Your beaker went into the labelled waste container and was rinsed. You have a clean, empty beaker.</p>`); },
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
    if (FLAMES[k]) { (S.v.picked = S.v.picked || new Set()).add(k); api.updateHUD(); S.v.salt = k; api.toast(`You have ${FLAMES[k][0]} chloride solution and a nickel wire loop. Go to your Bunsen burner and use "Flame test".`, '', 5000); return; }
    S.v.pending.push(k); (S.v.picked = S.v.picked || new Set()).add(k); api.updateHUD();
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
  if (k === 'h2o2') { b.h2o2 += .2; b.vol += 20; } if (k === 'ki') b.ki = true; if (k === 'soap') b.soap = true; if (k === 'nahco3') b.co3 += .024; if (k === 'univ') b.univ = true; if (k === 'nh3') { b.nh3 += .06; b.OH += .0005; b.vol += 10; } if (k === 'mg') b.mg += .003;
  if (k === 'hno3') { b.H += .158; b.nitrate = true; } if (k === 'h2so4') b.H += .12; if (k === 'hcl') b.H += .06; if (k === 'ac2o') b.Ac2O += .042;
}

function benchUI(S, api, inHood) {
  const b = S.v.b;
  const pend = S.v.pending || [];
  const draw = (msgs = [], zoomSpec = null, fx = {}) => {
    api.openPanel(`<div class="sticker">${inHood ? 'Reaction hood' : 'Your bench'}</div><h2>Your beaker</h2>
      <div class="obench"><div class="mini" id="mwrap"><canvas id="mini"></canvas><button class="zbtn" id="zt">${S.v.zoomed ? 'Bench view' : 'Zoom in'}</button></div>
      <div><div class="acts col">
        ${pend.map((k, i) => `<button class="act" data-p="${i}">Pour in: ${fmt(LABEL[k] || k)}</button>`).join('') || '<p class="muted">Get reagents from the dispensing bench or hood, then come back.</p>'}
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
      const k = pend.splice(+btn.dataset.p, 1)[0]; add(b, k); (S.v.added = S.v.added || new Set()).add(k);
      if (['hno3', 'h2so4', 'hcl', 'ac2o'].includes(k) && !inHood && k === 'ac2o') api.toast('Acetic anhydride is corrosive: gloves on.', 'warn');
      const r = react(b, inHood); if (r.zoom) S.v.lastZoom = r.zoom;
      api.setLiquid(b.color, Math.min(.8, b.vol / 90));
      draw(r.out.length ? r.out : ['Mixed. No visible change.'], r.zoom, { gas: r.gas, bubbles: r.bubbles ? 1 : 0, foam: b.ev.includes('foam') && b.soap && k !== 'x' && r.out.some(o => /foam/.test(o)) }); api.updateHUD();
    });
    api.panel.querySelector('#heat').onclick = () => {
      if (!S.burner.lit) { api.toast('Light your Bunsen burner first.', 'warn'); return; }
      b.hot = true; b.cold = false; const r = react(b, inHood); if (r.zoom) S.v.lastZoom = r.zoom;
      draw(r.out.length ? r.out : ['Warmed. No reaction from heating alone.'], r.zoom, { heat: 'burner', bubbles: 1 }); api.updateHUD();
    };
    api.panel.querySelector('#ice').onclick = () => { b.cold = true; b.hot = false; const r = react(b, inHood); if (r.zoom) S.v.lastZoom = r.zoom; draw(r.out.length ? r.out : ['Cooled. Nothing crystallizes.'], r.zoom, { ice: true }); api.updateHUD(); };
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

// ---------------- lab manual: fun experiments ----------------
const H = 'hood-acid', R = 'reagents', B = 'bench', X = 'hood-rxn', F = 'burner';
const pick = (k, at, t) => ({ t, at, done: S => S.v.picked?.has(k) });
const addS = (k, at, t) => ({ t, at, done: S => S.v.added?.has(k) });
const evS = (e, at, t) => ({ t, at, done: S => S.v.b?.ev.includes(e) });
export const RECIPES = [
  { id: 'toothpaste', title: 'Elephant toothpaste', tag: 'Wow factor', blurb: 'A column of hot foam erupts from your beaker in seconds.',
    learn: 'Catalysis: iodide ions speed up the decomposition of hydrogen peroxide without being used up. Exothermic reactions. Gas production.',
    safety: '30% hydrogen peroxide burns skin. Gloves and goggles, and do the eruption in the reaction hood.',
    steps: [pick('h2o2', H, 'Get 30% hydrogen peroxide from the dispensing hood'), pick('soap', R, 'Get dish soap from the dispensing bench'), pick('ki', R, 'Get potassium iodide from the dispensing bench'), addS('h2o2', X, 'In the reaction hood, pour in the peroxide'), addS('soap', X, 'Add the soap'), evS('foam', X, 'Add the KI and stand back')] },
  { id: 'royal', title: 'Royal blue copper', tag: 'Colour change', blurb: 'Turn pale blue copper sulphate into an intense royal blue.',
    learn: 'Complex ions: NH₃ bonds to Cu²⁺ and changes which light it absorbs. Same copper, different partner, different colour.',
    safety: 'Ammonia is pungent and irritating: dispense and mix it in the hood.',
    steps: [pick('cuso4', R, 'Get copper(II) sulphate solution'), pick('nh3', H, 'Get 6 M ammonia from the dispensing hood'), addS('cuso4', X, 'Pour the CuSO₄ into your beaker in the reaction hood'), evS('deepblue', X, 'Add the ammonia and watch')] },
  { id: 'cycle', title: 'The copper cycle, fast', tag: 'Exp 1 review', blurb: 'Run all of Experiment 1 in a few minutes and see every colour.',
    learn: 'Redox, precipitation, decomposition, neutralization, single displacement: five reaction types in one beaker.',
    safety: 'Concentrated nitric acid makes toxic NO₂: that step happens in the reaction hood.',
    steps: [pick('cu', R, 'Get a copper wire'), pick('hno3', H, 'Get concentrated nitric acid'), evS('cuHood', X, 'Dissolve the copper in the reaction hood'), evS('ppt', B, 'Add 6 M NaOH at your bench (get it from the dispensing bench)'), { t: 'Light your Bunsen burner', at: F, done: S => S.burner.lit }, evS('cuo', B, 'Heat the beaker'), evS('cuso4', B, 'Add 3 M H₂SO₄ (dispensing hood)'), evS('plate', B, 'Add zinc')] },
  { id: 'flames', title: 'Rainbow flame tests', tag: 'Fire', blurb: 'Five metal salts, five flame colours.',
    learn: 'Each metal has its own electron energy gaps, so it emits its own wavelengths. This is the idea behind Experiment 5.',
    safety: 'Clean the nickel wire in the flame between salts. Keep hair and sleeves back.',
    steps: [{ t: 'Light your Bunsen burner to a blue flame', at: F, done: S => S.burner.lit && S.burner.air >= .35 }, ...['nacl', 'licl', 'srcl', 'kcl', 'cucl'].map(k => ({ t: `Get ${FLAMES[k][0]} chloride and flame test it`, at: S => S.v.salt === k ? F : R, done: S => S.v.flamed?.has(k) }))] },
  { id: 'pink', title: 'The pink switch', tag: 'Indicators', blurb: 'Flip a solution between colourless and pink with a single drop of acid or base.',
    learn: 'Phenolphthalein is colourless when protonated and pink when it loses a proton, which happens above pH ~8-10. This is the end point you look for in Experiments 2 and 3.',
    safety: 'Low-concentration reagents. Goggles on.',
    steps: [pick('phph', R, 'Get phenolphthalein'), pick('naoh01', R, 'Get 0.10 M NaOH'), addS('phph', B, 'Add water and the indicator to your beaker'), evS('pink', B, 'Add the NaOH'), evS('unpink', B, 'Now add 6 M HCl from the dispensing hood')] },
  { id: 'univ', title: 'Universal indicator rainbow', tag: 'Indicators', blurb: 'Walk a solution from red through green to purple.',
    learn: 'Universal indicator is a mix of indicators, each changing at a different pH, so the colour tracks pH across the whole scale.',
    safety: 'Goggles on.',
    steps: [pick('univ', R, 'Get universal indicator'), addS('univ', B, 'Add water and the indicator to your beaker'), evS('univA', B, 'Add 6 M HCl (dispensing hood)'), evS('univB', B, 'Add 6 M NaOH until it passes green and turns blue-purple')] },
  { id: 'fizz', title: 'Fizz bomb', tag: 'Gas', blurb: 'Baking soda and acid: the classic CO₂ eruption.',
    learn: 'Acid + hydrogen carbonate → water + carbon dioxide. Same chemistry as an antacid tablet.',
    safety: 'Goggles on. 6 M HCl comes from the hood.',
    steps: [pick('nahco3', R, 'Get baking soda'), addS('nahco3', B, 'Add it and some water to your beaker'), evS('co2', B, 'Add 6 M HCl')] },
  { id: 'race', title: 'Metal race: magnesium vs zinc', tag: 'Activity series', blurb: 'Which metal reacts with acid faster?',
    learn: 'More active metals give up electrons to H⁺ more easily. Mg > Zn > H > Cu. This is why HCl removes zinc but leaves copper in Experiment 1.',
    safety: 'Hydrogen gas is flammable: no flames near the beaker.',
    steps: [pick('mg', R, 'Get magnesium ribbon'), pick('hcl', H, 'Get 6 M HCl'), evS('mg', B, 'Add both to your beaker'), { t: 'Empty it in the waste hood', at: 'hood-waste', done: S => S.v.wasted }, pick('zn', R, 'Now get zinc'), evS('znH2', B, 'Add zinc and more HCl, and compare')] },
  { id: 'nocu', title: 'Why HCl can\'t dissolve copper', tag: 'Activity series', blurb: 'Copper sits in HCl untouched. Then nitric acid dissolves it.',
    learn: 'H⁺ is too weak an oxidizer for copper. Nitrate, an oxidizing acid, can do it, making NO₂.',
    safety: 'Concentrated HNO₃ in the reaction hood only.',
    steps: [pick('cu', R, 'Get a copper wire'), pick('hcl', H, 'Get 6 M HCl'), evS('noCu', X, 'Add both in the reaction hood'), evS('cuHood', X, 'Now add concentrated HNO₃')] },
  { id: 'apap', title: 'Make acetaminophen', tag: 'Exp 4 review', blurb: 'The painkiller synthesis in four moves.',
    learn: 'Acetylation of an amine to an amide, then crystallization by cooling.',
    safety: 'Acetic anhydride is corrosive: gloves, and measure it in the hood.',
    steps: [pick('pap', R, 'Get p-aminophenol'), pick('ac2o', H, 'Get acetic anhydride'), { t: 'Light your Bunsen burner (it stands in for the water bath)', at: F, done: S => S.burner.lit }, evS('apap', B, 'Add both and heat'), evS('cryst', B, 'Cool it in an ice bath')] },
  { id: 'blackblue', title: 'Blue to black', tag: 'Exp 1 review', blurb: 'Make Cu(OH)₂ and watch heat turn it black.',
    learn: 'Precipitation, then decomposition: Cu(OH)₂ → CuO + H₂O.',
    safety: 'Heat gently and stir to avoid bumping.',
    steps: [pick('cuso4', R, 'Get copper sulphate'), pick('naoh6', R, 'Get 6 M NaOH'), evS('ppt', B, 'Mix them'), { t: 'Light your burner', at: F, done: S => S.burner.lit }, evS('cuo', B, 'Heat it')] },
  { id: 'plating', title: 'Copper plating', tag: 'Redox', blurb: 'Zinc turns copper coloured in blue solution.',
    learn: 'Single displacement: Zn gives electrons to Cu²⁺, so copper metal forms on the zinc and the blue fades.',
    safety: 'Goggles on.',
    steps: [pick('cuso4', R, 'Get copper sulphate'), pick('zn', R, 'Get zinc'), evS('plate', B, 'Add both to your beaker')] },
];
function stepIndex(S) { const r = S.v.recipe; if (!r) return -1; for (let i = 0; i < r.steps.length; i++) if (!r.steps[i].done(S)) return i; return r.steps.length; }
OPEN.goal = S => { const r = S.v.recipe; if (!r) return null; const i = stepIndex(S); if (i >= r.steps.length) return null; const at = r.steps[i].at; return typeof at === 'function' ? at(S) : at; };
OPEN.hud = S => {
  const r = S.v.recipe;
  if (!r) return `<div class="k">Open lab</div><div>Mix anything you like, or press <kbd>M</kbd> for the lab manual of experiments to try.</div>`;
  const i = stepIndex(S);
  if (i >= r.steps.length && !S.v.recipeDone) { S.v.recipeDone = true; setTimeout(() => window.__lab?.api.toast(`<b>${r.title} complete.</b> ${r.learn}`, 'ok', 9000), 50); }
  return `<div class="k">Lab manual · ${r.tag}</div><div class="ttl">${fmt(r.title)}</div><ol class="rsteps">${r.steps.map((s, k) => `<li class="${k < i ? 'done' : ''}">${k < i ? '✓ ' : ''}${fmt(s.t)}</li>`).join('')}</ol>${i >= r.steps.length ? `<div class="how">Done. ${fmt(r.learn)}</div>` : ''}`;
};
OPEN.onEvent = (S, api, e) => { if (e.startsWith('flame:')) { (S.v.flamed = S.v.flamed || new Set()).add(e.slice(6)); api.updateHUD(); } };
OPEN.manual = (S, api) => {
  api.openPanel(`<div class="sticker">Lab manual</div><h2>Experiments to try</h2><p class="muted">Pick one. Its steps appear on the left and a marker shows where to go. Everything uses reagents from the course plus a few fun extras.</p>
    <div class="manual">${RECIPES.map((r, i) => `<button class="mcard" data-r="${i}"><span class="tg">${r.tag}</span><b>${fmt(r.title)}</b><span class="ds">${fmt(r.blurb)}</span></button>`).join('')}</div>`, true);
  api.panel.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
    const r = RECIPES[+b.dataset.r];
    api.openPanel(`<div class="sticker">${r.tag}</div><h2>${fmt(r.title)}</h2><p>${fmt(r.blurb)}</p>
      <ol class="rsteps">${r.steps.map(s => `<li>${fmt(s.t)}</li>`).join('')}</ol>
      <p><b>What it teaches:</b> ${fmt(r.learn)}</p><p class="muted"><b>Safety:</b> ${fmt(r.safety)}</p>
      <div class="acts"><button class="act blue" id="startR">Start: fresh beaker</button><button class="act ghost" id="backR">Back to the manual</button></div>`, true);
    api.panel.querySelector('#backR').onclick = () => OPEN.manual(S, api);
    api.panel.querySelector('#startR').onclick = () => { S.v.recipe = r; S.v.recipeDone = false; S.v.b = fresh(); S.v.picked = new Set(); S.v.added = new Set(); S.v.pending = []; S.v.flamed = new Set(); S.v.wasted = false; api.setLiquid('#e6f0f6', .01); api.closePanel(); api.updateHUD(); api.toast(`Follow the steps on the left. The purple marker shows where to go.`, 'next', 5000); };
  });
};
