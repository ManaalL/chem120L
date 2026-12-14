import { numericMC, sig, dp } from '../util.js';

export const GLASSWARE = [
  ['Analytical balance', '± 0.0001 g', 'Record all 4 decimals, e.g. 1.0526 g. Doors closed, object at room temperature, no chemical transfers at the balance.'],
  ['Top-loading balance', '± 0.01 g', 'Quick rough weighings, e.g. ~3.0 g p-aminophenol recorded as 3.02 g.'],
  ['Burette (50 mL)', '± 0.01 mL', 'Read to 2 decimals with a backing card, eye level with the bottom of the meniscus.'],
  ['Volumetric pipette (10 mL)', '10.00 mL', 'Delivers one fixed volume by gravity. Do not blow out the last drop.'],
  ['Volumetric flask (100 mL)', '100.00 mL', 'Contains one fixed volume when filled to the calibration line.'],
  ['Graduated cylinder (10 mL)', '± 0.1 mL', 'Moderate accuracy: 4.0 mL acetic anhydride.'],
  ['Beaker / Erlenmeyer markings', 'roughly ± 5%', 'Approximate only. 25 mL measured in a beaker is written 25 mL, never 25.00 mL.'],
];

export const BUNSEN = {
  parts: [
    ['Bench gas valve', 'The tap on the bench. Handle in line with the nozzle = open; across it = closed. This is what you turn off at the end.'],
    ['Rubber hose', 'Check for cracks and a tight fit on the nozzle and the burner before lighting.'],
    ['Needle valve (gas adjustment)', 'Knob at the base of a Tirrill burner. Controls how much gas flows: flame height.'],
    ['Barrel / air ports', 'Rotating the barrel opens or closes the air gap at its base. More air: blue, hotter, roaring. Less air: yellow, luminous, sooty.'],
    ['Striker', 'Makes the spark. Hold it at the side of the barrel top, not over it.'],
  ],
  steps: [
    'Tie back hair, roll sleeves, clear paper and flammables from around the burner.',
    'Check the hose for cracks and that both ends are firmly attached.',
    'Close the air ports almost fully (turn the barrel clockwise, viewed from above, to lower it).',
    'Have the striker ready at the side of the barrel top, then open the bench gas valve.',
    'Strike immediately. Never let unlit gas flow while you search for the striker.',
    'Adjust gas with the needle valve for flame height.',
    'Open the air (turn the barrel counterclockwise to raise it) until the flame is blue with a distinct light-blue inner cone. The hottest point is just above the tip of the inner cone.',
    'Never leave a lit burner unattended. Turn it off at the bench gas valve when done, and let it cool before handling.',
  ],
  flames: [
    ['Yellow, wavy, luminous', 'Air ports closed. Incomplete combustion, glowing soot, cooler. Leaves soot on glassware.'],
    ['Blue with light blue inner cone', 'Correct. Complete combustion, hottest flame.'],
    ['Roaring, lifting off or blowing out', 'Too much air or gas pressure. Reduce air.'],
  ],
  note: 'Directions are written for a standard Tirrill burner. Confirm with the LEARN Bunsen burner video and your TA.',
};

export const SAFETY = [
  'Safety goggles on at all times in the lab, even when you are not working.',
  'Lab coat, long pants, closed-toe shoes. Long hair tied back.',
  'No food, drink or gum in the lab.',
  'Concentrated acids, NO₂-producing reactions and acetic anhydride are handled in the fume hood.',
  'Use the snorkel over reactions that release gas carrying acid mist (zinc + acid).',
  'Smell by wafting, never by sniffing directly.',
  'Read labels twice: 6 M HCl is not 0.6 M HCl.',
  'Never return unused reagent to the stock bottle.',
  'Label every container so you can identify your own beakers.',
  'Hot glass looks exactly like cold glass. Use heat-resistant gloves or tongs.',
  'Dispose of waste in the labelled containers in the fume hood, not the sink, unless told otherwise.',
  'Report spills, cuts and broken glass to your TA immediately. Broken glass goes in the glass box.',
  'Turn off Bunsen burners and hot plates (and unplug hot plates) when done.',
  'Only one partner in the balance room at a time; no spectators.',
  'Data sheets in permanent ink, dated, signed by the TA. Pencil is never acceptable.',
];

const general = {
  id: 'gen',
  title: 'Safety, Techniques & Reports',
  read: [
    { h: 'Lab safety', body: '<ul>' + SAFETY.map(s => `<li>${s}</li>`).join('') + '</ul><p class="note">Placeholder: these are general rules drawn from the procedures and Appendix C. Send the safety pages from the front of your manual and this section will be replaced with the exact wording you will be tested on.</p>' },
    { h: 'Glassware and accuracy', body: '<table class="tbl"><tr><th>Item</th><th>Accuracy</th><th>How to record</th></tr>' + GLASSWARE.map(g => `<tr><td>${g[0]}</td><td>${g[1]}</td><td>${g[2]}</td></tr>`).join('') + '</table>' },
    { h: 'Significant figures (Appendix B)', body: `Record every measurement to the precision of the tool. Multiplying or dividing: the answer has as many sig figs as the least precise value. Adding or subtracting: the answer has as many decimal places as the least precise value. Carry one extra digit through intermediate steps, round at the end. Zeros that only locate the decimal are not significant; use scientific notation to remove ambiguity (660 is ambiguous; 6.60 × 10² has 3).` },
    { h: 'Accuracy vs precision', body: `<b>Accuracy</b>: how close to the true value. <b>Precision</b>: how reproducible repeated results are. Precise is not the same as accurate: a balance with a systematic error gives tightly grouped, wrong values. Systematic errors shift the average; random errors widen the spread.
      <div class="eq">% error = |measured − true| ÷ true × 100%</div>` },
    { h: 'Gross errors of technique (Appendix C)', body: '<ul><li>Spilling or splashing a sample</li><li>Recording masses incorrectly</li><li>Not covering a beaker so impurities get in</li><li>Not labelling containers</li><li>Not reading the burette at the start or end, or not letting it drain before reading</li><li>Weighing an object at a different temperature from the balance</li><li>Taking shortcuts the required precision does not allow</li></ul>' },
    { h: 'Lab reports (Appendix A)', body: `Informal: report sheets, EPS and signed data sheet, due at end of lab. Modified formal: one formal section (introduction, discussion or conclusion) plus report sheets, due next lab. Formal sections:
      <ul><li><b>Introduction:</b> theory needed to understand the report, brief summary of what was done, equations, clear objective. Your own words, not a reworded manual.</li>
      <li><b>Discussion:</b> compare to literature, how objectives were met, real (not imagined) sources of error.</li>
      <li><b>Conclusion:</b> restate objectives and whether they were met, findings about unknowns, recommendations, reliability of the method and valid improvements.</li>
      <li><b>References:</b> peer-reviewed or reference books (CRC, Merck Index), not websites, in ACS format, cited in the text.</li></ul>
      Only data recorded on your signed data sheet can be used in the report. A report without the signed ink data sheet gets zero.` },
    { h: 'Mark breakdown', body: '1% skill development exercise, 10% lab performance, 20% online pre-lab assignments (5), 29% post-lab reports (5), 40% final exam.' },
  ],
  quiz: [
    { type: 'odd', q: 'Choose the one INCORRECT statement regarding CHEM 120L:', options: ['The final exam is worth 40% of your final grade', 'Pre-lab assignments are worth 20% of your final grade', 'Lab performance is worth 10% of your final grade', 'Lab reports are worth 29% of your final grade', 'Telling Sue a chemistry joke is worth 1% of your final grade'], answer: 4, explain: 'The 1% is the skill development exercise. Sue loves jokes, but they do not earn marks.' },
    { q: 'A 25 mL volume measured with a beaker should be recorded as:', options: ['25 mL', '25.00 mL', '25.0 mL', '2.500 × 10¹ mL', '25.000 mL'], answer: 0, explain: 'A beaker is low accuracy, so no decimal places are justified.' },
    { q: 'Which measurement is recorded correctly for an analytical balance?', options: ['1.0526 g', '1.05 g', '1.1 g', '1.052 g', '1 g'], answer: 0, explain: 'Analytical balances read to 0.0001 g; record all four decimals.' },
    { q: 'Which piece of glassware would you use to measure exactly 8.00 mL?', options: ['A pipette or burette', 'A 10 mL graduated cylinder', 'A 50 mL beaker', 'A 125 mL Erlenmeyer flask', 'A dropper'], answer: 0, explain: 'Appendix B: 8.00 mL needs a pipette or burette; a 10 mL cylinder only reads to ±0.1 mL.' },
    { q: 'How many significant figures are in 0.0456?', options: ['3', '4', '5', '2', '6'], answer: 0, explain: 'Leading zeros only locate the decimal.' },
    { q: 'What is 10.4257 g + 201 g + 0.3 g, reported correctly?', options: ['212 g', '211.7 g', '211.73 g', '211.7257 g', '210 g'], answer: 0, explain: 'Adding: limited by the least precise value (±1 g), so 212 g.' },
    { q: 'A set of measurements is tightly grouped but far from the true value. The results are:', options: ['Precise but not accurate', 'Accurate but not precise', 'Both accurate and precise', 'Neither accurate nor precise', 'Accurate because they agree'], answer: 0, explain: 'Precision is reproducibility; accuracy is closeness to the true value. A systematic error causes this pattern.' },
    { q: 'Which of these is NOT an acceptable reference for a CHEM 120L report?', options: ['A general website found by searching', 'The CRC Handbook', 'The Merck Index', 'A peer-reviewed journal article', 'The CHEM 120L lab manual'], answer: 0, explain: 'Appendix A: peer-reviewed or reference sources, not websites.' },
    { q: 'What happens to a report submitted without a signed, ink data sheet?', options: ['It receives a mark of zero', 'It loses 10%', 'It is graded normally', 'It can be resubmitted next week', 'The TA fills it in'], answer: 0, explain: 'The data sheet is proof you did the experiment.' },
    { q: 'A Bunsen burner gives a yellow, sooty flame. What should you do?', options: ['Open the air ports by rotating the barrel', 'Turn the gas up', 'Close the air ports completely', 'Turn off the bench valve and relight', 'Nothing, yellow is correct'], answer: 0, explain: 'More air gives complete combustion: a blue flame with an inner cone.' },
    { q: 'Where is the hottest part of a correctly adjusted Bunsen flame?', options: ['Just above the tip of the light-blue inner cone', 'At the base of the barrel', 'At the very top of the outer flame', 'Inside the inner cone', 'At the striker'], answer: 0, explain: 'The inner cone is unburned gas mixing with air; combustion is most intense just above its tip.' },
    { q: 'When finished with a Bunsen burner, you should:', options: ['Turn off the gas at the bench valve', 'Blow out the flame', 'Close only the air ports', 'Leave it on low for the next student', 'Pull the hose off the nozzle'], answer: 0, explain: 'The bench valve stops the gas supply completely.' },
    { q: 'Which is a correct technique for vacuum filtration?', options: ['Check the side-arm flask for cracks, wet the filter paper to seal it, pour slowly onto the centre', 'Use a cone-folded paper in a Buchner funnel', 'Fill the Buchner funnel to the brim', 'Turn off the vacuum before pouring', 'Use a regular Erlenmeyer flask under vacuum'], answer: 0, explain: 'A cracked flask can implode; the paper must lie flat and be sealed; never fill above two-thirds.' },
    { q: 'When using a volumetric pipette, the last drop left in the tip should be:', options: ['Left in the tip after touching it off', 'Blown out with the bulb', 'Shaken out', 'Rinsed out with water', 'Sucked back up'], answer: 0, explain: 'The pipette is calibrated to deliver by gravity with that drop remaining.' },
    { q: 'You are too short to read the burette meniscus at eye level. You should:', options: ['Lower the burette in its clamp', 'Stand on a stool', 'Read it from below and estimate', 'Take it out of the clamp and hold it up', 'Ask your partner to read it from a distance'], answer: 0, explain: 'Appendix C: lower the burette until the tip nearly touches the bench; do not stand on a stool.' },
    { q: 'Where should the backing card line be held when reading a burette?', options: ['About 3 divisions below the bottom of the meniscus', 'Exactly at the meniscus', 'Above the meniscus', 'At the zero mark', 'It is not needed'], answer: 0, explain: 'A consistent 3-division offset gives a sharp, repeatable meniscus outline.' },
  ],
  gens: [
    rng => {
      const t = rng.range(1, 50), m = t * (1 + rng.range(-0.08, 0.08));
      const e = Math.abs(m - t) / t * 100;
      return numericMC({ rng, q: `A measured value is ${sig(m, 4)} and the true value is ${sig(t, 4)}. What is the percent error?`, correct: e, distractors: [Math.abs(m - t), e * 10, m / t * 100, e / 100], format: v => sig(v, 3), unit: '%', explain: `|${sig(m, 4)} − ${sig(t, 4)}| ÷ ${sig(t, 4)} × 100% = ${sig(e, 3)}%.` });
    },
    rng => {
      const a = rng.range(1.2, 9.9), b = rng.range(0.011, 0.099);
      const p = a * b;
      return numericMC({ rng, q: `Calculate ${dp(a, 3)} × ${dp(b, 3)} and report it with the correct number of significant figures.`, correct: p, distractors: [], format: v => sig(v, 2), explain: `${dp(b, 3)} has only 2 significant figures, so the product has 2: ${sig(p, 2)}.` });
    },
  ],
  faq: [
    ['How many decimals do I write for a burette reading?', 'Two, e.g. 23.47 mL. You estimate the last digit between the 0.1 mL markings.'],
    ['Pen or pencil on the data sheet?', 'Permanent ink always. On the exam you can use either.'],
    ['What do I do if I spill acid?', 'Tell your TA right away. Small spills on skin: rinse with lots of water.'],
  ],
};

export default general;
