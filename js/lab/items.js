// Equipment: 3D models, hotbar icons, and the "in your hand" view.
import * as THREE from 'three';

export function typeOf(name) {
  const n = name.toLowerCase();
  if (n.includes('bulb')) return 'bulb';
  if (n.includes('burette clamp') || n.includes('utility clamp') || n.includes('ring clamp')) return 'clamp';
  if (n.includes('metal rod')) return 'stand';
  if (n.includes('stirring rod')) return 'rod';
  if (n.includes('burette')) return 'burette';
  if (n.includes('pipette')) return 'pipette';
  if (n.includes('volumetric flask')) return 'volflask';
  if (n.includes('vacuum flask')) return 'sidearm';
  if (n.includes('round bottom')) return 'rbf';
  if (n.includes('erlenmeyer')) return 'erlen';
  if (n.includes('graduated cylinder')) return 'cylinder';
  if (n.includes('buchner')) return 'buchner';
  if (n.includes('funnel')) return 'funnel';
  if (n.includes('tubing')) return 'tubing';
  if (n.includes('evaporating')) return 'dish';
  if (n.includes('gauze')) return 'gauze';
  if (n.includes('wash bottle')) return 'wash';
  if (n.includes('thermometer')) return 'thermo';
  if (n.includes('spectroscope')) return 'spectro';
  if (n.includes('nickel wire')) return 'wire';
  if (n.includes('salt')) return 'vials';
  if (n.includes('melttemp') || n.includes('melting')) return 'tube';
  if (n.includes('beaker')) return 'beaker';
  return 'box';
}
const sizeOf = name => { const m = name.match(/(\d+)\s*mL/); return m ? +m[1] : 100; };

const glassMat = () => new THREE.MeshPhysicalMaterial({ color: 0xe8f3fb, transparent: true, opacity: .28, roughness: .04, metalness: 0, transmission: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .4, ...o });
const lathe = (pts, mat) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 32), mat);

export function buildItem(name, liquid) {
  const t = typeOf(name), g = new THREE.Group(), glass = glassMat();
  const s = Math.cbrt(sizeOf(name) / 250);
  const liq = c => M(c, { transparent: true, opacity: .7, roughness: .1 });
  if (t === 'beaker') {
    const r = .04 * s, h = .1 * s;
    const b = lathe([[0, 0], [r, 0], [r, h], [r * 1.08, h * 1.04]], glass); g.add(b);
    if (liquid) { const l = new THREE.Mesh(new THREE.CylinderGeometry(r * .96, r * .96, h * .45, 28), liq(liquid)); l.position.y = h * .23; g.add(l); }
    for (let i = 1; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(r * .35, .0015, .001), M(0x7f9bb5)); m.position.set(r * .4, h * i / 4, r * 1.001); g.add(m); }
  } else if (t === 'erlen') {
    const r = .055 * s, h = .12 * s;
    g.add(lathe([[0, 0], [r, 0], [r * .98, h * .1], [r * .28, h * .72], [r * .28, h], [r * .33, h * 1.02]], glass));
    if (liquid) { const l = new THREE.Mesh(new THREE.CylinderGeometry(r * .62, r * .96, h * .3, 28), liq(liquid)); l.position.y = h * .15; g.add(l); }
  } else if (t === 'volflask') {
    g.add(lathe([[0, 0], [.045, 0], [.055, .03], [.05, .07], [.012, .1], [.012, .26], [.015, .265]], glass));
    const mark = new THREE.Mesh(new THREE.TorusGeometry(.0125, .0008, 6, 24), M(0x2b3a4a)); mark.rotation.x = Math.PI / 2; mark.position.y = .2; g.add(mark);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(.013, .011, .02, 16), M(0x4a7dc4)); st.position.y = .27; g.add(st);
  } else if (t === 'rbf') {
    const sph = new THREE.Mesh(new THREE.SphereGeometry(.045, 28, 20), glass); sph.position.y = .045; g.add(sph);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .07, 16, 1, true), glass); neck.position.y = .12; g.add(neck);
  } else if (t === 'cylinder') {
    const h = .16 * s + .04;
    g.add(lathe([[0, .012], [.012 * s + .008, .012], [.012 * s + .008, h], [.016 * s + .008, h + .006]], glass));
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.03, .032, .012, 6), M(0x9cc3ea, { transparent: true, opacity: .6 })); base.position.y = .006; g.add(base);
  } else if (t === 'burette') {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .55, 16, 1, true), glass); tube.position.y = .3; g.add(tube);
    const sc = new THREE.Mesh(new THREE.BoxGeometry(.02, .016, .016), M(0x3d6fa8)); sc.position.y = .03; g.add(sc);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.004, .03, 10), glass); tip.rotation.x = Math.PI; tip.position.y = .005; g.add(tip);
  } else if (t === 'pipette') {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .38, 10, 1, true), glass); tube.position.y = .19; g.add(tube);
    const bulbg = new THREE.Mesh(new THREE.SphereGeometry(.011, 16, 12), glass); bulbg.scale.y = 2.4; bulbg.position.y = .17; g.add(bulbg);
  } else if (t === 'bulb') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(.03, 20, 16), M(0xc9566b, { roughness: .6 })); b.scale.y = 1.25; b.position.y = .04; g.add(b);
    const n = new THREE.Mesh(new THREE.CylinderGeometry(.008, .012, .04, 12), M(0xf4f4f4)); n.position.y = .09; g.add(n);
  } else if (t === 'buchner') {
    g.add(lathe([[.008, 0], [.008, .05], [.03, .06], [.045, .065], [.045, .11]], M(0xf6f2ea, { side: THREE.DoubleSide, roughness: .3 })));
  } else if (t === 'sidearm') {
    g.add(lathe([[0, 0], [.065, 0], [.063, .02], [.02, .15], [.02, .2]], glass));
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .05, 10), glass); arm.rotation.z = Math.PI / 2.5; arm.position.set(.035, .17, 0); g.add(arm);
  } else if (t === 'funnel') {
    g.add(lathe([[.006, 0], [.006, .05], [.05, .1], [.052, .102]], glass));
  } else if (t === 'dish') {
    g.add(lathe([[0, 0], [.03, .002], [.05, .015], [.058, .03], [.06, .031]], M(0xfaf7f0, { side: THREE.DoubleSide, roughness: .25 })));
  } else if (t === 'wash') {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .14, 20), M(0xf4f8fb, { transparent: true, opacity: .85, roughness: .6 })); b.position.y = .07; g.add(b);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .02, 16), M(0x3d6fa8)); cap.position.y = .15; g.add(cap);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .09, 8), M(0xf4f8fb)); spout.rotation.z = -1.1; spout.position.set(.035, .18, 0); g.add(spout);
  } else if (t === 'rod') {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .25, 10), glass); r.position.y = .125; g.add(r);
  } else if (t === 'stand') {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .5, 12), M(0xb8c0c8, { metalness: .8, roughness: .3 })); r.position.y = .25; g.add(r);
  } else if (t === 'clamp') {
    const a = new THREE.Mesh(new THREE.BoxGeometry(.12, .015, .015), M(0x6d7782, { metalness: .6 })); a.position.y = .02; g.add(a);
    const j = new THREE.Mesh(new THREE.TorusGeometry(.02, .004, 8, 20, Math.PI * 1.4), M(0x6d7782, { metalness: .6 })); j.position.set(.07, .02, 0); g.add(j);
  } else if (t === 'gauze') {
    const p = new THREE.Mesh(new THREE.BoxGeometry(.12, .003, .12), M(0x9aa3ab, { metalness: .5 })); g.add(p);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .004, 20), M(0xe8e2d6)); c.position.y = .002; g.add(c);
  } else if (t === 'thermo') {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .28, 8), glass); r.position.y = .14; g.add(r);
    const bulbg = new THREE.Mesh(new THREE.SphereGeometry(.005, 10, 8), M(0xc9566b)); bulbg.position.y = .005; g.add(bulbg);
  } else if (t === 'spectro') {
    const b = new THREE.Mesh(new THREE.BoxGeometry(.06, .05, .14), M(0x2f3846)); b.position.y = .025; g.add(b);
    const e = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .03, 16), M(0x1d2430)); e.rotation.x = Math.PI / 2; e.position.set(0, .03, .08); g.add(e);
  } else if (t === 'wire') {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(.0015, .0015, .2, 6), M(0xb9c0c6, { metalness: .9 })); w.position.y = .1; g.add(w);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(.006, .0012, 6, 16), M(0xb9c0c6, { metalness: .9 })); loop.position.y = .205; g.add(loop);
  } else if (t === 'vials') {
    [0xf4f1e8, 0xdfeef8, 0xe9f6ea].forEach((c, i) => { const v = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .06, 12), M(c, { transparent: true, opacity: .85 })); v.position.set((i - 1) * .03, .03, 0); g.add(v); const cap = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .012, 12), M(0x3d6fa8)); cap.position.set((i - 1) * .03, .066, 0); g.add(cap); });
  } else if (t === 'tubing') {
    const tor = new THREE.Mesh(new THREE.TorusGeometry(.05, .007, 10, 30), M(0xc77d5b, { roughness: .7 })); tor.rotation.x = Math.PI / 2; tor.position.y = .008; g.add(tor);
  } else {
    const b = new THREE.Mesh(new THREE.BoxGeometry(.08, .05, .08), M(0xdfe6ee)); b.position.y = .025; g.add(b);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  g.userData.type = t;
  return g;
}

// Small line icons for the hotbar (SVG, 32x32)
const P = {
  beaker: '<path d="M9 6h14M10 6v20h12V6" /><path d="M10 18h12" opacity=".5"/>',
  erlen: '<path d="M13 5h6M14 5v8l-7 13h18l-7-13V5"/><path d="M10 21h12" opacity=".5"/>',
  volflask: '<path d="M14 3h4M15 3v14c-5 1-7 4-7 7 0 2 2 4 8 4s8-2 8-4c0-3-2-6-7-7V3"/><path d="M14 9h4"/>',
  rbf: '<path d="M14 3h4M14.5 3v9a8 8 0 1 0 3 0V3"/>',
  cylinder: '<path d="M12 4h8M13 4v22h6V4M10 28h12"/><path d="M13 10h3M13 15h3M13 20h3" opacity=".5"/>',
  burette: '<path d="M14 2v22h4V2M12 25h8M16 25v5"/><path d="M14 7h2M14 12h2M14 17h2" opacity=".5"/>',
  pipette: '<path d="M16 2v8M14 10c0-1 1-2 2-2s2 1 2 2v6c0 1-1 2-2 2s-2-1-2-2zM16 18v12"/>',
  bulb: '<path d="M16 4v6"/><ellipse cx="16" cy="19" rx="7" ry="9"/>',
  buchner: '<path d="M6 8h20v7c0 2-4 4-8 4h-4c-4 0-8-2-8-4zM15 19v9h2v-9"/>',
  sidearm: '<path d="M13 4h6M14 4v8L7 27h18l-7-15V4M18 9h7"/>',
  funnel: '<path d="M5 6h22L18 18v10h-4V18z"/>',
  dish: '<path d="M4 14h24c0 6-5 10-12 10S4 20 4 14z"/>',
  wash: '<path d="M10 10h12v18H10zM14 10V6h4v4M18 6l6-3"/>',
  rod: '<path d="M8 28L24 4"/>',
  stand: '<path d="M16 3v23M9 28h14"/>',
  clamp: '<path d="M4 16h18M22 12a4 4 0 1 1 0 8"/>',
  gauze: '<path d="M4 14h24v4H4z"/><path d="M8 14v4M12 14v4M16 14v4M20 14v4M24 14v4" opacity=".5"/>',
  thermo: '<path d="M14 4h4v18a4 4 0 1 1-4 0z"/>',
  spectro: '<path d="M4 11h18v10H4zM22 14h6v4h-6"/>',
  wire: '<path d="M8 28L22 8"/><circle cx="24" cy="6" r="3"/>',
  vials: '<path d="M7 9h5v17H7zM14 9h5v17h-5zM21 9h5v17h-5z"/>',
  tubing: '<path d="M6 16c0-6 20-6 20 0s-20 6-20 0z"/>',
  tube: '<path d="M14 3h4v24a2 2 0 0 1-4 0z"/>',
  box: '<path d="M6 10h20v14H6z"/>',
};
export function icon(name) {
  return `<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${P[typeOf(name)] || P.box}</svg>`;
}

// The item drawn in the corner of the screen, as if held in your right hand.
export class HandView {
  constructor() {
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(40, 1, .01, 5);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb8c6d6, 2.2));
    const d = new THREE.DirectionalLight(0xffffff, 1.4); d.position.set(-1, 2, 2); this.scene.add(d);
    this.holder = new THREE.Group(); this.scene.add(this.holder);
    this.item = null; this.t = 0; this.swap = 0;
  }
  set(name, liquid) {
    if (this.item) this.holder.remove(this.item);
    this.item = null; this.name = name;
    if (!name) return;
    const m = buildItem(name, liquid);
    const box = new THREE.Box3().setFromObject(m); const size = box.getSize(new THREE.Vector3());
    const k = .115 / Math.max(size.x, size.y, size.z, .05);
    m.scale.setScalar(Math.min(k, 3));
    const c = box.getCenter(new THREE.Vector3()).multiplyScalar(m.scale.x);
    m.position.sub(c);
    this.item = new THREE.Group(); this.item.add(m);
    this.holder.add(this.item); this.swap = 1;
  }
  resize(w, h) { this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  render(renderer, dt, moving) {
    if (!this.item) return;
    this.t += dt * (moving ? 7 : 1.6);
    this.swap = Math.max(0, this.swap - dt * 4);
    const a = this.cam.aspect;
    this.holder.position.set(.16 * Math.min(1.7, a), -.13 - this.swap * .25 + Math.sin(this.t) * (moving ? .008 : .003), -.62);
    this.holder.rotation.set(.12, -.5 + Math.sin(this.t * .5) * .02, .06);
    renderer.autoClear = false; renderer.clearDepth(); renderer.render(this.scene, this.cam); renderer.autoClear = true;
  }
}
