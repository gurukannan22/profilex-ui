import * as THREE from 'three';

/**
 * Modelling kit. Everything in the world is built from these helpers at load
 * time, so there are no model files to download. Places are modelled in
 * metres: x = east, y = up, z = south.
 */

export type V2 = [number, number];
export type V3 = [number, number, number];
export type ColorLike = THREE.ColorRepresentation;

/** Uniforms shared by every patched material. */
export const shared = {
    uNight: { value: 0 },
    uTime: { value: 0 },
};

export type Surface = 'plain' | 'brick' | 'stone' | 'stucco' | 'city' | 'metal' | 'glass' | 'leaf' | 'earth' | 'roofing';

const NOISE = /* glsl */ `
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;

const SURFACE_GLSL: Record<Surface, string> = {
    plain: `diffuseColor.rgb *= .9 + .2*vnoise(vP*.7);`,
    metal: `diffuseColor.rgb *= .94 + .1*vnoise(vP*vec3(.2,2.,.2));`,
    glass: ``,
    roofing: `
        diffuseColor.rgb *= .84 + .2*vnoise(vP*vec3(.06,.2,.5)) + .1*vnoise(vP*1.3);
        float rf = clamp(1.-fwidth(vP.x/1.5)*2.2, 0., 1.), rs = abs(fract(vP.x/1.5)-.5);
        diffuseColor.rgb *= 1. - .3*smoothstep(.42,.5,rs)*rf;
        float pf = abs(fract(vP.z/12.)-.5);
        diffuseColor.rgb *= 1. - .16*smoothstep(.485,.5,pf);`,
    leaf: `
        float ln = vnoise(vL*34.), lm = vnoise(vL*11.);
        if (length(vL.xz) > .06 || vL.y > .6) {
          float face = abs(dot(normalize(vNormal), normalize(vViewPosition)));
          float near = clamp(1.-length(fwidth(vL))*22., 0., 1.);
          if (ln*.65+lm*.35 < smoothstep(.62,.05,face)*.62*near) discard;
          diffuseColor.rgb *= mix(.95, .42+.75*ln+.35*lm, .35+.65*near);
          diffuseColor.rgb *= .72+.5*smoothstep(.35,.95,vL.y);
        }`,
    earth: `
        float e1 = vnoise(vP*.9), e2 = vnoise(vP*4.1), e3 = vnoise(vP*17.);
        float ef = clamp(1.-length(fwidth(vP))*5., 0., 1.);
        diffuseColor.rgb *= .78 + .2*e1 + .16*e2 + .24*(e3-.3)*ef;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.12,.98,.78), smoothstep(.55,.8,e2)*.6);`,
    stucco: `
        float g = vnoise(vP*.35)*.6 + vnoise(vP*2.3)*.4;
        diffuseColor.rgb *= .74 + .42*g;
        diffuseColor.rgb *= mix(.82, 1., smoothstep(-.6,.5, vNo.y+.4));`,
    stone: `
        float g = vnoise(vP*.5)*.5 + vnoise(vP*3.)*.5;
        diffuseColor.rgb *= .66 + .55*g;
        float u = dot(vP.xz, vec2(-vNo.z, vNo.x));
        float row = floor(vP.y/.9);
        vec2 st = vec2(fract(u/1.9 + row*.5), fract(vP.y/.9));
        vec2 fw = fwidth(vec2(u/1.9, vP.y/.9));
        float fade = clamp(1.-max(fw.x,fw.y)*4., 0., 1.);
        float joint = 1.-smoothstep(.0,.035,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
        diffuseColor.rgb *= 1.-.35*joint*fade*step(abs(vNo.y),.5);`,
    brick: `
        float u = dot(vP.xz, vec2(-vNo.z, vNo.x));
        float row = floor(vP.y/.3);
        float fu = u/.62 + row*.5;
        vec2 st = vec2(fract(fu), fract(vP.y/.3));
        vec2 fw = fwidth(vec2(u/.62, vP.y/.3));
        float fade = clamp(1.-max(fw.x,fw.y)*1.6, 0., 1.);
        float joint = 1.-smoothstep(.04,.13,min(min(st.x,1.-st.x)*1.8,min(st.y,1.-st.y)));
        float tone = h13(vec3(floor(fu), row, 3.));
        diffuseColor.rgb *= mix(1., .82+.36*tone, fade) * (.86+.26*vnoise(vP*.3));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42,.27,.21), joint*.42*fade*step(abs(vNo.y),.5));`,
    city: `
        diffuseColor.rgb *= .86 + .24*vnoise(vP*.25);
        float u = dot(vP.xz, normalize(vec2(-vNo.z, vNo.x)+1e-5));
        vec2 cell = vec2(floor(u/2.8), floor(vP.y/3.2));
        vec2 st = vec2(fract(u/2.8), fract(vP.y/3.2));
        vec2 fw = fwidth(vec2(u/2.8, vP.y/3.2));
        float fade = clamp(1.-max(fw.x,fw.y)*1.2, 0., 1.);
        float wall = step(abs(vNo.y),.4);
        float win = step(.26,st.x)*step(st.x,.74)*step(.3,st.y)*step(st.y,.74)*wall;
        float slab = (1.-step(.07,st.y))*wall;
        winMask = win*mix(.4,1.,fade);
        winSeed = h13(vec3(cell, floor(vNo.x*3.)+7.));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07,.09,.12), win*mix(.45,.9,fade));
        diffuseColor.rgb *= 1.+.18*slab*fade;`,
};

const EMISSIVE_GLSL: Partial<Record<Surface, string>> = {
    city: `totalEmissiveRadiance += winMask*uNight*step(.45,winSeed)*mix(vec3(1.,.62,.28),vec3(.75,.88,1.),step(.86,winSeed))*(.5+winSeed);`,
    glass: `totalEmissiveRadiance += uNight*vec3(1.,.66,.32)*.55*step(.35,h13(floor(vP*.4)));`,
};

const cache = new Map<string, THREE.MeshStandardMaterial>();

/** Standard material with per-pixel surface detail, so walls hold up close. */
export function surface(kind: Surface, opts: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
    const key = kind + JSON.stringify(opts);
    const hit = cache.get(key);
    if (hit) return hit;
    const base: THREE.MeshStandardMaterialParameters =
        kind === 'glass' ? { roughness: 0.12, metalness: 0.55, envMapIntensity: 1.5 }
            : kind === 'metal' ? { roughness: 0.42, metalness: 0.45 }
                : { roughness: 0.88, metalness: 0 };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, ...base, ...opts });
    mat.onBeforeCompile = (shader) => {
        shader.uniforms.uNight = shared.uNight;
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec3 vL;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                vec4 qP = vec4(transformed,1.); vec3 qN = objectNormal;
                #ifdef USE_INSTANCING
                  qP = instanceMatrix*qP; qN = mat3(instanceMatrix)*qN;
                #endif
                vP = qP.xyz; vL = position; vNo = normalize(qN);`);
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec3 vL; uniform float uNight;\n${NOISE}`)
            .replace('#include <color_fragment>', `#include <color_fragment>\nfloat winMask=0.,winSeed=0.;\n{${SURFACE_GLSL[kind]}}`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${EMISSIVE_GLSL[kind] ?? ''}`);
    };
    mat.customProgramCacheKey = () => 'surface-' + kind;
    cache.set(key, mat);
    return mat;
}

/** Small seeded generator: the world is identical on every visit. */
export function rng(seed: number) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const _q = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);

/** Translate, rotate about y, scale. */
export function M(x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = sx, sz = sx) {
    return new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z), _q.setFromAxisAngle(_up, ry), new THREE.Vector3(sx, sy, sz));
}

/** Cylinder or box matrix that spans a → b (unit template along +y). */
export function span(a: V3, b: V3, rx: number, rz = rx) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const d = B.clone().sub(A), len = d.length() || 1e-6;
    return new THREE.Matrix4().compose(
        A.add(B).multiplyScalar(0.5),
        new THREE.Quaternion().setFromUnitVectors(_up, d.divideScalar(len)),
        new THREE.Vector3(rx, len, rz));
}

/** Accumulates coloured geometry into one mesh. */
export class Geo {
    private p: number[] = [];
    private n: number[] = [];
    private c: number[] = [];
    constructor(private root = new THREE.Matrix4()) {}

    add(g: THREE.BufferGeometry, color: ColorLike, m: THREE.Matrix4 = new THREE.Matrix4()) {
        const src = g.index ? g.toNonIndexed() : g;
        const full = this.root.clone().multiply(m);
        const nm = new THREE.Matrix3().getNormalMatrix(full);
        const flip = full.determinant() < 0;
        const col = new THREE.Color(color);
        const P = src.attributes.position, N = src.attributes.normal, C = src.attributes.color;
        const v = new THREE.Vector3();
        for (let t = 0; t < P.count; t += 3) {
            for (let k = 0; k < 3; k++) {
                const i = t + (flip ? 2 - k : k);
                v.fromBufferAttribute(P, i).applyMatrix4(full);
                this.p.push(v.x, v.y, v.z);
                v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
                this.n.push(v.x, v.y, v.z);
                if (C) this.c.push(col.r * C.getX(i), col.g * C.getY(i), col.b * C.getZ(i));
                else this.c.push(col.r, col.g, col.b);
            }
        }
        return this;
    }

    /** Box standing on y, centred on x/z. */
    box(x: number, y: number, z: number, w: number, h: number, d: number, color: ColorLike, ry = 0) {
        return this.add(UNIT_BOX, color, M(x, y, z, ry, w, h, d));
    }

    /** Frustum with a rectangular plan: used for cornices, roofs and mouldings. */
    taper(x: number, y: number, z: number, w0: number, d0: number, w1: number, d1: number, h: number, color: ColorLike, ry = 0) {
        return this.add(taperGeo(w0, d0, w1, d1, h), color, M(x, y, z, ry));
    }

    cyl(x: number, y: number, z: number, r0: number, r1: number, h: number, color: ColorLike, seg = 16) {
        const g = new THREE.CylinderGeometry(r1, r0, h, seg);
        g.translate(0, h / 2, 0);
        return this.add(g, color, M(x, y, z));
    }

    prism(poly: V2[], y0: number, y1: number, side: ColorLike, top: ColorLike = side) {
        const pts = openRing(poly);
        const g = prismGeo(pts, y0, y1);
        this.add(g.side, side);
        this.add(g.top, top);
        return this;
    }

    /** Grid of points → smooth, double-sided surface. */
    sheet(rows: V3[][], color: ColorLike, thickness = 0) {
        for (const g of sheetGeo(rows, thickness)) this.add(g, color);
        return this;
    }

    build(mat: THREE.Material, cast = true, receive = true) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
        const mesh = new THREE.Mesh(g, mat);
        mesh.castShadow = cast;
        mesh.receiveShadow = receive;
        this.p = []; this.n = []; this.c = [];
        return mesh;
    }

    /** Use the accumulated geometry as an instancing template. */
    template() { return this.build(surface('plain')).geometry; }
}

/** Collects transforms for one repeated part. */
export class Inst {
    private m: THREE.Matrix4[] = [];
    private c: THREE.Color[] = [];
    constructor(private geo: THREE.BufferGeometry, private mat: THREE.Material, private cast = true) {
        // Materials multiply by vertex colour, which defaults to black when absent.
        if (!geo.attributes.color) geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
    }
    push(m: THREE.Matrix4, color: ColorLike = '#ffffff') {
        this.m.push(m); this.c.push(new THREE.Color(color));
    }
    get count() { return this.m.length; }
    build() {
        const mesh = new THREE.InstancedMesh(this.geo, this.mat, Math.max(1, this.m.length));
        mesh.count = this.m.length;
        this.m.forEach((m, i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, this.c[i]); });
        mesh.castShadow = this.cast;
        mesh.receiveShadow = true;
        mesh.computeBoundingSphere();
        this.m = []; this.c = [];
        return mesh;
    }
}

/* ---------- geometry ---------- */

export const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
export const UNIT_CYL = new THREE.CylinderGeometry(1, 1, 1, 7);

export function taperGeo(w0: number, d0: number, w1: number, d1: number, h: number) {
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
        const top = P.getY(i) > 0;
        P.setXYZ(i, P.getX(i) * (top ? w1 : w0), top ? h : 0, P.getZ(i) * (top ? d1 : d0));
    }
    g.computeVertexNormals();
    return g;
}

function openRing(poly: V2[]): V2[] {
    const a = poly[0], b = poly[poly.length - 1];
    return a[0] === b[0] && a[1] === b[1] ? poly.slice(0, -1) : poly;
}

export function prismGeo(pts: V2[], y0: number, y1: number) {
    const contour = pts.map(([x, z]) => new THREE.Vector2(x, z));
    const cw = THREE.ShapeUtils.area(contour) < 0;
    const ring = cw ? contour.slice().reverse() : contour;
    const p: number[] = [], t: number[] = [];
    for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        p.push(a.x, y0, a.y, a.x, y1, a.y, b.x, y1, b.y, a.x, y0, a.y, b.x, y1, b.y, b.x, y0, b.y);
    }
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(ring, []))
        t.push(ring[i].x, y1, ring[i].y, ring[k].x, y1, ring[k].y, ring[j].x, y1, ring[j].y);
    const mk = (arr: number[]) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
        g.computeVertexNormals();
        return g;
    };
    return { side: mk(p), top: mk(t) };
}

function sheetGeo(rows: V3[][], thickness: number) {
    const R = rows.length, C = rows[0].length;
    const idx: number[] = [];
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) {
        const a = r * C + c;
        idx.push(a, a + C, a + 1, a + 1, a + C, a + C + 1);
    }
    const top = new THREE.BufferGeometry();
    top.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3));
    top.setIndex(idx);
    top.computeVertexNormals();
    const back = top.clone();
    back.setIndex(idx.slice().reverse());
    back.computeVertexNormals();
    // Keep the two faces apart so neither flickers through the other.
    const P = back.attributes.position, N = back.attributes.normal;
    const t = Math.max(thickness, 0.05);
    for (let i = 0; i < P.count; i++)
        P.setXYZ(i, P.getX(i) + N.getX(i) * t, P.getY(i) + N.getY(i) * t, P.getZ(i) + N.getZ(i) * t);
    return [top, back];
}

/** Best-fit rectangle of a footprint, from its longest edge. */
export function rectOf(poly: V2[]) {
    const pts = openRing(poly);
    let best = 0, ang = 0;
    for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l > best) { best = l; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); }
    }
    const c = Math.cos(-ang), s = Math.sin(-ang);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, z] of pts) {
        const u = x * c - z * s, v = x * s + z * c;
        x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v);
    }
    const u = (x0 + x1) / 2, v = (y0 + y1) / 2;
    const C = Math.cos(ang), S = Math.sin(ang);
    /** `ry` turns local +x onto the long side. */
    return { x: u * C - v * S, z: u * S + v * C, long: x1 - x0, short: y1 - y0, ry: -ang };
}

export function inside([x, z]: V2, poly: V2[]) {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, zi] = poly[i], [xj, zj] = poly[j];
        if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
    }
    return hit;
}

export function distToLine([x, z]: V2, line: V2[]) {
    let best = 1e9;
    for (let i = 0; i < line.length - 1; i++) {
        const [ax, az] = line[i], [bx, bz] = line[i + 1];
        const dx = bx - ax, dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
    }
    return best;
}

/* ---------- repeated parts ---------- */

/** Broadleaf tree, 1 unit tall. The leaf surface cuts its outline into foliage. */
export function treeTemplate(seed = 1, fine = true) {
    const r = rng(seed), g = new Geo();
    g.cyl(0, 0, 0, 0.034, 0.022, 0.55, '#6b4a33', 6);
    for (let i = 0; i < (fine ? 8 : 5); i++) {
        const blob = new THREE.IcosahedronGeometry(0.17 + r() * 0.1, fine ? 2 : 1);
        const P = blob.attributes.position;
        for (let k = 0; k < P.count; k++) {
            const f = 0.86 + 0.28 * Math.abs(Math.sin(P.getX(k) * 31 + P.getY(k) * 47 + P.getZ(k) * 23 + i));
            P.setXYZ(k, P.getX(k) * f, P.getY(k) * f * 0.82, P.getZ(k) * f);
        }
        // Round normals: one soft crown rather than facets.
        const N = blob.attributes.normal, nv = new THREE.Vector3();
        for (let k = 0; k < P.count; k++) { nv.fromBufferAttribute(P, k).normalize(); N.setXYZ(k, nv.x, nv.y, nv.z); }
        const a = i * 2.4, d = i ? 0.15 + (i > 4 ? 0.07 : 0) : 0;
        g.add(blob, ['#ffffff', '#dfe8cf', '#c9d9b4'][i % 3], M(Math.cos(a) * d, 0.52 + (i ? r() * 0.2 : 0.24), Math.sin(a) * d));
    }
    return g.template();
}

/** Coconut palm, 1 unit tall. */
export function palmTemplate(fine = true) {
    const g = new Geo();
    for (let i = 0; i < 5; i++)
        g.add(UNIT_CYL, '#a08a70', span([Math.sin(i * 0.22) * 0.09, i * 0.165, 0], [Math.sin((i + 1) * 0.22) * 0.09, (i + 1) * 0.165, 0], 0.017 - i * 0.0015));
    const tx = Math.sin(1.1) * 0.09;
    for (let f = 0; f < 11; f++) {
        const a = (f / 11) * Math.PI * 2, lift = f % 2 ? 0.1 : 0.02;
        // Each frond is a drooping spine with separate leaflets on both sides.
        const at = (t: number): V3 => [tx + Math.cos(a) * 0.3 * t, 0.83 + lift * Math.sin(t * 2.4) * 1.4 - 0.2 * t * t, Math.sin(a) * 0.3 * t];
        const n = fine ? 11 : 5, col = f % 2 ? '#7f9a4c' : '#5f8240';
        for (let i = 0; i < n; i++) {
            const p = at((i + 0.4) / n), q = at((i + 1.25) / n), w = 0.075 * Math.sin(Math.PI * (0.12 + (0.82 * i) / n)) + 0.012;
            for (const e of [-1, 1]) {
                const tip: V3 = [q[0] + (q[0] - p[0]) * 0.7 - Math.sin(a) * w * e, q[1] - w * 0.55, q[2] + (q[2] - p[2]) * 0.7 + Math.cos(a) * w * e];
                g.sheet([[p, tip], [q, tip]], col, 0.001);
            }
        }
    }
    // Light the crown as one soft dome; single leaflets are too thin to shade.
    const out = g.template(), P = out.attributes.position, N = out.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) if (Math.hypot(P.getX(i) - tx, P.getZ(i)) > 0.025) {
        v.set(P.getX(i) - tx, 0.22, P.getZ(i)).normalize();
        N.setXYZ(i, v.x, v.y, v.z);
    }
    return out;
}

/** Standing person, 1 unit tall. */
export function personTemplate() {
    const g = new Geo();
    g.taper(0, 0, 0, 0.16, 0.12, 0.24, 0.14, 0.48, '#ffffff');
    g.taper(0, 0.46, 0, 0.26, 0.15, 0.3, 0.15, 0.36, '#ffffff');
    g.add(new THREE.SphereGeometry(0.085, 8, 6), '#7a5138', M(0, 0.92, 0));
    return g.template();
}

/** Car body, 1 unit = 1 metre, facing +x. */
export function carTemplate() {
    const g = new Geo();
    g.box(0, 0.35, 0, 4.1, 0.65, 1.75, '#ffffff');
    g.taper(-0.15, 1, 0, 2.5, 1.65, 1.7, 1.4, 0.55, '#26313d');
    g.box(-0.15, 1.54, 0, 1.7, 0.06, 1.4, '#ffffff');
    for (const x of [-1.3, 1.3]) for (const z of [-0.8, 0.8])
        g.add(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10).rotateX(Math.PI / 2), '#17181a', M(x, 0.34, z));
    return g.template();
}

export type Feature = { k: string; id: number; p: V2[]; h?: string; l?: number; n?: string; roof?: number; t?: number };

/** Paints a place's ground (streets, water, lawns) from map data. */
export function groundDisc(radius: number, size: number, base: string, paint: (c: CanvasRenderingContext2D, line: (p: V2[], close?: boolean) => void) => void) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const c = cv.getContext('2d')!;
    const s = size / (radius * 2);
    c.fillStyle = base;
    c.fillRect(0, 0, size, size);
    c.translate(size / 2, size / 2);
    c.scale(s, s);
    c.lineCap = c.lineJoin = 'round';
    const r = rng(9);
    for (let i = 0; i < 2600; i++) {
        c.fillStyle = r() > 0.5 ? 'rgba(255,240,200,.05)' : 'rgba(40,30,10,.05)';
        c.beginPath();
        c.arc((r() - 0.5) * 2 * radius, (r() - 0.5) * 2 * radius, radius * (0.004 + r() * 0.03), 0, 7);
        c.fill();
    }
    paint(c, (p, close) => {
        c.beginPath();
        p.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
        if (close) c.closePath();
    });
    const g = c.createRadialGradient(0, 0, radius * 0.86, 0, 0, radius);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = g;
    c.fillRect(-radius, -radius, radius * 2, radius * 2);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const mesh = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 72).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 }));
    mesh.receiveShadow = true;
    mesh.position.y = 0.05;
    mesh.renderOrder = 1;
    return mesh;
}

/** Flat pool or lake with moving ripples. */
export function water(geo: THREE.BufferGeometry, color: ColorLike, scale = 1) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.16, metalness: 0.25, envMapIntensity: 2 });
    mat.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = shared.uTime;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>\nvW = position*${scale.toFixed(3)};`);
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uTime;\n${NOISE}`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
                { vec3 q = vW*1.7 + vec3(uTime*.22, uTime*.16, -uTime*.19);
                  float e=.12, f = exp(-length(fwidth(vW))*1.6);
                  float n0=vnoise(q)+.5*vnoise(q*2.7);
                  vec3 gr = vec3(vnoise(q+vec3(e,0,0))+.5*vnoise((q+vec3(e,0,0))*2.7)-n0,
                                 vnoise(q+vec3(0,e,0))+.5*vnoise((q+vec3(0,e,0))*2.7)-n0,
                                 vnoise(q+vec3(0,0,e))+.5*vnoise((q+vec3(0,0,e))*2.7)-n0);
                  normal = normalize(normal + mat3(viewMatrix)*gr*(.12+.75*f)); }`);
    };
    mat.customProgramCacheKey = () => 'water' + scale;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
}

export function polyGeo(p: V2[], y = 0) {
    const s = new THREE.Shape(openRing(p).map(([x, z]) => new THREE.Vector2(x, -z)));
    return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0);
}

let glow: THREE.Texture | null = null;
/** Additive light points (street lamps, headlights). Sized in world units. */
export function lights(points: V3[], color: ColorLike, size: number, day = 0) {
    if (!glow) {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 64;
        const c = cv.getContext('2d')!;
        const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.12, 'rgba(255,255,255,.75)');
        g.addColorStop(0.4, 'rgba(255,255,255,.14)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 64);
        glow = new THREE.CanvasTexture(cv);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    const mat = new THREE.PointsMaterial({ map: glow, color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(g, mat);
    pts.onBeforeRender = () => { mat.opacity = Math.max(day, shared.uNight.value); };
    pts.renderOrder = 5;
    return pts;
}

/** What every place module returns. */
export type Place = {
    /** Always drawn. */
    group: THREE.Group;
    /** Drawn only when the camera is near. */
    detail: THREE.Group;
    tick?: (dt: number, time: number) => void;
};
