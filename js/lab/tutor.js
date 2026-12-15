// Tutorial helpers: where each step happens, a floating marker over it, and an arrow at the screen edge.
import * as THREE from 'three';

export const STATION_NAMES = {
  storeroom: 'the storeroom window (west wall, by the door)', locker: 'your locker (drawers under Bench 6, door end)', reagents: 'the dispensing bench (back wall)',
  'hood-acid': 'the dispensing hood (east wall, far end)', 'hood-rxn': 'the reaction hood (east wall)', 'hood-waste': 'the waste hood (east wall)', 'hood-hg': 'the mercury lamp hood (east wall, near the door)',
  analytical: 'the balance room (back-left corner)', toploader: 'the top-loading balance (back wall, right side)', bench: 'your bench space (Bench 6, the side facing Bench 5)',
  burner: 'the Bunsen burner on your bench', sink: 'the sink and vacuum line at the end of Bench 6', meltemp: 'the MelTemp (back wall, right end)', lamps: 'the lamps on the back bench (right end)',
  h2lamp: 'the hydrogen lamp on the shelf of Bench 6', safety: 'the safety shower by the door',
};

// Which stations a task is done at. In every script the first action listed is the careful one.
export function bestAction(t) { return (t.actions || [])[0]; }
export function taskStations(t) {
  if (!t) return [];
  if (t.gather) return [t.gather];
  if (t.weigh) return [t.weigh.at];
  if (t.burner) return ['burner'];
  if (t.tool) return Array.isArray(t.tool.at) ? t.tool.at : [t.tool.at];
  const a = bestAction(t); if (!a) return [];
  return Array.isArray(a.at) ? a.at : [a.at];
}

export class Marker {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g);
    const col = 0x8f82c9;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.45, .03, 10, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .85 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = .02; this.g.add(ring); this.ring = ring;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 2.6, 32, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .08, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = 1.3; this.g.add(beam);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(.12, .26, 20), new THREE.MeshBasicMaterial({ color: col }));
    arrow.rotation.x = Math.PI; this.g.add(arrow); this.arrow = arrow;
    this.g.visible = false; this.t = 0;
  }
  show(pos) { if (!pos) { this.g.visible = false; return; } this.g.visible = true; this.g.position.set(pos.x, 0, pos.z); this.topY = Math.max(1.4, pos.y + .55); }
  update(dt) { if (!this.g.visible) return; this.t += dt; this.arrow.position.y = this.topY + Math.sin(this.t * 3) * .08; this.ring.scale.setScalar(1 + Math.sin(this.t * 2.4) * .06); }
}

// Map each station to a point on the floor in front of it, plus the height of the thing itself
export function stationPositions(interactables) {
  const out = {};
  interactables.forEach(m => {
    let id; m.traverse(o => { if (!id && o.userData.station) id = o.userData.station; });
    if (!id || out[id]) return;
    const box = new THREE.Box3().setFromObject(m); const c = box.getCenter(new THREE.Vector3());
    out[id] = new THREE.Vector3(c.x, box.max.y, c.z);
  });
  return out;
}
