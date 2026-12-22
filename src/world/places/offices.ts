import * as THREE from 'three';
import galentRaw from '../data/galent.json';
import neurealmRaw from '../data/neurealm.json';
import { M, Place, UNIT_BOX, V2, V3, rectOf } from '../kit';
import { Mapped, Site, Style, box4 } from './parts';

/**
 * Two offices on Chennai's Old Mahabalipuram Road: Prince Infocity II and
 * Futura Tech Park. Footprints and streets are mapped; storeys and cladding
 * follow photographs.
 */
const road = (h: string) => ({ trunk: 13, primary: 12, secondary: 9, tertiary: 8, service: 5.5, residential: 5.5, unclassified: 6, trunk_link: 6, primary_link: 6 } as Record<string, number>)[h] ?? 0;
const PLAIN: Style = { wall: '#dcd5c5', trim: '#efeadd', bay: 3.6, win: [1.5, 1.4, 0.9], shade: true };
const paint = ['#e6d9bf', '#c9d6da', '#e7bfa6', '#d7dcc0', '#e8e4da', '#cdbfd0'];

const neighbours = (s: Site, data: Mapped[], skip: number[]) => {
    for (const f of data) if (f.k === 'b' && !skip.includes(f.id)) {
        const q = rectOf(f.p), big = q.long * q.short;
        if (big < 30) continue;
        s.facade(f.p, f.l ? Math.min(f.l, 12) : big > 900 ? 4 : big > 260 ? 3 : 2, 3.3, { ...PLAIN, wall: paint[f.id % 6], win: big > 700 ? [2.2, 1.6, 0.9] : PLAIN.win }, { holes: f.i });
        if (big < 900) s.tank(M(q.x, 0, q.z, q.ry), 0, (f.l ? Math.min(f.l, 12) : big > 260 ? 3 : 2) * 3.3, 0);
    }
};
/** The long straight run of a named or classed road, for the metro above it. */
const spine = (data: Mapped[]) => data.filter((f) => f.k === 'h' && /^(trunk|primary)$/.test(f.h ?? '')).sort((a, b) => len(b.p) - len(a.p));
const len = (p: V2[]) => p.reduce((s, a, i) => (i ? s + Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]) : 0), 0);
/** Straight chord down the middle of both carriageways. */
const median = (data: Mapped[], R: number): V2[] => {
    const pts = spine(data).flatMap((f) => f.p).filter((p) => Math.hypot(...p) < R + 40), n = pts.length;
    const mz = pts.reduce((a, p) => a + p[1], 0) / n, mx = pts.reduce((a, p) => a + p[0], 0) / n;
    const k = pts.reduce((a, p) => a + (p[1] - mz) * (p[0] - mx), 0) / pts.reduce((a, p) => a + (p[1] - mz) ** 2, 0);
    const at = (z: number): V2 => [mx + (z - mz) * k, z];
    let z0 = -R, z1 = R;
    while (Math.hypot(...at(z0)) > R - 8 && z0 < z1) z0 += 4;
    while (Math.hypot(...at(z1)) > R - 8 && z1 > z0) z1 -= 4;
    return [at(z0), at(z1)];
};

export function buildGalent(lite: boolean): Place {
    const data = galentRaw as unknown as Mapped[], s = new Site(lite, 185, 107), ID = 634589728;
    s.streets(data, road);
    neighbours(s, data, [ID]);
    // Prince Infocity II: white grid of frames over blue glass, fourteen storeys.
    const f = data.find((q) => q.id === ID)!, q = rectOf(f.p), fh = 3.9, N = 14;
    s.facade(f.p, N, fh, { wall: '#e9ecee', trim: '#f7f9f9', bay: 3.4, win: [2.75, 3.05, 0.5], pane: '#2f74a8', pier: 0.55, pierColor: '#f4f6f6', band: '#dfe4e6', parapet: 1.6, frame: '#cfd8dc', roof: '#a9aca8' });
    const T = M(q.x, 0, q.z, q.ry), t = (m: THREE.Matrix4) => T.clone().multiply(m), top = N * fh;
    s.walls.add(UNIT_BOX, '#eef0f0', t(M(6, top, 0, 0, 26, 4.6, 15))); s.trim.add(UNIT_BOX, '#c9cfd1', t(M(6, top + 4.6, 0, 0, 27, 0.4, 16)));
    for (const e of [-1, 1]) s.trim.add(new THREE.CylinderGeometry(2.4, 2.4, 2.6, 20).translate(0, 1.3, 0), '#d9dcdb', t(M(-22 + e * 4, top, 3)));
    // Galent's floor carries a warm lit band.
    for (let i = 0; i < f.p.length - 1; i++) { const [a, b] = [f.p[i], f.p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 2) for (const e of [0, Math.PI]) s.trim.add(UNIT_BOX, '#f0a63c', M((a[0] + b[0]) / 2, 12 * fh - 0.42, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0]) + e).multiply(M(0, 0, 0.3, 0, L, 0.34, 0.22))); }
    // Curved dark porch over the entrance, on the south side.
    const south = Math.cos(q.ry) > 0 ? 0 : Math.PI, E = M(q.x, 0, q.z, q.ry + south).multiply(M(-14, 0, q.short / 2 - 3)), e2 = (m: THREE.Matrix4) => E.clone().multiply(m);
    const rows: V3[][] = []; for (let i = 0; i <= 16; i++) { const u = -11 + (22 * i) / 16, y = 5.2 + 1.5 * Math.cos((u / 11) * 1.5); rows.push([2, 7, 12].map((z) => { const v = new THREE.Vector3(u, y - (z - 2) * 0.05, z).applyMatrix4(E); return [v.x, v.y, v.z] as V3; })); }
    s.trim.sheet(rows, '#3a4046', 0.4);
    for (const u of [-9, -3, 3, 9]) s.trim.add(new THREE.CylinderGeometry(0.4, 0.4, 5.6, 14).translate(0, 2.8, 0), '#dfe3e4', e2(M(u, 0, 10.6)));
    s.pane.add(UNIT_BOX, '#24404f', e2(M(0, 0.4, 2.6, 0, 20, 4.8, 0.5)));
    s.sign(e2(M(0, 7.6, 3.2)), 12, 1.3, '#2b3238', '#ffffff', [[1, 'PRINCE INFOCITY II']]);
    { const v = new THREE.Vector3(0, 0, 16).applyMatrix4(E); s.people(26, v.x, v.z, 24, 7, ['#dfe6ee', '#5f86b8', '#f2efe6', '#c8425a', '#2f3a48'], 1.7, q.ry); }
    // The two long slabs next door, read off the satellite view.
    for (const [x, z, L, W, n] of [[82, -142, 124, 26, 9], [86, -98, 118, 22, 9]]) s.facade(box4(x, z, L, W, -0.17), n, 3.7, { wall: '#d3d6d3', trim: '#eceeea', bay: 4, win: [3.2, 2, 0.8], pane: '#44697c', band: '#f3f4f1', roof: '#9da19e' });
    s.metro(median(data, 185));
    s.homes(110, 1.2, (x, z) => x > -20 && z > 26);
    s.trees(240, 0.35, [6, 12]); s.traffic(15, 5.5);
    s.ground('#a59f8c');
    return s.finish();
}

export function buildNeurealm(lite: boolean): Place {
    const data = neurealmRaw as unknown as Mapped[], s = new Site(lite, 218, 118), EAST = 355100244, SITE = 540617460;
    s.streets(data, road);
    const east = data.find((f) => f.id === EAST)!, q = rectOf(east.p), ry = q.ry;
    neighbours(s, data, [EAST, SITE]);
    const white: Style = { wall: '#eceeec', trim: '#f8f9f7', bay: 3.5, win: [1.9, 1.7, 1], pane: '#2d4c55', frame: '#cfd6d4', roof: '#a7aaa5' };
    const glass: Style = { wall: '#6fa39b', trim: '#dfe8e5', bay: 2.2, win: [2.02, 3.55, 0.2], pane: '#4c8f88', frame: '#8fbab3', roof: '#a7aaa5', parapet: 1.4 };
    const fh = 4, block = (x: number, z: number, L: number, W: number, n: number, st = white) => { s.facade(box4(x, z, L, W, ry), n, fh, st); return M(x, 0, z, ry); };
    // East block, white with punched windows, a green glass prow towards the road.
    const A = block(-14, -20, 74, 36, 10), B = block(-114, -26, 46, 40, 10), C = block(-72, -14, 24, 40, 12);
    const prow = (R: THREE.Matrix4, u: number, w: number, L: number, W: number, n: number) => { const c = new THREE.Vector3(u, 0, w).applyMatrix4(R); s.facade(box4(c.x, c.z, L, W, ry), n, fh, glass); };
    prow(A, 34, -4, 16, 30, 11); prow(A, -20, 16.5, 22, 8, 11); prow(B, -14, 17, 18, 9, 11);
    // Neurealm's floors, seventh and up in the west tower, sit behind a marked band.
    const c = (m: THREE.Matrix4) => C.clone().multiply(m);
    for (const y of [6 * fh - 0.45, 7 * fh - 0.45]) s.trim.add(UNIT_BOX, '#e2683c', c(M(0, y, 0, 0, 24.7, 0.32, 40.7)));
    // Yellow-clad parking podium between the towers.
    s.facade(box4(-90, 12, 30, 16, ry), 5, 3.4, { wall: '#e6ac35', trim: '#f0c760', bay: 4, win: [3, 1, 1.2], pane: '#4a4334', frame: '#c98f22' });
    for (const R of [A, B, C]) for (const u of [-6, 0, 6]) s.trim.add(new THREE.CylinderGeometry(1.7, 1.7, 2.2, 18).translate(0, 1.1, 0), '#dfe2df', R.clone().multiply(M(u, R === C ? 48 : 40, 0)));
    // Entrance canopies.
    for (const [R, d] of [[A, 24], [C, 23]] as [THREE.Matrix4, number][]) { s.trim.add(UNIT_BOX, '#3b4448', R.clone().multiply(M(0, 5, d, 0, 18, 0.6, 9))); for (const u of [-8, 8]) s.part.push(R.clone().multiply(M(u, 0, d + 3.6, 0, 0.6, 5, 0.6)), '#d9dedb'); const v = new THREE.Vector3(0, 0, d + 3).applyMatrix4(R); s.people(16, v.x, v.z, 20, 8, ['#dfe6ee', '#5f86b8', '#f2efe6', '#2f3a48', '#c8425a'], 1.7, ry); }
    // Black boundary board by the main road.
    const mid = median(data, 218), k = (30 - mid[0][1]) / (mid[1][1] - mid[0][1]), rx = mid[0][0] + (mid[1][0] - mid[0][0]) * k;
    const S = M(rx - 24, 0, 24, 1.1), sg = (m: THREE.Matrix4) => S.clone().multiply(m);
    s.trim.add(UNIT_BOX, '#efece2', sg(M(0, 0, -1.6, 0, 12, 5, 3))); s.block(box4(rx - 24, 24, 13, 6, 1.1));
    s.sign(sg(M(0, 2.9, 0.1)), 9.4, 3.8, '#17191c', '#f2c879', [[1.5, 'FUTURA'], [0.9, 'TECH PARK'], [0.9, 'ஃபியூச்சரா டெக் பார்க்']]);
    // Palm-lined private road from the main road to the towers.
    const drive: V2[] = [[rx - 10, 34], [60, 26], [-20, 16], [-100, 14]];
    for (let i = 0; i < drive.length - 1; i++) for (let u = 0; u < 1; u += 0.09) { const x = drive[i][0] + (drive[i + 1][0] - drive[i][0]) * u, z = drive[i][1] + (drive[i + 1][1] - drive[i][1]) * u; for (const e of [-7, 7]) if (s.free([x, z + e], 0.5)) s.plant(x, z + e, 8, true); }
    s.metro(mid);
    s.trees(420, 0.35, [6, 12]); s.traffic(17, 5.5);
    s.ground('#8a9159', (c2, line) => { line(drive); c2.strokeStyle = '#8b8a84'; c2.lineWidth = 9; c2.stroke(); });
    return s.finish();
}
