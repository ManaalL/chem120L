// 2D bench-scene renderer for the step player. Logical canvas: 800 x 500.
const W = 800, H = 500;

const mix = (a, b, t) => {
  const pa = hex(a), pb = hex(b);
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
};
function hex(c) {
  if (c.startsWith('rgb')) return c.match(/\d+/g).slice(0, 3).map(Number);
  const h = c.replace('#', '');
  const f = h.length === 3 ? h.split('').map(x => x + x).join('') : h;
  return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16));
}
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

export class Scene {
  constructor(canvas) {
    this.c = canvas; this.ctx = canvas.getContext('2d');
    this.spec = null; this.t = 0; this.time = 0; this.parts = [];
    this.resize();
  }
  resize() {
    const r = this.c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    this.c.width = Math.max(1, r.width * d); this.c.height = Math.max(1, r.height * d);
    this.scale = Math.min(this.c.width / W, this.c.height / H);
    this.ox = (this.c.width - W * this.scale) / 2; this.oy = (this.c.height - H * this.scale) / 2;
  }
  set(spec) { this.spec = spec || {}; this.t = 0; this.parts = []; }
  // progress 0..1 of the step animation
  draw(progress, dt) {
    const s = this.spec; if (!s) return;
    this.time += dt; this.t = progress;
    const ctx = this.ctx, p = ease(Math.min(1, progress));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.c.width, this.c.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    this.room(s);
    const liq = s.liquid ? {
      color: s.liquid.to ? mix(s.liquid.color, s.liquid.to, p) : s.liquid.color,
      level: s.liquid.toLevel != null ? lerp(s.liquid.level, s.liquid.toLevel, p) : s.liquid.level,
    } : null;
    const sol = s.solid ? {
      ...s.solid,
      color: s.solid.to && typeof s.solid.to === 'string' ? mix(s.solid.color, s.solid.to, p) : s.solid.color,
      amount: typeof s.solid.to === 'number' ? lerp(s.solid.amount, s.solid.to, p) : s.solid.toAmount != null ? lerp(s.solid.amount, s.solid.toAmount, p) : s.solid.amount,
    } : null;
    const cx = 400, base = 400;
    ctx.save();
    let rock = 0;
    if (s.swirl) rock = Math.sin(this.time * 5) * 0.05;
    if (s.tilt) rock = -0.35 * Math.min(1, progress * 1.6) * (progress < .85 ? 1 : (1 - progress) / .15);
    if (s.heat) this.heat(s.heat, cx, base);
    if (s.ice) this.iceBath(cx, base);
    ctx.translate(cx, base); ctx.rotate(rock); ctx.translate(-cx, -base);
    const v = s.vessel;
    if (v === 'beaker') this.beaker(cx, base, 150, 190, liq, sol, s);
    else if (v === 'erlenmeyer') this.erlen(cx, base, liq, sol, s);
    else if (v === 'rbf') this.rbf(cx, base, liq, sol, s);
    else if (v === 'volflask') this.volflask(cx, base, liq);
    else if (v === 'burette') this.burette(cx, 70, 360, liq, false);
    else if (v === 'column') this.column(cx, s, liq, p);
    else if (v === 'dish') this.dish(cx, base, liq, sol);
    else if (v === 'buchner') this.buchner(cx, base, liq, sol);
    else if (v === 'balance') this.balance(cx, base, sol, s.readout);
    else if (v === 'spectro') this.spectro(s, p);
    else if (v === 'burner') this.burnerScene(s, p);
    else if (v === 'meltemp') this.meltemp(cx, base, s.readout, p);
    ctx.restore();
    if (s.burette && v !== 'burette') this.burette(cx + 6, -40, 250, { color: '#f5f7f8', level: lerp(.9, .55, p) }, true, s.vessel === 'erlenmeyer' ? 300 : 260);
    if (s.add) this.addition(s.add, cx, p, v);
    if (s.stir) this.rod(cx, base, s.vessel);
    if (s.bubbles && (liq ? liq.level > 0.02 : true)) this.bubbles(cx, base, s.vessel, liq);
    if (s.gas) this.gas(s.gas, cx, v === 'beaker' ? base - 190 : base - 200, s.swirl && !s.solid ? 1 - p : 1);
    if (s.foam) { const ctx2 = this.ctx; const f = Math.min(1, progress * 1.5); ctx2.fillStyle = 'rgba(240,214,140,.95)'; for (let i = 0; i < 26; i++) { const yy = 210 - f * 260 * (i / 26) - 10; ctx2.beginPath(); ctx2.arc(cx + Math.sin(i * 1.7 + this.time * 2) * 40 * (i / 26), yy, 58 - i * .9, 0, 7); ctx2.fill(); } }
    if (s.hood) this.hood();
    if (s.snorkel) this.snorkel(cx);
    if (s.thermo) this.thermo(cx + 60, base, s.thermo);
    if (s.ph) this.phPaper(cx, p);
  }
  room(s) {
    const ctx = this.ctx;
    const bg = ctx.createLinearGradient(0, -100, 0, 420); bg.addColorStop(0, '#eef2fa'); bg.addColorStop(1, '#e6eef6'); ctx.fillStyle = bg; ctx.fillRect(-400, -400, W + 800, H + 800);
    // back wall cabinets
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.strokeStyle = 'rgba(160,180,205,.35)'; ctx.lineWidth = 2;
    for (let i = -2; i < 8; i++) { ctx.beginPath(); ctx.roundRect(i * 130 + 10, 40, 118, 150, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(160,180,205,.6)'; ctx.beginPath(); ctx.roundRect(i * 130 + 50, 172, 38, 5, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; }
    // bench
    ctx.fillStyle = '#2f3846'; ctx.fillRect(-400, 400, W + 800, 22);
    ctx.fillStyle = '#f7f9fc'; ctx.fillRect(-400, 422, W + 800, 200);
    ctx.strokeStyle = 'rgba(160,180,205,.35)'; for (let i = -3; i < 9; i++) { ctx.beginPath(); ctx.roundRect(i * 120 + 4, 432, 112, 90, 8); ctx.stroke(); ctx.fillStyle = 'rgba(160,180,205,.6)'; ctx.fillRect(i * 120 + 44, 444, 32, 4); }
  }
  glass(path) {
    const ctx = this.ctx;
    ctx.save(); path(); ctx.fillStyle = 'rgba(220,235,245,.25)'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,110,125,.85)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  }
  shine(x, y, h) { const ctx = this.ctx; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.stroke(); }
  beaker(cx, base, w, h, liq, sol, s) {
    const ctx = this.ctx, x0 = cx - w / 2, top = base - h;
    if (liq && liq.level > 0) {
      const lh = h * liq.level;
      ctx.fillStyle = liq.color; ctx.globalAlpha = .82; ctx.fillRect(x0 + 2, base - lh, w - 4, lh); ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + 4, base - lh + 1); ctx.lineTo(x0 + w - 4, base - lh + 1); ctx.stroke();
    }
    if (sol) this.solid(sol, cx, base, w - 12, liq);
    this.glass(() => { ctx.beginPath(); ctx.moveTo(x0 - 8, top); ctx.lineTo(x0, top + 8); ctx.lineTo(x0, base); ctx.lineTo(x0 + w, base); ctx.lineTo(x0 + w, top); });
    ctx.strokeStyle = 'rgba(90,110,125,.6)'; ctx.lineWidth = 1.5;
    for (let i = 1; i <= 4; i++) { const y = base - h * i / 5; ctx.beginPath(); ctx.moveTo(x0 + w - 30, y); ctx.lineTo(x0 + w - 8, y); ctx.stroke(); }
    this.shine(x0 + 14, top + 20, h - 40);
  }
  erlen(cx, base, liq, sol) {
    const ctx = this.ctx, bw = 180, h = 200, nw = 40, top = base - h;
    const path = () => { ctx.beginPath(); ctx.moveTo(cx - nw / 2, top); ctx.lineTo(cx - nw / 2, top + 60); ctx.lineTo(cx - bw / 2, base); ctx.lineTo(cx + bw / 2, base); ctx.lineTo(cx + nw / 2, top + 60); ctx.lineTo(cx + nw / 2, top); };
    if (liq && liq.level > 0) {
      ctx.save(); path(); ctx.clip(); ctx.fillStyle = liq.color; ctx.globalAlpha = .85; ctx.fillRect(cx - bw, base - h * liq.level, bw * 2, h); ctx.restore();
    }
    if (sol) { ctx.save(); path(); ctx.clip(); this.solid(sol, cx, base, bw - 20, liq); ctx.restore(); }
    this.glass(path);
    this.shine(cx - 50, base - 80, 50);
  }
  rbf(cx, base, liq, sol, s) {
    const ctx = this.ctx, r = 80, cy = base - r - 10;
    const path = () => { ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2 + .25, Math.PI * 1.5 - .25); ctx.lineTo(cx - 18, cy - r - 70); ctx.lineTo(cx + 18, cy - r - 70); ctx.closePath(); };
    // clamp
    ctx.fillStyle = '#7a828a'; ctx.fillRect(cx + 18, cy - r - 50, 90, 10); ctx.fillRect(cx + 100, cy - r - 200, 8, 420);
    if (liq && liq.level > 0) { ctx.save(); path(); ctx.clip(); ctx.fillStyle = liq.color; ctx.globalAlpha = .85; ctx.fillRect(cx - r, cy + r - 2 * r * liq.level - 30, 2 * r, 2 * r * liq.level + 40); ctx.restore(); }
    if (sol) { ctx.save(); path(); ctx.clip(); this.solid(sol, cx, cy + r, 2 * r - 30, liq); ctx.restore(); }
    this.glass(path);
    this.shine(cx - 50, cy - 30, 50);
  }
  volflask(cx, base, liq) {
    const ctx = this.ctx, r = 75, cy = base - r, nw = 26, ntop = cy - r - 190;
    const path = () => { ctx.beginPath(); ctx.moveTo(cx - nw / 2, ntop); ctx.lineTo(cx - nw / 2, cy - r + 8); ctx.quadraticCurveTo(cx - r - 30, cy - r + 30, cx - r, cy + 20); ctx.quadraticCurveTo(cx - r + 5, base, cx, base); ctx.quadraticCurveTo(cx + r - 5, base, cx + r, cy + 20); ctx.quadraticCurveTo(cx + r + 30, cy - r + 30, cx + nw / 2, cy - r + 8); ctx.lineTo(cx + nw / 2, ntop); };
    if (liq && liq.level > 0) {
      const y = liq.level < .75 ? base - (2 * r + 10) * liq.level / .75 : cy - r + 8 - (liq.level - .75) / .25 * 140;
      ctx.save(); path(); ctx.clip(); ctx.fillStyle = liq.color; ctx.globalAlpha = .9; ctx.fillRect(cx - r - 40, y, 2 * r + 80, base - y); ctx.restore();
    }
    this.glass(path);
    ctx.strokeStyle = '#2b2f33'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - nw / 2 - 4, cy - r - 130); ctx.lineTo(cx + nw / 2 + 4, cy - r - 130); ctx.stroke();
    ctx.fillStyle = '#5e666e'; ctx.font = '13px DM Sans'; ctx.fillText('100 mL', cx + 22, cy - r - 126);
    ctx.fillStyle = '#2b2f33'; ctx.fillText('calibration mark', cx + 22, cy - r - 110);
  }
  burette(cx, top, len, liq, small, tipY) {
    const ctx = this.ctx, w = 18;
    ctx.fillStyle = '#7a828a'; ctx.fillRect(cx + 150, top - 60, 8, len + 400); ctx.fillRect(cx + 9, top + 60, 145, 8);
    const bottom = top + len;
    if (liq) { ctx.fillStyle = liq.color; ctx.globalAlpha = .9; const y = bottom - len * liq.level; ctx.fillRect(cx - w / 2 + 2, y, w - 4, bottom - y); ctx.globalAlpha = 1; }
    this.glass(() => { ctx.beginPath(); ctx.rect(cx - w / 2, top, w, len); });
    ctx.strokeStyle = 'rgba(40,40,40,.5)'; ctx.lineWidth = 1;
    for (let i = 0; i < 50; i++) { const y = top + 10 + i * (len - 20) / 50; ctx.beginPath(); ctx.moveTo(cx - w / 2, y); ctx.lineTo(cx - w / 2 + (i % 5 ? 5 : 10), y); ctx.stroke(); }
    // stopcock
    ctx.fillStyle = '#3d7fc7'; ctx.fillRect(cx - 16, bottom + 6, 32, 8);
    ctx.strokeStyle = 'rgba(90,110,125,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, bottom); ctx.lineTo(cx, bottom + 40); ctx.stroke();
    if (small) {
      const d = (this.time * 1.8) % 1; const yy = bottom + 40 + d * ((tipY || 300) - bottom - 30);
      ctx.fillStyle = 'rgba(200,220,240,.9)'; ctx.beginPath(); ctx.arc(cx, yy, 3.5, 0, 7); ctx.fill();
    }
  }
  column(cx, s, liq, p) {
    const ctx = this.ctx, top = 40, w = 46, resinTop = 190, resinBot = 360, bottom = 370;
    ctx.fillStyle = '#7a828a'; ctx.fillRect(cx + 60, 0, 8, 440); ctx.fillRect(cx + 23, 120, 40, 8);
    // reservoir
    this.glass(() => { ctx.beginPath(); ctx.moveTo(cx - 45, top); ctx.lineTo(cx - 45, top + 50); ctx.lineTo(cx - w / 2, top + 80); ctx.lineTo(cx - w / 2, bottom); ctx.lineTo(cx + w / 2, bottom); ctx.lineTo(cx + w / 2, top + 80); ctx.lineTo(cx + 45, top + 50); ctx.lineTo(cx + 45, top); });
    // resin
    ctx.fillStyle = s.resin || '#d9b97a'; ctx.fillRect(cx - w / 2 + 3, resinTop, w - 6, resinBot - resinTop);
    ctx.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 90; i++) { const x = cx - w / 2 + 5 + ((i * 37) % (w - 10)), y = resinTop + 3 + ((i * 53) % (resinBot - resinTop - 6)); ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); }
    if (s.band) { const bh = s.drip && s.vessel === 'column' && s.liquid && s.liquid.toLevel != null && !s.add ? 22 * p : 22; ctx.fillStyle = s.band; ctx.globalAlpha = .85; ctx.fillRect(cx - w / 2 + 3, resinTop, w - 6, bh); ctx.globalAlpha = 1; }
    // liquid above resin
    if (liq) {
      const lvl = liq.level; // 0.42 = just above resin
      const y = resinTop - 4 - (lvl - .42) / .58 * (resinTop - top - 10);
      ctx.fillStyle = liq.color; ctx.globalAlpha = .7;
      ctx.fillRect(cx - w / 2 + 3, Math.max(y, top + 80), w - 6, resinTop - Math.max(y, top + 80));
      if (y < top + 80) ctx.fillRect(cx - 42, y, 84, top + 80 - y);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#c4122f'; ctx.fillRect(cx - 14, bottom + 6, 28, 7);
    ctx.strokeStyle = 'rgba(90,110,125,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, bottom); ctx.lineTo(cx, bottom + 34); ctx.stroke();
    if (s.drip) { const d = (this.time * 1.0) % 1; ctx.fillStyle = 'rgba(200,220,240,.95)'; ctx.beginPath(); ctx.arc(cx, bottom + 34 + d * 40, 3.5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#5e666e'; ctx.font = '13px DM Sans'; ctx.fillText('resin bed', cx + 80, resinTop + 60); ctx.fillText('stopcock', cx + 80, bottom + 12);
  }
  dish(cx, base, liq, sol) {
    const ctx = this.ctx, r = 110;
    const path = () => { ctx.beginPath(); ctx.ellipse(cx, base - 60, r, 60, 0, 0, Math.PI); ctx.closePath(); };
    ctx.fillStyle = '#f7f4ee'; path(); ctx.fill();
    if (liq && liq.level > 0.01) { ctx.save(); path(); ctx.clip(); ctx.fillStyle = liq.color; ctx.globalAlpha = .8; ctx.fillRect(cx - r, base - 60 + 60 * (1 - liq.level * 4), 2 * r, 80); ctx.restore(); }
    if (sol) { ctx.save(); path(); ctx.clip(); this.solid(sol, cx, base - 2, r * 1.3, liq); ctx.restore(); }
    ctx.strokeStyle = '#b8b0a2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, base - 60, r, 60, 0, 0, Math.PI); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, base - 60, r, 10, 0, 0, Math.PI * 2); ctx.stroke();
  }
  buchner(cx, base, liq, sol) {
    const ctx = this.ctx;
    // side-arm flask
    const fp = () => { ctx.beginPath(); ctx.moveTo(cx - 22, base - 190); ctx.lineTo(cx - 22, base - 140); ctx.lineTo(cx - 100, base); ctx.lineTo(cx + 100, base); ctx.lineTo(cx + 22, base - 140); ctx.lineTo(cx + 22, base - 190); };
    if (liq) { ctx.save(); fp(); ctx.clip(); ctx.fillStyle = liq.color; ctx.globalAlpha = .8; ctx.fillRect(cx - 100, base - 190 * liq.level, 200, 200); ctx.restore(); }
    this.glass(fp);
    ctx.strokeStyle = 'rgba(90,110,125,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + 22, base - 175); ctx.lineTo(cx + 60, base - 185); ctx.stroke();
    ctx.strokeStyle = '#8a6d4b'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(cx + 60, base - 185); ctx.quadraticCurveTo(cx + 160, base - 200, cx + 200, base - 60); ctx.stroke();
    ctx.fillStyle = '#5e666e'; ctx.font = '13px DM Sans'; ctx.fillText('to vacuum line', cx + 150, base - 30);
    // stopper + funnel
    ctx.fillStyle = '#3a3d40'; ctx.fillRect(cx - 24, base - 212, 48, 24);
    ctx.fillStyle = '#f7f4ee'; ctx.strokeStyle = '#b8b0a2'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 8, base - 212); ctx.lineTo(cx - 8, base - 240); ctx.lineTo(cx - 80, base - 250); ctx.lineTo(cx - 80, base - 320); ctx.lineTo(cx + 80, base - 320); ctx.lineTo(cx + 80, base - 250); ctx.lineTo(cx + 8, base - 240); ctx.lineTo(cx + 8, base - 212); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8e4da'; ctx.fillRect(cx - 74, base - 258, 148, 6);
    if (sol) { ctx.fillStyle = sol.color; for (let i = 0; i < 60 * sol.amount; i++) { const x = cx - 70 + (i * 41 % 140), y = base - 262 - (i * 13 % 18) * sol.amount; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); } }
    const d = (this.time * 2) % 1; ctx.fillStyle = 'rgba(200,220,240,.95)'; ctx.beginPath(); ctx.arc(cx, base - 205 + d * 60, 3, 0, 7); ctx.fill();
  }
  balance(cx, base, sol, readout) {
    const ctx = this.ctx;
    ctx.fillStyle = '#e9ecef'; ctx.strokeStyle = '#c5cbd1'; ctx.lineWidth = 2;
    ctx.fillRect(cx - 170, base - 70, 340, 70); ctx.strokeRect(cx - 170, base - 70, 340, 70);
    // draft shield
    ctx.fillStyle = 'rgba(210,230,245,.35)'; ctx.fillRect(cx - 150, base - 300, 300, 230); ctx.strokeRect(cx - 150, base - 300, 300, 230);
    ctx.fillStyle = '#c5cbd1'; ctx.fillRect(cx - 160, base - 308, 320, 10);
    ctx.fillStyle = '#9aa1a8'; ctx.fillRect(cx - 60, base - 86, 120, 8); ctx.fillRect(cx - 4, base - 80, 8, 12);
    if (sol) {
      if (sol.kind === 'wire') { ctx.strokeStyle = sol.color; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(cx, base - 94, 40 - i * 7, 6, 0, 0, Math.PI * 2); ctx.stroke(); } }
      else { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#9aa1a8'; ctx.fillRect(cx - 40, base - 136, 80, 50); ctx.strokeRect(cx - 40, base - 136, 80, 50); ctx.fillStyle = sol.color; ctx.beginPath(); ctx.ellipse(cx, base - 92, 30, 6, 0, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = '#1b2a1f'; ctx.fillRect(cx - 90, base - 52, 180, 34);
    ctx.fillStyle = '#7dff9b'; ctx.font = '24px DM Sans'; ctx.textAlign = 'center'; ctx.fillText(readout || '0.0000 g', cx, base - 27); ctx.textAlign = 'left';
  }
  spectro(s, p) {
    const ctx = this.ctx;
    ctx.fillStyle = '#0c0f12'; ctx.fillRect(60, 60, 680, 330);
    ctx.strokeStyle = '#3b4248'; ctx.lineWidth = 2; ctx.strokeRect(60, 60, 680, 330);
    // scale
    const x = nm => 100 + (nm - 380) / (720 - 380) * 600;
    ctx.fillStyle = '#9aa1a8'; ctx.font = '12px DM Sans';
    for (let i = 0; i <= 10; i++) { const xx = 100 + i * 60; ctx.fillRect(xx, 330, 1, 12); ctx.fillText(String(i), xx - 4, 358); for (let k = 1; k < 10 && i < 10; k++) ctx.fillRect(xx + k * 6, 330, 1, 5); }
    ctx.fillText('scale (mm)', 640, 376);
    if (s.continuous) {
      const g = ctx.createLinearGradient(x(400), 0, x(700), 0);
      ['#5a00b0', '#2233ff', '#00b7ff', '#00d26a', '#c8f000', '#ffd400', '#ff8a00', '#ff1a1a'].forEach((c, i) => g.addColorStop(i / 7, c));
      ctx.globalAlpha = .55 * Math.min(1, p * 2); ctx.fillStyle = g; ctx.fillRect(x(400), 120, x(700) - x(400), 190); ctx.globalAlpha = 1;
    }
    (s.lines || []).forEach((nm, i) => {
      const a = Math.min(1, Math.max(0, p * 2.2 - i * .25));
      ctx.globalAlpha = a; ctx.fillStyle = nmColor(nm); ctx.shadowColor = nmColor(nm); ctx.shadowBlur = 18;
      ctx.fillRect(x(nm) - 2.5, 120, 5, 190); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      if (a > .5) { ctx.fillStyle = '#cfd5da'; ctx.font = '12px DM Sans'; ctx.fillText(nm.toFixed(1) + ' nm', x(nm) - 26, 110 - (i % 2) * 16); }
    });
    ctx.fillStyle = '#cfd5da'; ctx.font = '14px DM Sans'; ctx.fillText('View through the spectroscope', 76, 86);
  }
  burnerScene(s, p) {
    const ctx = this.ctx, cx = 400, base = 400;
    // gas valve and hose
    ctx.fillStyle = '#9aa1a8'; ctx.fillRect(640, 300, 30, 100); ctx.fillStyle = '#e0b100'; ctx.fillRect(628, 306, 54, 10);
    ctx.strokeStyle = '#b5533c'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(640, 340); ctx.quadraticCurveTo(540, 420, 440, 386); ctx.stroke();
    // burner
    ctx.fillStyle = '#4a4f54'; ctx.fillRect(cx - 50, base - 14, 100, 14);
    ctx.fillStyle = '#7a828a'; ctx.fillRect(cx - 12, base - 170, 24, 156);
    ctx.fillStyle = '#5e666e'; ctx.fillRect(cx - 16, base - 60, 32, 16);
    ctx.fillStyle = '#2b2f33'; ctx.fillRect(cx - 20, base - 30, 40, 12);
    let f = s.flame, to = s.toFlame;
    const t = Math.min(1, p * 1.4);
    const top = base - 170;
    const fl = (kind, alpha) => {
      if (kind === 'off' || alpha <= 0) return;
      const flick = Math.sin(this.time * 13) * 4;
      ctx.globalAlpha = alpha;
      if (kind === 'yellow') {
        const g = ctx.createLinearGradient(0, top - 170, 0, top);
        g.addColorStop(0, 'rgba(255,170,40,0)'); g.addColorStop(.3, 'rgba(255,190,60,.9)'); g.addColorStop(1, 'rgba(255,230,120,.95)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 14, top); ctx.quadraticCurveTo(cx - 40, top - 80, cx + flick, top - 170); ctx.quadraticCurveTo(cx + 40, top - 80, cx + 14, top); ctx.fill();
      } else {
        const outer = kind === 'metal' ? (s.metal || 'rgba(255,190,40,.85)') : 'rgba(90,120,255,.55)';
        ctx.fillStyle = outer; ctx.beginPath(); ctx.moveTo(cx - 13, top); ctx.quadraticCurveTo(cx - 26, top - 60, cx + flick / 2, top - 120); ctx.quadraticCurveTo(cx + 26, top - 60, cx + 13, top); ctx.fill();
        ctx.fillStyle = 'rgba(150,220,255,.9)'; ctx.beginPath(); ctx.moveTo(cx - 9, top); ctx.quadraticCurveTo(cx - 8, top - 30, cx, top - 46); ctx.quadraticCurveTo(cx + 8, top - 30, cx + 9, top); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    if (to && to !== f) { fl(f, 1 - t); fl(to, t); } else fl(f, 1);
    if (s.wire) { ctx.strokeStyle = '#b9bec3'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(560, 120); ctx.lineTo(cx + 6, top - 60); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, top - 62, 7, 0, 7); ctx.stroke(); }
    ctx.fillStyle = '#5e666e'; ctx.font = '13px DM Sans';
    ctx.fillText('barrel (air)', cx + 22, base - 52); ctx.fillText('needle valve (gas)', cx + 26, base - 20); ctx.fillText('bench gas valve', 610, 292);
  }
  meltemp(cx, base, readout, p) {
    const ctx = this.ctx;
    ctx.fillStyle = '#3c4f73'; ctx.fillRect(cx - 120, base - 220, 240, 220);
    ctx.fillStyle = '#1b1f24'; ctx.fillRect(cx - 80, base - 200, 160, 50);
    ctx.fillStyle = '#ff7043'; ctx.font = '26px DM Sans'; ctx.textAlign = 'center'; ctx.fillText((120 + 52 * p).toFixed(1) + ' °C', cx, base - 166); ctx.textAlign = 'left';
    ctx.fillStyle = '#e9ecef'; for (let i = 0; i < 3; i++) ctx.fillRect(cx - 40 + i * 30, base - 290, 6, 110);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 40, base - 200, 6, 14); ctx.fillRect(cx - 10, base - 200, 6, 14);
    ctx.fillStyle = '#cfd5da'; ctx.font = '12px DM Sans'; ctx.fillText('crude', cx - 60, base - 296); ctx.fillText('pure', cx - 12, base - 296);
    ctx.fillStyle = '#9fb2d6'; ctx.fillRect(cx - 60, base - 120, 120, 70); ctx.fillStyle = '#ffd36e'; ctx.globalAlpha = .5 + .5 * p; ctx.beginPath(); ctx.arc(cx, base - 85, 22, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
  solid(sol, cx, base, w, liq) {
    const ctx = this.ctx, a = sol.amount;
    if (a <= 0.01) return;
    ctx.fillStyle = sol.color;
    if (sol.kind === 'wire') {
      ctx.strokeStyle = sol.color; ctx.lineWidth = 5 * Math.max(.2, a / .6);
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(cx, base - 10, (w / 2 - 20) * (1 - i * .2), 8, 0, 0, Math.PI * 2); ctx.globalAlpha = Math.min(1, a / .6); ctx.stroke(); }
      ctx.globalAlpha = 1;
    } else if (sol.kind === 'ppt') {
      const top = liq ? base - 190 * liq.level : base - 60;
      ctx.globalAlpha = .55 * a; ctx.fillRect(cx - w / 2, top + 4, w, base - top - 4); ctx.globalAlpha = 1;
      for (let i = 0; i < 70 * a; i++) { const x = cx - w / 2 + (i * 47 % w), y = base - 6 - (i * 29 % 40) * a; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
    } else if (sol.kind === 'powder' || sol.kind === 'chunks' || sol.kind === 'crystals') {
      const n = Math.round(80 * a), r = sol.kind === 'chunks' ? 6 : sol.kind === 'crystals' ? 4 : 3.5;
      for (let i = 0; i < n; i++) {
        const x = cx + ((i * 61) % w) - w / 2, y = base - 5 - ((i * 23) % 30) * a;
        if (sol.kind === 'crystals') { ctx.save(); ctx.translate(x, y); ctx.rotate(i); ctx.fillRect(-r, -r / 2, 2 * r, r); ctx.restore(); }
        else { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
      }
    }
  }
  heat(kind, cx, base) {
    const ctx = this.ctx;
    if (kind === 'burner') {
      ctx.fillStyle = '#7a828a'; ctx.fillRect(cx + 150, -40, 8, 450); ctx.fillRect(cx - 120, base + 2, 280, 5);
      ctx.fillStyle = '#9aa1a8'; ctx.fillRect(cx - 110, base, 220, 4);
      const flick = Math.sin(this.time * 14) * 3;
      ctx.fillStyle = 'rgba(90,120,255,.6)'; ctx.beginPath(); ctx.moveTo(cx - 10, base + 70); ctx.quadraticCurveTo(cx - 18, base + 30, cx + flick, base + 8); ctx.quadraticCurveTo(cx + 18, base + 30, cx + 10, base + 70); ctx.fill();
      ctx.fillStyle = '#7a828a'; ctx.fillRect(cx - 9, base + 70, 18, 60);
    } else if (kind === 'hotplate') {
      ctx.fillStyle = '#e6e8ea'; ctx.fillRect(cx - 130, base - 2, 260, 26); ctx.fillStyle = '#c96a2b'; ctx.globalAlpha = .4 + .2 * Math.sin(this.time * 3); ctx.fillRect(cx - 110, base - 4, 220, 5); ctx.globalAlpha = 1;
      ctx.fillStyle = '#2b2f33'; ctx.beginPath(); ctx.arc(cx + 100, base + 12, 7, 0, 7); ctx.fill();
    } else if (kind === 'bath') {
      ctx.fillStyle = '#e6e8ea'; ctx.fillRect(cx - 150, base - 2, 300, 26);
      ctx.fillStyle = 'rgba(160,210,240,.45)'; ctx.fillRect(cx - 120, base - 120, 240, 118);
      ctx.strokeStyle = 'rgba(90,110,125,.85)'; ctx.lineWidth = 3; ctx.strokeRect(cx - 120, base - 150, 240, 148);
    }
  }
  iceBath(cx, base) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(190,225,245,.5)'; ctx.fillRect(cx - 140, base - 110, 280, 110);
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.strokeStyle = 'rgba(160,200,230,.9)';
    for (let i = 0; i < 14; i++) { const x = cx - 130 + (i * 37 % 260), y = base - 100 + (i * 23 % 80); ctx.save(); ctx.translate(x, y); ctx.rotate(i * .7); ctx.fillRect(-11, -11, 22, 22); ctx.strokeRect(-11, -11, 22, 22); ctx.restore(); }
    ctx.strokeStyle = 'rgba(90,110,125,.85)'; ctx.lineWidth = 3; ctx.strokeRect(cx - 140, base - 140, 280, 140);
  }
  addition(add, cx, p, v) {
    const ctx = this.ctx;
    const show = p < .75;
    if (!show) return;
    if (add.pipette) {
      ctx.strokeStyle = 'rgba(90,110,125,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 30, -60); ctx.lineTo(cx - 30, 180); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx - 30, 60, 10, 34, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = add.color; ctx.globalAlpha = .6; ctx.beginPath(); ctx.ellipse(cx - 30, 60, 8, 32 * (1 - p), 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      const d = (this.time * 2) % 1; ctx.fillStyle = add.color; ctx.beginPath(); ctx.arc(cx - 30, 185 + d * 60, 3, 0, 7); ctx.fill();
      return;
    }
    if (add.dropper) {
      ctx.fillStyle = '#c4122f'; ctx.fillRect(cx - 6, 60, 12, 20); ctx.strokeStyle = 'rgba(90,110,125,.85)'; ctx.lineWidth = 2; ctx.strokeRect(cx - 4, 80, 8, 50);
      const d = (this.time * 1.5) % 1; ctx.fillStyle = '#cfe6f5'; ctx.beginPath(); ctx.arc(cx, 134 + d * 50, 3, 0, 7); ctx.fill();
      return;
    }
    // graduated cylinder pouring from upper left
    ctx.save(); ctx.translate(cx - 120, 120); ctx.rotate(-1.05);
    ctx.fillStyle = 'rgba(220,235,245,.4)'; ctx.fillRect(-16, -90, 32, 120); ctx.strokeStyle = 'rgba(90,110,125,.85)'; ctx.lineWidth = 3; ctx.strokeRect(-16, -90, 32, 120);
    ctx.fillStyle = add.color; ctx.globalAlpha = .8; ctx.fillRect(-14, -20 - 60 * (1 - p), 28, 40 + 60 * (1 - p) * .4); ctx.globalAlpha = 1;
    ctx.restore();
    ctx.strokeStyle = add.color; ctx.globalAlpha = .8; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 60, 150); ctx.quadraticCurveTo(cx - 40, 170, cx - 30, v === 'beaker' ? 300 : 260); ctx.stroke(); ctx.globalAlpha = 1;
  }
  rod(cx, base, v) {
    const ctx = this.ctx, a = Math.sin(this.time * 4) * 30;
    ctx.strokeStyle = 'rgba(150,170,185,.9)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx + a * .4 + 40, base - 260); ctx.lineTo(cx + a, base - 20); ctx.stroke();
  }
  bubbles(cx, base, v, liq) {
    const ctx = this.ctx;
    if (!this.parts.length) for (let i = 0; i < 26; i++) this.parts.push({ x: (Math.random() - .5) * 120, y: Math.random(), s: 2 + Math.random() * 4, v: .2 + Math.random() * .5 });
    const h = liq ? (v === 'beaker' ? 190 : 200) * Math.max(.1, liq.level) : 120;
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.5;
    this.parts.forEach(b => { b.y += b.v * 0.016; if (b.y > 1) { b.y = 0; b.x = (Math.random() - .5) * 120; } ctx.beginPath(); ctx.arc(cx + b.x, base - 6 - b.y * (h - 10), b.s, 0, 7); ctx.stroke(); });
  }
  gas(color, cx, y, amt) {
    const ctx = this.ctx;
    for (let i = 0; i < 8; i++) {
      const ph = (this.time * .25 + i / 8) % 1;
      ctx.globalAlpha = (1 - ph) * .45 * amt; ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(cx + Math.sin(i * 2 + this.time) * 40, y + 20 - ph * 200, 30 + ph * 40, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  hood() {
    const ctx = this.ctx;
    ctx.fillStyle = '#f7f8f9'; ctx.fillRect(-60, -20, 90, 520); ctx.fillRect(770, -20, 90, 520); ctx.fillRect(-60, -20, 920, 60);
    ctx.fillStyle = 'rgba(200,225,240,.18)'; ctx.fillRect(30, 40, 740, 90);
    ctx.strokeStyle = '#c5cbd1'; ctx.lineWidth = 3; ctx.strokeRect(30, 40, 740, 90);
    ctx.fillStyle = '#c4122f'; ctx.font = '600 15px DM Sans'; ctx.fillText('FUME HOOD · SASH LOWERED', 40, 30);
    ctx.fillStyle = '#e8761b'; ctx.beginPath(); ctx.arc(-15, 200, 10, 0, 7); ctx.fill(); ctx.fillStyle = '#2b8a57'; ctx.beginPath(); ctx.arc(-15, 240, 10, 0, 7); ctx.fill();
  }
  snorkel(cx) {
    const ctx = this.ctx;
    ctx.strokeStyle = '#d8dcdf'; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + 260, -40); ctx.lineTo(cx + 180, 60); ctx.lineTo(cx + 40, 120); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.fillStyle = '#c5cbd1'; ctx.beginPath(); ctx.ellipse(cx + 20, 140, 50, 18, -.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#5e666e'; ctx.font = '13px DM Sans'; ctx.fillText('snorkel', cx + 90, 160);
  }
  thermo(x, base, t) {
    const ctx = this.ctx;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#9aa1a8'; ctx.lineWidth = 2; ctx.fillRect(x, base - 300, 10, 270); ctx.strokeRect(x, base - 300, 10, 270);
    ctx.fillStyle = '#c4122f'; ctx.fillRect(x + 3, base - 160, 4, 130); ctx.beginPath(); ctx.arc(x + 5, base - 28, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#232527'; ctx.font = '16px DM Sans'; ctx.fillText(t, x + 18, base - 160);
  }
  phPaper(cx, p) {
    const ctx = this.ctx;
    ctx.fillStyle = '#fff'; ctx.fillRect(cx + 120, 380, 120, 18);
    ctx.fillStyle = mix('#f2d16b', '#e2a64a', .2); ctx.fillRect(cx + 140, 382, 14, 14);
    ctx.fillStyle = '#f2d16b'; ctx.fillRect(cx + 200, 382, 14, 14);
    ctx.fillStyle = '#5e666e'; ctx.font = '12px DM Sans'; ctx.fillText('eluate', cx + 128, 414); ctx.fillText('DI water', cx + 190, 414);
  }
}

export function nmColor(nm) {
  if (nm < 440) return '#8a2be2';
  if (nm < 470) return '#2b4bff';
  if (nm < 490) return '#00b4d8';
  if (nm < 560) return '#1fd15a';
  if (nm < 570) return '#b5e61d';
  if (nm < 585) return '#ffd400';
  if (nm < 630) return '#ff8c1a';
  return '#ff2a2a';
}
