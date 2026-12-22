import * as THREE from 'three';
import raw from '../data/jipmer.json';
import { M, Place, UNIT_BOX, V2, V3, rectOf } from '../kit';
import { Mapped, Site, Style, box4, taper } from './parts';

/**
 * JIPMER, Puducherry. Every block stands on its mapped footprint, courtyards
 * included; storey counts and finishes follow photographs. The main gate is
 * modelled in full on its mapped 33 m span.
 */
const data = raw as unknown as Mapped[];

const WHITE: Style = { wall: '#ecebe4', trim: '#f7f6f1', bay: 4, win: [2, 1.5, 1], shade: true, band: '#d6d8d4' };
const BLUE: Style = { ...WHITE, band: '#4f86c0', pane: '#2f6f9c', pier: 0.5 };
const BRICK: Style = { wall: '#9c5747', trim: '#efece4', bay: 3.4, win: [1.7, 1.6, 0.9], pier: 0.9, band: '#efece4' };
const ROSE: Style = { wall: '#e6c3ae', trim: '#f4ece2', bay: 4.2, win: [2.2, 1.6, 0.9], shade: true, band: '#d9a78f' };
const PLAIN: Style = { wall: '#dfd9c8', trim: '#eee9db', bay: 4.5, win: [1.6, 1.3, 1], shade: true };

export function buildJipmer(lite: boolean): Place {
    const s = new Site(lite, 245, 31);
    const road = (h: string) => ({ primary: 11, trunk: 12, secondary: 10, tertiary: 9, service: 6, residential: 6, unclassified: 6 } as Record<string, number>)[h] ?? 0;
    s.streets(data, road);

    for (const f of data) if (f.k === 'b' && f.n !== 'JIPMER Main Gate') {
        const n = f.n ?? '', q = rectOf(f.p), big = q.long * q.short;
        if (/^Casualty/.test(n)) s.facade(f.p, 6, 3.7, { ...WHITE, bay: 3, win: [1.9, 1.5, 1], pier: 1.1, pierColor: '#f3f2ec' });
        else if (/Hospital Block/.test(n)) s.facade(f.p, 4, 3.8, WHITE, { holes: f.i });
        else if (/Super Spec/.test(n)) s.facade(f.p, 5, 3.9, BLUE, { holes: f.i });
        else if (/Institute Block/.test(n)) s.facade(f.p, 5, 3.6, BRICK);
        else if (/Women and/.test(n)) s.facade(f.p, 5, 3.7, ROSE);
        else if (/General OPD|Screening/.test(n)) s.facade(f.p, 3, 4, WHITE, { holes: f.i });
        else if (big > 90) s.facade(f.p, /House/.test(n) ? 3 : big > 900 ? 2 : 1, 3.6, f.id % 3 ? PLAIN : WHITE, { holes: f.i });
    }

    // Emergency entrance: raised centre bay with its red-cross board.
    const cas = data.find((f) => /^Casualty/.test(f.n ?? ''))!, cq = rectOf(cas.p);
    const front = Math.atan2(-1, 0.62);
    const face = M(cq.x + Math.sin(front) * 21, 0, cq.z + Math.cos(front) * 21, front), F = (m: THREE.Matrix4) => face.clone().multiply(m);
    s.walls.add(UNIT_BOX, '#f1f0ea', F(M(0, 0, -5, 0, 13, 27.5, 12)));
    for (let i = 0; i < 7; i++) for (const u of [-4, 0, 4]) { s.part.push(F(M(u, 2.5 + i * 3.4, 1.1, 0, 3.2, 2.1, 0.3)), '#d4dadb'); s.glass.push(F(M(u, 2.6 + i * 3.4, 1.2, 0, 2.9, 1.9, 0.3)), '#35556a'); }
    s.sign(F(M(0, 26, 1.3)), 12, 2.2, '#ffffff', '#c2262d', [[1, '✚ EMERGENCY']]);
    s.trim.add(UNIT_BOX, '#2f7fc0', F(M(0, 4, 5, 0, 26, 0.5, 9)));
    for (const u of [-12, -4, 4, 12]) s.part.push(F(M(u, 0, 9, 0, 0.5, 4, 0.5)), '#f4f4f0');
    for (const u of [-7, 7]) s.park('car', cq.x + Math.sin(front) * 34 + u * Math.cos(front), cq.z + Math.cos(front) * 34 - u * Math.sin(front), front, '#ffffff');

    // Blue screen wall of the general outpatient block.
    const opd = data.find((f) => f.n === 'General OPD')!;
    for (let i = 0, p = opd.p; i < p.length - 1; i++) {
        const dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1], len = Math.hypot(dx, dz);
        if (len < 30) continue;
        for (const e of [-1, 1]) { const W = M((p[i][0] + p[i + 1][0]) / 2, 0, (p[i][1] + p[i + 1][1]) / 2, -Math.atan2(dz, dx) + (e < 0 ? Math.PI : 0)); s.trim.add(UNIT_BOX, '#5c86b8', W.clone().multiply(M(0, 1.2, 0.25, 0, len - 1, 5.4, 0.2))); for (let u = -len / 2 + 1.4; u < len / 2 - 1; u += 1.1) for (let v = 0; v < 5; v++) s.part.push(W.clone().multiply(M(u, 1.45 + v * 1.03, 0.36, 0, 0.62, 0.62, 0.1)), '#24405f'); }
    }

    /* ---------- the main gate ---------- */
    const gate = data.find((f) => f.n === 'JIPMER Main Gate')!, gq = rectOf(gate.p);
    let ry = gq.ry; if (Math.sin(ry) > 0) ry += Math.PI; // face the highway, to the west
    const G = M(gq.x, 0, gq.z, ry), g = (m: THREE.Matrix4) => G.clone().multiply(m);
    const cream = '#ece6d4', shade = '#cfc7b1', half = 16;
    const pt = (u: number, y: number, z: number): V3 => { const v = new THREE.Vector3(u, y, z).applyMatrix4(G); return [v.x, v.y, v.z]; };
    const roof = (u: number) => 6.4 + 2.7 * (1 - (u / half) ** 2);
    const sheet = (f: (t: number) => [number, number], z0: number, z1: number, color: string, n = 20) => {
        const rows: V3[][] = [];
        for (let i = 0; i <= n; i++) { const [u, y] = f(i / n); rows.push([pt(u, y, z0), pt(u, y, (z0 + z1) / 2), pt(u, y, z1)]); }
        s.trim.sheet(rows, color, 0.12);
    };
    // Shallow arched canopy, with a deep white fascia front and back.
    sheet((t) => [-half + 2 * half * t, roof(-half + 2 * half * t)], -4.2, 4.2, cream);
    sheet((t) => [-half + 2 * half * t, roof(-half + 2 * half * t) - 0.9], -4, 4, shade);
    // Two ribs that lean together at the middle and flare out above and below.
    const rib = (y: number) => (y < 4.1 ? 0.45 + 2.9 * (1 - y / 4.1) ** 1.5 : 0.45 + 12.3 * ((y - 4.1) / 3.6) ** 1.55);
    for (const z of [-4.1, 4.1]) {
        const band = (a: (t: number) => [number, number], b: (t: number) => [number, number], color: string, dz = 0) => {
            const rows: V3[][] = [];
            for (let i = 0; i <= 24; i++) { const p = a(i / 24), q = b(i / 24); rows.push([pt(p[0], p[1], z + dz), pt(q[0], q[1], z + dz)]); }
            s.trim.sheet(rows, color, 0.1);
        };
        band((t) => [-half + 2 * half * t, roof(-half + 2 * half * t) + 0.15], (t) => [-half + 2 * half * t, roof(-half + 2 * half * t) - 1], cream);
        const out = Math.sign(z) * 0.15;
        for (const e of [-1, 1]) band((t) => { const y = t * 7.4; return [e * rib(y), y]; }, (t) => { const y = t * 7.4; return [e * (rib(y) + 0.75 + t * 0.5), Math.max(0, y - t * 0.9)]; }, '#f4efe0', out);
        // Panel between the ribs above, granite with the name below.
        band((t) => [-rib(4.2 + t * 3.4), 4.2 + t * 3.4], (t) => [rib(4.2 + t * 3.4), 4.2 + t * 3.4], '#ddd6c4', out * 0.4);
        band((t) => [-rib(t * 4.2), t * 4.2], (t) => [rib(t * 4.2), t * 4.2], '#85868a', out * 0.4);
    }
    for (const back of [0, Math.PI]) {
        const B = G.clone().multiply(M(0, 0, 0, back));
        s.sign(B.clone().multiply(M(0, 1.35, 4.35)), 3, 2, '#7b7d82', '#ffffff', [[1, 'ஜிப்மர்'], [1, 'जिपमेर'], [1, 'JIPMER']]);
        s.trim.add(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 28).rotateX(Math.PI / 2), '#ffffff', B.clone().multiply(M(0, 6.9, 4.45)));
        s.trim.add(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 28).rotateX(Math.PI / 2), '#e8b93c', B.clone().multiply(M(0, 6.9, 4.47)));
    }
    s.sign(g(M(0, 11.7, 0)), 27, 3.5, '#23479b', '#ffffff', [[1, 'ஜவஹர்லால் மருத்துவ முதுகலை பட்டப்படிப்பு மற்றும் ஆராய்ச்சி நிறுவனம், புதுச்சேரி'], [1, 'जवाहरलाल स्नातकोत्तर आयुर्विज्ञान शिक्षा एवं अनुसंधान संस्थान, पुदुच्चेरी'], [0.85, 'JAWAHARLAL INSTITUTE OF POSTGRADUATE MEDICAL EDUCATION AND RESEARCH, PUDUCHERRY']], true);
    for (const u of [-9, -3, 3, 9]) for (const z of [-0.3, 0.3]) s.rod.push(g(M(u, 9.6, z, 0, 0.09, 4, 0.09)), '#5a6068');
    // Flat side canopies on paired columns.
    for (const e of [-1, 1]) {
        s.trim.add(taper(11, 8, 11.6, 9, 0.9), cream, g(M(e * 20.5, 5.6, 0)));
        for (const u of [17.5, 24]) for (const z of [-2.6, 2.6]) s.part.push(g(M(e * u, 0, z, 0, 0.7, 5.7, 0.9)), '#f4efe0');
        s.part.push(g(M(e * 24, 0, 0, 0, 3, 3, 4)), '#d6cdb8');
        for (let k = 0; k < 18; k++) s.rod.push(g(M(e * (4.6 + k * 0.62), 0.9, -3.4, 0, 0.04, 1.8, 0.04)), '#20262c');
    }
    s.block(box4(gq.x, gq.z, 52, 12, ry));
    s.block(box4(gq.x + Math.sin(ry) * 24, gq.z + Math.cos(ry) * 24, 46, 40, ry), 0);

    // Avenue of royal palms inside the gate, and shade trees between the blocks.
    const inward = [Math.sin(ry + Math.PI), Math.cos(ry + Math.PI)], across = [Math.cos(ry), -Math.sin(ry)];
    for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const x = gq.x + inward[0] * (16 + i * 9) + across[0] * e * 9.5, z = gq.z + inward[1] * (16 + i * 9) + across[1] * e * 9.5; if (s.free([x, z] as V2, 0.6)) s.plant(x, z, 11, true); }
    s.trees(520, 0.16, [7, 14]);
    s.traffic(26);
    s.people(26, gq.x, gq.z, 34, 14, ['#f4f2ea', '#2f5fa8', '#c8425a', '#e6b83c'], 1.65, ry);
    s.people(24, cq.x + Math.sin(front) * 32, cq.z + Math.cos(front) * 32, 26, 8, ['#ffffff', '#3f7f8c', '#d8687c'], 1.65, front);
    s.ground('#7f8f55');
    return s.finish();
}
