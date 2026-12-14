import { M, numericMC, sig, dp } from '../util.js';

// Relative binding affinities for Dowex 50WX8 (8% cross-linked sulfonic acid resin).
// PLACEHOLDER: standard published selectivity values for this resin type. Replace with the LEARN table when provided.
export const AFFINITY = [
  ['Li^+', 0.85], ['H^+', 1.0], ['Na^+', 2.0], ['NH4^+', 2.5], ['K^+', 2.5], ['Ag^+', 7.6],
  ['Mg^2+', 2.5], ['Zn^2+', 2.7], ['Cu^2+', 2.9], ['Ni^2+', 3.0], ['Ca^2+', 3.9], ['Sr^2+', 4.95], ['Pb^2+', 7.5], ['Ba^2+', 8.7],
];

const exp3 = {
  id: 3,
  code: 'Exp 3',
  title: 'Introduction to Chromatography',
  subtitle: 'Quantifying copper in solution with ion-exchange chromatography and titration',
  color: '#4a86c5',
  report: 'Modified formal report (report sheets + formal conclusion)',
  techniques: ['Volumetric pipette', 'Burette and titration', 'Ion-exchange column', 'pH paper'],
  examFocus: [
    'The 5 components of a chromatographic system, and what each is in this experiment',
    'How ion exchange works and what happens on the resin as the column runs',
    'How the resin is regenerated and reused',
    'Terms: eluate, eluent, elute, relative binding affinity',
    'Interpret a relative binding affinity table',
    'All calculations, including the scenario questions',
    'Common errors and their effect on the result',
  ],
  affinity: AFFINITY,
  terms: [
    ['Stationary phase', 'A solid, gel or immobilized liquid that stays put. Here: Dowex 50WX8 cation-exchange resin in the H⁺ form.'],
    ['Chromatographic bed', 'What holds the stationary phase: a column or a sheet. Here: the glass column.'],
    ['Mobile phase', 'The solvent that carries the sample through. Here: the aqueous sample and DI water rinses.'],
    ['Delivery system', 'The force that moves the mobile phase. Here: gravity.'],
    ['Detector', 'How you identify or quantify what elutes. Here: titration of the collected H⁺ with standardized NaOH (and pH paper to check the eluate).'],
    ['Resin', 'Small insoluble polymer particles with a charged coating that reversibly bind ions of the opposite charge.'],
    ['Binding affinity', 'How strongly an ion is attracted to the resin. Higher affinity ions displace lower affinity ions.'],
    ['Eluate', 'The solution leaving the column.'],
    ['Eluent', 'As defined in your manual: the sample loaded onto the column.'],
    ['Elute', 'The separation process itself, where substances are washed out of the column.'],
    ['Regeneration', 'Flushing the resin with an excess of concentrated acid (or salt) to push the original ions back onto every site so the resin can be reused.'],
  ],
  read: [
    { h: 'The idea in one sentence',
      body: `You can't titrate {Cu^2+} directly with NaOH, so you swap every copper ion for hydrogen ions on a resin column, collect the hydrogen ions that come out, and titrate those instead.` },
    { h: 'Five parts of any chromatography system',
      body: `<b>Stationary phase</b> (resin), <b>chromatographic bed</b> (glass column), <b>mobile phase</b> (water and sample), <b>delivery system</b> (gravity), <b>detector</b> (titration with NaOH). Components that interact weakly with the stationary phase move through fast; strongly attracted ones move slowly or stick. That difference is what separates a mixture.
      <br><br>Chromatography is grouped by bed shape (column vs planar/TLC), mobile phase (gas GC vs liquid LC) and separation mechanism (ion exchange IEC vs size exclusion SEC).` },
    { h: 'How ion exchange works',
      body: `The resin is a cross-linked polymer full of negatively charged sites. Cations stick to these sites; anions and neutral molecules pass straight through. Which cation wins a site depends on relative binding affinity. A water softener is the classic example:
      <div class="eq">2 R-{Na^+} + {Ca^2+} ⇌ {R2}-{Ca^2+} + 2 {Na^+}</div>
      One {Ca^2+} (2+ charge) takes the place of two {Na^+} ions. The reaction is reversible, so flushing with excess concentrated salt pushes the sodium back on and regenerates the resin.` },
    { h: 'What happens in your column',
      body: `The resin was soaked in strong acid so every site holds {H^+}, then rinsed until neutral. {Cu^2+} has a higher binding affinity than {H^+}, so as your sample passes through:
      <div class="eq">2 R-{H^+} + {Cu^2+} → {R2}-{Cu^2+} + 2 {H^+}</div>
      <b>Every copper ion releases two hydrogen ions.</b> Copper stays bound in the top 1-2 cm of resin, which turns blue there. You rinse with ~50 mL DI water (about the resin bed volume) to push every released {H^+} into your flask, then check one drop coming off the column (not from the flask) with pH paper. "Neutral" here means the same pH as DI water, usually 5.5 to 6, not pH 7.` },
    { h: 'Column technique',
      body: `<ul>
      <li>Keep 1-2 mm of liquid above the resin at all times. A dry bed cracks and channels, and liquid runs past the resin without exchanging.</li>
      <li>Add sample and water slowly down the inside wall so you don't disturb the bed.</li>
      <li>Run at about 1 drop per second so ions have time to exchange.</li>
      <li>Check the pH of a drop from the column tip, not the flask. The flask is supposed to be acidic; you want to know if acid is still coming off.</li>
      <li>When finished, fill the reservoir with DI water, close the stopcock and cover with Parafilm.</li>
      </ul>` },
    { h: 'The calculation',
      body: `<div class="eq">[{Cu^2+}] = [NaOH] × V<sub>NaOH</sub> × (1 mol {H^+} / 1 mol NaOH) × (1 mol {Cu^2+} / 2 mol {H^+}) ÷ 0.01000 L</div>
      Planning: the unknowns are 0.05 to 0.15 M. The worst case, 0.15 M, gives 0.15 × 0.01000 × 2 = 0.0030 mol {H^+}, needing 30 mL of 0.1 M NaOH. Your flask has to hold ~10 mL sample + ~50 mL rinse + ~30 mL titrant, so a 250 mL Erlenmeyer works.` },
    { h: 'Scenario questions',
      body: `<b>1. Waste treatment:</b> mass of {Na2S} per litre = [{Cu^2+}] × 1 L × (1 mol {S^2-}/1 mol {Cu^2+}) × 78.0452 g/mol.<br>
      <b>2. Mining:</b> convert mol/L to g/L with 63.55 g/mol. Profitable only if above 5 g/L.<br>
      <b>3. Algaecide:</b> 1 ppm = 1 mg/L in the pool. 1 mL product per L of pool means the product must contain 1 mg per mL = 1 g/L = 0.01574 mol/L. Water to add per litre of defective product = (C<sub>defective</sub> ÷ 0.01574 − 1) L.<br>
      All scenarios assume the only cations in the sample that displace {H^+} are copper ions, and that nothing else in the solution is acidic.` },
    { h: 'Errors and what they do',
      body: `<ul>
      <li><b>Rinsing with tap water:</b> {Ca^2+} and {Mg^2+} also displace {H^+}, so extra acid is collected and [{Cu^2+}] comes out too high. They also use up resin sites.</li>
      <li><b>Too little rinse water:</b> some {H^+} is still in the column, titration volume too small, [{Cu^2+}] too low.</li>
      <li><b>Resin not fully rinsed to neutral before the sample:</b> leftover acid from preparation ends up in the flask, [{Cu^2+}] too high.</li>
      <li><b>Column runs dry or bed disturbed:</b> channels form, some copper passes through without exchanging, [{Cu^2+}] too low.</li>
      <li><b>Forgetting the 2:1 ratio:</b> answer doubled.</li>
      </ul>` },
  ],
  steps: [
    { title: 'Drain the storage water to just above the resin', where: 'Bench, column',
      do: 'Remove the Parafilm, put a waste beaker under the column, open the stopcock and let the water drain until it is 1-2 mm above the resin. Close the stopcock. Test a drop of eluate with pH paper against DI water.',
      why: 'The resin must never dry out. Checking that the eluate matches DI water confirms there is no leftover acid from preparing the resin, which would be counted as copper.',
      record: 'pH of eluate vs DI water',
      scene: { vessel: 'column', liquid: { color: '#eef5f8', level: 0.85, toLevel: 0.42 }, resin: '#d9b97a' },
      zoom: { caption: 'Every negatively charged site on the resin holds an H⁺ ion.',
        species: [{ id: 'R', label: 'R⁻', color: '#d9b97a', n: 18, mode: 'lattice' }, { id: 'H', label: 'H⁺', color: '#ff9b8a', n: 18, mode: 'bound' }, { id: 'w', label: 'H₂O', color: '#9fd3ee', n: 10, mode: 'free' }], changes: [] } },
    { title: 'Load exactly 10.00 mL of sample', where: 'Bench, column',
      do: 'Record the bottle label info. Rinse the volumetric pipette with sample, then deliver 10.00 mL gently down the inner wall of the column. Swap the waste beaker for a 250 mL Erlenmeyer.',
      why: 'The sample volume must be exact because [Cu²⁺] is calculated per 10.00 mL. Pouring down the wall keeps the resin bed flat. The flask has to hold the sample, the rinse and the titrant.',
      record: 'Test solution label info; 10.00 mL sample',
      scene: { vessel: 'column', liquid: { color: '#bfe0f2', level: 0.55 }, resin: '#d9b97a', add: { color: '#7fbde0', pipette: true } },
      zoom: { caption: 'Blue Cu²⁺ ions and their anions enter the top of the resin.',
        species: [{ id: 'R', label: 'R⁻', color: '#d9b97a', n: 18, mode: 'lattice' }, { id: 'H', label: 'H⁺', color: '#ff9b8a', n: 18, mode: 'bound' }, { id: 'Cu', label: 'Cu²⁺', color: '#2e8fbf', n: 6, mode: 'free' }, { id: 'SO4', label: 'anion', color: '#e6d36a', n: 6, mode: 'free' }], changes: [] } },
    { title: 'Run the sample at 1 drop per second', where: 'Bench, column',
      do: 'Open the stopcock to about 1 drop per second. Close it when the liquid is 1-2 mm above the resin.',
      why: 'Slow flow gives each Cu²⁺ ion time to find a site and push off two H⁺. Copper binds in the top 1-2 cm, which turns blue.',
      record: 'Observation: blue band forms at top of resin',
      scene: { vessel: 'column', liquid: { color: '#bfe0f2', level: 0.55, toLevel: 0.42 }, resin: '#d9b97a', band: '#3a8fc4', drip: true },
      zoom: { caption: 'Cu²⁺ has a higher binding affinity than H⁺. Each Cu²⁺ takes two sites and releases two H⁺ into the mobile phase.',
        species: [{ id: 'R', label: 'R⁻', color: '#d9b97a', n: 18, mode: 'lattice' }, { id: 'H', label: 'H⁺', color: '#ff9b8a', n: 18, mode: 'bound' }, { id: 'Cu', label: 'Cu²⁺', color: '#2e8fbf', n: 6, mode: 'free' }, { id: 'Cub', label: 'Cu²⁺', color: '#2e8fbf', n: 0, mode: 'bound' }, { id: 'Hf', label: 'H⁺', color: '#ff9b8a', n: 0, mode: 'drain' }],
        changes: [{ from: 'Cu', to: 'Cub' }, { from: 'H', to: 'Hf', frac: 0.67 }] } },
    { title: 'Rinse with DI water in 5 mL portions', where: 'Bench, column',
      do: 'Add ~5 mL DI water, drain at 1 drop/s to 1-2 mm above the resin, and repeat until ~50 mL has passed through. Collect everything in the same flask.',
      why: 'The DI water acts like a plunger, pushing all released H⁺ out of the resin into your flask. ~50 mL is about the resin bed volume. Tap water would add Ca²⁺ and Mg²⁺ that release extra H⁺.',
      scene: { vessel: 'column', liquid: { color: '#eef5f8', level: 0.5, toLevel: 0.42 }, resin: '#d9b97a', band: '#3a8fc4', drip: true, add: { color: '#eef5f8' } },
      zoom: { caption: 'Water carries the free H⁺ ions down and out. The Cu²⁺ stays bound.',
        species: [{ id: 'R', label: 'R⁻', color: '#d9b97a', n: 18, mode: 'lattice' }, { id: 'Cub', label: 'Cu²⁺', color: '#2e8fbf', n: 6, mode: 'bound' }, { id: 'H', label: 'H⁺', color: '#ff9b8a', n: 12, mode: 'free' }, { id: 'Hf', label: 'H⁺', color: '#ff9b8a', n: 0, mode: 'drain' }],
        changes: [{ from: 'H', to: 'Hf' }] } },
    { title: 'Check a drop from the column tip', where: 'Bench',
      do: 'Touch one drop from the column tip (not from the flask) to pH paper and compare to DI water. If still acidic, rinse with another ~25 mL and check again.',
      why: 'The flask is supposed to be acidic; that is the H⁺ you are measuring. What you need to know is whether H⁺ is still coming off the column.',
      record: 'pH of final eluate drop',
      scene: { vessel: 'column', liquid: { color: '#eef5f8', level: 0.42 }, resin: '#d9b97a', band: '#3a8fc4', ph: true },
      zoom: { caption: 'Neutral here means the pH of DI water, about 5.5 to 6, because dissolved CO₂ makes DI water slightly acidic.',
        species: [{ id: 'w', label: 'H₂O', color: '#9fd3ee', n: 20, mode: 'free' }], changes: [] } },
    { title: 'Titrate the eluate with NaOH', where: 'Bench',
      do: 'Record the exact [NaOH] from the bottle. Add phenolphthalein to the flask and titrate to a faint pink lasting 30 s. Repeat the whole column run for 3 trials; volumes should agree within 0.5 mL.',
      why: 'Each mol of NaOH neutralizes 1 mol H⁺, and each mol Cu²⁺ released 2 mol H⁺. So mol Cu²⁺ = ½ × mol NaOH.',
      record: 'NaOH concentration; initial and final burette readings',
      scene: { vessel: 'erlenmeyer', liquid: { color: '#f3f5f6', to: '#f7c9dc', level: 0.4, toLevel: 0.5 }, burette: true, swirl: true },
      zoom: { caption: 'OH⁻ + H⁺ → H₂O. When the H⁺ runs out, phenolphthalein loses its proton and turns pink.',
        species: [{ id: 'H', label: 'H⁺', color: '#ff9b8a', n: 12, mode: 'free' }, { id: 'OH', label: 'OH⁻', color: '#dbe7ff', n: 12, mode: 'free' }, { id: 'w', label: 'H₂O', color: '#9fd3ee', n: 0, mode: 'free' }, { id: 'php', label: 'HIn', color: '#eeeeee', n: 3, mode: 'free' }, { id: 'phd', label: 'In⁻', color: '#ff5fa0', n: 0, mode: 'free' }],
        changes: [{ from: 'H', to: 'w' }, { from: 'OH', to: null }, { from: 'php', to: 'phd', delay: 0.85 }] } },
    { title: 'Store the column', where: 'Bench',
      do: 'After the third run, slowly fill the reservoir with DI water, check the stopcock is closed, cover with Parafilm and leave it at your bench.',
      why: 'The resin must stay wet. It can be regenerated later by flushing with excess strong acid, which pushes H⁺ back onto every site.',
      scene: { vessel: 'column', liquid: { color: '#eef5f8', level: 0.42, toLevel: 0.9 }, resin: '#d9b97a', band: '#3a8fc4', add: { color: '#eef5f8' } },
      zoom: { caption: 'Regeneration: a huge excess of H⁺ shifts the equilibrium back, kicking Cu²⁺ off the sites.',
        species: [{ id: 'R', label: 'R⁻', color: '#d9b97a', n: 18, mode: 'lattice' }, { id: 'Cub', label: 'Cu²⁺', color: '#2e8fbf', n: 6, mode: 'bound' }, { id: 'Cu', label: 'Cu²⁺', color: '#2e8fbf', n: 0, mode: 'drain' }, { id: 'H', label: 'H⁺', color: '#ff9b8a', n: 16, mode: 'free' }, { id: 'Hb', label: 'H⁺', color: '#ff9b8a', n: 0, mode: 'bound' }],
        changes: [{ from: 'Cub', to: 'Cu' }, { from: 'H', to: 'Hb', frac: 0.75 }] } },
  ],
  quiz: [
    { q: 'In this experiment, what is the stationary phase?', options: ['Cation-exchange resin (Dowex 50WX8) in the {H^+} form', 'The glass column', 'Deionized water', 'The NaOH titrant', 'The copper sample'], answer: 0, explain: 'The glass column is the chromatographic bed; water is the mobile phase.' },
    { q: 'What is the detector in this experiment?', options: ['Titration of the collected {H^+} with standardized NaOH', 'The glass column', 'Gravity', 'The resin', 'The stopcock'], answer: 0, explain: 'The detector is how you quantify what elutes. Here that is the acid-base titration.' },
    { q: 'What is the delivery system in this experiment?', options: ['Gravity', 'A pump', 'Vacuum', 'Capillary action', 'The pipette'], answer: 0, explain: 'Gravity pulls the mobile phase through the column.' },
    { q: 'How many moles of {H^+} are released for every mole of {Cu^2+} that binds to the resin?', options: ['2', '1', '½', '4', '0'], answer: 0, explain: 'Charge balance: one 2+ ion takes the place of two 1+ ions.' },
    { q: 'According to your manual, the eluate is:', options: ['The solution leaving the column', 'The sample loaded onto the column', 'The separation process', 'The resin', 'The rinse water before it enters the column'], answer: 0, explain: 'Eluate leaves; your manual defines eluent as the sample loaded; elute is the process.' },
    { q: 'Why must 1-2 mm of liquid stay above the resin at all times?', options: ['If the resin dries, cracks and channels form and solution bypasses the resin', 'To keep the stopcock lubricated', 'To prevent copper from oxidizing', 'So the pH stays neutral', 'To keep the column cool'], answer: 0, explain: 'A dry bed lets solution run through channels without exchanging.' },
    { q: 'Why is the pH of a drop from the column checked instead of the flask?', options: ['The flask is supposed to be acidic; you need to know if {H^+} is still coming off the column', 'The flask contains phenolphthalein', 'The flask pH is always neutral', 'pH paper can not reach into the flask', 'The drop is more concentrated'], answer: 0, explain: 'The collected solution is acidic by design. A neutral drop from the tip shows all released {H^+} is out.' },
    { q: 'What colour change happens in the resin during the run?', options: ['The top of the resin turns blue where {Cu^2+} binds', 'The whole resin turns pink', 'The resin turns black', 'The resin turns from blue to colourless', 'No colour change occurs'], answer: 0, explain: 'Hydrated copper ions are blue and stay bound in the top 1-2 cm of resin.' },
    { q: 'Anions such as {SO4^2-} in the sample:', options: ['Pass through the cation-exchange resin unhindered', 'Bind more strongly than {Cu^2+}', 'Displace the {H^+} ions', 'Turn the resin blue', 'Are trapped at the bottom of the column'], answer: 0, explain: 'The resin sites are negative, so they only attract cations.' },
    { q: 'How is the resin regenerated for reuse?', options: ['Flush with an excess of concentrated strong acid to put {H^+} back on every site', 'Rinse with tap water', 'Dry it in an oven', 'Flush with NaOH', 'Replace it, it can not be reused'], answer: 0, explain: 'Ion exchange is reversible. A large excess of {H^+} shifts the equilibrium back.' },
  ],
  test: [
    { type: 'odd', q: 'Choose the one INCORRECT statement about ion-exchange chromatography:', options: ['Ions with higher binding affinity displace ions with lower binding affinity', 'The resin sites are negatively charged in a cation-exchange resin', 'The exchange of ions is reversible', 'Anions bind to the cation-exchange resin and are removed from solution', 'A {Ca^2+} ion uses two binding sites on the resin'], answer: 3, explain: 'Anions are repelled by the negative sites and pass through unhindered.' },
    { type: 'odd', q: 'Choose the one CORRECT statement about errors in Experiment 3:', options: ['Rinsing with tap water gives a [{Cu^2+}] that is too low', 'Using too little rinse water gives a [{Cu^2+}] that is too high', 'Forgetting the 2:1 {H^+}:{Cu^2+} ratio doubles the calculated [{Cu^2+}]', 'Letting the resin run dry has no effect', 'A pH of 7 is required before the sample is loaded'], answer: 2, explain: 'If you treat mol NaOH as mol Cu, the answer is twice too big. Tap water gives a high result; too little rinse gives a low result; "neutral" means matches DI water, ~5.5-6.' },
    { q: 'An analyst rinses the column with tap water containing {Ca^2+} and {Mg^2+}. The calculated [{Cu^2+}] will be:', options: ['Too high', 'Too low', 'Unchanged', 'Zero', 'Too low only if Mg is present'], answer: 0, explain: '{Ca^2+} and {Mg^2+} bind more strongly than {H^+} and release extra {H^+}, which is titrated as if it came from copper.' },
    { q: 'Using a relative binding affinity table, which ion would be displaced from the resin by {Cu^2+}?', options: ['{H^+}', '{Ba^2+}', '{Pb^2+}', '{Ca^2+}', '{Sr^2+}'], answer: 0, explain: 'Copper can only displace ions with a lower binding affinity. {H^+} is lowest of these.' },
    { q: 'Which of these chromatography types is classified by its mechanism of separation?', options: ['Ion-exchange chromatography', 'Thin layer chromatography', 'Gas chromatography', 'Column chromatography', 'Liquid chromatography'], answer: 0, explain: 'Mechanism: ion exchange or size exclusion. Bed shape: column or TLC. Mobile phase: GC or LC.' },
    { q: 'Why is the sample added slowly down the inside wall of the column?', options: ['So the resin bed is not disturbed', 'To speed up the exchange', 'To avoid diluting the sample', 'To warm the solution', 'To prevent air bubbles in the burette'], answer: 0, explain: 'A disturbed bed lets solution bypass the resin.' },
    { q: 'The maximum unknown concentration is 0.15 M. What is the most 0.1 M NaOH you would need for one 10.00 mL sample?', options: ['30 mL', '15 mL', '60 mL', '7.5 mL', '1.5 mL'], answer: 0, explain: '0.15 mol/L × 0.01000 L × 2 = 0.0030 mol {H^+}; ÷ 0.1 mol/L = 0.030 L = 30 mL.' },
  ],
  gens: [
    rng => {
      const c = rng.range(0.05, 0.15), C = rng.range(0.095, 0.105);
      const V = c * 0.01 * 2 / C * 1000;
      return numericMC({ rng,
        q: `A 10.00 mL copper sample is run through the {H^+}-form resin. The eluate needs ${dp(V, 2)} mL of ${C.toFixed(4)} M NaOH. What is [{Cu^2+}]?`,
        correct: c, distractors: [c * 2, c / 2, C * V / 1000, c * 10],
        format: v => sig(v, 4), unit: 'mol/L',
        explain: `${C.toFixed(4)} mol/L × ${dp(V / 1000, 5)} L × (1 mol H⁺/1 mol OH⁻) × (1 mol Cu²⁺/2 mol H⁺) ÷ 0.01000 L = ${sig(c, 4)} mol/L.` });
    },
    rng => {
      const c = rng.range(0.05, 0.15);
      const m = c * M.Na2S;
      return numericMC({ rng,
        q: `Scenario 1: the waste solution contains ${sig(c, 4)} mol/L {Cu^2+}. What mass of {Na2S} (78.0452 g/mol) must be added per litre to precipitate all the copper as CuS?`,
        correct: m, distractors: [m * 2, c * M.Cu, m / 2, c * M.Na2S / 1000],
        format: v => sig(v, 4), unit: 'g',
        explain: `${sig(c, 4)} mol/L × 1 L × (1 mol S²⁻/1 mol Cu²⁺) × 78.0452 g/mol = ${sig(m, 4)} g per litre.` });
    },
    rng => {
      const c = rng.range(0.05, 0.15);
      const g = c * M.Cu;
      return numericMC({ rng,
        q: `Scenario 2: the ore test solution has [{Cu^2+}] = ${sig(c, 4)} mol/L. What is this in g/L?`,
        correct: g, distractors: [g / 2, c * M.CuSO4, g * 2, c / M.Cu],
        format: v => sig(v, 4), unit: 'g/L',
        explain: `${sig(c, 4)} mol/L × 63.55 g/mol = ${sig(g, 4)} g/L, which is ${g > 5 ? 'above' : 'below'} the 5 g/L threshold, so the site is ${g > 5 ? '' : 'not '}viable.` });
    },
    rng => {
      const c = rng.range(0.05, 0.15), target = 1e-3 / M.Cu * 1000; // mol/L
      const add = (c / target - 1);
      return numericMC({ rng,
        q: `Scenario 3: the defective algaecide is ${sig(c, 4)} mol/L {Cu^2+}. The target is ${sig(target, 4)} mol/L (1 mg/mL). How much water must be added to each litre of product?`,
        correct: add, distractors: [c / target, add / 1000, target / c, add * 2],
        format: v => sig(v, 3), unit: 'L',
        explain: `Moles in 1 L stay ${sig(c, 4)} mol. Final volume = ${sig(c, 4)} mol ÷ ${sig(target, 4)} mol/L = ${sig(c / target, 3)} L. Water to add = ${sig(c / target, 3)} − 1 = ${sig(add, 3)} L per litre.` });
    },
    rng => {
      const c = rng.range(0.05, 0.15), C = 0.1;
      const V = c * 0.01 * 2 / C * 1000;
      return numericMC({ rng,
        q: `If a 10.00 mL sample is ${sig(c, 3)} M {Cu^2+}, what volume of 0.100 M NaOH will the eluate need?`,
        correct: V, distractors: [V / 2, V * 2, c * 10, V * 10],
        format: v => sig(v, 3), unit: 'mL',
        explain: `mol H⁺ = ${sig(c, 3)} × 0.01000 × 2 = ${sig(c * 0.02, 3)} mol. V = ${sig(c * 0.02, 3)} ÷ 0.100 = ${sig(V / 1000, 3)} L = ${sig(V, 3)} mL.` });
    },
  ],
  faq: [
    ['Why not just titrate the copper solution directly?', 'Cu²⁺ is not an acid you can titrate cleanly with NaOH; adding NaOH would precipitate Cu(OH)₂. Swapping each Cu²⁺ for two H⁺ turns it into a simple strong acid titration.'],
    ['Why does DI water count as neutral at pH 5.5 to 6?', 'DI water absorbs CO₂ from the air, forming a little carbonic acid. You compare to DI water so you are only detecting acid released from the column.'],
    ['What if my three titration volumes differ by more than 0.5 mL?', 'The samples are identical, so the volumes should match. Check with your TA; you may need another trial.'],
    ['Why ~50 mL of rinse?', 'It is about the volume of the resin bed, enough to push all the released H⁺ out like a plunger. More is fine, just slower.'],
    ['How do I read a binding affinity table?', 'A higher number means the ion binds more strongly. An ion can displace any ion with a lower number. Cu²⁺ displaces H⁺ but would not displace Ba²⁺ or Pb²⁺.'],
  ],
};

export default exp3;
