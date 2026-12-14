// Particle view for the "zoom in" molecular level. Logical canvas 800 x 500.
const W = 800, H = 500, R = 15;

export class Molecular {
  constructor(canvas) {
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.time = 0;
    this.resize();
  }
  resize() {
    const r = this.c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    this.c.width = Math.max(1, r.width * d); this.c.height = Math.max(1, r.height * d);
    this.scale = Math.min(this.c.width / W, this.c.height / H);
    this.ox = (this.c.width - W * this.scale) / 2; this.oy = (this.c.height - H * this.scale) / 2;
  }
  set(zoom) {
    this.zoom = zoom; this.parts = []; this.photons = [];
    if (!zoom) return;
    this.sp = {}; zoom.species.forEach(s => this.sp[s.id] = s);
    const lattices = zoom.species.filter(s => s.mode === 'lattice');
    let slot = 0;
    zoom.species.forEach(s => {
      for (let i = 0; i < s.n; i++) {
        const p = { id: s.id, x: 60 + Math.random() * 680, y: 60 + Math.random() * 300, vx: (Math.random() - .5) * 60, vy: (Math.random() - .5) * 60, th: Math.random(), alive: 1, slot: slot++ };
        if (s.mode === 'lattice' || s.mode === 'surface') p.lat = i;
        this.parts.push(p);
      }
    });
    // compute lattice positions per species group
    this.latCount = {};
    zoom.species.forEach(s => { if (s.mode === 'lattice') this.latCount[s.id] = s.n; });
    this.parts.forEach(p => { const m = this.sp[p.id].mode; if (m === 'lattice' || m === 'surface' || m === 'bound' || m === 'solid' || m === 'orbit') { const t = this.target(p); p.x = t.x; p.y = t.y; } });
  }
  target(p) {
    const s = this.sp[p.id], m = s.mode;
    if (m === 'lattice') {
      // all lattice species share a grid at the bottom, interleaved by order
      const all = this.parts.filter(q => this.sp[q.id].mode === 'lattice');
      const k = all.indexOf(p), cols = Math.min(14, Math.max(6, Math.ceil(Math.sqrt(all.length * 3))));
      return { x: 400 - (cols - 1) * R * 1.05 + (k % cols) * R * 2.1 + (Math.floor(k / cols) % 2) * R, y: 450 - Math.floor(k / cols) * R * 1.85 };
    }
    if (m === 'surface') {
      const all = this.parts.filter(q => this.sp[q.id].mode === 'surface');
      const k = all.indexOf(p); return { x: 220 + k * 48, y: 375 };
    }
    if (m === 'bound') {
      // sit on top of resin lattice sites
      const lat = this.parts.filter(q => this.sp[q.id].mode === 'lattice');
      const all = this.parts.filter(q => this.sp[q.id].mode === 'bound');
      const k = all.indexOf(p);
      const site = lat.length ? lat[(k * 1) % lat.length] : { x: 400, y: 440 };
      const isCu = /Cu/.test(s.label);
      return { x: site.x + (isCu ? R : 0), y: site.y - R * 1.7 - (isCu ? 4 : 0) };
    }
    if (m === 'solid') {
      const all = this.parts.filter(q => this.sp[q.id].mode === 'solid');
      const k = all.indexOf(p), cols = 12;
      return { x: 260 + (k % cols) * R * 2 + (Math.floor(k / cols) % 2) * R, y: 455 - Math.floor(k / cols) * R * 1.8 };
    }
    if (m === 'orbit') {
      const all = this.parts.filter(q => this.sp[q.id].mode === 'orbit');
      const k = all.indexOf(p), ring = 1 + (k % 3), ang = this.time * (1.4 / ring) + k * 2.1;
      return { x: 400 + Math.cos(ang) * 60 * ring, y: 250 + Math.sin(ang) * 60 * ring * .8 };
    }
    return null;
  }
  draw(progress, dt) {
    const ctx = this.ctx; this.time += dt;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createRadialGradient(this.c.width * .5, this.c.height * .4, 10, this.c.width * .5, this.c.height * .5, this.c.width * .8); g.addColorStop(0, '#1b2a44'); g.addColorStop(1, '#0e1626'); ctx.fillStyle = g; ctx.fillRect(0, 0, this.c.width, this.c.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    if (!this.zoom) return;
    // grid
    ctx.strokeStyle = 'rgba(120,170,210,.07)'; ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const hasOrbit = this.zoom.species.some(s => s.mode === 'orbit');
    if (hasOrbit) {
      ctx.strokeStyle = 'rgba(160,200,240,.25)';
      for (let r = 1; r <= 3; r++) { ctx.beginPath(); ctx.ellipse(400, 250, 60 * r, 48 * r, 0, 0, 7); ctx.stroke(); }
      ctx.fillStyle = '#ff8a65'; ctx.beginPath(); ctx.arc(400, 250, 16, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '11px DM Sans'; ctx.textAlign = 'center'; ctx.fillText('nucleus', 400, 282); ctx.textAlign = 'left';
    }
    // apply changes
    (this.zoom.changes || []).forEach(ch => {
      const from = this.parts.filter(p => p.id === ch.from && p.alive > 0 && !p.changedBy);
      const frac = ch.frac == null ? 1 : ch.frac, delay = ch.delay || 0;
      const pr = Math.max(0, (progress - delay) / Math.max(.05, 1 - delay));
      from.forEach(p => {
        if (p.th < frac && p.th / frac < pr) {
          if (ch.keep) { if (Math.random() < dt * 1.2) this.emit(p, ch.to); return; }
          p.changedBy = true;
          if (ch.to == null) p.dying = true;
          else { p.flash = 1; p.id = ch.to; p.changedBy = true; }
        }
      });
    });
    // move & draw
    const dtc = Math.min(dt, .05);
    this.parts.forEach(p => {
      const s = this.sp[p.id], m = s.mode;
      if (p.dying) p.alive -= dtc * 1.6;
      if (p.alive <= 0) return;
      const t = this.target(p);
      if (t) { p.x += (t.x - p.x) * Math.min(1, dtc * 3); p.y += (t.y - p.y) * Math.min(1, dtc * 3); p.x += Math.sin(this.time * 9 + p.slot) * .25; }
      else if (m === 'gas') { p.vy = -70; p.x += Math.sin(this.time * 2 + p.slot) * .8; p.y += p.vy * dtc; if (p.y < -30) p.alive = 0; }
      else if (m === 'drain') { p.y += 80 * dtc; p.x += (400 - p.x) * dtc * .8; if (p.y > 530) p.alive = 0; }
      else {
        p.vx += (Math.random() - .5) * 120 * dtc; p.vy += (Math.random() - .5) * 120 * dtc;
        p.vx *= .985; p.vy *= .985;
        const sp = Math.hypot(p.vx, p.vy), max = 70; if (sp > max) { p.vx *= max / sp; p.vy *= max / sp; }
        p.x += p.vx * dtc; p.y += p.vy * dtc;
        if (p.x < 30) { p.x = 30; p.vx *= -1; } if (p.x > 770) { p.x = 770; p.vx *= -1; }
        if (p.y < 30) { p.y = 30; p.vy *= -1; } if (p.y > 360) { p.y = 360; p.vy *= -1; }
      }
      this.dot(p, s);
    });
    // photons
    this.photons = this.photons.filter(ph => ph.life > 0);
    this.photons.forEach(ph => {
      ph.life -= dtc; ph.d += 260 * dtc;
      ctx.strokeStyle = ph.color; ctx.lineWidth = 2.5; ctx.globalAlpha = Math.min(1, ph.life * 2);
      ctx.beginPath();
      for (let k = 0; k < 40; k++) { const dd = ph.d - k * 2; if (dd < 0) break; const x = ph.x + Math.cos(ph.a) * dd + Math.cos(ph.a + Math.PI / 2) * Math.sin(dd * .3) * 6; const y = ph.y + Math.sin(ph.a) * dd + Math.sin(ph.a + Math.PI / 2) * Math.sin(dd * .3) * 6; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.globalAlpha = 1;
    });
    // legend
    const seen = []; this.zoom.species.forEach(s => { if (s.label && !seen.find(x => x.label === s.label) && this.parts.some(p => p.id === s.id && p.alive > 0)) seen.push(s); });
    ctx.font = '12px DM Sans';
    seen.slice(0, 7).forEach((s, i) => { ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(24, 22 + i * 20, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#cfe0ee'; ctx.fillText(s.label, 36, 26 + i * 20); });
  }
  emit(p, toId) {
    const s = this.sp[toId] || { color: '#ffffff' };
    this.photons.push({ x: p.x, y: p.y, a: Math.random() * Math.PI * 2, d: 0, life: 1.4, color: s.color });
  }
  dot(p, s) {
    const ctx = this.ctx;
    ctx.globalAlpha = Math.max(0, p.alive);
    const r = s.mode === 'orbit' ? 7 : R;
    if (p.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + p.flash * .6 + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, r + 10 * p.flash, 0, 7); ctx.fill(); p.flash -= .03; }
    ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.stroke();
    if (s.mode !== 'orbit') {
      const lum = lumOf(s.color);
      ctx.fillStyle = lum > .55 ? '#1c1f22' : '#ffffff';
      ctx.font = `${s.label.length > 5 ? 8 : 10}px DM Sans`; ctx.textAlign = 'center'; ctx.fillText(s.label, p.x, p.y + 3.5); ctx.textAlign = 'left';
    }
    ctx.globalAlpha = 1;
  }
}

function lumOf(c) {
  const h = c.replace('#', '');
  if (h.length < 6) return .8;
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  return .299 * r + .587 * g + .114 * b;
}
