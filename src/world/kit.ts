import * as THREE from 'three';
import foliageImg from './textures/foliage.webp';
import groundImg from './textures/ground.webp';

/**
 * Modelling kit. Everything in the world is built from these helpers at load
 * time, so there are no model files to download, only two small textures:
 * leaves and ground grain. Places are modelled in metres: x = east, y = up,
 * z = south.
 */

export type V2 = [number, number];
export type V3 = [number, number, number];
export type ColorLike = THREE.ColorRepresentation;

/** Uniforms shared by every patched material. */
export const shared = {
    uNight: { value: 0 },
    uTime: { value: 0 },
    /** Rain on the ground and roofs, 0 to 1. */
    uWet: { value: 0 },
    /** Festival lights at the temple, 0 to 1. */
    uFestival: { value: 0 },
    /** Pixels covered by one unit at a distance of one unit, for sizing points of light. */
    uPixels: { value: 1000 },
};

/** Leaf atlas (a leafy clump, a palm frond, an opaque corner) and packed ground grain. */
export const textures = { foliage: new THREE.Texture(), ground: new THREE.Texture() };

export async function loadTextures() {
    const loader = new THREE.TextureLoader();
    const [foliage, ground] = await Promise.all([foliageImg, groundImg].map((i) => loader.loadAsync(i.src)));
    foliage.colorSpace = THREE.SRGBColorSpace;
    foliage.anisotropy = 4;
    ground.wrapS = ground.wrapT = THREE.RepeatWrapping;
    ground.anisotropy = 8;
    Object.assign(textures, { foliage, ground });
}

export type Surface = 'plain' | 'far' | 'figure' | 'cloth' | 'brick' | 'stone' | 'stucco' | 'city' | 'metal' | 'glass' | 'leaf' | 'earth' | 'roofing' | 'clay';

export const NOISE = /* glsl */ `
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;

/**
 * Each snippet tints diffuseColor and may set bumpH, a surface height in
 * metres, which is turned into a normal further down.
 */
const SURFACE_GLSL: Record<Surface, string> = {
    far: `diffuseColor.rgb *= .9 + .2*vnoise(vP*.7);`,
    figure: `diffuseColor.rgb *= .92 + .14*vnoise(vP*9.);`,
    cloth: ``,
    // Painted plaster and concrete: trowel grain, rain streaks and splash marks near the ground.
    plain: `
        float up = abs(vNo.y), fine = clamp(1.-length(fwidth(vP))*5., 0., 1.);
        float big = vnoise(vP*.33), mid = vnoise(vP*vec3(1.9,1.2,1.9)), grain = vnoise(vP*13.);
        float u = dot(vP.xz, vec2(-vNo.z, vNo.x));
        float streak = vnoise(vec3(u*1.1, vP.y*.12, 3.))*vnoise(vec3(u*7., vP.y*.3, 8.))*smoothstep(.35,.75,vnoise(vP*.21+9.));
        float wall = 1.-smoothstep(.3,.7,up);
        diffuseColor.rgb *= .9 + .12*big + .07*mid + .07*(grain-.5)*fine;
        diffuseColor.rgb *= 1. - .2*smoothstep(.2,.6,streak)*wall;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.74,.64,.52), wall*(1.-smoothstep(.0,1.1+mid,vP.y))*.65);
        diffuseColor.rgb *= mix(1., .8+.25*vnoise(vP*vec3(.8,1.,.8)), smoothstep(.8,1.,vNo.y));
        bumpH = (grain*.004 + vnoise(vP*31.)*.002)*fine;`,
    metal: `diffuseColor.rgb *= .94 + .1*vnoise(vP*vec3(.2,2.,.2));`,
    // Rooms behind the panes: a ceiling with lights, a back wall, and blinds drawn to different heights.
    glass: `
        if (vSingle > .5) {
        winSeed = h13(floor(vec3(vCell.x*3.1, vCell.y*2.3, vCell.z*2.7)));
        if (abs(vFace.z) > .5) {
            vec3 e = normalize(-vEye); e.z = -max(abs(e.z), .08);
            vec2 q = vec2(vL.x*vSize.x, vL.y*vSize.y); float deep = 3.5, hw = vSize.x*.5 + .8, top = vSize.y + .5;
            float tz = deep/-e.z, tx = (e.x>0. ? hw-q.x : hw+q.x)/max(abs(e.x),1e-3), ty = (e.y>0. ? top-q.y : q.y+.9)/max(abs(e.y),1e-3);
            float t = min(tz, min(tx, ty)); vec3 hit = vec3(q,0.) + e*t;
            vec3 room = t==tz ? vec3(.55,.52,.46) : t==tx ? vec3(.46,.44,.4) : e.y>0. ? vec3(.62)+vec3(1.4,1.35,1.2)*step(.35,fract(hit.z*.7))*step(abs(hit.x),.3) : vec3(.2,.17,.15);
            room *= exp(hit.z*.32)*(.35+.65*winSeed);
            float blind = step(vSize.y*(1.-.75*fract(winSeed*7.3)*step(.52,winSeed)), q.y);
            room = mix(room, vec3(.62,.6,.54)*(.9+.1*sin(q.y*60.)), blind);
            winMask = 1.; roomC = room;
            // Coated glass mirrors the sky in a paler shade of its own colour.
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5,.6,.66), .45);
        }
        }`,
    // Rows of overlapping country tiles, laid down the slope.
    clay: `
        float lie = max(.2, sqrt(max(0.,1.-vNo.y*vNo.y)));
        vec2 t2 = vec2(dot(vP.xz, normalize(vec2(-vNo.z, vNo.x)+1e-5))/.24, vP.y/lie/.34);
        float fine = clamp(1.-max(fwidth(t2.x),fwidth(t2.y))*1.3, 0., 1.);
        float pick = h13(vec3(floor(t2), 5.));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.4,.4,.2))), .22);
        diffuseColor.rgb *= .74 + .34*vnoise(vP*.5) + .3*(pick-.5)*fine;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12,.1,.08), smoothstep(.62,.85,vnoise(vP*1.4))*.38);
        float round = sin(fract(t2.x)*3.1416), lap = fract(t2.y);
        diffuseColor.rgb *= 1. - fine*(.45*(1.-smoothstep(0.,.35,round)) + .35*(1.-smoothstep(0.,.16,lap)));
        bumpH = fine*(round*.045 + (1.-lap)*.03);`,
    roofing: `
        diffuseColor.rgb *= .84 + .2*vnoise(vP*vec3(.06,.2,.5)) + .1*vnoise(vP*1.3);
        float rf = clamp(1.-fwidth(vP.x/1.5)*2.2, 0., 1.), rs = abs(fract(vP.x/1.5)-.5);
        diffuseColor.rgb *= 1. - .3*smoothstep(.42,.5,rs)*rf;
        float pf = abs(fract(vP.z/12.)-.5);
        diffuseColor.rgb *= 1. - .16*smoothstep(.485,.5,pf);
        bumpH = sin(vP.x*20.)*.012*clamp(1.-fwidth(vP.x)*9.,0.,1.);`,
    // Alpha is widened with distance so far crowns do not thin out.
    leaf: `
        float lod = max(0., log2(max(length(dFdx(vMapUv)), length(dFdy(vMapUv)))*1024.));
        diffuseColor.a *= 1. + lod*.24;
        if (vMapUv.x < .93 || vMapUv.y > .12) diffuseColor.rgb *= .84 + .32*vnoise(vP*.6);`,
    earth: `
        float e1 = vnoise(vP*.9), e2 = vnoise(vP*4.1), e3 = vnoise(vP*17.);
        float ef = clamp(1.-length(fwidth(vP))*5., 0., 1.);
        diffuseColor.rgb *= .78 + .2*e1 + .16*e2 + .24*(e3-.3)*ef;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.12,.98,.78), smoothstep(.55,.8,e2)*.6);
        bumpH = (e3*.05 + e2*.05)*ef;`,
    stucco: `
        float g = vnoise(vP*.35)*.6 + vnoise(vP*2.3)*.4;
        diffuseColor.rgb *= .74 + .42*g;
        diffuseColor.rgb *= mix(.82, 1., smoothstep(-.6,.5, vNo.y+.4));
        bumpH = vnoise(vP*4.)*.05*clamp(1.-length(fwidth(vP))*3., 0., 1.);`,
    stone: `
        float g = vnoise(vP*.5)*.5 + vnoise(vP*3.)*.5;
        diffuseColor.rgb *= .66 + .55*g;
        float u = dot(vP.xz, vec2(-vNo.z, vNo.x));
        float row = floor(vP.y/.9);
        vec2 st = vec2(fract(u/1.9 + row*.5), fract(vP.y/.9));
        vec2 fw = fwidth(vec2(u/1.9, vP.y/.9));
        float fade = clamp(1.-max(fw.x,fw.y)*4., 0., 1.);
        float joint = 1.-smoothstep(.0,.035,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
        diffuseColor.rgb *= 1.-.35*joint*fade*step(abs(vNo.y),.5);
        bumpH = (vnoise(vP*6.)*.03 - joint*.02)*fade;`,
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
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42,.27,.21), joint*.42*fade*step(abs(vNo.y),.5));
        bumpH = -joint*.008*fade*step(abs(vNo.y),.5);`,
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

/** Warm light on walls after dark, strongest near the ground. */
const lampLight = (power: string, fade: number) => `totalEmissiveRadiance += diffuseColor.rgb*vec3(1.,.66,.36)*uNight*(${power})*exp(-max(vP.y,0.)*${fade})*(1.-.7*abs(vNo.y));`;

const EMISSIVE_GLSL: Partial<Record<Surface, string>> = {
    plain: lampLight('.2', 0.07),
    brick: lampLight('.42', 0.035),
    stone: lampLight('.3+.25*uFestival', 0.025),
    stucco: lampLight('.3+.12*uFestival', 0.012),
    city: `totalEmissiveRadiance += winMask*uNight*step(.45,winSeed)*mix(vec3(1.,.62,.28),vec3(.75,.88,1.),step(.86,winSeed))*(.5+winSeed);`,
    glass: `totalEmissiveRadiance += winMask*roomC*(vec3(.2,.21,.21) + uNight*mix(vec3(.85,.43,.15),vec3(.6,.54,.42),fract(winSeed*5.1))*(.35+.65*fract(winSeed*11.7))*step(.4,winSeed)) + (1.-winMask)*uNight*vec3(1.,.58,.24)*(.06+.14*vnoise(vP*.3));`,
    leaf: `if (vMapUv.x < .93 || vMapUv.y > .12) totalEmissiveRadiance += diffuseColor.rgb*.07;`,
};

/** Vertex motion: leaves in a light wind, and flags. */
const MOTION_GLSL: Partial<Record<Surface, string>> = {
    leaf: `
        #ifdef USE_INSTANCING
          vec3 at = instanceMatrix[3].xyz;
          float sway = sin(uTime*1.1 + at.x*.21 + at.z*.17) + .5*sin(uTime*2.7 + at.z*.6 + position.x*9.);
          transformed.xz += vec2(.011,.007)*sway*position.y*position.y;
        #endif`,
    cloth: `{ float w = position.x; transformed.z += sin(uTime*4.2 - w*2.3)*.1*w + sin(uTime*2.6 - w*1.1 + position.y)*.06*w; transformed.y += sin(uTime*3.1 - w*1.7)*.03*w; }`,
};

/** Turns bumpH into a normal; the ratio converts metres to scene units. */
const BUMP = `{
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    float k = length(px)/max(length(dFdx(vP)), 1e-6);
    vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1)*faceDirection;
    vec3 g = sign(det)*(dFdx(bumpH)*k*r1 + dFdy(bumpH)*k*r2);
    normal = normalize(abs(det)*normal - g);
}`;
/** No two panes sit quite in line, so each catches a slightly different bit of sky. */
const GLASS_NORMAL = `normal = normalize(normal + .035*(vec3(h13(vec3(winSeed,1.,2.)), h13(vec3(winSeed,3.,4.)), h13(vec3(winSeed,5.,6.)))-.5) + .012*(vnoise(vP*1.3)-.5));`;

/** Surfaces that darken and shine in the rain. */
const WETS: Surface[] = ['plain', 'far', 'brick', 'stone', 'stucco', 'city', 'earth', 'roofing', 'clay'];
const cache = new Map<string, THREE.MeshStandardMaterial>();

/** Standard material with per-pixel surface detail, so walls hold up close. */
export function surface(kind: Surface, opts: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
    const key = kind + JSON.stringify(opts);
    const hit = cache.get(key);
    if (hit) return hit;
    const base: THREE.MeshStandardMaterialParameters =
        kind === 'glass' ? { roughness: 0.06, metalness: 0.6, envMapIntensity: 1.7 }
            : kind === 'metal' ? { roughness: 0.42, metalness: 0.45 }
                : kind === 'figure' ? { roughness: 0.55, metalness: 0.05 }
                    : kind === 'leaf' ? { roughness: 0.8, map: textures.foliage, alphaTest: 0.42, side: THREE.DoubleSide, envMapIntensity: 0.7 }
                        : { roughness: kind === 'clay' ? 0.8 : 0.9, metalness: 0, side: kind === 'cloth' ? THREE.DoubleSide : THREE.FrontSide };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, ...base, ...opts });
    const glass = kind === 'glass';
    mat.onBeforeCompile = (shader) => {
        shader.uniforms.uNight = shared.uNight;
        shader.uniforms.uTime = shared.uTime;
        shader.uniforms.uWet = shared.uWet;
        shader.uniforms.uFestival = shared.uFestival;
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec3 vL; uniform float uTime;${glass ? 'varying vec3 vEye, vSize, vFace, vCell; varying float vSingle;' : ''}`)
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                ${MOTION_GLSL[kind] ?? ''}
                vec4 qP = vec4(transformed,1.); vec3 qN = objectNormal;
                ${glass ? 'vSingle = 0.; vEye = vSize = vFace = vCell = vec3(0.);' : ''}
                #ifdef USE_INSTANCING
                  qP = instanceMatrix*qP; qN = mat3(instanceMatrix)*qN;
                  ${glass ? `mat3 gm = mat3(instanceMatrix);
                  vSize = vec3(length(gm[0]), length(gm[1]), length(gm[2]));
                  vEye = ((inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz - qP.xyz)*mat3(gm[0]/vSize.x, gm[1]/vSize.y, gm[2]/vSize.z);
                  vFace = normal; vCell = instanceMatrix[3].xyz; vSingle = 1.;` : ''}
                #endif
                vP = qP.xyz; vL = position; vNo = normalize(qN);`);
        // Cars, clothes and the like: only the white parts of a template take the instance colour.
        if (kind === 'figure') shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', `
                #ifdef USE_INSTANCING_COLOR
                  vColor = mix(color, instanceColor, step(.98, min(color.r, min(color.g, color.b))));
                #else
                  vColor = color;
                #endif`);
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec3 vL; uniform float uNight, uWet, uFestival;${glass ? 'varying vec3 vEye, vSize, vFace, vCell; varying float vSingle;' : ''}\n${NOISE}`)
            .replace('#include <color_fragment>', `#include <color_fragment>\nfloat winMask=0.,winSeed=0.,bumpH=0.; vec3 roomC=vec3(0.);\n{${SURFACE_GLSL[kind]}\n}${WETS.includes(kind) ? `\ndiffuseColor.rgb *= 1.-uWet*(.12+.24*smoothstep(.4,.9,vNo.y));` : ''}`)
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${WETS.includes(kind) ? 'roughnessFactor = mix(roughnessFactor, .28, uWet*smoothstep(.6,.95,vNo.y));' : ''}`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${kind === 'leaf' ? 'normal = normalize(vNormal);' : glass ? GLASS_NORMAL : BUMP}`)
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

/** Triangles with texture coordinates into the leaf atlas. */
class Cards {
    private p: number[] = []; private n: number[] = []; private c: number[] = []; private t: number[] = [];
    vert(p: V3, n: V3, c: THREE.Color, u: number, v: number) { this.p.push(...p); this.n.push(...n); this.c.push(c.r, c.g, c.b); this.t.push(u, v); }
    /** Tapered limb; its texture coordinates sit on the atlas's opaque corner. */
    limb(a: V3, b: V3, r0: number, r1: number, color: ColorLike, sides = 5) {
        const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize();
        const s = new THREE.Vector3(d.y, -d.x, 0.01).normalize(), q = new THREE.Vector3().crossVectors(d, s), col = new THREE.Color(color);
        const ring = (o: THREE.Vector3, r: number, i: number) => { const w = (i / sides) * Math.PI * 2, n = s.clone().multiplyScalar(Math.cos(w)).addScaledVector(q, Math.sin(w)); return [o.clone().addScaledVector(n, r).toArray() as V3, n.toArray() as V3] as const; };
        for (let i = 0; i < sides; i++) {
            const [p, n] = ring(A, r0, i), [p2, n2] = ring(A, r0, i + 1), [p3, n3] = ring(B, r1, i), [p4, n4] = ring(B, r1, i + 1);
            for (const [x, y] of [[p, n], [p2, n2], [p3, n3], [p2, n2], [p4, n4], [p3, n3]] as [V3, V3][]) this.vert(x, y, col, 0.97, 0.05);
        }
    }
    build() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
        return g;
    }
}

/** Broadleaf tree, 1 unit tall: a forked trunk carrying clumps of real leaves. */
export function treeTemplate(seed = 1, fine = true) {
    const r = rng(seed * 7 + 3), g = new Cards(), bark = '#8a7760', fork: V3 = [(r() - 0.5) * 0.05, 0.3, (r() - 0.5) * 0.05];
    g.limb([0, -0.02, 0], fork, 0.034, 0.024, bark, 6);
    const lobes: { o: THREE.Vector3; s: number }[] = [], n = fine ? 7 : 4;
    for (let i = 0; i < n; i++) {
        const a = i * 2.4 + r() * 0.6, d = i ? 0.14 + r() * 0.13 : 0.02, o = new THREE.Vector3(Math.cos(a) * d, i ? 0.52 + r() * 0.24 : 0.78, Math.sin(a) * d);
        g.limb(fork, [o.x * 0.85, o.y - 0.04, o.z * 0.85], 0.017, 0.006, bark, 4);
        lobes.push({ o, s: 0.15 + r() * 0.05 });
    }
    const mid = new THREE.Vector3(0, 0.56, 0), q = new THREE.Quaternion(), v = new THREE.Vector3(), nv = new THREE.Vector3(), col = new THREE.Color();
    const per = fine ? 11 : 5, size = fine ? 0.3 : 0.44;
    for (const { o, s } of lobes) for (let k = 0; k < per; k++) {
        // Points spread over each lobe, cards facing outwards with some tumble.
        const y = 1 - (2 * (k + 0.5)) / per, a = k * 2.4 + r(), rad = Math.sqrt(1 - y * y), out = new THREE.Vector3(Math.cos(a) * rad, y * 0.8, Math.sin(a) * rad);
        const c = o.clone().addScaledVector(out, s * 0.62);
        q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), out.clone().add(new THREE.Vector3(r() - 0.5, r() * 0.9, r() - 0.5)).normalize());
        q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), r() * 6.28));
        const h = (size * (0.8 + r() * 0.4)) / 2;
        for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
            v.set(x * h, z * h, 0).applyQuaternion(q).add(c);
            nv.copy(v).sub(mid).normalize().lerp(out, 0.35).add(new THREE.Vector3(0, 0.25, 0)).normalize();
            // Leaves deep in the crown and underneath see less sky.
            const shade = 0.42 + 0.58 * Math.min(1, Math.max(0, v.distanceTo(mid) * 2.1 + (v.y - 0.62) * 0.9));
            g.vert(v.toArray() as V3, nv.toArray() as V3, col.setScalar(shade), 0.25 + x * 0.24, 0.5 + z * 0.48);
        }
    }
    return g.build();
}

/** Low, wide shrub or hedge plant, 1 unit across. */
export function shrubTemplate(fine = true) {
    const g = new Cards(), r = rng(77), col = new THREE.Color();
    for (let i = 0; i < (fine ? 9 : 5); i++) {
        const a = i * 1.3, h = 0.42 + r() * 0.16, c: V3 = [(r() - 0.5) * 0.4, h * 0.62, (r() - 0.5) * 0.4], dx = Math.cos(a) * h, dz = Math.sin(a) * h;
        for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
            const n = new THREE.Vector3(c[0] + dx * x, 0.6, c[2] + dz * x).normalize();
            g.vert([c[0] + dx * x, Math.max(0, c[1] + y * h), c[2] + dz * x], n.toArray() as V3, col.setScalar(0.62 + 0.38 * (y > 0 ? 1 : 0)), 0.25 + x * 0.23, 0.5 + y * 0.46);
        }
    }
    return g.build();
}

/** Coconut palm, 1 unit tall, with arching feathered fronds and a cluster of nuts. */
export function palmTemplate(fine = true) {
    const g = new Cards(), r = rng(12), bow = (t: number): V3 => [Math.sin(t * 1.25) * 0.1, t * 0.84, 0];
    const seg = fine ? 7 : 4;
    for (let i = 0; i < seg; i++) g.limb(bow(i / seg), bow((i + 1) / seg), 0.021 - 0.009 * (i / seg), 0.021 - 0.009 * ((i + 1) / seg), i % 2 ? '#a3917a' : '#94836d', 6);
    const [tx, ty] = bow(1), col = new THREE.Color(), n = fine ? 17 : 10, parts = fine ? 5 : 3;
    if (fine) for (let i = 0; i < 5; i++) g.limb([tx + Math.cos(i * 1.26) * 0.022, ty - 0.035, Math.sin(i * 1.26) * 0.022], [tx + Math.cos(i * 1.26) * 0.024, ty - 0.01, Math.sin(i * 1.26) * 0.024], 0.014, 0.008, i % 2 ? '#8a8a3c' : '#7a5a34', 5);
    for (let f = 0; f < n; f++) {
        const a = f * 2.4 + r() * 0.3, lift = 0.95 - (f / n) * 1.25, len = 0.34 + r() * 0.05, ca = Math.cos(a), sa = Math.sin(a), tilt = (r() - 0.5) * 0.7;
        const at = (t: number): V3 => { const reach = len * (t - 0.12 * t * t * lift); return [tx + ca * reach, ty + len * (lift * t - (0.62 + 0.25 * lift) * t * t), sa * reach]; };
        for (let i = 0; i < parts; i++) {
            const t0 = i / parts, t1 = (i + 1) / parts, P = at(t0), Q = at(t1), w = 0.068;
            // Two half-blades folded along the midrib.
            for (const e of [-1, 1]) {
                const off = (p: V3): V3 => [p[0] - sa * w * e, p[1] - w * (0.35 + tilt * e), p[2] + ca * w * e];
                const quad: [V3, number, number][] = [[P, t0, 0], [Q, t1, 0], [off(Q), t1, e], [P, t0, 0], [off(Q), t1, e], [off(P), t0, e]];
                for (const [p, t, s] of quad) { const m = new THREE.Vector3((p[0] - tx) * 1.6, 0.35 + lift * 0.2, p[2] * 1.6).normalize(); g.vert(p, m.toArray() as V3, col.setScalar((f > n * 0.75 ? 0.72 : 1) * (0.75 + 0.3 * t)), 0.5 + t * 0.498, 1 - 0.1875 + s * 0.18); }
            }
        }
    }
    return g.build();
}

/** Standing person, 1 unit tall. White parts take the clothing colour; `sari` gives a long skirt. */
export function personTemplate(sari = false) {
    const g = new Geo(), skin = '#8a5a3c', hair = '#17120f', dark = '#2b2f3a';
    const round = (w0: number, d0: number, w1: number, d1: number, h: number, seg = 8) => { const c = new THREE.CylinderGeometry(1, 1, h, seg, 1).translate(0, h / 2, 0), P = c.attributes.position; for (let i = 0; i < P.count; i++) { const top = P.getY(i) > h / 2; P.setX(i, P.getX(i) * (top ? w1 : w0)); P.setZ(i, P.getZ(i) * (top ? d1 : d0)); } c.computeVertexNormals(); return c; };
    if (sari) {
        g.add(round(0.125, 0.105, 0.09, 0.07, 0.58, 10), '#ffffff', M(0, 0.01, 0));
        g.add(span2([0.1, 0.78, 0.03], [-0.09, 0.5, 0.075], 0.035), '#ffffff');
    } else for (const e of [-1, 1]) {
        g.add(round(0.034, 0.038, 0.05, 0.055, 0.47, 7), dark, M(e * 0.052, 0.02, e * 0.02));
        g.add(new THREE.BoxGeometry(0.055, 0.03, 0.13), '#1a1714', M(e * 0.052, 0.015, 0.025 + e * 0.02));
    }
    g.add(round(sari ? 0.09 : 0.1, 0.066, 0.115, 0.064, 0.28), '#ffffff', M(0, sari ? 0.55 : 0.47, 0));
    g.add(round(0.115, 0.064, 0.05, 0.045, 0.06), '#ffffff', M(0, sari ? 0.83 : 0.75, 0));
    const sh = sari ? 0.85 : 0.79;
    for (const e of [-1, 1]) {
        g.add(span2([e * 0.118, sh, 0], [e * 0.148, sh - 0.16, 0.01], 0.031), '#ffffff');
        g.add(span2([e * 0.148, sh - 0.15, 0.01], [e * 0.138, sh - 0.35, 0.06], 0.021), skin);
    }
    g.add(new THREE.CylinderGeometry(0.03, 0.034, 0.06, 7), skin, M(0, 0.855, 0));
    g.add(new THREE.SphereGeometry(0.062, 10, 8), skin, M(0, 0.925, 0.004, 0, 0.95, 1.15, 1));
    g.add(new THREE.SphereGeometry(0.067, 10, 6, 0, 6.3, 0, 1.75), hair, M(0, 0.935, -0.008, 0, 0.98, 1.12, 1.02));
    if (sari) g.add(new THREE.SphereGeometry(0.032, 7, 5), hair, M(0, 0.9, -0.07));
    return g.template();
}
const span2 = (a: V3, b: V3, r: number) => new THREE.CylinderGeometry(1, 1, 1, 6).applyMatrix4(span(a, b, r));

export type Feature = { k: string; id: number; p: V2[]; h?: string; l?: number; n?: string; roof?: number; t?: number };

/** Adds turf, soil or tar grain to painted ground, chosen by the colour underneath. */
function grained(mat: THREE.MeshStandardMaterial, radius: number) {
    mat.onBeforeCompile = (sh) => {
        sh.uniforms.grain = { value: textures.ground };
        sh.uniforms.uWet = shared.uWet;
        sh.uniforms.uNight = shared.uNight;
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', `#include <common>\nuniform sampler2D grain; uniform float uWet, uNight; float gH = 0., puddle = 0.;\n${NOISE}`)
            .replace('#include <map_fragment>', `#include <map_fragment>
                { vec2 m = (vMapUv-.5)*${(radius * 2).toFixed(1)}; vec3 c = diffuseColor.rgb;
                  float hi = max(c.r,max(c.g,c.b)), lo = min(c.r,min(c.g,c.b)), sat = (hi-lo)/max(hi,1e-3);
                  float green = smoothstep(.0,.12,(c.g-c.r)/max(hi,1e-3)+.1)*smoothstep(.1,.3,sat), tar = 1.-smoothstep(.12,.22,sat);
                  vec3 a = texture2D(grain, m/3.7).rgb, b = texture2D(grain, m.yx/17.3+.3).rgb;
                  float g = mix(mix(a.g*.6+b.g*.4, a.r*.55+b.r*.45, green), a.b*.7+b.b*.3, tar)*2.-1.;
                  float patches = vnoise(vec3(m*.09,1.))*.6 + vnoise(vec3(m*.43,4.))*.4;
                  diffuseColor.rgb *= 1. + g*mix(1.1,.5,tar);
                  diffuseColor.rgb *= mix(vec3(.78+.4*patches), mix(vec3(1.18,1.02,.72), vec3(.8,.92,.82), smoothstep(.3,.65,patches)), green*.7);
                  puddle = uWet*smoothstep(.5,.62,vnoise(vec3(m*.16,8.))*.6+vnoise(vec3(m*.5,2.))*.4+.05*tar);
                  diffuseColor.rgb *= 1.-.38*uWet-.2*puddle;
                  gH = g*mix(.05,.012,tar)*(1.-puddle); }`)
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .5, uWet), .06, puddle);')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb*uNight*2.2;')
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
                { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 mx = dFdx(vMapUv)*${(radius * 2).toFixed(1)};
                  float k = length(px)/max(length(mx), 1e-6)*clamp(1.-length(mx)*4., 0., 1.);
                  vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1);
                  normal = normalize(abs(det)*normal - sign(det)*(dFdx(gH)*k*r1 + dFdy(gH)*k*r2)); }`);
    };
    mat.customProgramCacheKey = () => 'ground' + radius + !!mat.emissiveMap;
    return mat;
}

/** Pools of light on the ground under street lamps, seen only after dark. */
function lampPools(radius: number, lamps: V2[]) {
    const cv = document.createElement('canvas'), n = 512;
    cv.width = cv.height = n;
    const c = cv.getContext('2d')!;
    c.fillStyle = '#000'; c.fillRect(0, 0, n, n);
    c.translate(n / 2, n / 2); c.scale(n / 2 / radius, n / 2 / radius);
    c.globalCompositeOperation = 'lighter';
    for (const [x, z] of lamps) {
        const g = c.createRadialGradient(x, z, 0, x, z, 13);
        g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(0.35, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(x - 13, z - 13, 26, 26);
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

/** Paints a place's ground (streets, water, lawns) from map data. */
export function groundDisc(radius: number, size: number, base: string, paint: (c: CanvasRenderingContext2D, line: (p: V2[], close?: boolean) => void) => void, lamps: V2[] = []) {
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
    const pools = lamps.length ? lampPools(radius, lamps) : null;
    const mesh = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 72).rotateX(-Math.PI / 2),
        grained(new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4, ...(pools && { emissiveMap: pools, emissive: '#ffb566' }) }), radius));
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
    /** Lights that only show during the festival. */
    festival?: THREE.Object3D;
};
