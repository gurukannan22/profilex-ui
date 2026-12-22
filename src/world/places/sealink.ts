import * as THREE from 'three';
import { Geo, Inst, M, Place, UNIT_BOX, UNIT_CYL, V3, carTemplate, lights, palmTemplate, rng, span, surface, treeTemplate } from '../kit';

/**
 * Bandra–Worli Sea Link, Bandra channel. Published dimensions: spans of
 * 50 + 250 + 250 + 50 m, 128 m towers, 264 stays at 6 m spacing in four
 * planes, twin carriageways of four lanes, viaduct piers every 50 m.
 * The bridge runs along x. The city blocks at each end are only indicative.
 */

const CONCRETE = '#cfcdc6', DECK_Y = 24, TOWER = 128, GAP = 12, LEN = 408;

export function buildSeaLink(lite: boolean): Place {
    const group = new THREE.Group(), detail = new THREE.Group();
    const stucco = surface('plain', { emissive: '#ffdcb0', emissiveIntensity: 0.1 }), plain = surface('plain'), city = surface('city');
    const con = new Geo(), road = new Geo();
    const rod = new Inst(UNIT_CYL, plain), cableMat = new THREE.MeshStandardMaterial({ color: '#f3f1ea', roughness: 0.5, emissive: '#ffe6bf', emissiveIntensity: 0.32 });
    const cable = new Inst(new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), cableMat, false);
    const lamps: V3[] = [], red: V3[] = [], up: V3[] = [];
    // The deck climbs gently to the main spans.
    const deckY = (x: number) => DECK_Y - 9 * Math.pow(Math.min(1, Math.max(0, (Math.abs(x) - 200) / 220)), 1.6);

    for (const side of [-1, 1]) {
        const cz = side * GAP;
        // Fish-belly box girder, cast in 3 m segments (drawn at 6 m).
        const section: [number, number][] = [[-8.6, 0], [-8.6, -0.35], [-5.4, -1.1], [-3.2, -2.7], [3.2, -2.7], [5.4, -1.1], [8.6, -0.35], [8.6, 0]];
        const rows: V3[][] = [];
        for (let x = -LEN; x <= LEN; x += 6) rows.push(section.map(([z, y]) => [x, deckY(x) + y, cz + z] as V3));
        con.sheet(rows, CONCRETE, 0.05);
        const top: V3[][] = [];
        for (let x = -LEN; x <= LEN; x += 6) top.push([[x, deckY(x) + 0.02, cz + 8.6], [x, deckY(x) + 0.02, cz - 8.6]]);
        road.sheet(top, '#4b4d52', 0.05);
        for (let x = -LEN; x < LEN; x += 6) {
            const a = deckY(x), b = deckY(x + 6);
            for (const e of [-8.3, 8.3]) {
                con.add(UNIT_BOX, '#dedbd2', span([x, a + 0.5, cz + e], [x + 6, b + 0.5, cz + e], 0.45, 0.45).multiply(M(0, -0.5, 0)));
                rod.push(span([x, a + 1.35, cz + e], [x + 6, b + 1.35, cz + e], 0.05), '#9fb1ba');
                rod.push(span([x, a + 0.9, cz + e], [x, a + 1.4, cz + e], 0.05), '#9fb1ba');
            }
            for (const l of [-3.75, 0, 3.75]) if ((x / 6) % 2 === 0) road.add(UNIT_BOX, '#f1efe6', M(x + 1.5, a + 0.09, cz + l, 0, 3, 0.03, 0.16));
        }
        // Viaduct piers every 50 m beyond the 50 m side spans.
        for (const s of [-1, 1]) for (const x of [250, 300, 350, 400]) {
            const px = s * x, y = deckY(px);
            con.taper(px, y - 5.2, cz, 3, 4.6, 4.2, 8.6, 2.5, CONCRETE);
            con.taper(px, -6, cz, 3.8, 5.2, 3, 4.6, y + 0.8, '#bdbab1');
            con.box(px, -1.2, cz, 8.5, 2.6, 9.5, '#a9a69d');
        }
        // Tower: legs flare to deck level, then converge into one shaft.
        const legPath = (t: number): [number, number] => {
            // returns [longitudinal, transverse] offset at height fraction t
            const y = t * TOWER;
            if (y < DECK_Y) { const k = y / DECK_Y; return [6 + 8 * k, 8.5 + 3 * k]; }
            const k = Math.min(1, (y - DECK_Y) / (92 - DECK_Y));
            return [14 * (1 - k) + 0.9 * k, 11.5 * (1 - k) + 0.9 * k];
        };
        for (const a of [-1, 1]) for (const b of [-1, 1]) {
            const steps = 32, end = 92 / TOWER;
            for (let i = 0; i < steps; i++) {
                const t0 = (i / steps) * end, t1 = ((i + 1) / steps) * end, p = legPath(t0), q = legPath(t1);
                const w = 4.4 - 1.7 * t0;
                const A: V3 = [a * p[0], t0 * TOWER, cz + b * p[1]], B: V3 = [a * q[0], t1 * TOWER, cz + b * q[1]];
                con.add(new THREE.CylinderGeometry(0.5, 0.5, 0.94, 10), CONCRETE, span(A, B, w, w));
                con.add(new THREE.CylinderGeometry(0.47, 0.47, 1.02, 10), '#a9a79f', span(A, B, w, w));
            }
        }
        for (const [y, h] of [[DECK_Y - 5.5, 2.2], [70, 1.8]] as const) {
            const [lx, lz] = legPath(y / TOWER);
            for (const a of [-1, 1]) con.box(a * lx, y, cz, 2.4, h, lz * 2, CONCRETE);
            for (const b of [-1, 1]) con.box(0, y, cz + b * lz, lx * 2, h, 2, CONCRETE);
        }
        for (let i = 0; i < 12; i++) { con.cyl(0, 90 + i * 3.1, cz, 3 - i * 0.07, 2.95 - i * 0.07, 2.95, CONCRETE, 18); con.cyl(0, 90 + i * 3.1 + 2.9, cz, 2.75 - i * 0.07, 2.75 - i * 0.07, 0.22, '#a5a39b', 18); }
        con.cyl(0, 127.2, cz, 2.1, 0.5, 1.8, '#b8b5ac', 18);
        rod.push(span([0, 128, cz], [0, 134, cz], 0.12), '#c4382c');
        red.push([0, 134, cz], [0, 95, cz + 2.6]);
        con.cyl(0, -6, cz, 17, 17, 7.2, '#a19e95', 32);
        con.cyl(0, 1.2, cz, 15.5, 15, 1, '#b4b1a8', 32);
        // Protective buoys round the foundation.
        for (let k = 0; k < 14; k++) { const g = (k / 14) * Math.PI * 2; con.add(new THREE.SphereGeometry(1.3, 10, 8), '#e2622b', M(Math.cos(g) * 21, 0.3, cz + Math.sin(g) * 21)); }
        // 264 stays: 33 per fan × 2 directions × 2 planes × 2 decks.
        for (const dir of [-1, 1]) for (const plane of [-1, 1]) for (let i = 0; i < 33; i++) {
            const x = dir * (24 + i * 6);
            const y = 93 + (i / 32) * 32;
            cable.push(span([x, deckY(x) + 0.6, cz + plane * 7.7], [dir * 1.4, y, cz + plane * 1.5], 0.16));
        }
        for (let x = -240; x <= 240; x += 24) up.push([x, deckY(x) + 1.4, cz + 7.8], [x, deckY(x) + 1.4, cz - 7.8]);
        for (let i = 0; i < 8; i++) up.push([0, 30 + i * 12, cz]);
        // Lamp standards.
        for (let x = -LEN + 8; x < LEN; x += 25) {
            const y = deckY(x), e = -side * 8.4;
            rod.push(span([x, y, cz + e], [x, y + 10.5, cz + e], 0.12), '#8f989c');
            rod.push(span([x, y + 10.5, cz + e], [x, y + 11.2, cz + e * 0.55], 0.08), '#8f989c');
            lamps.push([x, y + 11, cz + e * 0.55]);
        }
    }

    // Shorelines and skyline at either end.
    const r = rng(5), towers = new Geo(), land = new Geo();
    const tree = new Inst(treeTemplate(2, !lite), surface('leaf')), palm = new Inst(palmTemplate(!lite), plain);
    const shore = (cx: number, cz: number, rad: number, n: number, tall: number) => {
        const pts: [number, number][] = [];
        for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, k = rad * (0.86 + 0.16 * Math.sin(a * 3 + cx) + 0.07 * Math.sin(a * 7)); pts.push([cx + Math.cos(a) * k, cz + Math.sin(a) * k]); }
        land.prism(pts, -14, 3.2, '#8d7b63', '#a69c7c');
        for (let i = 0; i < 90; i++) { const a = r() * 6.28, k = rad * (0.84 + 0.18 * Math.sin(a * 3 + cx) + 0.07 * Math.sin(a * 7)); land.add(new THREE.IcosahedronGeometry(1.6 + r() * 2.2, 0), '#6f665a', M(cx + Math.cos(a) * k, 0.4, cz + Math.sin(a) * k, r() * 6)); }
        for (let i = 0; i < n; i++) {
            const a = r() * 6.28, d = Math.sqrt(r()) * rad * 0.68, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
            if (Math.abs(z) < 34) continue;
            const w = 11 + r() * 11, dd = 11 + r() * 9, h = 18 + r() * r() * tall, ry = r() * 0.5, c = ['#c7cdd1', '#d9cfbd', '#b7a99a', '#9fb0bb', '#e0dcd2'][i % 5];
            towers.box(x, 3, z, w, h, dd, c, ry);
            if (h > 60) { towers.box(x, 3 + h, z, w * 0.7, 9, dd * 0.7, c, ry); if (r() < 0.6) { rod.push(span([x, h + 12, z], [x, h + 24, z], 0.2), '#777'); red.push([x, h + 24, z]); } }
            land.box(x, 3 + h, z, w * 0.3, 2.5, dd * 0.3, '#8f8b84', ry);
        }
        for (let i = 0; i < (lite ? 60 : 130); i++) {
            const a = r() * 6.28, d = rad * (0.6 + r() * 0.2), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
            if (Math.abs(z) < 24) continue;
            if (r() < 0.5) palm.push(M(x, 3, z, r() * 6, 10 + r() * 5)); else tree.push(M(x, 3, z, r() * 6, 8 + r() * 5), '#5b7c3d');
        }
    };
    shore(410, -60, 118, 44, 230);
    shore(-420, -40, 96, 24, 60);

    // Koli fishing boats.
    const boats: THREE.Object3D[] = [];
    const hull = new Geo();
    {
        const rows: V3[][] = [];
        for (let i = 0; i <= 10; i++) { const t = -1 + i / 5, w = 1.7 * Math.pow(1 - Math.abs(t) ** 2.6, 0.6), k = 0.9 + 1.1 * t * t; rows.push([[-w, k], [-w * 0.75, -0.2], [0, -0.7], [w * 0.75, -0.2], [w, k]].map(([z, y]) => [t * 6, y, z] as V3)); }
        hull.sheet(rows, '#ffffff', 0.12);
        hull.box(-2.4, 0.4, 0, 2.6, 1.9, 2, '#e8e2d2');
        hull.box(1, 0.35, 0, 6, 0.2, 2.6, '#8a5a36');
        hull.cyl(1.5, 0.5, 0, 0.09, 0.05, 6, '#c9b48e', 6);
    }
    const hg = hull.template();
    for (let i = 0; i < 12; i++) {
        const m = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ vertexColors: true, color: ['#2d7fb0', '#d8532f', '#e6b02e', '#2f8f6b'][i % 4], roughness: 0.7, side: THREE.DoubleSide }));
        const z = (i % 2 ? 1 : -1) * (60 + r() * 150);
        m.position.set(-250 + r() * 500, 0.7, z); m.rotation.y = r() * 6; m.scale.setScalar(1.5); m.castShadow = true;
        boats.push(m); detail.add(m);
        lamps.push([m.position.x, 7, z]);
    }

    // Moving traffic.
    const N = lite ? 60 : 110;
    const carGeo = carTemplate(), cars = new THREE.InstancedMesh(carGeo, plain, N);
    const head = lights(Array.from({ length: N }, () => [0, 0, 0] as V3), '#fff2d0', 1.0), tail = lights(Array.from({ length: N }, () => [0, 0, 0] as V3), '#ff3a24', 0.8);
    const state = Array.from({ length: N }, (_, i) => ({ side: i % 2 ? 1 : -1, lane: [-5.6, -1.9, 1.9, 5.6][Math.floor(r() * 4)], x: -LEN + r() * LEN * 2, v: 14 + r() * 9 }));
    state.forEach((_, i) => cars.setColorAt(i, new THREE.Color(['#f4f4f2', '#aeb4b8', '#30353b', '#8c2323', '#e2b21c'][i % 5])));
    cars.frustumCulled = head.frustumCulled = tail.frustumCulled = false;
    const place = () => {
        const H = head.geometry.attributes.position, T = tail.geometry.attributes.position;
        state.forEach((c, i) => {
            const y = deckY(c.x) + 0.08, z = c.side * GAP + c.lane;
            cars.setMatrixAt(i, M(c.x, y, z, c.side > 0 ? 0 : Math.PI));
            H.setXYZ(i, c.x + c.side * 2.6, y + 0.8, z); T.setXYZ(i, c.x - c.side * 2.4, y + 0.9, z);
        });
        cars.instanceMatrix.needsUpdate = H.needsUpdate = T.needsUpdate = true;
    };
    place();

    group.add(con.build(stucco), road.build(plain), cable.build(), towers.build(city), land.build(plain), tree.build());
    group.add(lights(lamps, '#ffbe62', 2.6), lights(red, '#ff3b2a', 1.8, 0.7), lights(up, '#bcd4ff', 2.2));
    detail.add(rod.build(), palm.build(), cars, head, tail);

    return {
        group, detail,
        tick: (dt, t) => {
            for (const c of state) { c.x += c.side * c.v * dt; if (Math.abs(c.x) > LEN) c.x = -c.side * LEN; }
            place();
            boats.forEach((b, i) => { b.position.y = 0.7 + Math.sin(t * 1.1 + i) * 0.25; b.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.04; });
        },
    };
}

