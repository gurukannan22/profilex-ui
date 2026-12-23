import * as THREE from 'three';
import hillData from './data/arunachala.json';
import { STOPS, lonAt, sideOf } from './stops';
import { Geo, Inst, M, NOISE, UNIT_BOX, UNIT_CYL, V3, palmTemplate, rng, shared, span, surface, treeTemplate, water } from './kit';
import { coachTemplate } from './places/central';
import { flame } from './lamps';

export const R = 120;
/** Height of the flat table each place stands on. */
export const TABLE = 117.6;
const FLAT = 34, LAT = THREE.MathUtils.degToRad(19.4);
const RAIL_R = R + 0.35;

/** Position on the sphere: track runs along the equator (lat 0). */
export function dirAt(lon: number, lat: number, out = new THREE.Vector3()) {
    return out.set(Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat));
}

/** Matrix taking a place's metres (x east, y up, z south) onto the planet. */
export function placeMatrix(i: number) {
    const s = STOPS[i], lon = THREE.MathUtils.degToRad(lonAt(i));
    const up = dirAt(lon, LAT * sideOf(i)), east = new THREE.Vector3(Math.cos(lon), 0, -Math.sin(lon));
    const south = new THREE.Vector3().crossVectors(east, up);
    return new THREE.Matrix4().makeBasis(east, up, south)
        .setPosition(up.clone().multiplyScalar(TABLE))
        .multiply(M(0, 0, 0, THREE.MathUtils.degToRad(s.yaw + (sideOf(i) < 0 ? 180 : 0)), s.scale));
}

const centres = STOPS.map((_, i) => dirAt(THREE.MathUtils.degToRad(lonAt(i)), LAT * sideOf(i)));

function hash(x: number, y: number, z: number) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x: number, y: number, z: number) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    let a = x - i, b = y - j, c = z - k;
    a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
    const l = (p: number, q: number, t: number) => p + (q - p) * t;
    return l(
        l(l(hash(i, j, k), hash(i + 1, j, k), a), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b),
        l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), a), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), a), b), c);
}
const fbm = (d: THREE.Vector3, f: number) => noise(d.x * f + 9, d.y * f + 5, d.z * f + 7) * 0.55 + noise(d.x * f * 2.1, d.y * f * 2.1, d.z * f * 2.1) * 0.3 + noise(d.x * f * 4.3, d.y * f * 4.3, d.z * f * 4.3) * 0.15;
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const A0 = Math.atan(FLAT / TABLE), A1 = A0 + 0.06;
/** Blends a surface into the flat table under each place. */
function flatten(dir: THREE.Vector3, r: number, drop = 0) {
    for (let i = 0; i < centres.length; i++) {
        const c = dir.dot(centres[i]);
        if (c < 0.9) continue;
        const a = Math.acos(Math.min(1, c)), w = 1 - smooth(A0, A1, a);
        if (w > 0) r += ((TABLE - drop) / c - r) * w;
    }
    return r;
}

export function terrain(dir: THREE.Vector3) {
    const n = fbm(dir, 2.6);
    let h = (n - 0.44) * 15;
    h = h > 0 ? 0.35 + h * 0.75 : h * 1.3;
    const m = smooth(0.56, 0.75, n) * noise(dir.x * 22, dir.y * 22, dir.z * 22);
    h += m * 4;
    // Dry land around each place, so its surroundings hide the lowered water sheet.
    for (let i = 0; i < centres.length; i++) {
        const c = dir.dot(centres[i]);
        if (c > 0.8) h += (Math.max(h, 0.7) - h) * (1 - smooth(A1 + 0.08, A1 + 0.18, Math.acos(Math.min(1, c))));
    }
    let r = flatten(dir, R + h, 0.07);
    // Railway embankment.
    const lat = Math.abs(Math.asin(dir.y));
    r += (RAIL_R - 0.42 - r) * (1 - smooth(0.012, 0.045, lat));
    return r;
}

function cubeSphere(n: number, radius: (d: THREE.Vector3) => number, paint?: (d: THREE.Vector3, r: number, c: THREE.Color) => void) {
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const d = new THREE.Vector3(), c = new THREE.Color();
    const faces: [V3, V3, V3][] = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
    for (const [f, u, v] of faces) {
        const base = pos.length / 3;
        for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
            const a = Math.tan(((i / n) * 2 - 1) * (Math.PI / 4)), b = Math.tan(((j / n) * 2 - 1) * (Math.PI / 4));
            d.set(f[0] + u[0] * a + v[0] * b, f[1] + u[1] * a + v[1] * b, f[2] + u[2] * a + v[2] * b).normalize();
            const r = radius(d);
            pos.push(d.x * r, d.y * r, d.z * r);
            if (paint) { paint(d, r, c); col.push(c.r, c.g, c.b); }
            if (i < n && j < n) { const q = base + j * (n + 1) + i; idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); }
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (paint) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
}

const C = (h: string) => new THREE.Color(h);
const SAND = C('#d9bd86'), GRASS = C('#7f9a4a'), PADDY = C('#a2b552'), DRY = C('#b89a5e'), ROCK = C('#8d7d6c'), DEEP = C('#2c5a5e'), FOREST = C('#4d7038');

const pointOnTrack = (lon: number, off = 0, up = 0) => dirAt(lon, off / R).multiplyScalar(RAIL_R + up);

export function buildPlanet(lite: boolean) {
    const group = new THREE.Group();
    const plain = surface('far');
    const land = new THREE.Mesh(cubeSphere(lite ? 110 : 190, terrain, (d, r, c) => {
        const h = r - R, n = noise(d.x * 9, d.y * 9, d.z * 9), k = noise(d.x * 40, d.y * 40, d.z * 40);
        c.copy(GRASS).lerp(PADDY, smooth(0.45, 0.6, n)).lerp(DRY, smooth(0.62, 0.74, noise(d.x * 6 + 4, d.y * 6, d.z * 6)));
        c.lerp(FOREST, smooth(2.2, 3.6, h) * 0.8).lerp(ROCK, smooth(4.6, 7, h));
        c.lerp(SAND, 1 - smooth(-0.3, 0.7, h)).lerp(DEEP, 1 - smooth(-3.2, -0.9, h));
        c.multiplyScalar(0.86 + 0.28 * k);
    }), surface('earth'));
    land.receiveShadow = true;
    group.add(land);

    // One sheet of water for the whole planet, lowered under each place.
    group.add(water(cubeSphere(lite ? 60 : 96, (d) => {
        let r = R - 0.9;
        for (let i = 0; i < centres.length; i++) {
            const k = d.dot(centres[i]);
            if (k > 0.8) r = Math.min(r, TABLE - 3 + (r - TABLE + 3) * smooth(A1 + 0.02, A1 + 0.16, Math.acos(Math.min(1, k))));
        }
        return r;
    }), '#1e6c80', 1.2));

    group.add(buildHill(lite));

    // Woods, palms and farmhouses between the stops.
    const r = rng(3), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
    const tree = new Inst(treeTemplate(1, false), surface('leaf')), palm = new Inst(palmTemplate(false), surface('leaf')), hut = new Inst(UNIT_BOX, plain), roofG = new Geo();
    roofG.taper(0, 0, 0, 1.25, 1.25, 1.25, 0.1, 0.55, '#ffffff');
    const roof = new Inst(roofG.template(), plain);
    const put = (h: number, sx: number, sy: number, sz: number, lift = 0) => {
        q.setFromUnitVectors(up, d).multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * 6.28));
        return new THREE.Matrix4().compose(d.clone().multiplyScalar(h + lift), q.clone(), new THREE.Vector3(sx, sy, sz));
    };
    const total = lite ? 1500 : 3400;
    for (let i = 0; i < total * 3 && tree.count + palm.count < total; i++) {
        d.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
        if (d.lengthSq() > 1 || d.lengthSq() < 0.01) continue;
        // Every other try lands beside the line, so the ride passes through greenery.
        if (i % 2) dirAt(r() * 6.28, (r() < 0.5 ? -1 : 1) * (0.03 + r() * r() * 0.22), d);
        d.normalize();
        const lat = Math.asin(d.y);
        if (Math.abs(lat) < 0.028 || centres.some((c) => d.dot(c) > Math.cos(A1 + 0.012))) continue;
        const h = terrain(d) - R;
        if (h < 0.15 || fbm(d, 7) < (i % 2 ? 0.34 : 0.44) + r() * 0.12) continue;
        if (h < 1.2 && r() < 0.6) palm.push(put(R + h, 2.4, 2.3 + r() * 1.3, 2.4));
        else { const s = 1.5 + r() * 1.3; tree.push(put(R + h - 0.05, s, s * (0.9 + r() * 0.35), s), ['#e3ecc9', '#cddcae', '#b6cd9b', '#f0eac4'][i % 4]); }
    }
    for (let v = 0; v < 46; v++) {
        const lon = r() * 6.28, lat = (r() < 0.5 ? -1 : 1) * (0.06 + r() * r() * 0.5);
        for (let i = 0; i < 9; i++) {
            dirAt(lon + (r() - 0.5) * 0.07, lat + (r() - 0.5) * 0.06, d);
            if (centres.some((c) => d.dot(c) > Math.cos(A1 + 0.012)) || Math.abs(Math.asin(d.y)) < 0.03) continue;
            const h = terrain(d);
            if (h < R + 0.3) continue;
            const w = 0.8 + r() * 0.6, l = 0.7 + r() * 0.5, m = put(h - 0.1, w, l, w * 0.8);
            hut.push(m, ['#efe4cf', '#e2c49a', '#c9d6d6', '#e9b9a0'][i % 4]);
            roof.push(m.clone().multiply(M(0, 1, 0)), i % 3 ? '#b4553a' : '#8c5a3c');
        }
    }
    group.add(tree.build(), palm.build(), hut.build(), roof.build());

    // Railway: ballast, sleepers, rails and overhead line.
    const line = new Geo();
    const N = lite ? 360 : 720;
    const ring = (a: number, b: number, h: number, color: string) => {
        const rows: V3[][] = [];
        for (let i = 0; i <= N; i++) { const lon = (i / N) * Math.PI * 2; rows.push([a, b].map((o) => pointOnTrack(lon, o, h).toArray() as V3)); }
        line.sheet(rows, color, 0.03);
    };
    ring(-0.95, 0.95, -0.24, '#8b8378');
    const sleepers = new Inst(UNIT_BOX, plain, false), rods = new Inst(UNIT_CYL, surface('metal'));
    const basis = (lon: number, o: number, h: number) => {
        const u = dirAt(lon, 0), e = new THREE.Vector3(Math.cos(lon), 0, -Math.sin(lon));
        return new THREE.Matrix4().makeBasis(e, u, new THREE.Vector3().crossVectors(e, u)).setPosition(pointOnTrack(lon, o, h));
    };
    const ns = lite ? 900 : 1500;
    for (let i = 0; i < ns; i++) sleepers.push(basis((i / ns) * Math.PI * 2, 0, -0.22).multiply(M(0, 0, 0, 0, 0.13, 0.07, 1.15)), '#6f675c');
    for (const o of [-0.34, 0.34]) for (let i = 0; i < N; i++)
        rods.push(span(pointOnTrack((i / N) * Math.PI * 2, o, -0.1).toArray() as V3, pointOnTrack(((i + 1) / N) * Math.PI * 2, o, -0.1).toArray() as V3, 0.035), '#c9ccce');
    const masts = 150;
    for (let i = 0; i < masts; i++) {
        const a = (i / masts) * Math.PI * 2, b = ((i + 1) / masts) * Math.PI * 2;
        const P = (l: number, o: number, h: number) => pointOnTrack(l, o, h).toArray() as V3;
        rods.push(span(P(a, -0.85, -0.3), P(a, -0.85, 1.65), 0.03), '#a9b0b4');
        rods.push(span(P(a, -0.85, 1.5), P(a, 0, 1.38), 0.018), '#a9b0b4');
        rods.push(span(P(a, 0, 1.38), P((a + b) / 2, 0, 1.3), 0.008), '#5b5550');
        rods.push(span(P((a + b) / 2, 0, 1.3), P(b, 0, 1.38), 0.008), '#5b5550');
    }
    group.add(line.build(plain, false), sleepers.build(), rods.build());

    return { group, train: buildTrain(basis), clouds: buildClouds() };
}

/** Arunachala from elevation tiles, at a fifth of the temple's scale. */
function buildHill(lite: boolean) {
    const { n, size, h } = hillData as { n: number; size: number; h: number[] };
    const i = STOPS.findIndex((s) => s.id === 'temple');
    const place = placeMatrix(i), k = 0.2;
    // Summit offset from the data centre, and where it stands beside the temple.
    const at: [number, number] = [-262, -262];
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const v = new THREE.Vector3(), dir = new THREE.Vector3(), c = new THREE.Color();
    const inv = centres[i];
    const spots: { p: THREE.Vector3; s: number }[] = [];
    const r = rng(8);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        const e = (b / (n - 1) - 0.5) * size, s = (a / (n - 1) - 0.5) * size;
        const d = Math.hypot(e, s) / (size / 2);
        v.set(at[0] + e * k, 0, at[1] + s * k).applyMatrix4(place);
        dir.copy(v).normalize();
        const flat = Math.acos(Math.min(1, dir.dot(inv))), ground = terrain(dir);
        const raw = Math.max(0, h[a * n + b] - 205) * k * STOPS[i].scale;
        const rise = raw * (1 - smooth(0.72, 0.98, d)) * smooth(A0 - 0.035, A0 + 0.05, flat);
        const y = ground + rise - (rise < 0.06 ? 0.5 : 0);
        pos.push(dir.x * y, dir.y * y, dir.z * y);
        const z = noise(e * 0.012, s * 0.012, 3);
        c.copy(FOREST).lerp(DRY, smooth(0.4, 0.75, z)).lerp(ROCK, smooth(3, 9, rise) * 0.55 + smooth(0.55, 0.8, noise(e * 0.03, 7, s * 0.03)) * 0.4).multiplyScalar(0.8 + 0.4 * noise(e * 0.06, 1, s * 0.06));
        col.push(c.r, c.g, c.b);
        if (rise > 0.3 && r() < 0.7 * (1 - smooth(5, 12, rise))) for (let u = 0; u < 3; u++) spots.push({ p: new THREE.Vector3(dir.x * y + r() - 0.5, dir.y * y - 0.05, dir.z * y + r() - 0.5), s: 0.22 + r() * 0.24 });
        if (a < n - 1 && b < n - 1) { const q = a * n + b; idx.push(q, q + n, q + 1, q + 1, q + n, q + n + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, surface('earth'));
    mesh.castShadow = mesh.receiveShadow = true;
    const out = new THREE.Group();
    // The Maha Deepam burns on the highest point during the festival.
    let top = 0;
    for (let j = 3; j < pos.length; j += 3) if (Math.hypot(pos[j], pos[j + 1], pos[j + 2]) > Math.hypot(pos[top], pos[top + 1], pos[top + 2])) top = j;
    const deepam = flame();
    deepam.position.set(pos[top], pos[top + 1], pos[top + 2]).multiplyScalar(1.002); deepam.scale.setScalar(14);
    deepam.name = 'deepam';
    out.add(deepam);
    const bush = new Inst(treeTemplate(6, false), surface('leaf'), false), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (const s of lite ? spots.filter((_, j) => j % 2) : spots) bush.push(new THREE.Matrix4().compose(s.p, q.setFromUnitVectors(up, s.p.clone().normalize()), new THREE.Vector3(s.s, s.s, s.s)), '#c3d3a2');
    out.add(mesh, bush.build());
    return out;
}

/** Eight-car train in the blue livery of the Chennai coach factory era. */
function buildTrain(basis: (lon: number, o: number, h: number) => THREE.Matrix4) {
    const train = new THREE.Group();
    const s = 0.147, step = (24.2 * s) / R;
    const mat = surface('metal');
    const loco = new Geo();
    loco.box(0, 0.8, 0, 17.5, 2.7, 3.1, '#b5322a');
    loco.box(0, 1.5, 0, 17.6, 0.35, 3.14, '#f0e2b6');
    for (const e of [-1, 1]) { loco.taper(e * 9, 0.8, 0, 1.6, 3.1, 0.4, 2.7, 2.7, '#b5322a'); loco.box(e * 9.25, 2.35, 0, 0.6, 0.75, 2.5, '#1d262c'); loco.box(e * 9.75, 1.15, 0, 0.12, 0.35, 2.3, '#fff3c4'); }
    loco.box(0, 3.5, 0, 14, 0.5, 2.1, '#8f959a');
    loco.box(0, 0.35, 0, 15, 0.5, 2.3, '#26282a');
    loco.box(3, 4, 0, 2.2, 0.12, 1.8, '#444'); loco.box(3, 4.1, 0, 0.1, 2.9, 0.1, '#555'); loco.box(3, 7, 0, 0.3, 0.1, 2, '#555');
    const cars: THREE.Mesh[] = [];
    const lg = loco.template(), cg = coachTemplate();
    const blue = mat.clone();
    blue.onBeforeCompile = mat.onBeforeCompile; blue.customProgramCacheKey = mat.customProgramCacheKey; blue.color.set('#2a55ad');
    for (let i = 0; i < 9; i++) {
        const m = new THREE.Mesh(i ? cg : lg, i ? blue : mat);
        m.castShadow = true; m.matrixAutoUpdate = false;
        cars.push(m); train.add(m);
    }
    const set = (lon: number) => cars.forEach((m, i) => { m.matrix.copy(basis(lon - i * step, 0, -0.08)).multiply(M(0, 0, 0, 0, s)); m.matrixWorldNeedsUpdate = true; });
    return { group: train, set, length: step * 9 };
}

/** A thin shell of weather: broken cloud, thicker in places, with lit tops. */
function buildClouds() {
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, depthWrite: false, emissive: '#aab6d0', emissiveIntensity: 0.22 });
    mat.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = shared.uTime;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = normalize(position);');
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', `#include <common>
                varying vec3 vD; uniform float uTime;
                ${NOISE}
                float puff(vec3 p){ p += .55*vec3(vnoise(p*1.7), vnoise(p*1.7+5.), vnoise(p*1.7+9.)); return vnoise(p)*.5+vnoise(p*2.2)*.26+vnoise(p*4.7)*.14+vnoise(p*10.)*.07+vnoise(p*21.)*.04; }`)
            .replace('#include <color_fragment>', `#include <color_fragment>
                vec3 cp = vD*vec3(5.,7.,5.) + uTime*.012; float cd = puff(cp), cover = smoothstep(.42,.62,vnoise(vD*2.3+4.));
                diffuseColor.a *= smoothstep(.56-.04*cover,.76,cd)*mix(.25,1.,cover);
                if (diffuseColor.a < .004) discard;`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
                { vec3 g = vec3(puff(cp+vec3(.07,0.,0.)), puff(cp+vec3(0.,.07,0.)), puff(cp+vec3(0.,0.,.07)))-cd; normal = normalize(normal - mat3(viewMatrix)*g*5.); }`);
    };
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(R + 13, 96, 64), mat);
    return { mesh, mat };
}
