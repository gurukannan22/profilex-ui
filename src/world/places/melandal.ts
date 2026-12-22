import * as THREE from 'three';
import raw from '../data/melandal.json';
import { M, Place, UNIT_BOX, V2, span } from '../kit';
import { Mapped, Site, box4, fields } from './parts';

/**
 * Melandal village. Streets are the mapped ones. The houses along them are
 * representative, apart from the family home, which follows photographs and
 * is deliberately not placed at its real address.
 */
const data = raw as unknown as Mapped[];

/** The family home, front to +z. */
function home(s: Site, x: number, z: number, ry: number) {
    const root = M(x, 0, z, ry), at = (m: THREE.Matrix4) => root.clone().multiply(m);
    const W = '#f3f3ef', G = '#46a04b', GREY = '#d9dad6';
    s.block(box4(x, z, 13, 13, ry), 2);
    // Plinth, main hall and the taller stair tower on its left.
    s.trim.add(UNIT_BOX, '#dcd8ce', at(M(0.4, 0, 0.4, 0, 10.4, 0.9, 11)));
    s.walls.add(UNIT_BOX, W, at(M(1.6, 0.9, -0.6, 0, 7, 3.6, 8.6)));
    s.walls.add(UNIT_BOX, W, at(M(-3.4, 0.9, -0.2, 0, 3.1, 7.6, 9.4)));
    // Green dado band all round.
    s.trim.add(UNIT_BOX, G, at(M(1.6, 2.05, -0.6, 0, 7.06, 0.95, 8.66)));
    s.trim.add(UNIT_BOX, G, at(M(-3.4, 2.05, -0.2, 0, 3.16, 0.95, 9.46)));
    // Chevron plaster strip up the tower corner.
    s.trim.add(UNIT_BOX, GREY, at(M(-4.45, 0.9, 4.52, 0, 0.95, 7.6, 0.08)));
    for (let i = 0; i < 9; i++) for (const e of [-1, 1]) {
        const y = 1.35 + i * 0.82, a = new THREE.Vector3(-4.45 + e * 0.46, y + 0.42, 4.58).applyMatrix4(root), b = new THREE.Vector3(-4.45, y, 4.58).applyMatrix4(root);
        s.rod.push(span([a.x, a.y, a.z], [b.x, b.y, b.z], 0.03), '#8d908c');
    }
    // Tall barred stair window.
    for (const y of [3.7, 5.35]) { s.part.push(at(M(-2.95, y - 0.08, 4.5, 0, 1.24, 1.56, 0.14)), '#ffffff'); s.glass.push(at(M(-2.95, y, 4.53, 0, 1.04, 1.4, 0.14)), '#2a333a'); for (let k = -2; k <= 2; k++) s.part.push(at(M(-2.95 + k * 0.2, y, 4.62, 0, 0.03, 1.4, 0.03)), '#c9ccca'); }
    s.trim.add(UNIT_BOX, '#e9e9e4', at(M(-3.4, 8.5, -0.2, 0, 3.5, 0.16, 9.8)));
    // Hall roof slab, and the parapet with its relief scrolls.
    s.trim.add(UNIT_BOX, '#e9e9e4', at(M(1.6, 4.5, 0.1, 0, 7.5, 0.16, 10.2)));
    s.trim.add(UNIT_BOX, W, at(M(1.7, 4.66, 4.2, 0, 7.2, 1.35, 0.2)));
    s.trim.add(UNIT_BOX, '#8fc18b', at(M(1.7, 5.98, 4.2, 0, 7.5, 0.12, 0.42)));
    for (let k = 0; k < 5; k++) { const t = new THREE.TorusGeometry(0.32, 0.055, 6, 16, 4.6).rotateZ(k * 1.7); s.trim.add(t, '#c5cbc6', at(M(-1 + k * 1.35, 5.33, 4.34))); }
    for (const e of [-1, 1]) s.trim.add(UNIT_BOX, W, at(M(1.6 + e * 3.55, 4.66, -0.4, 0, 0.18, 0.7, 9)));
    // Tiled porch canopy, mauve, on two posts.
    s.roof(at(M(1.7, 3.55, 5.1)), 6.6, 2.6, 0.95, '#a5618f', 0.86);
    for (const e of [-1, 1]) s.part.push(at(M(1.7 + e * 2.9, 0.9, 6, 0, 0.26, 2.7, 0.26)), W);
    // Door of carved teak, posters either side, and four steps down to the yard.
    s.part.push(at(M(1.5, 0.9, 3.72, 0, 1.7, 2.5, 0.16)), '#7a4a26'); s.part.push(at(M(1.5, 0.9, 3.78, 0, 1.25, 2.2, 0.16)), '#c08a4a');
    for (const e of [-1, 1]) { s.part.push(at(M(1.5 + e * 2.1, 1.7, 3.74, 0, 1, 1.25, 0.14)), '#ffffff'); s.glass.push(at(M(1.5 + e * 2.1, 1.8, 3.78, 0, 0.82, 1.05, 0.14)), '#33434a'); }
    for (let i = 0; i < 4; i++) s.trim.add(UNIT_BOX, '#a9a7a0', at(M(1.5, 0, 6.3 + i * 0.34, 0, 2.3, 0.9 - i * 0.22, 0.36)));
    // Kolam drawn in rice flour at the foot of the steps.
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const c = cv.getContext('2d')!; c.translate(256, 256); c.strokeStyle = '#fffdf4'; c.fillStyle = '#fffdf4'; c.lineWidth = 7; c.lineCap = 'round';
    for (let k = 0; k < 8; k++) { c.save(); c.rotate((k * Math.PI) / 4); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(90, -70, 90, -170, 0, -225); c.bezierCurveTo(-90, -170, -90, -70, 0, 0); c.stroke(); c.beginPath(); c.arc(0, -150, 15, 0, 7); c.fill(); c.beginPath(); c.arc(62, -205, 9, 0, 7); c.fill(); c.restore(); }
    c.beginPath(); c.arc(0, 0, 60, 0, 7); c.stroke();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const kolam = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
    kolam.matrixAutoUpdate = false; kolam.matrix.copy(at(M(1.5, 0.12, 9.6))); kolam.renderOrder = 3;
    s.detail.add(kolam);
    // Haystack, coconut palms, a parked motorbike and family at the door.
    const hay = new THREE.Vector3(8.6, 0, -1).applyMatrix4(root);
    s.trim.cyl(hay.x, 0, hay.z, 2, 2.2, 1.9, '#c9a85a', 16); s.trim.cyl(hay.x, 1.9, hay.z, 2.2, 0.2, 1.5, '#bd9a4c', 16);
    for (const [u, w, h] of [[-7.4, 3, 9], [-7, -4, 11], [7.6, 6, 10]]) { const p = new THREE.Vector3(u, 0, w).applyMatrix4(root); s.plant(p.x, p.z, h, true); }
    const p = new THREE.Vector3(-2.6, 0, 7.6).applyMatrix4(root); s.park('bike', p.x, p.z, ry + 0.5, '#a02b2b');
    const f = new THREE.Vector3(3.4, 0, 8.8).applyMatrix4(root); s.people(4, f.x, f.z, 3, 1.5, ['#d2465a', '#f2efe6', '#3f7fb8', '#e6b33a'], 1.62, ry);
}

export const HOME = { x: 14, z: 30, ry: 0.35 };

export function buildMelandal(lite: boolean): Place {
    const s = new Site(lite, 180, 47);
    s.streets(data, (h) => (['footway', 'path', 'steps'].includes(h) ? 2.6 : h === 'residential' || h === 'service' ? 4 : 5.5));
    s.block(box4(HOME.x + Math.sin(HOME.ry) * 11, HOME.z + Math.cos(HOME.ry) * 11, 16, 20, HOME.ry), 0);
    home(s, HOME.x, HOME.z, HOME.ry);
    s.kovil(-6, -112, 0.35, 1.35);
    s.kovil(-88, 122, 1.5, 1);
    s.kovil(92, 60, -1.2, 1);
    // Government school: two low blocks and a flag in a sandy yard.
    s.wing({ x: -72, z: -84, ry: 1.2, len: 24, depth: 7.5, floors: 1, fh: 3.6, front: 'columns', wall: '#f0e2b8', trim: '#8d3f34', rail: '#e9d49a', recess: '#cfe0d6' });
    s.flag(-55, -76, 8);
    s.block(box4(-55, -74, 18, 22), 0);
    s.homes(lite ? 150 : 230, 0.42);
    // Water tower on four legs.
    const T: V2 = [62, -70]; s.block(box4(T[0], T[1], 8, 8));
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.part.push(M(T[0] + a * 2.1, 0, T[1] + b * 2.1, 0, 0.45, 11, 0.45), '#d6d2c6');
    for (const y of [3.6, 7.2]) for (const e of [-1, 1]) { s.part.push(M(T[0], y, T[1] + e * 2.1, 0, 4.4, 0.3, 0.3), '#d6d2c6'); s.part.push(M(T[0] + e * 2.1, y, T[1], 0, 0.3, 0.3, 4.4), '#d6d2c6'); }
    s.trim.cyl(T[0], 11, T[1], 3.7, 3.7, 3.4, '#7fb4cc', 24); s.trim.cyl(T[0], 14.4, T[1], 3.9, 0.6, 1.2, '#e8e6de', 24);
    // Coconut groves around the edge, shade trees between the houses.
    s.trees(330, 0.92, [8, 13], (x, z) => Math.sin(x * 0.03 + 1) + Math.cos(z * 0.035) > 0.55 && Math.hypot(x, z) > 60, 2);
    s.trees(210, 0.35, [5, 9]);
    const r = s.r;
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 60 + r() * 100, x = Math.cos(a) * d, z = Math.sin(a) * d; if (s.free([x, z], 2)) s.park('cow', x, z, r() * 6, ['#f2ece0', '#c89a6a', '#7a5238'][i % 3]); }
    for (const w of s.ways) for (const p of w.p) if (r() < 0.5 && Math.hypot(...p) < 165) s.people(2, p[0], p[1], 4, 4, ['#f2efe6', '#c8425a', '#3f7fb8', '#e6b33a', '#5d8f4d'], 1.62);
    s.traffic(90, 5);
    const near = (x: number, z: number) => s.ways.some((w) => w.p.some(([a, b]) => Math.hypot(a - x, b - z) < 34));
    s.ground('#b3a06c', (c) => fields(c, r, 190, 0.32, ['#6f9a3f', '#88ab49', '#5d8a3c', '#a8b557', '#b08a5c', '#7da044'], near), true);
    return s.finish();
}
