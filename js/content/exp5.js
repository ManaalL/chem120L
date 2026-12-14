import { RH, numericMC, sig, dp } from '../util.js';

export const HG_LINES = [['red', 650.0], ['yellow', 579.0], ['green', 546.1], ['blue', 435.8], ['violet', 404.7]];
export const H_LINES = [[3, 'red', 656.3], [4, 'blue-green', 486.1], [5, 'violet', 434.0], [6, 'violet', 410.2]];
export const LEVELS = [[1, -109678], [2, -27420], [3, -12186], [4, -6855], [5, -4387], [6, -3047], [7, -2238]];
export const FLAME = [
  ['Sodium', 'Na', 'intense yellow-orange', [589]], ['Lithium', 'Li', 'crimson red', [671, 610]],
  ['Strontium', 'Sr', 'red', [606, 640, 461]], ['Calcium', 'Ca', 'orange-red', [622, 554]],
  ['Potassium', 'K', 'pale lilac (violet)', [766, 404]], ['Copper', 'Cu', 'green to blue-green', [510, 522]],
  ['Barium', 'Ba', 'pale yellow-green', [554, 514]],
];

const exp5 = {
  id: 5,
  code: 'Exp 5',
  title: 'Emission Spectra & Electronic Structure of Atoms',
  subtitle: 'Calibrating a spectroscope, measuring the hydrogen spectrum and finding the Rydberg constant',
  color: '#8a78cf',
  report: 'Informal report, due at the end of the lab',
  techniques: ['Spectroscope calibration', 'Bunsen burner', 'Flame tests with nickel wire', 'Graphing (Appendix B)'],
  examFocus: [
    'Expect more calculations than theory',
    'Know how and when to use the Rydberg equation (it will be given)',
    'General theory behind atomic emission spectra',
    'Convert wavelength ⇄ wavenumber',
    'Use and interpret the hydrogen energy level diagram',
    'Calculate an experimental Rydberg constant and % error',
    'Emission vs absorption spectra; fluorescent vs incandescent lamps',
  ],
  terms: [
    ['Wavenumber (ν̃)', '1/λ, usually in cm⁻¹. Proportional to energy.'],
    ['Rydberg equation', 'ν̃ = R_H (1/n_lower² − 1/n_higher²), R_H = 109,678 cm⁻¹ for hydrogen.'],
    ['Balmer series', 'Transitions that end at n = 2. These are the visible hydrogen lines.'],
    ['Lyman series', 'Transitions ending at n = 1, in the ultraviolet.'],
    ['Paschen series', 'Transitions ending at n = 3, in the infrared.'],
    ['Emission spectrum', 'Bright lines on a dark background: light given off when excited electrons drop to lower levels.'],
    ['Absorption spectrum', 'Dark lines on a continuous spectrum: light absorbed when electrons jump up. Same wavelengths as the emission lines of that element.'],
    ['Continuous spectrum', 'All colours with no gaps, like an incandescent (tungsten) bulb, produced by a hot solid.'],
    ['Calibration curve', 'A graph of known wavelength (Å) vs scale reading (mm) from the mercury lines, used to convert any scale reading into a wavelength.'],
    ['Ångström (Å)', '1 Å = 10⁻¹⁰ m = 10⁻⁸ cm = 0.1 nm.'],
  ],
  read: [
    { h: 'Why atoms give off specific colours',
      body: `Electrons in an atom can only have certain energies. Energy from a discharge or flame kicks an electron up to a higher level. When it falls back down, it releases a photon whose energy exactly equals the gap: ΔE = hc/λ. Since only certain gaps exist, only certain wavelengths come out: a line spectrum. Each element has its own pattern, like a fingerprint.` },
    { h: 'The Rydberg equation',
      body: `<div class="eq">ν̃ = 1/λ = R<sub>H</sub> (1/n<sub>lower</sub>² − 1/n<sub>higher</sub>²)    R<sub>H</sub> = 109,678 cm⁻¹</div>
      Bohr showed the hydrogen energy levels are E = −2.179 × 10⁻¹⁸ J / n². R<sub>H</sub> in cm⁻¹ is the same quantity: 2.179 × 10⁻¹⁸ J ÷ (hc) = 109,678 cm⁻¹. The visible lines all end on n = 2 (Balmer series):
      <table class="tbl"><tr><th>Transition</th><th>Colour</th><th>λ (nm)</th><th>ν̃ (cm⁻¹)</th></tr>
      <tr><td>3 → 2</td><td>red</td><td>656.3</td><td>15,237</td></tr>
      <tr><td>4 → 2</td><td>blue-green</td><td>486.1</td><td>20,572</td></tr>
      <tr><td>5 → 2</td><td>violet</td><td>434.0</td><td>23,041</td></tr>
      <tr><td>6 → 2</td><td>violet (faint)</td><td>410.2</td><td>24,379</td></tr></table>` },
    { h: 'Reading the energy level diagram',
      body: `The diagram lists each level in wavenumbers: n=1 −109,678; n=2 −27,420; n=3 −12,186; n=4 −6,855; n=5 −4,387; n=6 −3,047; n=7 −2,238; n=∞ 0 cm⁻¹. The wavenumber of a line is just the difference between two levels. Example: 3 → 2 gives −12,186 − (−27,420) = 15,234 cm⁻¹, which is the red line. Larger gaps mean higher energy, shorter wavelength. That is why every Lyman line (to n=1) is ultraviolet.` },
    { h: 'Part A: Calibrate with mercury',
      body: `Every spectroscope reads a little differently, so you calibrate yours with lines of known wavelength from the mercury lamp: red 650.0, yellow 579.0, green 546.1, blue 435.8, violet 404.7 nm. Stand 30-40 cm from the tube: too close and the lines wander (light is not collimated), too far and they're too dim. Record colour and scale position to ±0.1 mm. Plot wavelength (Å, 4000-7000 on the y-axis) against scale reading (mm) and draw a straight line with a ruler. Don't switch spectroscopes after this.
      <br><br>Safety: the mercury lamp gives off UV that can damage your eyes, which is why it stays behind the fume hood glass. Never touch the high-voltage contacts on the discharge tubes.` },
    { h: 'Part B: Hydrogen and the Rydberg constant',
      body: `Read the hydrogen lines, convert each scale reading to a wavelength using your calibration line, then:
      <ol><li>% error vs the known wavelength: |measured − true| ÷ true × 100%</li>
      <li>Convert Å to cm (× 10⁻⁸), then ν̃ = 1/λ</li>
      <li>Assign n<sub>higher</sub> (3, 4, 5...) and n<sub>lower</sub> = 2 from the diagram</li>
      <li>R<sub>H</sub> = ν̃ ÷ (1/2² − 1/n²)</li>
      <li>% error vs 109,678 cm⁻¹, then average</li></ol>` },
    { h: 'Parts C, D, E: unknowns, flames and lamps',
      body: `<b>Unknown gas tubes:</b> match the line pattern to known spectra.
      <br><b>Metal chloride flame tests:</b> clean the nickel wire loop by dipping in DI water and holding it in the Bunsen flame, three times. Dip in the salt solution, hold in the flame and look through the spectroscope. Flame colours come from the metal cation: Na yellow-orange, Li crimson, Sr red, Ca orange-red, K lilac, Cu green, Ba yellow-green.
      <br><b>Incandescent (tungsten):</b> a hot solid gives a continuous spectrum, all colours, no lines.
      <br><b>Fluorescent:</b> a continuous spectrum from the phosphor coating plus bright lines that match mercury, because fluorescent tubes contain mercury vapour.` },
    { h: 'Emission vs absorption',
      body: `Emission: excited atoms give off light, so you see bright coloured lines on black. Absorption: white light passes through cool atoms, which absorb exactly the wavelengths they would emit, so you see a rainbow with dark lines missing. Same element, same wavelengths, opposite look.` },
  ],
  steps: [
    { title: 'Calibrate with the mercury lamp', where: 'Fume hood (behind glass)',
      do: 'Hold the spectroscope 30-40 cm from the mercury tube, slit aligned. Record the colour and scale position (±0.1 mm) of each line: red, yellow, green, blue, violet.',
      why: 'Each spectroscope scale is slightly different. Known mercury wavelengths let you build a graph that converts your scale readings into real wavelengths. The hood glass blocks the UV.',
      record: 'Colour and scale position of each Hg line',
      scene: { vessel: 'spectro', lines: [650.0, 579.0, 546.1, 435.8, 404.7], lamp: '#d8e4ff' },
      zoom: { caption: 'Mercury electrons excited by the discharge fall back and emit photons only at certain energies.',
        species: [{ id: 'e', label: 'e⁻', color: '#7ad0ff', n: 10, mode: 'orbit' }, { id: 'ph', label: 'hν', color: '#9cff8a', n: 0, mode: 'photon' }], changes: [{ from: 'e', to: 'ph', frac: 0.6, keep: true }] } },
    { title: 'Measure the hydrogen spectrum', where: 'Bench (hydrogen lamp)',
      do: 'View the hydrogen discharge tube. Record the colour and scale position of the red, blue-green and violet lines (and any fainter ones).',
      why: 'These are the Balmer lines: electrons falling from n = 3, 4, 5, 6 down to n = 2. You will turn them into an experimental Rydberg constant.',
      record: 'Colour and scale position of each H line',
      scene: { vessel: 'spectro', lines: [656.3, 486.1, 434.0, 410.2], lamp: '#ffb3d1' },
      zoom: { caption: 'An electron dropping from n = 3 to n = 2 releases a red photon (656 nm). From n = 4 it is blue-green (486 nm).',
        species: [{ id: 'e', label: 'e⁻', color: '#7ad0ff', n: 6, mode: 'orbit' }, { id: 'ph', label: 'hν', color: '#ff4d4d', n: 0, mode: 'photon' }], changes: [{ from: 'e', to: 'ph', frac: 0.6, keep: true }] } },
    { title: 'Light the Bunsen burner correctly', where: 'Bench',
      do: 'Check the hose for cracks and its connection. Close the air ports, open the bench gas valve, and light with the striker right away from the side. Open the air until you get a quiet blue flame with a light blue inner cone.',
      why: 'A yellow, sooty flame means too little air: incomplete combustion, cooler, and it would add its own yellow glow to your spectra. A blue flame is hotter and nearly invisible, so the metal colour stands out.',
      scene: { vessel: 'burner', flame: 'yellow', toFlame: 'blue' },
      zoom: { caption: 'With enough oxygen, methane burns completely to CO₂ and H₂O. Without enough, glowing soot particles make the yellow light.',
        species: [{ id: 'CH4', label: 'CH₄', color: '#cfd8dc', n: 8, mode: 'free' }, { id: 'O2', label: 'O₂', color: '#ff8a80', n: 16, mode: 'free' }, { id: 'CO2', label: 'CO₂', color: '#90a4ae', n: 0, mode: 'gas' }, { id: 'H2O', label: 'H₂O', color: '#9fd3ee', n: 0, mode: 'gas' }],
        changes: [{ from: 'CH4', to: 'CO2' }, { from: 'O2', to: 'H2O', frac: 1 }] } },
    { title: 'Flame test the metal salts', where: 'Bench',
      do: 'Clean the nickel wire loop: dip in DI water, hold in the flame, three times. Dip in the first salt, hold in the flame and view through the spectroscope. Record flame colour and line positions. Clean and repeat for each salt.',
      why: 'Leftover salt from the last user or last solution would add its own colour. Sodium contamination especially gives a strong yellow that drowns out others.',
      record: 'Unknown code; flame colour; line colours and positions',
      scene: { vessel: 'burner', flame: 'blue', wire: true, toFlame: 'metal' },
      zoom: { caption: 'Flame heat excites electrons in the metal ions. Each metal has its own energy gaps, so its own colours.',
        species: [{ id: 'M', label: 'Na⁺', color: '#ffcc33', n: 8, mode: 'orbit' }, { id: 'ph', label: 'hν', color: '#ffcc33', n: 0, mode: 'photon' }], changes: [{ from: 'M', to: 'ph', frac: 0.7, keep: true }] } },
    { title: 'Turn the burner off at the gas valve', where: 'Bench',
      do: 'When finished, turn the bench gas valve fully off. Let the burner cool before returning it.',
      why: 'A burner left on, or gas left flowing, is a fire and explosion hazard and is a standard safety deduction. The barrel stays hot for minutes.',
      scene: { vessel: 'burner', flame: 'blue', toFlame: 'off' },
      zoom: { caption: 'No fuel, no flame.', species: [{ id: 'CH4', label: 'CH₄', color: '#cfd8dc', n: 6, mode: 'free' }], changes: [{ from: 'CH4', to: null }] } },
    { title: 'Compare fluorescent and incandescent light', where: 'Side bench',
      do: 'View the tungsten (incandescent) lamp and the fluorescent lamp. Record whether the spectrum is continuous and the colour and position of any lines.',
      why: 'A hot solid gives a continuous spectrum. A fluorescent tube contains mercury vapour, so on top of its continuous glow you see the mercury lines you calibrated with.',
      record: 'Description of each spectrum',
      scene: { vessel: 'spectro', continuous: true, lines: [546.1, 435.8, 404.7, 579.0], lamp: '#fffbe8' },
      zoom: { caption: 'In a hot filament, atoms are packed so closely that every energy is possible: a smooth rainbow.',
        species: [{ id: 'W', label: 'W', color: '#ffb74d', n: 24, mode: 'lattice' }, { id: 'ph', label: 'hν', color: '#ffffff', n: 0, mode: 'photon' }], changes: [{ from: 'W', to: 'ph', frac: 0.5, keep: true }] } },
  ],
  quiz: [
    { q: 'Which series of hydrogen lines is visible?', options: ['Balmer (n_lower = 2)', 'Lyman (n_lower = 1)', 'Paschen (n_lower = 3)', 'Brackett (n_lower = 4)', 'Pfund (n_lower = 5)'], answer: 0, explain: 'Balmer lines end on n = 2 and fall in the visible range.' },
    { q: 'Why must you calibrate your spectroscope?', options: ['Each spectroscope scale reads slightly differently, so known lines are needed to convert scale readings to wavelengths', 'The mercury lamp changes colour over time', 'To make the lines brighter', 'Because hydrogen has no visible lines', 'To measure the voltage of the lamp'], answer: 0, explain: 'The calibration graph is unique to your spectroscope; do not switch spectroscopes.' },
    { q: 'Why is the mercury lamp behind the fume hood glass?', options: ['It emits UV light that can damage your eyes', 'Mercury vapour is flammable', 'It needs to be kept cold', 'The hood makes the lines brighter', 'It produces NO₂ gas'], answer: 0, explain: 'The glass blocks UV. Do not open the hood.' },
    { q: 'What spectrum does an incandescent (tungsten) bulb give?', options: ['Continuous, with no distinct lines', 'Only red and violet lines', 'The hydrogen line spectrum', 'The mercury line spectrum only', 'Dark lines on a bright background'], answer: 0, explain: 'A hot solid emits all wavelengths.' },
    { q: 'Why does a fluorescent lamp show some distinct lines on top of a continuous spectrum?', options: ['It contains mercury vapour, so mercury lines appear', 'It contains hydrogen', 'The glass filters out some colours', 'It is an absorption spectrum', 'Fluorescent lamps are hotter than tungsten lamps'], answer: 0, explain: 'The hint in the manual: the lines look like another spectrum you viewed (mercury).' },
    { q: 'How should the nickel wire be cleaned between metal salts?', options: ['Dip in DI water and hold in the flame, repeated three times', 'Wipe with paper towel', 'Dip in concentrated HNO₃', 'Sand it', 'Rinse with tap water once'], answer: 0, explain: 'This removes residual salt that would contaminate the next flame colour.' },
    { q: 'How far should the spectroscope slit be from the discharge tube?', options: ['30-40 cm', '1-2 cm', '1-2 m', 'Touching the tube', 'It does not matter'], answer: 0, explain: 'Too close: lines wander (light not collimated). Too far: too dim.' },
    { q: 'Compared to emission lines, the dark lines in an absorption spectrum of the same element appear:', options: ['At the same wavelengths', 'At longer wavelengths', 'At shorter wavelengths', 'Only in the ultraviolet', 'At random wavelengths'], answer: 0, explain: 'An atom absorbs exactly the energies it emits.' },
    { q: 'A yellow, luminous Bunsen flame means:', options: ['Too little air; incomplete combustion producing glowing soot', 'Too much air; the hottest possible flame', 'The gas is turned off', 'Sodium contamination only', 'The flame is ideal for flame tests'], answer: 0, explain: 'Open the air ports to get a blue flame with an inner cone.' },
    { q: 'Which transition gives the red hydrogen line at 656 nm?', options: ['n = 3 → n = 2', 'n = 2 → n = 1', 'n = 4 → n = 2', 'n = 2 → n = 3', 'n = 6 → n = 2'], answer: 0, explain: 'The smallest Balmer gap gives the lowest energy, longest wavelength line.' },
  ],
  test: [
    { type: 'odd', q: 'Choose the one INCORRECT statement about atomic spectra:', options: ['Emission lines are produced when electrons fall to lower energy levels', 'Each element has a unique line spectrum', 'A larger energy gap gives a longer wavelength photon', 'Wavenumber is the reciprocal of wavelength', 'Lyman lines are in the ultraviolet'], answer: 2, explain: 'Energy and wavelength are inversely related: larger gap, shorter wavelength.' },
    { type: 'odd', q: 'Choose the one CORRECT statement about Experiment 5:', options: ['The calibration graph plots scale reading on the y-axis', 'Any spectroscope can be used for Part B after calibrating another', 'DI water rinsing alone cleans the nickel wire', 'The wavelength axis of the calibration graph spans 4000-7000 Å', 'Hydrogen lamps are kept inside the fume hoods'], answer: 3, explain: 'Wavelength (Å) on the y-axis from 4000 to 7000; scale reading (mm) on the x-axis.' },
    { q: 'An electron in hydrogen moves from n = 2 to n = 5. This is:', options: ['Absorption of energy', 'Emission of a visible photon', 'Emission of a UV photon', 'Ionization', 'No energy change'], answer: 0, explain: 'Moving to a higher level requires absorbing energy.' },
    { q: 'Using the energy level diagram, the wavenumber for the n = 4 → n = 2 transition is closest to:', options: ['20,565 cm⁻¹', '6,855 cm⁻¹', '27,420 cm⁻¹', '34,275 cm⁻¹', '102,823 cm⁻¹'], answer: 0, explain: '−6,855 − (−27,420) = 20,565 cm⁻¹.' },
    { q: 'Which flame colour is characteristic of sodium?', options: ['Intense yellow-orange', 'Crimson red', 'Lilac', 'Green', 'Blue'], answer: 0, explain: 'The sodium D lines near 589 nm.' },
  ],
  gens: [
    rng => {
      const nm = rng.range(400, 700);
      const A = nm * 10, cm = A * 1e-8, wn = 1 / cm;
      return numericMC({ rng,
        q: `Convert a wavelength of ${dp(A, 0)} Å to a wavenumber in cm⁻¹.`,
        correct: wn, distractors: [wn / 10, wn * 10, 1 / (A * 1e-10), A],
        format: v => sig(v, 4), unit: 'cm⁻¹',
        explain: `${dp(A, 0)} Å × 10⁻⁸ cm/Å = ${(cm).toExponential(3)} cm. ν̃ = 1/λ = ${sig(wn, 4)} cm⁻¹.` });
    },
    rng => {
      const [n, , nm] = rng.pick(H_LINES);
      const meas = nm * (1 + rng.range(-0.012, 0.012));
      const wn = 1 / (meas * 1e-7);
      const R = wn / (1 / 4 - 1 / (n * n));
      return numericMC({ rng,
        q: `A hydrogen line is measured at ${dp(meas * 10, 0)} Å and assigned to the n = ${n} → n = 2 transition. Calculate the experimental Rydberg constant.`,
        correct: R, distractors: [wn / (1 - 1 / (n * n)), wn * (1 / 4 - 1 / (n * n)), wn / (1 / 4 + 1 / (n * n)), wn],
        format: v => sig(v, 5).replace(/\B(?=(\d{3})+(?!\d))/g, ','), unit: 'cm⁻¹',
        explain: `ν̃ = 1 ÷ (${dp(meas * 10, 0)} × 10⁻⁸ cm) = ${sig(wn, 5)} cm⁻¹. R_H = ν̃ ÷ (1/2² − 1/${n}²) = ${sig(wn, 5)} ÷ ${sig(1 / 4 - 1 / (n * n), 4)} = ${sig(R, 5)} cm⁻¹.` });
    },
    rng => {
      const exp = RH * (1 + rng.range(-0.03, 0.03));
      const e = Math.abs(exp - RH) / RH * 100;
      return numericMC({ rng,
        q: `An experimental Rydberg constant of ${sig(exp, 5)} cm⁻¹ is obtained. What is the percent error? (R_H = 109,678 cm⁻¹)`,
        correct: e, distractors: [e * 10, Math.abs(exp - RH), e / 100, e * 2],
        format: v => sig(v, 3), unit: '%',
        explain: `|${sig(exp, 5)} − 109,678| ÷ 109,678 × 100% = ${sig(e, 3)}%.` });
    },
    rng => {
      const nh = rng.int(3, 7), nl = rng.pick([1, 2, 2, 3]);
      const hi = Math.max(nh, nl + 1);
      const wn = RH * (1 / (nl * nl) - 1 / (hi * hi));
      const nm = 1 / wn * 1e7;
      return numericMC({ rng,
        q: `Use the Rydberg equation (R_H = 109,678 cm⁻¹) to find the wavelength of light emitted when an electron falls from n = ${hi} to n = ${nl}.`,
        correct: nm, distractors: [1 / (RH * (1 / (nl * nl) + 1 / (hi * hi))) * 1e7, wn, nm / 10, 1 / (RH * (1 / nl - 1 / hi)) * 1e7],
        format: v => sig(v, 4), unit: 'nm',
        explain: `ν̃ = 109,678 × (1/${nl}² − 1/${hi}²) = ${sig(wn, 5)} cm⁻¹. λ = 1/ν̃ = ${(1 / wn).toExponential(4)} cm = ${sig(nm, 4)} nm (${nl === 1 ? 'ultraviolet, Lyman' : nl === 2 ? 'Balmer' : 'infrared, Paschen'}).` });
    },
    rng => {
      // calibration line interpolation
      const s = rng.range(0.9, 1.1), b = rng.range(2400, 3000); // λ(Å) = b + k*mm
      const k = rng.range(560, 640) * s / 10; // Å per mm
      const mm = rng.range(5, 7.5);
      const lam = b + k * mm;
      const p1 = [4.0, b + k * 4.0], p2 = [7.0, b + k * 7.0];
      return numericMC({ rng,
        q: `On a calibration line, a scale reading of ${dp(p1[0], 1)} mm corresponds to ${dp(p1[1], 0)} Å and ${dp(p2[0], 1)} mm corresponds to ${dp(p2[1], 0)} Å. What wavelength corresponds to a reading of ${dp(mm, 1)} mm?`,
        correct: lam, distractors: [lam + 300, lam - 250, (p1[1] + p2[1]) / 2, mm * 1000],
        format: v => dp(v, 0), unit: 'Å',
        explain: `Slope = (${dp(p2[1], 0)} − ${dp(p1[1], 0)}) ÷ (${dp(p2[0], 1)} − ${dp(p1[0], 1)}) = ${dp(k, 1)} Å/mm. λ = ${dp(p1[1], 0)} + ${dp(k, 1)} × (${dp(mm, 1)} − ${dp(p1[0], 1)}) = ${dp(lam, 0)} Å.` });
    },
  ],
  faq: [
    ['Why does my calibration line not go through every point?', 'Reading positions to ±0.1 mm has some scatter. Draw the best straight line with a ruler; do not connect the dots.'],
    ['How do I know which n a hydrogen line comes from?', 'All visible hydrogen lines end on n = 2. The longest wavelength (red) is the smallest gap, n = 3. Then blue-green n = 4, violet n = 5, faint violet n = 6.'],
    ['Why does the fluorescent lamp spectrum look like mercury?', 'Fluorescent tubes contain mercury vapour. The UV from mercury makes the phosphor coating glow (continuous), and the visible mercury lines also come through.'],
    ['Why is R_H 109,678 cm⁻¹ and also 2.179 × 10⁻¹⁸ J?', 'They are the same energy in different units. E = hcν̃, so 6.626 × 10⁻³⁴ J·s × 2.998 × 10¹⁰ cm/s × 109,678 cm⁻¹ = 2.179 × 10⁻¹⁸ J.'],
  ],
};

export default exp5;
