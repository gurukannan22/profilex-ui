import * as THREE from 'three';
import lakshmiRaw from '../data/lakshmi.json';
import kabilarRaw from '../data/kabilar.json';
import skyRaw from '../data/sky.json';
import { M, Place, UNIT_BOX, V2, V3, polyGeo } from '../kit';
import { Mapped, Site, box4, fields, taper } from './parts';

/**
 * The four schools. None of their buildings are on OpenStreetMap, so block
 * positions were read off satellite views and the elevations modelled by eye
 * from public photographs. Streets are the mapped ones.
 */
const width = (h: string) => ({ primary: 9, trunk: 11, secondary: 9, tertiary: 7, residential: 5, unclassified: 5, service: 4.5, track: 3 } as Record<string, number>)[h] ?? 0;
const UNIFORM = ['#7f9fc4', '#93b0d0', '#6f8fb8'];

/** Sri Lakshmi Vidhyalaya, Arakandanallur: long brick-rose blocks around a sandy playground. */
export function buildLakshmi(lite: boolean): Place {
    const s = new Site(lite, 175, 52);
    s.streets(lakshmiRaw as unknown as Mapped[], width);
    const rose = { wall: '#b9705c', trim: '#d9a48c', rail: '#a65a48', recess: '#ecd9c2', door: '#7d3b30' } as const;
    const main = s.wing({ x: 2, z: -42, ry: 1.33, len: 98, depth: 11, floors: 3, fh: 3.5, front: 'columns', bay: 3.6, ...rose });
    // Shallow arches along the roofline, the block's most recognisable line.
    for (let i = 0; i < 9; i++) {
        const u = -43.5 + i * 10.9, sh = new THREE.Shape();
        sh.moveTo(-4.6, 0); sh.quadraticCurveTo(0, 3.1, 4.6, 0); sh.closePath();
        s.trim.add(new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: false, curveSegments: 14 }), '#c98a72', main.clone().multiply(M(u, 11.4, 5.6)));
    }
    s.wing({ x: 26, z: -96, ry: -0.27, len: 42, depth: 11, floors: 2, fh: 3.5, front: 'columns', bay: 3.6, ...rose });
    s.wing({ x: -56, z: -62, ry: 1.9, len: 92, depth: 13, floors: 2, fh: 3.5, front: 'columns', bay: 3.6, ...rose });
    s.wing({ x: 54, z: -42, ry: -1.25, len: 40, depth: 8, floors: 1, fh: 3.8, front: 'columns', ...rose, wall: '#e8dcc6', recess: '#cfe0e2' });
    s.wing({ x: -26, z: 58, ry: 1.33, len: 58, depth: 9, floors: 2, fh: 3.4, front: 'columns', ...rose });
    // Prayer hall with a pitched sheet roof.
    s.block(box4(-10, -112, 22, 26, 0.15));
    s.walls.add(UNIT_BOX, '#e9e2d2', M(-10, 0, -112, 0.15, 21, 5, 25)); s.roof(M(-10, 5, -112, 0.15 + Math.PI / 2), 27, 23, 3.4, '#c9d3d8');
    // Entrance arch towards MG Road.
    const E = M(14, 0, 74, -0.6), at = (m: THREE.Matrix4) => E.clone().multiply(m);
    for (const e of [-1, 1]) { s.part.push(at(M(e * 5, 0, 0, 0, 1.2, 6.2, 1.2)), '#c98a72'); s.trim.add(taper(1.7, 1.7, 0.3, 0.3, 1), '#f0dcc0', at(M(e * 5, 6.2, 0))); }
    s.sign(at(M(0, 5.6, 0)), 9, 2, '#8d2f2a', '#fff3d6', [[1.2, 'ஸ்ரீ லக்ஷ்மி வித்யாலயா'], [1, 'SRI LAKSHMI VIDHYALAYA']], true);
    s.block(box4(14, 74, 13, 4, -0.6)); s.block(box4(28, -44, 40, 84, -0.25), 0);
    s.flag(24, -76, 10); s.assembly(28, -56, -0.24, 16, 9, ['#8fb0d6', '#e9e6dc', '#3c5c94']);
    s.people(26, 30, -22, 30, 26, ['#8fb0d6', '#d8687c', '#e9e6dc'], 1.2);
    // Slide and swings for the little ones.
    s.trim.sheet([[[44, 2.4, -16], [45.2, 2.4, -16]], [[44, 1.2, -13.6], [45.2, 1.2, -13.6]], [[44, 0.3, -11.6], [45.2, 0.3, -11.6]]] as V3[][], '#e2503c', 0.1);
    for (const y of [0, 0.6, 1.2, 1.8]) s.part.push(M(44.6, y, -17 + y * 0.35, 0, 1.2, 0.12, 0.3), '#f0c330');
    for (const x of [38, 41.4]) for (const e of [-1, 1]) s.part.push(M(x, 0, -14 + e, 0, 0.12, 2.6, 0.12), '#3a7fc0');
    s.part.push(M(39.7, 2.55, -14, 0, 3.6, 0.12, 0.12), '#3a7fc0');
    for (const x of [39, 40.4]) { s.part.push(M(x, 0.6, -14, 0, 0.5, 0.06, 0.25), '#e2503c'); for (const e of [-0.22, 0.22]) s.part.push(M(x + e, 0.6, -14, 0, 0.03, 2, 0.03), '#777'); }
    for (let i = 0; i < 5; i++) s.park('bus', -28 + i * 0.4, -92 + i * 4.2, 0.3, '#f0b81e');
    s.wall([[-86, -122], [70, -128], [76, 6], [30, 66]], 1.8, '#d9a48c', '#b9705c');
    for (let i = 0; i < 9; i++) s.plant(9 + i * 3.1, -88 + i * 10.4, 6.5);
    s.block(box4(24, 92, 34, 46, -0.6), 0); // clear view of the entrance arch
    s.homes(90, 0.9, (x, z) => !(x > -80 && x < 74 && z < 62 && z > -130));
    s.trees(300, 0.3, [6, 12], (x, z) => !(x > 4 && x < 56 && z > -92 && z < 6));
    s.traffic(28);
    s.ground('#8b9358', (c, line) => { line([[-80, -128], [74, -130], [78, 10], [26, 78], [-40, 76]], true); c.fillStyle = '#cfb184'; c.fill(); });
    return s.finish();
}

const INDIA: V2[] = [[74.5, 37], [77.8, 35.4], [79, 32.5], [78.8, 31], [81, 30.1], [80.1, 28.8], [84, 27.4], [88.1, 26.4], [88.2, 27.9], [88.9, 27.2], [89.8, 26.7], [92, 26.9], [92, 27.8], [95, 29.1], [97.3, 28.2], [96, 27.2], [95, 26.4], [94.3, 24], [93.2, 23], [92.6, 22], [92.2, 23.8], [91.3, 23.2], [91.8, 25.1], [89.8, 25.5], [89, 26.3], [88.2, 25.4], [88.8, 24.3], [88.9, 21.7], [87, 21.4], [86.4, 19.9], [84.1, 18.3], [82.3, 16.6], [80.3, 15.6], [80.2, 13.4], [79.8, 11.4], [79.2, 10.3], [78.2, 8.9], [77.5, 8.1], [76.5, 9.2], [75.3, 11.8], [74.4, 14.7], [73.3, 17], [72.8, 19.3], [72.7, 21.1], [70.9, 20.8], [69, 22.3], [70.4, 22.9], [68.2, 23.7], [71, 24.5], [70, 25.8], [69.6, 27.2], [72, 28], [73.9, 30], [74.6, 31.5], [75.4, 32.4], [74, 33.2], [73.8, 34.6], [72.8, 36.2]];
/** Keeps the part of a polygon between two latitudes. */
const slice = (p: V2[], lo: number, hi: number) => {
    const cut = (q: V2[], keep: (y: number) => boolean, y: number) => q.flatMap((a, i) => { const b = q[(i + 1) % q.length], out: V2[] = keep(a[1]) ? [a] : []; if (keep(a[1]) !== keep(b[1])) { const t = (y - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, y]); } return out; });
    return cut(cut(p, (y) => y >= lo, lo), (y) => y <= hi, hi);
};

/** KCSM, Moongilthuraipattu: the sugar mill's school, low sheeted halls under big trees. */
export function buildKcsm(lite: boolean): Place {
    const s = new Site(lite, 135, 63), white = '#eeebe2', post = '#8c3a34', sheet = '#a9aeac';
    s.ways.push({ p: [[-135, 22], [-70, -28], [-30, -26], [60, -22]], w: 4.5 }, { p: [[135, -78], [92, -4], [40, 74], [10, 135]], w: 5 }, { p: [[-30, -26], [-34, -80], [-50, -135]], w: 4 });
    /** Gabled hall with maroon posts, board walls and an open verandah on one long side. */
    const hall = (x: number, z: number, ry: number, len: number, w: number, h = 3.4, color = sheet) => {
        const R = M(x, 0, z, ry), at = (m: THREE.Matrix4) => R.clone().multiply(m);
        s.block(box4(x, z, len, w + 3, ry));
        s.trim.add(UNIT_BOX, '#a99f90', at(M(0, 0, 1.2, 0, len + 0.8, 0.4, w + 3)));
        s.walls.add(UNIT_BOX, white, at(M(0, 0.3, 0, 0, len, h, w)));
        for (const e of [-1, 1]) {
            const g = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, 2.3]].map(([a, b]) => new THREE.Vector2(a, b)));
            s.walls.add(new THREE.ExtrudeGeometry(g, { depth: 0.12, bevelEnabled: false }), white, at(M(e * (len / 2 - 0.06), h + 0.25, 0, (e * Math.PI) / 2)));
            for (const u of [-w / 2, 0, w / 2]) s.part.push(at(M(e * (len / 2 + 0.06), 0.3, u, 0, 0.16, h + (u ? 0.2 : 2.4), 0.24)), post);
            for (let k = 1; k < 10; k++) s.part.push(at(M(e * (len / 2 + 0.03), 0.3, -w / 2 + (k * w) / 10, 0, 0.05, h, 0.04)), '#cfccc2');
        }
        s.tile.add(taper(len + 1.4, w + 1.2, len + 1.4, 0.15, 2.6), color, at(M(0, h + 0.3, 0)));
        // Verandah lean-to.
        s.tile.add(UNIT_BOX, color, at(new THREE.Matrix4().makeRotationX(0.2).setPosition(0, h - 0.15, w / 2 + 1.5)).multiply(M(0, 0, 0, 0, len + 1, 0.12, 3.4)));
        const n = Math.round(len / 3.4);
        for (let i = 0; i <= n; i++) s.part.push(at(M(-len / 2 + (i * len) / n, 0.4, w / 2 + 2.6, 0, 0.18, h - 0.75, 0.18)), post);
        for (let i = 0; i < n; i++) { const u = -len / 2 + ((i + 0.5) * len) / n, d = i % 3 === 1; for (const e of d ? [1] : [1, -1]) { s.part.push(at(M(u, d ? 0.4 : 1.3, e * (w / 2 + 0.03), 0, d ? 1.1 : 1.5, d ? 2.1 : 1.1, 0.1)), d ? '#3f7299' : '#8fb7cf'); if (!d) s.glass.push(at(M(u, 1.4, e * (w / 2 + 0.05), 0, 1.25, 0.9, 0.12)), '#2c3a40'); } }
        return R;
    };
    // The hall whose gable end carries the blue name board faces the yard.
    hall(4, -4, -Math.PI / 2, 24, 8.4);
    s.sign(M(4, 3.5, 9.15), 7.6, 1.9, '#1f4e96', '#ffffff', [[0.7, 'கள்ளக்குறிச்சி கூட்டுறவு சர்க்கரை ஆலை'], [1, 'மெட்ரிகுலேஷன் மேல்நிலைப் பள்ளி'], [1, 'K.C.S.M. MATRICULATION'], [0.9, 'HIGHER SECONDARY SCHOOL']]);
    hall(-26, 8, Math.PI / 2, 40, 8); hall(-4, 52, Math.PI, 44, 8); hall(38, 14, -Math.PI / 2, 38, 8); hall(26, -46, 0.05, 26, 8, 3.4, '#b26a4a');
    s.wing({ x: 74, z: -56, ry: -0.3, len: 20, depth: 8, floors: 2, fh: 3.4, front: 'columns', wall: '#e9eef2', trim: '#7fa6c9', rail: '#c4d6e6', recess: '#dfe8ee' });
    // The floral map of India made in the yard for national days: a blue sea, then tricolour petals.
    const k = 0.56, map = (p: V2[]) => p.map(([lon, lat]) => [6 + (lon - 82) * k * 0.95, 21 - (lat - 21.5) * k] as V2);
    const sea = polyGeo([[-6, 11.5], [18, 11.5], [18, 32], [-6, 32]], 0.09); s.trim.add(sea, '#2f6fc4');
    const bed = (p: V2[], color: string, y: number) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: y, bevelEnabled: false }).rotateX(-Math.PI / 2); s.trim.add(g, color); };
    const grow = (p: V2[], e: number) => { const c = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]); return p.map(([x, z]) => { const d = Math.hypot(x - c[0], z - c[1]) || 1; return [x + ((x - c[0]) / d) * e, z + ((z - c[1]) / d) * e] as V2; }); };
    bed(grow(map(INDIA), 0.28), '#dcd6c8', 0.22);
    ([[8, 18, '#2f8a3c'], [18, 27, '#f6f3ea'], [27, 38, '#e6622c']] as [number, number, string][]).forEach(([a, b, c]) => bed(map(slice(INDIA, a, b)), c, 0.34));
    bed(map([[79.8, 9.6], [81.2, 8.6], [81.8, 7.2], [81, 6.1], [80.2, 6.1], [79.8, 7.6]]), '#8a7350', 0.3);
    s.sign(M(6, 0.1, 10.6).multiply(new THREE.Matrix4().makeRotationX(-1.1)).multiply(M(0, 0.75, 0)), 5.4, 1.3, '#c9302c', '#ffffff', [[1, 'K.C.S.M SCHOOL']]);
    s.block(box4(6, 24, 30, 28), 0);
    s.flag(-9, 24, 8.5);
    s.assembly(22, 26, 1.57, 9, 7, UNIFORM); s.people(14, 0, 40, 26, 8, [...UNIFORM, '#e9c23c'], 1.45);
    // Compound wall: grey grille panels between orange-and-white pillars.
    s.wall([[-52, -20], [60, -16]], 1.9, '#d8d4c8', '#e68a4c', 3.8); s.wall([[-52, -20], [-50, 66], [56, 70]], 1.9, '#d8d4c8', '#e68a4c', 3.8);
    s.kovil(-66, -50, 0.1, 1.7);
    s.homes(8, 0.2, (x, z) => x < -78 && z < 60);
    s.trees(300, 0.08, [9, 16], (x, z) => Math.hypot(x - 6, z - 22) > 20 && (z < 60 || r2(x, z)), 1.5);
    s.ground('#8d8a55', (c, line) => {
        fields(c, s.r, 140, 0.45, ['#5f8a3c', '#7d9c44', '#a1845a', '#93774f', '#6d9340'], (x, z) => z < 62 && x < 78);
        line([[-52, -20], [60, -16], [58, 70], [-50, 66]], true); c.fillStyle = '#b99b74'; c.fill();
        line([[70, 30], [96, 14], [84, 66], [52, 70]], true); c.fillStyle = '#c4a67c'; c.fill();
    }, true);
    return s.finish();
}
const r2 = (x: number, z: number) => Math.sin(x * 0.21) * Math.cos(z * 0.19) > 0.55;

/** Kabilar Government Boys School, Tirukovilur: arched three-storey blocks behind a street gate. */
export function buildKabilar(lite: boolean): Place {
    const s = new Site(lite, 140, 74);
    // The street plan slides 19 m north so North Street runs along the front wall.
    s.streets((kabilarRaw as unknown as Mapped[]).map((f) => ({ ...f, p: f.p.map(([x, z]) => [x, z - 19] as V2) })), width);
    s.block([[-14, -44], [26, -44], [26, -31], [-14, -31]], 0);
    const yard: V2[] = [[-46, -34], [62, -30], [66, 74], [-42, 76]];
    s.block(yard, 0);
    const cream = { wall: '#efd9bd', trim: '#f7efe0', rail: '#e9b9a4', recess: '#bfdce4', door: '#3f79a8' } as const;
    // Main block: three arched storeys bent around the playground.
    s.wing({ x: 8, z: 62, ry: Math.PI, len: 62, depth: 11, floors: 3, fh: 3.6, front: 'arches', bay: 3.9, ...cream });
    s.wing({ x: -34, z: 34, ry: Math.PI / 2, len: 44, depth: 11, floors: 3, fh: 3.6, front: 'arches', bay: 3.9, ...cream });
    s.wing({ x: 52, z: 34, ry: -Math.PI / 2, len: 40, depth: 10, floors: 2, fh: 3.6, front: 'arches', bay: 3.9, ...cream });
    // Old office block by the street, with its crest and yellow name band.
    const O = M(-22, 0, -14), o = (m: THREE.Matrix4) => O.clone().multiply(m);
    s.walls.add(UNIT_BOX, '#f0ede2', o(M(0, 0, 0, 0, 30, 4.4, 9)));
    s.trim.add(UNIT_BOX, '#2f7d4b', o(M(0, 4.4, -0.4, 0, 31, 0.35, 11.4))); s.trim.add(UNIT_BOX, '#e8c54a', o(M(0, 4.75, -5.6, 0, 30, 1.3, 0.3)));
    s.sign(o(M(0, 5.4, -5.9, Math.PI)), 26, 1.15, '#e8c54a', '#1d3f7a', [[1, 'கபிலர் அரசினர் ஆண்கள் மேல்நிலைப் பள்ளி, திருக்கோவிலூர்']]);
    const crest = new THREE.Shape(); crest.moveTo(-3.4, 0); crest.quadraticCurveTo(-3.2, 1.5, -1.7, 1.6); crest.quadraticCurveTo(0, 3.6, 1.7, 1.6); crest.quadraticCurveTo(3.2, 1.5, 3.4, 0); crest.closePath();
    s.trim.add(new THREE.ExtrudeGeometry(crest, { depth: 0.4, bevelEnabled: false }), '#f4f1e6', o(M(0, 6, -5.8)));
    s.trim.add(new THREE.CylinderGeometry(0.95, 0.95, 0.2, 24).rotateX(Math.PI / 2), '#2f5fa8', o(M(0, 7.3, -5.85)));
    for (let i = 0; i < 9; i++) { s.part.push(o(M(-14 + i * 3.5, 0, -5.4, 0, 0.55, 4.4, 0.55)), '#f4f1e6'); s.part.push(o(M(-14 + i * 3.5, 0, -5.4, 0, 0.62, 0.9, 0.62)), '#2f7d4b'); if (i < 8) { s.part.push(o(M(-12.2 + i * 3.5, 0.2, -4.52, 0, 1.3, 2.7, 0.12)), i % 2 ? '#2f6ea8' : '#dfe6e4'); } }
    s.walls.add(UNIT_BOX, '#e7e2d4', o(M(0, 4.7, 1, 0, 28, 3.4, 7))); s.trim.add(UNIT_BOX, '#b9b4a6', o(M(0, 8.1, 1, 0, 29, 0.25, 8)));
    // Inscribed stone and Kabilar memorial on plinths in front.
    for (const [x, c] of [[-26, '#2c2f33'], [-18, '#2c2f33']] as [number, string][]) { s.trim.cyl(x, 0, -24, 1.3, 1, 1.5, '#e9ece4', 8); s.trim.add(UNIT_BOX, c, M(x, 1.5, -24, 0, 1.3, 2.3, 0.35)); }
    // White-and-blue science block.
    const S = M(34, 0, -12), q = (m: THREE.Matrix4) => S.clone().multiply(m);
    s.walls.add(UNIT_BOX, '#f3f5f6', q(M(0, 0, 0, 0, 26, 4.2, 11))); s.trim.add(UNIT_BOX, '#2f63b8', q(M(0, 4.2, 0, 0, 26.6, 0.9, 11.6))); s.trim.add(UNIT_BOX, '#2f63b8', q(M(0, 0, 0, 0, 26.2, 0.7, 11.2)));
    for (let i = 0; i < 6; i++) { s.part.push(q(M(-10.6 + i * 4.2, 1.2, -5.55, 0, 2, 1.6, 0.14)), '#2f63b8'); s.glass.push(q(M(-10.6 + i * 4.2, 1.3, -5.6, 0, 1.7, 1.4, 0.14)), '#2b3b45'); }
    s.sign(q(M(0, 5.9, -5.9, Math.PI)), 12, 1.5, '#1f3f86', '#ffffff', [[1, 'அறிவியல் ஆய்வுக்கூட கட்டடம்']]);
    s.block(box4(-22, -14, 32, 14)); s.block(box4(34, -12, 28, 13));
    // Street gate: white pillars banded in green, steel leaves and an arched board.
    const G = M(6, 0, -32), g = (m: THREE.Matrix4) => G.clone().multiply(m);
    for (const e of [-1, 1]) { s.part.push(g(M(e * 3.6, 0, 0, 0, 1, 5.4, 1)), '#f4f3ec'); for (const y of [0.9, 2.6, 4.6]) s.part.push(g(M(e * 3.6, y, 0, 0, 1.12, 0.35, 1.12)), '#2f8a4e'); for (let i = 0; i < 9; i++) s.part.push(g(M(e * (0.4 + i * 0.34), 0.1, 0.5 + i * 0.12, 0, 0.05, 2.5 + i * 0.05, 0.05)), '#dfe3e2'); }
    const arch = new THREE.TorusGeometry(6.6, 0.28, 8, 28, 1.26).rotateZ(Math.PI / 2 - 0.63); s.trim.add(arch, '#2f8a4e', g(M(0, 0.1, 0)));
    s.sign(g(M(0, 5.5, -0.35, Math.PI)), 7.4, 1.15, '#eef0ea', '#1d3f7a', [[1, 'அரசினர் ஆண்கள் மேல்நிலைப் பள்ளி']]);
    s.wall([[-46, -34], [1, -32]], 2.2, '#efeadb', '#2f8a4e'); s.wall([[11, -32], [62, -30], [66, 74]], 2.2, '#efeadb', '#2f8a4e'); s.wall([[-46, -34], [-42, 76]], 2.2, '#efeadb', '#2f8a4e');
    // Fruit carts by the gate.
    for (let i = 0; i < 3; i++) { const x = 13 + i * 3.4, z = -35.4; s.trim.add(UNIT_BOX, '#2f7d4b', M(x, 0.75, z, 0, 2.6, 0.25, 1.4)); for (const e of [-0.9, 0.9]) for (const f of [-0.6, 0.6]) s.trim.add(new THREE.TorusGeometry(0.38, 0.05, 6, 14), '#5a4634', M(x + e, 0.4, z + f)); for (let k = 0; k < (lite ? 16 : 46); k++) s.trim.add(new THREE.IcosahedronGeometry(0.13, 0), ['#e8862e', '#7fae3c', '#e9c23c'][i], M(x + (s.r() - 0.5) * 2.2, 1.08 + s.r() * 0.24, z + (s.r() - 0.5) * 1.1)); }
    s.flag(6, 6, 10); s.assembly(10, 26, Math.PI, 18, 8, UNIFORM, 1.55); s.people(26, 10, -36, 40, 4, [...UNIFORM, '#e9e6dc', '#d8687c']);
    for (let i = 0; i < 22; i++) s.park('bike', -24 + i * 1.05, 14, Math.PI / 2, ['#26282c', '#8c2323', '#2b4a7c'][i % 3]);
    for (const [x, z, h] of [[-16, 26, 12], [30, 20, 12], [34, 44, 11], [-18, 46, 10], [0, 0, 11], [20, 2, 9], [-38, 2, 10]]) s.plant(x, z, h);
    // The Perumal temple gateway that stands over this side of the town.
    s.kovil(-104, 52, 0, 2.6);
    s.block(box4(-10, -51, 76, 40), 0); // clear view of the gate and office from the street
    s.homes(190, 1.1); s.trees(110, 0.25, [5, 10]); s.traffic(22, 5);
    s.ground('#a4957a', (c, line) => { line(yard, true); c.fillStyle = '#b99a72'; c.fill(); });
    return s.finish();
}

/** SKY school, Meyyur: an L of long white corridors facing its assembly ground. */
export function buildSky(lite: boolean): Place {
    const s = new Site(lite, 165, 85);
    s.streets(skyRaw as unknown as Mapped[], width);
    s.ways.push({ p: [[-165, 118], [-96, 50], [-60, -40], [-48, -120], [-40, -165]], w: 4 }, { p: [[100, -165], [86, -116], [70, -88]], w: 5 });
    const look = { wall: '#eef0ea', trim: '#fbfbf6', rail: '#f6f7f1', recess: '#93a56b', door: '#5a6b3e' } as const;
    s.wing({ x: -24, z: -14, ry: 1.27, len: 90, depth: 11, floors: 3, fh: 3.6, front: 'columns', bay: 3.2, ...look });
    s.wing({ x: 22, z: 50, ry: Math.PI - 0.17, len: 62, depth: 12, floors: 3, fh: 3.6, front: 'columns', bay: 3.2, ...look });
    // Entrance tower in the corner: tiled canopies over blue glazing, and a raised porch.
    const T = M(-13, 0, 31, Math.PI * 0.72), t = (m: THREE.Matrix4) => T.clone().multiply(m);
    s.walls.add(UNIT_BOX, '#e9ddc6', t(M(0, 0, -4, 0, 15, 15.4, 13))); s.trim.add(UNIT_BOX, '#fbfbf6', t(M(0, 15.4, -4, 0, 16, 0.4, 14)));
    for (let f = 1; f < 4; f++) { s.pane.add(UNIT_BOX, '#3f7f9c', t(M(0, f * 3.6 + 1, 2.4, 0, 8.6, 2.3, 0.5))); for (let k = -3; k <= 3; k++) s.part.push(t(M(k * 1.4, f * 3.6 + 1, 2.7, 0, 0.1, 2.3, 0.12)), '#e9e6da'); s.tile.add(taper(11, 3.2, 10, 0.5, 0.9), '#c4705a', t(M(0, f * 3.6 + 3.4, 3.2))); }
    s.trim.add(UNIT_BOX, '#c4705a', t(M(0, 4.2, 8, 0, 13, 0.9, 9))); s.trim.add(UNIT_BOX, '#fbfbf6', t(M(0, 5.1, 8, 0, 13.4, 0.25, 9.4)));
    for (const e of [-1, 1]) for (const z of [5.5, 11.6]) s.part.push(t(M(e * 5.6, 0, z, 0, 0.7, 4.2, 0.7)), '#eae3d0');
    for (let i = 0; i < 5; i++) s.trim.add(UNIT_BOX, '#bdb8ab', t(M(0, 0, 12.6 + i * 0.4, 0, 12, 0.9 - i * 0.18, 0.42)));
    s.sign(t(M(0, 4.6, 12.62)), 11, 1.1, '#24397f', '#ffe9a6', [[1, 'SKY MATRIC HR. SEC. SCHOOL, MEYYUR']]);
    s.block(box4(-13, 31, 16, 30, Math.PI * 0.72));
    // Assembly on the sand, buses in line, hedge and flag.
    const F = Math.PI * 0.72, dir: V2 = [Math.sin(F), Math.cos(F)], side: V2 = [Math.cos(F), -Math.sin(F)];
    const P = (a: number, b: number): V2 => [-13 + dir[0] * a + side[0] * b, 31 + dir[1] * a + side[1] * b];
    for (const [a, b, c, r] of [[34, -24, 14, 9], [34, 24, 14, 9], [50, 0, 26, 12]]) { const p = P(a, b); s.assembly(p[0], p[1], F, c, r, ['#8fa6cf', '#e9ebf2', '#31456f'], 1.55); }
    { const p = P(21, 0); s.flag(p[0], p[1], 10, F); }
    const yard: V2[] = [[-16, -58], [40, -78], [66, -52], [44, 30], [2, 40], [-22, 20]];
    s.block(yard, 0);
    for (let i = 0; i < 14; i++) s.park('bus', 46 + i * 0.9, -62 + i * 5.4, 0.25, i % 5 === 4 ? '#e9e6da' : '#f2b81c');
    for (let i = 0; i < 9; i++) { const u = -38 + i * 9; s.plant(-24 + Math.cos(1.27) * u + 9.5, -14 - Math.sin(1.27) * u + 2, 5 + s.r() * 2); }
    for (let i = 0; i < 6; i++) s.plant(2 + i * 9, 39 - i * 1.5, 5 + s.r() * 2);
    s.trees(330, 0.12, [6, 12], (x, z) => (x > 40 && x < 140 && z > -110 && z < 20 && Math.sin(x * 0.05) + Math.cos(z * 0.06) > -0.3) || (z < -92 && x > -20), 1.5);
    s.trees(70, 0.3, [5, 9]);
    s.homes(12, 0.6, (x) => x < -70);
    s.people(20, ...P(24, 10), 30, 8, ['#8fa6cf', '#d2465a', '#e9ebf2']);
    s.ground('#98985c', (c, line) => {
        fields(c, s.r, 170, -0.18, ['#8aa04c', '#a3a45a', '#6f9440', '#b7a36a', '#9a9350', '#b99c6c'], (x, z) => Math.hypot(x - 14, z + 8) < 74);
        line(yard, true); c.fillStyle = '#e0c89c'; c.fill();
    }, true);
    return s.finish();
}
