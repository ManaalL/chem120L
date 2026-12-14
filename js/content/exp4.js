import { M, numericMC, sig, dp } from '../util.js';

const DENS_AC2O = 1.08; // g/mL, acetic anhydride

const exp4 = {
  id: 4,
  code: 'Exp 4',
  title: 'Synthesis of Acetaminophen',
  subtitle: 'One-step organic synthesis, isolation, recrystallization and melting point',
  color: '#2e7d4f',
  report: 'Modified formal report (report sheets + formal introduction)',
  techniques: ['Water bath on a hot plate', 'Vacuum filtration', 'Recrystallization', 'Melting point (MelTemp)', 'Top-loading balance'],
  examFocus: [
    'Expect more theory than calculations',
    'Terms: synthesis, isolation, purification, amide, amine, saturation, supersaturation, solubility, precipitation',
    'Techniques: recrystallization, vacuum filtration, melting point',
    'The reaction and the steps of the experiment',
    'Theoretical yield and percent yield',
    'What affects purity and yield, and what a procedural error does to each',
    'Use melting point data to assess a product',
  ],
  terms: [
    ['Synthesis', 'Making a more complex molecule from simpler ones. Here: acetylating p-aminophenol with acetic anhydride.'],
    ['Isolation', 'Separating the desired product from the mixture or solvent it is in. Here: precipitating crude acetaminophen in an ice bath and collecting it by vacuum filtration.'],
    ['Purification', 'Removing impurities from the product. Here: recrystallization from water.'],
    ['Amine', 'A functional group with nitrogen bonded to hydrogens and/or carbons, like the –NH₂ on p-aminophenol.'],
    ['Amide', 'Nitrogen bonded to a C=O carbon. Acetaminophen has an amide group formed from the amine.'],
    ['Solubility', 'The maximum amount of solute that dissolves in a given amount of solvent at a given temperature. For acetaminophen in water it rises a lot with temperature.'],
    ['Saturation', 'A solution holding the maximum amount of solute it can at that temperature.'],
    ['Supersaturation', 'A solution temporarily holding more solute than its solubility allows. Unstable; crystals form once nucleation starts.'],
    ['Precipitation', 'A solid forming and coming out of solution.'],
    ['Induce precipitation', 'Starting crystal formation in a supersaturated solution, for example by scratching the flask with a glass rod to create nucleation sites.'],
    ['Ice bath', 'Ice and water mixture used to lower the temperature, which lowers solubility so more product crystallizes.'],
    ['Recrystallization', 'Dissolve impure solid in a minimum of hot solvent, cool slowly and undisturbed so pure crystals form while impurities stay dissolved.'],
  ],
  read: [
    { h: 'The reaction',
      body: `<div class="eq">p-aminophenol ({C6H7NO}) + acetic anhydride ({C4H6O3}) → acetaminophen ({C8H9NO2}) + acetic acid ({CH3COOH})</div>
      The amine group of p-aminophenol attacks acetic anhydride and becomes an amide. That is called acetylation. The by-product is acetic acid. Molar masses: p-aminophenol 109.13, acetic anhydride 102.09 (density ≈ 1.08 g/mL), acetaminophen 151.16 g/mol.
      <br><br><b>Safety:</b> acetic anhydride is corrosive and burns skin and eyes. Wear gloves, measure it in the fume hood with a dry graduated cylinder.` },
    { h: 'Synthesis, isolation, purification',
      body: `<b>Synthesis:</b> p-aminophenol and water are heated in a 65-75 °C water bath for 5 min, then 4.0 mL acetic anhydride is added and heated 5 more minutes until the solution is clear.
      <br><b>Isolation:</b> cool at room temperature with stirring, then in an ice bath without stirring so crude acetaminophen precipitates. Scratch if nothing forms after 10 min. Collect by vacuum filtration with a little cold DI water, dry under vacuum 5 min. Save a little crude for melting point.
      <br><b>Purification:</b> recrystallize the crude solid from water (10.0 mL per gram), heat to 85-90 °C to dissolve, cool slowly and undisturbed, then ice bath. Vacuum filter, dry, weigh.` },
    { h: 'Why recrystallization works',
      body: `Acetaminophen is much more soluble in hot water than cold. Dissolve it in the <b>minimum</b> amount of hot solvent and you get a nearly saturated hot solution. As it cools, solubility drops, the solution becomes supersaturated and acetaminophen crystallizes. The small amount of impurities stays dissolved because their solutions never become saturated.
      <br><br>Cooling slowly and without stirring matters: crystals that grow slowly build an orderly lattice that excludes impurities. Fast cooling traps impurities inside. Too much solvent means lots of product stays dissolved even when cold, so your yield drops. Rinsing with <b>cold</b> solvent prevents dissolving the crystals you just made.` },
    { h: 'Melting point tells you purity',
      body: `Pure acetaminophen melts at about 169-170 °C over a narrow range. Impurities disrupt the crystal lattice, so an impure solid melts <b>lower</b> and over a <b>wider range</b>. Your crude product should melt lower and broader than your recrystallized product. A small range close to the literature value means a pure product. Wet product also melts low and broad.` },
    { h: 'Calculations',
      body: `Limiting reactant: compare moles.
      <div class="eq">n(p-AP) = 3.00 g ÷ 109.13 g/mol = 0.0275 mol</div>
      <div class="eq">n(Ac₂O) = 4.0 mL × 1.08 g/mL ÷ 102.09 g/mol = 0.0423 mol</div>
      The ratio is 1:1, so p-aminophenol is limiting. Theoretical yield = 0.0275 mol × 151.16 g/mol = 4.16 g. Percent yield = pure mass ÷ theoretical × 100%. Tablets: pure mass ÷ 0.325 g per tablet, rounded down.` },
    { h: 'What lowers yield or purity',
      body: `<ul>
      <li><b>Too much recrystallization water:</b> more product stays dissolved, yield low.</li>
      <li><b>Stirring or swirling during cooling, or cooling too fast:</b> small impure crystals, lower and broader melting point.</li>
      <li><b>Rinsing crystals with warm water:</b> dissolves product, yield low.</li>
      <li><b>Product not dry when weighed:</b> yield too high, melting point low and broad.</li>
      <li><b>Water bath too cool:</b> incomplete reaction, unreacted p-aminophenol, low yield and impure.</li>
      <li><b>Wet graduated cylinder for acetic anhydride:</b> water hydrolyzes some anhydride to acetic acid, less reagent available.</li>
      <li>Some yield is always lost in recrystallization, because some acetaminophen stays dissolved in the cold water. That is the price of purity.</li>
      </ul>` },
  ],
  steps: [
    { title: 'Set up the water bath', where: 'Bench, hot plate',
      do: 'As soon as you arrive, put ~250 mL DI water in a 400 mL beaker on the hot plate. Heat on high to get there fast, then turn down to hold 65-75 °C, checking with a thermometer.',
      why: 'The reaction needs steady, moderate heat. Too cold and it is slow and incomplete; too hot and you get side reactions. Cool DI water brings it down quickly if it overshoots.',
      record: 'Water bath temperature',
      scene: { vessel: 'beaker', heat: 'hotplate', liquid: { color: '#e6f2f7', level: 0.6 }, thermo: '70 °C' },
      zoom: { caption: 'Faster-moving water molecules carry heat into the flask.',
        species: [{ id: 'w', label: 'H₂O', color: '#9fd3ee', n: 28, mode: 'free' }], changes: [] } },
    { title: 'Weigh p-aminophenol and add water', where: 'Top-loading balance, bench',
      do: 'Weigh ~3.0 g p-aminophenol into a dry 50 mL beaker. Use the powder funnel to add it to the 50 mL round bottom flask. Rinse the beaker and funnel with 10 mL DI water into the flask.',
      why: 'Using the rinse water to carry leftover solid into the flask is quantitative transfer. Every gram counts toward the theoretical yield.',
      record: 'Mass of p-aminophenol (2 decimals); appearance',
      scene: { vessel: 'rbf', solid: { kind: 'powder', color: '#d8cdb8', amount: 0.4 }, liquid: { color: '#ece6da', level: 0.0, toLevel: 0.3 }, add: { color: '#eef5f8' } },
      zoom: { caption: 'p-aminophenol: a benzene ring with –OH and –NH₂. Only some of it dissolves in water at this point.',
        species: [{ id: 'pAP', label: 'p-AP', color: '#d8cdb8', n: 12, mode: 'solid' }, { id: 'w', label: 'H₂O', color: '#9fd3ee', n: 20, mode: 'free' }], changes: [] } },
    { title: 'Heat, then add acetic anhydride', where: 'Fume hood, then bench',
      do: 'Clamp the flask in the bath and stir 5 min. In the fume hood measure 4.0 mL acetic anhydride with a DRY 10 mL graduated cylinder. Pour it in quickly and keep heating and stirring 5 more minutes until the solution is clear.',
      why: 'Acetic anhydride is corrosive and has irritating vapour, so it is measured in the hood with gloves on. Water in the cylinder would destroy some of it. A clear solution means all p-aminophenol has dissolved and reacted.',
      record: 'Volume of acetic anhydride; observations (dissolves, clear solution)',
      scene: { vessel: 'rbf', heat: 'bath', solid: { kind: 'powder', color: '#d8cdb8', amount: 0.4, to: 0 }, liquid: { color: '#ece6da', to: '#f3efe6', level: 0.3, toLevel: 0.42 }, add: { color: '#f4f4f0' }, stir: true },
      zoom: { caption: 'The nitrogen lone pair on p-aminophenol attacks a C=O carbon of acetic anhydride. An acetyl group transfers to N, forming the amide. Acetic acid is left over.',
        species: [{ id: 'pAP', label: 'p-AP', color: '#d8cdb8', n: 10, mode: 'free' }, { id: 'Ac2O', label: 'Ac₂O', color: '#f6e7a1', n: 13, mode: 'free' }, { id: 'APAP', label: 'APAP', color: '#ffffff', n: 0, mode: 'free' }, { id: 'AcOH', label: 'AcOH', color: '#c9e7a6', n: 0, mode: 'free' }],
        changes: [{ from: 'pAP', to: 'APAP' }, { from: 'Ac2O', to: 'AcOH', frac: 0.77 }] } },
    { title: 'Cool in an ice bath, do not stir', where: 'Bench',
      do: 'Take the flask out, stir 5-10 min at room temperature, then put it in an ice-water bath without stirring. If no solid after 10 min, scratch the bottom with a glass rod, then cool 5 more minutes.',
      why: 'Acetaminophen is much less soluble cold, so the solution becomes supersaturated and the product precipitates. Scratching makes tiny glass fragments that act as nucleation sites.',
      record: 'Observation: when solid appears, its colour and texture',
      scene: { vessel: 'rbf', ice: true, liquid: { color: '#f3efe6', level: 0.42 }, solid: { kind: 'crystals', color: '#f1ece2', amount: 0, to: 0.5 } },
      zoom: { caption: 'Cold molecules move slower. Acetaminophen molecules stick together into a crystal lattice and leave solution.',
        species: [{ id: 'APAP', label: 'APAP', color: '#ffffff', n: 16, mode: 'free' }, { id: 'cr', label: 'APAP', color: '#ffffff', n: 0, mode: 'lattice' }, { id: 'AcOH', label: 'AcOH', color: '#c9e7a6', n: 6, mode: 'free' }],
        changes: [{ from: 'APAP', to: 'cr', frac: 0.85 }] } },
    { title: 'Vacuum filter the crude product', where: 'Bench sink vacuum',
      do: 'Check the vacuum flask for cracks, wet the filter paper, filter, and use a little cold DI water to move the solid. Leave under vacuum 5 min. Put a small sample in a melting point tube.',
      why: 'Vacuum pulls the liquid through quickly. Cold water rinses without dissolving the product. A cracked flask can implode under vacuum.',
      record: 'Observation: crude solid appearance',
      scene: { vessel: 'buchner', solid: { kind: 'crystals', color: '#efe7d6', amount: 0.5 }, liquid: { color: '#f3efe6', level: 0.25 } },
      zoom: { caption: 'Crystals stay on the paper; acetic acid and leftover water pass through as filtrate.',
        species: [{ id: 'cr', label: 'APAP', color: '#ffffff', n: 16, mode: 'solid' }, { id: 'AcOH', label: 'AcOH', color: '#c9e7a6', n: 8, mode: 'free' }, { id: 'gone', label: '', color: '#c9e7a6', n: 0, mode: 'drain' }],
        changes: [{ from: 'AcOH', to: 'gone' }] } },
    { title: 'Weigh the crude and add hot water', where: 'Top-loading balance, hot plate',
      do: 'Weigh an empty 125 mL Erlenmeyer, transfer the crude at your bench, reweigh. Add 10.0 mL DI water per gram of crude. Heat on the hot plate with frequent swirling to 85-90 °C until it all dissolves.',
      why: 'The minimum amount of hot solvent gives a nearly saturated solution, so as much product as possible comes back on cooling. Do not transfer chemicals at the balance.',
      record: 'Mass of flask; flask + crude; volume of water added',
      scene: { vessel: 'erlenmeyer', heat: 'hotplate', solid: { kind: 'crystals', color: '#efe7d6', amount: 0.5, to: 0 }, liquid: { color: '#f4f2ec', level: 0.35 }, swirl: true },
      zoom: { caption: 'Hot water molecules pull acetaminophen apart from its lattice. Impurities dissolve too.',
        species: [{ id: 'cr', label: 'APAP', color: '#ffffff', n: 14, mode: 'lattice' }, { id: 'imp', label: 'impurity', color: '#d9a35b', n: 3, mode: 'lattice' }, { id: 'APAP', label: 'APAP', color: '#ffffff', n: 0, mode: 'free' }, { id: 'impf', label: 'impurity', color: '#d9a35b', n: 0, mode: 'free' }],
        changes: [{ from: 'cr', to: 'APAP' }, { from: 'imp', to: 'impf' }] } },
    { title: 'Cool slowly and undisturbed', where: 'Bench, then ice bath',
      do: 'Move the hot flask with heat-resistant gloves. Turn off and unplug the hot plate. Let the flask sit undisturbed ~5 min, then ice bath ~10 min, still undisturbed. Scratch only if nothing forms.',
      why: 'Slow, undisturbed cooling grows larger, purer crystals. Impurities are a tiny fraction of the solution, so they never reach saturation and stay dissolved.',
      record: 'Observation: crystal appearance',
      scene: { vessel: 'erlenmeyer', ice: true, liquid: { color: '#f4f2ec', level: 0.35 }, solid: { kind: 'crystals', color: '#fbfaf6', amount: 0, to: 0.45 } },
      zoom: { caption: 'Pure acetaminophen molecules fit neatly into the growing lattice. The odd-shaped impurity molecules do not fit and stay in solution.',
        species: [{ id: 'APAP', label: 'APAP', color: '#ffffff', n: 16, mode: 'free' }, { id: 'cr', label: 'APAP', color: '#ffffff', n: 0, mode: 'lattice' }, { id: 'impf', label: 'impurity', color: '#d9a35b', n: 3, mode: 'free' }],
        changes: [{ from: 'APAP', to: 'cr', frac: 0.85 }] } },
    { title: 'Filter, weigh, take melting points', where: 'Bench, MelTemp',
      do: 'Vacuum filter with a little cold water, dry 5 min, weigh the pure product. Load crude and pure samples into melting point tubes and run them side by side in the MelTemp. Record each melting range.',
      why: 'Running both together under the same heating rate gives a fair comparison. Pure product melts close to 169-170 °C over a narrow range; crude melts lower and broader.',
      record: 'Mass of pure product; melting ranges of crude and pure',
      scene: { vessel: 'meltemp', readout: '168.5 °C' },
      zoom: { caption: 'Impurities break up the lattice, so less energy is needed to melt it: lower, broader melting range.',
        species: [{ id: 'cr', label: 'APAP', color: '#ffffff', n: 20, mode: 'lattice' }, { id: 'imp', label: 'impurity', color: '#d9a35b', n: 3, mode: 'lattice' }, { id: 'liq', label: 'melt', color: '#fff4dd', n: 0, mode: 'free' }],
        changes: [{ from: 'cr', to: 'liq' }, { from: 'imp', to: null }] } },
  ],
  quiz: [
    { q: 'Which functional group in p-aminophenol reacts with acetic anhydride?', options: ['The amine (–{NH2}) group', 'The hydroxyl (–OH) group', 'The benzene ring', 'The carboxylic acid group', 'The amide group'], answer: 0, explain: 'The amine is acetylated to form an amide.' },
    { q: 'What is the by-product of the synthesis of acetaminophen?', options: ['Acetic acid', 'Water', 'Ammonia', 'Carbon dioxide', 'Ethanol'], answer: 0, explain: 'p-aminophenol + acetic anhydride → acetaminophen + acetic acid.' },
    { q: 'Which step is the purification step?', options: ['Recrystallization of the crude solid from water', 'Heating p-aminophenol with acetic anhydride', 'Cooling the reaction mixture in an ice bath', 'Vacuum filtering the crude product', 'Taking the melting point'], answer: 0, explain: 'Synthesis = reaction; isolation = precipitating and filtering the crude; purification = recrystallization.' },
    { q: 'Why should the solution cool slowly and without stirring during recrystallization?', options: ['Slow, undisturbed crystal growth excludes impurities and gives purer crystals', 'Stirring dissolves the crystals', 'Stirring causes bumping', 'It speeds up crystal formation', 'Stirring introduces water'], answer: 0, explain: 'Rapid crystallization traps impurities in the lattice.' },
    { q: 'What does a melting point lower than the literature value and over a wide range indicate?', options: ['The product is impure (or wet)', 'The product is very pure', 'The thermometer is too accurate', 'The product is a different crystal form of a pure compound', 'The product has decomposed into p-aminophenol'], answer: 0, explain: 'Impurities disrupt the lattice, lowering and broadening the melting range.' },
    { q: 'A supersaturated solution:', options: ['Contains more dissolved solute than its solubility allows at that temperature', 'Contains exactly the maximum solute at that temperature', 'Contains very little solute', 'Has solid at the bottom in equilibrium with the solution', 'Can never form crystals'], answer: 0, explain: 'It is unstable; crystals form once nucleation starts.' },
    { q: 'Why does scratching the inside of the flask with a glass rod help crystals form?', options: ['Tiny glass particles act as seed (nucleation) sites', 'It heats the solution', 'It adds more solute', 'It removes impurities', 'It evaporates the solvent'], answer: 0, explain: 'Appendix C: scratching introduces small glass particles that act as seed crystals.' },
    { q: 'Why is a minimum amount of hot solvent used in recrystallization?', options: ['So the hot solution is nearly saturated and most product crystallizes on cooling', 'So the solution cools faster', 'Because water is expensive', 'To keep impurities from dissolving', 'To raise the melting point'], answer: 0, explain: 'Extra solvent keeps more product dissolved when cold, lowering the yield.' },
    { q: 'Why is acetic anhydride measured in the fume hood with gloves on?', options: ['It is corrosive and its vapour is irritating', 'It is explosive', 'It is radioactive', 'It reacts with air to form NO₂', 'It must be kept cold'], answer: 0, explain: 'The manual cautions it burns skin and eyes on contact.' },
    { q: 'The crystals are rinsed on the Buchner funnel with:', options: ['A small amount of cold DI water', 'A large amount of hot DI water', 'Acetic anhydride', 'Acetone', 'Tap water'], answer: 0, explain: 'Cold solvent rinses off impurities without dissolving much product.' },
  ],
  test: [
    { type: 'odd', q: 'Choose the one INCORRECT statement about recrystallization:', options: ['The product should be much more soluble in hot solvent than in cold', 'Impurities should remain dissolved in the cold solvent', 'Cooling rapidly while stirring gives the purest crystals', 'Crystals are rinsed with a minimum of ice-cold solvent', 'Some product is always lost in the cold solvent'], answer: 2, explain: 'Fast cooling and stirring trap impurities. Slow and undisturbed gives purer crystals.' },
    { type: 'odd', q: 'Choose the one CORRECT statement about melting points in Experiment 4:', options: ['The crude product should melt closer to the literature value than the pure product', 'A wide melting range indicates a pure product', 'Impurities raise the melting point', 'The crude and pure samples should be run side by side in the MelTemp', 'A wet product has a higher melting point'], answer: 3, explain: 'The MelTemp holds three tubes; run both together for a fair comparison.' },
    { q: 'A student uses 30 mL of water per gram of crude instead of 10 mL. Compared to the correct procedure, the yield of pure acetaminophen will be:', options: ['Lower', 'Higher', 'Unchanged', 'Higher and less pure', 'Lower but the melting point will be 0 °C'], answer: 0, explain: 'More solvent keeps more product dissolved when cold.' },
    { q: 'A student weighs the pure product while it is still damp. The percent yield will be:', options: ['Too high, and the melting point low and broad', 'Too low', 'Unaffected', 'Too low, and the melting point too high', 'Too high, with a sharp melting point'], answer: 0, explain: 'Water adds mass and acts as an impurity.' },
    { q: 'Which describes the isolation step?', options: ['Cooling the reaction mixture so crude acetaminophen precipitates, then collecting it by vacuum filtration', 'Adding acetic anhydride to p-aminophenol', 'Dissolving the crude in hot water', 'Running the melting point', 'Calculating percent yield'], answer: 0, explain: 'Isolation removes the product from the reaction mixture.' },
    { q: 'Why does the crude product dissolve in hot water but recrystallize when cooled?', options: ['Its solubility in water increases with temperature', 'It reacts with hot water', 'Cold water is denser', 'Heating destroys the impurities', 'Hot water is more acidic'], answer: 0, explain: 'Lower solubility at low temperature drives crystallization.' },
  ],
  gens: [
    rng => {
      const m = rng.range(2.85, 3.15), V = 4.0;
      const nA = m / M.pAP, nB = V * DENS_AC2O / M.Ac2O;
      const th = Math.min(nA, nB) * M.APAP;
      return numericMC({ rng,
        q: `${dp(m, 2)} g of p-aminophenol (109.13 g/mol) reacts with 4.0 mL of acetic anhydride (102.09 g/mol, 1.08 g/mL). What is the theoretical yield of acetaminophen (151.16 g/mol)?`,
        correct: th, distractors: [nB * M.APAP, m, m / M.pAP * M.Ac2O, th * 0.5],
        format: v => sig(v, 3), unit: 'g',
        explain: `n(p-AP) = ${dp(m, 2)} ÷ 109.13 = ${sig(nA, 3)} mol. n(Ac₂O) = 4.0 mL × 1.08 g/mL ÷ 102.09 = ${sig(nB, 3)} mol. 1:1 ratio, so p-aminophenol is limiting. ${sig(nA, 3)} mol × 151.16 g/mol = ${sig(th, 3)} g.` });
    },
    rng => {
      const th = rng.range(3.9, 4.35), act = th * rng.range(0.35, 0.75);
      const y = act / th * 100;
      return numericMC({ rng,
        q: `The theoretical yield is ${dp(th, 2)} g and the student recovers ${dp(act, 2)} g of pure acetaminophen. What is the percent yield?`,
        correct: y, distractors: [th / act * 100, act / th, (th - act) / th * 100, y * 1.5],
        format: v => sig(v, 3), unit: '%',
        explain: `${dp(act, 2)} ÷ ${dp(th, 2)} × 100% = ${sig(y, 3)}%.` });
    },
    rng => {
      const act = rng.range(1.4, 3.0);
      const n = Math.floor(act / 0.325);
      return numericMC({ rng,
        q: `How many complete 325 mg tablets could be made from ${dp(act, 2)} g of pure acetaminophen?`,
        correct: n, distractors: [n + 1, Math.round(act / 0.0325), n * 10, n - 1],
        format: v => String(Math.round(v)), unit: 'tablets',
        explain: `${dp(act, 2)} g ÷ 0.325 g/tablet = ${sig(act / 0.325, 3)} → ${n} complete tablets.` });
    },
    rng => {
      const m = rng.range(2.85, 3.15);
      const nA = m / M.pAP, nB = 4.0 * DENS_AC2O / M.Ac2O;
      return { q: `${dp(m, 2)} g of p-aminophenol is mixed with 4.0 mL of acetic anhydride (1.08 g/mL, 102.09 g/mol). Which is the limiting reactant and why?`,
        options: [`p-aminophenol: ${sig(nA, 3)} mol vs ${sig(nB, 3)} mol of acetic anhydride, 1:1 ratio`, `Acetic anhydride: its volume (4.0 mL) is less than the mass of p-aminophenol (${dp(m, 2)} g)`, `Acetic anhydride: ${sig(nB, 3)} mol is fewer moles`, 'Neither; they are present in exactly equal moles', 'Water, because it is added in the smallest amount'],
        answer: 0, calc: true, explain: `Compare moles, not mass or volume. ${sig(nA, 3)} mol p-AP < ${sig(nB, 3)} mol Ac₂O.` };
    },
    rng => {
      const crude = rng.range(3.2, 4.2);
      return numericMC({ rng,
        q: `A student recovers ${dp(crude, 2)} g of crude product. How much water should be used for recrystallization?`,
        correct: crude * 10, distractors: [crude, 10, crude * 100, crude * 5],
        format: v => sig(v, 3), unit: 'mL',
        explain: `10.0 mL per gram: ${dp(crude, 2)} g × 10.0 mL/g = ${sig(crude * 10, 3)} mL.` });
    },
  ],
  faq: [
    ['Why does the crude product look slightly coloured?', 'Small amounts of oxidized p-aminophenol and other by-products are coloured. Recrystallization leaves most of them in the solution.'],
    ['Why is my yield so much lower after recrystallization?', 'Some acetaminophen always stays dissolved in the cold water and goes down the drain with the filtrate. Purity costs yield.'],
    ['Why heat to only 85-90 °C?', 'That is hot enough to dissolve the crude in 10 mL/g of water. Boiling hard would evaporate solvent and risk bumping.'],
    ['Why not stir during cooling?', 'Stirring makes lots of tiny crystals form fast, which traps impurities. Undisturbed cooling grows fewer, larger, purer crystals.'],
    ['What does the melting point range tell me?', 'A narrow range near 169-170 °C means pure. Lower and wider means impure or wet.'],
  ],
};

export default exp4;
