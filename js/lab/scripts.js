// Procedures for the 3D lab. Each task has actions at stations. Wrong-but-possible choices
// carry a penalty (TA) and/or an effect on the hidden "true" result, so mistakes show up as error.
import { M, sig, dp } from '../util.js';
import { HG_LINES, H_LINES, FLAME } from '../content/exp5.js';
import { OPEN, FLAMES } from './open.js';
OPEN.flames = FLAMES;

const P = (pts, cat, msg, why) => ({ pts, cat, msg, why });
const SAFE = 'Safety', TECH = 'Technique', RES = 'Results', REC = 'Data recording';

// shared burner task
const lightBurner = (title = 'Light the Bunsen burner and adjust to a blue flame') => ({
  id: 'burner-on', title, where: 'Your bench: Bunsen burner',
  help: 'Check the hose, close the air ports, open the gas and strike right away. Then open the air (rotate the barrel) until the flame is blue with a light-blue inner cone.',
  burner: { doneLabel: 'Flame is ready', check: (S, api) => {
    if (!S.burner.lit) { api.toast('The burner is not lit.', 'warn'); return false; }
    if (S.burner.air < .35) { api.deduct(1, TECH, 'Heated with a yellow, luminous flame', 'A yellow flame is cooler and coats glassware with soot. Open the air ports for a blue flame.'); }
    return true;
  } },
});
const burnerOff = { id: 'burner-off', title: 'Turn the Bunsen burner off at the bench gas valve', where: 'Your bench: Bunsen burner',
  burner: { doneLabel: 'Burner is off', check: (S, api) => { if (S.burner.gasOn) { api.toast('Gas is still on. Close the bench gas valve.', 'warn'); return false; } return true; } } };

const cleanup = (extra = []) => ({
  id: 'cleanup', title: 'Dispose of waste and clean up', where: 'Waste fume hood', detail: 'Liquids go in the labelled waste containers in the fume hood.',
  actions: [
    { at: 'hood-waste', label: 'Pour liquid waste into the labelled aqueous waste container, rinse glassware, wipe the bench', ok: true },
    { at: 'sink', label: 'Pour the waste down the sink and rinse it away', ok: true, penalty: P(2, SAFE, 'Poured chemical waste down the sink', 'Metal and acid waste goes in the labelled waste containers in the fume hood, not the drain.') },
    ...extra,
  ],
});

// ======================= EXPERIMENT 1 =======================
const exp1 = {
  title: 'Experiment 1: Reactions of Copper', expRef: 1,
  intro: 'Recover copper metal from a weighed copper wire through five reactions. Your percent recovery is your grade for technique: lose copper and it drops, carry zinc or water into the final weighing and it climbs past 100%.',
  gear: {
    storeroom: ['Buchner funnel', '500 mL vacuum flask', 'vacuum tubing'],
    locker: ['250 mL beaker', '50 mL beaker', '10 mL graduated cylinder', '25 mL graduated cylinder', 'glass stirring rod', 'evaporating dish', 'ring clamp', 'wire gauze', 'wash bottle'],
  },
  gearOptions: {
    storeroom: ['Buchner funnel', '500 mL vacuum flask', 'vacuum tubing', '50 mL burette', '10 mL volumetric pipette', 'spectroscope', 'MelTemp tube'],
    locker: ['250 mL beaker', '50 mL beaker', '10 mL graduated cylinder', '25 mL graduated cylinder', 'glass stirring rod', 'evaporating dish', 'ring clamp', 'wire gauze', 'wash bottle', '125 mL Erlenmeyer flask', '100 mL volumetric flask'],
  },
  sheet: [
    { key: 'massCu', label: 'Mass of copper wire', unit: 'g', dec: 4 },
    { key: 'obs1', label: 'Reaction 1 observations', kind: 'text' },
    { key: 'obs2', label: 'Reaction 2 observations', kind: 'text' },
    { key: 'obs3', label: 'Reaction 3 observations', kind: 'text' },
    { key: 'obs5', label: 'Reaction 5 observations', kind: 'text' },
    { key: 'massZn', label: 'Mass of zinc (top-loader)', unit: 'g', dec: 2, optional: true },
    { key: 'massDish', label: 'Mass of evaporating dish', unit: 'g', dec: 4 },
    { key: 'massDishCu', label: 'Mass of dish + copper', unit: 'g', dec: 4 },
  ],
  setup(S) { S.v.cu0 = S.rng.range(1.00, 1.22); S.v.loss = 0; S.v.cuLeft = 0; S.v.zn = 0; S.v.water = 0; S.v.salt = 0; S.v.ox = 0; S.v.dish = S.rng.range(48.2, 55.8); },
  anywhere: [
    { at: 'burner', label: '', when: () => false },
  ],
  tasks: [
    { id: 'store', title: 'Sign out the vacuum filtration equipment', where: 'Storeroom window (west wall)', gather: 'storeroom', help: 'You need a Buchner funnel, vacuum flask and vacuum tubing for filtering CuO.' },
    { id: 'locker', title: 'Take your glassware from your locker', where: 'Your locker (under Bench 6)', gather: 'locker', help: 'Beakers, graduated cylinders, stirring rod, evaporating dish, ring clamp and wire gauze.' },
    { id: 'sand', title: 'Take a copper wire and sand it lightly', where: 'Dispensing bench (back wall)',
      actions: [
        { at: 'reagents', label: 'Take one 99.99% Cu wire and a piece of sandpaper; sand it lightly', ok: true, say: 'Shiny, reddish-brown wire.' },
        { at: 'reagents', label: 'Take a Cu wire and skip the sanding', ok: true, penalty: P(1, TECH, 'Did not sand the copper wire', 'Sanding removes the anti-corrosion coating so you weigh and react only copper.'), effect: S => { S.v.cu0 += .0009; S.v.coat = true; } },
      ] },
    { id: 'weighCu', title: 'Weigh the copper wire on your analytical balance', where: 'Balance room (back-left corner)', record: ['massCu'],
      help: 'Use your assigned analytical balance, doors closed, and record all four decimals.',
      weigh: { at: 'analytical', title: 'Weigh the copper wire', items: S => [{ label: 'sanded copper wire', mass: S.v.cu0 }],
        onRead: (v, S, api) => { api.truth('massCu', v); S.v.read = true; }, complete: S => S.v.read } },
    { id: 'beaker', title: 'Coil the wire flat in a labelled 250 mL beaker', where: 'Your bench (Bench 6)',
      actions: [
        { at: 'bench', label: 'Label a 250 mL beaker, coil the wire so it lies flat on the bottom', ok: true, need: ['250 mL beaker'], effect: (S, api) => { api.sceneSpec = { vessel: 'beaker', solid: { kind: 'wire', color: '#c97a43', amount: .6 } }; } },
        { at: 'bench', label: 'Drop the wire into an unlabelled 250 mL beaker', ok: true, need: ['250 mL beaker'], penalty: P(1, TECH, 'Beaker not labelled', 'Appendix C: unlabelled containers get confused, especially in a shared fume hood.') },
        { at: 'bench', label: 'Put the wire in a 10 mL graduated cylinder', ok: false, fb: 'Nitric acid reaction foams and gives off gas; you also need to heat and precipitate in this same container later. Use the 250 mL beaker.' },
      ] },
    { id: 'hno3', title: 'Add ~10 mL of 15.8 M HNO₃ in the fume hood', where: 'Dispensing hood → reaction hood (east wall)', record: ['obs1'],
      detail: 'Measure ~10 mL with your 10 mL graduated cylinder from the dispensing hood, add it to the beaker inside a fume hood, put the beaker at the back of the hood and step away.',
      help: 'Concentrated nitric acid makes toxic NO₂ gas with copper. Both measuring and reacting happen in fume hoods.',
      actions: [
        { at: ['hood-acid', 'hood-rxn'], label: 'Measure ~10 mL of 15.8 M HNO₃ with the 10 mL graduated cylinder and add it to your beaker in the hood; place it at the back and step away', ok: true, need: ['10 mL graduated cylinder'], effect: (S, api) => { api.sceneSpec = { vessel: 'beaker', hood: true, solid: { kind: 'wire', color: '#c97a43', amount: .6, to: 0 }, liquid: { color: '#e9f0f2', to: '#2e8fbf', level: .12 }, gas: '#b4532a', bubbles: 1 }; }, say: 'Brown-orange gas pours off; the solution turns green then blue as the wire dissolves. The beaker gets hot. Record what you see.' },
        { at: 'hood-acid', label: 'Pour ~10 mL of HCl 6 M into your beaker', ok: false, penalty: P(1, TECH, 'Took the wrong acid (HCl)', 'Read every label twice. Copper does not react with HCl; it is below hydrogen in activity.'), fb: 'Nothing happens. Copper does not react with hydrochloric acid.' },
        { at: 'bench', label: 'Carry the acid back and add it to the wire at your bench', ok: true, penalty: P(4, SAFE, 'Ran the Cu + HNO₃ reaction outside the fume hood', 'It releases toxic NO₂ gas. Concentrated nitric acid and this reaction stay in the hood.'), effect: (S, api) => { api.sceneSpec = { vessel: 'beaker', solid: { kind: 'wire', color: '#c97a43', amount: .6, to: 0 }, liquid: { color: '#e9f0f2', to: '#2e8fbf', level: .12 }, gas: '#b4532a', bubbles: 1 }; } },
      ] },
    { id: 'swirl', title: 'Swirl in the hood until no gas comes off and the solution is bright blue', where: 'Reaction hood',
      actions: [
        { at: 'hood-rxn', label: 'Swirl until no more gas is released and the solution is bright blue', ok: true, effect: (S, api) => { api.sceneSpec = { vessel: 'beaker', hood: true, liquid: { color: '#2e8fbf', level: .12 }, swirl: true }; } },
        { at: ['hood-rxn', 'bench'], label: 'The wire is gone. Take the beaker to your bench now', ok: true, penalty: P(2, SAFE, 'Removed the beaker from the hood while NO₂ was still being released', 'Swirl in the hood until no gas comes off; otherwise NO₂ escapes at your bench.') },
      ] },
    { id: 'dilute', title: 'Dilute with ~25 mL DI water', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Add ~25 mL DI water quickly, all at once', ok: true, effect: (S, api) => { api.sceneSpec = { vessel: 'beaker', liquid: { color: '#2e8fbf', to: '#4aa6d6', level: .12, toLevel: .3 } }; } },
        { at: 'bench', label: 'Add the water slowly, a few mL at a time', ok: true, penalty: P(1, TECH, 'Added the dilution water slowly', 'Small additions of water to concentrated acid heat up locally and spatter. Add it quickly.'), effect: S => { S.v.loss += .012; } },
      ] },
    { id: 'naoh', title: 'Get ~25 mL of 6.0 M NaOH', where: 'Dispensing bench',
      actions: [
        { at: 'reagents', label: 'Measure ~25 mL of 6.0 M NaOH into your 25 mL graduated cylinder', ok: true, need: ['25 mL graduated cylinder'] },
        { at: 'reagents', label: 'Measure ~25 mL of 0.10 M NaOH (standardized)', ok: false, penalty: P(1, TECH, 'Picked up 0.10 M NaOH instead of 6.0 M', 'Read the label twice. 0.10 M is 60 times too dilute to neutralize the acid and precipitate the copper.'), fb: 'Check the concentration on that label again.' },
      ] },
    { id: 'ppt', title: 'Add the NaOH slowly while stirring; check that pH > 10', where: 'Your bench', record: ['obs2'],
      actions: [
        { at: 'bench', label: 'Add NaOH slowly with stirring, then touch the stir rod to pH paper', ok: true, need: ['glass stirring rod'], say: 'Pale blue, jelly-like precipitate. The beaker is warm. pH paper reads about 12.', effect: (S, api) => { api.sceneSpec = { vessel: 'beaker', liquid: { color: '#4aa6d6', to: '#b9dbe9', level: .3, toLevel: .5 }, solid: { kind: 'ppt', color: '#6fb6dd', amount: 0, to: .7 }, stir: true }; } },
        { at: 'bench', label: 'Pour all the NaOH in at once', ok: true, penalty: P(1, TECH, 'Added 6 M NaOH all at once', 'Neutralizing the leftover acid is very exothermic; dumping it in causes spattering.'), effect: S => { S.v.loss += .015; } },
        { at: 'bench', label: 'Add the NaOH and move on without checking the pH', ok: true, effect: (S, api) => { if (S.rng() < .4) { S.v.cuLeft += .04; api.note('pH was never checked, and it was below 10: some Cu²⁺ stayed in solution and went out with the filtrate.'); } else api.note('pH was never checked. It happened to be high enough this time.'); } },
      ] },
    lightBurner(),
    { id: 'heat', title: 'Heat gently to convert Cu(OH)₂ to CuO', where: 'Your bench (ring clamp + gauze)', record: ['obs3'],
      guard: S => S.burner.lit ? null : 'Light the burner first.',
      actions: [
        { at: 'bench', label: 'Heat with a small flame, stirring continuously, to boiling; keep heating gently ~1 minute', ok: true, need: ['ring clamp', 'wire gauze'], say: 'The blue solid turns black. When you stop, black CuO settles under a clear liquid.', effect: (S, api) => { api.sceneSpec = { vessel: 'beaker', heat: 'burner', liquid: { color: '#b9dbe9', to: '#eef2f2', level: .5 }, solid: { kind: 'ppt', color: '#6fb6dd', to: '#1d1d1d', amount: .7, toAmount: .35 }, stir: true }; } },
        { at: 'bench', label: 'Turn the flame up high and let it boil without stirring', ok: true, need: ['ring clamp', 'wire gauze'], penalty: P(2, TECH, 'Bumping: heated strongly without stirring', 'Local superheating made the mixture boil violently and spatter product out of the beaker.'), effect: S => { S.v.loss += .045; } },
        { at: 'bench', label: 'Stop as soon as it starts to boil', ok: true, effect: (S, api) => api.note('Stopped at the first boil: some blue Cu(OH)₂ was left, so filtration was slow. It still dissolved in acid later.') },
      ] },
    burnerOff,
    { id: 'filter', title: 'Vacuum filter and wash the CuO', where: 'Bench 6 sink (vacuum line)',
      actions: [
        { at: 'sink', label: 'Check the flask for cracks, wet the filter paper, swirl and pour, then rinse the beaker 3 × ~10 mL DI water over the solid', ok: true, need: ['Buchner funnel', '500 mL vacuum flask', 'vacuum tubing'], effect: (S, api) => { api.sceneSpec = { vessel: 'buchner', solid: { kind: 'powder', color: '#1d1d1d', amount: .5 }, liquid: { color: '#eef2f2', level: .3 } }; } },
        { at: 'sink', label: 'Pour the mixture through once and don\'t bother rinsing the beaker', ok: true, need: ['Buchner funnel', '500 mL vacuum flask', 'vacuum tubing'], penalty: P(1, TECH, 'No quantitative transfer or washing of the CuO', 'Rinse the beaker onto the filter three times: it moves the last CuO and washes out NaNO₃ and NaOH.'), effect: S => { S.v.loss += .05; S.v.salt += .012; } },
        { at: 'sink', label: 'Set up gravity filtration with a cone of paper in a glass funnel', ok: false, fb: 'That works but is very slow and you signed out a Buchner funnel for this. Use vacuum filtration.' },
      ] },
    { id: 'h2so4', title: 'Get ~20 mL of 3 M H₂SO₄', where: 'Dispensing hood',
      actions: [
        { at: 'hood-acid', label: 'Measure ~20 mL of 3 M H₂SO₄ into a small beaker', ok: true, need: ['50 mL beaker'] },
        { at: 'hood-acid', label: 'Measure ~20 mL of 15.8 M HNO₃', ok: false, penalty: P(1, TECH, 'Picked up nitric acid instead of sulphuric acid', 'Read the label twice.') },
      ] },
    { id: 'dissolve', title: 'Return the CuO to the beaker and dissolve it in the acid', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Scrape most CuO into the beaker, rinse the paper and funnel with the H₂SO₄, then ≤10 mL DI water; swirl until dissolved', ok: true, say: 'Black solid dissolves to a clear blue solution.', effect: (S, api) => { api.sceneSpec = { vessel: 'beaker', solid: { kind: 'powder', color: '#1d1d1d', amount: .45, to: 0 }, liquid: { color: '#e8f0f2', to: '#3c9bd1', level: .2 }, swirl: true }; } },
        { at: 'bench', label: 'Scrape what you can off the paper and throw the paper away', ok: true, effect: S => { S.v.loss += .06; } },
      ] },
    { id: 'zn', title: 'Weigh ~2.0 g of zinc', where: 'Top-loading balance (back wall)', record: ['massZn'],
      weigh: { at: 'toploader', title: 'Weigh about 2.0 g of zinc', items: S => [{ label: 'small beaker, tared, with zinc scooped in', mass: S.v.znm ?? (S.v.znm = S.rng.range(1.92, 2.11)) }],
        onRead: (v, S, api) => { api.truth('massZn', v); S.v.znRead = true; }, complete: S => S.v.znRead } },
    { id: 'reduce', title: 'Add zinc in small portions under the snorkel until the blue colour is gone', where: 'Your bench', record: ['obs5'],
      actions: [
        { at: 'bench', label: 'Pull the snorkel over the beaker, add zinc in small portions, swirl until the solution is colourless', ok: true, say: 'Fizzing, the blue fades to colourless, red-brown copper forms and settles. The beaker gets warm.', effect: (S, api) => { api.sceneSpec = { vessel: 'beaker', snorkel: true, liquid: { color: '#3c9bd1', to: '#eef0ee', level: .28 }, solid: { kind: 'chunks', color: '#9aa1a8', to: '#a8552b', amount: .2, toAmount: .4 }, bubbles: 1, swirl: true }; } },
        { at: 'bench', label: 'Add the zinc without moving the snorkel', ok: true, penalty: P(2, SAFE, 'Zinc + acid without the snorkel', 'H₂ bubbles carry acid mist up from the beaker. Position the snorkel first.') },
        { at: 'bench', label: 'Add all the zinc at once and move on while it is still a little blue', ok: true, effect: S => { S.v.cuLeft += .05; } },
      ] },
    { id: 'hcl', title: 'Get ~10 mL of 6 M HCl', where: 'Dispensing hood',
      actions: [
        { at: 'hood-acid', label: 'Measure ~10 mL of HCl 6 M', ok: true },
        { at: 'hood-acid', label: 'Measure ~10 mL of HCl 0.6 M', ok: true, effect: S => { S.v.zn += .09; S.v.weakHCl = true; } },
      ] },
    { id: 'znoff', title: 'Dissolve the excess zinc with HCl', where: 'Your bench (snorkel)',
      actions: [
        { at: 'bench', label: 'Add the HCl and swirl continuously until bubbling stops and no silvery bits remain', ok: true, effect: (S, api) => { if (S.v.weakHCl) api.note('The bottle you took was 0.6 M, not 6 M. It was too weak to dissolve all the zinc, so silvery zinc stayed in your copper.'); api.sceneSpec = { vessel: 'beaker', snorkel: true, liquid: { color: '#eef0ee', level: .33 }, solid: { kind: 'chunks', color: '#a8552b', amount: .4, toAmount: .3 }, bubbles: 1, swirl: true }; } },
        { at: 'bench', label: 'Add the HCl and move on once the bubbling slows down', ok: true, effect: S => { S.v.zn += .06; } },
      ] },
    { id: 'decant', title: 'Decant the supernatant and wash the copper twice', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Let it settle, decant into a clean beaker, wash with 2 × ~50 mL DI water, decanting carefully', ok: true, effect: (S, api) => { api.sceneSpec = { vessel: 'beaker', liquid: { color: '#f0f3f3', level: .4, toLevel: .08 }, solid: { kind: 'chunks', color: '#a8552b', amount: .3 }, tilt: true }; } },
        { at: 'bench', label: 'Decant straight into the waste container and skip the washes', ok: true, effect: S => { S.v.loss += .02; S.v.salt += .02; } },
      ] },
    { id: 'dish', title: 'Weigh a clean, dry evaporating dish', where: 'Balance room', record: ['massDish'],
      weigh: { at: 'analytical', title: 'Weigh the empty evaporating dish', items: S => [{ label: 'clean, dry evaporating dish', mass: S.v.dish }],
        onRead: (v, S, api) => { api.truth('massDish', v); S.v.dishRead = true; }, complete: S => S.v.dishRead } },
    lightBurner('Relight the burner with a small, cool flame'),
    { id: 'dry', title: 'Transfer the copper to the dish, decant, and dry it gently', where: 'Your bench',
      guard: S => S.burner.lit ? null : 'Light the burner first.',
      actions: [
        { at: 'bench', label: 'Transfer with a little water, decant, warm gently until nearly dry, then turn off and let the last water evaporate', ok: true, effect: (S, api) => { S.burner.gasOn = false; S.burner.lit = false; api.sceneSpec = { vessel: 'dish', solid: { kind: 'chunks', color: '#b2602f', amount: .3 }, liquid: { color: '#eef2f2', level: .15, toLevel: 0 } }; api.toast('You turned the burner off at the gas valve and let the dish finish drying.', '', 3500); } },
        { at: 'bench', label: 'Heat strongly until it is bone dry', ok: true, penalty: P(1, TECH, 'Heated the copper strongly', 'Strong heating oxidizes some copper to black CuO, which adds oxygen mass.'), effect: S => { S.v.ox += .012; } },
        { at: 'bench', label: 'It looks mostly dry. Take it off the heat now', ok: true, effect: S => { S.v.water += .045; } },
      ] },
    { id: 'final', title: 'Cool the dish, then weigh dish + copper', where: 'Balance room', record: ['massDishCu'],
      weigh: { at: 'analytical', title: 'Weigh the dish and copper', items: S => { const m = S.v.dish + S.v.cu0 * (1 - S.v.loss - S.v.cuLeft) + S.v.zn + S.v.water + S.v.salt + S.v.ox; return [{ label: 'dish + copper (still hot)', mass: m, hot: true }, { label: 'dish + copper (cooled until comfortable in your palm)', mass: m }]; },
        onRead: (v, S, api) => { api.truth('massDishCu', v); S.v.finalRead = true; }, complete: S => S.v.finalRead } },
    cleanup(),
  ],
  results(S) {
    const m0 = Number(S.sheet.massCu), d = Number(S.sheet.massDish), dc = Number(S.sheet.massDishCu);
    const ok = m0 > 0 && d > 0 && dc > 0;
    const rec = ok ? (dc - d) / m0 * 100 : null;
    const trueRec = (S.v.cu0 * (1 - S.v.loss - S.v.cuLeft) + S.v.zn + S.v.water + S.v.salt + S.v.ox) / S.v.cu0 * 100;
    const parts = [];
    if (S.v.loss > 0) parts.push(`copper physically lost (spatter, transfer, decanting): −${(S.v.loss * 100).toFixed(1)}%`);
    if (S.v.cuLeft > 0) parts.push(`Cu²⁺ left in solution and discarded: −${(S.v.cuLeft * 100).toFixed(1)}%`);
    if (S.v.zn > 0) parts.push(`unreacted zinc weighed as copper: +${(S.v.zn / S.v.cu0 * 100).toFixed(1)}%`);
    if (S.v.water > 0) parts.push(`water still in the copper: +${(S.v.water / S.v.cu0 * 100).toFixed(1)}%`);
    if (S.v.salt > 0) parts.push(`unwashed salts: +${(S.v.salt / S.v.cu0 * 100).toFixed(1)}%`);
    if (S.v.ox > 0) parts.push(`copper oxidized to CuO by strong heating: +${(S.v.ox / S.v.cu0 * 100).toFixed(1)}%`);
    return {
      calcs: rec != null ? { rec: { value: rec, rel: .002, show: rec.toFixed(2) + '%' } } : {},
      html: `${ok ? `<p>From your data sheet: recovered Cu = ${dp(dc, 4)} − ${dp(d, 4)} = <b>${dp(dc - d, 4)} g</b>.</p>
        <p>Calculate your percent recovery: <input class="numin" data-calc="rec" placeholder="%"> % <span data-out="rec"></span></p>` : '<p class="bad">Your data sheet is missing masses, so the percent recovery cannot be calculated. In a real report that is a zero for the calculation.</p>'}
        <p>Actual recovery for this run: <b>${trueRec.toFixed(1)}%</b>${parts.length ? '' : ' (clean technique: the small difference from 100% is normal handling loss)'}.</p>
        ${parts.length ? `<p>Why it isn't 100%:</p><ul>${parts.map(p => `<li>${p}</li>`).join('')}</ul>` : ''}`,
    };
  },
};

// ======================= EXPERIMENT 2 =======================
const ACIDS = [['Sulphamic acid', 97.09, 1], ['Benzoic acid', 122.13, 1], ['Oxalic acid (dihydrate)', 126.07, 2], ['Tartaric acid', 150.0, 2], ['Phthalic acid', 166.14, 2], ['Citric acid', 210.15, 3]];
function trialReadings(S, Vtrue, n, sd = .05) {
  const out = []; for (let i = 0; i < n; i++) { const ini = S.rng.range(.1, 1.6); out.push([ini, ini + Vtrue + S.rng.normal(0, sd)]); } return out;
}
const exp2 = {
  title: 'Experiment 2: Titration as an Analysis Tool', expRef: 2,
  intro: 'Standardize your NaOH against oxalic acid, then use it to find the molar mass of an unknown solid acid and identify it. Every handling mistake moves your molar mass.',
  gear: {
    storeroom: ['50 mL burette', '100 mL volumetric flask', '10 mL volumetric pipette', 'pipette bulb'],
    locker: ['burette clamp', 'metal rod', '125 mL Erlenmeyer flask', '250 mL Erlenmeyer flask', '50 mL beaker', '100 mL beaker', 'wash bottle', 'small funnel'],
  },
  gearOptions: {
    storeroom: ['50 mL burette', '100 mL volumetric flask', '10 mL volumetric pipette', 'pipette bulb', '25 mL volumetric pipette', '250 mL volumetric flask', 'Buchner funnel', 'spectroscope'],
    locker: ['burette clamp', 'metal rod', '125 mL Erlenmeyer flask', '250 mL Erlenmeyer flask', '50 mL beaker', '100 mL beaker', 'wash bottle', 'small funnel', '10 mL graduated cylinder', 'evaporating dish', 'ring clamp'],
  },
  sheet: [
    { key: 'mOx', label: 'Mass of oxalic acid dihydrate', unit: 'g', dec: 4 },
    { key: 'A1i', label: 'Part A trial 1: initial burette', unit: 'mL', dec: 2 }, { key: 'A1f', label: 'Part A trial 1: final burette', unit: 'mL', dec: 2 },
    { key: 'A2i', label: 'Part A trial 2: initial', unit: 'mL', dec: 2 }, { key: 'A2f', label: 'Part A trial 2: final', unit: 'mL', dec: 2 },
    { key: 'A3i', label: 'Part A trial 3: initial', unit: 'mL', dec: 2 }, { key: 'A3f', label: 'Part A trial 3: final', unit: 'mL', dec: 2 },
    { key: 'unk', label: 'Unknown #', kind: 'text' },
    { key: 'w0', label: 'Weighing beaker + unknown (start)', unit: 'g', dec: 4 }, { key: 'w1', label: '… after sample 1', unit: 'g', dec: 4 }, { key: 'w2', label: '… after sample 2', unit: 'g', dec: 4 }, { key: 'w3', label: '… after sample 3', unit: 'g', dec: 4 },
    { key: 'B1i', label: 'Part B sample 1: initial', unit: 'mL', dec: 2 }, { key: 'B1f', label: 'Part B sample 1: final', unit: 'mL', dec: 2 },
    { key: 'B2i', label: 'Part B sample 2: initial', unit: 'mL', dec: 2 }, { key: 'B2f', label: 'Part B sample 2: final', unit: 'mL', dec: 2 },
    { key: 'B3i', label: 'Part B sample 3: initial', unit: 'mL', dec: 2 }, { key: 'B3f', label: 'Part B sample 3: final', unit: 'mL', dec: 2 },
  ],
  setup(S) {
    S.v.C = S.rng.range(.0955, .1045); S.v.acid = S.rng.pick(ACIDS); S.v.unk = 'U-' + S.rng.int(11, 48);
    S.v.oxLoss = 0; S.v.dil = 1; S.v.burDil = 1; S.v.bubble = 0; S.v.pip = 10.00; S.v.oxMass = S.rng.range(1.235, 1.29);
    S.v.bk100 = S.rng.range(47.1, 51.9); S.v.wb = S.rng.range(24.6, 27.9) + .9; S.v.samples = [];
  },
  tasks: [
    { id: 'store', title: 'Sign out burette, volumetric flask, pipette and bulb', where: 'Storeroom window', gather: 'storeroom' },
    { id: 'locker', title: 'Take your glassware and burette clamp', where: 'Your locker', gather: 'locker' },
    { id: 'calc', title: 'Calculate the mass of oxalic acid dihydrate for 100.00 mL of 0.1 M', where: 'Anywhere (TA checks it)',
      tool: { type: 'choose', at: ['bench', 'reagents', 'locker', 'storeroom', 'toploader'], title: 'What mass do you need?', options: [
        { label: '0.1 mol/L × 0.10000 L × 126.07 g/mol = 1.26 g', ok: true, effect: (S, api) => api.praise('Correct. 126.07 includes the 2 waters of hydration.') },
        { label: '0.1 mol/L × 0.10000 L × 90.03 g/mol = 0.900 g', penalty: P(1, RES, 'Used the anhydrous molar mass (90.03) for oxalic acid', 'You weigh the dihydrate, so its molar mass, 126.07 g/mol, includes the water.') },
        { label: '0.1 mol/L × 100.00 mL × 126.07 g/mol = 1260.7 g', penalty: P(1, RES, 'Forgot to convert mL to L', 'Unit analysis catches this: mL do not cancel with mol/L.') },
      ] } },
    { id: 'tl', title: 'Weigh ~1.26 g (± 0.2 g) into a 50 mL beaker on the top-loader', where: 'Top-loading balance',
      weigh: { at: 'toploader', title: 'Rough weighing', items: S => [{ label: '50 mL beaker, tared, with oxalic acid scooped in', mass: S.v.oxMass }], onRead: (v, S) => { S.v.tlDone = true; }, complete: S => S.v.tlDone } },
    { id: 'an', title: 'Tare a 100 mL beaker on the analytical balance, transfer the solid in, record the mass', where: 'Balance room', record: ['mOx'],
      help: 'Place the empty 100 mL beaker, press Tare, then place the beaker with the oxalic acid. Record all 4 decimals.',
      weigh: { at: 'analytical', title: 'Accurate mass of oxalic acid', items: S => [{ label: 'empty 100 mL beaker', mass: S.v.bk100 }, { label: '100 mL beaker with the oxalic acid transferred in', mass: S.v.bk100 + S.v.oxMass }],
        onRead: (v, S, api, st) => { if (Math.abs(v - S.v.oxMass) < .002) { api.truth('mOx', v); S.v.anDone = true; } else if (st.onPan && st.onPan.mass > S.v.bk100 + .5) api.toast('That reading includes the beaker. Tare with the empty beaker first.', 'warn'); }, complete: S => S.v.anDone } },
    { id: 'qt', title: 'Dissolve in ~50 mL water and transfer quantitatively into the volumetric flask', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Rinse the flask 3 × 10 mL DI water; dissolve, pour in, rinse the beaker 3 × 10 mL into the flask', ok: true, need: ['100 mL volumetric flask'], effect: (S, api) => { api.sceneSpec = { vessel: 'volflask', liquid: { color: '#eef5f8', level: .2, toLevel: .6 } }; } },
        { at: 'bench', label: 'Pour the solution in once and go straight to filling', ok: true, need: ['100 mL volumetric flask'], penalty: P(1, TECH, 'No rinses during quantitative transfer', 'Some oxalic acid stayed in the beaker. Rinse it three times into the flask.'), effect: S => { S.v.oxLoss = .018; } },
      ] },
    { id: 'mark', title: 'Fill to the calibration mark and mix', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Fill to the neck, then use a dropper to bring the bottom of the meniscus onto the mark; stopper and shake 5 minutes', ok: true, effect: (S, api) => { api.sceneSpec = { vessel: 'volflask', liquid: { color: '#eef5f8', level: .6, toLevel: .92 } }; } },
        { at: 'bench', label: 'Pour water straight from the wash bottle up to the mark, then shake', ok: true, effect: (S, api) => { if (S.rng() < .55) { S.v.dil = 1.012; api.deduct(1, TECH, 'Overshot the calibration mark', 'The last ~4 mL goes in with a dropper. Past the mark, the standard is more dilute than calculated and can not be fixed.'); } } },
        { at: 'bench', label: 'Fill a little above the mark, then pour off the extra', ok: true, penalty: P(2, TECH, 'Poured solution out of the volumetric flask to fix the volume', 'Pouring out removes dissolved oxalic acid. If you overshoot, the solution must be remade.'), effect: S => { S.v.oxLoss += .01; } },
      ] },
    { id: 'burette', title: 'Rinse the burette with NaOH, fill it and clear the tip', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Rinse 3 times with a few mL of NaOH, fill with the funnel, remove the funnel, run some out to clear air from the tip', ok: true, need: ['50 mL burette', 'burette clamp', 'metal rod'] },
        { at: 'bench', label: 'Rinse with DI water, then fill with NaOH', ok: true, need: ['50 mL burette', 'burette clamp', 'metal rod'], penalty: P(1, TECH, 'Burette rinsed only with water', 'The water film dilutes the NaOH. Rinse with the titrant itself.'), effect: S => { S.v.burDil = .985; } },
        { at: 'bench', label: 'Fill it and start; the air bubble in the tip is tiny', ok: true, need: ['50 mL burette', 'burette clamp', 'metal rod'], effect: S => { S.v.bubble = .14; } },
      ] },
    { id: 'A1i', title: 'Read the initial burette volume (trial 1)', where: 'Your bench', record: ['A1i'],
      tool: { type: 'burette', at: 'bench', title: 'Initial reading, Part A trial 1', value: S => S.v.A1i ?? (S.v.A1i = S.rng.range(.15, 1.4)), onRead: (v, S, api) => { api.truth('A1i', S.v.A1i); } } },
    { id: 'pip', title: 'Pipette 10.00 mL oxalic acid into a 125 mL Erlenmeyer; add 1 drop phenolphthalein', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Rinse the pipette twice with the solution, fill past the mark, drain to the mark, deliver by gravity, touch off', ok: true, need: ['10 mL volumetric pipette', 'pipette bulb', '125 mL Erlenmeyer flask'] },
        { at: 'bench', label: 'Deliver, then blow out the last drop with the bulb', ok: true, need: ['10 mL volumetric pipette', 'pipette bulb'], penalty: P(1, TECH, 'Blew out the pipette', 'Volumetric pipettes are calibrated to deliver by gravity with that last drop left in the tip.'), effect: S => { S.v.pip = 10.04; } },
        { at: 'bench', label: 'Measure 10 mL with the 10 mL graduated cylinder instead', ok: true, penalty: P(2, TECH, 'Used a graduated cylinder for a 10.00 mL aliquot', 'A graduated cylinder is ±0.1 mL. 10.00 mL needs the volumetric pipette.'), effect: S => { S.v.pip = 10 + S.rng.normal(0, .12); } },
      ] },
    { id: 'tA1', title: 'Titrate to the first faint pink that lasts 30 s', where: 'Your bench',
      tool: { type: 'titrate', at: 'bench', title: 'Part A trial 1: titrate oxalic acid with NaOH',
        veq: S => { const molOx = S.v.oxMass * (1 - S.v.oxLoss) / M.oxalicDihydrate / (.1 * S.v.dil) * S.v.pip / 1000; return molOx * 2 / (S.v.C * S.v.burDil) * 1000; },
        onStop: (V, S) => { S.v.A1V = V + S.v.bubble; S.v.bubble = 0; } } },
    { id: 'A1f', title: 'Read the final burette volume (trial 1)', where: 'Your bench', record: ['A1f'],
      tool: { type: 'burette', at: 'bench', title: 'Final reading, Part A trial 1', value: S => S.v.A1i + S.v.A1V, onRead: (v, S, api) => { api.truth('A1f', S.v.A1i + S.v.A1V); } } },
    { id: 'A23', title: 'Repeat for trials 2 and 3 (within 1.0 mL)', where: 'Your bench', record: ['A2i', 'A2f', 'A3i', 'A3f'],
      tool: { type: 'choose', at: 'bench', title: 'Trials 2 and 3', html: S => { const V = S.v.A1V - (S.v.A1V - (S.v.oxMass * (1 - S.v.oxLoss) / M.oxalicDihydrate / (.1 * S.v.dil) * S.v.pip / 1000 * 2 / (S.v.C * S.v.burDil) * 1000)) * .6; S.v.A23 = S.v.A23 || trialReadings(S, V, 2, .04); return `<p>You run two more trials the same way. Your burette readings:</p><table class="tbl"><tr><th></th><th>Initial (mL)</th><th>Final (mL)</th></tr>${S.v.A23.map((r, i) => `<tr><td>Trial ${i + 2}</td><td>${r[0].toFixed(2)}</td><td>${r[1].toFixed(2)}</td></tr>`).join('')}</table><p class="muted">Write these on your data sheet now (Tab).</p>`; },
        options: [{ label: 'Recorded. Continue', ok: true, effect: (S, api) => { const [a, b] = S.v.A23; api.truth('A2i', a[0]); api.truth('A2f', a[1]); api.truth('A3i', b[0]); api.truth('A3f', b[1]); } }] } },
    { id: 'unk', title: 'Get your unknown acid (~0.9 g on the top-loader) and record its number', where: 'Dispensing bench', record: ['unk'],
      actions: [{ at: 'reagents', label: 'Take an unknown acid vial and weigh ~0.9 g into a dry 50 mL beaker on the top-loader', ok: true, need: ['50 mL beaker'], effect: (S, api) => { api.toast(`Your unknown is <b>${S.v.unk}</b>. Record it.`, '', 6000); api.truth('unk', null); } }] },
    { id: 'wbd', title: 'Weigh three ~0.3 g samples by difference into 250 mL Erlenmeyers', where: 'Balance room', record: ['w0', 'w1', 'w2', 'w3'],
      help: 'Weigh the beaker of unknown, tip about a third into flask 1, reweigh. Repeat for flasks 2 and 3. Do not tare between weighings.',
      weigh: { at: 'analytical', title: 'Weighing by difference', items: S => [{ label: `weighing beaker + unknown${S.v.samples.length ? ` (after sample ${S.v.samples.length})` : ''}`, mass: S.v.wb }],
        onRead: (v, S, api, st) => {
          const k = S.v.samples.length; const key = ['w0', 'w1', 'w2', 'w3'][k];
          if (st.tare && k > 0) api.deduct(1, TECH, 'Re-zeroed the balance between weighings by difference', 'Do not change the zero setting during weighing by difference (Appendix C).');
          api.truth(key, v);
          if (k < 3) { const m = S.rng.range(.27, .33); S.v.samples.push(m); S.v.wb -= m; api.toast(`You tap about a third of the solid into flask ${k + 1}. Record the reading, then weigh again.`, '', 4500); }
          else { S.v.samples.push(0); S.v.wbDone = true; }
        }, complete: S => S.v.wbDone } },
    { id: 'diss', title: 'Add ~100 mL water to each flask (warm if needed) and 2 drops phenolphthalein', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Add ~100 mL DI water and warm gently on a hot plate until dissolved; add 2 drops indicator', ok: true },
        { at: 'bench', label: 'Add water and indicator; some solid is still sitting on the bottom, start anyway and stop at the first pink', ok: true, effect: S => { S.v.undiss = .03; } },
      ] },
    { id: 'B1i', title: 'Read the initial burette volume (sample 1)', where: 'Your bench', record: ['B1i'],
      tool: { type: 'burette', at: 'bench', title: 'Initial reading, Part B sample 1', value: S => S.v.B1i ?? (S.v.B1i = S.rng.range(.15, 1.4)), onRead: (v, S, api) => api.truth('B1i', S.v.B1i) } },
    { id: 'tB1', title: 'Titrate sample 1 to a faint pink lasting 30 s', where: 'Your bench',
      tool: { type: 'titrate', at: 'bench', title: 'Part B sample 1: titrate the unknown',
        veq: S => S.v.samples[0] * (1 - (S.v.undiss || 0)) / S.v.acid[1] * S.v.acid[2] / (S.v.C * S.v.burDil) * 1000, onStop: (V, S) => { S.v.B1V = V; } } },
    { id: 'B1f', title: 'Read the final burette volume (sample 1)', where: 'Your bench', record: ['B1f'],
      tool: { type: 'burette', at: 'bench', title: 'Final reading, Part B sample 1', value: S => S.v.B1i + S.v.B1V, onRead: (v, S, api) => api.truth('B1f', S.v.B1i + S.v.B1V) } },
    { id: 'B23', title: 'Titrate samples 2 and 3', where: 'Your bench', record: ['B2i', 'B2f', 'B3i', 'B3f'],
      tool: { type: 'choose', at: 'bench', title: 'Samples 2 and 3', html: S => { const r = S.v.samples.slice(1, 3).map(m => m / S.v.acid[1] * S.v.acid[2] / (S.v.C * S.v.burDil) * 1000); S.v.B23 = S.v.B23 || r.map(V => { const ini = S.rng.range(.1, 1.5); return [ini, ini + V + S.rng.normal(0, .04)]; }); return `<p>Your burette readings:</p><table class="tbl"><tr><th></th><th>Initial (mL)</th><th>Final (mL)</th></tr>${S.v.B23.map((r, i) => `<tr><td>Sample ${i + 2}</td><td>${r[0].toFixed(2)}</td><td>${r[1].toFixed(2)}</td></tr>`).join('')}</table><p class="muted">Record them on your data sheet.</p>`; },
        options: [{ label: 'Recorded. Continue', ok: true, effect: (S, api) => { const [a, b] = S.v.B23; api.truth('B2i', a[0]); api.truth('B2f', a[1]); api.truth('B3i', b[0]); api.truth('B3f', b[1]); } }] } },
    cleanup([{ at: 'sink', label: 'Drain the burette into waste, rinse it with tap then DI water through the tip, return to the storeroom', ok: true }]),
  ],
  results(S) {
    const n = k => Number(S.sheet[k]);
    const Va = [1, 2, 3].map(i => n(`A${i}f`) - n(`A${i}i`)).filter(v => v > 0);
    const mOx = n('mOx');
    const Cs = Va.map(V => mOx / 126.07 / .1 * .01 * 2 / (V / 1000));
    const C = Cs.length ? Cs.reduce((a, b) => a + b) / Cs.length : NaN;
    const w = ['w0', 'w1', 'w2', 'w3'].map(n);
    const masses = [w[0] - w[1], w[1] - w[2], w[2] - w[3]];
    const Vb = [1, 2, 3].map(i => n(`B${i}f`) - n(`B${i}i`));
    const MM = p => { const arr = masses.map((m, i) => m / (C * Vb[i] / 1000 / p)).filter(isFinite); return arr.length ? arr.reduce((a, b) => a + b) / arr.length : NaN; };
    const ok = isFinite(C) && isFinite(MM(1));
    const a = S.v.acid, trueMM = a[1];
    const mmNow = MM(a[2]);
    const err = Math.abs(mmNow - trueMM) / trueMM * 100;
    return {
      calcs: ok ? { C: { value: C, rel: .003, show: C.toFixed(4) + ' M' }, MM: { value: mmNow, rel: .004, show: sig(mmNow, 4) + ' g/mol' } } : {},
      html: ok ? `<p>Average [NaOH] from your Part A data: calculate it <input class="numin" data-calc="C" placeholder="M"> M <span data-out="C"></span></p>
        <p>Molar mass if mono: ${sig(MM(1), 4)}, di: ${sig(MM(2), 4)}, tri: ${sig(MM(3), 4)} g/mol (from your data).</p>
        <p>Your unknown <b>${S.v.unk}</b> was <b>${a[0]}</b> (${a[1]} g/mol, ${a[2]} acidic proton${a[2] > 1 ? 's' : ''}). Enter your molar mass for that number of protons: <input class="numin" data-calc="MM" placeholder="g/mol"> <span data-out="MM"></span></p>
        <p>Your result is <b>${err.toFixed(1)}% off</b> the true molar mass. True [NaOH] was ${S.v.C.toFixed(4)} M; yours was ${C.toFixed(4)} M.</p>`
        : '<p class="bad">Your data sheet is missing burette readings or masses, so [NaOH] and the molar mass can not be calculated.</p>',
    };
  },
};

// ======================= EXPERIMENT 3 =======================
const exp3 = {
  title: 'Experiment 3: Ion-Exchange Chromatography', expRef: 3,
  intro: 'Run a copper sample through the H⁺-form resin column, collect the H⁺ it releases and titrate it. Then report [Cu²⁺] for your scenario.',
  gear: { storeroom: ['10 mL volumetric pipette', 'pipette bulb', '50 mL burette'], locker: ['250 mL Erlenmeyer flask', '100 mL beaker', 'burette clamp', 'metal rod', 'wash bottle', 'small funnel'] },
  gearOptions: { storeroom: ['10 mL volumetric pipette', 'pipette bulb', '50 mL burette', '10 mL graduated cylinder', 'Buchner funnel', '100 mL volumetric flask'], locker: ['250 mL Erlenmeyer flask', '125 mL Erlenmeyer flask', '100 mL beaker', 'burette clamp', 'metal rod', 'wash bottle', 'small funnel', 'evaporating dish'] },
  sheet: [
    { key: 'label', label: 'Test solution label information', kind: 'text' },
    { key: 'cNaOH', label: '[NaOH] from the bottle', unit: 'M', dec: 4 },
    { key: 'obs', label: 'Column observations', kind: 'text' },
    { key: 'T1i', label: 'Trial 1: initial burette', unit: 'mL', dec: 2 }, { key: 'T1f', label: 'Trial 1: final burette', unit: 'mL', dec: 2 },
    { key: 'T2i', label: 'Trial 2: initial', unit: 'mL', dec: 2 }, { key: 'T2f', label: 'Trial 2: final', unit: 'mL', dec: 2 },
    { key: 'T3i', label: 'Trial 3: initial', unit: 'mL', dec: 2 }, { key: 'T3f', label: 'Trial 3: final', unit: 'mL', dec: 2 },
  ],
  setup(S) { S.v.cu = S.rng.range(.05, .15); S.v.C = S.rng.range(.0960, .1040); S.v.hFrac = 1; S.v.extra = 0; S.v.scn = S.rng.int(1, 3); },
  tasks: [
    { id: 'store', title: 'Sign out a pipette, bulb and burette', where: 'Storeroom window', gather: 'storeroom', help: 'You need something to measure exactly 10.00 mL, titration equipment, and pH paper from the side bench.' },
    { id: 'locker', title: 'Take a 250 mL Erlenmeyer, beaker, burette clamp and rod', where: 'Your locker', gather: 'locker', help: 'The collection flask must hold ~10 mL sample + ~50 mL rinse + up to ~30 mL titrant.' },
    { id: 'drain', title: 'Drain the storage water to 1-2 mm above the resin; check the eluate pH', where: 'Your bench (column)',
      actions: [
        { at: 'bench', label: 'Drain into a waste beaker until the water is 1-2 mm above the resin; close the stopcock; compare a drop of eluate to DI water on pH paper', ok: true, say: 'Eluate matches DI water (about pH 6). The resin is ready.', effect: (S, api) => { api.sceneSpec = { vessel: 'column', liquid: { color: '#eef5f8', level: .85, toLevel: .42 }, resin: '#d9b97a' }; } },
        { at: 'bench', label: 'Drain it completely so the sample goes straight onto the resin', ok: true, penalty: P(2, TECH, 'Let the resin bed run dry', 'Air channels form in a dry bed and solution runs past the resin without exchanging.'), effect: S => { S.v.hFrac -= .07; } },
        { at: 'bench', label: 'Drain to just above the resin and skip the pH check', ok: true, effect: (S, api) => { if (S.rng() < .4) { S.v.extra += .0002; api.note('The resin still had leftover acid from preparation. You never checked, so it was counted as copper.'); } } },
      ] },
    { id: 'sample', title: 'Get your test solution and record the label', where: 'Dispensing bench', record: ['label'],
      actions: [{ at: 'reagents', label: 'Take enough test solution for three runs plus a pipette rinse, in a clean dry beaker', ok: true, need: ['100 mL beaker'], effect: (S, api) => api.toast(`Label: <b>Scenario ${S.v.scn} · Test solution ${S.rng.int(1, 6)} · [Cu²⁺] 0.05-0.15 M</b>. Record it.`, '', 6500) }] },
    { id: 'load', title: 'Deliver exactly 10.00 mL onto the column; put the 250 mL Erlenmeyer underneath', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Rinse the pipette with sample, deliver 10.00 mL slowly down the inner wall; swap the waste beaker for the 250 mL Erlenmeyer', ok: true, need: ['10 mL volumetric pipette', 'pipette bulb', '250 mL Erlenmeyer flask'], effect: (S, api) => { api.sceneSpec = { vessel: 'column', liquid: { color: '#bfe0f2', level: .55 }, resin: '#d9b97a' }; } },
        { at: 'bench', label: 'Pour the 10.00 mL straight into the middle of the column', ok: true, need: ['10 mL volumetric pipette', 'pipette bulb'], penalty: P(1, TECH, 'Disturbed the resin bed', 'Add liquid down the inner wall so the bed stays flat.'), effect: S => { S.v.hFrac -= .03; } },
      ] },
    { id: 'run', title: 'Run the sample at about 1 drop per second', where: 'Your bench', record: ['obs'],
      actions: [
        { at: 'bench', label: 'Open the stopcock to ~1 drop/s; close it when the liquid is 1-2 mm above the resin', ok: true, say: 'A blue band forms in the top 1-2 cm of the tan resin.', effect: (S, api) => { api.sceneSpec = { vessel: 'column', liquid: { color: '#bfe0f2', level: .55, toLevel: .42 }, resin: '#d9b97a', band: '#3a8fc4', drip: true }; } },
        { at: 'bench', label: 'Open the stopcock fully to save time', ok: true, penalty: P(1, TECH, 'Ran the column too fast', 'At ~1 drop/s each Cu²⁺ has time to find a site. Fast flow lets some copper pass through unexchanged.'), effect: S => { S.v.hFrac -= .05; } },
      ] },
    { id: 'rinse', title: 'Rinse with DI water in ~5 mL portions, ~50 mL total', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Add ~5 mL DI water at a time, draining to 1-2 mm each time, until ~50 mL has passed', ok: true, need: ['wash bottle'] },
        { at: ['bench', 'sink'], label: 'Rinse with tap water from the sink', ok: true, penalty: P(2, RES, 'Rinsed the column with tap water', 'Tap water Ca²⁺ and Mg²⁺ bind to the resin and release extra H⁺, so [Cu²⁺] comes out too high.'), effect: S => { S.v.extra += .00035; } },
        { at: 'bench', label: 'One 15 mL rinse is enough', ok: true, effect: S => { S.v.hFrac -= .12; } },
      ] },
    { id: 'ph', title: 'Check the pH of a drop from the column tip', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Touch a drop from the column tip to pH paper and compare with DI water', ok: true, effect: (S, api) => { if (S.v.hFrac < .9) api.toast('Still acidic: H⁺ is still coming off. You add another ~25 mL of rinse.', '', 4500); S.v.hFrac = Math.max(S.v.hFrac, S.v.hFrac < .9 ? .97 : S.v.hFrac); } },
        { at: 'bench', label: 'Dip pH paper in the collection flask', ok: true, penalty: P(1, TECH, 'Checked the pH of the flask instead of the column eluate', 'The flask is supposed to be acidic; that acid is what you are measuring. Test a drop from the column tip.') },
      ] },
    { id: 'naoh', title: 'Record the exact [NaOH] from the bottle; fill your burette', where: 'Dispensing bench', record: ['cNaOH'],
      actions: [{ at: 'reagents', label: 'Read the standardized NaOH label, then rinse and fill your burette with it', ok: true, need: ['50 mL burette'], effect: (S, api) => { api.toast(`Label: <b>NaOH, standardized: ${S.v.C.toFixed(4)} M</b>`, '', 6500); api.truth('cNaOH', S.v.C); } }] },
    { id: 'T1i', title: 'Initial burette reading (trial 1)', where: 'Your bench', record: ['T1i'],
      tool: { type: 'burette', at: 'bench', title: 'Initial reading, trial 1', value: S => S.v.T1i ?? (S.v.T1i = S.rng.range(.1, 1.3)), onRead: (v, S, api) => api.truth('T1i', S.v.T1i) } },
    { id: 'tT1', title: 'Add phenolphthalein and titrate the eluate', where: 'Your bench',
      tool: { type: 'titrate', at: 'bench', title: 'Titrate the collected H⁺', veq: S => (S.v.cu * .01 * 2 * S.v.hFrac + S.v.extra) / S.v.C * 1000, onStop: (V, S) => { S.v.T1V = V; } } },
    { id: 'T1f', title: 'Final burette reading (trial 1)', where: 'Your bench', record: ['T1f'],
      tool: { type: 'burette', at: 'bench', title: 'Final reading, trial 1', value: S => S.v.T1i + S.v.T1V, onRead: (v, S, api) => api.truth('T1f', S.v.T1i + S.v.T1V) } },
    { id: 'T23', title: 'Run and titrate trials 2 and 3 (within 0.5 mL)', where: 'Your bench', record: ['T2i', 'T2f', 'T3i', 'T3f'],
      tool: { type: 'choose', at: 'bench', title: 'Trials 2 and 3', html: S => { const V = (S.v.cu * .01 * 2 * S.v.hFrac + S.v.extra) / S.v.C * 1000; S.v.T23 = S.v.T23 || trialReadings(S, V, 2, .04); return `<p>Your burette readings:</p><table class="tbl"><tr><th></th><th>Initial (mL)</th><th>Final (mL)</th></tr>${S.v.T23.map((r, i) => `<tr><td>Trial ${i + 2}</td><td>${r[0].toFixed(2)}</td><td>${r[1].toFixed(2)}</td></tr>`).join('')}</table>`; },
        options: [{ label: 'Recorded. Continue', ok: true, effect: (S, api) => { const [a, b] = S.v.T23; api.truth('T2i', a[0]); api.truth('T2f', a[1]); api.truth('T3i', b[0]); api.truth('T3f', b[1]); } }] } },
    { id: 'store-col', title: 'Fill the reservoir with DI water, close the stopcock, cover with Parafilm', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Slowly fill the reservoir with DI water, check the stopcock is closed, cover with Parafilm', ok: true },
        { at: 'bench', label: 'Leave it drained and uncovered', ok: true, penalty: P(1, TECH, 'Left the column to dry out', 'The resin must stay wet for the next section.') },
      ] },
    cleanup(),
  ],
  results(S) {
    const n = k => Number(S.sheet[k]);
    const C = n('cNaOH') || S.v.C;
    const V = [1, 2, 3].map(i => n(`T${i}f`) - n(`T${i}i`)).filter(v => v > 0);
    const cs = V.map(v => C * v / 1000 / 2 / .01); const avg = cs.length ? cs.reduce((a, b) => a + b) / cs.length : NaN;
    const err = Math.abs(avg - S.v.cu) / S.v.cu * 100;
    const scen = { 1: () => `Na₂S needed: ${sig(avg * 78.0452, 4)} g per litre.`, 2: () => `${sig(avg * 63.55, 4)} g/L, so the site is ${avg * 63.55 > 5 ? 'viable' : 'not viable'} (threshold 5 g/L).`, 3: () => `Add ${sig(avg / .015736 - 1, 3)} L of water per litre of product.` }[S.v.scn];
    return {
      calcs: isFinite(avg) ? { cu: { value: avg, rel: .004, show: avg.toFixed(4) + ' M' } } : {},
      html: isFinite(avg) ? `<p>Calculate the average [Cu²⁺]: <input class="numin" data-calc="cu" placeholder="mol/L"> mol/L <span data-out="cu"></span></p>
        <p>True [Cu²⁺] was <b>${S.v.cu.toFixed(4)} M</b>; your data gives ${avg.toFixed(4)} M (${err.toFixed(1)}% error).</p><p>Scenario ${S.v.scn}: ${scen()}</p>` : '<p class="bad">Missing burette readings on your data sheet.</p>',
    };
  },
};

// ======================= EXPERIMENT 4 =======================
const exp4 = {
  title: 'Experiment 4: Synthesis of Acetaminophen', expRef: 4,
  intro: 'Make acetaminophen from p-aminophenol and acetic anhydride, isolate the crude solid, recrystallize it and compare melting points. Your choices set both your yield and your purity.',
  gear: { storeroom: ['50 mL round bottom flask', '500 mL vacuum flask', 'vacuum tubing', 'Buchner funnel', 'powder funnel', 'thermometer'], locker: ['400 mL beaker', '50 mL beaker', '125 mL Erlenmeyer flask', '10 mL graduated cylinder', '25 mL graduated cylinder', 'glass stirring rod', 'utility clamp', 'metal rod'] },
  gearOptions: { storeroom: ['50 mL round bottom flask', '500 mL vacuum flask', 'vacuum tubing', 'Buchner funnel', 'powder funnel', 'thermometer', '50 mL burette', 'spectroscope'], locker: ['400 mL beaker', '50 mL beaker', '125 mL Erlenmeyer flask', '10 mL graduated cylinder', '25 mL graduated cylinder', 'glass stirring rod', 'utility clamp', 'metal rod', 'evaporating dish', '100 mL volumetric flask'] },
  sheet: [
    { key: 'mpap', label: 'Mass of p-aminophenol', unit: 'g', dec: 2 },
    { key: 'vac', label: 'Volume of acetic anhydride', unit: 'mL', dec: 1, tol: .05 },
    { key: 'obsR', label: 'Reaction observations', kind: 'text' },
    { key: 'mE', label: 'Mass of empty 125 mL Erlenmeyer', unit: 'g', dec: 2 },
    { key: 'mEc', label: 'Mass of Erlenmeyer + crude', unit: 'g', dec: 2 },
    { key: 'vw', label: 'Volume of water for recrystallization', unit: 'mL', dec: 1, tol: 1.5 },
    { key: 'mPure', label: 'Mass of pure acetaminophen', unit: 'g', dec: 2 },
    { key: 'mpC', label: 'Melting range, crude', kind: 'text' }, { key: 'mpP', label: 'Melting range, pure', kind: 'text' },
  ],
  setup(S) { S.v.mp = S.rng.range(2.92, 3.08); S.v.conv = .93; S.v.cryst = .7; S.v.imp = .02; S.v.water = 0; S.v.E = S.rng.range(68, 76); S.v.mlPerG = 10; },
  tasks: [
    { id: 'store', title: 'Sign out the round bottom flask, filtration equipment, powder funnel and thermometer', where: 'Storeroom window', gather: 'storeroom' },
    { id: 'locker', title: 'Take your glassware', where: 'Your locker', gather: 'locker' },
    { id: 'bath', title: 'Set up a 65-75 °C water bath right away', where: 'Your bench (hot plate)',
      actions: [
        { at: 'bench', label: '~250 mL DI water in the 400 mL beaker, hot plate at 400 °C to heat fast, then turn down to hold 65-75 °C (thermometer)', ok: true, need: ['400 mL beaker', 'thermometer'], effect: (S, api) => { api.sceneSpec = { vessel: 'beaker', heat: 'hotplate', liquid: { color: '#e6f2f7', level: .6 }, thermo: '70 °C' }; } },
        { at: 'bench', label: 'Leave the hot plate on high the whole time', ok: true, need: ['400 mL beaker'], effect: (S, api) => { S.v.conv -= .03; S.v.imp += .03; api.note('The bath went well above 75 °C: more side products and coloured impurities.'); } },
        { at: 'bench', label: 'Set it to low and skip the thermometer', ok: true, need: ['400 mL beaker'], penalty: P(1, TECH, 'Water bath temperature not monitored', 'The reaction needs 65-75 °C; you can only know with a thermometer.'), effect: S => { S.v.conv -= .12; } },
      ] },
    { id: 'pap', title: 'Weigh ~3.0 g p-aminophenol and add it with 10 mL water to the round bottom flask', where: 'Top-loading balance → your bench', record: ['mpap'],
      weigh: { at: 'toploader', title: 'Weigh ~3.0 g p-aminophenol into a clean, dry 50 mL beaker', items: S => [{ label: '50 mL beaker (tared) with p-aminophenol', mass: S.v.mp }], onRead: (v, S, api) => { api.truth('mpap', v); S.v.papRead = true; }, complete: S => S.v.papRead } },
    { id: 'transfer', title: 'Powder funnel into the flask; rinse beaker and funnel with 10 mL water', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Use the powder funnel, then rinse the beaker and funnel into the flask with 10 mL DI water (25 mL cylinder)', ok: true, need: ['powder funnel', '50 mL round bottom flask'] },
        { at: 'toploader', label: 'Pour it into the round bottom flask right here at the balance', ok: true, penalty: P(1, TECH, 'Transferred chemicals at the balance', 'Do not transfer chemicals at the balances.'), effect: S => { S.v.conv -= .03; } },
      ] },
    { id: 'heat5', title: 'Clamp the flask in the bath and heat 5 minutes with stirring', where: 'Your bench',
      actions: [{ at: 'bench', label: 'Clamp the neck with the utility clamp in the bath, stir with a glass rod for 5 minutes', ok: true, need: ['utility clamp', 'glass stirring rod'], effect: (S, api) => { api.sceneSpec = { vessel: 'rbf', heat: 'bath', solid: { kind: 'powder', color: '#d8cdb8', amount: .4, toAmount: .25 }, liquid: { color: '#ece6da', level: .3 }, stir: true }; } }] },
    { id: 'ac2o', title: 'Measure 4.0 mL acetic anhydride in the fume hood', where: 'Dispensing hood', record: ['vac'],
      actions: [
        { at: 'hood-acid', label: 'Put on gloves; measure 4.0 mL with a DRY 10 mL graduated cylinder in the hood', ok: true, need: ['10 mL graduated cylinder'], effect: (S, api) => api.truth('vac', 4.0) },
        { at: 'hood-acid', label: 'Measure 4.0 mL with the cylinder you just rinsed (still wet)', ok: true, need: ['10 mL graduated cylinder'], effect: (S, api) => { S.v.conv -= .06; api.truth('vac', 4.0); api.note('Water in the cylinder hydrolyzed some acetic anhydride to acetic acid before it reached your flask.'); } },
        { at: 'hood-acid', label: 'Measure it without gloves; you\'ll be careful', ok: true, penalty: P(2, SAFE, 'Handled acetic anhydride without gloves', 'It is corrosive and burns skin and eyes on contact.'), effect: (S, api) => api.truth('vac', 4.0) },
      ] },
    { id: 'react', title: 'Pour it in and heat 5 more minutes until clear', where: 'Your bench', record: ['obsR'],
      actions: [
        { at: 'bench', label: 'Pour the acetic anhydride in quickly; keep heating and stirring 5 minutes until the solution is clear', ok: true, say: 'All the solid dissolves; you get a clear, slightly coloured solution.', effect: (S, api) => { api.sceneSpec = { vessel: 'rbf', heat: 'bath', solid: { kind: 'powder', color: '#d8cdb8', amount: .25, to: 0 }, liquid: { color: '#ece6da', to: '#f3efe6', level: .3, toLevel: .42 }, stir: true }; } },
        { at: 'bench', label: 'Add it and take the flask out after a minute', ok: true, effect: S => { S.v.conv -= .15; S.v.imp += .03; } },
      ] },
    { id: 'ice', title: 'Stir at room temperature 5-10 min, then ice bath without stirring', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Stir 5-10 min at room temperature, then into the ice bath, undisturbed; scratch only if nothing after 10 min', ok: true, say: 'Off-white crystals form in the cold flask.', effect: (S, api) => { api.sceneSpec = { vessel: 'rbf', ice: true, liquid: { color: '#f3efe6', level: .42 }, solid: { kind: 'crystals', color: '#f1ece2', amount: 0, to: .5 } }; } },
        { at: 'bench', label: 'Put it in the ice bath and stir hard to speed it up', ok: true, effect: S => { S.v.imp += .02; } },
      ] },
    { id: 'filt1', title: 'Vacuum filter the crude product; save a sample for melting point', where: 'Bench 6 sink (vacuum)',
      actions: [
        { at: 'sink', label: 'Check the vacuum flask for cracks, wet the paper, filter, move the solid with a little COLD water, dry 5 min under vacuum; load a melting point tube', ok: true, need: ['Buchner funnel', '500 mL vacuum flask', 'vacuum tubing'] },
        { at: 'sink', label: 'Filter and rinse the crystals with warm water from the tap', ok: true, need: ['Buchner funnel', '500 mL vacuum flask', 'vacuum tubing'], penalty: P(1, TECH, 'Rinsed crystals with warm water', 'Warm water dissolves product. Use a small amount of cold DI water.'), effect: S => { S.v.conv -= .1; } },
        { at: 'sink', label: 'Skip checking the vacuum flask', ok: true, need: ['Buchner funnel', '500 mL vacuum flask', 'vacuum tubing'], penalty: P(1, SAFE, 'Did not check the vacuum flask for cracks', 'A cracked flask can implode under vacuum.') },
      ] },
    { id: 'wE', title: 'Weigh the empty 125 mL Erlenmeyer', where: 'Top-loading balance', record: ['mE'],
      weigh: { at: 'toploader', title: 'Empty 125 mL Erlenmeyer', items: S => [{ label: 'clean, dry 125 mL Erlenmeyer', mass: S.v.E }], onRead: (v, S, api) => { api.truth('mE', v); S.v.eRead = true; }, complete: S => S.v.eRead } },
    { id: 'wEc', title: 'Transfer the crude at your bench, then weigh flask + crude', where: 'Your bench → top-loading balance', record: ['mEc'],
      weigh: { at: 'toploader', title: 'Erlenmeyer + crude product', items: S => { S.v.crude = S.v.mp / M.pAP * M.APAP * S.v.conv * .82 + .08; return [{ label: 'Erlenmeyer + crude acetaminophen', mass: S.v.E + S.v.crude }]; }, onRead: (v, S, api) => { api.truth('mEc', v); S.v.ecRead = true; }, complete: S => S.v.ecRead } },
    { id: 'solvent', title: 'Add 10.0 mL DI water per gram of crude and heat to 85-90 °C until dissolved', where: 'Your bench (hot plate)', record: ['vw'],
      actions: [
        { at: 'bench', label: 'Add 10.0 mL water per gram of crude; heat with frequent swirling until all dissolves', ok: true, effect: (S, api) => { api.truth('vw', +(S.v.crude * 10).toFixed(1)); S.v.mlPerG = 10; api.toast(`For ${S.v.crude.toFixed(2)} g of crude that is ${(S.v.crude * 10).toFixed(1)} mL. Record it.`, '', 5000); } },
        { at: 'bench', label: 'Add plenty of water (about 30 mL per gram) so it dissolves faster', ok: true, effect: (S, api) => { api.truth('vw', +(S.v.crude * 30).toFixed(1)); S.v.mlPerG = 30; S.v.cryst -= .32; } },
      ] },
    { id: 'cool', title: 'Cool slowly and undisturbed, then ice bath', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Move the flask with heat-resistant gloves, turn off and unplug the hot plate; cool undisturbed ~5 min, then ice bath ~10 min', ok: true, effect: (S, api) => { S.v.hpOff = true; api.sceneSpec = { vessel: 'erlenmeyer', ice: true, liquid: { color: '#f4f2ec', level: .35 }, solid: { kind: 'crystals', color: '#fbfaf6', amount: 0, to: .45 } }; } },
        { at: 'bench', label: 'Put the hot flask straight into the ice bath and swirl', ok: true, effect: S => { S.v.imp += .03; } },
        { at: 'bench', label: 'Grab the hot flask with bare hands and set it aside', ok: true, penalty: P(2, SAFE, 'Handled a hot flask without heat-resistant gloves', 'Hot glass looks like cold glass. Use the heat-resistant gloves on the bench turrets.') },
      ] },
    { id: 'filt2', title: 'Vacuum filter the pure product and weigh it', where: 'Sink → top-loading balance', record: ['mPure'],
      weigh: { at: 'toploader', title: 'Pure acetaminophen', items: S => { const th = S.v.mp / M.pAP * M.APAP; S.v.pure = th * S.v.conv * S.v.cryst + (S.v.wetPure ? .25 : 0); return [{ label: 'pure product (dried 5 min under vacuum)', mass: S.v.pure }]; }, onRead: (v, S, api) => { api.truth('mPure', v); S.v.pRead = true; }, complete: S => S.v.pRead } },
    { id: 'melt', title: 'Melting points of crude and pure side by side', where: 'MelTemp (back wall)', record: ['mpC', 'mpP'],
      tool: { type: 'meltemp', at: 'meltemp', title: 'MelTemp: crude and pure', ranges: S => { const d = S.v.imp * 300; return { crude: [158 - d * .3, 166 - d * .1], pure: [168.2 - d * .5, 170.0 - d * .2] }; } } },
    { id: 'hp', title: 'Make sure the hot plate is off and unplugged; clean up', where: 'Your bench',
      actions: [{ at: 'bench', label: 'Hot plate off and unplugged; glassware rinsed; filtrate into aqueous waste', ok: true }, { at: 'hood-waste', label: 'Filtrates into the aqueous waste container', ok: true }] },
  ],
  results(S) {
    const pure = Number(S.sheet.mPure), pap = Number(S.sheet.mpap);
    const th = pap / M.pAP * M.APAP; const y = pure / th * 100;
    const ok = pure > 0 && pap > 0;
    return {
      calcs: ok ? { th: { value: th, rel: .006, show: th.toFixed(2) + ' g' }, y: { value: y, rel: .006, show: y.toFixed(1) + '%' } } : {},
      html: ok ? `<p>Theoretical yield from your p-aminophenol mass: <input class="numin" data-calc="th" placeholder="g"> g <span data-out="th"></span></p>
        <p>Percent yield of pure product: <input class="numin" data-calc="y" placeholder="%"> % <span data-out="y"></span></p>
        <p>${S.v.mlPerG > 15 ? 'Most of your yield was lost because too much recrystallization water kept the product dissolved when cold.' : 'Some yield is always lost in recrystallization: acetaminophen stays partly dissolved in the cold filtrate.'} ${S.v.imp > .04 ? 'Your melting ranges were low and broad: the product is not very pure.' : 'Your pure product melted in a narrow range near 169-170 °C.'}</p>` : '<p class="bad">Masses missing from your data sheet.</p>',
    };
  },
};

// ======================= EXPERIMENT 5 =======================
const exp5 = {
  title: 'Experiment 5: Emission Spectra', expRef: 5,
  intro: 'Calibrate your spectroscope with the mercury lamp, measure the hydrogen lines, run flame tests with the Bunsen burner, and work out the Rydberg constant from your own readings.',
  gear: { storeroom: ['spectroscope', 'nickel wire', '3 metal salt solutions'], locker: ['50 mL beaker', 'wash bottle'] },
  gearOptions: { storeroom: ['spectroscope', 'nickel wire', '3 metal salt solutions', '50 mL burette', 'Buchner funnel', 'thermometer'], locker: ['50 mL beaker', 'wash bottle', '250 mL beaker', 'evaporating dish', 'ring clamp'] },
  sheet: [
    ...HG_LINES.map(([c, nm]) => ({ key: 'hg' + nm, label: `Hg ${c} line (${nm} nm): scale position`, unit: 'mm', dec: 1, tol: .15 })),
    ...H_LINES.slice(0, 3).map(([n, c, nm]) => ({ key: 'h' + n, label: `H ${c} line: scale position`, unit: 'mm', dec: 1, tol: .15 })),
    { key: 'salt', label: 'Unknown salt: flame colour and lines', kind: 'text' },
    { key: 'lamps', label: 'Fluorescent vs incandescent observations', kind: 'text' },
  ],
  setup(S) { S.v.calib = { b: 355 + S.rng.range(-6, 6), k: 36 + S.rng.range(-1, 1) }; S.v.salt = S.rng.pick(FLAME); },
  tasks: [
    { id: 'store', title: 'Sign out a spectroscope, nickel wire and 3 metal salt solutions', where: 'Storeroom window', gather: 'storeroom' },
    { id: 'locker', title: 'Take a small beaker and wash bottle', where: 'Your locker', gather: 'locker' },
    { id: 'hg', title: 'Calibrate: record the position of each mercury line', where: 'Mercury lamp hood (east wall)', record: HG_LINES.map(([, nm]) => 'hg' + nm),
      help: 'Stand 30-40 cm from the tube, keep the sash closed (UV), and record each line to ±0.1 mm.',
      tool: { type: 'spectro', at: 'hood-hg', title: 'Mercury lamp through your spectroscope', lines: S => HG_LINES.map(([c, nm]) => ({ nm })), onDone: (S, api) => HG_LINES.forEach(([, nm]) => api.truth('hg' + nm, (nm - S.v.calib.b) / S.v.calib.k)) } },
    { id: 'h', title: 'Record the hydrogen lines', where: 'Hydrogen lamp (Bench 6)', record: H_LINES.slice(0, 3).map(([n]) => 'h' + n),
      tool: { type: 'spectro', at: 'h2lamp', title: 'Hydrogen lamp through your spectroscope', lines: S => H_LINES.map(([n, c, nm], i) => ({ nm, i: i === 3 ? .35 : 1 })), onDone: (S, api) => H_LINES.slice(0, 3).forEach(([n, , nm]) => api.truth('h' + n, (nm - S.v.calib.b) / S.v.calib.k)) } },
    { ...lightBurner(), help: 'You need a blue, nearly invisible flame so the metal colours are not masked by yellow soot glow.' },
    { id: 'wire', title: 'Clean the nickel wire loop', where: 'Your bench',
      actions: [
        { at: 'bench', label: 'Dip the loop in DI water and hold it in the flame; repeat 3 times', ok: true, need: ['nickel wire', '50 mL beaker'], guard: S => S.burner.lit ? null : 'Light the burner first.' },
        { at: 'bench', label: 'Wipe the wire with a paper towel', ok: true, need: ['nickel wire'], effect: (S, api) => { S.v.naContam = true; api.note('Residual sodium from the last user stayed on the wire: a strong yellow line showed up in every flame test.'); } },
      ] },
    { id: 'flame', title: 'Flame test the unknown salt and record the colour and lines', where: 'Your bench (Bunsen burner)', record: ['salt'],
      tool: { type: 'spectro', at: ['bench', 'burner'], title: 'Unknown metal chloride in the flame', lines: S => [...S.v.salt[3].map(nm => ({ nm })), ...(S.v.naContam && S.v.salt[1] !== 'Na' ? [{ nm: 589 }] : [])],
        onDone: (S, api) => api.toast(`Flame colour: <b>${S.v.salt[2]}</b>. Record it with the line positions.`, '', 5000) } },
    burnerOff,
    { id: 'lamps', title: 'View the fluorescent and incandescent lamps', where: 'Side bench (back wall)', record: ['lamps'],
      tool: { type: 'spectro', at: 'lamps', title: 'Fluorescent lamp (top) and tungsten lamp', continuous: true, lines: S => [{ nm: 546.1 }, { nm: 435.8 }, { nm: 579.0 }, { nm: 404.7, i: .5 }] } },
    { id: 'id', title: 'Identify the unknown metal from its flame', where: 'Anywhere',
      tool: { type: 'choose', at: ['bench', 'burner', 'reagents', 'lamps', 'locker'], title: 'Which metal was in your unknown salt?', options: FLAME.map(f => ({ label: f[0], ok: true, effect: (S, api) => { if (f[1] !== S.v.salt[1]) api.deduct(2, RES, `Identified the unknown as ${f[0]}; it was ${S.v.salt[0]}`, `${S.v.salt[0]} gives a ${S.v.salt[2]} flame with lines near ${S.v.salt[3].join(', ')} nm.`); else api.praise('Correct identification.'); } })) } },
  ],
  results(S) {
    const pts = HG_LINES.map(([, nm]) => [Number(S.sheet['hg' + nm]), nm]).filter(p => p[0] > 0);
    if (pts.length < 2) return { calcs: {}, html: '<p class="bad">Not enough mercury positions recorded to draw a calibration line.</p>' };
    const n = pts.length, sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0), sxx = pts.reduce((a, p) => a + p[0] * p[0], 0), sxy = pts.reduce((a, p) => a + p[0] * p[1], 0);
    const k = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - k * sx) / n;
    const rows = H_LINES.slice(0, 3).map(([nh, c, nmT]) => { const mm = Number(S.sheet['h' + nh]); if (!(mm > 0)) return null; const lam = (b + k * mm) * 10; const wn = 1 / (lam * 1e-8); const R = wn / (1 / 4 - 1 / (nh * nh)); return { nh, c, lam, nmT, wn, R }; }).filter(Boolean);
    const Ravg = rows.reduce((a, r) => a + r.R, 0) / (rows.length || 1);
    return {
      calcs: rows.length ? { R: { value: Ravg, rel: .004, show: Math.round(Ravg) + ' cm⁻¹' } } : {},
      html: `<p>Your calibration line: λ (Å) = ${(b * 10).toFixed(0)} + ${(k * 10).toFixed(1)} × (scale mm)</p>
        <table class="tbl"><tr><th>Line</th><th>λ from graph (Å)</th><th>% error</th><th>ν̃ (cm⁻¹)</th><th>R<sub>H</sub> (cm⁻¹)</th></tr>${rows.map(r => `<tr><td>${r.c} (${r.nh}→2)</td><td>${r.lam.toFixed(0)}</td><td>${(Math.abs(r.lam - r.nmT * 10) / (r.nmT * 10) * 100).toFixed(2)}</td><td>${r.wn.toFixed(0)}</td><td>${r.R.toFixed(0)}</td></tr>`).join('')}</table>
        <p>Average experimental R<sub>H</sub>: <input class="numin" data-calc="R" placeholder="cm⁻¹"> cm⁻¹ <span data-out="R"></span> · % error vs 109,678: ${(Math.abs(Ravg - 109678) / 109678 * 100).toFixed(2)}%</p>`,
    };
  },
};

// ======================= BUNSEN BURNER TRAINER =======================
const burner = {
  title: 'Bunsen burner technique', expRef: 'gen',
  intro: 'Light, adjust and shut down a Bunsen burner the right way, with a TA watching. The burner is on your bench (Bench 6).',
  sheet: [],
  tasks: [
    { id: 'check', title: 'Check the hose for cracks and a tight fit at both ends', where: 'Your bench: Bunsen burner', burner: { doneLabel: 'Hose checked', check: (S, api) => { if (!S.v.hoseChecked) { api.toast('Use "Check hose & connections" first.', 'warn'); return false; } return true; } } },
    { ...lightBurner('Light the burner and adjust to a blue flame with an inner cone'), burner: { doneLabel: 'Flame is correct', check: (S, api) => { if (!S.burner.lit) { api.toast('Not lit.', 'warn'); return false; } if (S.burner.air < .35) { api.toast('Still yellow: open the air ports.', 'warn'); return false; } if (S.burner.air > .92) { api.toast('Too much air: the flame is lifting.', 'warn'); return false; } return true; } } },
    { id: 'hot', title: 'Where is the hottest part of the flame?', where: 'Anywhere',
      tool: { type: 'choose', at: ['burner', 'bench'], title: 'Hottest part of the flame', options: [
        { label: 'Just above the tip of the light-blue inner cone', ok: true },
        { label: 'Inside the inner cone', penalty: P(1, TECH, 'Wrong hottest region', 'The inner cone is unburned gas and air; combustion is most intense just above its tip.') },
        { label: 'At the very top of the flame', penalty: P(1, TECH, 'Wrong hottest region', 'The hottest point is just above the tip of the inner cone.') },
      ] } },
    burnerOff,
  ],
};

export const SCRIPTS = { 1: exp1, 2: exp2, 3: exp3, 4: exp4, 5: exp5, burner, open: OPEN };
