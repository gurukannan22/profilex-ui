import * as THREE from 'three';
import raw from '../data/temple.json';
import { Feature, Geo, Inst, M, Place, V2, V3, distToLine, groundDisc, inside, lights, palmTemplate, personTemplate, polyGeo, rectOf, rng, surface, treeTemplate, water } from '../kit';
import { Lamps } from '../lamps';
import { STOPS } from '../stops';
import { carTemplate } from '../vehicles';

/**
 * Arunachaleswarar Temple, Tiruvannamalai.
 * Plan: OpenStreetMap footprints. Tower heights: Raja 217 ft (11 tiers),
 * Ammani Amman 171 ft, Pey 160 ft, Thirumanjana 157 ft (9 tiers each).
 */

const data = raw as unknown as Feature[];
const by = (id: number) => data.find((f) => f.id === id)!;

const LIME = '#efe6d3', LIME_SHADE = '#d3c6ad', DARK = '#2a221c', GRANITE = '#a89a88', GOLD = '#d9a83c';

/* Sculpted parts, each 1 unit tall. */
function figure() {
    const g = new Geo();
    g.taper(0, 0, 0, 0.34, 0.2, 0.26, 0.18, 0.07, LIME_SHADE);
    g.taper(0, 0.07, 0, 0.2, 0.15, 0.27, 0.18, 0.36, LIME);
    g.taper(0, 0.42, 0, 0.19, 0.14, 0.31, 0.17, 0.26, LIME);
    g.add(new THREE.SphereGeometry(0.085, 7, 5), LIME, M(0, 0.76, 0.02));
    g.add(new THREE.ConeGeometry(0.09, 0.2, 7), LIME_SHADE, M(0, 0.9, 0));
    for (const s of [-1, 1]) {
        g.box(s * 0.2, 0.42, 0.03, 0.075, 0.26, 0.09, LIME);
        g.box(s * 0.25, 0.6, 0.05, 0.07, 0.24, 0.08, LIME_SHADE);
    }
    return g.template();
}

function pilaster() {
    const g = new Geo();
    g.box(0, 0, 0, 0.17, 0.08, 0.17, LIME_SHADE);
    g.box(0, 0.08, 0, 0.1, 0.68, 0.12, LIME);
    g.taper(0, 0.76, 0, 0.1, 0.12, 0.22, 0.2, 0.09, LIME_SHADE);
    g.box(0, 0.85, 0, 0.26, 0.15, 0.2, LIME);
    return g.template();
}

/** Square domed corner shrine. */
function kuta() {
    const g = new Geo();
    g.box(0, 0, 0, 0.62, 0.34, 0.62, LIME);
    g.box(0, 0.03, 0.31, 0.2, 0.26, 0.04, DARK);
    g.taper(0, 0.34, 0, 0.62, 0.62, 0.8, 0.8, 0.07, LIME_SHADE);
    const dome = new THREE.SphereGeometry(0.36, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    g.add(dome, LIME, M(0, 0.41, 0, 0, 1, 1.05, 1));
    g.add(new THREE.ConeGeometry(0.06, 0.22, 6), LIME_SHADE, M(0, 0.88, 0));
    return g.template();
}

/** Oblong wagon-roofed shrine. */
function sala() {
    const g = new Geo();
    g.box(0, 0, 0, 1.3, 0.36, 0.55, LIME);
    g.box(0, 0.03, 0.28, 0.28, 0.3, 0.05, DARK);
    g.taper(0, 0.36, 0, 1.3, 0.55, 1.45, 0.75, 0.07, LIME_SHADE);
    g.add(new THREE.CylinderGeometry(0.33, 0.33, 1.32, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2 + Math.PI / 2), LIME, M(0, 0.43, 0));
    for (const s of [-1, 1]) g.add(new THREE.TorusGeometry(0.3, 0.07, 5, 10), LIME_SHADE, M(s * 0.67, 0.5, 0, Math.PI / 2));
    g.add(new THREE.TorusGeometry(0.17, 0.05, 5, 10), LIME_SHADE, M(0, 0.55, 0.32));
    for (const x of [-0.4, 0, 0.4]) g.add(new THREE.ConeGeometry(0.05, 0.2, 6), LIME_SHADE, M(x, 0.84, 0));
    return g.template();
}

/** Kalasam: the metal pot finial. */
function kalasam() {
    const g = new Geo();
    const prof: [number, number][] = [[0.1, 0], [0.2, 0.06], [0.08, 0.14], [0.26, 0.3], [0.22, 0.44], [0.07, 0.52], [0.12, 0.6], [0.04, 0.68], [0, 1]];
    g.add(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 10), GOLD);
    return g.template();
}

function pillar() {
    const g = new Geo();
    g.box(0, 0, 0, 0.8, 0.14, 0.8, '#c9bda9');
    g.box(0, 0.14, 0, 0.55, 0.2, 0.55, '#ffffff');
    g.add(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 8), '#efe6d8', M(0, 0.49, 0));
    g.box(0, 0.64, 0, 0.52, 0.16, 0.52, '#ffffff');
    g.taper(0, 0.8, 0, 0.5, 0.5, 1.25, 0.6, 0.2, '#d8ccba');
    return g.template();
}

type Kit = { fig: Inst; pil: Inst; kut: Inst; sal: Inst; kal: Inst; body: Geo; stone: Geo; lamps: Lamps; gap: number };

type GopuramOpts = { x: number; z: number; ry: number; w: number; d: number; H: number; tiers: number; tint?: string };

/** Gateway tower: granite storeys, then tapering stucco tiers and a wagon roof. */
function gopuram(k: Kit, o: GopuramOpts) {
    const root = M(o.x, 0, o.z, o.ry);
    const at = (x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx) => root.clone().multiply(M(x, y, z, ry, sx, sy, sz));
    const S = (y: number, w0: number, d0: number, w1: number, d1: number, h: number, c: string, t: Geo = k.body) => {
        const g = new Geo();
        g.taper(0, 0, 0, w0, d0, w1, d1, h, '#ffffff');
        t.add(g.template(), c, at(0, y, 0));
    };
    const box = (t: Geo, x: number, y: number, z: number, w: number, h: number, d: number, c: string) => t.add(BOX, c, at(x, y, z, 0, w, h, d));
    const tint = o.tint ?? '#ffffff';
    const { w, d, H } = o;
    const baseH = H * 0.17;
    const doorW = w * 0.2, doorH = baseH * 0.86;

    // Granite base in two halves, with the passage open between them.
    const half = (w - doorW) / 2;
    for (const s of [-1, 1]) {
        const cx = s * (doorW / 2 + half / 2);
        box(k.stone, cx, 0, 0, half, baseH * 0.08, d, GRANITE);
        box(k.stone, cx, baseH * 0.08, 0, half - 0.5, baseH * 0.07, d - 0.7, '#b7a995');
        box(k.stone, cx, baseH * 0.15, 0, half - 0.1, baseH * 0.05, d - 0.2, GRANITE);
        box(k.stone, cx, baseH * 0.2, 0, half - 0.9, baseH * 0.7, d - 1.3, '#b0a28f');
        box(k.stone, cx, baseH * 0.52, 0, half - 0.2, baseH * 0.05, d - 0.3, '#bfb19c');
        for (const f of [-1, 1]) {
            const n = Math.max(3, Math.round(half / 1.9));
            for (let i = 0; i < n; i++) for (const lv of [0, 1]) {
                const px = cx - half / 2 + 0.7 + (i / (n - 1)) * (half - 1.4);
                k.pil.push(at(px, baseH * (lv ? 0.57 : 0.2), f * (d / 2 - 0.55), 0, baseH * 0.33), '#b3a48f');
                if (i < n - 1 && i % 2 === lv) k.fig.push(at(px + half / n / 2, baseH * (lv ? 0.58 : 0.21), f * (d / 2 - 0.5), f > 0 ? 0 : Math.PI, baseH * 0.26), '#a99a86');
            }
        }
        const nd = Math.max(3, Math.round(d / 2.2));
        for (let i = 0; i < nd; i++) for (const lv of [0, 1])
            k.pil.push(at(s * (w / 2 - 0.5), baseH * (lv ? 0.57 : 0.2), -d / 2 + 1 + (i / (nd - 1)) * (d - 2), Math.PI / 2, baseH * 0.33), '#b3a48f');
    }
    box(k.stone, 0, doorH, 0, doorW + 0.6, baseH - doorH, d - 0.8, '#a49684');
    box(k.body, 0, 0.02, 0, doorW * 0.98, 0.1, d + 3, '#8f8576');
    // Door jambs, and the dark of the passage.
    for (const f of [-1, 1]) for (const s of [-1, 1]) box(k.stone, s * doorW * 0.46, 0, f * d * 0.44, doorW * 0.1, doorH, 0.7, '#8d7f6e');
    S(baseH * 0.9, w - 0.8, d - 0.8, w + 0.7, d + 0.7, baseH * 0.05, '#c9bba4', k.stone);
    S(baseH * 0.95, w + 0.7, d + 0.7, w - 0.6, d - 0.6, baseH * 0.05, '#ded1ba');

    // Stucco tiers.
    const topH = H * 0.125;
    const run = H - baseH - topH;
    const ratio = 0.945;
    const first = (run * (1 - ratio)) / (1 - ratio ** o.tiers);
    let y = baseH;
    for (let i = 0; i < o.tiers; i++) {
        const h = first * ratio ** i;
        const t0 = (y - baseH) / run, t1 = (y + h - baseH) / run;
        // Slightly concave profile, as on the real towers.
        const prof = (t: number, a: number, b: number) => a + (b - a) * (t * 1.18 - t * t * 0.18);
        const W = prof(t0, w * 0.93, w * 0.5), D = prof(t0, d * 0.88, d * 0.34);
        const W1 = prof(t1, w * 0.93, w * 0.5), D1 = prof(t1, d * 0.88, d * 0.34);
        const inset = 0.1 * h + 0.35;

        S(y, W, D, W, D, h * 0.07, LIME_SHADE);
        S(y + h * 0.07, W - inset * 1.7, D - inset * 1.7, W1 - inset * 1.4, D1 - inset * 1.4, h * 0.93, '#ddd0b8');
        S(y + h * 0.6, W - inset * 1.3, D - inset * 1.3, W - 0.1, D - 0.1, h * 0.06, LIME);
        S(y + h * 0.66, W - 0.1, D - 0.1, W - inset, D - inset, h * 0.05, LIME_SHADE);

        // Festival bulbs run round the cornice of every tier, lit from the bottom up.
        const bulb = i % 3 === 1 ? ['#ff4f8e', '#46b4ff', '#5fe08a', '#ff7a3c'][((i - 1) / 3) % 4] : '#ffb84a', lit = 0.04 + 0.5 * (y / H);
        const post = (sx: number, sz: number, yy: number, w2: number, d2: number) => new THREE.Vector3((sx * w2) / 2, yy, (sz * d2) / 2).applyMatrix4(root).toArray() as V3;
        const ringOf = (sx: number, sz: number) => post(sx, sz, y + h * 0.68, W + 0.5, D + 0.5);
        for (const [p0, p1] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) k.lamps.row(ringOf(p0[0], p0[1]), ringOf(p1[0], p1[1]), k.gap, bulb, 1.9, lit);
        for (const e of [-1, 1]) for (const f of [-1, 1]) k.lamps.row(post(e, f, y, W + 0.4, D + 0.4), post(e, f, y + h, W1 + 0.4, D1 + 0.4), k.gap, '#fff0c4', 1.5, lit);

        // Central opening on each long face, flanked by door guardians.
        const bay = W * 0.17;
        for (const f of [-1, 1]) {
            const fz = f * (D / 2);
            const turn = f > 0 ? 0 : Math.PI;
            box(k.body, 0, y + h * 0.07, fz - f * h * 0.12, bay, h * 0.74, h * 0.3, LIME);
            box(k.body, 0, y + h * 0.09, fz + f * h * 0.035, bay * 0.46, h * 0.55, h * 0.03, DARK);
            for (const s of [-1, 1]) k.fig.push(at(s * bay * 0.4, y + h * 0.07, fz + f * h * 0.1, turn, h * 0.62), tint);
            k.sal.push(at(0, y + h * 0.7, fz - f * h * 0.08, turn, bay / 1.3, h * 0.62, h * 0.9), tint);
        }

        for (let face = 0; face < 4; face++) {
            const longSide = face % 2 === 0;
            const L = longSide ? W : D, off = (longSide ? D : W) / 2;
            const ry = (face * Math.PI) / 2;
            const F = (u: number, yy: number, out: number, sx: number, sy = sx, sz = sx) => {
                const c = Math.cos(ry), s = Math.sin(ry), r = off + out;
                return at(u * c + r * s, yy, -u * s + r * c, ry, sx, sy, sz);
            };
            const step = Math.max(0.95, h * 0.3);
            const n = Math.max(2, Math.round((L - 1) / step));
            for (let j = 0; j <= n; j++) {
                const u = -L / 2 + 0.45 + (j / n) * (L - 0.9);
                if (longSide && Math.abs(u) < bay * 0.6) continue;
                if (j % 2 === 0) k.pil.push(F(u, y + h * 0.07, -inset * 0.62, h * 0.56), tint);
                else k.fig.push(F(u, y + h * 0.07, -inset * 0.25, h * (0.46 + 0.05 * ((i + j) % 3))), tint);
            }
            // Row of miniature shrines standing on the cornice.
            const pitch = h * 0.72;
            const m = Math.max(2, Math.round((L - h * 0.5) / pitch));
            for (let j = 0; j <= m; j++) {
                const u = -L / 2 + h * 0.24 + (j / m) * (L - h * 0.48);
                if (longSide && Math.abs(u) < bay * 0.62) continue;
                if (j === m && !longSide) continue;
                if (j === 0 || j === m) { if (longSide) k.kut.push(F(u, y + h * 0.7, -h * 0.24, h * 0.56), tint); }
                else if (j % 2) k.sal.push(F(u, y + h * 0.7, -h * 0.2, h * 0.44, h * 0.54, h * 0.5), tint);
                else k.fig.push(F(u, y + h * 0.7, -h * 0.1, h * 0.5), tint);
            }
        }
        y += h;
    }

    // Wagon roof with horseshoe gables and a row of kalasams.
    const W = w * 0.47, D = d * 0.33, r = D / 2;
    S(y, W, D, W, D, topH * 0.12, LIME_SHADE);
    S(y + topH * 0.12, W * 0.93, D * 0.84, W * 0.93, D * 0.84, topH * 0.2, LIME);
    S(y + topH * 0.32, W * 0.93, D * 0.84, W, D * 1.06, topH * 0.06, LIME_SHADE);
    const rise = topH * 0.4, ry0 = y + topH * 0.38, rows: V3[][] = [];
    for (let a = 0; a <= 14; a++) {
        const t = (a / 14) * Math.PI;
        const bulge = 1 + 0.1 * Math.sin(t * 2) * (t < Math.PI / 2 ? 1 : -1);
        rows.push([-W / 2, -W / 4, 0, W / 4, W / 2].map((x) => [x, ry0 + Math.sin(t) * rise, -Math.cos(t) * r * 1.02 * bulge] as V3));
    }
    const roof = new Geo(root);
    roof.sheet(rows, LIME, 0.1);
    k.body.add(roof.template(), '#ffffff');
    for (const s of [-1, 1]) {
        const disc = new THREE.CylinderGeometry(r, r, 0.25, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
        k.body.add(disc, LIME_SHADE, at(s * W * 0.5, ry0, 0, 0, 1, rise / r, 1));
        k.body.add(new THREE.TorusGeometry(r * 0.96, r * 0.13, 6, 16, Math.PI), LIME, at(s * W * 0.51, ry0, 0, Math.PI / 2, 1, rise / r, 1));
        k.fig.push(at(s * W * 0.53, ry0, 0, (s * Math.PI) / 2, rise * 0.8), tint);
    }
    const eave = (e: number, f: number) => new THREE.Vector3((e * W) / 2, ry0 + (f ? 0 : rise + 0.3), f * r * 1.1).applyMatrix4(root).toArray() as V3;
    for (const f of [-1, 0, 1]) k.lamps.row(eave(-1, f), eave(1, f), k.gap * 0.8, '#ffd27a', 1.3, 0.04 + 0.5 * (ry0 / H));
    const nk = o.tiers >= 9 ? o.tiers + (o.tiers % 2 ? 0 : 1) : 5;
    for (let i = 0; i < nk; i++) k.kal.push(at(-W * 0.44 + (i / (nk - 1)) * W * 0.88, ry0 + rise, 0, 0, topH * 0.24));
}

const BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

export function buildTemple(lite: boolean): Place {
    const group = new THREE.Group(), detail = new THREE.Group();
    const stucco = surface('stucco'), stone = surface('stone'), plain = surface('plain');
    const k: Kit = {
        fig: new Inst(figure(), stucco), pil: new Inst(pilaster(), stucco), kut: new Inst(kuta(), stucco), sal: new Inst(sala(), stucco),
        kal: new Inst(kalasam(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.3 })),
        body: new Geo(), stone: new Geo(), lamps: new Lamps(), gap: lite ? 2.8 : 1.7,
    };

    // The four great gateways, on their mapped footprints.
    const gate = (id: number, H: number, tiers: number) => {
        const r = rectOf(by(id).p);
        gopuram(k, { x: r.x, z: r.z, ry: r.ry, w: r.long, d: r.short, H, tiers });
    };
    gate(1553492433, 66, 11);
    gate(1553492438, 52.1, 9);
    gate(1553492440, 48.8, 9);
    gate(1553492409, 47.9, 9);
    // Inner towers: Vallala Maharaja, Kili and the two "kattai" towers.
    const inner: [number, number, number][] = [[1553494405, 21.3, 5], [1553494406, 21.3, 5], [1553494407, 24.7, 5], [1553494404, 21.3, 5], [1553494408, 13.7, 3]];
    for (const [id, H, t] of inner) gate(id, H, t);

    // Enclosure walls.
    const wall = (p: V2[], h: number, t: number, cap: string, color: string) => {
        for (let i = 0; i < p.length - 1; i++) {
            const [ax, az] = p[i], [bx, bz] = p[i + 1];
            const len = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax);
            if (len < 2) continue;
            const mx = (ax + bx) / 2, mz = (az + bz) / 2;
            k.lamps.row([ax, h + 1.3, az], [bx, h + 1.3, bz], k.gap * 1.6, '#ff9a34', 2.2, 0.6 + 0.12 * (i / p.length));
            k.stone.box(mx, 0, mz, len, h, t, color, ry);
            k.stone.taper(mx, h, mz, len, t + 0.7, len, 0.3, 0.8, cap, ry);
            const n = Math.floor(len / 14);
            for (let j = 0; j <= n; j++) k.kut.push(M(ax + ((bx - ax) * j) / (n || 1), h + 0.5, az + ((bz - az) * j) / (n || 1), ry, 1.8), '#d8cbb5');
        }
    };
    for (const id of [91456691, 91456721]) { const f = by(id); if (f) wall(f.p, id === 91456691 ? 8 : 6.5, 1.6, '#d8c7a8', '#b9a78f'); }
    for (const f of data.filter((q) => q.k === 'b' && [1553494382, 1553494384, 1553494385, 1553494386, 1553494387].includes(q.id))) {
        k.stone.prism(f.p, 0, 8, '#b9a78f', '#d8c7a8');
    }

    // Thousand-pillar hall: a real grid of 1,000 columns (40 × 25).
    const pil = new Inst(pillar(), stone);
    {
        const r = rectOf(by(1553494403).p), root = M(r.x, 0, r.z, r.ry);
        const put = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) => k.stone.add(BOX, c, root.clone().multiply(M(x, y, z, 0, w, h, d)));
        put(0, 0, 0, r.long, 1.4, r.short, '#a39481');
        put(0, 1.4, 0, r.long - 1.4, 0.4, r.short - 1.4, '#b8a994');
        for (let i = 0; i < 40; i++) for (let j = 0; j < 25; j++)
            pil.push(root.clone().multiply(M(-r.long / 2 + 2 + (i / 39) * (r.long - 4), 1.8, -r.short / 2 + 2 + (j / 24) * (r.short - 4), 0, 0.9, 5, 0.9)), '#c4b6a2');
        put(0, 6.8, 0, r.long, 0.7, r.short, '#c5b59c');
        put(0, 7.5, 0, r.long - 1.2, 0.6, r.short - 1.2, '#b8795a');
    }

    // Main shrine: stepped roofs around the two sanctum vimanas.
    {
        const p = by(91456713).p, r = rectOf(p), root = M(r.x, 0, r.z, r.ry);
        const put = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, t = k.stone) => t.add(BOX, c, root.clone().multiply(M(x, y, z, 0, w, h, d)));
        k.stone.prism(p, 0, 7, '#b5a48c', '#b77a5c');
        put(-4, 7, 0, r.long * 0.8, 1.6, r.short * 0.72, '#c9b797');
        put(-4, 8.6, 0, r.long * 0.78, 0.3, r.short * 0.68, '#a9684d');
        const sx = Math.abs(r.ry) > 1.6 ? -1 : 1;
        for (const [u, v, s] of [[-24, 0, 1], [-14, 13, 0.75]] as const) {
            const R = root.clone().multiply(M(u * sx, 8.9, v, 0, s));
            const V = (y: number, w0: number, w1: number, h: number, c: string) => { const g = new Geo(); g.taper(0, 0, 0, w0, w0, w1, w1, h, '#fff'); k.body.add(g.template(), c, R.clone().multiply(M(0, y, 0))); };
            V(0, 9, 9, 3, '#e6d2a2'); V(3, 10, 8, 0.6, '#c99a3a'); V(3.6, 7.4, 7.4, 2.2, '#e8d6ab'); V(5.8, 8.4, 6.4, 0.5, '#c99a3a'); V(6.3, 5.6, 5.6, 1.7, '#e6d2a2');
            for (let q = 0; q < 4; q++) for (const e of [-1, 1]) k.kut.push(R.clone().multiply(M(0, 3.4, 0, (q * Math.PI) / 2)).multiply(M(e * 3.6, 0, 3.6, 0, 2)), '#f3dca6');
            k.body.add(new THREE.SphereGeometry(3.3, 20, 10, 0, 7, 0, Math.PI / 2), '#d6a63c', R.clone().multiply(M(0, 8, 0, 0, 1, 1.05, 1)));
            k.kal.push(R.clone().multiply(M(0, 11.4, 0, 0, 2.4)));
        }
    }

    // Remaining halls and shrines: pillared mandapams under flat roofs.
    const done = new Set([91456713, 1553494403, 1553494382, 1553494384, 1553494385, 1553494386, 1553494387, 1553492433, 1553492438, 1553492440, 1553492409, ...inner.map((q) => q[0])]);
    const r = rng(41);
    for (const f of data) {
        if (f.k !== 'b' || done.has(f.id)) continue;
        const q = rectOf(f.p), root = M(q.x, 0, q.z, q.ry);
        const within = f.id >= 1553494372 && f.id <= 1553494402 || f.id === 1553617050 || (f.id >= 1420017049 && f.id <= 1420017050);
        if (!within) { k.body.prism(f.p, 0, 5 + r() * 5, ['#d9c7a6', '#c9d2cf', '#dcb79a'][f.id % 3], '#b8a58c'); continue; }
        const h = q.short < 9 ? 4.4 : 5.6;
        const put = (y: number, w: number, hh: number, d: number, c: string) => k.stone.add(BOX, c, root.clone().multiply(M(0, y, 0, 0, w, hh, d)));
        put(0, q.long, 0.9, q.short, '#a39481');
        put(h + 0.9, q.long + 0.8, 0.5, q.short + 0.8, '#d1c0a2');
        put(h + 1.4, q.long, 0.6, q.short, '#b77a5c');
        const nx = Math.max(2, Math.round(q.long / 3.4)), nz = Math.max(2, Math.round(q.short / 3.4));
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
            if (i && j && i < nx - 1 && j < nz - 1) continue;
            pil.push(root.clone().multiply(M(-q.long / 2 + 0.8 + (i / (nx - 1)) * (q.long - 1.6), 0.9, -q.short / 2 + 0.8 + (j / (nz - 1)) * (q.short - 1.6), 0, 0.85, h, 0.85)), '#c4b6a2');
        }
        if (q.long < 16) {
            const R = root.clone().multiply(M(0, h + 2, 0));
            const s = Math.min(q.short, 8) * 0.42;
            k.body.add(BOX, '#e8d9b8', R.clone().multiply(M(0, 0, 0, 0, s * 1.7, s * 0.8, s * 1.7)));
            k.body.add(new THREE.SphereGeometry(s * 0.95, 16, 8, 0, 7, 0, Math.PI / 2), f.id % 2 ? '#5fa8a0' : '#d7a84a', R.clone().multiply(M(0, s * 0.8, 0)));
            for (let c = 0; c < 4; c++) k.fig.push(R.clone().multiply(M(0, s * 0.75, 0, (c * Math.PI) / 2)).multiply(M(0, 0, s * 0.95, 0, s * 0.8)), ['#e6b8a0', '#a8cfc8', '#e9d08c', '#d8a8b8'][c]);
            k.kal.push(R.clone().multiply(M(0, s * 1.7, 0, 0, s * 0.6)));
        }
    }

    // Temple tanks with stepped sides.
    for (const id of [91456708, 91456725]) {
        const p = by(id).p, q = rectOf(p), root = M(q.x, 0, q.z, q.ry);
        const put = (t: Geo, x: number, y: number, z: number, w: number, h: number, d: number, c: string) => t.add(BOX, c, root.clone().multiply(M(x, y, z, 0, w, h, d)));
        for (let s = 0; s < 5; s++) {
            const L = q.long + 7 - s * 1.7, D = q.short + 7 - s * 1.7, y = 1.5 - s * 0.3;
            for (const e of [-1, 1]) {
                put(k.stone, 0, 0, (e * D) / 2, L, y, 0.9, s % 2 ? '#c2604a' : '#e6dac4');
                put(k.stone, (e * L) / 2, 0, 0, 0.9, y, D, s % 2 ? '#c2604a' : '#e6dac4');
            }
        }
        for (const s of [0, 2, 4]) for (const e of [-1, 1]) {
            const L = (q.long + 7 - s * 1.7) / 2, D = (q.short + 7 - s * 1.7) / 2, y = 1.8 - s * 0.3, at = (x: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(root).toArray() as V3;
            k.lamps.row(at(-L, e * D), at(L, e * D), k.gap * 0.9, '#ff9a34', 0.8, 0.72); k.lamps.row(at(e * L, -D), at(e * L, D), k.gap * 0.9, '#ff9a34', 0.8, 0.76);
        }
        group.add(water(new THREE.PlaneGeometry(q.long, q.short).rotateX(-Math.PI / 2).applyMatrix4(root.clone().multiply(M(0, 0.45, 0))), '#3f6b45', 0.5));
        if (id === 91456708) { put(k.stone, 0, 0, 0, 6, 1.4, 6, GRANITE); for (const a of [-1, 1]) for (const b of [-1, 1]) pil.push(root.clone().multiply(M(a * 2.2, 1.4, b * 2.2, 0, 0.8, 3.6, 0.8)), '#c4b6a2'); put(k.stone, 0, 5, 0, 6.4, 0.6, 6.4, '#d8c7a8'); }
    }

    // Trees and palms of the outer courts, kept off buildings, tanks and paths.
    const outer = by(91456691).p;
    const solids = data.filter((f) => f.k === 'b' || f.k === 'w').map((f) => f.p);
    const paths = data.filter((f) => f.k === 'h').map((f) => f.p);
    const boxes = solids.map((p) => [Math.min(...p.map((q) => q[0])) - 3, Math.max(...p.map((q) => q[0])) + 3, Math.min(...p.map((q) => q[1])) - 3, Math.max(...p.map((q) => q[1])) + 3, p] as const);
    const free = (pt: V2, gap: number) => !boxes.some(([a, b, c, d, p]) => pt[0] > a && pt[0] < b && pt[1] > c && pt[1] < d && (inside(pt, p) || distToLine(pt, p) < 2.4)) && !paths.some((p) => distToLine(pt, p) < gap);
    const tree = new Inst(treeTemplate(3, !lite), surface('leaf')), palm = new Inst(palmTemplate(!lite), surface('leaf'));
    for (let i = 0, n = 0; i < 9000 && n < (lite ? 380 : 760); i++) {
        const pt: V2 = [-230 + r() * 440, -115 + r() * 240];
        if (!inside(pt, outer) || !free(pt, 2.6)) continue;
        if (pt[0] > -165 && pt[0] < -8 && pt[1] > -80 && pt[1] < 45 && r() > 0.04) continue;
        if (pt[0] > 70 && r() > 0.35) continue;
        n++;
        if (r() < 0.36) palm.push(M(pt[0], 0, pt[1], r() * 6, 11 + r() * 6), '#ffffff');
        else tree.push(M(pt[0], 0, pt[1], r() * 6, 8 + r() * 5), ['#e3ecc9', '#cddcae', '#b6cd9b'][n % 3]);
    }

    // The town: houses line the mapped streets.
    const house = new Inst(BOX, surface('city')), roofBit = new Inst(BOX, plain);
    const taken: V3[] = [];
    const cols = ['#e9dcc3', '#d9a98c', '#c5d3d6', '#efe4d2', '#d6c18e', '#e2b7b0', '#b9cbb0', '#f0ead9'];
    for (let i = 0, n = 0; i < 14000 && n < (lite ? 500 : 1000); i++) {
        const a = r() * 6.283, d = Math.sqrt(r()) * 262, pt: V2 = [Math.cos(a) * d, Math.sin(a) * d];
        if (inside(pt, outer) || distToLine(pt, outer) < 13) continue;
        const w = 7 + r() * 6;
        if (!free(pt, w * 0.62 + 3) || taken.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < (q[2] + w) * 0.62)) continue;
        taken.push([pt[0], pt[1], w]);
        const h = 3.2 * (1 + Math.floor(r() * r() * 5)) + 0.6, dp = w * (0.8 + r() * 0.4), ry = 0.21 + (r() - 0.5) * 0.06;
        house.push(M(pt[0], 0, pt[1], ry, w, h, dp), cols[n % 8]);
        roofBit.push(M(pt[0], h, pt[1], ry, w + 0.5, 0.35, dp + 0.5), n % 5 ? '#d9cdb8' : '#b0573d');
        if (n % 2) roofBit.push(M(pt[0] + w * 0.2, h, pt[1] - dp * 0.2, ry, 2.6, 2.4, 2.8), cols[(n + 3) % 8]);
        if (n % 3 === 0) roofBit.push(M(pt[0] - w * 0.25, h, pt[1] + dp * 0.2, ry, 1.3, 1.5, 1.3), '#23282c');
        n++;
        if (n % 4 === 0) tree.push(M(pt[0] + w * 0.75, 0, pt[1], r() * 6, 5 + r() * 4), '#cddcae');
    }

    // Clay lamps set out on both sides of the paths, and lamps for the streets.
    const heads: V2[] = [];
    for (const f of data) if (f.k === 'h') {
        const foot = ['footway', 'path', 'steps', 'pedestrian'].includes(f.h ?? '');
        for (let i = 0; i < f.p.length - 1; i++) {
            const [a, b] = [f.p[i], f.p[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
            if (foot) for (const e of [-1.9, 1.9]) k.lamps.row([a[0] + nx * e, 0.3, a[1] + nz * e], [b[0] + nx * e, 0.3, b[1] + nz * e], k.gap * 1.7, '#ff9a34', 0.8, 0.8);
            for (let s = 12; s < len; s += 30) { const q: V2 = [a[0] + ((b[0] - a[0]) * s) / len, a[1] + ((b[1] - a[1]) * s) / len]; if (Math.hypot(...q) < 250) heads.push(q); }
        }
    }
    group.add(lights(heads.map(([x, z]) => [x + 2, 6.5, z + 2]), '#ffcf8e', 0.55));

    // Pilgrims and traffic.
    const person = new Inst(personTemplate(), surface('figure')), car = new Inst(carTemplate(), surface('figure'));
    const cloth = ['#e8762c', '#f2efe6', '#c8303c', '#e9b52f', '#2f7f83', '#7b3f8c', '#f2efe6'];
    for (let i = 0, n = 0; i < 5000 && n < 420; i++) {
        const near = r() < 0.6;
        const pt: V2 = near ? [205 + (r() - 0.3) * 56, 45 + (r() - 0.5) * 70] : [-220 + r() * 430, -110 + r() * 230];
        if (!near && !paths.some((p) => distToLine(pt, p) < 3)) continue;
        if (!near ? false : !free(pt, 0)) continue;
        person.push(M(pt[0], 0, pt[1], r() * 6, 1.7), cloth[n++ % 7]);
    }
    for (const f of data.filter((q) => q.k === 'h' && !['footway', 'path', 'steps', 'pedestrian'].includes(q.h ?? ''))) for (let i = 0; i < f.p.length - 1; i++) {
        const [a, b] = [f.p[i], f.p[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = 6; s < len - 6; s += 18 + r() * 40) {
            const t = s / len, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
            if (Math.hypot(x, z) > 255 || inside([x, z], outer)) continue;
            const side = r() < 0.5 ? 1 : -1, nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
            car.push(M(x + nx * side * 1.6, 0, z + nz * side * 1.6, -Math.atan2(b[1] - a[1], b[0] - a[0]) + (side > 0 ? 0 : Math.PI), 0.9), ['#f3c622', '#f4f4f2', '#a7adb2', '#c0392b', '#f3c622'][Math.floor(r() * 5)]);
        }
    }

    group.add(groundDisc(268, lite ? 1024 : 2048, '#b79c78', (c, line) => {
        line(outer, true); c.fillStyle = '#a98f6b'; c.fill();
        line(by(91456721).p, true); c.fillStyle = '#bb9f82'; c.fill();
        for (const f of data) if (f.k === 'h') {
            const foot = ['footway', 'path', 'steps', 'pedestrian'].includes(f.h ?? '');
            line(f.p); c.strokeStyle = foot ? '#cdbb9c' : '#8a8279'; c.lineWidth = foot ? 3.5 : 7.5; c.stroke();
            if (!foot) { line(f.p); c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 0.4; c.stroke(); }
        }
        for (const f of data) if (f.k === 'b') { line(f.p, true); c.strokeStyle = 'rgba(50,35,20,.28)'; c.lineWidth = 4; c.stroke(); }
    }, heads));
    for (const f of data) if (f.k === 'w' && f.id === 205434133) group.add(water(polyGeo(f.p, 0.25), '#47684a', 0.5));

    group.add(k.body.build(stucco), k.stone.build(stone), k.kal.build(), tree.build(), house.build(), roofBit.build(), pil.build(), k.sal.build(), k.kut.build());
    detail.add(k.fig.build(), k.pil.build(), palm.build(), person.build(), car.build());
    const strings = k.lamps.build(STOPS.find((s) => s.id === 'temple')!.scale);
    group.add(strings);
    return { group, detail, festival: strings };
}

