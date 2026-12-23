import * as THREE from 'three';
import { ColorLike, Feature, Geo, Inst, M, Place, UNIT_BOX, UNIT_CYL, V2, V3, distToLine, groundDisc, inside, lights, palmTemplate, personTemplate, rectOf, rng, shared, shrubTemplate, span, surface, treeTemplate } from '../kit';
import { autoTemplate, bikeTemplate, busTemplate, carTemplate } from '../vehicles';

/**
 * Building blocks shared by the hospital, village, schools, college and
 * offices. Each place supplies its own footprints, storey counts, colours and
 * one-off features; the repeated parts (bays, corridors, trees) live here.
 */

/** A mapped feature, with courtyard outlines where the map has them. */
export type Mapped = Feature & { i?: V2[][] };

export type Style = {
    wall: ColorLike; trim: ColorLike; roof?: ColorLike;
    /** Bay width, then window width, height and sill, in metres. */
    bay: number; win: [number, number, number];
    band?: ColorLike; frame?: ColorLike; pane?: ColorLike;
    /** Sunshade over each window, and piers between bays. */
    shade?: boolean; pier?: number; pierColor?: ColorLike;
    parapet?: number;
};

export type Wing = {
    x: number; z: number; ry: number; len: number; depth: number; floors: number; fh: number;
    /** Open corridor along the front: plain columns, or arches. */
    front: 'columns' | 'arches';
    bay?: number; corridor?: number;
    wall: ColorLike; trim: ColorLike; rail: ColorLike; recess: ColorLike; door?: ColorLike;
};

const box4 = (x: number, z: number, w: number, d: number, ry = 0): V2[] => {
    const c = Math.cos(ry), s = Math.sin(ry);
    return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as V2[]).map(([a, b]) => { const u = (a * w) / 2, v = (b * d) / 2; return [x + u * c + v * s, z - u * s + v * c]; });
};
export { box4 };

const area = (p: V2[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const length = (p: V2[]) => p.reduce((s, a, i) => (i ? s + Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]) : 0), 0);
const open = (p: V2[]) => { const a = p[0], b = p[p.length - 1]; return a[0] === b[0] && a[1] === b[1] ? p.slice(0, -1) : p; };

/** The site fonts carry hashed names, so canvas text has to look them up. */
export function siteFont() {
    const el = document.querySelector('main') ?? document.body, s = getComputedStyle(el);
    return ['--anek-latin', '--anek-tamil', '--anek-devanagari'].map((v) => s.getPropertyValue(v)).filter(Boolean).concat('"Noto Sans Tamil"', 'sans-serif').join(',');
}

function cowTemplate() {
    const g = new Geo();
    g.box(0, 0.7, 0, 1.5, 0.65, 0.55, '#ffffff'); g.box(0.95, 1, 0, 0.5, 0.35, 0.28, '#ffffff'); g.box(0.45, 1.3, 0, 0.35, 0.18, 0.3, '#ffffff');
    for (const x of [-0.6, 0.6]) for (const z of [-0.18, 0.18]) g.box(x, 0, z, 0.14, 0.72, 0.14, '#e9e2d6');
    return g.template();
}

let shadowMat: THREE.MeshBasicMaterial | null = null;
function softShadow() {
    if (shadowMat) return shadowMat;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32;
    const c = cv.getContext('2d')!; c.filter = 'blur(4px)'; c.fillStyle = '#000'; c.fillRect(7, 7, 50, 18);
    shadowMat = new THREE.MeshBasicMaterial({ color: '#1a1712', transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -8 });
    const t = new THREE.CanvasTexture(cv);
    shadowMat.map = t;
    return shadowMat;
}

let archCache: THREE.BufferGeometry | null = null;
/** One bay of wall, 1 × 1, with a round-headed opening cut from it. */
function archBay() {
    if (archCache) return archCache;
    const s = new THREE.Shape([[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]].map(([x, y]) => new THREE.Vector2(x, y)));
    const h = new THREE.Path();
    h.moveTo(-0.4, 0.001); h.lineTo(0.4, 0.001); h.lineTo(0.4, 0.5); h.absellipse(0, 0.5, 0.4, 0.36, 0, Math.PI, false); h.closePath();
    s.holes.push(h);
    archCache = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 12 });
    return archCache;
}

type Vehicle = 'car' | 'bus' | 'bike' | 'auto';
const PAINT: Record<Vehicle, string[]> = {
    car: ['#f4f4f2', '#f4f4f2', '#aeb4b8', '#30353b', '#7c1f22', '#24406b', '#d9d5cb'], bus: ['#2f7a4a', '#b5342c', '#e9ecec'],
    bike: ['#a02b2b', '#20242a', '#2b4f8c'], auto: ['#ffffff'],
};
const GREENS = ['#e3ecc9', '#cddcae', '#b6cd9b', '#f0eac4'];

export class Site {
    readonly group = new THREE.Group();
    readonly detail = new THREE.Group();
    readonly plain = surface('plain');
    readonly walls = new Geo();
    readonly trim = new Geo();
    readonly pane = new Geo();
    readonly tile = new Geo();
    /** Country-tile roofs. */
    readonly clay = new Geo();
    readonly part = new Inst(UNIT_BOX, this.plain);
    readonly glass = new Inst(UNIT_BOX, surface('glass'), false);
    readonly rod = new Inst(UNIT_CYL, this.plain);
    private arches = new Inst(archBay().clone(), this.plain);
    private tree: Inst; private palm: Inst;
    private shrub: Inst;
    private readonly live = surface('figure');
    private person = new Inst(personTemplate(), this.live);
    private sari = new Inst(personTemplate(true), this.live);
    private car = new Inst(carTemplate(), this.live);
    private bus = new Inst(busTemplate(), this.live);
    private bike = new Inst(bikeTemplate(), this.live);
    private auto = new Inst(autoTemplate(), this.live);
    /** Vehicles that drive along the mapped streets. */
    private movers: { kind: Vehicle; line: V2[]; len: number; at: number; speed: number; off: number; color: ColorLike }[] = [];
    private cow = new Inst(cowTemplate(), this.plain);
    private keep: { p: V2[]; x: number; z: number; r: number; pad: number }[] = [];
    readonly ways: { p: V2[]; w: number }[] = [];
    readonly r: () => number;

    constructor(readonly lite: boolean, readonly R: number, seed: number) {
        this.r = rng(seed);
        this.tree = new Inst(treeTemplate(seed, !lite), surface('leaf'));
        this.palm = new Inst(palmTemplate(!lite), surface('leaf'));
        this.shrub = new Inst(shrubTemplate(!lite), surface('leaf'), false);
    }

    /** Marks ground as taken, so nothing is scattered on it. */
    block(p: V2[], pad = 4) { const q = rectOf(p); this.keep.push({ p: open(p), x: q.x, z: q.z, r: Math.hypot(q.long, q.short) / 2 + pad, pad }); }
    free(pt: V2, gap: number) {
        return !this.keep.some((b) => Math.hypot(pt[0] - b.x, pt[1] - b.z) < b.r + gap && (inside(pt, b.p) || distToLine(pt, [...b.p, b.p[0]]) < gap))
            && !this.ways.some((w) => distToLine(pt, w.p) < gap + w.w / 2);
    }

    /** Straight-sided building on a footprint, with windows on every face. */
    facade(poly: V2[], floors: number, fh: number, st: Style, o: { y0?: number; holes?: V2[][]; skip?: (nx: number, nz: number) => boolean } = {}) {
        const y0 = o.y0 ?? 0, H = floors * fh, ring = open(poly), holes = (o.holes ?? []).map(open);
        const contour = ring.map(([x, z]) => new THREE.Vector2(x, z)), cut = holes.map((h) => h.map(([x, z]) => new THREE.Vector2(x, z)));
        const all = [...contour, ...cut.flat()], roof: number[] = [];
        for (const f of THREE.ShapeUtils.triangulateShape(contour, cut)) {
            const [a, b, c] = f.map((i) => all[i]);
            const up = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) < 0 ? [a, b, c] : [a, c, b];
            for (const v of up) roof.push(v.x, y0 + H, v.y);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(roof, 3)); g.computeVertexNormals();
        this.trim.add(g, st.roof ?? '#b9b2a4');
        this.block(poly);
        const faces = (p: V2[], out: boolean) => {
            const flip = area(p) > 0 === out;
            for (let i = 0; i < p.length; i++) {
                const a = flip ? p[(i + 1) % p.length] : p[i], b = flip ? p[i] : p[(i + 1) % p.length];
                const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
                if (len < 0.3) continue;
                const E = M((a[0] + b[0]) / 2, y0, (a[1] + b[1]) / 2, -Math.atan2(dz, dx));
                this.face(E, len, floors, fh, st, !!o.skip?.(-dz / len, dx / len));
            }
        };
        faces(ring, true);
        holes.forEach((h) => faces(h, false));
    }

    /** One wall in its own frame: x along it, z outwards. */
    face(E: THREE.Matrix4, len: number, floors: number, fh: number, st: Style, blank = false) {
        const H = floors * fh, at = (m: THREE.Matrix4) => E.clone().multiply(m), [ww, wh, sill] = st.win;
        this.walls.add(UNIT_BOX, st.wall, at(M(0, 0, -0.15, 0, len, H, 0.3)));
        const par = st.parapet ?? 0.9;
        this.trim.add(UNIT_BOX, st.wall, at(M(0, H, -0.12, 0, len, par, 0.24)));
        this.trim.add(UNIT_BOX, st.trim, at(M(0, H + par, -0.1, 0, len + 0.3, 0.16, 0.5)));
        for (let f = 0; f < floors; f++) if (st.band) this.trim.add(UNIT_BOX, st.band, at(M(0, (f + 1) * fh - 0.45, 0.05, 0, len + 0.16, 0.4, 0.3)));
        const n = Math.floor((len - 0.6) / st.bay);
        if (n < 1 || blank) return;
        const step = len / n;
        if (st.shade && len > 9) for (const e of [-1, 1]) this.rod.push(at(M(e * (len / 2 - 0.35), H / 2, 0.12, 0, 0.07, H, 0.07)), '#b9b4a6');
        for (let i = 0; i < n; i++) {
            const u = -len / 2 + step * (i + 0.5);
            if (st.pier) this.part.push(at(M(u - step / 2, 0, st.pier / 2 - 0.05, 0, 0.45, H, st.pier)), st.pierColor ?? st.trim);
            for (let f = 0; f < floors; f++) {
                const y = f * fh + sill;
                this.part.push(at(M(u, y - 0.1, 0.02, 0, ww + 0.24, wh + 0.2, 0.16)), st.frame ?? st.trim);
                this.glass.push(at(M(u, y, 0.04, 0, ww, wh, 0.2)), st.pane ?? '#2b3b45');
                if (ww > 1.6) this.part.push(at(M(u, y, 0.1, 0, 0.07, wh, 0.12)), st.frame ?? st.trim);
                if (st.shade) this.part.push(at(M(u, y + wh + 0.16, 0.38, 0, ww + 0.6, 0.1, 0.75)), st.trim);
                // Air conditioners and the odd open shutter keep long walls from looking stamped out.
                if (st.shade && this.r() < 0.16) { this.part.push(at(M(u + ww * 0.5, y - 0.85, 0.32, 0, 0.85, 0.58, 0.34)), '#dcdcd6'); this.part.push(at(M(u + ww * 0.42, y - 0.77, 0.42, 0, 0.42, 0.42, 0.16)), '#4a4d50'); }
            }
        }
        if (st.pier) this.part.push(at(M(len / 2, 0, st.pier / 2 - 0.05, 0, 0.45, H, st.pier)), st.pierColor ?? st.trim);
    }

    /** School block: classrooms behind an open corridor on the front (+z before turning). */
    wing(o: Wing) {
        const root = M(o.x, 0, o.z, o.ry), at = (m: THREE.Matrix4) => root.clone().multiply(m);
        const { len, depth, floors, fh } = o, cor = o.corridor ?? 2.4, zf = depth / 2, wallZ = zf - cor, n = Math.max(2, Math.round(len / (o.bay ?? 3.4))), step = len / n;
        this.block(box4(o.x, o.z, len, depth, o.ry));
        this.walls.add(UNIT_BOX, o.recess, at(M(0, 0, (wallZ - zf) / 2, 0, len, floors * fh, depth - cor)));
        this.walls.add(UNIT_BOX, o.wall, at(M(0, 0, -zf - 0.06, 0, len + 0.1, floors * fh, 0.2)));
        for (const e of [-1, 1]) this.walls.add(UNIT_BOX, o.wall, at(M(e * (len / 2), 0, -cor / 2, 0, 0.3, floors * fh, depth - cor + 0.2)));
        for (let f = 0; f <= floors; f++) this.trim.add(UNIT_BOX, o.trim, at(M(0, f * fh - (f ? 0.3 : 0), 0.1, 0, len + 0.7, f ? 0.32 : 0.45, depth + 0.6)));
        const H = floors * fh;
        this.trim.add(UNIT_BOX, o.wall, at(M(0, H, zf + 0.2, 0, len + 0.6, 0.95, 0.2)));
        this.trim.add(UNIT_BOX, o.wall, at(M(0, H, -zf, 0, len + 0.6, 0.95, 0.2)));
        for (const e of [-1, 1]) this.trim.add(UNIT_BOX, o.wall, at(M(e * (len / 2 + 0.2), 0 + H, 0, 0, 0.2, 0.95, depth)));
        for (let f = 0; f < floors; f++) {
            const y = f * fh + (f ? 0 : 0.4);
            if (f) this.trim.add(UNIT_BOX, o.rail, at(M(0, y, zf + 0.12, 0, len + 0.3, 0.95, 0.14)));
            for (let i = 0; i <= n; i++) {
                const u = -len / 2 + i * step;
                if (o.front === 'columns') this.part.push(at(M(u, y, zf, 0, 0.38, fh - 0.3, 0.38)), o.wall);
                if (i === n) continue;
                const c = u + step / 2;
                if (o.front === 'arches') this.arches.push(at(M(c, y, zf - 0.12, 0, step, fh - 0.3 - (y - f * fh), 0.32)), o.wall);
                const door = i % 3 === 1;
                this.part.push(at(M(c, y + (door ? 0 : 0.95), wallZ + 0.03, 0, door ? 1.15 : 1.7, door ? 2.15 : 1.25, 0.12)), door ? o.door ?? '#35577d' : '#e9e6da');
                if (!door) this.glass.push(at(M(c, y + 1.05, wallZ + 0.05, 0, 1.45, 1.05, 0.14)), '#27343b');
                this.part.push(at(M(c, y + 0.95, -zf - 0.14, 0, 1.7, 1.35, 0.12)), o.trim);
                this.glass.push(at(M(c, y + 1.05, -zf - 0.16, 0, 1.4, 1.15, 0.14)), '#27343b');
                this.part.push(at(M(c, y + 2.4, -zf - 0.5, 0, 2.1, 0.1, 0.7)), o.trim);
            }
        }
        // Stair head and water tanks.
        this.walls.add(UNIT_BOX, o.wall, at(M(-len / 2 + 3, H, -1, 0, 4, 2.6, 5)));
        this.tank(root, len / 2 - 4, H, -1); if (len > 50) this.tank(root, len / 2 - 6.5, H, -1);
        return root;
    }

    tank(root: THREE.Matrix4, x: number, y: number, z: number) {
        const g = new THREE.CylinderGeometry(0.85, 0.9, 1.8, 14).translate(0, 0.9, 0), m = root.clone().multiply(M(x, y, z));
        this.trim.add(g, '#23262a', m);
        this.trim.add(new THREE.CylinderGeometry(0.35, 0.8, 0.3, 14).translate(0, 1.95, 0), '#23262a', m);
    }

    /** Pitched roof on a rectangle; `ridge` 1 is a gable, less is hipped. */
    roof(m: THREE.Matrix4, w: number, d: number, h: number, color: ColorLike, ridge = 1, clay = false) { (clay ? this.clay : this.tile).add(taper(w, d, w * ridge, 0.12, h), color, m); }

    /** Painted board. Lines run top to bottom; the first number is its share of the height. */
    sign(m: THREE.Matrix4, w: number, h: number, bg: string, fg: string, lines: [number, string][], both = false) {
        const px = Math.min(2048, Math.max(512, Math.round(w * 90))), cv = document.createElement('canvas');
        cv.width = px; cv.height = Math.max(32, Math.round((px * h) / w));
        const c = cv.getContext('2d')!;
        c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height);
        c.strokeStyle = fg; c.lineWidth = px * 0.004; c.strokeRect(px * 0.008, px * 0.008, px * 0.984, cv.height - px * 0.016);
        c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
        const total = lines.reduce((s, l) => s + l[0], 0);
        let y = 0;
        for (const [k, text] of lines) {
            const lh = (cv.height * 0.9 * k) / total;
            c.font = `700 ${lh * 0.74}px ${siteFont()}`;
            c.fillText(text, px / 2, cv.height * 0.05 + y + lh * 0.54, px * 0.95);
            y += lh;
        }
        const t = new THREE.CanvasTexture(cv);
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
        const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0 });
        for (const back of both ? [false, true] : [false]) {
            const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
            // Name boards are lit after dark.
            mesh.onBeforeRender = () => { mat.emissiveIntensity = shared.uNight.value * 0.4; };
            mesh.matrixAutoUpdate = false;
            mesh.matrix.copy(m).multiply(back ? M(0, 0, -0.1, Math.PI) : M(0, 0, 0.1));
            this.detail.add(mesh);
        }
        this.trim.add(UNIT_BOX, bg, m.clone().multiply(M(0, -h / 2 - 0.08, 0, 0, w + 0.16, h + 0.16, 0.14)));
    }

    /** Lettering fixed straight on to a wall, with no board behind it. */
    letters(m: THREE.Matrix4, w: number, h: number, text: string, color: string, weight = 800) {
        const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round((512 * h) / w);
        const c = cv.getContext('2d')!;
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${weight} ${cv.height * 0.95}px ${siteFont()}`;
        c.fillStyle = 'rgba(40,44,50,.45)'; c.fillText(text, 260, cv.height * 0.57, 480); c.fillStyle = color; c.fillText(text, 256, cv.height * 0.54, 480);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4, metalness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
        mesh.matrixAutoUpdate = false; mesh.matrix.copy(m); mesh.renderOrder = 3;
        this.detail.add(mesh);
    }

    /** Compound wall with pillars along a line. */
    wall(line: V2[], h: number, wall: ColorLike, pillar: ColorLike, gap = 4.5) {
        for (let i = 0; i < line.length - 1; i++) {
            const [a, b] = [line[i], line[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
            const mid = M((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, ry), n = Math.max(1, Math.round(len / gap));
            this.trim.add(UNIT_BOX, wall, mid.clone().multiply(M(0, 0, 0, 0, len, h, 0.22)));
            for (let k = 0; k <= n; k++) this.part.push(mid.clone().multiply(M(-len / 2 + (k * len) / n, 0, 0, 0, 0.42, h + 0.35, 0.42)), pillar);
        }
    }

    /** National flag on a mast, over a round plinth. */
    flag(x: number, z: number, h: number, ry = 0) {
        const root = M(x, 0, z, ry), size = h * 0.24;
        this.trim.cyl(x, 0, z, 2.6, 2.6, 0.3, '#3a6fb5', 28); this.trim.cyl(x, 0.3, z, 1.5, 1.5, 0.35, '#f4f1ea', 24); this.trim.cyl(x, 0.65, z, 0.7, 0.6, 0.6, '#d97f3a', 20);
        this.rod.push(span([x, 0.6, z], [x, h, z], 0.09), '#f2f2ee');
        ['#e8862e', '#f7f5ee', '#2c7a3f'].forEach((c, i) => {
            const cloth = new Geo().add(new THREE.PlaneGeometry(size * 1.5, size / 3, 18, 2).translate(size * 0.75, -size / 6, 0), c);
            const mesh = cloth.build(surface('cloth'));
            mesh.matrixAutoUpdate = false; mesh.matrix.copy(root).multiply(M(0.08, h - 0.1 - (i * size) / 3, 0)); mesh.frustumCulled = false;
            this.detail.add(mesh);
        });
    }

    /** Small painted village temple: pillared hall with a stepped tower behind it. */
    kovil(x: number, z: number, ry: number, k = 1) {
        const root = M(x, 0, z, ry, k), at = (m: THREE.Matrix4) => root.clone().multiply(m);
        this.block(box4(x, z, 8 * k, 13 * k, ry));
        this.trim.add(UNIT_BOX, '#b8ab98', at(M(0, 0, 0, 0, 7, 0.6, 12)));
        this.walls.add(UNIT_BOX, '#f0dfb8', at(M(0, 0.6, -3, 0, 5.4, 3.4, 5.4)));
        for (const e of [-1, 1]) for (let i = 0; i < 4; i++) this.part.push(at(M(e * 2.9, 0.6, 0.8 + i * 1.5, 0, 0.36, 2.9, 0.36)), i % 2 ? '#d8483a' : '#f3e2b5');
        this.trim.add(UNIT_BOX, '#c6503d', at(M(0, 3.5, 3.1, 0, 6.8, 0.35, 5.9)));
        this.trim.add(UNIT_BOX, '#f2d37a', at(M(0, 3.85, 3.1, 0, 6.4, 0.25, 5.5)));
        const paint = ['#4d8fc4', '#e3b13e', '#cf5a47', '#6da35a', '#c77fa8'];
        let w = 5.6, y = 4;
        for (let i = 0; i < 4; i++) {
            this.trim.add(taper(w, w, w * 0.92, w * 0.92, 0.95), paint[i], at(M(0, y, -3)));
            this.trim.add(taper(w * 1.08, w * 1.08, w, w, 0.24), '#f3e8c9', at(M(0, y + 0.95, -3)));
            for (let f = 0; f < 4; f++) for (const e of [-0.3, 0, 0.3]) this.part.push(at(M(0, y + 0.1, -3, (f * Math.PI) / 2).multiply(M(e * w, 0, w * 0.48, 0, w * 0.14, 0.85, 0.3))), paint[(i + f + 2) % 5]);
            y += 1.18; w *= 0.8;
        }
        this.trim.add(new THREE.SphereGeometry(w * 0.52, 14, 8, 0, 7, 0, Math.PI / 2), '#e3b13e', at(M(0, y, -3)));
        this.trim.add(new THREE.CylinderGeometry(0.03, 0.22, 1, 8).translate(0, 0.5, 0), '#e9c04c', at(M(0, y + w * 0.45, -3)));
    }

    /** Country houses: tiled, thatched and flat-roofed, some with a front verandah. */
    house(x: number, z: number, ry: number, w: number, d: number, kind: number) {
        const root = M(x, 0, z, ry), at = (m: THREE.Matrix4) => root.clone().multiply(m), r = this.r;
        this.block(box4(x, z, w, d, ry), 1);
        const paint = ['#f1e4cb', '#9fc7c9', '#e7a98c', '#c8dca4', '#e9c86f', '#b7b9dd', '#f0b6b9', '#efeee8'][Math.floor(r() * 8)];
        if (kind < 0.5) {
            // Mangalore tiles or palm thatch over a low mud-and-lime house with a thinnai.
            const thatch = kind < 0.12, h = 2.5;
            this.trim.add(UNIT_BOX, '#8d6f58', at(M(0, 0, 0, 0, w + 0.4, 0.45, d + 0.4)));
            this.walls.add(UNIT_BOX, thatch ? '#c9ac83' : paint, at(M(0, 0.4, -0.9, 0, w - 0.6, h, d - 2.2)));
            for (let i = 0; i < 4; i++) this.part.push(at(M((i / 3 - 0.5) * (w - 0.8), 0.4, d / 2 - 0.3, 0, 0.18, 2, 0.18)), '#6d4a33');
            this.part.push(at(M(0, 0.4, d / 2 - 1.95, 0, 1, 2, 0.12)), '#4f6b45');
            this.roof(at(M(0, h + 0.1, 0)), w + 0.9, d + 0.9, thatch ? 3 : 2.3, thatch ? '#a48a5c' : ['#a9512f', '#9a4a30', '#b8643c'][Math.floor(r() * 3)], thatch ? 0.55 : 0.8, !thatch);
            this.trim.add(UNIT_BOX, ['#7c4a3a', '#5e6f7c', '#8a6a3c'][Math.floor(r() * 3)], at(M(0, 0.4, -0.9, 0, w - 0.52, 0.75, d - 2.12)));
        } else {
            const fl = kind > 0.8 ? 2 : 1, H = fl * 3.1;
            this.walls.add(UNIT_BOX, paint, at(M(0, 0, 0, 0, w, H, d)));
            for (let f = 0; f < fl; f++) for (const s of [-1, 1]) for (const e of [-0.28, 0.28]) {
                this.glass.push(at(M(e * w, f * 3.1 + 1, (s * d) / 2, 0, 1.1, 1.2, 0.14)), '#2a3a42');
                this.part.push(at(M(e * w, f * 3.1 + 2.35, s * (d / 2 + 0.25), 0, 1.6, 0.09, 0.6)), '#f3efe4');
            }
            this.part.push(at(M(0, 0, d / 2, 0, 1, 2.1, 0.14)), '#6b4a34');
            this.trim.add(UNIT_BOX, '#f3efe4', at(M(0, H, 0, 0, w + 0.5, 0.18, d + 0.5)));
            for (const e of [-1, 1]) { this.trim.add(UNIT_BOX, paint, at(M((e * w) / 2, H + 0.15, 0, 0, 0.16, 0.75, d))); this.trim.add(UNIT_BOX, paint, at(M(0, H + 0.15, (e * d) / 2, 0, w, 0.75, 0.16))); }
            if (r() < 0.55) this.tank(root, w * 0.3, H + 0.15, -d * 0.28);
            if (r() < 0.4) this.walls.add(UNIT_BOX, paint, at(M(-w * 0.28, H, -d * 0.25, 0, 2.6, 2.3, 2.8)));
        }
    }

    /** Lines both sides of the mapped streets with houses. */
    homes(n: number, tall = 0.5, within: (x: number, z: number) => boolean = () => true) {
        const r = this.r;
        let left = n;
        for (const { p, w } of this.ways) for (let i = 0; i < p.length - 1 && left > 0; i++) {
            const [a, b] = [p[i], p[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
            for (const s of [-1, 1]) for (let q = 4; q < len - 3;) {
                const hw = 6.5 + r() * 4, hd = 7.5 + r() * 4, off = w / 2 + 1.4 + hd / 2, x = a[0] + dx * (q + hw / 2) - dz * off * s, z = a[1] + dz * (q + hw / 2) + dx * off * s;
                q += hw + 0.8 + r() * 2.5;
                if (Math.hypot(x, z) > this.R - 9 || !within(x, z) || !this.free([x, z], Math.min(hw, hd) / 2 - 0.4)) continue;
                this.house(x, z, Math.atan2(dz * s, -dx * s), hw, hd, r() * (0.5 + tall));
                left--;
            }
        }
    }

    trees(n: number, palms = 0.3, h: [number, number] = [6, 12], within: (x: number, z: number) => boolean = () => true, gap = 2.5) {
        const r = this.r, want = this.lite ? Math.round(n * 0.55) : n;
        for (let i = 0, k = 0; i < want * 12 && k < want; i++) {
            const a = r() * 6.283, d = Math.sqrt(r()) * (this.R - 6), x = Math.cos(a) * d, z = Math.sin(a) * d;
            if (!within(x, z) || !this.free([x, z], gap)) continue;
            k++; this.plant(x, z, h[0] + r() * (h[1] - h[0]), r() < palms);
        }
    }
    plant(x: number, z: number, h: number, palm = false) {
        const r = this.r;
        if (palm) this.palm.push(M(x, 0, z, r() * 6.28, h * 1.15));
        else this.tree.push(M(x, 0, z, r() * 6.28, h * (0.95 + r() * 0.3), h, h * (0.95 + r() * 0.3)), GREENS[Math.floor(r() * 4)]);
    }
    /** Hedge or bed of shrubs along a line. */
    hedge(line: V2[], h = 1.1, gap = 0.9, color: ColorLike = '#cfdcae') {
        for (let i = 0; i < line.length - 1; i++) {
            const [a, b] = [line[i], line[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap));
            for (let k = 0; k <= n; k++) { const t = k / n, w = h * (1.1 + this.r() * 0.5); this.shrub.push(M(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t, this.r() * 6.28, w, h * (0.9 + this.r() * 0.3), w), color); }
        }
    }
    people(n: number, x: number, z: number, w: number, d: number, colors: string[], h = 1.65, ry = 0) {
        const root = M(x, 0, z, ry), v = new THREE.Vector3();
        for (let i = 0; i < n; i++) { v.set((this.r() - 0.5) * w, 0, (this.r() - 0.5) * d).applyMatrix4(root); (this.r() < 0.4 ? this.sari : this.person).push(M(v.x, 0, v.z, this.r() * 6.28, h * (0.94 + this.r() * 0.1)), colors[i % colors.length]); }
    }
    /** Rows of pupils standing at assembly. */
    assembly(x: number, z: number, ry: number, cols: number, rows: number, colors: string[], h = 1.45) {
        const root = M(x, 0, z, ry);
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) this.person.push(root.clone().multiply(M((i - cols / 2) * 1.05, 0, (j - rows / 2) * 1.05, Math.PI, h * (0.95 + this.r() * 0.08))), colors[(i >> 1) % colors.length]);
    }
    park(kind: Vehicle | 'cow', x: number, z: number, ry: number, color: ColorLike) { this[kind].push(M(x, 0, z, ry), color); }
    traffic(gap: number, minWidth = 6) {
        const r = this.r;
        for (const { p, w } of this.ways) if (w >= minWidth) for (let i = 0; i < p.length - 1; i++) {
            const [a, b] = [p[i], p[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
            for (let s = r() * gap; s < len; s += gap * (0.5 + r())) {
                const x = a[0] + ((b[0] - a[0]) * s) / len, z = a[1] + ((b[1] - a[1]) * s) / len;
                if (Math.hypot(x, z) > this.R - 10) continue;
                const side = r() < 0.5 ? 1 : -1, k = r(), kind: Vehicle = k < 0.36 ? 'bike' : k < 0.5 ? 'auto' : k < 0.9 ? 'car' : 'bus', color = PAINT[kind][Math.floor(r() * PAINT[kind].length)];
                const lane = kind === 'bike' ? w * 0.36 : w * 0.24;
                if (r() < 0.55) {
                    const line = side > 0 ? p : [...p].reverse(), total = length(p), done = length(p.slice(0, i + 1)) + s;
                    this.movers.push({ kind, line, len: total, at: side > 0 ? done : total - done, speed: (kind === 'bus' ? 5 : 7) + r() * 4, off: lane, color });
                } else this[kind].push(M(x, 0, z, ry + (side < 0 ? Math.PI : 0)).multiply(M(0, 0, -lane)), color);
            }
        }
    }

    /** Elevated metro line above a road, on single piers. */
    metro(line: V2[], y = 11) {
        let left = 0;
        for (let i = 0; i < line.length - 1; i++) {
            const [a, b] = [line[i], line[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
            const mid = M((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, ry), at = (m: THREE.Matrix4) => mid.clone().multiply(m);
            this.trim.add(taper(len, 4, len, 9, 1.6), '#c3c1ba', at(M(0, y, 0)));
            this.trim.add(UNIT_BOX, '#cfcdc6', at(M(0, y + 1.6, 0, 0, len, 0.35, 9.4)));
            for (const e of [-1, 1]) this.trim.add(UNIT_BOX, '#d9d7d0', at(M(0, y + 1.9, e * 4.6, 0, len, 1.15, 0.22)));
            for (let s = left; s < len; s += 28) { this.trim.add(new THREE.CylinderGeometry(1, 1.1, y - 1.4, 14).translate(0, (y - 1.4) / 2, 0), '#c9c7c0', at(M(-len / 2 + s, 0, 0))); this.trim.add(taper(2.2, 2.2, 2.6, 6.4, 1.6), '#c9c7c0', at(M(-len / 2 + s, y - 1.5, 0))); left = s + 28 - len; }
        }
    }

    /** Reads mapped streets, keeping widths by class. */
    streets(data: Mapped[], width: (h: string) => number) { for (const f of data) if (f.k === 'h') { const w = width(f.h ?? ''); if (w) this.ways.push({ p: f.p, w }); } }

    ground(base: string, paint?: (c: CanvasRenderingContext2D, line: (p: V2[], close?: boolean) => void) => void, dirt = false) {
        this.group.add(groundDisc(this.R, this.lite ? 1024 : 2048, base, (c, line) => {
            paint?.(c, line);
            for (const { p, w } of this.ways) { line(p); c.strokeStyle = dirt && w < 5 ? '#c7a77c' : '#cbb893'; c.lineWidth = w + 2.4; c.stroke(); }
            for (const { p, w } of this.ways) { line(p); c.strokeStyle = w < 4.5 ? (dirt ? '#b9a184' : '#a39c90') : '#55575a'; c.lineWidth = w; c.stroke(); if (w >= 7) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 0.25; c.setLineDash([3, 5]); c.stroke(); c.setLineDash([]); } }
            for (const k of this.keep) if (k.pad) { line(k.p, true); c.strokeStyle = 'rgba(60,45,20,.16)'; c.lineWidth = 3; c.stroke(); }
        }, this.lamps()));
    }

    /** Street lamps along the wider roads, lit after dark. Returns where they shine. */
    private lamps(): V2[] {
        const heads: V3[] = [];
        for (const { p, w } of this.ways) {
            if (w < 4) continue;
            let next = 10, side = 1;
            for (let i = 0; i < p.length - 1; i++) {
                const [a, b] = [p[i], p[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
                for (; next < len; next += 30, side = -side) {
                    const x = a[0] + ((b[0] - a[0]) * next) / len, z = a[1] + ((b[1] - a[1]) * next) / len, o = (w / 2 + 0.9) * side;
                    const foot: V2 = [x + nx * o, z + nz * o], head: V3 = [x + nx * o * 0.6, 6.6, z + nz * o * 0.6];
                    if (Math.hypot(...foot) > this.R - 14 || heads.some((q) => Math.hypot(q[0] - head[0], q[2] - head[2]) < 14) || !this.free(foot, 0.4)) continue;
                    this.rod.push(span([foot[0], 0, foot[1]], [foot[0], 6.4, foot[1]], 0.07), '#8f979b'); this.rod.push(span([foot[0], 6.4, foot[1]], head, 0.05), '#8f979b');
                    heads.push(head);
                }
                next -= len;
            }
        }
        if (heads.length) this.group.add(lights(heads, '#ffcf8e', 0.7));
        return heads.map(([x, , z]) => [x, z]);
    }

    /** Sets the moving traffic on its way: returns the per-frame update. */
    private drive() {
        const movers = this.lite ? this.movers.filter((_, i) => i % 2) : this.movers;
        if (!movers.length) return undefined;
        const shapes = { car: carTemplate(), bus: busTemplate(), bike: bikeTemplate(true), auto: autoTemplate() };
        // The shadow map is not redrawn for traffic, so each vehicle carries a soft shadow of its own.
        const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), softShadow(), movers.length);
        shade.renderOrder = 2; shade.frustumCulled = false;
        const groups = (Object.keys(shapes) as Vehicle[]).flatMap((kind) => {
            const list = movers.map((m, slot) => ({ m, slot })).filter(({ m }) => m.kind === kind);
            if (!list.length) return [];
            const mesh = new THREE.InstancedMesh(shapes[kind], this.live, list.length);
            list.forEach(({ m }, i) => mesh.setColorAt(i, new THREE.Color(m.color)));
            mesh.receiveShadow = true; mesh.frustumCulled = false;
            this.detail.add(mesh);
            return [{ kind, mesh, list }];
        });
        this.detail.add(shade);
        const size: Record<Vehicle, [number, number]> = { car: [4.7, 2.5], bus: [10.6, 3.6], bike: [2.2, 1], auto: [3.2, 1.9] };
        const place = (dt: number) => {
            for (const { kind, mesh, list } of groups) {
                list.forEach(({ m, slot }, i) => {
                    m.at = (m.at + m.speed * dt) % m.len;
                    let left = m.at, k = 0, seg = 0;
                    for (; k < m.line.length - 2; k++) { seg = Math.hypot(m.line[k + 1][0] - m.line[k][0], m.line[k + 1][1] - m.line[k][1]); if (left <= seg) break; left -= seg; }
                    const [a, b] = [m.line[k], m.line[k + 1]]; seg = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
                    const x = a[0] + ((b[0] - a[0]) * left) / seg, z = a[1] + ((b[1] - a[1]) * left) / seg, edge = this.R - 6 - Math.hypot(x, z);
                    // Vehicles shrink away at the rim of the modelled ground.
                    const s = Math.min(1, Math.max(0.001, edge / 8)), at = M(x, 0.06, z, -Math.atan2(b[1] - a[1], b[0] - a[0])).multiply(M(0, 0, -m.off, 0, s));
                    mesh.setMatrixAt(i, at); shade.setMatrixAt(slot, at.multiply(M(0, 0.03, 0, 0, size[kind][0], 1, size[kind][1])));
                });
                mesh.instanceMatrix.needsUpdate = true;
            }
            shade.instanceMatrix.needsUpdate = true;
        };
        place(0);
        return place;
    }

    finish(): Place {
        const { group, detail, plain } = this;
        group.add(this.walls.build(plain), this.trim.build(plain), this.tile.build(surface('roofing')), this.clay.build(surface('clay')), this.pane.build(surface('glass')), this.glass.build(), this.tree.build(), this.palm.build());
        detail.add(this.part.build(), this.rod.build(), this.arches.build(), this.person.build(), this.sari.build(), this.shrub.build(), this.car.build(), this.bus.build(), this.bike.build(), this.auto.build(), this.cow.build());
        return { group, detail, tick: this.drive() };
    }
}

export function taper(w0: number, d0: number, w1: number, d1: number, h: number) { return new Geo().taper(0, 0, 0, w0, d0, w1, d1, h, '#ffffff').template(); }

/** Patchwork of fields, for the ground painter. */
export function fields(c: CanvasRenderingContext2D, r: () => number, R: number, ry: number, colors: string[], skip: (x: number, z: number) => boolean = () => false) {
    c.save(); c.rotate(ry);
    for (let x = -R; x < R;) {
        const w = 22 + r() * 26;
        for (let z = -R; z < R;) {
            const d = 16 + r() * 26, cx = x + w / 2, cz = z + d / 2, wx = cx * Math.cos(ry) - cz * Math.sin(ry), wz = cx * Math.sin(ry) + cz * Math.cos(ry);
            if (!skip(wx, wz)) {
                c.fillStyle = colors[Math.floor(r() * colors.length)]; c.fillRect(x + 0.6, z + 0.6, w - 1.2, d - 1.2);
                c.strokeStyle = 'rgba(30,40,10,.14)'; c.lineWidth = 0.5;
                for (let k = 1.5; k < d - 1; k += 1.8) { c.beginPath(); c.moveTo(x + 1, z + k); c.lineTo(x + w - 1, z + k); c.stroke(); }
            }
            z += d;
        }
        x += w;
    }
    c.restore();
}
