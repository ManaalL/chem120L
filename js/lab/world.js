import * as THREE from 'three';
import { buildItem } from './items.js';

// Builds the lab room. Returns { scene, interactables, colliders, spots }
// Units: metres. Room spans x -10..10, z -7..7. Door at front (z = +7).

const C = {
  cabinet: 0xf5f6f7, epoxy: 0x222426, floor: 0xe3e5e6, stripe: 0x4f7db5, wall: 0xf0f2f3,
  steel: 0xc8cdd2, duct: 0xf4f5f6, glass: 0xcfe3f0, red: 0xc4122f, orange: 0xe8761b, green: 0x2b8a57, yellow: 0xf2c200,
};

function labelTex(lines, { w = 512, h = 256, bg = '#ffffff', fg = '#c4122f', font = '700 72px DM Sans, sans-serif', border } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
  if (border) { x.strokeStyle = border; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); }
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  const arr = Array.isArray(lines) ? lines : [lines];
  arr.forEach((l, i) => {
    const f = typeof l === 'object' ? l : { t: l };
    x.font = f.font || font; x.fillStyle = f.fg || fg;
    x.fillText(f.t, w / 2, h / 2 + (i - (arr.length - 1) / 2) * (f.lh || h / (arr.length + .6)));
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function drawerTex(rows = 3, cols = 1, opts = {}) {
  const c = document.createElement('canvas'); c.width = 256 * cols; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#f7f8f9'; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = '#d4d9dd'; x.lineWidth = 4;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const cw = c.width / cols, rh = c.height / rows;
    x.strokeRect(i * cw + 4, j * rh + 4, cw - 8, rh - 8);
    x.fillStyle = '#aeb5bc'; x.fillRect(i * cw + cw / 2 - 30, j * rh + 18, 60, 8);
    x.fillStyle = '#f7f8f9';
  }
  if (opts.label) { x.fillStyle = '#c4122f'; x.font = '700 38px DM Sans, sans-serif'; x.textAlign = 'center'; x.fillText(opts.label, c.width / 2, c.height - 40); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function floorTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#e4e6e7'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { x.fillStyle = ['#cfd3d6', '#f4f5f6', '#b9bec2', '#d9dcde'][i % 4]; x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 7); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildWorld() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef2f6);
  scene.fog = new THREE.Fog(0xeef2f6, 26, 48);
  const interactables = [], colliders = [], spots = {}, surfaces = [];
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, metalness: 0, ...o });
  const mat = {
    cab: M(0xf7f8fa, { roughness: .38 }), epoxy: M(0x2a2f36, { roughness: .22, metalness: .05 }), steel: M(C.steel, { metalness: .5, roughness: .35 }),
    wall: M(C.wall, { roughness: .9 }), duct: M(C.duct, { roughness: .5, metalness: .1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: C.glass, transparent: true, opacity: .22, roughness: .05, metalness: 0, side: THREE.DoubleSide, depthWrite: false }),
  };
  const box = (w, h, d, m, x, y, z, parent = scene) => { const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); g.position.set(x, y, z); parent.add(g); return g; };
  const cyl = (r, h, m, x, y, z, parent = scene, seg = 20) => { const g = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); g.position.set(x, y, z); parent.add(g); return g; };
  const collide = (x0, x1, z0, z1) => colliders.push({ x0, x1, z0, z1 });
  const interact = (mesh, id, label) => { mesh.traverse(o => { o.userData.station = id; o.userData.label = label; }); interactables.push(mesh); return mesh; };

  // lights
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc4ccd6, .55));
  const sun = new THREE.DirectionalLight(0xfff6ea, 1.6); sun.position.set(-7, 11, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -11; sun.shadow.camera.right = 11; sun.shadow.camera.top = 9; sun.shadow.camera.bottom = -9; sun.shadow.camera.far = 30; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 4;
  scene.add(sun);
  [[-5, -1], [0, -1], [5, -1]].forEach(([x, z]) => { const p = new THREE.PointLight(0xffffff, 3, 9, 1.8); p.position.set(x, 3.2, z); scene.add(p); });
  // daylight windows on the west wall and back wall
  const winM = new THREE.MeshBasicMaterial({ color: 0xe9f4ff });
  const frameM = M(0xdfe5eb, { roughness: .5 });
  [[-9.94, 1.9, -1.2, Math.PI / 2], [-9.94, 1.9, 1.6, Math.PI / 2]].forEach(([x, y, z, r]) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), winM); w.position.set(x, y, z); w.rotation.y = r; scene.add(w); for (let i = -1; i <= 1; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.7, .05), frameM); m.position.set(x + .03, y, z + i * 1.1); scene.add(m); } const mh = new THREE.Mesh(new THREE.BoxGeometry(.06, .05, 2.3), frameM); mh.position.set(x + .03, y, z); scene.add(mh); });
  const bwin = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), winM); bwin.position.set(6.4, 2.1, -6.94); scene.add(bwin);

  // floor + stripe
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), M(0xffffff, { map: floorTex(), roughness: .55 })); fl.receiveShadow = true;
  fl.rotation.x = -Math.PI / 2; scene.add(fl);
  const stripeM = M(C.stripe, { roughness: .7 });
  const stripe = (w, d, x, z) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d), stripeM); s.rotation.x = -Math.PI / 2; s.position.set(x, .003, z); scene.add(s); };
  stripe(1.1, 13.5, 7.2, 0); stripe(13, .7, 0, 5.9);

  // walls & ceiling
  box(20, 4, .1, mat.wall, 0, 2, -7); box(.1, 4, 14, mat.wall, -10, 2, 0); box(.1, 4, 14, mat.wall, 10, 2, 0);
  box(8.6, 4, .1, mat.wall, -5.7, 2, 7); box(8.6, 4, .1, mat.wall, 5.7, 2, 7); box(2.8, 1.2, .1, mat.wall, 0, 3.4, 7);
  // door
  box(1.4, 2.8, .06, M(0xdfe5ea), -.71, 1.4, 7.02); box(1.4, 2.8, .06, M(0xdfe5ea), .71, 1.4, 7.02);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), M(0xf6f7f8)); ceil.rotation.x = Math.PI / 2; ceil.position.y = 4; scene.add(ceil);
  collide(-10.5, 10.5, -7.6, -6.95); collide(-10.6, -9.9, -7, 7); collide(9.9, 10.6, -7, 7); collide(-10, 10, 6.95, 7.6);
  // exposed ducts and light panels
  [[-4, 3.55, 0, 14], [3, 3.6, 0, 14]].forEach(([x, y, z, len]) => { const d = cyl(.38, len, mat.duct, x, y, z, scene, 24); d.rotation.x = Math.PI / 2; });
  [[-7, 3.7], [0.5, 3.7], [6.5, 3.6]].forEach(([x, y]) => { const d = cyl(.14, 14, mat.duct, x, y, 0, scene, 14); d.rotation.x = Math.PI / 2; });
  box(18, .32, .5, mat.duct, 0, 3.75, -3.5); box(18, .32, .5, mat.duct, 0, 3.75, 3.5);
  const lightM = M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 1.2 });
  for (let x = -7.5; x <= 7.5; x += 3.75) for (const z of [-4.8, -.6, 3.6]) { box(1.5, .06, .32, mat.cab, x, 3.4, z); box(1.4, .02, .24, lightM, x, 3.36, z); }

  // ---- islands (lab benches) ----
  const benchTop = (w, d, x, z) => { const t = box(w, .05, d, mat.epoxy, x, .92, z); surfaces.push(t); return t; };
  function island(x, z, len, name, mine) {
    const g = new THREE.Group(); scene.add(g);
    // cabinets on both long sides
    const ct = drawerTex(3, 1);
    const cabM = [mat.cab, mat.cab, mat.cab, mat.cab, new THREE.MeshStandardMaterial({ map: ct, roughness: .5 }), new THREE.MeshStandardMaterial({ map: ct, roughness: .5 })];
    for (let i = 0; i < len / .9 - .01; i++) {
      const cz = z - len / 2 + .45 + i * .9;
      const c = new THREE.Mesh(new THREE.BoxGeometry(1.5, .88, .86), cabM); c.rotation.y = Math.PI / 2; c.position.set(x, .44, cz); g.add(c);
    }
    benchTop(1.65, len + .1, x, z);
    // central upright shelf rack
    box(.06, 1.4, .06, mat.steel, x, 1.65, z - len / 2 + .3); box(.06, 1.4, .06, mat.steel, x, 1.65, z + len / 2 - .3);
    box(.5, .03, len - .4, mat.cab, x, 1.8, z); box(.5, .03, len - .4, mat.cab, x, 2.3, z);
    // drying pegboard
    const peg = box(.04, .7, 1.1, mat.cab, x, 1.4, z + len / 2 - 1); for (let i = 0; i < 12; i++) { const p = cyl(.008, .14, mat.steel, x + (i % 2 ? .08 : -.08), 1.15 + Math.floor(i / 2) * .1, z + len / 2 - 1.4 + (i % 6) * .14); p.rotation.z = Math.PI / 2.6 * (i % 2 ? 1 : -1); }
    // sink + gooseneck + vacuum valve
    const sz = z + len / 2 - .7;
    box(.5, .02, .55, M(0x111214), x + .4, .945, sz);
    const gn = cyl(.02, .5, M(0xf1f3f4), x + .1, 1.2, sz); const gn2 = cyl(.02, .3, M(0xf1f3f4), x + .25, 1.45, sz); gn2.rotation.z = Math.PI / 2;
    // service turret with gas valves (yellow) and outlets
    box(.18, .25, .18, mat.cab, x, 1.07, z - len / 2 + .9); cyl(.03, .1, M(C.yellow), x + .11, 1.12, z - len / 2 + .9).rotation.z = Math.PI / 2;
    collide(x - .9, x + .9, z - len / 2 - .05, z + len / 2 + .05);
    if (name) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(.9, .3), new THREE.MeshBasicMaterial({ map: labelTex(name, { w: 512, h: 170, fg: mine ? '#ffffff' : '#232527', bg: mine ? '#4f7db5' : '#ffffff', font: '700 90px DM Sans, sans-serif' }) }));
      sign.position.set(x + .27, 2.05, z + len / 2 - .25); sign.rotation.y = Math.PI / 2; scene.add(sign);
      const s2 = sign.clone(); s2.position.x = x - .27; s2.rotation.y = -Math.PI / 2; scene.add(s2);
    }
    return g;
  }
  island(-5.5, -.6, 7.2, 'BENCH 5');
  island(-1.2, -.6, 7.2, 'BENCH 6 · YOU', true);
  island(3.1, -.6, 7.2, 'BENCH 7');

  // ---- your station on bench 6, west side (x < -1.2) ----
  const sx = -1.75, sz = 0;
  spots.bench = new THREE.Vector3(-2.45, 0, sz);
  const myArea = new THREE.Group(); scene.add(myArea);
  const work = box(.7, .02, 1.6, M(0x2c2f33), sx, .955, sz, myArea);
  interact(work, 'bench', 'Your bench space');
  // ring stand + clamp
  box(.25, .02, .35, M(0x3a3d40), sx + .05, .965, sz - .55, myArea); cyl(.012, .8, mat.steel, sx + .12, 1.36, sz - .62, myArea);
  // bunsen burner on your bench
  const burner = new THREE.Group(); burner.position.set(sx - .05, .96, sz + .45); myArea.add(burner);
  cyl(.06, .02, M(0x3a3d40), 0, .01, 0, burner); cyl(.014, .14, mat.steel, 0, .09, 0, burner);
  const hose = cyl(.008, .5, M(0xb5533c), .1, .02, -.18, burner); hose.rotation.x = Math.PI / 2.2; hose.rotation.z = .5;
  interact(burner, 'burner', 'Bunsen burner');
  spots.burnerFlame = new THREE.Vector3(sx - .05, 1.17, sz + .45);
  // beaker on bench (visual for current vessel)
  const beakerG = new THREE.Group(); beakerG.position.set(sx + .05, .96, sz - .1); myArea.add(beakerG);
  const bk = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .12, 24, 1, true), mat.glass); bk.position.y = .06; beakerG.add(bk);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(.042, .042, .05, 24), M(0x9fd3ee, { transparent: true, opacity: .75 })); liq.position.y = .03; beakerG.add(liq);
  spots.liquid = liq; spots.beaker = beakerG;
  interact(beakerG, 'bench', 'Your bench space');
  // locker drawers under your station
  const lockerMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .8), new THREE.MeshStandardMaterial({ map: drawerTex(2, 2, { label: 'LOCKER 6-14' }), roughness: .5 }));
  lockerMesh.position.set(-2.06, .45, sz + 1.9); lockerMesh.rotation.y = -Math.PI / 2; scene.add(lockerMesh);
  interact(lockerMesh, 'locker', 'Your locker (drawers)');
  spots.locker = new THREE.Vector3(-2.7, 0, sz + 1.9);
  // sink area on your bench = vacuum line
  const vac = cyl(.025, .12, M(C.red), -1.55, 1.0, 2.3); interact(vac, 'sink', 'Sink & vacuum line');
  // snorkel over your station
  const sn = new THREE.Group(); sn.position.set(sx, 0, sz - .1); scene.add(sn);
  const snM = M(0xdfe3e6, { roughness: .4 });
  cyl(.06, 1.2, snM, 0, 3.3, 0, sn); const a1 = cyl(.06, .9, snM, .25, 2.6, 0, sn); a1.rotation.z = .6; const hoodcone = new THREE.Mesh(new THREE.ConeGeometry(.16, .22, 20, 1, true), snM); hoodcone.position.set(.45, 2.15, 0); sn.add(hoodcone);
  spots.snorkel = sn;
  // hydrogen lamp on your bench (Exp 5)
  const h2 = new THREE.Group(); h2.position.set(-1.2, 1.88, 1.2); scene.add(h2);
  box(.12, .3, .12, M(0x3a3d40), 0, 0, 0, h2); const tube = cyl(.008, .2, M(0xff8fc0, { emissive: 0xff4f9a, emissiveIntensity: 1.5 }), 0, .2, 0, h2);
  interact(h2, 'h2lamp', 'Hydrogen discharge lamp');

  // ---- fume hoods along east wall ----
  const hoods = [
    { id: 'hood-acid', name: 'DISPENSING HOOD', sub: 'CONC. ACIDS · ACETIC ANHYDRIDE', z: -4.9 },
    { id: 'hood-rxn', name: 'REACTION HOOD', sub: 'WORK BEHIND THE SASH', z: -2.3 },
    { id: 'hood-waste', name: 'WASTE', sub: 'AQUEOUS · METAL · ORGANIC', z: .3 },
    { id: 'hood-hg', name: 'MERCURY LAMP', sub: 'UV · DO NOT OPEN', z: 2.9 },
  ];
  hoods.forEach(h => {
    const g = new THREE.Group(); g.position.set(9.3, 0, h.z); scene.add(g);
    // lower cabinet with labels
    const lc = new THREE.Mesh(new THREE.BoxGeometry(1.2, .88, 2.2), [mat.cab, new THREE.MeshStandardMaterial({ map: drawerTex(1, 2, { label: h.id === 'hood-acid' ? 'ACID' : h.id === 'hood-waste' ? 'FLAMMABLE  KEEP FIRE AWAY' : '' }), roughness: .5 }), mat.cab, mat.cab, mat.cab, mat.cab]);
    lc.position.set(0, .44, 0); g.add(lc);
    surfaces.push(box(1.1, .05, 2.2, mat.epoxy, -.05, .9, 0, g));
    // hood body
    box(1.2, 1.5, .12, mat.cab, 0, 1.7, -1.1, g); box(1.2, 1.5, .12, mat.cab, 0, 1.7, 1.1, g); box(1.2, .55, 2.3, mat.cab, 0, 2.72, 0, g); box(.1, 1.5, 2.2, mat.cab, .55, 1.7, 0, g);
    const sash = box(.03, .95, 2.05, mat.glass, -.6, 1.75, 0, g);
    box(.05, .05, 2.05, mat.steel, -.62, 1.28, 0, g);
    // valves
    [C.orange, C.green, C.orange].forEach((col, i) => { const v = cyl(.03, .06, M(col), -.6, 1.2 + i * .2, 1.1 - .05, g); v.rotation.x = Math.PI / 2; });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .42), new THREE.MeshBasicMaterial({ map: labelTex([{ t: h.name, font: '700 78px DM Sans, sans-serif' }, { t: h.sub, font: '600 44px DM Sans, sans-serif', fg: '#232527' }], { w: 768, h: 170 }) }));
    sg.position.set(-.61, 2.72, 0); sg.rotation.y = -Math.PI / 2; g.add(sg);
    // contents
    if (h.id === 'hood-acid') {
      [['#f4efe0', 'HNO3 15.8 M'], ['#fff8e0', 'H2SO4 3 M'], ['#eef5f8', 'HCl 6 M'], ['#eef5f8', 'HCl 0.6 M'], ['#f6f1e6', 'Ac2O']].forEach(([c], i) => {
        cyl(.07, .26, M(0x7b5b3a, { transparent: true, opacity: .85 }), -.05, 1.06, -.75 + i * .38, g); cyl(.03, .05, M(0x222222), -.05, 1.21, -.75 + i * .38, g);
      });
    } else if (h.id === 'hood-waste') {
      [0xf2c200, 0x4f7db5, 0xc4122f].forEach((c, i) => box(.3, .45, .3, M(c), 0, 1.15, -.6 + i * .6, g));
    } else if (h.id === 'hood-hg') {
      box(.2, .3, .2, M(0x3a3d40), 0, 1.07, 0, g); cyl(.012, .32, M(0xd8e4ff, { emissive: 0xb9ccff, emissiveIntensity: 2 }), 0, 1.38, 0, g);
    } else {
      box(.4, .02, .6, M(0x2c2f33), 0, .94, 0, g);
    }
    interact(g, h.id, h.name.charAt(0) + h.name.slice(1).toLowerCase());
    collide(8.65, 10, h.z - 1.2, h.z + 1.2);
  });
  spots.hood = new THREE.Vector3(8.0, 0, -2.3);

  // ---- side dispensing bench along back wall ----
  const sideG = new THREE.Group(); scene.add(sideG);
  for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.9, .88, .75), [mat.cab, mat.cab, mat.cab, mat.cab, new THREE.MeshStandardMaterial({ map: drawerTex(3, 1, { label: i === 1 ? 'BASE' : i === 2 ? 'BASE' : '' }), roughness: .5 }), mat.cab]); c.position.set(-2.6 + i * .9, .44, -6.55); sideG.add(c); }
  surfaces.push(box(7.3, .05, .8, mat.epoxy, .55, .9, -6.55));
  box(7.3, .03, .4, mat.cab, .55, 1.8, -6.75); box(7.3, .03, .4, mat.cab, .55, 2.3, -6.75);
  collide(-3.1, 4.2, -7, -6.1);
  // reagent bottles
  const bottleCols = [0x7b5b3a, 0xeef5f8, 0xffffff, 0x7b5b3a, 0xeef5f8, 0xe8e8e8, 0xffffff, 0x9aa1a8, 0xc97a43, 0xd8cdb8, 0xf4f1e8, 0xbfe0f2, 0xbfe0f2];
  bottleCols.forEach((c, i) => { cyl(.055, .2, M(c, { transparent: true, opacity: .9 }), -2.3 + i * .32, 1.03, -6.45); cyl(.025, .04, M(0x2b5fa0), -2.3 + i * .32, 1.15, -6.45); });
  const reag = box(4.6, .5, .6, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }), -.4, 1.15, -6.45);
  interact(reag, 'reagents', 'Side bench: reagents');
  const rsign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .4), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'DISPENSING BENCH', font: '700 84px DM Sans, sans-serif' }, { t: 'READ EVERY LABEL TWICE', font: '600 46px DM Sans, sans-serif', fg: '#232527' }], { w: 900, h: 160 }) }));
  rsign.position.set(-.4, 2.6, -6.9); scene.add(rsign);
  // top-loading balance
  const tlb = new THREE.Group(); tlb.position.set(2.6, .93, -6.45); scene.add(tlb);
  box(.36, .08, .4, M(0xe9ecef), 0, .04, 0, tlb); cyl(.12, .01, mat.steel, 0, .09, 0, tlb);
  const tlbDisp = new THREE.Mesh(new THREE.PlaneGeometry(.2, .05), new THREE.MeshBasicMaterial({ map: labelTex('0.00 g', { w: 256, h: 64, bg: '#1b2a1f', fg: '#7dff9b', font: '40px DM Sans, monospace' }) })); tlbDisp.position.set(0, .05, .201); tlb.add(tlbDisp);
  interact(tlb, 'toploader', 'Top-loading balance');
  // MelTemp + lamps on side bench
  const mt = box(.25, .3, .3, M(0x3c4f73), 3.4, 1.08, -6.45); interact(mt, 'meltemp', 'MelTemp melting point apparatus');
  const tung = new THREE.Group(); tung.position.set(3.95, 1.0, -6.45); scene.add(tung);
  cyl(.08, .04, M(0x333333), 0, 0, 0, tung); const bulb = new THREE.Mesh(new THREE.SphereGeometry(.08, 16, 12), M(0xfff1c4, { emissive: 0xffd27a, emissiveIntensity: 1.6 })); bulb.position.y = .15; tung.add(bulb);
  const fluo = cyl(.02, .5, M(0xf4f8ff, { emissive: 0xeaf2ff, emissiveIntensity: 1.6 }), 3.95, 1.35, -6.6); fluo.rotation.z = Math.PI / 2;
  interact(tung, 'lamps', 'Tungsten and fluorescent lamps'); interact(fluo, 'lamps', 'Tungsten and fluorescent lamps');

  // ---- storeroom window on west wall ----
  const store = new THREE.Group(); store.position.set(-9.9, 0, 4.2); scene.add(store);
  box(.5, 1.0, 2.6, mat.cab, .2, .5, 0, store); surfaces.push(box(.6, .05, 2.6, mat.epoxy, .25, 1.02, 0, store));
  box(.05, 1.4, 2.4, M(0xdfe6ee), -.02, 1.75, 0, store); for (let i = 0; i < 9; i++) box(.18, .22, .14, M([0xcfe3f0, 0xf4f1e8, 0xd8cdb8][i % 3], { transparent: true, opacity: .9 }), -.12, 1.42 + Math.floor(i / 3) * .35, -.8 + (i % 3) * .8);
  const shelfM = M(0xbfc6cc); for (let i = 0; i < 3; i++) box(.02, .02, 2.2, shelfM, -.02, 1.3 + i * .35, 0);
  const ssign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .42), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'STOREROOM', font: '700 96px DM Sans, sans-serif' }, { t: 'SIGN OUT EQUIPMENT HERE', font: '600 46px DM Sans, sans-serif', fg: '#232527' }], { w: 900, h: 160 }) }));
  ssign.position.set(.06, 2.72, 0); ssign.rotation.y = Math.PI / 2; store.add(ssign);
  interact(store, 'storeroom', 'Storeroom window');
  collide(-10, -9.3, 2.8, 5.6);

  // ---- balance room (glass enclosure, back-left corner) ----
  const br = new THREE.Group(); scene.add(br);
  const bx0 = -9.9, bx1 = -6.6, bz0 = -6.95, bz1 = -3.9;
  box(bx1 - bx0, 2.6, .04, mat.glass, (bx0 + bx1) / 2, 1.3, bz1, br).renderOrder = 2;
  box(.04, 2.6, 1.6, mat.glass, bx1, 1.3, bz0 + .8, br); // side wall with gap for door near front
  box(.06, 2.6, .06, mat.steel, bx1, 1.3, bz1); box(bx1 - bx0, .06, .06, mat.steel, (bx0 + bx1) / 2, 2.6, bz1);
  // balance benches inside
  box(.7, .9, 2.8, mat.cab, -9.5, .45, -5.5); box(.75, .06, 2.8, mat.epoxy, -9.5, .93, -5.5);
  [-6.3, -5.4, -4.6].forEach((z, i) => {
    const b = new THREE.Group(); b.position.set(-9.45, .96, z); br.add(b);
    box(.34, .08, .36, M(0xe9ecef), 0, .04, 0, b); box(.3, .28, .3, mat.glass, 0, .22, 0, b); box(.32, .02, .32, mat.steel, 0, .37, 0, b);
    if (i === 1) {
      const disp = new THREE.Mesh(new THREE.PlaneGeometry(.2, .05), new THREE.MeshBasicMaterial({ map: labelTex('0.0000 g', { w: 256, h: 64, bg: '#1b2a1f', fg: '#7dff9b', font: '38px DM Sans, monospace' }) }));
      disp.position.set(.171, .04, 0); disp.rotation.y = Math.PI / 2; b.add(disp);
      interact(b, 'analytical', 'Analytical balance #6 (yours)');
    }
  });
  const brs = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .34), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'BALANCE ROOM', font: '700 84px DM Sans, sans-serif' }, { t: 'ONE PARTNER ONLY · NO SPECTATORS', font: '600 40px DM Sans, sans-serif', fg: '#232527' }], { w: 768, h: 150 }) }));
  brs.position.set((bx0 + bx1) / 2, 2.35, bz1 + .03); scene.add(brs);
  collide(bx0, bx1 + .05, bz1 - .05, bz1 + .05); collide(bx1 - .05, bx1 + .05, bz0, bz0 + 1.6); collide(-9.9, -9.1, -6.95, -4.1);

  // safety station near door
  const shower = new THREE.Group(); shower.position.set(-8.8, 0, 6.6); scene.add(shower);
  cyl(.03, 2.6, M(0x2b8a57), 0, 1.3, 0, shower); const head = new THREE.Mesh(new THREE.ConeGeometry(.18, .12, 20), M(0x2b8a57)); head.position.y = 2.6; head.rotation.x = Math.PI; shower.add(head);
  const ssg = new THREE.Mesh(new THREE.PlaneGeometry(.8, .5), new THREE.MeshBasicMaterial({ map: labelTex([{ t: 'SAFETY SHOWER', fg: '#ffffff' }, { t: 'EYEWASH', fg: '#ffffff' }], { w: 512, h: 320, bg: '#2b8a57' }) }));
  ssg.position.set(-8.8, 2.1, 6.93); ssg.rotation.y = Math.PI; scene.add(ssg);
  interact(shower, 'safety', 'Safety shower & eyewash');

  // ---- props: glassware on the benches, stools, poster, clock, extinguisher ----
  const props = [
    ['250 mL beaker', '#bfe0f2', -5.25, -2.4], ['125 mL Erlenmeyer flask', '#f7c9dc', -5.75, -1.8], ['100 mL volumetric flask', null, -5.3, 1.2], ['50 mL beaker', '#3c9bd1', -5.8, .4],
    ['250 mL Erlenmeyer flask', '#eef5f8', 2.85, -2.2], ['250 mL beaker', '#efe7d6', 3.35, -1.1], ['10 mL graduated cylinder', null, 2.9, .9], ['wash bottle', null, 3.3, 1.6],
    ['wash bottle', null, -.95, -2.6], ['100 mL beaker', null, -.9, -3.3],
  ];
  props.forEach(([n, c, x, z]) => { const m = buildItem(n, c); m.position.set(x, .945, z); m.rotation.y = x * 3; scene.add(m); });
  // reagent bottles on the island shelves
  const bottle = (x, y, z, col) => { const b = new THREE.Group(); b.position.set(x, y, z); scene.add(b); const body = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .14, 18), M(col, { transparent: true, opacity: .88, roughness: .15 })); body.position.y = .07; b.add(body); const cap = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .03, 14), M(0x3d6fa8)); cap.position.y = .155; b.add(cap); const lab = new THREE.Mesh(new THREE.CylinderGeometry(.0455, .0455, .05, 18, 1, true), M(0xffffff)); lab.position.y = .07; b.add(lab); };
  [-5.5, -1.2, 3.1].forEach(ix => { for (let i = 0; i < 5; i++) bottle(ix + (i % 2 ? .1 : -.1), 1.815, -3 + i * 1.3, [0x7b5b3a, 0xf4f8fb, 0x7b5b3a, 0xdfeef8, 0xf4f8fb][i]); });
  // stools
  const stoolM = M(0x8ea3bd, { roughness: .5 }), legM = M(0xb9c2cc, { metalness: .6, roughness: .3 });
  const stool = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const seat = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .06, 24), stoolM); seat.position.y = .66; g.add(seat); const post = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .62, 10), legM); post.position.y = .33; g.add(post); const ring = new THREE.Mesh(new THREE.TorusGeometry(.16, .012, 8, 24), legM); ring.rotation.x = Math.PI / 2; ring.position.y = .25; g.add(ring); const base = new THREE.Mesh(new THREE.CylinderGeometry(.22, .24, .03, 24), legM); base.position.y = .015; g.add(base); };
  [[-4.55, -2.6], [-6.45, 1.4], [-.25, 2.6], [2.15, -2.8], [4.05, .8], [4.05, -3.1]].forEach(([x, z]) => stool(x, z));
  // periodic table poster (south wall, by the door, facing in)
  const pt = document.createElement('canvas'); pt.width = 1024; pt.height = 600; const px = pt.getContext('2d');
  px.fillStyle = '#ffffff'; px.fillRect(0, 0, 1024, 600);
  const pos = [[1, 1], [18, 1]]; for (let p = 2; p <= 3; p++) { pos.push([1, p], [2, p]); for (let g = 13; g <= 18; g++) pos.push([g, p]); } for (let p = 4; p <= 7; p++) for (let g = 1; g <= 18; g++) pos.push([g, p]);
  const syms = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
  const order = pos.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  order.forEach(([g, p], i) => { const x = 22 + (g - 1) * 54.5, y = 60 + (p - 1) * 70; const hue = g <= 2 ? '#f6d6c8' : g <= 12 ? '#dfe7f7' : g === 18 ? '#e7dcf6' : g === 17 ? '#d8efe6' : '#f2efd8'; px.fillStyle = hue; px.fillRect(x, y, 51, 66); px.fillStyle = '#2a3646'; px.font = '600 22px DM Sans, sans-serif'; px.textAlign = 'center'; px.fillText(syms[i] || '', x + 25, y + 42); px.font = '11px DM Sans, sans-serif'; px.fillText(String(i + 1), x + 25, y + 16); });
  px.fillStyle = '#2a3646'; px.font = '600 30px DM Sans, sans-serif'; px.textAlign = 'left'; px.fillText('Periodic Table of the Elements', 22, 40);
  const ptt = new THREE.CanvasTexture(pt); ptt.colorSpace = THREE.SRGBColorSpace;
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), new THREE.MeshStandardMaterial({ map: ptt, roughness: .7 })); poster.position.set(5.2, 2.0, 6.94); poster.rotation.y = Math.PI; scene.add(poster);
  // wall clock
  const clk = document.createElement('canvas'); clk.width = clk.height = 256; const cx = clk.getContext('2d'); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(128, 128, 124, 0, 7); cx.fill(); cx.strokeStyle = '#2a3646'; cx.lineWidth = 8; cx.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cx.fillStyle = '#2a3646'; cx.fillRect(128 + Math.sin(a) * 100 - 3, 128 - Math.cos(a) * 100 - 10, 6, 20); } cx.lineWidth = 7; cx.beginPath(); cx.moveTo(128, 128); cx.lineTo(128 + 50, 128 - 40); cx.stroke(); cx.lineWidth = 4; cx.beginPath(); cx.moveTo(128, 128); cx.lineTo(128 - 20, 128 - 90); cx.stroke();
  const ct = new THREE.CanvasTexture(clk); ct.colorSpace = THREE.SRGBColorSpace; const clock = new THREE.Mesh(new THREE.CircleGeometry(.28, 40), new THREE.MeshBasicMaterial({ map: ct })); clock.position.set(-1, 3.0, -6.93); scene.add(clock);
  // fire extinguisher by the door
  const ext = new THREE.Group(); ext.position.set(-1.9, 0, 6.8); scene.add(ext);
  const eb = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .5, 20), M(0xc9302c, { roughness: .35 })); eb.position.y = .85; ext.add(eb); const eh = new THREE.Mesh(new THREE.CylinderGeometry(.03, .04, .08, 12), M(0x2a2f36)); eh.position.y = 1.14; ext.add(eh);
  // shadows
  scene.traverse(o => { if (o.isMesh) { const tr = o.material && (o.material.transparent || o.material.isMeshBasicMaterial); o.castShadow = !tr && o !== fl && o.geometry.type !== 'PlaneGeometry'; o.receiveShadow = !tr; } });
  return { scene, interactables, colliders, spots, surfaces };
}
