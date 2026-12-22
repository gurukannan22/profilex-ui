import * as THREE from 'three';
import galentRaw from '../data/galent.json';
import neurealmRaw from '../data/neurealm.json';
import { M, Place, UNIT_BOX, V2, V3, rectOf, span } from '../kit';
import { Mapped, Site, Style, box4 } from './parts';

/**
 * Two offices on Chennai's Old Mahabalipuram Road: Prince Infocity II and the
 * GAVS building at Sholinganallur. Footprints and streets are mapped; storeys
 * and cladding follow photographs.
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
    // The loop round the building is its own paving, laid below, and the lane in front is narrow.
    s.streets(data.filter((b) => b.id !== 1189311578 && b.id !== 835723908), (h) => (h === 'tertiary' ? 6 : road(h)));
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

/** The GS Lab | GAVS building: white walls, bowed blue glass bays, parking under the first floor. */
export function buildNeurealm(lite: boolean): Place {
    const data = neurealmRaw as unknown as Mapped[], s = new Site(lite, 225, 118), ID = 355100259;
    // The loop round the building is its own paving, laid below, and the lane in front is narrow.
    s.streets(data.filter((b) => b.id !== 1189311578 && b.id !== 835723908), (h) => (h === 'tertiary' ? 6 : road(h)));
    neighbours(s, data, [ID]);
    const f = data.find((b) => b.id === ID)!, q = rectOf(f.p), L = q.long, W = q.short;
    // Local x runs along the building, away from the main road, whichever way the outline was drawn.
    const ry = Math.cos(q.ry) > 0 ? q.ry : q.ry + Math.PI, T = M(q.x, 0, q.z, ry), t = (m: THREE.Matrix4) => T.clone().multiply(m);
    s.block(f.p, 3);
    const base = 3.7, top = 20.4, white = '#f1f2ef', panel = '#b9bfc1', teal = '#3c7e9c';
    s.walls.add(UNIT_BOX, white, t(M(0, base, 0, 0, L, top - base, W)));
    s.trim.add(UNIT_BOX, '#8f8a80', t(M(0, top + 0.02, 0, 0, L - 0.6, 0.1, W - 0.6)));
    for (const e of [-1, 1]) { s.trim.add(UNIT_BOX, white, t(M(0, top, e * (W / 2 - 0.12), 0, L, 1, 0.24))); s.trim.add(UNIT_BOX, white, t(M(e * (L / 2 - 0.12), top, 0, 0, 0.24, 1, W))); }
    // Stilt floor: a dark parking bay behind white piers with orange feet.
    s.trim.add(UNIT_BOX, '#4a4a47', t(M(2, 0, 0, 0, L - 9, base, W - 11)));
    s.walls.add(UNIT_BOX, white, t(M(-L / 2 + 2, 0, 0, 0, 4, base, W)));
    for (let x = -L / 2 + 8; x < L / 2; x += 7.2) for (const e of [-1, 1]) { s.part.push(t(M(x, 0, e * (W / 2 - 0.5), 0, 0.75, base, 0.75)), white); s.part.push(t(M(x, 0, e * (W / 2 - 0.5), 0, 0.82, 1.25, 0.82)), '#d8733a'); if (s.r() < 0.75) { const v = new THREE.Vector3(x + 3.6, 0, e * (W / 2 - 3)).applyMatrix4(T); s.park('car', v.x, v.z, ry + (e * Math.PI) / 2, ['#f4f4f2', '#aeb4b8', '#7c1f22', '#9dbb2e', '#30353b'][Math.floor(s.r() * 5)]); } }

    /** Bowed bay in a wall frame: x along the wall, z outwards. */
    const bay = (E: THREE.Matrix4, u: number, w: number) => {
        const at = (m: THREE.Matrix4) => E.clone().multiply(M(u, 0, 0)).multiply(m), sag = w * 0.17, rad = (w * w) / 8 / sag + sag / 2, half = Math.asin(w / 2 / rad), n = 10, y0 = base - 0.4, floors = 5, glass0 = 6, gh = (18.4 - glass0) / floors;
        const spot = (a: number, r = rad) => [Math.sin(a) * r, Math.cos(a) * r - (rad - sag)] as V2;
        // Solid drum behind the glazing, clad in silver panels at the head, foot and sides.
        const ring: V2[] = []; for (let i = 0; i <= n * 2; i++) ring.push(spot(-half + (half * i) / n, rad - 0.12));
        const world = ring.map(([x, z]) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(at(M())); return [v.x, v.z] as V2; });
        s.trim.prism(world, y0, top - 0.5, panel, '#c9cdce');
        const step = (half * 2) / n, seg = 2 * rad * Math.sin(step / 2);
        for (let i = 0; i < n; i++) {
            const a = -half + step * (i + 0.5), [x, z] = spot(a, rad * Math.cos(step / 2)), F = at(M(x, 0, z, a));
            const g = (m: THREE.Matrix4) => F.clone().multiply(m), edge = i === 0 || i === n - 1;
            for (const y of [y0 + 1.2, glass0 - 0.05, 18.4, top - 0.6]) s.part.push(g(M(0, y, 0.02, 0, seg + 0.02, 0.07, 0.1)), '#8d9497');
            s.part.push(g(M(-seg / 2, y0, 0.02, 0, 0.05, top - y0 - 0.5, 0.08)), '#8d9497');
            if (edge) { for (let k = 1; k < floors; k++) s.part.push(g(M(0, glass0 + k * gh, 0.02, 0, seg, 0.05, 0.08)), '#8d9497'); continue; }
            for (let k = 0; k < floors; k++) {
                s.glass.push(g(M(0, glass0 + k * gh + 0.05, -0.02, 0, seg - 0.04, gh - 0.12, 0.16)), k % 2 ? '#357390' : teal);
                s.part.push(g(M(0, glass0 + (k + 1) * gh - 0.07, 0.04, 0, seg, 0.12, 0.16)), '#dfe3e3');
            }
        }
    };
    const slit = (E: THREE.Matrix4, u: number, w = 1.7) => { const at = (m: THREE.Matrix4) => E.clone().multiply(m); s.part.push(at(M(u, 6.1, 0, 0, w + 0.16, 11.9, 0.1)), '#d9dddc'); for (let k = 0; k < 5; k++) s.glass.push(at(M(u, 6.2 + k * 2.36, 0.02, 0, w, 2.26, 0.14)), teal); };
    const punched = (E: THREE.Matrix4, from: number, to: number) => { const n = Math.max(1, Math.round((to - from) / 3.5)); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const m = E.clone().multiply(M(from + ((i + 0.5) * (to - from)) / n, 5.4 + k * 3.7, 0.02)); s.part.push(m.clone().multiply(M(0, -0.08, 0, 0, 1.56, 1.66, 0.12)), '#d5d9d7'); s.glass.push(m.clone().multiply(M(0, 0, 0.02, 0, 1.4, 1.5, 0.14)), '#2c4c5c'); } };
    // The end wall on the main road, then three bays down each long side.
    const W0 = t(M(-L / 2, 0, 0, -Math.PI / 2)), N0 = t(M(0, 0, -W / 2, Math.PI)), S0 = t(M(0, 0, W / 2));
    bay(W0, 0, W * 0.56); slit(W0, -W * 0.39); slit(W0, W * 0.39);
    for (const [E, d] of [[N0, 1], [S0, -1]] as [THREE.Matrix4, number][]) {
        for (const c of [-0.39, 0.02, 0.36]) { const u = -c * L * d; bay(E, u, 15); slit(E, u - 10.2); slit(E, u + 10.2); }
        for (const [a, b] of [[-0.31, -0.06], [0.1, 0.28], [0.44, 0.49]]) punched(E, Math.min(-a * L * d, -b * L * d), Math.max(-a * L * d, -b * L * d));
    }
    // Lettering on both corners by the road.
    s.letters(N0.clone().multiply(M(L / 2 - 4.2, 18.7, 0.1)), 6.4, 1.9, 'GAVS', '#8a9196'); s.letters(S0.clone().multiply(M(-L / 2 + 4.2, 18.7, 0.1)), 6.4, 1.9, 'GAVS', '#8a9196');
    // Roof plant and stair heads.
    for (const x of [-30, 18, 52]) { s.walls.add(UNIT_BOX, white, t(M(x, top, 2, 0, 9, 3.2, 7))); s.tank(T, x + 8, top, -3); s.tank(T, x + 10.2, top, -3); }
    for (let i = 0; i < 14; i++) s.part.push(t(M(-58 + i * 3.4, top + 0.1, -5, 0, 2, 1.3, 1.5)), '#c9cbc7');
    // Entrance canopy on the north side.
    s.trim.add(UNIT_BOX, '#dfe3e3', N0.clone().multiply(M(-L * 0.19, 4.2, 3.4, 0, 14, 0.35, 7))); for (const u of [-6.4, 6.4]) s.rod.push(N0.clone().multiply(M(-L * 0.19 + u, 2.1, 6.3, 0, 0.16, 4.2, 0.16)), '#c4c9ca');
    const local = (x: number, z: number): V2 => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(T); return [v.x, v.z]; };
    { const p = local(L * 0.19, -W / 2 - 7); s.people(26, p[0], p[1], 26, 6, ['#dfe6ee', '#5f86b8', '#f2efe6', '#c8425a', '#2f8a7d', '#e0a93a'], 1.7, ry); }
    // Garden, totem and railings towards the road.
    const front = -L / 2 - 5.2, side = W / 2 + 10;
    s.hedge([local(front + 1.1, -side + 3), local(front + 1.1, side - 3)], 1.25, 1.1);
    s.wall([local(front, -side), local(front, side - 2)], 0.7, '#eeeeea', '#f7f7f3', 3.6);
    for (let z = -side; z < side - 2; z += 0.32) s.rod.push(t(M(front, 1.15, z, 0, 0.022, 1, 0.022)), '#2c2f33');
    s.rod.push(span([local(front, -side)[0], 1.6, local(front, -side)[1]], [local(front, side - 2)[0], 1.6, local(front, side - 2)[1]], 0.035), '#2c2f33');
    s.wall([local(front, side - 2), local(L / 2 + 6, side - 2)], 2.2, '#e4e2da', '#efeee8'); s.wall([local(front + 14, -side), local(L / 2 + 6, -side)], 2.2, '#dcdcd4', '#4c7a55');
    const P = t(M(front + 2.6, 0, 13.6, -Math.PI / 2)), pt = (m: THREE.Matrix4) => P.clone().multiply(m);
    s.trim.add(UNIT_BOX, '#c4c9cb', pt(M(0, 0, 0, 0, 2.5, 6.4, 0.6))); s.trim.add(UNIT_BOX, '#2546a0', pt(M(-1.45, 0, 0, 0, 0.35, 7.6, 0.7))); s.letters(pt(M(0.1, 5.3, 0.36)), 2.1, 0.7, 'GAVS', '#22388c');
    for (const [x, z, h] of [[front + 2.4, -13, 7], [front + 2.4, 19, 9], [front + 2.4, -20, 10]]) { const p = local(x, z); s.plant(p[0], p[1], h, true); }
    // Office car park to the north, and the hotel to the south, both read off the satellite view.
    { const p = local(48, -40); s.block(box4(p[0], p[1], 46, 40, ry), 0); for (let i = 0; i < 5; i++) for (let j = 0; j < 13; j++) if (s.r() < 0.86) { const c = local(28 + i * 9, -24 - j * 2.6); s.park('car', c[0], c[1], ry, ['#f4f4f2', '#aeb4b8', '#30353b', '#7c1f22', '#f4f4f2'][Math.floor(s.r() * 5)]); } }
    const hotel: Style = { wall: '#cdbb9d', trim: '#e6dcc6', bay: 3.4, win: [1.9, 1.7, 0.9], pane: '#31434c', band: '#b7a27f', roof: '#a7a196' };
    const h1 = local(16, 52), h2 = local(47, 56); s.facade(box4(h1[0], h1[1], 30, 30, ry), 12, 3.4, hotel); s.facade(box4(h2[0], h2[1], 32, 28, ry), 9, 3.4, { ...hotel, wall: '#8d8f8c', band: '#d9d4c6' });
    s.metro(median(data, 225));
    s.homes(150, 0.95, (x, z) => x > 4 || z < 18 || z > 78); s.trees(330, 0.35, [6, 12], (x, z) => x > 20 || z < 14 || z > 74); s.traffic(15, 8);
    s.ground('#a29a80', (c2, line) => {
        line([local(front, -side), local(L / 2 + 6, -side), local(L / 2 + 6, side - 2), local(front, side - 2)], true); c2.fillStyle = '#a7a29a'; c2.fill();
        line([local(front, -side), local(-L / 2 - 3, -side), local(-L / 2 - 3, side - 2), local(front, side - 2)], true); c2.fillStyle = '#7f9150'; c2.fill();
        line([local(-L / 2 + 3, 42), local(-4, 42), local(-4, 66), local(-L / 2 + 3, 66)], true); c2.fillStyle = '#7f9150'; c2.fill();
        line([local(22, -22), local(74, -22), local(74, -60), local(22, -60)], true); c2.fillStyle = '#8b8a86'; c2.fill();
    });
    return s.finish();
}
