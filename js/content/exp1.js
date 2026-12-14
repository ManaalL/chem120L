import { M, numericMC, sig, dp } from '../util.js';

const exp1 = {
  id: 1,
  code: 'Exp 1',
  title: 'Reactions of Copper',
  subtitle: 'Cycling copper through five compounds and recovering it as metal',
  color: '#c46a2b',
  report: 'Modified formal report (report sheets + formal introduction)',
  techniques: ['Quantitative transfer', 'Decanting', 'Vacuum filtration', 'Bunsen burner', 'Analytical and top-loading balances', 'Fume hood and snorkel use'],
  examFocus: [
    'Know every equation in the copper cycle and the copper compound formed at each step',
    'Use balanced equations for stoichiometry: moles, limiting reagent, excess reagent',
    'Calculate percent yield (recovery) and percent atom economy, and say what each value means',
    'Classify each reaction type',
    'Know common errors and what they do to the recovered mass',
    'Terms: filtrate, decant, supernatant, bumping',
    'Know the purpose of every step in the procedure',
  ],
  terms: [
    ['Filtrate', 'The liquid that passes through the filter paper and collects in the flask.'],
    ['Decant', 'Let a solid settle, then carefully pour off the liquid above it without disturbing the solid.'],
    ['Supernatant', 'The clear liquid sitting above a settled solid.'],
    ['Bumping', 'Sudden violent boiling caused by local superheating. It spatters liquid and product out of the beaker. Prevent it by heating gently and stirring continuously.'],
    ['Gelatinous', 'Jelly-like, holds lots of water. Gelatinous precipitates like {Cu(OH)2} filter very slowly.'],
    ['Coagulate', 'Small particles clump into larger ones, which settle and filter more easily.'],
    ['Percent yield (recovery)', 'actual mass recovered ÷ theoretical mass × 100%. Here the theoretical mass of Cu is the mass of the starting wire.'],
    ['Percent atom economy', 'molar mass of desired product ÷ sum of molar masses of all reactants × 100%. Measures how much of the reactant atoms end up in the product you want.'],
  ],
  cycle: ['Cu', 'Cu(NO3)2', 'Cu(OH)2', 'CuO', 'CuSO4', 'Cu'],
  read: [
    { h: 'Why this experiment exists',
      body: `Copper demand keeps rising, so recovering copper from used material matters. In this lab you take a weighed piece of copper wire, push it through five reactions, and get the copper back as metal. If every step is clean, you get back the same mass you started with. That makes your percent recovery a direct measure of how careful your technique was.` },
    { h: 'The copper cycle',
      body: `<div class="cycle">{Cu} → {Cu(NO3)2} → {Cu(OH)2} → {CuO} → {CuSO4} → {Cu}</div>
      Copper atoms are never created or destroyed. They only change partners. Every gram lost along the way (spatter, leftover solid on glass, careless decanting) shows up as a low recovery. Anything extra that sneaks into the final solid (water, zinc, salts) shows up as a high recovery.` },
    { h: 'Reaction 1: Copper metal to copper(II) nitrate',
      body: `<div class="eq">{Cu}(s) + 4 {HNO3}(aq) → {Cu(NO3)2}(aq) + 2 {NO2}(g) + 2 {H2O}(l)</div>
      Concentrated (15.8 M) nitric acid oxidizes copper from 0 to +2. Nitrogen is reduced from +5 to +4, giving brown-orange {NO2} gas, which is toxic. That is why this step happens in the fume hood and the beaker stays there until no more gas comes off when you swirl. The wire is sanded first to remove any anti-corrosion coating, and it sits flat so the small acid volume covers all of it. Nitric acid is in excess, so copper is the limiting reagent.
      <br><br><b>Type:</b> oxidation-reduction (redox).` },
    { h: 'Reaction 2: Copper(II) nitrate to copper(II) hydroxide',
      body: `<div class="eq">{Cu(NO3)2}(aq) + 2 {NaOH}(aq) → {Cu(OH)2}(s) + 2 {NaNO3}(aq)</div>
      First you dilute with ~25 mL DI water added quickly. Adding a large volume at once absorbs the heat of dilution; a slow trickle lets each small portion heat up and spatter acid. Then 6.0 M {NaOH} goes in slowly, because it first neutralizes the leftover nitric acid (very exothermic) before it precipitates copper. You need pH &gt; 10 to be sure there is excess {OH^-} so every {Cu^2+} ion precipitates. Only about 5.5 mL of NaOH is needed for the copper itself; the rest neutralizes excess acid and guarantees strongly basic conditions.
      <br><br><b>Type:</b> double displacement (precipitation). You see a pale blue, gelatinous solid.` },
    { h: 'Reaction 3: Copper(II) hydroxide to copper(II) oxide',
      body: `<div class="eq">{Cu(OH)2}(s) → {CuO}(s) + {H2O}(l)  (heat)</div>
      Gelatinous {Cu(OH)2} is hard to filter and wash, so you heat it to convert it to black, granular {CuO}. Heat gently, stirring continuously, to prevent bumping. Keep heating about one minute after boiling to coagulate the {CuO} and make sure no blue solid remains. Then vacuum filter and wash with three ~10 mL portions of DI water. Washing replaces the solution soaked into the solid (full of {NaNO3} and {NaOH}) with water. The liquid that goes through is the filtrate.
      <br><br><b>Type:</b> decomposition (AB → A + B).` },
    { h: 'Reaction 4: Copper(II) oxide to copper(II) sulphate',
      body: `<div class="eq">{CuO}(s) + {H2SO4}(aq) → {CuSO4}(aq) + {H2O}(l)</div>
      3 M sulphuric acid (in excess) dissolves the black oxide into a blue solution. The {Cu^2+} ion becomes hydrated, written in the manual as {Cu(H2O)4^2+}. {CuSO4} is very soluble, so it is not isolated as a solid. You use the acid itself to rinse the last {CuO} off the filter paper and funnel, which is quantitative transfer.
      <br><br><b>Type:</b> double displacement (acid-base neutralization).` },
    { h: 'Reaction 5: Copper(II) sulphate to copper metal',
      body: `<div class="eq">{CuSO4}(aq) + {Zn}(s) → {Cu}(s) + {ZnSO4}(aq)</div>
      Zinc is more active than copper, so it gives electrons to {Cu^2+}. The blue colour fades as copper ions become finely divided red-brown copper metal. Fizzing happens because zinc also reacts with the excess sulphuric acid to make {H2} gas, which carries acid mist, so the snorkel goes over the beaker. Add zinc in small portions and swirl until the solution is colourless.
      <br><br><b>Type:</b> single displacement (also redox). Atom economy = 63.55 ÷ (159.61 + 65.38) × 100% = 28.25%.` },
    { h: 'Reaction 6: Removing the excess zinc',
      body: `<div class="eq">{Zn}(s) + 2 {HCl}(aq) → {ZnCl2}(aq) + {H2}(g)</div>
      The solid is now copper mixed with leftover zinc. 6 M {HCl} dissolves zinc but not copper, since copper is less active than hydrogen. When bubbling stops and no silvery solid is visible, all the zinc is gone. Let the copper settle, decant the supernatant into a clean beaker (so any lost copper can be recovered), wash twice with ~50 mL DI water, transfer to a weighed evaporating dish, decant again, and dry with a gentle flame. Cool to room temperature before weighing on the analytical balance.
      <br><br><b>Type:</b> single displacement.` },
    { h: 'What your percent recovery tells you',
      body: `<b>Above 100%:</b> leftover zinc (not enough HCl or not enough time), water still in the copper, or soluble salts that were not washed out. Some copper can also oxidize to {CuO} if heated too strongly while drying, which adds oxygen mass.<br>
      <b>Below 100%:</b> spattering or bumping, solid left on beaker walls or filter paper, copper poured out while decanting, incomplete zinc reaction (blue colour still in solution means {Cu^2+} left behind), or spills.` },
  ],
  steps: [
    { title: 'Sand and weigh the copper wire', where: 'Bench, then analytical balance',
      do: 'Lightly sand the wire, then weigh it on your assigned analytical balance. Record all four decimal places.',
      why: 'Sanding removes the anti-corrosion coating so the acid reacts with pure copper, and so you are not weighing coating mass. The analytical balance reads to 0.0001 g, so the mass gets four decimals.',
      record: 'Mass of copper wire (4 decimals)',
      scene: { vessel: 'balance', solid: { kind: 'wire', color: '#c97a43', amount: 0.6 }, readout: '1.0526 g' },
      zoom: { caption: 'Metallic copper: a lattice of Cu atoms sharing a sea of electrons. The coating on the surface would block the acid.',
        species: [{ id: 'Cu', label: 'Cu', color: '#c97a43', n: 30, mode: 'lattice' }, { id: 'coat', label: 'coating', color: '#8a8f94', n: 8, mode: 'surface' }],
        changes: [{ from: 'coat', to: null }] } },
    { title: 'Add concentrated nitric acid in the fume hood', where: 'Fume hood',
      do: 'Coil the wire flat on the bottom of a labelled 250 mL beaker. In the fume hood, add ~10 mL of 15.8 M HNO3. Step back and watch.',
      why: 'The reaction gives off NO2, a toxic brown gas, so it must happen in the hood. The wire sits flat so the small acid volume covers all of it. The acid is in excess, so it does not need exact measuring.',
      record: 'Observations: brown gas, solution turns green then blue, wire dissolves, heat',
      scene: { vessel: 'beaker', hood: true, solid: { kind: 'wire', color: '#c97a43', amount: 0.6, to: 0 }, liquid: { color: '#e9f0f2', to: '#2e8fbf', level: 0.12 }, gas: '#b4532a', bubbles: 1, add: { color: '#f2f2e8' } },
      zoom: { caption: 'Each Cu atom gives up 2 electrons and leaves the lattice as Cu²⁺. Nitrate is reduced to NO₂, which escapes as a brown gas.',
        species: [
          { id: 'Cu', label: 'Cu', color: '#c97a43', n: 16, mode: 'lattice' },
          { id: 'HNO3', label: 'HNO₃', color: '#e8e8d8', n: 22, mode: 'free' },
          { id: 'Cu2', label: 'Cu²⁺', color: '#2e8fbf', n: 0, mode: 'free' },
          { id: 'NO2', label: 'NO₂', color: '#b4532a', n: 0, mode: 'gas' }],
        changes: [{ from: 'Cu', to: 'Cu2' }, { from: 'HNO3', to: 'NO2', frac: 0.5 }] } },
    { title: 'Swirl until no more gas', where: 'Fume hood',
      do: 'Once the wire has dissolved, swirl the beaker in the hood until no gas comes off and the solution is bright blue.',
      why: 'Dissolved NO2 stays trapped in the solution. If you leave the hood too early, it comes out at your bench and you breathe it.',
      record: 'Observation: bright blue solution, no gas on swirling',
      scene: { vessel: 'beaker', hood: true, liquid: { color: '#2e8fbf', level: 0.12 }, gas: '#b4532a', swirl: true },
      zoom: { caption: 'Hydrated Cu²⁺ ions absorb orange-red light, so the solution looks blue. Leftover NO₂ leaves when you swirl.',
        species: [{ id: 'Cu2', label: 'Cu²⁺', color: '#2e8fbf', n: 12, mode: 'free' }, { id: 'NO3', label: 'NO₃⁻', color: '#d9d4c0', n: 20, mode: 'free' }, { id: 'NO2', label: 'NO₂', color: '#b4532a', n: 8, mode: 'free' }, { id: 'gone', label: 'NO₂', color: '#b4532a', n: 0, mode: 'gas' }],
        changes: [{ from: 'NO2', to: 'gone' }] } },
    { title: 'Dilute quickly with water', where: 'Bench',
      do: 'Back at your bench, add ~25 mL of DI water all at once.',
      why: 'Diluting concentrated acid releases heat. A big volume added at once soaks up that heat; a slow trickle lets each small bit boil and spatter acid.',
      scene: { vessel: 'beaker', liquid: { color: '#2e8fbf', to: '#4aa6d6', level: 0.12, toLevel: 0.3 }, add: { color: '#eaf4f8' } },
      zoom: { caption: 'Water molecules surround the ions and spread out the heat released.',
        species: [{ id: 'Cu2', label: 'Cu²⁺', color: '#2e8fbf', n: 10, mode: 'free' }, { id: 'H2O', label: 'H₂O', color: '#9fd3ee', n: 26, mode: 'free' }], changes: [] } },
    { title: 'Add NaOH slowly and check pH', where: 'Bench',
      do: 'Add ~25 mL of 6.0 M NaOH slowly, stirring. Touch the stir rod to pH paper. You need pH above 10; if not, add 5 mL more and check again.',
      why: 'The NaOH first neutralizes leftover HNO3 (very exothermic), then precipitates Cu(OH)2. Excess OH⁻ (pH > 10) guarantees every Cu²⁺ ion comes out of solution. Copper needs only ~5.5 mL; the rest handles the acid and the excess.',
      record: 'Observation: pale blue gelatinous precipitate, heat; pH value',
      scene: { vessel: 'beaker', liquid: { color: '#4aa6d6', to: '#b9dbe9', level: 0.3, toLevel: 0.5 }, solid: { kind: 'ppt', color: '#6fb6dd', amount: 0, to: 0.7 }, add: { color: '#f4f4f4' }, stir: true },
      zoom: { caption: 'Two OH⁻ ions grab each Cu²⁺. The neutral Cu(OH)₂ is insoluble, so it drops out as a blue gel. Na⁺ and NO₃⁻ stay dissolved as spectators.',
        species: [{ id: 'Cu2', label: 'Cu²⁺', color: '#2e8fbf', n: 10, mode: 'free' }, { id: 'OH', label: 'OH⁻', color: '#f0f0f0', n: 18, mode: 'free' }, { id: 'Na', label: 'Na⁺', color: '#c9b6e4', n: 8, mode: 'free' }, { id: 'CuOH2', label: 'Cu(OH)₂', color: '#6fb6dd', n: 0, mode: 'solid' }],
        changes: [{ from: 'Cu2', to: 'CuOH2' }, { from: 'OH', to: null, frac: 0.9 }] } },
    { title: 'Heat gently to make CuO', where: 'Bench, Bunsen burner',
      do: 'Set up the ring clamp and wire gauze. Heat with a small flame, stirring continuously, until it boils. Keep heating gently for one more minute.',
      why: 'Cu(OH)2 is gelatinous and filters terribly. Heating decomposes it to black, granular CuO. Stirring prevents bumping. The extra minute coagulates the CuO and converts any blue solid left.',
      record: 'Observation: blue solid turns black; clear supernatant after settling',
      scene: { vessel: 'beaker', heat: 'burner', liquid: { color: '#b9dbe9', to: '#eef2f2', level: 0.5 }, solid: { kind: 'ppt', color: '#6fb6dd', to: '#1d1d1d', amount: 0.7, toAmount: 0.35 }, stir: true, bubbles: 1 },
      zoom: { caption: 'Heat breaks Cu(OH)₂ into CuO and water. The black CuO particles stick together into heavier grains that settle.',
        species: [{ id: 'CuOH2', label: 'Cu(OH)₂', color: '#6fb6dd', n: 14, mode: 'solid' }, { id: 'CuO', label: 'CuO', color: '#222', n: 0, mode: 'solid' }, { id: 'H2O', label: 'H₂O', color: '#9fd3ee', n: 4, mode: 'free' }],
        changes: [{ from: 'CuOH2', to: 'CuO' }] } },
    { title: 'Vacuum filter and wash the CuO', where: 'Bench sink vacuum',
      do: 'Set up the vacuum flask and Buchner funnel with wet filter paper. Swirl and pour in the CuO, scrape what you can, then rinse the beaker with three ~10 mL portions of DI water, washing the solid each time.',
      why: 'The solid is soaked with a solution full of NaNO3 and NaOH. Washing replaces it with water so those salts are not carried forward. Swirling and rinsing is quantitative transfer: every grain of copper has to make it.',
      record: 'Observation: black solid on filter paper; colourless filtrate',
      scene: { vessel: 'buchner', solid: { kind: 'powder', color: '#1d1d1d', amount: 0.5 }, liquid: { color: '#eef2f2', level: 0.3 } },
      zoom: { caption: 'Water rinses wash Na⁺, NO₃⁻ and OH⁻ off the CuO surface and through the paper into the filtrate.',
        species: [{ id: 'CuO', label: 'CuO', color: '#222', n: 14, mode: 'solid' }, { id: 'salt', label: 'Na⁺/NO₃⁻', color: '#c9b6e4', n: 14, mode: 'free' }, { id: 'gone', label: '', color: '#c9b6e4', n: 0, mode: 'drain' }],
        changes: [{ from: 'salt', to: 'gone' }] } },
    { title: 'Dissolve CuO in sulphuric acid', where: 'Bench',
      do: 'Move most of the CuO back into the original beaker. Rinse the rest off the paper and funnel using the ~20 mL of 3 M H2SO4, then up to 10 mL DI water. Swirl until all black solid dissolves.',
      why: 'Using the acid itself as the rinse means no copper is left behind on the paper. CuSO4 is very soluble, so you never isolate it as a solid. If black solid remains, ask your TA before adding more acid or heating.',
      record: 'Observation: black solid dissolves, blue solution',
      scene: { vessel: 'beaker', solid: { kind: 'powder', color: '#1d1d1d', amount: 0.45, to: 0 }, liquid: { color: '#e8f0f2', to: '#3c9bd1', level: 0.2 }, add: { color: '#f4f4ea' }, swirl: true },
      zoom: { caption: 'H⁺ from the acid pulls the oxide ion off as water, freeing Cu²⁺, which water molecules surround (hydrated Cu²⁺, blue).',
        species: [{ id: 'CuO', label: 'CuO', color: '#222', n: 10, mode: 'solid' }, { id: 'H', label: 'H⁺', color: '#ff9b8a', n: 18, mode: 'free' }, { id: 'Cu2', label: 'Cu²⁺(aq)', color: '#3c9bd1', n: 0, mode: 'free' }, { id: 'SO4', label: 'SO₄²⁻', color: '#e6d36a', n: 8, mode: 'free' }],
        changes: [{ from: 'CuO', to: 'Cu2' }, { from: 'H', to: null, frac: 0.8 }] } },
    { title: 'Add zinc under the snorkel', where: 'Bench, snorkel',
      do: 'Weigh ~2.0 g Zn on the top-loading balance. Position the snorkel over the beaker, then add zinc in small portions, swirling, until the blue colour is gone.',
      why: 'Zinc is more active than copper, so it reduces Cu²⁺ to copper metal. It also reacts with the excess H2SO4 to make H2, which carries acid mist up, so the snorkel goes on first. Colourless solution means no Cu²⁺ left.',
      record: 'Observation: fizzing, blue fades to colourless, red-brown solid forms, beaker warms',
      scene: { vessel: 'beaker', snorkel: true, liquid: { color: '#3c9bd1', to: '#eef0ee', level: 0.28 }, solid: { kind: 'chunks', color: '#9aa1a8', to: '#a8552b', amount: 0.2, toAmount: 0.4 }, bubbles: 1, swirl: true },
      zoom: { caption: 'Each Zn atom hands 2 electrons to a Cu²⁺ ion. Copper metal forms, zinc dissolves as Zn²⁺. Extra zinc also reduces H⁺ to H₂ gas.',
        species: [{ id: 'Zn', label: 'Zn', color: '#9aa1a8', n: 14, mode: 'lattice' }, { id: 'Cu2', label: 'Cu²⁺', color: '#3c9bd1', n: 10, mode: 'free' }, { id: 'Cu', label: 'Cu', color: '#a8552b', n: 0, mode: 'solid' }, { id: 'Zn2', label: 'Zn²⁺', color: '#d6dbe0', n: 0, mode: 'free' }, { id: 'H', label: 'H⁺', color: '#ff9b8a', n: 6, mode: 'free' }, { id: 'H2', label: 'H₂', color: '#ffffff', n: 0, mode: 'gas' }],
        changes: [{ from: 'Cu2', to: 'Cu' }, { from: 'Zn', to: 'Zn2', frac: 0.85 }, { from: 'H', to: 'H2', frac: 0.7 }] } },
    { title: 'Dissolve the leftover zinc with HCl', where: 'Bench, snorkel',
      do: 'Add ~10 mL of 6 M HCl and swirl continuously until bubbling stops and no silvery solid is visible.',
      why: 'HCl dissolves zinc but not copper (copper is below hydrogen in activity). Any zinc left would be weighed as copper and push your recovery above 100%.',
      record: 'Observation: bubbling, then stops; only red-brown solid remains',
      scene: { vessel: 'beaker', snorkel: true, liquid: { color: '#eef0ee', level: 0.33 }, solid: { kind: 'chunks', color: '#a8552b', amount: 0.4, toAmount: 0.3 }, bubbles: 1, swirl: true },
      zoom: { caption: 'Zn + 2H⁺ → Zn²⁺ + H₂. Copper atoms sit untouched because H⁺ cannot oxidize them.',
        species: [{ id: 'Cu', label: 'Cu', color: '#a8552b', n: 12, mode: 'solid' }, { id: 'Zn', label: 'Zn', color: '#9aa1a8', n: 6, mode: 'solid' }, { id: 'H', label: 'H⁺', color: '#ff9b8a', n: 14, mode: 'free' }, { id: 'Zn2', label: 'Zn²⁺', color: '#d6dbe0', n: 0, mode: 'free' }, { id: 'H2', label: 'H₂', color: '#ffffff', n: 0, mode: 'gas' }],
        changes: [{ from: 'Zn', to: 'Zn2' }, { from: 'H', to: 'H2', frac: 0.85 }] } },
    { title: 'Decant and wash the copper', where: 'Bench',
      do: 'Let the copper settle. Decant the supernatant into a clean beaker. Wash with two ~50 mL portions of DI water, decanting carefully each time.',
      why: 'Decanting keeps the solid in the beaker. Pouring into a clean beaker, not waste, means any copper that slips out can be recovered. Washing removes ZnSO4, ZnCl2 and acid that would add mass.',
      record: 'Observation: copper settles quickly; clear colourless supernatant',
      scene: { vessel: 'beaker', liquid: { color: '#f0f3f3', level: 0.4, toLevel: 0.08 }, solid: { kind: 'chunks', color: '#a8552b', amount: 0.3 }, tilt: true },
      zoom: { caption: 'Copper particles are dense and settle. The dissolved Zn²⁺ and Cl⁻ stay in the liquid you pour off.',
        species: [{ id: 'Cu', label: 'Cu', color: '#a8552b', n: 12, mode: 'solid' }, { id: 'ions', label: 'Zn²⁺/Cl⁻', color: '#d6dbe0', n: 16, mode: 'free' }, { id: 'gone', label: '', color: '#d6dbe0', n: 0, mode: 'drain' }],
        changes: [{ from: 'ions', to: 'gone' }] } },
    { title: 'Dry and weigh the copper', where: 'Bench, then analytical balance',
      do: 'Weigh a clean, dry evaporating dish. Transfer the copper with a little water, decant off what you can, then warm gently with a cool flame until nearly dry. Turn off the burner and let the last water evaporate. Cool, then weigh the dish plus copper.',
      why: 'Water left in the dish adds mass. A hot dish creates air currents that make the balance read wrong, so cool it until it is comfortable in your palm. Strong heating can oxidize copper to CuO and add mass.',
      record: 'Mass of evaporating dish; mass of dish + copper; description of copper',
      scene: { vessel: 'dish', heat: 'burner', solid: { kind: 'chunks', color: '#b2602f', amount: 0.3 }, liquid: { color: '#eef2f2', level: 0.15, toLevel: 0 } },
      zoom: { caption: 'Water molecules leave the copper surface as vapour. The copper lattice is all that should remain.',
        species: [{ id: 'Cu', label: 'Cu', color: '#b2602f', n: 20, mode: 'lattice' }, { id: 'H2O', label: 'H₂O', color: '#9fd3ee', n: 12, mode: 'free' }, { id: 'vap', label: 'H₂O(g)', color: '#cfe9f5', n: 0, mode: 'gas' }],
        changes: [{ from: 'H2O', to: 'vap' }] } },
  ],
  quiz: [
    { q: 'Which gas is produced when copper reacts with concentrated nitric acid?', options: ['{NO2}, a brown-orange toxic gas', '{H2}, a colourless flammable gas', '{O2}, a colourless gas', '{NH3}, a pungent gas', '{N2}, an inert gas'], answer: 0, explain: 'Nitrate (N at +5) is reduced to {NO2} (N at +4). That is why this step is done in the fume hood.' },
    { q: 'Why is the copper hydroxide converted to copper oxide before filtering?', options: ['{Cu(OH)2} is gelatinous and filters and washes very slowly; {CuO} is granular and filters easily', '{CuO} is soluble and {Cu(OH)2} is not', 'Heating removes the copper from solution', '{CuO} has a higher molar mass so it is easier to weigh', 'The manual requires a decomposition step for grading'], answer: 0, explain: 'The manual says gelatinous precipitates separate slowly and washing them is ineffective, so copper is recovered as {CuO} instead.' },
    { q: 'Which term describes the clear liquid sitting above a settled precipitate?', options: ['Supernatant', 'Filtrate', 'Eluate', 'Decantate', 'Solvent'], answer: 0, explain: 'Supernatant is the liquid above the solid. Filtrate is the liquid that has passed through filter paper.' },
    { q: 'The reaction {Cu(OH)2}(s) → {CuO}(s) + {H2O}(l) is classified as:', options: ['Decomposition', 'Single displacement', 'Double displacement', 'Combination (synthesis)', 'Neutralization'], answer: 0, explain: 'One compound breaks into two simpler ones: AB → A + B.' },
    { q: 'Why is the snorkel placed over the beaker before zinc is added?', options: ['{H2} gas forms and carries a small amount of acid mist into the air', 'Zinc gives off toxic {NO2}', 'The reaction is very slow without airflow', 'Zinc dust is explosive in air', 'To cool the beaker'], answer: 0, explain: 'Zinc reacts with excess {H2SO4} to make {H2}; the bubbles carry acid that irritates your nose and throat.' },
    { q: 'How do you know all the {Cu^2+} has been converted to copper metal in Reaction 5?', options: ['The blue colour disappears from the solution', 'Bubbling stops completely', 'The solution turns pink', 'The zinc disappears', 'The beaker gets cold'], answer: 0, explain: 'Hydrated {Cu^2+} is what makes the solution blue. No blue means no copper ions left. Fizzing can continue from side reactions.' },
    { q: 'Why is HCl used in Reaction 6 instead of more {CuSO4} or water?', options: ['HCl dissolves leftover zinc but does not react with copper', 'HCl dissolves the copper so it can be filtered', 'HCl neutralizes the {NaOH}', 'HCl removes the copper oxide coating', 'HCl makes the copper settle faster'], answer: 0, explain: 'Zinc is above hydrogen in the activity series, copper is below. Only the zinc dissolves.' },
    { q: 'Why is the supernatant decanted into a clean beaker instead of directly into the waste container?', options: ['If copper is accidentally poured off, it can be recovered without contamination', 'Waste containers must not receive acidic solutions', 'It keeps the waste container from overflowing', 'The supernatant still contains most of the copper', 'It is needed for the next reaction'], answer: 0, explain: 'The manual recommends this so lost solid can be recovered.' },
    { q: 'What is bumping and how is it prevented?', options: ['Sudden violent boiling from local superheating; heat gently and stir continuously', 'Precipitate sticking to the beaker; scrape with a rubber policeman', 'A crack in glassware from heating; use a wire gauze', 'Gas escaping from the solution; swirl the beaker', 'Foaming of the solution; add more water'], answer: 0, explain: 'Bumping spatters product out of the beaker and causes loss of copper.' },
    { q: 'Why must the evaporating dish cool to room temperature before weighing?', options: ['A warm object creates air currents that make the balance read inaccurately', 'Hot copper reacts with the balance pan', 'Copper gains mass as it cools', 'The balance only works below 25 °C', 'To let the copper recrystallize'], answer: 0, explain: 'Appendix C lists weighing an object at a different temperature than the balance as a gross technique error.' },
    { q: 'Why is the copper wire lightly sanded before weighing?', options: ['To remove any anti-corrosion coating so only copper is weighed and reacts', 'To increase its surface area so it reacts at all', 'To remove copper oxide that would make the yield too low', 'To make the wire easier to coil', 'Sanding is optional and has no purpose'], answer: 0, explain: 'Manufacturers coat wire to prevent corrosion/oxidation. You want pure copper mass and clean contact with the acid.' },
    { q: 'In Reaction 4, the {Cu^2+} ion becomes hydrated. According to the manual this means it forms:', options: ['{Cu(H2O)4^2+}', '{CuSO4·5H2O} crystals', '{Cu(OH)2}', '{CuO·H2O}', '{H3O^+}'], answer: 0, explain: 'The manual writes the hydrated ion as {Cu(H2O)4^2+}. That hydrated ion is responsible for the blue colour.' },
  ],
  test: [
    { type: 'odd', q: 'Choose the one INCORRECT statement about Experiment 1:', options: ['{NO2} gas is produced when copper reacts with nitric acid', '{Cu(OH)2} is a gelatinous blue precipitate', 'Black {CuO} dissolves in sulphuric acid to form a blue solution', 'Copper reacts with 6 M HCl to form {CuCl2} and {H2}', 'Zinc displaces copper from copper(II) sulphate solution'], answer: 3, explain: 'Copper is below hydrogen in the activity series, so it does not react with HCl. That is the whole reason HCl is used to remove only the zinc.' },
    { type: 'odd', q: 'Choose the one CORRECT statement about percent recovery in Experiment 1:', options: ['Spattering during heating would make the recovery higher than 100%', 'Leaving unreacted zinc in the final product would make the recovery lower', 'Weighing the copper while still wet would make the recovery higher than the true value', 'Losing some copper while decanting has no effect on recovery', 'A recovery over 100% means the procedure was done perfectly'], answer: 2, explain: 'Water adds mass that is not copper, so the recovery is too high. The other four statements are false.' },
    { q: 'Which of these is a single displacement reaction?', options: ['{Zn}(s) + 2{HCl}(aq) → {ZnCl2}(aq) + {H2}(g)', '{CuO}(s) + {H2SO4}(aq) → {CuSO4}(aq) + {H2O}(l)', '{Cu(OH)2}(s) → {CuO}(s) + {H2O}(l)', '{Cu(NO3)2}(aq) + 2{NaOH}(aq) → {Cu(OH)2}(s) + 2{NaNO3}(aq)', 'None of these'], answer: 0, explain: 'An element replaces another element in a compound: Zn replaces H.' },
    { q: 'Which reaction in the copper cycle is a double displacement precipitation?', options: ['{Cu(NO3)2} + {NaOH}', '{Cu} + {HNO3}', '{Cu(OH)2} heated', '{CuSO4} + {Zn}', '{Zn} + {HCl}'], answer: 0, explain: 'Cations swap partners and an insoluble product ({Cu(OH)2}) forms.' },
    { q: 'What is the purpose of washing the {CuO} on the filter paper with DI water?', options: ['To replace the solution containing {NaNO3} and {NaOH} with water', 'To convert {CuO} into {Cu(OH)2}', 'To dissolve any remaining {Cu(OH)2}', 'To cool the solid before weighing', 'To neutralize the {H2SO4}'], answer: 0, explain: 'The manual states the purpose of washing is to replace the salt-filled solution with water.' },
    { q: 'Why is the diluted copper nitrate solution made strongly alkaline (pH > 10)?', options: ['Excess {OH^-} ensures all {Cu^2+} precipitates and all excess acid is neutralized', 'Copper hydroxide only forms below pH 7', 'To dissolve the precipitate', 'To prevent bumping', 'To oxidize the copper'], answer: 0, explain: 'If the pH is too low, some {Cu^2+} stays in solution and is lost in the filtrate.' },
    { q: 'If the student forgets to swirl the zinc mixture and some blue colour remains when they move on, the percent recovery will be:', options: ['Lower, because some {Cu^2+} is left in solution and discarded', 'Higher, because extra zinc is present', 'Unchanged, because HCl will convert it later', 'Higher, because {CuSO4} crystals are weighed', 'Impossible to predict'], answer: 0, explain: 'The {Cu^2+} still in solution leaves with the supernatant when decanted.' },
    { q: 'Which piece of equipment is used to collect {CuO} by vacuum filtration?', options: ['Buchner funnel on a vacuum (side-arm) flask', 'Glass funnel on an Erlenmeyer flask', 'Separatory funnel', 'Volumetric flask', 'Evaporating dish'], answer: 0, explain: 'Vacuum filtration uses a Buchner funnel with flat filter paper on a side-arm flask connected to the vacuum line.' },
    { q: 'Which statement best explains why zinc can recover copper from {CuSO4}?', options: ['Zinc is more chemically active than copper, so it gives up electrons to {Cu^2+}', 'Zinc is heavier than copper', 'Zinc sulphate is insoluble', 'Copper is more active than zinc', 'Zinc neutralizes the sulphuric acid'], answer: 0, explain: 'The more active metal is oxidized and the less active metal ion is reduced.' },
  ],
  gens: [
    // percent yield
    rng => {
      const m0 = rng.range(0.95, 1.25), rec = m0 * rng.range(0.82, 1.08);
      const dish = rng.range(48, 56);
      const y = rec / m0 * 100;
      return numericMC({ rng,
        q: `A student starts with ${dp(m0, 4)} g of copper wire. The empty evaporating dish weighs ${dp(dish, 4)} g and the dish plus dry copper weighs ${dp(dish + rec, 4)} g. What is the percent recovery?`,
        correct: y, distractors: [m0 / rec * 100, (dish + rec) / m0, rec / (dish + rec) * 100 * 50, y * 0.9],
        format: v => sig(v, 4), unit: '%',
        explain: `Recovered Cu = ${dp(dish + rec, 4)} − ${dp(dish, 4)} = ${dp(rec, 4)} g. Recovery = ${dp(rec, 4)} g ÷ ${dp(m0, 4)} g × 100% = ${sig(y, 4)}%. The theoretical mass of copper is the starting wire mass because no copper is created or destroyed.` });
    },
    // HNO3 excess
    rng => {
      const m = rng.range(0.9, 1.3), V = rng.pick([8, 10, 12]);
      const nCu = m / M.Cu, need = 4 * nCu, have = V / 1000 * 15.8;
      return numericMC({ rng,
        q: `${dp(m, 4)} g of Cu reacts with ${V} mL of 15.8 M {HNO3} (Cu + 4HNO3 → ...). How many moles of {HNO3} are actually required to react with all the copper?`,
        correct: need, distractors: [nCu, have, nCu * 2, need / 1000 * 1000 * 0.25 * 2],
        format: v => sig(v, 3), unit: 'mol',
        explain: `n(Cu) = ${dp(m, 4)} g ÷ 63.55 g/mol = ${sig(nCu, 4)} mol. Required {HNO3} = 4 × ${sig(nCu, 4)} = ${sig(need, 3)} mol. Available = ${V / 1000} L × 15.8 mol/L = ${sig(have, 3)} mol, so {HNO3} is in excess and Cu is limiting.` });
    },
    // NaOH volume
    rng => {
      const m = rng.range(0.9, 1.3), C = 6.0;
      const v = m / M.Cu * 2 / C * 1000;
      return numericMC({ rng,
        q: `What volume of 6.0 M {NaOH} is needed to precipitate all the copper from ${dp(m, 4)} g of copper as {Cu(OH)2}? (Ignore excess acid.)`,
        correct: v, distractors: [v / 2, v * 4, m / M.Cu / C * 1000 * 1, v * 10],
        format: v => sig(v, 3), unit: 'mL',
        explain: `n(Cu) = ${dp(m, 4)} ÷ 63.55 = ${sig(m / M.Cu, 4)} mol. n(NaOH) = 2 × n(Cu) = ${sig(2 * m / M.Cu, 4)} mol. V = ${sig(2 * m / M.Cu, 4)} mol ÷ 6.0 mol/L = ${sig(v / 1000, 3)} L = ${sig(v, 3)} mL. The 25 mL actually used is a large excess so the excess HNO3 is neutralized and pH > 10.` });
    },
    // atom economy
    rng => {
      const which = rng.pick(['zn', 'cuo', 'ppt']);
      let q, c, ex, d;
      if (which === 'zn') { c = M.Cu / (M.CuSO4 + M.Zn) * 100; q = 'Calculate the percent atom economy for {CuSO4}(aq) + {Zn}(s) → {Cu}(s) + {ZnSO4}(aq) where Cu is the desired product. (Cu 63.55, Zn 65.38, CuSO4 159.61 g/mol)'; d = [M.Cu / M.CuSO4 * 100, M.Cu / M.Zn * 100, (M.CuSO4 + M.Zn) / M.Cu, 50]; ex = `63.55 ÷ (159.61 + 65.38) × 100% = ${sig(c, 4)}%. Most of the reactant mass ends up in {ZnSO4}, which you throw away.`; }
      else if (which === 'cuo') { c = M.CuO / M.CuOH2 * 100; q = 'Calculate the percent atom economy for {Cu(OH)2}(s) → {CuO}(s) + {H2O}(l) where CuO is the desired product. (CuO 79.55, Cu(OH)2 97.56 g/mol)'; d = [18.02 / M.CuOH2 * 100, M.Cu / M.CuOH2 * 100, 100, M.CuOH2 / M.CuO * 100]; ex = `79.55 ÷ 97.56 × 100% = ${sig(c, 4)}%. Only water is lost, so atom economy is high.`; }
      else { c = M.CuOH2 / (187.56 + 2 * M.NaOH) * 100; q = 'Calculate the percent atom economy for {Cu(NO3)2} + 2{NaOH} → {Cu(OH)2} + 2{NaNO3} where Cu(OH)2 is the desired product. (Cu(NO3)2 187.56, NaOH 40.00, Cu(OH)2 97.56 g/mol)'; d = [M.CuOH2 / (187.56 + M.NaOH) * 100, M.CuOH2 / 187.56 * 100, 2 * 85.0 / 267.56 * 100, 63.55 / 267.56 * 100]; ex = `Reactants: 187.56 + 2(40.00) = 267.56 g/mol. 97.56 ÷ 267.56 × 100% = ${sig(c, 4)}%. Use the coefficients when summing reactant masses.`; }
      return numericMC({ rng, q, correct: c, distractors: d, format: v => sig(v, 4), unit: '%', explain: ex });
    },
    // mass of zinc needed
    rng => {
      const m = rng.range(0.9, 1.3);
      const mz = m / M.Cu * M.Zn;
      return numericMC({ rng,
        q: `What is the minimum mass of zinc needed to reduce all the {Cu^2+} formed from ${dp(m, 4)} g of copper wire?`,
        correct: mz, distractors: [m, mz * 2, m / M.Zn * M.Cu, mz / 2],
        format: v => sig(v, 3), unit: 'g',
        explain: `1 mol Zn per mol Cu. n(Cu) = ${dp(m, 4)} ÷ 63.55 = ${sig(m / M.Cu, 4)} mol. m(Zn) = ${sig(m / M.Cu, 4)} × 65.38 = ${sig(mz, 3)} g. About 2 g is used because zinc is also consumed by the excess acid.` });
    },
  ],
  faq: [
    ['Why does the solution turn green before blue?', 'Early on, dissolved brown NO2 mixed with blue Cu²⁺ looks green. Once you swirl the NO2 out, the solution is the true blue of hydrated Cu²⁺.'],
    ['Why can I not just filter the Cu(OH)2?', 'It is gelatinous, so it clogs the paper and filters very slowly, and washing it barely removes the salts. Heating turns it into granular CuO, which filters and washes well.'],
    ['Why does fizzing continue after the blue colour is gone?', 'Zinc keeps reacting with the excess sulphuric acid to make hydrogen gas. That side reaction does not involve copper.'],
    ['My recovery is over 100%. What happened?', 'Something that is not copper got weighed: leftover zinc (silvery bits), water (not dried fully), or unwashed salts. Strong heating while drying can also oxidize some copper to CuO.'],
    ['Why use 6 M HCl and not more sulphuric acid?', 'Either acid would dissolve zinc, but the procedure uses 6 M HCl as a separate clean-up step with a clear endpoint: when bubbling stops, the zinc is gone.'],
    ['What is the theoretical yield of copper?', 'The mass of the copper wire you started with. Copper atoms are conserved through every reaction.'],
  ],
};

export default exp1;
