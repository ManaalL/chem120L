// Shared helpers: chemistry formatting, random numbers, significant figures.

// Turn "Cu(NO3)2" into HTML with subscripts. Charges written with ^: "Cu^2+", "SO4^2-", "e^-".
export function chem(s) {
  let out = '';
  let i = 0;
  let prev = ''; // previous character class
  while (i < s.length) {
    const ch = s[i];
    if (ch === '^') {
      let j = i + 1, sup = '';
      while (j < s.length && /[0-9+\-−]/.test(s[j])) { sup += s[j]; j++; }
      out += `<sup>${sup.replace('-', '−')}</sup>`;
      i = j; prev = 'sup'; continue;
    }
    if (/[0-9]/.test(ch) && /[A-Za-z)\]]/.test(prev)) {
      let j = i, sub = '';
      while (j < s.length && /[0-9]/.test(s[j])) { sub += s[j]; j++; }
      out += `<sub>${sub}</sub>`;
      i = j; prev = 'sub'; continue;
    }
    out += ch;
    prev = ch;
    i++;
  }
  return out;
}

// Format text: {Formula} -> chem(Formula). Keeps the rest as HTML.
export function fmt(text) {
  if (text == null) return '';
  const withBraces = String(text).replace(/\{([^{}]+)\}/g, (_, f) => `<span class="f">${chem(f)}</span>`);
  // auto-format bare formulas like HNO3, Cu(OH)2, H2C2O4·2H2O outside of tags
  return withBraces.split(/(<[^>]+>)/).map(part => part.startsWith('<') ? part :
    part.replace(/(^|[^A-Za-z0-9>])((?:[A-Z][a-z]?|\(|\)|·\d*)(?:[A-Z][a-z]?|\d+|\(|\)|·)*)(?![A-Za-z0-9])/g, (m, pre, tok) =>
      /\d/.test(tok.replace(/^·\d*/, '')) && /^[A-Z(]/.test(tok) && (!/^[A-Z]\d$/.test(tok) || /^[HON]2$/.test(tok)) || /^(Cu|Zn|Na|H|N|S|C|O)[A-Z(]/.test(tok) && /\d/.test(tok) ? pre + chem(tok) : m)).join('');
}

// Strip formatting markers for plain text (speech, prompts)
export function plain(text) {
  if (text == null) return '';
  return String(text)
    .replace(/\{([^{}]+)\}/g, (_, f) => f.replace(/\^/g, ''))
    .replace(/<[^>]+>/g, '');
}

// Seeded random (mulberry32)
export function makeRng(seed = Date.now() % 1e9) {
  let a = seed >>> 0;
  const r = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * r());
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.normal = (mu = 0, sd = 1) => {
    let u = 0, v = 0;
    while (u === 0) u = r();
    while (v === 0) v = r();
    return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return r;
}

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Round to n significant figures, return string (keeps trailing zeros)
export function sig(x, n) {
  if (x === 0) return (0).toFixed(Math.max(0, n - 1));
  const d = Math.floor(Math.log10(Math.abs(x)));
  const dec = n - 1 - d;
  if (dec >= 0) return x.toFixed(dec);
  const p = Math.pow(10, -dec);
  return String(Math.round(x / p) * p);
}

// Fixed decimals as string
export function dp(x, n) { return Number(x).toFixed(n); }

// Scientific notation string with n sig figs, HTML
export function sci(x, n = 3) {
  const e = Math.floor(Math.log10(Math.abs(x)));
  const m = x / Math.pow(10, e);
  if (e >= -2 && e <= 4) return sig(x, n);
  return `${m.toFixed(n - 1)} × 10<sup>${e}</sup>`;
}

// Build a numeric multiple-choice question from a correct value and distractor values.
// values are numbers; format is a function number -> string
export function numericMC({ q, correct, distractors, format, unit = '', explain, tag, rng = Math.random }) {
  const seen = new Set();
  const opts = [];
  const add = (v, ok) => {
    const s = format(v) + (unit ? ' ' + unit : '');
    if (seen.has(s)) return;
    seen.add(s);
    opts.push({ s, ok });
  };
  add(correct, true);
  distractors.forEach(d => { if (isFinite(d) && d > 0) add(d, false); });
  // pad with scaled versions if needed
  let k = 1;
  while (opts.length < 5 && k < 20) { add(correct * (1 + 0.37 * k * (k % 2 ? 1 : -0.6)), false); k++; }
  const sh = shuffle(opts.slice(0, 5), rng);
  return { q, options: sh.map(o => o.s), answer: sh.findIndex(o => o.ok), explain, tag, calc: true };
}

export const M = {
  Cu: 63.55, Zn: 65.38, H: 1.008, O: 16.00, N: 14.01, S: 32.06, Na: 22.99, C: 12.01, Cl: 35.45,
  HNO3: 63.01, NaOH: 40.00, CuO: 79.55, CuSO4: 159.61, CuOH2: 97.56,
  oxalicDihydrate: 126.07, Na2S: 78.0452,
  pAP: 109.13, Ac2O: 102.09, APAP: 151.16, AcOH: 60.05,
};

export const RH = 109678; // cm^-1

export function el(tag, attrs = {}, html = '') {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  if (html) e.innerHTML = html;
  return e;
}

export function store(key, val) {
  try {
    if (val === undefined) return JSON.parse(localStorage.getItem('c120l:' + key));
    localStorage.setItem('c120l:' + key, JSON.stringify(val));
  } catch (e) { return null; }
}
