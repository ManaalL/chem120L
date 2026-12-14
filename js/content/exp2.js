import { M, numericMC, sig, dp } from '../util.js';

const ACIDS = [
  ['Sulphamic acid', 97.09, 1], ['Benzoic acid', 122.13, 1], ['Oxalic acid (dihydrate)', 126.07, 2],
  ['Tartaric acid', 150.0, 2], ['Phthalic acid', 166.14, 2], ['Citric acid', 210.15, 3],
];

const exp2 = {
  id: 2,
  code: 'Exp 2',
  title: 'Titration as an Analysis Tool',
  subtitle: 'Standardizing NaOH and identifying an unknown solid acid',
  color: '#c2185b',
  report: 'Modified formal report (report sheets + formal introduction)',
  techniques: ['Weighing by difference', 'Quantitative transfer', 'Volumetric flask', 'Volumetric pipette', 'Burette and titration', 'Analytical balance'],
  examFocus: [
    'Acid-base theory: Brønsted-Lowry, strong vs weak, conjugate pairs',
    'Recognize the strong and weak acids and bases used',
    'Primary vs secondary standards; why NaOH must be standardized',
    'Mono-, di- and tri-protic acids',
    'All pre-lab and post-lab calculations (expect more calculations than theory)',
    'Predict how a procedural mistake changes the result',
  ],
  acids: ACIDS,
  terms: [
    ['Brønsted-Lowry acid', 'A proton ({H^+}) donor.'],
    ['Brønsted-Lowry base', 'A proton acceptor.'],
    ['Strong acid', 'Fully ionized in water. Examples in the manual: {HClO4}, {HNO3}, {HCl}, {H2SO4}.'],
    ['Weak acid', 'Partly ionized; less than 1% of acetic acid molecules transfer a proton in 1 M solution.'],
    ['Equivalence point', 'Acid and base have reacted in exact stoichiometric proportion; no excess reactant remains.'],
    ['End point', 'The point where the indicator colour changes permanently. A good indicator makes the end point match the equivalence point.'],
    ['Primary standard', 'A solid available at 100% purity that can be weighed and diluted precisely. Oxalic acid dihydrate is used here.'],
    ['Secondary standard', 'A solution whose concentration is found by titrating it against a primary standard. Your standardized NaOH is a secondary standard.'],
    ['Standardization', 'Determining the exact concentration of a solution by titrating it against a primary standard.'],
    ['Monoprotic / diprotic / triprotic', 'Gives up 1, 2 or 3 acidic protons per molecule.'],
    ['Weighing by difference', 'Weigh the container plus solid, pour some into the flask, weigh again; the difference is the sample mass. n samples need only n + 1 weighings.'],
  ],
  read: [
    { h: 'What you are doing and why',
      body: `You have an unknown solid acid from a list of six. If you know the mass of a sample and exactly how many moles of NaOH it takes to neutralize it, you can calculate its molar mass and match it to the table. The catch: you can't trust the NaOH concentration, so first you measure it (Part A), then use it (Part B).` },
    { h: 'Acid-base theory',
      body: `Brønsted-Lowry: an acid donates {H^+}, a base accepts it, and neutralization is the transfer. The stronger the acid, the weaker its conjugate base. Strong acids ({HCl}, {HNO3}, {H2SO4}, {HClO4}) ionize completely: a solution of HCl is basically all {H3O^+} and {Cl^-}. Weak acids like {CH3COOH} ionize less than 1%: the solution is mostly intact molecules.
      <br><br>Any reaction involving a strong acid or a strong base goes essentially to completion. That is why NaOH works for titrating weak acids: {HA} + {NaOH} → {NaA} + {H2O} runs to completion, even though it happens indirectly. As {OH^-} removes {H3O^+}, the weak acid ionizes a bit more to replace it (Le Chatelier).` },
    { h: 'Why NaOH has to be standardized',
      body: `Solid NaOH absorbs water and {CO2} from the air, so it always contains some {Na2CO3} and {NaHCO3}. Weighing it tells you nothing exact. Instead you titrate it against a <b>primary standard</b>: oxalic acid dihydrate, {H2C2O4·2H2O} (126.07 g/mol, the 2 waters count in the molar mass). It is very pure, crystalline and weighs reliably. It is diprotic:
      <div class="eq">{H2C2O4} + 2 {OH^-} → 2 {H2O} + {C2O4^2-}</div>
      Once you know the NaOH concentration exactly, it becomes a <b>secondary standard</b>.` },
    { h: 'Phenolphthalein and the end point',
      body: `While titrating a weak acid, pH stays fairly flat, then jumps near completion because the little acid left can't replace the {H3O^+} being used up. Phenolphthalein is itself a weak acid: colourless when protonated, pink when not. It changes over pH 8.0 to 10.0. The end point is a faint pink that lasts 30 seconds through the whole solution. Dark pink means you overshot.` },
    { h: 'Part A: Standardize the NaOH',
      body: `Calculate the mass for 100.00 mL of 0.1 M oxalic acid: 0.1 mol/L × 0.10000 L × 126.07 g/mol ≈ 1.26 g. Weigh about that on the top-loading balance (±0.2 g), then record the exact mass to 4 decimals on the analytical balance. Dissolve in ~50 mL DI water, quantitatively transfer into a rinsed 100 mL volumetric flask (rinse the beaker 3 × 10 mL), fill to the mark (last ~4 mL by dropper), stopper and mix 5 minutes.
      <br><br>Rinse the burette 3 times with NaOH, fill, run some out to clear air from the tip, read to 0.01 mL. Pipette 10.00 mL oxalic acid into a 125 mL Erlenmeyer, add 1 drop phenolphthalein, titrate to faint pink. Need three trials within 1.0 mL.` },
    { h: 'Part B: Titrate the unknown',
      body: `Weigh ~0.90 g unknown on the top-loading balance, then use weighing by difference on the analytical balance to put ~0.3 g into each of three 250 mL Erlenmeyers. The flasks can be wet; only the weighing beaker must be dry. Add ~100 mL water (warm if needed), 2 drops phenolphthalein, titrate to faint pink lasting 30 s with vigorous swirling. All solid must be dissolved by the end point.
      <br><br>Since you don't know if the acid is mono-, di- or triprotic, calculate the molar mass all three ways and see which matches Table 2.` },
    { h: 'Unit analysis is required',
      body: `CHEM 120L discourages {C1V1} = {C2V2}. Every calculation is one or two lines with units that cancel. TAs deduct marks each time you don't use it and stop marking after the second line.
      <div class="eq">[NaOH] = (m<sub>oxalic</sub> ÷ 126.07 g/mol ÷ 0.10000 L) × 0.01000 L × (2 mol NaOH / 1 mol acid) ÷ V<sub>NaOH</sub></div>
      <div class="eq">Molar mass = m<sub>sample</sub> ÷ ( [NaOH] × V<sub>NaOH</sub> × (1 mol acid / n mol NaOH) )</div>` },
    { h: 'How mistakes move your answer',
      body: `Work through the chain: what does the mistake do to the volume read? How does that volume enter the formula?
      <ul>
      <li>Burette rinsed with water instead of NaOH: titrant diluted, more volume needed. Part A: [NaOH] calculated too low.</li>
      <li>Overshooting the end point in Part A: V too big, [NaOH] too low. In Part B: V too big, moles of acid too high, molar mass too low.</li>
      <li>Losing oxalic acid during transfer, or filling the volumetric flask past the mark: real oxalic concentration lower than you think, less NaOH used, [NaOH] calculated too high, which then makes Part B molar masses too low.</li>
      <li>Wet Erlenmeyer flask or adding extra water to the flask: no effect. Moles of acid don't change.</li>
      <li>Air bubble in burette tip that escapes during titration: volume read is bigger than volume delivered.</li>
      </ul>` },
  ],
  steps: [
    { title: 'Calculate and weigh the oxalic acid', where: 'Top-loading balance, then analytical balance',
      do: 'Calculate the mass for 100.00 mL of 0.1 M H2C2O4·2H2O (~1.26 g). Weigh roughly on the top-loader into a 50 mL beaker, then tare a 100 mL beaker on the analytical balance, transfer the solid into it and record the mass to 4 decimals.',
      why: 'The top-loader is fast but only reads to 0.01 g. The concentration of your primary standard sets the accuracy of everything after it, so the exact mass comes from the analytical balance.',
      record: 'Mass of oxalic acid dihydrate (4 decimals)',
      scene: { vessel: 'balance', solid: { kind: 'powder', color: '#f7f7f7', amount: 0.5 }, readout: '1.2643 g' },
      zoom: { caption: 'Oxalic acid dihydrate crystals: each H₂C₂O₄ packs with 2 water molecules, so 126.07 g/mol includes the water.',
        species: [{ id: 'ox', label: 'H₂C₂O₄', color: '#f2f2f2', n: 12, mode: 'lattice' }, { id: 'w', label: 'H₂O', color: '#9fd3ee', n: 12, mode: 'lattice' }], changes: [] } },
    { title: 'Dissolve and transfer quantitatively', where: 'Bench',
      do: 'Dissolve in ~50 mL DI water. Rinse the volumetric flask with 3 × 10 mL DI water. Pour in the solution, then rinse the beaker 3 times with 10 mL portions and add every rinse to the flask.',
      why: 'Any oxalic acid left in the beaker means the flask has fewer moles than your mass says. That error carries into every NaOH concentration and every molar mass after.',
      scene: { vessel: 'volflask', liquid: { color: '#eef5f8', level: 0.2, toLevel: 0.6 }, add: { color: '#eef5f8' } },
      zoom: { caption: 'Every oxalic acid molecule from the beaker has to end up in the flask.',
        species: [{ id: 'ox', label: 'H₂C₂O₄', color: '#f2f2f2', n: 12, mode: 'free' }, { id: 'w', label: 'H₂O', color: '#9fd3ee', n: 24, mode: 'free' }], changes: [] } },
    { title: 'Fill to the mark and mix', where: 'Bench',
      do: 'Add water until the bottom of the meniscus sits exactly on the calibration line. Use a dropper for the last ~4 mL. Stopper and shake for 5 minutes.',
      why: 'The volume must be exactly 100.00 mL. Going past the mark dilutes the standard and you can not fix it by pouring some out. Mixing makes the 10.00 mL you pipette later representative of the whole.',
      record: 'Volume 100.00 mL (volumetric flask)',
      scene: { vessel: 'volflask', liquid: { color: '#eef5f8', level: 0.6, toLevel: 0.92 }, add: { color: '#eef5f8', dropper: true } },
      zoom: { caption: 'After mixing, the molecules are evenly spread: any 10.00 mL holds exactly one tenth of the moles.',
        species: [{ id: 'ox', label: 'H₂C₂O₄', color: '#f2f2f2', n: 14, mode: 'free' }, { id: 'w', label: 'H₂O', color: '#9fd3ee', n: 30, mode: 'free' }], changes: [] } },
    { title: 'Rinse and fill the burette with NaOH', where: 'Bench',
      do: 'Rinse the burette 3 times with a few mL of NaOH, coating all the inside. Fill near zero with a funnel, then remove the funnel. Run some out to clear the air from the tip. Read the initial volume to 0.01 mL with a backing card, eye level with the meniscus.',
      why: 'Water left inside would dilute the NaOH. An air bubble in the tip that escapes during titration gets counted as delivered volume. The funnel can drip in extra solution if left on.',
      record: 'Initial burette reading (2 decimals)',
      scene: { vessel: 'burette', liquid: { color: '#f5f7f8', level: 0.95 } },
      zoom: { caption: 'NaOH is a strong base: in solution it is entirely Na⁺ and OH⁻.',
        species: [{ id: 'Na', label: 'Na⁺', color: '#c9b6e4', n: 12, mode: 'free' }, { id: 'OH', label: 'OH⁻', color: '#f0f0f0', n: 12, mode: 'free' }], changes: [] } },
    { title: 'Pipette 10.00 mL of oxalic acid', where: 'Bench',
      do: 'Rinse the pipette twice with the oxalic acid solution. Draw it above the mark with the bulb, seal with your finger, drain to the mark, touch off, then let it drain by gravity into a 125 mL Erlenmeyer. Wait 5 s, touch off. Do not blow it out.',
      why: 'The pipette is calibrated to deliver 10.00 mL by gravity with a small drop left in the tip. Blowing that out delivers too much.',
      record: 'Volume of oxalic acid: 10.00 mL',
      scene: { vessel: 'erlenmeyer', liquid: { color: '#eef5f8', level: 0.0, toLevel: 0.15 }, add: { color: '#eef5f8', pipette: true } },
      zoom: { caption: 'Exactly one tenth of the oxalic acid moles is now in the flask.',
        species: [{ id: 'ox', label: 'H₂C₂O₄', color: '#f2f2f2', n: 10, mode: 'free' }, { id: 'w', label: 'H₂O', color: '#9fd3ee', n: 20, mode: 'free' }], changes: [] } },
    { title: 'Titrate to a faint pink', where: 'Bench',
      do: 'Add 1 drop phenolphthalein. Titrate quickly at first while swirling, then drop by drop. Rinse the walls with DI water near the end. Stop at the first faint pink that lasts 30 seconds. Read the final volume.',
      why: 'Near the end point one drop changes the colour. Rinsing the walls brings back drops of acid or base stuck on the glass. Water added does not change the moles, so it does not affect the result.',
      record: 'Final burette reading (2 decimals); colour at end point',
      scene: { vessel: 'erlenmeyer', liquid: { color: '#f3f5f6', to: '#f7c9dc', level: 0.15, toLevel: 0.3 }, burette: true, swirl: true },
      zoom: { caption: 'OH⁻ strips protons from oxalic acid. When the acid runs out, OH⁻ strips phenolphthalein instead, and its deprotonated form is pink.',
        species: [{ id: 'ox', label: 'H₂C₂O₄', color: '#f2f2f2', n: 8, mode: 'free' }, { id: 'OH', label: 'OH⁻', color: '#dbe7ff', n: 16, mode: 'free' }, { id: 'w', label: 'H₂O', color: '#9fd3ee', n: 0, mode: 'free' }, { id: 'ox2', label: 'C₂O₄²⁻', color: '#f6e7a1', n: 0, mode: 'free' }, { id: 'php', label: 'HIn', color: '#eeeeee', n: 3, mode: 'free' }, { id: 'phd', label: 'In⁻', color: '#ff5fa0', n: 0, mode: 'free' }],
        changes: [{ from: 'ox', to: 'ox2' }, { from: 'OH', to: 'w', frac: 0.9 }, { from: 'php', to: 'phd', delay: 0.85 }] } },
    { title: 'Weigh the unknown by difference', where: 'Analytical balance',
      do: 'Weigh the beaker of ~0.9 g unknown (use a paper strap). Tip about a third into flask 1, reweigh. Repeat for flasks 2 and 3. Four weighings give three samples.',
      why: 'Only n + 1 weighings for n samples, and the receiving flasks can be wet because they never touch the balance. Different sample masses also help: a larger mass should take a larger volume, which catches mix-ups.',
      record: 'Mass of beaker + sample before and after each transfer (4 decimals); unknown #',
      scene: { vessel: 'balance', solid: { kind: 'powder', color: '#f4f1e8', amount: 0.4 }, readout: '24.6189 g' },
      zoom: { caption: 'Mass in the flask = mass before − mass after.',
        species: [{ id: 'HA', label: 'HₙA', color: '#f4f1e8', n: 16, mode: 'lattice' }], changes: [] } },
    { title: 'Titrate the unknown', where: 'Bench',
      do: 'Add ~100 mL water to each flask (warm gently if needed), add 2 drops phenolphthalein and titrate to faint pink lasting 30 s with vigorous swirling. All solid must be dissolved at the end point.',
      why: 'Undissolved acid can not react yet, so you would stop early and get too few moles of acid and too high a molar mass.',
      record: 'Initial and final burette readings for each trial',
      scene: { vessel: 'erlenmeyer', liquid: { color: '#f3f5f6', to: '#f7c9dc', level: 0.4, toLevel: 0.5 }, burette: true, swirl: true },
      zoom: { caption: 'Each acidic proton uses one OH⁻. A diprotic acid uses twice as much NaOH per mole as a monoprotic acid.',
        species: [{ id: 'HA', label: 'H₂A', color: '#f4f1e8', n: 8, mode: 'free' }, { id: 'OH', label: 'OH⁻', color: '#dbe7ff', n: 16, mode: 'free' }, { id: 'A', label: 'A²⁻', color: '#f6e7a1', n: 0, mode: 'free' }, { id: 'w', label: 'H₂O', color: '#9fd3ee', n: 0, mode: 'free' }],
        changes: [{ from: 'HA', to: 'A' }, { from: 'OH', to: 'w', frac: 1 }] } },
  ],
  quiz: [
    { q: 'Why can a standard NaOH solution not be made by weighing solid NaOH accurately?', options: ['Solid NaOH absorbs water and {CO2} from the air, so its mass is not pure NaOH', 'NaOH does not dissolve completely in water', 'NaOH is a weak base', 'NaOH reacts with glass volumetric flasks', 'NaOH has too low a molar mass to weigh'], answer: 0, explain: 'It contains varying amounts of water, {Na2CO3} and {NaHCO3}, so it can not be a primary standard.' },
    { q: 'Which property is NOT required of a primary standard?', options: ['It must be a strong acid', 'Available in 100% purity', 'Can be weighed with great precision', 'Stable so its mass does not change in air', 'Its accuracy determines the accuracy of the analysis'], answer: 0, explain: 'Oxalic acid is a weak acid and is an excellent primary standard.' },
    { q: 'Oxalic acid is diprotic. How many moles of NaOH react with 0.00100 mol of oxalic acid?', options: ['0.00200 mol', '0.00100 mol', '0.000500 mol', '0.00300 mol', '0.0100 mol'], answer: 0, explain: '{H2C2O4} + 2{OH^-} → 2{H2O} + {C2O4^2-}.' },
    { q: 'Over what pH range does phenolphthalein change colour?', options: ['8.0 to 10.0', '3.1 to 4.4', '6.0 to 7.6', '4.2 to 6.3', '11.0 to 12.5'], answer: 0, explain: 'Colourless when protonated, pink when deprotonated, changing between pH 8.0 and 10.0.' },
    { q: 'Which of these is a STRONG acid?', options: ['{HNO3}', '{CH3COOH}', '{H2CO3}', '{H3PO4}', '{HCN}'], answer: 0, explain: 'From Table 1, the strong acids are above {H3O^+}: {HClO4}, {HNO3}, {HCl}, {H2SO4}.' },
    { q: 'The end point of a titration is:', options: ['The point where the indicator colour changes permanently', 'The point where moles of acid and base are exactly equal', 'The point where the burette is empty', 'The point where pH equals 7', 'The point where the solution starts to warm up'], answer: 0, explain: 'The equivalence point is the exact stoichiometric point; the end point is what you observe.' },
    { q: 'Why is the burette rinsed with NaOH solution rather than only with DI water before filling?', options: ['Water left inside would dilute the NaOH and change its concentration', 'NaOH cleans grease off the glass', 'DI water reacts with NaOH', 'It removes air bubbles from the tip', 'It calibrates the burette'], answer: 0, explain: 'Rinsing with the titrant replaces any water film with solution of the same concentration.' },
    { q: 'What is the main advantage of weighing by difference for three samples?', options: ['Only four weighings are needed and the receiving flasks do not need to be dry', 'It gives exactly the same mass in each flask', 'It removes the need for an analytical balance', 'It makes the acid dissolve faster', 'It lets you skip recording masses'], answer: 0, explain: 'n + 1 weighings for n samples, and only the weighing beaker must be dry.' },
    { q: 'Why does the molar mass of oxalic acid dihydrate (126.07 g/mol) include 2 water molecules?', options: ['The solid weighed contains 2 waters per acid molecule, so they are part of its mass', 'The water reacts with NaOH', 'It is a mistake in the manual', 'Water is produced in the titration', 'The waters are acidic protons'], answer: 0, explain: 'You weigh the crystal, and the crystal contains water of hydration.' },
    { q: 'Which glassware is used to deliver exactly 10.00 mL of oxalic acid into the titration flask?', options: ['Volumetric (transfer) pipette', '10 mL graduated cylinder', '10 mL beaker', 'Burette', 'Dropper'], answer: 0, explain: 'The volumetric pipette delivers a fixed volume to ±0.01-0.02 mL. A graduated cylinder only reads to ±0.1 mL.' },
  ],
  test: [
    { type: 'odd', q: 'Choose the one INCORRECT statement about titration technique in Experiment 2:', options: ['The burette should be read to the nearest 0.01 mL', 'The burette is rinsed with the titrant before filling', 'Rinsing the inside walls of the Erlenmeyer with DI water near the end point changes the moles of acid and should be avoided', 'The end point is a faint pink that persists for 30 seconds', 'Air must be removed from the burette tip before the initial reading'], answer: 2, explain: 'Adding water changes volume, not moles, so rinsing the walls has no effect on the result and is recommended.' },
    { type: 'odd', q: 'Choose the one CORRECT statement:', options: ['A weak acid can not be titrated with NaOH because the reaction does not go to completion', 'A solution of HCl contains mostly HCl molecules', 'The stronger an acid, the weaker its conjugate base', 'The Erlenmeyer flasks used for weighing by difference must be completely dry', 'Phenolphthalein is pink in acidic solution'], answer: 2, explain: 'Strength of an acid is inversely related to the strength of its conjugate base. Reactions with a strong base go to completion even with weak acids.' },
    { q: 'A student overshoots the end point (dark pink) during Part B. The calculated molar mass of the unknown will be:', options: ['Too low', 'Too high', 'Unchanged', 'Too high only if the acid is diprotic', 'Impossible to predict'], answer: 0, explain: 'Extra NaOH volume means more moles of acid calculated; molar mass = mass ÷ moles, so it comes out too low.' },
    { q: 'During Part A the student loses a few drops of oxalic acid solution while transferring it to the volumetric flask. The calculated NaOH concentration will be:', options: ['Too high', 'Too low', 'Unchanged', 'Too high, then corrected in Part B', 'Unaffected because the flask is filled to the mark'], answer: 0, explain: 'The true oxalic acid concentration is lower than calculated, so less NaOH is needed. Assumed moles ÷ smaller volume gives a [NaOH] that is too high.' },
    { q: 'The student adds an extra 20 mL of DI water to the unknown acid flask before titrating. The calculated molar mass will be:', options: ['Unchanged', 'Too high', 'Too low', 'Too high only for triprotic acids', 'Too low because the solution is more dilute'], answer: 0, explain: 'Moles of acid do not change with dilution, so the moles of NaOH needed are the same.' },
    { q: 'If the burette is rinsed only with DI water before filling with NaOH in Part A, the calculated [NaOH] will be:', options: ['Too low', 'Too high', 'Unchanged', 'Exactly double', 'Too high if the flask is wet'], answer: 0, explain: 'The titrant is diluted, so more volume is needed for the same moles of oxalic acid; dividing by a larger volume gives a lower [NaOH].' },
    { q: 'Which pair is a conjugate acid-base pair?', options: ['{NH4^+} / {NH3}', '{HCl} / {NaOH}', '{H2SO4} / {SO4^2-}', '{H3O^+} / {OH^-}', '{H2CO3} / {CO3^2-}'], answer: 0, explain: 'Conjugate pairs differ by exactly one {H^+}.' },
    { q: 'A diprotic acid sample requires 24.50 mL of NaOH. If a student wrongly assumes it is monoprotic, the calculated molar mass will be:', options: ['Half of the true value', 'Double the true value', 'The same as the true value', 'One third of the true value', 'Four times the true value'], answer: 0, explain: 'Assuming monoprotic doubles the moles of acid (1 acid per NaOH instead of ½), which halves the molar mass.' },
  ],
  gens: [
    rng => {
      const C = rng.pick([0.1000, 0.1000, 0.08, 0.12]), V = 100.00;
      const m = C * V / 1000 * M.oxalicDihydrate;
      return numericMC({ rng,
        q: `What mass of oxalic acid dihydrate ({H2C2O4·2H2O}, 126.07 g/mol) is needed to make ${dp(V, 2)} mL of ${C.toFixed(4)} M solution?`,
        correct: m, distractors: [C * V / 1000 * 90.03, C * V * M.oxalicDihydrate, m * 2, m / 2],
        format: v => sig(v, 4), unit: 'g',
        explain: `${C.toFixed(4)} mol/L × 0.1000 L × 126.07 g/mol = ${sig(m, 4)} g. Use the dihydrate molar mass (126.07), not anhydrous oxalic acid (90.03).` });
    },
    rng => {
      const m = rng.range(1.20, 1.32), V = rng.range(18.5, 22.5);
      const cOx = m / M.oxalicDihydrate / 0.1;
      const cNa = cOx * 0.01 * 2 / (V / 1000);
      return numericMC({ rng,
        q: `${dp(m, 4)} g of {H2C2O4·2H2O} is dissolved to 100.00 mL. A 10.00 mL aliquot needs ${dp(V, 2)} mL of NaOH to reach the end point. What is [NaOH]?`,
        correct: cNa, distractors: [cNa / 2, cNa * 10, m / M.oxalicDihydrate / (V / 1000), cOx],
        format: v => sig(v, 4), unit: 'M',
        explain: `[oxalic] = ${dp(m, 4)} g ÷ 126.07 g/mol ÷ 0.10000 L = ${sig(cOx, 4)} M. [NaOH] = ${sig(cOx, 4)} mol/L × 0.01000 L × (2 mol NaOH/1 mol acid) ÷ ${dp(V / 1000, 5)} L = ${sig(cNa, 4)} M.` });
    },
    rng => {
      const acid = rng.pick(ACIDS), C = rng.range(0.095, 0.105), m = rng.range(0.27, 0.33);
      const V = m / acid[1] * acid[2] / C * 1000 * rng.range(0.997, 1.003);
      const MM = n => m / (C * V / 1000 / n);
      return numericMC({ rng,
        q: `A ${dp(m, 4)} g sample of an unknown ${['', 'monoprotic', 'diprotic', 'triprotic'][acid[2]]} acid requires ${dp(V, 2)} mL of ${C.toFixed(4)} M NaOH. What is its molar mass?`,
        correct: MM(acid[2]), distractors: [MM(1), MM(2), MM(3), MM(acid[2]) / 1000].filter((v, i) => i + 1 !== acid[2]),
        format: v => sig(v, 4), unit: 'g/mol',
        explain: `mol acid = ${C.toFixed(4)} mol/L × ${dp(V / 1000, 5)} L × (1 mol acid/${acid[2]} mol NaOH) = ${sig(C * V / 1000 / acid[2], 4)} mol. Molar mass = ${dp(m, 4)} g ÷ that = ${sig(MM(acid[2]), 4)} g/mol, which matches ${acid[0]} (${acid[1]}).` });
    },
    rng => {
      const acid = rng.pick(ACIDS), C = 0.1000 + rng.range(-0.004, 0.004), m = rng.range(0.28, 0.32);
      const V = m / acid[1] * acid[2] / C * 1000;
      const opts = ACIDS.map(a => a[0]);
      return { q: `A ${dp(m, 4)} g sample of unknown acid requires ${dp(V, 2)} mL of ${C.toFixed(4)} M NaOH. Calculating the molar mass as mono-, di- and triprotic, which acid in Table 2 is it?`,
        options: opts, answer: opts.indexOf(acid[0]), calc: true,
        explain: `Mono: ${sig(m / (C * V / 1000), 4)}, di: ${sig(m / (C * V / 1000 / 2), 4)}, tri: ${sig(m / (C * V / 1000 / 3), 4)} g/mol. Only one of these matches an acid with that number of protons: ${acid[0]}, ${acid[1]} g/mol, ${acid[2]} acidic proton(s).` };
    },
    rng => {
      const ini = rng.range(0.3, 2.5), del = rng.range(18, 26);
      return numericMC({ rng,
        q: `The initial burette reading is ${dp(ini, 2)} mL and the final reading is ${dp(ini + del, 2)} mL. What volume was delivered, written correctly?`,
        correct: del, distractors: [],
        format: v => dp(v, 2), unit: 'mL',
        explain: `${dp(ini + del, 2)} − ${dp(ini, 2)} = ${dp(del, 2)} mL. Burette readings are to 0.01 mL, so the volume keeps 2 decimals.` });
    },
  ],
  faq: [
    ['Why do I calculate molar mass three times?', 'You do not know how many acidic protons the unknown has. Each assumption gives a different molar mass. Only one of the three will match an acid in Table 2 with that same number of protons.'],
    ['Does it matter if my three samples have different masses?', 'No, and it can help. A bigger mass should take a bigger volume, which lets you catch mixed-up flasks. Just keep them close so the first titration tells you roughly what volume to expect next.'],
    ['Why 30 seconds of pink?', 'Near the end point a pink flash can fade as the swirling brings unreacted acid into contact. Pink that lasts 30 s through the whole solution means the acid is really used up.'],
    ['Why not just use C1V1 = C2V2?', 'The course requires unit analysis so units cancel and you catch your own errors. TAs deduct marks if you do not use it.'],
    ['Why is phenolphthalein the right indicator here?', 'A weak acid titrated with strong base has an equivalence point above pH 7. Phenolphthalein changes between pH 8 and 10, right in the steep jump.'],
  ],
};

export default exp2;
