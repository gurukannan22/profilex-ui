import * as THREE from 'three';
import raw from '../data/central.json';
import { Feature, Geo, Inst, M, Place, UNIT_BOX, UNIT_CYL, V2, V3, carTemplate, distToLine, groundDisc, inside, lights, palmTemplate, personTemplate, rectOf, rng, span, surface, treeTemplate } from '../kit';

/**
 * Chennai Central. Harding's 1873 station with Chisholm's clock tower (136 ft).
 * Frontage, tracks, platforms and neighbours sit on their mapped positions;
 * the elevation follows photographs of the main front.
 */

const data = raw as unknown as Feature[];
const by = (id: number) => data.find((f) => f.id === id)!;

const BRICK = '#a8321f', BRICK_DARK = '#8a2718', WHITE = '#f1ede4', ROOF = '#dfe1df', IRON = '#5f6668';

/** Round-arched window, 1 wide × 2.2 tall: trim, glass and mullions. */
function archParts() {
    const outline = (r: number, h: number) => {
        const s = new THREE.Shape();
        s.moveTo(-r, 0); s.lineTo(-r, h); s.absarc(0, h, r, Math.PI, 0, true); s.lineTo(r, 0); s.closePath();
        return s;
    };
    const ring = outline(0.62, 1.7);
    const hole = new THREE.Path();
    hole.moveTo(-0.46, 0.06); hole.lineTo(0.46, 0.06); hole.lineTo(0.46, 1.7); hole.absarc(0, 1.7, 0.46, 0, Math.PI, false); hole.closePath();
    ring.holes.push(hole);
    const trim = new Geo();
    trim.add(new THREE.ExtrudeGeometry(ring, { depth: 0.22, bevelEnabled: false, curveSegments: 10 }), WHITE);
    trim.box(0, -0.1, 0.16, 1.5, 0.12, 0.4, WHITE);
    trim.box(0, 0, 0.05, 0.06, 2.1, 0.06, WHITE);
    trim.box(0, 0.85, 0.05, 0.92, 0.05, 0.06, WHITE);
    trim.box(0, 1.66, 0.05, 0.92, 0.07, 0.07, WHITE);
    const glass = new Geo();
    glass.add(new THREE.ShapeGeometry(outline(0.5, 1.7), 10), '#1d2a33', M(0, 0, 0.02));
    return { trim: trim.template(), glass: glass.template() };
}

function clockTexture() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const c = cv.getContext('2d')!;
    c.translate(128, 128);
    c.fillStyle = '#f6f3ea'; c.beginPath(); c.arc(0, 0, 128, 0, 7); c.fill();
    c.strokeStyle = '#1b1a18'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 116, 0, 7); c.stroke();
    c.fillStyle = '#1b1a18'; c.font = '600 30px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
        const a = (i / 12) * Math.PI * 2;
        c.save(); c.rotate(a); c.translate(0, -90); c.fillText(n, 0, 0); c.restore();
    });
    const hand = (a: number, l: number, w: number) => { c.save(); c.rotate(a); c.fillRect(-w / 2, -l, w, l + 14); c.restore(); };
    // The hands keep Indian Standard Time.
    const now = new Date(Date.now() + 5.5 * 3600e3), m = now.getUTCMinutes(), h = now.getUTCHours() + m / 60;
    hand((h / 12) * Math.PI * 2, 56, 10); hand((m / 60) * Math.PI * 2, 88, 6);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function signTexture(text: string, bg: string, fg: string) {
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 96;
    const c = cv.getContext('2d')!;
    c.fillStyle = bg; c.fillRect(0, 0, 1024, 96);
    c.fillStyle = fg; c.font = '700 58px "Anek Latin", "Anek Tamil", "Noto Sans Tamil", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 512, 52, 990);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

export function buildCentral(lite: boolean): Place {
    const group = new THREE.Group(), detail = new THREE.Group();
    const brick = surface('brick'), plain = surface('plain'), city = surface('city'), metal = surface('metal');
    const walls = new Geo(), trim = new Geo(), steel = new Geo(), blocks = new Geo();
    const parts = archParts();
    const aTrim = new Inst(parts.trim, plain), aGlass = new Inst(parts.glass, surface('glass'), false);
    const dentil = new Inst(UNIT_BOX, plain), rod = new Inst(UNIT_CYL, plain);
    const lamps: V3[] = [];

    // Frontage frame: +x along the façade to the east, +z out to the street.
    const F = M(35, 0, 40, 0.172);
    const at = (x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx) => F.clone().multiply(M(x, y, z, ry, sx, sy, sz));
    const box = (g: Geo, x: number, y: number, z: number, w: number, h: number, d: number, c: string) => g.add(UNIT_BOX, c, at(x, y, z, 0, w, h, d));
    const taper = (g: Geo, x: number, y: number, z: number, w0: number, d0: number, w1: number, d1: number, h: number, c: string) => {
        const t = new Geo(); t.taper(0, 0, 0, w0, d0, w1, d1, h, '#ffffff');
        g.add(t.template(), c, at(x, y, z));
    };
    const arch = (x: number, y: number, z: number, w: number, h: number, ry = 0) => {
        const m = at(x, y, z, ry, w, h / 2.2, 1);
        aTrim.push(m); aGlass.push(m);
    };
    const wp = (x: number, y: number, z: number): V3 => { const v = new THREE.Vector3(x, y, z).applyMatrix4(F); return [v.x, v.y, v.z]; };
    const bar = (a: V3, b: V3, r: number, c: string) => rod.push(span(wp(...a), wp(...b), r), c);
    /** White dentil course under an eave. */
    const dentils = (x0: number, x1: number, y: number, z: number) => {
        for (let x = x0; x <= x1; x += 0.62) dentil.push(at(x, y, z, 0, 0.3, 0.55, 0.42), WHITE);
    };
    /** Wrought-iron cresting round a rectangular roof cap. */
    const cresting = (cx: number, y: number, cz: number, w: number, d: number) => {
        for (const s of [-1, 1]) {
            bar([cx - w / 2, y + 0.55, cz + (s * d) / 2], [cx + w / 2, y + 0.55, cz + (s * d) / 2], 0.05, IRON);
            bar([cx + (s * w) / 2, y + 0.55, cz - d / 2], [cx + (s * w) / 2, y + 0.55, cz + d / 2], 0.05, IRON);
            for (let i = 0; i <= 8; i++) {
                const u = -w / 2 + (i / 8) * w, v = -d / 2 + (i / 8) * d;
                bar([cx + u, y, cz + (s * d) / 2], [cx + u, y + (i % 2 ? 0.8 : 1.15), cz + (s * d) / 2], 0.04, IRON);
                bar([cx + (s * w) / 2, y, cz + v], [cx + (s * w) / 2, y + (i % 2 ? 0.8 : 1.15), cz + v], 0.04, IRON);
            }
        }
    };

    /** Two-storey arcaded range between towers. */
    const wing = (x0: number, x1: number, back = 15) => {
        const w = x1 - x0, cx = (x0 + x1) / 2, cz = -back / 2;
        box(walls, cx, 0, cz, w, 13, back, BRICK);
        for (const y of [5.9, 7.2]) box(trim, cx, y, cz, w + 0.02, 0.32, back + 0.5, WHITE);
        box(trim, cx, 12.1, cz, w, 0.28, back + 0.4, WHITE);
        box(walls, cx, 12.4, cz, w, 0.75, back + 0.7, BRICK_DARK);
        dentils(x0 + 0.4, x1 - 0.4, 11.5, 0.12);
        box(trim, cx, 13.15, cz, w, 0.35, back + 1.3, WHITE);
        taper(steel, cx, 13.5, cz, w, back + 1.2, w, 1, 3.6, ROOF);
        // Upper arcade in groups of four, as on the real front.
        const pitch = 1.95, n = Math.floor((w - 2) / pitch);
        const start = cx - ((n - 1) * pitch) / 2;
        for (let i = 0; i < n; i++) {
            const x = start + i * pitch;
            arch(x, 7.9, 0, 1.3, 3.2);
            arch(x, 7.9, -back, 1.3, 3.2, Math.PI);
            if (i % 4 === 3 && i < n - 1) { box(walls, x + pitch / 2, 0, 0.12, 0.62, 12.2, 0.55, BRICK_DARK); box(trim, x + pitch / 2, 11.2, 0.14, 0.8, 0.3, 0.7, WHITE); }
            if (i % 2 === 0) arch(x + pitch / 2, 1, 0, 2.2, 4.1);
        }
        // Street canopy.
        taper(steel, cx, 4.9, 3.2, w, 6.4, w, 5.6, 0.35, '#c9ccc9');
        box(trim, cx, 4.5, 6.4, w, 0.95, 0.14, '#efe9da');
        for (let x = x0 + 2; x < x1; x += 5.5) { bar([x, 0, 5.9], [x, 4.9, 5.9], 0.11, '#7b2a1f'); bar([x, 3.7, 5.9], [x, 4.9, 4.4], 0.07, '#7b2a1f'); lamps.push(wp(x, 4.3, 4)); }
        for (let i = 0; i < 3; i++) box(steel, x0 + (w * (i + 0.5)) / 3, 14.8, cz + 3, 2.2, 1.6, 2.2, '#cfd2d0');
    };

    /** Corner pavilion with a steep truncated roof. */
    const pavilion = (x: number, wd = 8) => {
        const z = -wd / 2 + 0.9;
        box(walls, x, 0, z, wd, 15.6, wd, BRICK);
        for (const s of [-1, 1]) { box(walls, x + s * (wd / 2 - 0.45), 0, 1, 0.9, 15.6, 0.5, BRICK_DARK); box(trim, x + s * (wd / 2 - 0.45), 13.6, 1.02, 1.1, 0.35, 0.7, WHITE); }
        for (const y of [5.9, 7.2, 14.1]) box(trim, x, y, z, wd + 0.35, 0.32, wd + 0.35, WHITE);
        box(trim, x, 15.6, z, wd + 1, 0.5, wd + 1, WHITE);
        for (let u = -wd / 2 + 0.2; u < wd / 2; u += 0.62) for (const s of [0, 1]) dentil.push(s ? at(x + u, 15, 0.98, 0, 0.3, 0.55, 0.4) : at(x + u, 15, z * 2 - 0.98, 0, 0.3, 0.55, 0.4), WHITE);
        for (const [dx, dz, ry] of [[0, 0.92, 0], [wd / 2 + 0.02, z, Math.PI / 2], [-wd / 2 - 0.02, z, -Math.PI / 2]] as const) {
            if (dz === 0.92) { arch(x - 0.95, 8, 0.92, 1.5, 4.4); arch(x + 0.95, 8, 0.92, 1.5, 4.4); }
            else arch(x + dx, 9, dz, 1.5, 3.8, ry);
        }
        const hood = new THREE.TorusGeometry(2.35, 0.3, 6, 18, Math.PI);
        trim.add(hood, WHITE, at(x, 11.2, 0.98));
        arch(x, 1, 0.92, 2.8, 4.4);
        taper(steel, x, 16.1, z, wd + 0.5, wd + 0.5, wd * 0.46, wd * 0.46, 6, ROOF);
        box(trim, x, 22.1, z, wd * 0.5, 0.3, wd * 0.5, WHITE);
        cresting(x, 22.4, z, wd * 0.46, wd * 0.46);
        // Gabled dormers.
        for (let q = 0; q < 4; q++) {
            const R = at(x, 16, z).multiply(M(0, 0, 0, (q * Math.PI) / 2));
            const g = new Geo();
            g.box(0, 0, wd / 2 - 0.7, 2.4, 2.5, 1.7, '#ffffff');
            walls.add(g.template(), BRICK, R);
            const gable = new THREE.Shape([new THREE.Vector2(-1.55, 0), new THREE.Vector2(1.55, 0), new THREE.Vector2(0, 2)]);
            trim.add(new THREE.ExtrudeGeometry(gable, { depth: 1.9, bevelEnabled: false }), WHITE, R.clone().multiply(M(0, 2.5, wd / 2 - 1.6)));
            const m = R.clone().multiply(M(0, 0.4, wd / 2 + 0.16, 0, 0.85, 0.95, 0.6));
            aTrim.push(m); aGlass.push(m);
        }
    };

    // Main building (east) — pavilion, range, clock tower, range, pavilion.
    const X0 = -53, XT = 14, X1 = 53;
    pavilion(X0); pavilion(X1);
    wing(X0 + 4, XT - 5.5); wing(XT + 5.5, X1 - 4);
    // 1998 extension (west) in matching style, across the Buckingham Canal.
    pavilion(-120); pavilion(-73);
    wing(-116, -77);
    box(walls, -63, 0, -8, 12, 5, 9, BRICK_DARK); box(trim, -63, 5, -8, 12.6, 0.4, 9.6, WHITE);

    // Clock tower.
    {
        const w = 10.6, z = -w / 2 + 2.6, half = w / 2;
        box(walls, XT, 0, z, w, 32, w, BRICK);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            box(walls, XT + sx * (half - 0.65), 0, z + sz * (half - 0.65), 1.7, 32, 1.7, BRICK_DARK);
            for (const y of [6, 14.2, 28.6]) box(trim, XT + sx * (half - 0.65), y, z + sz * (half - 0.65), 1.95, 0.4, 1.95, WHITE);
        }
        for (const y of [5.9, 7.2, 14.4, 19.4, 28.8]) box(trim, XT, y, z, w + 0.45, 0.36, w + 0.45, WHITE);
        for (let q = 0; q < 4; q++) {
            const R = at(XT, 0, z).multiply(M(0, 0, 0, (q * Math.PI) / 2));
            const put = (x: number, y: number, sw: number, h: number) => { const m = R.clone().multiply(M(x, y, half + 0.03, 0, sw, h / 2.2, 1)); aTrim.push(m); aGlass.push(m); };
            put(-1.6, 8, 2, 5.2); put(1.6, 8, 2, 5.2);
            put(-1.55, 20.8, 1.9, 5.4); put(1.55, 20.8, 1.9, 5.4);
            trim.add(new THREE.TorusGeometry(3.4, 0.26, 6, 20, Math.PI), WHITE, R.clone().multiply(M(0, 24.2, half + 0.12)));
            trim.add(new THREE.TorusGeometry(3.4, 0.26, 6, 20, Math.PI), WHITE, R.clone().multiply(M(0, 11.4, half + 0.12)));
            // Balcony on brackets.
            trim.add(UNIT_BOX, WHITE, R.clone().multiply(M(0, 19.7, half + 0.7, 0, 7, 0.35, 1.7)));
            trim.add(UNIT_BOX, WHITE, R.clone().multiply(M(0, 21, half + 1.45, 0, 7, 0.16, 0.16)));
            for (let i = 0; i <= 14; i++) dentil.push(R.clone().multiply(M(-3.4 + i * 0.486, 20, half + 1.45, 0, 0.13, 1, 0.13)), WHITE);
            for (const s of [-2.8, -1, 1, 2.8]) { const g = new Geo(); g.taper(0, 0, 0, 0.3, 0.3, 0.3, 1.5, 1.2, '#fff'); trim.add(g.template(), WHITE, R.clone().multiply(M(s, 18.5, half + 0.5))); }
            for (let i = 0; i < 17; i++) dentil.push(R.clone().multiply(M(-5 + i * 0.625, 31.1, half + 0.2, 0, 0.32, 0.6, 0.5)), WHITE);
            // Clock stage: gabled face with a round dial.
            const gable = new THREE.Shape([[-2.7, 0], [2.7, 0], [2.7, 3.7], [0, 7.4], [-2.7, 3.7]].map(([a, b]) => new THREE.Vector2(a, b)));
            walls.add(new THREE.ExtrudeGeometry(gable, { depth: 2.4, bevelEnabled: false }), BRICK, R.clone().multiply(M(0, 30.6, half - 1.9)));
            for (const s of [-1, 1]) trim.add(UNIT_BOX, WHITE, R.clone().multiply(M(s * 1.45, 36.15, half - 0.5, 0, 1)).multiply(new THREE.Matrix4().makeRotationZ(-s * 0.94)).multiply(M(0, -0.1, 0, 0, 4.9, 0.36, 2.8)));
            trim.add(new THREE.TorusGeometry(1.95, 0.24, 8, 28), WHITE, R.clone().multiply(M(0, 33.7, half + 0.56)));
            const dial = new THREE.Mesh(new THREE.CircleGeometry(1.85, 32), new THREE.MeshStandardMaterial({ map: clockTexture(), roughness: 0.6, emissive: '#ffe9bd', emissiveIntensity: 0.12 }));
            dial.applyMatrix4(R.clone().multiply(M(0, 33.7, half + 0.58)));
            group.add(dial);
        }
        box(trim, XT, 31.7, z, w + 1.1, 0.5, w + 1.1, WHITE);
        taper(steel, XT, 32.2, z, w + 0.4, w + 0.4, w * 0.33, w * 0.33, 8.2, ROOF);
        box(trim, XT, 40.4, z, w * 0.37, 0.35, w * 0.37, WHITE);
        cresting(XT, 40.7, z, w * 0.33, w * 0.33);
        for (const a of [-1, 1]) for (const b of [-1, 1]) { taper(steel, XT + a * (half - 0.3), 32.2, z + b * (half - 0.3), 1.5, 1.5, 0.1, 0.1, 3.6, ROOF); }
        bar([XT, 40.5, z], [XT, 49, z], 0.12, '#4a4f52');
    }

    // Roof-top name boards.
    ([['சென்னை சென்ட்ரல்', '#ffffff', '#a8231b'], ['चेन्नई सेंट्रल', '#f2c11d', '#181512'], ['CHENNAI CENTRAL', '#ffffff', '#15233b']] as const).forEach(([txt, bg, fg], i) => {
        const s = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 1.7), new THREE.MeshStandardMaterial({ map: signTexture(txt, bg, fg), roughness: 0.6, side: THREE.DoubleSide }));
        s.applyMatrix4(at(-36 + i * 14, 17.8, -5));
        group.add(s);
        for (const e of [-6, 0, 6]) bar([-36 + i * 14 + e, 14, -5.1], [-36 + i * 14 + e, 18.4, -5.1], 0.07, IRON);
    });

    // National flag on its 100 ft mast.
    {
        bar([-30, 0, 24], [-30, 30.5, 24], 0.22, '#e8e8e6');
        const cv = document.createElement('canvas'); cv.width = 192; cv.height = 128;
        const c = cv.getContext('2d')!;
        ['#ff9933', '#ffffff', '#138808'].forEach((q, i) => { c.fillStyle = q; c.fillRect(0, i * 42.7, 192, 43); });
        c.strokeStyle = '#000080'; c.lineWidth = 2.4; c.beginPath(); c.arc(96, 64, 18, 0, 7); c.stroke();
        for (let i = 0; i < 24; i++) { c.lineWidth = 1; c.beginPath(); c.moveTo(96, 64); c.lineTo(96 + Math.cos(i * 0.2618) * 18, 64 + Math.sin(i * 0.2618) * 18); c.stroke(); }
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(9, 6, 24, 6).translate(4.5, 0, 0), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 }));
        flag.applyMatrix4(at(-29.8, 27.2, 24)); flag.name = 'flag'; flag.castShadow = true;
        group.add(flag);
    }

    // Tracks, sleepers and platforms.
    const sleeper = new Inst(UNIT_BOX, plain, false), rail = new Inst(UNIT_BOX, metal, false);
    const near = (f: Feature) => f.p.some(([x, z]) => Math.hypot(x, z) < 158);
    const north = (p: V2) => p[1] < 22;
    const trackLines = data.filter((f) => f.k === 'r' && !f.t && near(f) && f.p.every(north));
    const walk = (p: V2[], step: number, fn: (x: number, z: number, ry: number) => void) => {
        for (let i = 0; i < p.length - 1; i++) {
            const [a, b] = [p[i], p[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
            for (let s = step / 2; s < len; s += step) {
                const t = s / len, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
                if (Math.hypot(x, z) < 156) fn(x, z, ry);
            }
        }
    };
    for (const f of trackLines) {
        walk(f.p, 0.9, (x, z, ry) => sleeper.push(M(x, 0.12, z, ry, 0.28, 0.16, 2.6), '#8d877e'));
        walk(f.p, 4, (x, z, ry) => { for (const s of [-0.84, 0.84]) rail.push(M(x, 0.28, z, ry).multiply(M(0, 0, s, 0, 4.05, 0.17, 0.09)), '#b9bbbd'); });
    }
    const clip = (p: V2[]) => p.map(([x, z]) => { const d = Math.hypot(x, z), k = d > 156 ? 156 / d : 1; return [x * k, z * k] as V2; });
    for (const f of data.filter((q) => q.k === 'p' && q.p.length > 3 && near(q))) steel.prism(clip(f.p), 0, 1.05, '#8f8a82', '#b9b2a6');

    // Train sheds: pitched roofs over the platform ends, with real gaps between tracks.
    const shed = new Geo();
    for (let b = 0; b < 5; b++) {
        const R = M(12 + b * 15.5, 0, -62, 1.44);
        const L = 92, W = 14.6;
        const rows: V3[][] = [-1, -0.5, 0, 0.5, 1].map((v) => [-L / 2, -L / 4, 0, L / 4, L / 2].map((u) => [u, 11.6 - Math.abs(v) * 3.3, (v * W) / 2] as V3));
        const g = new Geo(); g.sheet(rows, '#ffffff', 0.12);
        shed.add(g.template(), b % 2 ? '#bfc6c6' : '#cfd3d1', R);
        shed.add(UNIT_BOX, '#e9ecea', R.clone().multiply(M(0, 11.6, 0, 0, L, 0.9, 2)));
        for (let u = -L / 2 + 2; u <= L / 2; u += 8) {
            const T = (x: number, y: number, z: number): V3 => { const v = new THREE.Vector3(x, y, z).applyMatrix4(R); return [v.x, v.y, v.z]; };
            for (const s of [-1, 1]) {
                rod.push(span(T(u, 0, s * W * 0.47), T(u, 8.3, s * W * 0.47), 0.16), '#9c3527');
                rod.push(span(T(u, 8.2, s * W * 0.48), T(u, 11.4, 0), 0.1), '#7d8486');
                rod.push(span(T(u, 8.2, s * W * 0.24), T(u, 9.9, s * W * 0.24), 0.07), '#7d8486');
                rod.push(span(T(u, 8.2, s * W * 0.24), T(u, 11.3, 0), 0.07), '#7d8486');
            }
            rod.push(span(T(u, 8.2, -W * 0.48), T(u, 8.2, W * 0.48), 0.09), '#7d8486');
            lamps.push(T(u, 7.6, 0));
        }
    }

    // Trains standing at the platforms.
    const coach = coachTemplate(), coaches = new Inst(coach, metal);
    trackLines.filter((f) => f.p.length > 1).forEach((f, i) => {
        if (i % 3 === 1) return;
        const col = ['#24489c', '#a93226', '#2e6fb8', '#d8dde0'][i % 4];
        let k = 0;
        walk(f.p, 24, (x, z, ry) => { if (k++ < 7 && z < -18) coaches.push(M(x, 0.45, z, ry), col); });
    });

    // Moore Market Complex: 13 storeys of horizontal bands.
    {
        const q = rectOf(by(1115820281).p), R = M(q.x, 0, q.z, q.ry);
        const put = (g: Geo, x: number, y: number, z: number, w: number, h: number, d: number, c: string) => g.add(UNIT_BOX, c, R.clone().multiply(M(x, y, z, 0, w, h, d)));
        put(blocks, 0, 0, 0, q.long, 9, q.short, '#dcb892');
        for (let i = 0; i < 11; i++) {
            put(steel, 0, 9 + i * 3.4, 0, q.long * 0.94, 1.5, q.short * 0.46, '#e9c39c');
            put(steel, 0, 10.5 + i * 3.4, 0, q.long * 0.925, 1.9, q.short * 0.43, '#3d4348');
            for (let u = 0; u < 17; u++) put(steel, -q.long * 0.46 + (u / 16) * q.long * 0.92, 10.5 + i * 3.4, 0, 0.55, 1.9, q.short * 0.455, '#ddb48c');
        }
        put(steel, 0, 46.4, 0, q.long * 0.95, 1.2, q.short * 0.47, '#e9c39c');
        put(steel, -20, 47.6, 0, 12, 5, 10, '#d8b18a');
    }

    // Everything else around the station.
    const r = rng(77);
    const skip = new Set([1115820281, 214739119, 1188902788, 214739134, 1115819900, 1115819901, 1228658189, 1229031166]);
    for (const f of data.filter((q) => q.k === 'b' && !skip.has(q.id) && near(q))) {
        const q = rectOf(f.p);
        if (f.roof || q.long * q.short < 25) {
            steel.prism(clip(f.p), 3.1, 3.4, '#d9dcda');
            for (const p of f.p.slice(0, 4)) rod.push(span([p[0], 0, p[1]], [p[0], 3.2, p[1]], 0.08), IRON);
            continue;
        }
        const h = (f.l ?? 2 + Math.floor(r() * 4)) * 3.2 + 0.8;
        blocks.prism(clip(f.p), 0, h, ['#e2d2b4', '#cdb8a0', '#d9c6c0', '#b9c4c6', '#e6dcc8'][f.id % 5], '#b9b1a2');
        const R = M(q.x, h, q.z, q.ry);
        for (let i = 0; i < 3; i++) {
            const T = R.clone().multiply(M((r() - 0.5) * q.long * 0.8, 0, (r() - 0.5) * q.short * 0.7, 0, 2.4, 1.6 + r() * 1.5, 2.4));
            const x = T.elements[12], z = T.elements[14];
            if (Math.hypot(x, z) < 150 && inside([x, z], f.p)) steel.add(UNIT_BOX, i % 2 ? '#2a2f33' : '#cfc6b5', T);
        }
    }

    // Street life on Poonamallee High Road.
    const car = new Inst(carTemplate(), plain), person = new Inst(personTemplate(), plain), auto = new Inst(autoTemplate(), plain), bus = new Inst(busTemplate(), plain);
    const palm = new Inst(palmTemplate(!lite), plain), tree = new Inst(treeTemplate(5, !lite), surface('leaf'));
    const roads = data.filter((f) => f.k === 'h' && ['trunk', 'primary', 'secondary', 'tertiary', 'trunk_link', 'primary_link', 'residential', 'unclassified'].includes(f.h ?? ''));
    for (const f of roads) walk(f.p, 9, (x, z, ry) => {
        if (r() < 0.45 || z < 40) return;
        const q = r(), m = M(x, 0, z, ry).multiply(M(0, 0, (r() - 0.5) * 6));
        if (q < 0.42) auto.push(m); else if (q < 0.52) bus.push(m, ['#c23a2b', '#2f7d5b', '#d9e0e3'][Math.floor(r() * 3)]); else car.push(m, ['#f4f4f2', '#aeb4b8', '#30353b', '#8c2323', '#f3c622'][Math.floor(r() * 5)]);
    });
    const cloth = ['#e8762c', '#f2efe6', '#c8303c', '#e9b52f', '#2f7f83', '#7b3f8c', '#3c5a99'];
    for (let i = 0; i < (lite ? 200 : 420); i++) person.push(at(-60 + r() * 118, 0, 7.5 + r() * r() * 20, r() * 6, 1.7), cloth[i % 7]);
    for (let i = 0; i < 26; i++) if (Math.abs(-56 + i * 4.6 - XT) > 7) palm.push(at(-56 + i * 4.6, 0, 9.5 + (i % 2), i, 9 + r() * 4));
    const solids = data.filter((f) => f.k === 'b').map((f) => f.p), ways = data.filter((f) => f.k === 'h' || f.k === 'r').map((f) => f.p);
    for (let i = 0, n = 0; i < 4000 && n < 150; i++) {
        const a = r() * 6.28, d = 40 + Math.sqrt(r()) * 115, pt: V2 = [Math.cos(a) * d, Math.sin(a) * d];
        const local = new THREE.Vector3(pt[0], 0, pt[1]).applyMatrix4(F.clone().invert());
        if (local.z > -110 && local.z < 9 && Math.abs(local.x) < 126) continue;
        if (pt[0] > -4 && pt[0] < 90 && pt[1] > -116 && pt[1] < -8) continue; // under the train sheds
        if (solids.some((p) => inside(pt, p) || distToLine(pt, p) < 2) || ways.some((p) => distToLine(pt, p) < 5)) continue;
        tree.push(M(pt[0], 0, pt[1], r() * 6, 7 + r() * 5), ['#5e7d3c', '#6f8f45', '#4c6c38'][n++ % 3]);
    }
    for (let i = 0; i < 24; i++) { const x = -115 + i * 10; bar([x, 0, 27], [x, 9, 27], 0.1, '#8a9195'); bar([x, 9, 27], [x, 9.4, 29.5], 0.07, '#8a9195'); lamps.push(wp(x, 9.2, 29.4)); }

    group.add(groundDisc(168, lite ? 1024 : 2048, '#9c9484', (c, line) => {
        for (const f of data) if (f.k === 'c') { line(f.p); c.strokeStyle = '#4c5f58'; c.lineWidth = 11; c.stroke(); }
        for (const f of data) if (f.k === 'h') {
            const foot = ['footway', 'path', 'steps', 'pedestrian', 'service'].includes(f.h ?? '');
            line(f.p); c.strokeStyle = foot ? '#b5ab99' : '#56565a'; c.lineWidth = foot ? 4 : 11; c.stroke();
        }
        for (const f of data) if (f.k === 'h' && ['trunk', 'primary', 'secondary'].includes(f.h ?? '')) { line(f.p); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.3; c.setLineDash([3, 4]); c.stroke(); c.setLineDash([]); }
        for (const f of trackLines) { line(f.p); c.strokeStyle = '#7f776c'; c.lineWidth = 4.2; c.stroke(); }
    }));

    group.add(walls.build(brick), trim.build(plain), steel.build(metal), blocks.build(city), shed.build(metal), aTrim.build(), aGlass.build(), coaches.build(), tree.build());
    detail.add(dentil.build(), rod.build(), sleeper.build(), rail.build(), car.build(), auto.build(), bus.build(), person.build(), palm.build());
    group.add(lights(lamps, '#ffca7a', 1.1));

    const flag = group.getObjectByName('flag') as THREE.Mesh;
    const base = (flag.geometry.attributes.position.array as Float32Array).slice();
    return {
        group, detail,
        tick: (_dt, t) => {
            const P = flag.geometry.attributes.position;
            for (let i = 0; i < P.count; i++) {
                const x = base[i * 3];
                P.setZ(i, Math.sin(x * 0.9 - t * 3.4) * 0.09 * x);
                P.setY(i, base[i * 3 + 1] - x * 0.07 + Math.sin(x * 0.6 - t * 2.3) * 0.03 * x);
            }
            P.needsUpdate = true;
        },
    };
}

/** ICF coach, 23 m, along x. */
export function coachTemplate() {
    const g = new Geo();
    g.box(0, 0.75, 0, 22.6, 2.5, 3.1, '#ffffff');
    g.box(0, 1.75, 0, 21.4, 0.85, 3.16, '#20262b');
    for (let i = 0; i < 12; i++) g.box(-10.2 + i * 1.86, 1.72, 0, 0.7, 0.95, 3.2, '#ffffff');
    g.box(0, 1.42, 0, 22.65, 0.14, 3.18, '#f0e2b6');
    g.box(0, 0.4, 0, 20, 0.4, 2.3, '#2b2d2f');
    g.taper(0, 3.25, 0, 22.6, 3.1, 22.2, 1.7, 0.55, '#c3c7c8');
    for (const x of [-7.6, 7.6]) for (const o of [-1.2, 1.2]) for (const z of [-0.85, 0.85])
        g.add(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 10).rotateX(Math.PI / 2), '#3a3a3a', M(x + o, 0.3, z));
    return g.template();
}

function autoTemplate() {
    const g = new Geo();
    g.taper(0, 0.3, 0, 2.5, 1.3, 2.3, 1.25, 0.75, '#e8b416');
    g.box(-0.2, 1.05, 0, 1.7, 0.6, 1.15, '#2b2a25');
    g.taper(-0.15, 1.62, 0, 2.05, 1.32, 1.6, 1.05, 0.26, '#f0bf1c');
    for (const [x, z] of [[1, 0], [-0.8, 0.55], [-0.8, -0.55]]) g.add(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 8).rotateX(Math.PI / 2), '#161616', M(x, 0.24, z));
    return g.template();
}

function busTemplate() {
    const g = new Geo();
    g.box(0, 0.45, 0, 10.5, 2.55, 2.5, '#ffffff');
    g.box(0, 1.6, 0, 10, 0.95, 2.56, '#1f262c');
    for (let i = 0; i < 8; i++) g.box(-4.4 + i * 1.26, 1.58, 0, 0.14, 1, 2.6, '#ffffff');
    g.box(0, 3, 0, 10.3, 0.16, 2.3, '#e8e8e4');
    for (const x of [-3.2, 3.4]) for (const z of [-1.1, 1.1]) g.add(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10).rotateX(Math.PI / 2), '#161616', M(x, 0.5, z));
    return g.template();
}
