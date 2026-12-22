import * as THREE from 'three';
import raw from '../data/arunai.json';
import { M, Place, UNIT_BOX, V2, V3, rectOf, span } from '../kit';
import { Mapped, Site, Style, box4 } from './parts';

/**
 * Arunai Engineering College. Blocks stand on their mapped footprints; the
 * pink colonnaded front, glass rotunda and gateway follow photographs.
 */
const data = raw as unknown as Mapped[];
const PINK = '#e59a8c', DEEP = '#cf6f68', WHITE = '#f8f3ec';
const BLOCK: Style = { wall: DEEP, trim: WHITE, bay: 3.8, win: [2.2, 1.5, 1], pier: 0.6, pierColor: WHITE, band: '#f0c9bd', shade: false };

export function buildArunai(lite: boolean): Place {
    const s = new Site(lite, 195, 96);
    s.streets(data, (h) => ({ trunk: 11, primary: 11, secondary: 9, tertiary: 7, service: 7, residential: 5, unclassified: 5 } as Record<string, number>)[h] ?? 0);
    const CIRCLE: V2 = [23, -12];

    for (const f of data) if (f.k === 'b') {
        const q = rectOf(f.p), big = q.long * q.short;
        if (f.id === 799142467) {
            // The front block: one tall storey, white half-columns between dark windows.
            s.facade(f.p, 1, 6.6, { wall: PINK, trim: WHITE, bay: 3.3, win: [1.9, 3.6, 1.3], pier: 0.7, pierColor: WHITE, band: WHITE, parapet: 1.5, frame: PINK });
        } else if (f.id === 799142472) continue;
        else if (f.id === 799142470) {
            // Workshop hall under one broad sheeted roof.
            s.facade(f.p, 2, 4, { ...BLOCK, parapet: 0.2 }); s.roof(M(q.x, 8.3, q.z, q.ry), q.long + 2, q.short + 2, 4.6, '#c4ccd2');
        } else if (f.id === 799142474) { s.facade(f.p, 1, 4, { ...BLOCK, wall: '#efe5d5' }); s.tile.add(new THREE.ConeGeometry(17, 6, 8), '#b46a52', M(q.x, 7.6, q.z, 0.4)); }
        else if (big > 60) s.facade(f.p, /^79914246[68]|799142471/.test(String(f.id)) ? 3 : big > 900 ? 3 : 2, 3.7, BLOCK, { holes: f.i });
    }

    /* Portico: six white columns, pediment and steps, facing the lawn. */
    const P = M(-9.5, 0, -11, Math.PI / 2), p = (m: THREE.Matrix4) => P.clone().multiply(m);
    s.trim.add(UNIT_BOX, '#cfc6bb', p(M(0, 0, 0, 0, 19, 1.1, 10)));
    s.walls.add(UNIT_BOX, PINK, p(M(0, 1, -5, 0, 17, 6.4, 4)));
    s.pane.add(UNIT_BOX, '#26343c', p(M(0, 1.1, -2.9, 0, 11, 4.4, 0.4)));
    for (let i = 0; i < 6; i++) { const u = -7.5 + i * 3; s.trim.add(new THREE.CylinderGeometry(0.36, 0.44, 5.2, 16).translate(0, 2.6, 0), WHITE, p(M(u, 1.4, 3.4))); for (const y of [1.1, 6.5]) s.trim.add(UNIT_BOX, WHITE, p(M(u, y, 3.4, 0, 1.15, 0.35, 1.15))); }
    s.trim.add(UNIT_BOX, WHITE, p(M(0, 6.8, 0.2, 0, 18, 0.9, 8.6)));
    s.trim.add(UNIT_BOX, PINK, p(M(0, 7.25, 0.2, 0, 18.05, 0.3, 8.65)));
    const tri = (w: number, h: number, d: number) => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w, 0), new THREE.Vector2(w, 0), new THREE.Vector2(0, h)]), { depth: d, bevelEnabled: false });
    s.trim.add(tri(9.4, 3.5, 8.8), WHITE, p(M(0, 7.7, -4.2))); s.trim.add(tri(7.4, 2.5, 0.2), PINK, p(M(0, 8.05, 4.55)));
    s.trim.add(new THREE.CylinderGeometry(0.75, 0.75, 0.25, 20).rotateX(Math.PI / 2), '#e3b84a', p(M(0, 8.95, 4.75)));
    for (let i = 0; i < 6; i++) s.trim.add(UNIT_BOX, i % 2 ? '#d9908a' : '#ece3d8', p(M(0, 0, 5.2 + i * 0.5, 0, 17, 1 - i * 0.17, 0.52)));
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const a = p(M(e * 8.4, 1.8 - i * 0.17, 5 + i * 0.5)), v = new THREE.Vector3().setFromMatrixPosition(a); s.rod.push(span([v.x, v.y - 1, v.z], [v.x, v.y + 0.2, v.z], 0.05), '#e8e6e0'); }

    /* Glass rotunda with the ringed turret, by the south drive. */
    const R: V2 = [-13, 78], H = 12.5, rot = (r: number, h: number, c: string, y: number, seg = 40) => s.trim.add(new THREE.CylinderGeometry(r, r, h, seg).translate(0, h / 2, 0), c, M(R[0], y, R[1]));
    s.block(box4(R[0], R[1], 38, 34));
    s.facade(box4(R[0], R[1] + 9, 38, 16, 0.12), 3, 3.9, { ...BLOCK, wall: '#e9e4d9', pierColor: '#d8d2c4', pane: '#2c6f8c' });
    s.pane.add(new THREE.CylinderGeometry(11, 11, H, 40).translate(0, H / 2, 0), '#2a7ba0', M(R[0], 0.6, R[1]));
    rot(11.5, 0.6, '#a9a49a', 0); rot(11.6, 0.9, WHITE, H + 0.6); rot(4.6, 2.8, WHITE, H + 1.5, 28); rot(5.6, 0.4, '#dfe5e6', H + 4.3, 28); rot(5.1, 0.35, '#8fb9c9', H + 4.9, 28);
    s.trim.cyl(R[0], H + 5.2, R[1], 3.6, 0.3, 1.8, '#dfe5e6', 24);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; s.rod.push(span([R[0] + Math.cos(a) * 11.05, 0.6, R[1] + Math.sin(a) * 11.05], [R[0] + Math.cos(a) * 11.05, H + 0.6, R[1] + Math.sin(a) * 11.05], 0.07), '#dfe9ec'); }
    for (const y of [3.7, 6.8, 9.9]) { const g = new THREE.TorusGeometry(11.06, 0.08, 6, 48).rotateX(Math.PI / 2); s.trim.add(g, '#dfe9ec', M(R[0], y, R[1])); }

    /* Roadside gateway: a pale arch with a crested top on brown pillars. */
    const G = M(125, 0, -21, Math.PI / 2 - 0.05), g = (m: THREE.Matrix4) => G.clone().multiply(m);
    const arc = (u: number) => 7.2 + 3.4 * Math.sqrt(Math.max(0, 1 - (u / 9.4) ** 2));
    for (const z of [-0.6, 0.6]) { const rows: V3[][] = []; for (let i = 0; i <= 30; i++) { const u = -9 + i * 0.6, a = new THREE.Vector3(u, arc(u) - 0.9 + 0.1, z).applyMatrix4(G), b = new THREE.Vector3(u, arc(u) + 1.2 + Math.max(0, 1.7 - Math.abs(u) * 0.9) + 0.22 * Math.abs(Math.sin(u * 2.6)), z).applyMatrix4(G); rows.push([[a.x, a.y, a.z], [b.x, b.y, b.z]]); } s.trim.sheet(rows, '#e9c6d0', 0.12); }
    s.sign(g(M(0, arc(0) + 0.1, 0.72)), 9.6, 1, '#f6eef0', '#8c2f55', [[1, 'ARUNAI ENGINEERING COLLEGE']]);
    s.sign(g(M(0, arc(0) + 0.1, -0.72, Math.PI)), 9.6, 1, '#f6eef0', '#8c2f55', [[1, 'அருணை பொறியியல் கல்லூரி']]);
    for (const e of [-1, 1]) { s.part.push(g(M(e * 9, 0, 0, 0, 1.5, 7.3, 1.5)), '#8d5a4a'); s.trim.add(UNIT_BOX, WHITE, g(M(e * 9, 7.3, 0, 0, 2.1, 0.5, 2.1))); s.part.push(g(M(e * 3.4, 0, 0, 0, 0.8, 3.2, 0.8)), '#8d5a4a'); s.trim.add(new THREE.SphereGeometry(0.42, 12, 8), WHITE, g(M(e * 3.4, 3.6, 0))); for (let i = 0; i < 12; i++) s.part.push(g(M(e * (0.3 + i * 0.24), 0.1, 0, 0, 0.05, 2.2, 0.05)), '#2c3034'); }
    s.block(box4(125, -21, 4, 22)); s.wall([[125, -31], [112, -86], [96, -132]], 1.8, '#e6c3b8', '#8d5a4a'); s.wall([[126, -11], [143, 52], [154, 98]], 1.8, '#e6c3b8', '#8d5a4a');

    /* The lawn circle, clipped hedges and tall ashoka trees. */
    s.block(Array.from({ length: 20 }, (_, i) => [CIRCLE[0] + Math.cos(i * 0.314) * 27, CIRCLE[1] + Math.sin(i * 0.314) * 27] as V2), 0);
    const hedge = (r: number, n: number, h: number, c: string) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; s.part.push(M(CIRCLE[0] + Math.cos(a) * r, 0, CIRCLE[1] + Math.sin(a) * r, -a, 0.9, h, (Math.PI * 2 * r) / n), c); } };
    hedge(24, 64, 0.8, '#8a9a34'); hedge(12, 36, 0.55, '#4f7a34');
    for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.26, x = CIRCLE[0] + Math.cos(a) * 21, z = CIRCLE[1] + Math.sin(a) * 21; s.trim.add(new THREE.ConeGeometry(1.15, 8.5, 9).translate(0, 5, 0), i % 2 ? '#3f6a30' : '#4b7838', M(x, 0, z)); s.trim.cyl(x, 0, z, 0.2, 0.2, 1, '#6b4a33', 6); }
    s.flag(CIRCLE[0], CIRCLE[1], 12);

    s.trees(430, 0.22, [7, 13], (x) => x < 140);
    s.homes(70, 0.7, (x) => x > 140 || x < -140);
    s.traffic(26);
    for (let i = 0; i < 6; i++) s.park('bus', 60 + i * 0.5, 40 + i * 4.2, 0.1, '#f2b81c');
    s.people(46, 6, -11, 18, 40, ['#5f86b8', '#d2465a', '#f2efe6', '#3f7f6a', '#e6b33a'], 1.7); s.people(24, 112, -20, 14, 10, ['#5f86b8', '#f2efe6', '#d2465a'], 1.7);
    s.ground('#8c9455', (c) => { c.beginPath(); c.arc(CIRCLE[0], CIRCLE[1], 31.5, 0, 7); c.fillStyle = '#5b5d60'; c.fill(); c.beginPath(); c.arc(CIRCLE[0], CIRCLE[1], 24.6, 0, 7); c.fillStyle = '#6f9a44'; c.fill(); });
    return s.finish();
}
