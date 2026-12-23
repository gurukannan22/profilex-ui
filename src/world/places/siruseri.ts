import * as THREE from 'three';
import raw from '../data/siruseri.json';
import { Feature, Geo, Inst, M, Place, UNIT_BOX, UNIT_CYL, V2, V3, distToLine, groundDisc, inside, lights, palmTemplate, personTemplate, polyGeo, rectOf, rng, shrubTemplate, span, surface, treeTemplate, water } from '../kit';
import { carTemplate } from '../vehicles';

/**
 * TCS Siruseri techno park (Carlos Ott / Carlos Ponce de León).
 * Six engineering blocks and the podium sit on their mapped footprints. The
 * central spine follows the published structure: about 400 m long including
 * its tails, portals about 21 m apart, 35 m wide × 55 m high at the middle
 * falling to 12 m × 18 m at the ends, with three pairs of roof wings.
 */

const data = raw as unknown as Feature[];

const PANEL = '#aeb4b9', PANEL_DARK = '#7f878e', SLAB = '#e8eaea', GLASS = '#2a3d48', TUBE = '#eef0ee', SHELL = '#d5d9da';

export function buildSiruseri(lite: boolean): Place {
    const group = new THREE.Group(), detail = new THREE.Group();
    const metal = surface('metal'), plain = surface('plain'), glass = surface('glass');
    const clad = new Geo(), slab = new Geo(), pane = new Geo(), shell = new Geo();
    const tube = new Inst(UNIT_CYL, metal), fin = new Inst(UNIT_BOX, metal);
    const lamps: V3[] = [];

    /* ---------- engineering blocks ---------- */
    const block = (cx: number, cz: number, W: number, D: number, floors: number) => {
        const root = M(cx, 0, cz);
        const at = (x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx) => root.clone().multiply(M(x, y, z, ry, sx, sy, sz));
        const fh = 4.9, H = floors * fh + 1, hx = W / 2 - 5, z0 = 12;
        for (const s of [-1, 1]) {
            /** Floor outline: straight to the atrium, bowed on the garden side, stepping back as it rises. */
            const outline = (i: number, grow: number): V2[] => {
                const reach = D / 2 - 1 - i * 1.15 + grow, x = hx - i * 0.35 + grow;
                const pts: V2[] = [[-x, s * (z0 - grow)]];
                for (let k = 0; k <= 12; k++) { const u = -1 + k / 6; pts.push([u * x, s * (reach - 5.5 * u * u)]); }
                pts.push([x, s * (z0 - grow)]);
                return pts.map(([a, b]) => [cx + a, cz + b]);
            };
            for (let i = 0; i < floors; i++) {
                const y = 0.8 + i * fh;
                pane.prism(outline(i, -2.2), y, y + fh, GLASS);
                slab.prism(outline(i, 0.5), y + fh - 1.05, y + fh - 0.35, SLAB, '#c9cccc');
                // Sun-shade louvres and balustrade along the bowed front.
                const o = outline(i, 0.35).slice(1, -1);
                for (let k = 0; k < o.length - 1; k++) {
                    const [a, b] = [o[k], o[k + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
                    for (const dy of [1.3, 1.9, 2.5]) fin.push(M((a[0] + b[0]) / 2, y + dy, (a[1] + b[1]) / 2, ry, len, 0.12, 0.5), dy === 1.9 ? '#c4c9cb' : '#d9dcdc');
                    tube.push(span([a[0], y, a[1]], [a[0], y + fh, a[1]], 0.13), TUBE);
                }
            }
            // Metal-clad end walls, wider at the foot, scored by horizontal bands.
            for (const e of [-1, 1]) for (let i = 0; i < floors; i++) {
                const y = 0.4 + i * fh, x = cx + e * (hx + 0.9 - i * 0.35);
                const a = z0 - 2.4, b = D / 2 - 5 - i * 1.15;
                clad.box(x, y, cz + (s * (a + b)) / 2, 1.1, fh * 0.62, b - a, PANEL);
                clad.box(x - e * 0.12, y + fh * 0.62, cz + (s * (a + b)) / 2, 1.1, fh * 0.38, b - a - 0.3, PANEL_DARK);
            }
            // Umbrella roof: a leaf-shaped shell that floats above the top floor.
            const rows: V3[][] = [], under: V3[][] = [];
            for (let v = 0; v <= 10; v++) {
                const t = v / 10, z = s * (3 + t * (D / 2 + 3));
                const y = H + 3.4 + 5.2 * Math.sin(Math.PI * (0.3 + 0.62 * t));
                const w = (hx + 9) * (0.8 + 0.24 * Math.sin(Math.PI * (0.12 + t * 0.78)));
                const row: V3[] = [];
                for (let u = -8; u <= 8; u++) { const q = u / 8; row.push([cx + q * w, y - 2.6 * q * q * (0.6 + t * 0.5), cz + z + s * -2.4 * q * q * t]); }
                rows.push(row); under.push(row.map(([a, b, c]) => [a, b - 1.1, c]));
            }
            shell.sheet(rows, SHELL, 0.25);
            // Truss chords and struts under the shell.
            for (let u = 0; u <= 16; u += 2) for (let v = 0; v < 10; v++) {
                tube.push(span(under[v][u], under[v + 1][u], 0.12), TUBE);
                tube.push(span(rows[v][u], under[v + 1][u], 0.07), TUBE);
            }
            for (const v of [0, 5, 10]) for (let u = 0; u < 16; u++) tube.push(span(under[v][u], under[v][u + 1], 0.13), TUBE);
            for (const u of [3, 6, 10, 13]) for (const v of [3, 7]) { const p = under[v][u]; tube.push(span([p[0], H - 1, p[2]], p, 0.24), TUBE); tube.push(span([p[0], H - 1, p[2]], under[v + 1][u], 0.14), TUBE); }
        }
        // Atrium: bridges, glazed leaf roof, and the two lift cores.
        for (let i = 1; i < floors; i++) for (const x of [-hx * 0.5, 0, hx * 0.5]) slab.add(UNIT_BOX, SLAB, at(x, i * fh, 0, 0, 5, 0.5, z0 * 2));
        const leaf: V3[][] = [];
        for (let u = 0; u <= 12; u++) { const q = -1 + u / 6, w = 7 * (1 - q * q) + 0.6; leaf.push([-1, -0.5, 0, 0.5, 1].map((e) => [cx + q * (hx + 4), H + 6 + 3 * (1 - q * q) - 1.8 * e * e, cz + e * w] as V3)); }
        const lf = new Geo(); lf.sheet(leaf, '#5f9c97', 0.1);
        pane.add(lf.template(), '#ffffff');
        for (const e of [-1, 1]) {
            const x = cx + e * (hx + 1.5);
            clad.cyl(x, 0, cz, 7.2, 6.2, H + 3, '#9aa2a8', 28);
            for (let i = 1; i <= floors; i++) clad.cyl(x, i * fh, cz, 7.05, 7.05, 0.35, '#d7dbdc', 28);
            slab.cyl(x, H + 3, cz, 7.4, 6.8, 0.6, SLAB, 28);
            // Crest of paired blades on each core.
            for (const f of [-1, 1]) {
                const rowsC: V3[][] = [];
                for (let v = 0; v <= 8; v++) { const t = v / 8; rowsC.push([-1, -0.5, 0, 0.5, 1].map((q) => [x + e * (t * 7 - 3) + q * q * 1.2 * e, H + 1 + 13 * Math.sin(t * 1.75), cz + f * (0.5 + 2.6 * Math.sin(t * Math.PI)) + q * 2.3 * (1 - t * 0.85)] as V3)); }
                shell.sheet(rowsC, '#e6e9e9', 0.15);
            }
        }
    };
    for (const f of data.filter((q) => /^EB\d$/.test(q.n ?? ''))) {
        const xs = f.p.map((p) => p[0]), zs = f.p.map((p) => p[1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
        block((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, f.n === 'EB5' || f.n === 'EB2' ? 7 : 6);
    }

    /* ---------- central spine ---------- */
    const CX = 3, CZ = 8, HALF = 168, BAYS = 16;
    const size = (n: number) => { const c = Math.sqrt(Math.max(0, 1 - (n * 0.95) ** 2)); const k = (c - 0.31) / 0.69; return { w: 12 + 23 * k, h: 18 + 37 * k }; };
    /** Gothic portal leg: from its foot, over the axis, out to the wing tip. */
    const leg = (s: number, t: number, w: number, h: number): [number, number] => {
        const x = s * (w / 2) * (1 - 1.62 * Math.pow(t, 1.9));
        return [x, h * (1 - Math.pow(1 - t, 1.55))];
    };
    for (let i = 0; i <= BAYS; i++) {
        const n = -1 + (2 * i) / BAYS, { w, h } = size(n), z = CZ + n * HALF;
        for (const s of [-1, 1]) {
            let po: V3[] = [], pi: V3[] = [];
            for (let k = 0; k <= 14; k++) {
                const [x, y] = leg(s, k / 14, w, h), g = 1.5 * (1 - (k / 14) * 0.6);
                po.push([CX + x + s * g, y, z - 0.9]); pi.push([CX + x - s * g * 0.4, y - 0.2, z + 0.9]);
            }
            po = po.map((p) => [p[0], Math.max(0, p[1]), p[2]]); pi = pi.map((p) => [p[0], Math.max(0, p[1]), p[2]]);
            for (let k = 0; k < 14; k++) {
                tube.push(span(po[k], po[k + 1], 0.34), TUBE);
                tube.push(span([po[k][0], po[k][1], z + 0.9], [po[k + 1][0], po[k + 1][1], z + 0.9], 0.34), TUBE);
                tube.push(span([pi[k][0], pi[k][1], z], [pi[k + 1][0], pi[k + 1][1], z], 0.3), TUBE);
                tube.push(span(po[k], [pi[k + 1][0], pi[k + 1][1], z], 0.13), TUBE);
                tube.push(span([po[k + 1][0], po[k + 1][1], z + 0.9], [pi[k][0], pi[k][1], z], 0.13), TUBE);
            }
        }
    }
    // Longitudinal lattice between portals, along both haunches.
    for (let i = 0; i < BAYS; i++) {
        const na = -1 + (2 * i) / BAYS, nb = -1 + (2 * (i + 1)) / BAYS, a = size(na), b = size(nb), za = CZ + na * HALF, zb = CZ + nb * HALF;
        for (const s of [-1, 1]) for (const t of [0.4, 0.55, 0.72]) {
            const [xa, ya] = leg(s, t, a.w, a.h), [xb, yb] = leg(s, t, b.w, b.h), zm = (za + zb) / 2;
            const [xc, yc] = leg(s, t + 0.12, (a.w + b.w) / 2, (a.h + b.h) / 2);
            tube.push(span([CX + xa, ya, za], [CX + xb, yb, zb], 0.2), TUBE);
            tube.push(span([CX + xa, ya, za], [CX + xc, yc, zm], 0.14), TUBE);
            tube.push(span([CX + xc, yc, zm], [CX + xb, yb, zb], 0.14), TUBE);
        }
    }
    // Three pairs of roof wings running the full length.
    const wings: [number, number, number, number, number][] = [[0.05, 0.74, 0.36, 1.04, 0.05], [0.1, 0.62, 0.68, 0.87, 0.06], [0.14, 0.5, 0.95, 0.64, 0.07]];
    const NZ = 64;
    for (const s of [-1, 1]) for (const [xi, yi, xo, yo, camber] of wings) {
        const rows: V3[][] = [];
        for (let j = 0; j <= NZ; j++) {
            const n = -1.03 + (2.06 * j) / NZ, { w, h } = size(Math.max(-1, Math.min(1, n)));
            const row: V3[] = [];
            for (let k = 0; k <= 6; k++) { const t = k / 6; row.push([CX + s * w * (xi + (xo - xi) * t), h * (yi + (yo - yi) * t + camber * Math.sin(Math.PI * t)), CZ + n * HALF]); }
            rows.push(row);
        }
        shell.sheet(rows, '#dfe3e3', 0.2);
        for (let j = 0; j <= NZ; j += 2) for (let k = 0; k < 6; k++) {
            const d = (p: V3): V3 => [p[0], p[1] - 0.9, p[2]];
            tube.push(span(d(rows[j][k]), d(rows[j][k + 1]), 0.12), TUBE);
            if (j < NZ) tube.push(span(d(rows[j][k]), d(rows[j + 2][k + 1]), 0.06), TUBE);
        }
        for (let j = 0; j < NZ; j++) tube.push(span(rows[j][6], rows[j + 1][6], 0.22), TUBE);
    }
    // Tails: open space-frame cones cantilevered 35 m past the last portals.
    for (const e of [-1, 1]) {
        const { w, h } = size(1), zb = CZ + e * HALF, tip: V3 = [CX, 11, zb + e * 35];
        const ring: V3[] = [[-0.45, 0.62], [-0.3, 0.92], [0, 1.02], [0.3, 0.92], [0.45, 0.62], [0, 0.5]].map(([x, y]) => [CX + x * w, y * h, zb] as V3);
        const lerp = (a: V3, t: number): V3 => [a[0] + (tip[0] - a[0]) * t, a[1] + (tip[1] - a[1]) * t + Math.sin(t * Math.PI) * 1.2, a[2] + (tip[2] - a[2]) * t];
        for (let k = 0; k < 6; k++) for (let q = 0; q < 8; q++) {
            tube.push(span(lerp(ring[k], q / 8), lerp(ring[k], (q + 1) / 8), 0.2), TUBE);
            tube.push(span(lerp(ring[k], q / 8), lerp(ring[(k + 1) % 6], (q + 1) / 8), 0.09), TUBE);
            tube.push(span(lerp(ring[k], q / 8), lerp(ring[(k + 1) % 6], q / 8), 0.09), TUBE);
        }
    }

    /* ---------- podium and other buildings ---------- */
    const banded = (p: V2[], floors: number, base = PANEL, y0 = 0) => {
        const cx = p.reduce((a, q) => a + q[0], 0) / p.length, cz = p.reduce((a, q) => a + q[1], 0) / p.length;
        const scale = (k: number) => p.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k] as V2);
        for (let i = 0; i < floors; i++) {
            const y = y0 + i * 4.4;
            pane.prism(scale(0.955), y, y + 4.25, GLASS);
            slab.prism(scale(1), y + 3.2, y + 4.4, base, '#cfd2d1');
            for (let k = 0; k < p.length - 1; k++) {
                const [a, b] = [p[k], p[k + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
                for (let s = 0; s < len; s += 5.5) tube.push(span([a[0] + ((b[0] - a[0]) * s) / len, y, a[1] + ((b[1] - a[1]) * s) / len], [a[0] + ((b[0] - a[0]) * s) / len, y + 4, a[1] + ((b[1] - a[1]) * s) / len], 0.2), SLAB);
            }
        }
    };
    const near = (f: Feature) => f.p.some(([x, z]) => Math.hypot(x, z) < 292);
    const clip = (p: V2[]) => p.map(([x, z]) => { const d = Math.hypot(x, z), k = d > 296 ? 296 / d : 1; return [x * k, z * k] as V2; });
    for (const f of data) {
        if (f.k !== 'b' || /^EB\d$/.test(f.n ?? '') || f.roof || !near(f)) continue;
        const podium = f.id >= 1105742939 && f.id <= 1105742944;
        banded(clip(f.p), f.n === 'Gate 4' ? 1 : f.l ?? (podium ? 3 : f.n === 'ILP' ? 4 : 3), podium ? '#d9dcda' : ['#c9cdce', '#d8d2c4', '#bfc7cb'][f.id % 3]);
    }

    /* ---------- landscape ---------- */
    for (const f of data) if (f.k === 'w' && near(f)) group.add(water(polyGeo(clip(f.p), 0.35), '#2f6f7c', 0.35));
    // Water court down the middle of the spine.
    group.add(water(polyGeo([[-3, -110], [9, -110], [10, 126], [-4, 126]], 0.4), '#2f7f86', 0.4));
    const r = rng(12);
    const solids = data.filter((f) => f.k === 'b' || f.k === 'w').map((f) => f.p), ways = data.filter((f) => f.k === 'h').map((f) => f.p);
    const boxes = solids.map((p) => { const q = rectOf(p); return { p, x: q.x, z: q.z, r: Math.hypot(q.long, q.short) / 2 + 6 }; });
    const free = (pt: V2, gap: number) => !boxes.some((b) => Math.hypot(pt[0] - b.x, pt[1] - b.z) < b.r && (inside(pt, b.p) || distToLine(pt, b.p) < gap)) && !ways.some((p) => distToLine(pt, p) < gap + 2);
    const tree = new Inst(treeTemplate(8, !lite), surface('leaf')), palm = new Inst(palmTemplate(!lite), surface('leaf')), shrub = new Inst(shrubTemplate(!lite), surface('leaf'), false);
    for (let i = 0, n = 0; i < 9000 && n < (lite ? 380 : 780); i++) {
        const a = r() * 6.283, d = Math.sqrt(r()) * 288, pt: V2 = [Math.cos(a) * d, Math.sin(a) * d];
        const court = Math.abs(pt[0] - 3) < 150 && pt[1] > -190 && pt[1] < 210;
        if (!free(pt, 3)) continue;
        if (court && r() < 0.35) { shrub.push(M(pt[0], 0, pt[1], r() * 6, 1.5 + r() * 1.6), '#cddcae'); continue; }
        n++;
        if (r() < 0.3) palm.push(M(pt[0], 0, pt[1], r() * 6, 9 + r() * 5));
        else tree.push(M(pt[0], 0, pt[1], r() * 6, (court ? 5 : 7) + r() * 5), ['#e3ecc9', '#cddcae', '#b6cd9b'][n % 3]);
    }
    for (let z = -120; z < 135; z += 11) for (const x of [-9, 15]) palm.push(M(x, 0, z, z, 9 + r() * 2));
    const car = new Inst(carTemplate(), surface('figure')), person = new Inst(personTemplate(), surface('figure'));
    for (const f of data.filter((q) => q.k === 'h' && !['footway', 'path', 'steps', 'pedestrian'].includes(q.h ?? ''))) for (let i = 0; i < f.p.length - 1; i++) {
        const [a, b] = [f.p[i], f.p[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (let s = 5; s < len; s += 24 + r() * 50) {
            const t = s / len, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
            if (Math.hypot(x, z) > 285) continue;
            car.push(M(x, 0, z, ry).multiply(M(0, 0, 1.7)), ['#f4f4f2', '#aeb4b8', '#30353b', '#8c2323', '#2b4a7c'][Math.floor(r() * 5)]);
            if (r() < 0.6) { const p = new THREE.Vector3(0, 7.5, -5).applyMatrix4(M(x, 0, z, ry)); tube.push(span([p.x, 0, p.z], [p.x, p.y, p.z], 0.1), '#9aa2a8'); lamps.push([p.x, p.y, p.z]); }
        }
    }
    for (let i = 0; i < 240; i++) person.push(M(-12 + r() * 32, 0, -170 + r() * 350, r() * 6, 1.7), ['#f2efe6', '#3c5a99', '#c8303c', '#2f7f83', '#e9b52f'][i % 5]);

    group.add(groundDisc(300, lite ? 1024 : 2048, '#8f9a5b', (c, line) => {
        for (const f of data) if (f.k === 'h') {
            const foot = ['footway', 'path', 'steps', 'pedestrian'].includes(f.h ?? '');
            line(f.p); c.strokeStyle = foot ? '#cfc7b5' : '#cfcabd'; c.lineWidth = foot ? 3 : 10; c.stroke();
        }
        for (const f of data) if (f.k === 'h' && !['footway', 'path', 'steps', 'pedestrian'].includes(f.h ?? '')) { line(f.p); c.strokeStyle = '#5b5d60'; c.lineWidth = 8; c.stroke(); line(f.p); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.3; c.setLineDash([3, 5]); c.stroke(); c.setLineDash([]); }
        c.fillStyle = '#b9b7ab'; c.fillRect(-16, -190, 38, 396);
        for (const f of data) if (f.k === 'b' && !f.roof) { line(f.p, true); c.fillStyle = '#a9a89c'; c.fill(); c.strokeStyle = 'rgba(30,40,20,.22)'; c.lineWidth = 6; c.stroke(); }
    }, lamps.map(([x, , z]) => [x, z])));

    group.add(clad.build(metal), slab.build(plain), pane.build(glass), shell.build(surface('roofing', { roughness: 0.5, metalness: 0.35 })), tree.build());
    detail.add(tube.build(), fin.build(), palm.build(), shrub.build(), car.build(), person.build());
    group.add(lights(lamps, '#ffe0a8', 1.1));
    return { group, detail };
}
