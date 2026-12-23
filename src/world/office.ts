import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Geo, Inst, M, NOISE, UNIT_BOX, V3, shared, shrubTemplate, span, surface } from './kit';
import { siteFont } from './places/parts';
import type { View } from './stops';

/**
 * A room behind the bowed windows of the Neurealm stop. The room itself is
 * imagined; what its objects tell about the work is not. Metres, with the
 * window wall to the north (-z) and the visitor coming in from the south.
 */
export const TOUCHES = ['laptop', 'phone', 'dashboard', 'board', 'awards'] as const;
export type Touch = (typeof TOUCHES)[number];
export type Office = ReturnType<typeof buildOffice>;

const W = 12, D = 9, H = 2.9;
type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void;

function picture(w: number, h: number, paint: Paint, repeat?: [number, number]) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    paint(cv.getContext('2d')!, w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
}
const soft = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/* ---------- what the screens show ---------- */
const CODE: [number, string, string][] = [
    [0, '#c792ea', '@RestController'], [0, '#c792ea', 'class '], [0, '#82aaff', 'CircleController {'], [0, '', ''],
    [1, '#c792ea', '@PostMapping("/circle/delegates")'], [1, '#82aaff', 'Mono<Delegate> link(@RequestBody LinkRequest request) {'],
    [2, '#d6deeb', 'return delegates.verify(request)'], [3, '#addb67', '.flatMap(circle::link)'], [3, '#addb67', '.doOnNext(events::publish);'], [1, '#82aaff', '}'], [0, '', ''],
    [1, '#c792ea', '@PostMapping("/lite/autopay")'], [1, '#82aaff', 'Mono<Mandate> autopay(@RequestBody MandateRequest request) {'],
    [2, '#d6deeb', 'return mandates.create(request)'], [3, '#addb67', '.doOnNext(events::publish);'], [1, '#82aaff', '}'], [0, '#82aaff', '}'],
];
const editor: Paint = (c, w, h) => {
    c.fillStyle = '#12203a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#0c172c'; c.fillRect(0, 0, w, h * 0.07); c.fillRect(0, 0, w * 0.17, h);
    const f = h * 0.036;
    c.font = `600 ${f}px ${siteFont()}`; c.fillStyle = '#d6deeb'; c.fillText('CircleController.java', w * 0.19, h * 0.05);
    c.font = `500 ${f * 0.9}px ${siteFont()}`;
    ['upi-circle', 'upi-lite', 'mandates', 'payments', 'notify'].forEach((t, i) => { c.fillStyle = i ? '#7f8fb0' : '#f2c11d'; c.fillText(t, w * 0.02, h * (0.13 + i * 0.055)); });
    c.font = `500 ${f}px ui-monospace, Menlo, Consolas, monospace`;
    CODE.forEach(([indent, color, text], i) => { c.fillStyle = '#4b5d80'; c.fillText(String(i + 1), w * 0.185, h * (0.135 + i * 0.05)); c.fillStyle = color || '#fff'; c.fillText(text, w * (0.225 + indent * 0.03), h * (0.135 + i * 0.05), w * (0.76 - indent * 0.03)); });
};
const terminal: Paint = (c, w, h) => {
    c.fillStyle = '#14161c'; c.fillRect(0, 0, w, h);
    c.font = `500 ${h * 0.045}px ui-monospace, Menlo, Consolas, monospace`;
    ['$ kubectl rollout status deploy/upi-circle', 'successfully rolled out', '$ kubectl rollout status deploy/upi-lite', 'successfully rolled out', '$ _'].forEach((t, i) => { c.fillStyle = t[0] === '$' ? '#e8ebf0' : '#7fd88f'; c.fillText(t, w * 0.04, h * (0.12 + i * 0.09)); });
};
/** Shapes only: there are no real figures to show, so none are drawn. */
const graphs: Paint = (c, w, h) => {
    c.fillStyle = '#101622'; c.fillRect(0, 0, w, h);
    const box = (x: number, y: number, bw: number, bh: number, name: string, draw: (x: number, y: number, bw: number, bh: number) => void) => {
        c.fillStyle = '#1b2333'; c.beginPath(); c.roundRect(x * w, y * h, bw * w, bh * h, h * 0.015); c.fill();
        c.fillStyle = '#c9d3e6'; c.font = `600 ${h * 0.042}px ${siteFont()}`; c.fillText(name, (x + 0.012) * w, (y + 0.06) * h);
        draw((x + 0.012) * w, (y + 0.09) * h, (bw - 0.024) * w, (bh - 0.12) * h);
    };
    const line = (color: string, seed: number, mid: number) => (x: number, y: number, bw: number, bh: number) => {
        const at = (i: number) => y + bh * (mid + 0.2 * Math.sin(i * 0.31 + seed) + 0.09 * Math.sin(i * 0.9 + seed * 3) + 0.05 * Math.sin(i * 2.3 + seed));
        c.beginPath(); for (let i = 0; i <= 48; i++) c.lineTo(x + (bw * i) / 48, at(i));
        c.strokeStyle = color; c.lineWidth = h * 0.008; c.stroke(); c.lineTo(x + bw, y + bh); c.lineTo(x, y + bh); c.globalAlpha = 0.18; c.fillStyle = color; c.fill(); c.globalAlpha = 1;
    };
    box(0.02, 0.04, 0.47, 0.44, 'Kafka', line('#f2c11d', 1, 0.45)); box(0.51, 0.04, 0.47, 0.44, 'Redis', line('#ff7d5c', 4, 0.5));
    box(0.02, 0.52, 0.3, 0.44, 'MySQL', line('#59c2ff', 2, 0.55));
    box(0.34, 0.52, 0.3, 0.44, 'Kubernetes', (x, y, bw, bh) => { for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { c.fillStyle = '#58c98a'; c.beginPath(); c.roundRect(x + (bw * i) / 5, y + (bh * j) / 3, bw / 6, bh / 4.2, 4); c.fill(); } });
    box(0.66, 0.52, 0.32, 0.44, 'Dynatrace', (x, y, bw, bh) => { for (let i = 0; i < 12; i++) { const k = 0.35 + 0.3 * Math.sin(i * 0.8) + 0.2 * Math.sin(i * 2.1); c.fillStyle = '#8f8bff'; c.fillRect(x + (bw * i) / 12, y + bh * (1 - k), bw / 17, bh * k); } });
};
const app: Paint = (c, w, h) => {
    c.fillStyle = '#f7f4f2'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#8f1d2c'; c.beginPath(); c.roundRect(0, 0, w, h * 0.27, [0, 0, w * 0.1, w * 0.1]); c.fill();
    c.fillStyle = '#fff'; c.font = `700 ${w * 0.115}px ${siteFont()}`; c.fillText('UPI', w * 0.08, h * 0.14); c.font = `500 ${w * 0.075}px ${siteFont()}`; c.fillText('Pay from your phone', w * 0.08, h * 0.2);
    [['UPI Circle', 'Let family pay', '#f2b21d'], ['AutoPay', 'for UPI Lite', '#2f8a7d']].forEach(([a, b, color], i) => {
        const y = h * (0.32 + i * 0.2);
        c.fillStyle = '#fff'; c.beginPath(); c.roundRect(w * 0.06, y, w * 0.88, h * 0.17, w * 0.05); c.fill(); c.strokeStyle = '#e3dcd8'; c.lineWidth = 2; c.stroke();
        c.fillStyle = color; c.beginPath(); c.arc(w * 0.2, y + h * 0.085, w * 0.085, 0, 7); c.fill();
        c.fillStyle = '#231a1c'; c.font = `700 ${w * 0.09}px ${siteFont()}`; c.fillText(a, w * 0.34, y + h * 0.075); c.fillStyle = '#6b5d5f'; c.font = `500 ${w * 0.07}px ${siteFont()}`; c.fillText(b, w * 0.34, y + h * 0.125);
    });
    c.fillStyle = '#8f1d2c'; c.beginPath(); c.roundRect(w * 0.06, h * 0.84, w * 0.88, h * 0.09, w * 0.08); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 ${w * 0.085}px ${siteFont()}`; c.fillText('Pay', w * 0.5, h * 0.9); c.textAlign = 'left';
};
const plan: Paint = (c, w, h) => {
    c.fillStyle = '#fbfbf8'; c.fillRect(0, 0, w, h);
    c.lineCap = c.lineJoin = 'round';
    const pen = (color: string, size: number) => { c.strokeStyle = c.fillStyle = color; c.lineWidth = h * 0.008; c.font = `600 ${h * size}px ${siteFont()}`; };
    pen('#1f4fa3', 0.11); c.fillText('athenahealth Rules 2.0', w * 0.05, h * 0.15);
    c.beginPath(); c.moveTo(w * 0.05, h * 0.19); c.quadraticCurveTo(w * 0.35, h * 0.205, w * 0.62, h * 0.185); c.stroke();
    const card = (x: number, y: number, a: string, b: string, color: string) => { pen(color, 0.075); c.strokeRect(w * x, h * y, w * 0.24, h * 0.24); c.textAlign = 'center'; c.fillText(a, w * (x + 0.12), h * (y + 0.11)); c.font = `500 ${h * 0.055}px ${siteFont()}`; c.fillText(b, w * (x + 0.12), h * (y + 0.19)); c.textAlign = 'left'; };
    const arrow = (x0: number, y0: number, x1: number, y1: number) => { pen('#2b2b30', 0.05); const a = Math.atan2((y1 - y0) * h, (x1 - x0) * w), s = h * 0.035; c.beginPath(); c.moveTo(w * x0, h * y0); c.lineTo(w * x1, h * y1); c.lineTo(w * x1 - Math.cos(a - 0.5) * s, h * y1 - Math.sin(a - 0.5) * s); c.moveTo(w * x1, h * y1); c.lineTo(w * x1 - Math.cos(a + 0.5) * s, h * y1 - Math.sin(a + 0.5) * s); c.stroke(); };
    card(0.05, 0.3, 'Old rules', 'on Linux', '#2b2b30'); arrow(0.31, 0.42, 0.37, 0.42);
    card(0.38, 0.3, 'Perl scripts', 'to move them', '#b5322a'); arrow(0.64, 0.42, 0.7, 0.42);
    card(0.71, 0.3, 'Red Hat DMN', 'new home', '#1f7a4d'); arrow(0.83, 0.56, 0.83, 0.66);
    card(0.71, 0.68, 'Tests', 'JUnit, Cucumber', '#1f4fa3'); card(0.05, 0.68, 'React.js', 'front end', '#1f7a4d'); arrow(0.7, 0.8, 0.31, 0.8);
};

export function buildOffice(renderer: THREE.WebGLRenderer, lite: boolean) {
    const scene = new THREE.Scene(), made: { dispose(): void }[] = [];
    const std = (o: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial(o); made.push(m); return m; };
    const tex = (...a: Parameters<typeof picture>) => { const t = picture(...a); made.push(t); return t; };
    const matt = new Geo(), satin = new Geo(), metal = new Geo(), cloth = new Geo();
    const show = (g: THREE.BufferGeometry, m: THREE.Material, at: THREE.Matrix4, cast = false) => { const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; o.matrix.copy(at); o.castShadow = cast; o.receiveShadow = true; scene.add(o); return o; };
    const screen = (w: number, h: number, at: THREE.Matrix4, px: number, paint: Paint) => show(new THREE.PlaneGeometry(w, h), (() => { const m = new THREE.MeshBasicMaterial({ map: tex(px, Math.round((px * h) / w), paint) }); made.push(m); return m; })(), at);

    /* ---------- the shell ---------- */
    const carpet = tex(512, 512, (c, w) => {
        for (const [x, y, k] of [[0, 0, 0], [1, 0, 1], [0, 1, 1], [1, 1, 0]]) { c.fillStyle = k ? '#5b6670' : '#535e69'; c.fillRect((x * w) / 2, (y * w) / 2, w / 2, w / 2); }
        for (let i = 0; i < 26000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.1)'; const x = Math.random() * w, y = Math.random() * w, flip = (x < w / 2) === (y < w / 2); c.fillRect(x, y, flip ? 2 : 7, flip ? 7 : 2); }
    }, [W / 1.2, D / 1.2]);
    show(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), std({ map: carpet, roughness: 0.96 }), M());
    const tiles = tex(256, 256, (c, w) => { c.fillStyle = '#eceeed'; c.fillRect(0, 0, w, w); for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(90,95,100,.22)'; c.fillRect(Math.random() * w, Math.random() * w, 2, 2); } c.strokeStyle = '#c5cacc'; c.lineWidth = 7; c.strokeRect(0, 0, w, w); }, [W / 0.6, D / 0.6]);
    show(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std({ map: tiles, roughness: 0.95 }), M(0, H, 0));
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.55, 2.4) }); made.push(glow);
    const panels = new Geo();
    for (const x of [-4.2, -1.2, 1.8, 4.8]) for (const z of [-2.7, 0.3, 3.3]) { panels.add(UNIT_BOX, '#ffffff', M(x, H - 0.012, z, 0, 0.56, 0.02, 1.16)); matt.box(x, H - 0.006, z, 0.62, 0.01, 1.22, '#d3d8d9'); }
    scene.add(panels.build(glow, false, false));
    const wall = '#eef0ec', accent = '#2f5f86';
    matt.box(-W / 2 - 0.06, 0, 0, 0.12, H, D, wall); matt.box(W / 2 + 0.06, 0, 0, 0.12, H, D, wall); matt.box(0, 0, D / 2 + 0.06, W, H, 0.12, wall);
    for (const e of [-1, 1]) matt.box(e * (W / 2 - 0.012), 0, 0, 0.024, 0.1, D, '#6b747a');

    // Window wall: a shallow bow of tall panes on the left, and solid wall for the big screen on the right.
    const x0 = -5.6, x1 = 1.9, sag = 0.9, n = 7, rad = ((x1 - x0) ** 2 / 8 / sag) + sag / 2, mid = (x0 + x1) / 2;
    const bow = (i: number): V3 => { const a = Math.asin((x1 - x0) / 2 / rad) * ((i / n) * 2 - 1); return [mid + Math.sin(a) * rad, 0, -D / 2 - (Math.cos(a) * rad - (rad - sag))]; };
    const glass = std({ color: '#9fc6d6', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.14, envMapIntensity: 1.2 });
    const panes = new Geo();
    for (let i = 0; i < n; i++) {
        const a = bow(i), b = bow(i + 1), len = Math.hypot(b[0] - a[0], b[2] - a[2]), F = M((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2, -Math.atan2(b[2] - a[2], b[0] - a[0])), at = (m: THREE.Matrix4) => F.clone().multiply(m);
        matt.add(UNIT_BOX, wall, at(M(0, 0, 0, 0, len + 0.03, 0.62, 0.12))); satin.add(UNIT_BOX, '#dfe3e2', at(M(0, 0.62, 0.05, 0, len + 0.04, 0.035, 0.26)));
        matt.add(UNIT_BOX, wall, at(M(0, H - 0.28, 0, 0, len + 0.03, 0.28, 0.12))); metal.add(UNIT_BOX, '#6d767b', at(M(0, 1.95, 0, 0, len, 0.045, 0.07)));
        panes.add(UNIT_BOX, '#ffffff', at(M(0, 0.65, 0, 0, len, H - 0.93, 0.012)));
        satin.add(UNIT_BOX, '#e9ebe6', at(M(0, H - 0.52 - 0.1 * (i % 3), 0.1, 0, len - 0.07, 0.24 + 0.1 * (i % 3), 0.012)));
    }
    for (let i = 0; i <= n; i++) { const a = bow(i); metal.box(a[0], 0.62, a[2], 0.06, H - 0.9, 0.09, '#6d767b'); }
    scene.add(panes.build(glass, false, false));
    matt.box((-W / 2 + x0) / 2, 0, -D / 2, x0 + W / 2, H, 0.16, wall); matt.box((x1 + W / 2) / 2, 0, -D / 2, W / 2 - x1, H, 0.16, accent);
    // Floor and ceiling carry on into the bow.
    const bay = new THREE.Shape(); bay.moveTo(x0, D / 2 - 0.01); for (let i = 0; i <= n; i++) { const a = bow(i); bay.lineTo(a[0], -a[2]); } bay.lineTo(x1, D / 2 - 0.01);
    show(new THREE.ShapeGeometry(bay).rotateX(-Math.PI / 2), std({ color: '#57626c', roughness: 0.96 }), M());
    show(new THREE.ShapeGeometry(bay).rotateX(-Math.PI / 2).scale(1, -1, 1), std({ color: '#e6e8e7', roughness: 0.95, side: THREE.DoubleSide }), M(0, H, 0));

    // Outside: sky, a hazy row of buildings with lit windows, palms and rain, from the light at the stop.
    const out = { sky: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, night: shared.uNight, wet: shared.uWet, time: shared.uTime };
    const view = new THREE.ShaderMaterial({
        uniforms: out, side: THREE.BackSide,
        vertexShader: 'varying vec2 q; void main(){ q = vec2(atan(position.x,-position.z)*14., position.y); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 q; uniform vec3 sky, low, sun; uniform float night, wet, time; ${NOISE}
            void main(){
              float y = q.y+.2;
              vec3 c = mix(low, sky, smoothstep(0.,7.,y)) ;
              float cl = smoothstep(.48-.3*wet,.75-.2*wet,vnoise(vec3(q.x*.28+time*.01,y*.8,1.))*.6+vnoise(vec3(q.x*.8,y*2.,4.))*.4);
              c = mix(c, mix(low,sun,.4*(1.-night)*(1.-wet)), cl*.7*smoothstep(.4,2.,y));
              for (int k=0;k<3;k++){
                float f = float(k), s = 1.5+f*.75, id = floor(q.x/s+f*3.7), h = (2.5-f*.55)*(.25+h13(vec3(id,f,2.)));
                float x = fract(q.x/s+f*3.7), in1 = step(y,h)*step(.04,x);
                vec3 wall = mix(vec3(.78,.74,.68), vec3(.55,.62,.68), h13(vec3(id,f,5.)))*(low*.55+sun*.28*(1.-night));
                vec2 g = vec2(x*s*4., y*4.5); vec2 cell = floor(g), u = fract(g);
                float win = step(.25,u.x)*step(u.x,.75)*step(.3,u.y)*step(u.y,.8);
                wall = mix(wall, wall*.42, win) + win*night*step(.55,h13(vec3(cell,id)))*vec3(1.,.66,.34)*.75;
                c = mix(c, mix(low, wall, .5+f*.22), in1);
              }
              float tree = .15+.55*vnoise(vec3(q.x*1.1,2.,9.))+.25*vnoise(vec3(q.x*4.,y*5.,3.));
              c = mix(c, vec3(.16,.24,.1)*(.55+.9*vnoise(vec3(q.x*5.,y*7.,6.)))*(low*.6+sun*.35*(1.-night)), smoothstep(.03,-.03,y-tree));
              c += wet*.09*low*step(.975,vnoise(vec3(q.x*34.,y*1.4+time*13.,7.))+.25);
              gl_FragColor = vec4(c*1.15,1.);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`,
    });
    made.push(view);
    const far = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 14, 48, 1, true).translate(0, 3, 0), view); far.position.set(-1.8, 0, 0); scene.add(far);

    /* ---------- furniture ---------- */
    const chair = (x: number, z: number, ry: number, color = '#2f4f6e') => {
        const at = (m: THREE.Matrix4) => M(x, 0, z, ry).multiply(m), tube = (a: V3, b: V3, r: number, c = '#23272b') => metal.add(new THREE.CylinderGeometry(1, 1, 1, 8), c, at(span(a, b, r)));
        for (let i = 0; i < 5; i++) { const a = i * 1.2566, e: V3 = [Math.sin(a) * 0.3, 0.075, Math.cos(a) * 0.3]; tube([0, 0.13, 0], e, 0.02); metal.add(new THREE.SphereGeometry(0.032, 8, 6), '#15181a', at(M(e[0], 0.034, e[2]))); }
        tube([0, 0.1, 0], [0, 0.44, 0], 0.026, '#8d9599');
        cloth.add(soft(0.5, 0.085, 0.49, 0.04), color, at(M(0, 0.485, 0)));
        const back = at(M(0, 0.86, 0.25)).multiply(new THREE.Matrix4().makeRotationX(0.13)); cloth.add(soft(0.46, 0.58, 0.06, 0.03), color, back);
        tube([0, 0.45, 0.18], [0, 0.72, 0.29], 0.022);
        for (const e of [-1, 1]) { tube([e * 0.27, 0.47, 0.05], [e * 0.29, 0.69, 0.05], 0.014); cloth.add(soft(0.055, 0.03, 0.27, 0.014), '#1d2124', at(M(e * 0.29, 0.7, 0.02))); }
    };
    const monitor = (m: THREE.Matrix4, w: number, paint: Paint | null) => {
        const h = w * 0.58, at = (q: THREE.Matrix4) => m.clone().multiply(q);
        satin.add(soft(w + 0.025, h + 0.03, 0.035, 0.008), '#1b1e21', at(M(0, 0.16 + h / 2, 0)));
        metal.add(UNIT_BOX, '#8f979b', at(M(0, 0, -0.05, 0, 0.05, 0.3, 0.02))); metal.add(soft(0.24, 0.012, 0.18, 0.005), '#8f979b', at(M(0, 0.006, -0.03)));
        if (paint) screen(w, h, at(M(0, 0.16 + h / 2, 0.0185)), 1024, paint);
    };
    const desk = (x: number, z: number, w: number, top = '#e8e0d2') => {
        satin.add(soft(w, 0.03, 0.78, 0.01), top, M(x, 0.735, z)); matt.box(x, 0.28, z - 0.33, w - 0.1, 0.42, 0.02, '#cdd2d2');
        for (const e of [-1, 1]) for (const f of [-1, 1]) metal.box(x + e * (w / 2 - 0.05), 0, z + f * 0.32, 0.045, 0.72, 0.045, '#c3c8ca');
        cloth.add(soft(w, 0.42, 0.035, 0.01), '#4c7691', M(x, 0.96, z - 0.41)); metal.box(x, 1.17, z - 0.41, w, 0.015, 0.045, '#c9cecf');
        matt.box(x + w / 2 - 0.27, 0.06, z + 0.02, 0.38, 0.56, 0.5, '#d9dddc'); for (const y of [0.17, 0.35, 0.53]) metal.box(x + w / 2 - 0.27, y, z + 0.275, 0.13, 0.014, 0.014, '#7e878b');
    };
    const mug = (x: number, z: number, color: string) => { const g = new THREE.CylinderGeometry(0.038, 0.034, 0.09, 18); satin.add(g, color, M(x, 0.795, z)); satin.add(new THREE.CylinderGeometry(0.033, 0.033, 0.004, 18), '#3b2416', M(x, 0.84, z)); satin.add(new THREE.TorusGeometry(0.024, 0.006, 6, 14), color, M(x + 0.042, 0.795, z)); };
    const keys = (x: number, z: number) => { satin.add(soft(0.42, 0.018, 0.13, 0.006), '#2a2e32', M(x, 0.76, z)); for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) satin.box(x - 0.186 + i * 0.0286, 0.767, z - 0.042 + j * 0.028, 0.023, 0.007, 0.022, '#474d53'); satin.add(new THREE.SphereGeometry(0.035, 12, 8), '#2a2e32', M(x + 0.3, 0.755, z, 0, 0.8, 0.5, 1.2)); };

    // Guru's desk, in the middle, turned so the visitor stands behind the chair.
    const dx = -0.5, dz = 0.35;
    desk(dx, dz, 2.1);
    monitor(M(dx + 0.12, 0.75, dz - 0.16), 0.62, terminal); keys(dx + 0.12, dz + 0.17); mug(dx + 0.93, dz - 0.18, '#f2c11d');
    // Laptop: base, keys and a lid leaning back.
    {
        const L = M(dx - 0.62, 0.75, dz + 0.06, 0.22), at = (m: THREE.Matrix4) => L.clone().multiply(m), lid = at(M(0, 0.014, -0.125)).multiply(new THREE.Matrix4().makeRotationX(-0.26));
        metal.add(soft(0.37, 0.016, 0.25, 0.007), '#a9b0b4', at(M(0, 0.008, 0))); satin.add(UNIT_BOX, '#1f2326', at(M(0, 0.0155, -0.03, 0, 0.32, 0.002, 0.115))); satin.add(UNIT_BOX, '#8e969a', at(M(0, 0.0155, 0.075, 0, 0.11, 0.0015, 0.07)));
        for (let i = 0; i < 13; i++) for (let j = 0; j < 4; j++) satin.add(UNIT_BOX, '#3d4348', at(M(-0.148 + i * 0.0247, 0.017, -0.075 + j * 0.028, 0, 0.02, 0.003, 0.022)));
        metal.add(soft(0.37, 0.25, 0.009, 0.004), '#a9b0b4', lid.clone().multiply(M(0, 0.125, 0))); satin.add(UNIT_BOX, '#0e1013', lid.clone().multiply(M(0, 0.004, 0.0048, 0, 0.362, 0.242, 0.001)));
        screen(0.346, 0.222, lid.clone().multiply(M(0, 0.127, 0.0062)), 1280, editor);
    }
    // Phone on a small stand, a notebook and a pen.
    {
        const P = M(dx + 0.68, 0.752, dz + 0.12, -0.28), at = (m: THREE.Matrix4) => P.clone().multiply(m), up = at(M(0, 0.02, 0)).multiply(new THREE.Matrix4().makeRotationX(-0.28));
        metal.add(soft(0.09, 0.012, 0.09, 0.005), '#8f979b', at(M(0, 0.006, -0.02))); metal.add(UNIT_BOX, '#8f979b', at(M(0, 0, -0.045, 0, 0.03, 0.1, 0.01)));
        satin.add(soft(0.082, 0.172, 0.01, 0.005), '#15171b', up.clone().multiply(M(0, 0.086, 0))); screen(0.075, 0.162, up.clone().multiply(M(0, 0.086, 0.0057)), 512, app);
        satin.add(soft(0.15, 0.014, 0.21, 0.004), '#8f1d2c', M(dx - 0.2, 0.758, dz + 0.24, 0.12)); metal.add(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 8).rotateX(Math.PI / 2), '#1f4fa3', M(dx - 0.2, 0.77, dz + 0.24, 0.5));
    }
    chair(dx + 0.55, dz + 1.02, 0.75);
    // The team's desks around it.
    const idle: Paint = (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1d3d5c'); g.addColorStop(1, '#3c7e9c'); c.fillStyle = g; c.fillRect(0, 0, w, h); };
    for (const [x, z] of [[-3.7, 0.35], [2.7, 0.35], [-3.7, -2.3], [-0.5, -2.3], [2.7, -2.3]]) {
        desk(x, z, 2.1); chair(x + 0.2 * Math.sin(x * 5), z + 0.72, Math.sin(x * 3 + z) * 0.5);
        for (const e of z > 0 ? [-0.45, 0.4] : [0]) monitor(M(x + e, 0.75, z - 0.16, -e * 0.3), 0.56, idle);
        keys(x, z + 0.17); mug(x - 0.82, z - 0.1, ['#e9ebe6', '#d8733a', '#5fa8a0'][Math.abs(Math.round(x)) % 3]);
    }

    /* ---------- walls ---------- */
    // Big screen on the blue wall.
    satin.add(soft(2.12, 1.22, 0.06, 0.015), '#15181b', M(3.95, 1.62, -D / 2 + 0.12)); screen(2.04, 1.14, M(3.95, 1.62, -D / 2 + 0.152), lite ? 1024 : 1600, graphs);
    // Whiteboard on the left wall.
    const B = M(-W / 2 + 0.03, 1.55, -0.6, Math.PI / 2), onB = (m: THREE.Matrix4) => B.clone().multiply(m);
    metal.add(soft(2.5, 1.3, 0.03, 0.01), '#a9b0b4', onB(M(0, 0, 0))); metal.add(UNIT_BOX, '#a9b0b4', onB(M(0, -0.68, 0.05, 0, 1.6, 0.02, 0.09)));
    ['#1f4fa3', '#b5322a', '#1f7a4d'].forEach((c, i) => satin.add(new THREE.CylinderGeometry(0.01, 0.01, 0.13, 8).rotateZ(Math.PI / 2), c, onB(M(-0.4 + i * 0.2, -0.65, 0.05))));
    show(new THREE.PlaneGeometry(2.42, 1.22), std({ map: tex(lite ? 1024 : 1600, lite ? 516 : 806, plan), roughness: 0.25 }), onB(M(0, 0, 0.017)));
    // Award cabinet on the right wall, lit from within.
    const C = M(W / 2 - 0.2, 0, -1.2, -Math.PI / 2), onC = (m: THREE.Matrix4) => C.clone().multiply(m);
    matt.add(UNIT_BOX, '#7a5638', onC(M(0, 0.02, 0, 0, 2, 0.78, 0.38))); satin.add(UNIT_BOX, '#5d4029', onC(M(0, 0.8, 0, 0, 2.06, 0.035, 0.42)));
    for (const x of [-0.5, 0.5]) { satin.add(UNIT_BOX, '#8a6443', onC(M(x, 0.07, 0.192, 0, 0.96, 0.68, 0.012))); metal.add(UNIT_BOX, '#d9b45a', onC(M(x - Math.sign(x) * 0.4, 0.38, 0.205, 0, 0.018, 0.16, 0.018))); }
    matt.add(UNIT_BOX, '#efe7d8', onC(M(0, 0.835, -0.18, 0, 2, 0.85, 0.02))); for (const y of [1.685]) satin.add(UNIT_BOX, '#5d4029', onC(M(0, y, 0, 0, 2.06, 0.035, 0.42)));
    for (const x of [-1, 1]) satin.add(UNIT_BOX, '#5d4029', onC(M(x, 0.835, 0, 0, 0.03, 0.85, 0.4)));
    const strip = new Geo(); strip.add(UNIT_BOX, '#fff', onC(M(0, 1.672, 0.1, 0, 1.9, 0.012, 0.03))); scene.add(strip.build(glow, false, false));
    const crystal = std({ color: '#cfe9f5', roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.62, envMapIntensity: 2.2 }), gold = std({ color: '#e3b04b', roughness: 0.22, metalness: 0.95 });
    const plate = (x: number, text: string) => show(new THREE.PlaneGeometry(0.34, 0.06), std({ roughness: 0.35, metalness: 0.4, map: tex(512, 90, (c, w, h) => { c.fillStyle = '#ecd08b'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1d0c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.56}px ${siteFont()}`; c.fillText(text, w / 2, h * 0.54, w * 0.94); }) }), onC(M(x, 0.885, 0.125)));
    const foot = (x: number, w = 0.36) => satin.add(soft(w, 0.09, 0.2, 0.006), '#2a1f18', onC(M(x, 0.88, 0.02)));
    for (const x of [-0.72, -0.24, 0.24, 0.72]) foot(x);
    const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.055 : 0.13, a = (i / 10) * Math.PI * 2; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    show(new THREE.ExtrudeGeometry(star, { depth: 0.035, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), gold, onC(M(-0.72, 1.24, 0)), true); show(new THREE.CylinderGeometry(0.014, 0.03, 0.2, 12), gold, onC(M(-0.72, 1.02, 0.02)), true); plate(-0.72, 'STAR Performer');
    const shard = new THREE.Shape(); shard.moveTo(-0.11, 0); shard.lineTo(0.11, 0); shard.lineTo(0.15, 0.3); shard.lineTo(-0.02, 0.46); shard.lineTo(-0.13, 0.32);
    show(new THREE.ExtrudeGeometry(shard, { depth: 0.035, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }), crystal, onC(M(-0.24, 0.93, 0))); plate(-0.24, 'ABCD Edge Award');
    show(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 40).rotateX(Math.PI / 2), crystal, onC(M(0.24, 1.12, 0.02))); show(new THREE.TorusGeometry(0.16, 0.014, 10, 40), gold, onC(M(0.24, 1.12, 0.02)), true); show(new THREE.ExtrudeGeometry(star, { depth: 0.01, bevelEnabled: false }).scale(0.6, 0.6, 1), gold, onC(M(0.24, 1.12, 0.036))); plate(0.24, 'Spot Recognition');
    satin.add(soft(0.2, 0.4, 0.03, 0.012), '#1b1e24', onC(M(0.72, 1.135, 0.02))); screen(0.182, 0.375, onC(M(0.72, 1.135, 0.0365)), 512, (c, w, h) => { c.fillStyle = '#8f1d2c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `800 ${w * 0.24}px ${siteFont()}`; c.fillText('ABCD', w / 2, h * 0.5); c.font = `600 ${w * 0.085}px ${siteFont()}`; c.fillText('Replica of the app', w / 2, h * 0.58); }); plate(0.72, 'Spot Award');

    // Plants, a water cooler and a bin.
    const bush = new Inst(shrubTemplate(!lite), surface('leaf'));
    for (const [x, z, s] of [[-5.35, -3.7, 1.15], [1.45, -4.05, 1], [5.4, 0.9, 1.1]]) { satin.add(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 20), '#e9ebe6', M(x, 0.18, z)); matt.add(new THREE.CylinderGeometry(0.185, 0.185, 0.02, 20), '#3a2a1c', M(x, 0.35, z)); for (let i = 0; i < 3; i++) bush.push(M(x, 0.28 + i * 0.22, z, i * 2, s * (0.85 - i * 0.16), s * (0.9 - i * 0.05), s * (0.85 - i * 0.16)), ['#9fc47e', '#b9d69a', '#d6e8b8'][i]); }
    scene.add(bush.build());
    const fine = std({ vertexColors: true, roughness: 0.85 });
    for (const [g, m] of [[matt, fine], [cloth, fine], [satin, std({ vertexColors: true, roughness: 0.42 })], [metal, std({ vertexColors: true, roughness: 0.32, metalness: 0.75 })]] as const) scene.add(g.build(m));

    /* ---------- light ---------- */
    const hemi = new THREE.HemisphereLight('#ffffff', '#cfd0cc', 1.1), sun = new THREE.DirectionalLight('#fff', 2);
    sun.position.set(-5, 6.4, -9); sun.target.position.set(-0.8, 0, -0.5); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 24 });
    // Shadowless light from the ceiling, so furniture keeps its form at night.
    const down = new THREE.DirectionalLight('#fff6e6', 0.9); down.position.set(1.5, 5, 3);
    scene.add(hemi, sun, sun.target, down);
    let seen = -1, env: THREE.WebGLRenderTarget | null = null;
    /** Follows the light outside; the room reflects itself, so its reflections are redrawn when that changes. */
    const light = (l: { sky: THREE.Color; horizon: THREE.Color; sunColor: THREE.Color; power: number; night: number; wet: number }) => {
        out.sky.value.copy(l.sky); out.low.value.copy(l.horizon); out.sun.value.copy(l.sunColor);
        const day = (1 - l.night) * (1 - l.wet * 0.8);
        sun.color.copy(l.sunColor); sun.intensity = l.power * 0.8 * day; hemi.intensity = 0.95 + 0.45 * (1 - l.night); hemi.color.copy(l.sky).lerp(new THREE.Color('#ffffff'), 0.72);
        const key = Math.round((l.night + l.wet * 3 + l.power) * 4);
        if (key === seen) return;
        seen = key;
        const pm = new THREE.PMREMGenerator(renderer), old = env;
        scene.environment = null; glass.visible = crystal.visible = false;
        env = pm.fromScene(scene, 0.03, 0.1, 40, { position: new THREE.Vector3(0, 1.7, 1.6) });
        glass.visible = crystal.visible = true;
        scene.environment = env.texture; scene.environmentIntensity = 0.55;
        old?.dispose(); pm.dispose();
        renderer.shadowMap.needsUpdate = true;
    };

    /* ---------- what can be touched ---------- */
    const spots: Record<Touch, { at: V3; size: V3; view: View; tall?: View }> = {
        laptop: { at: [dx - 0.64, 0.92, dz], size: [0.48, 0.4, 0.42], view: { target: [dx - 0.65, 0.89, dz], dist: 0.85, az: 170, el: 14 } },
        phone: { at: [dx + 0.68, 0.87, dz + 0.1], size: [0.22, 0.3, 0.22], view: { target: [dx + 0.67, 0.86, dz + 0.1], dist: 0.52, az: 194, el: 14 } },
        dashboard: { at: [3.95, 1.62, -D / 2 + 0.2], size: [2.2, 1.3, 0.3], view: { target: [3.95, 1.55, -D / 2 + 0.15], dist: 2.5, az: 184, el: 3 }, tall: { target: [3.95, 1.55, -D / 2 + 0.15], dist: 3.7, az: 184, el: 3 } },
        board: { at: [-W / 2 + 0.1, 1.55, -0.6], size: [0.3, 1.4, 2.6], view: { target: [-W / 2 + 0.05, 1.5, -0.6], dist: 2.4, az: 96, el: 4 }, tall: { target: [-W / 2 + 0.05, 1.5, -0.6], dist: 4.2, az: 98, el: 6 } },
        awards: { at: [W / 2 - 0.2, 1.2, -1.2], size: [0.5, 1, 2.1], view: { target: [W / 2 - 0.2, 1.14, -1.2], dist: 1.85, az: 266, el: 5 }, tall: { target: [W / 2 - 0.2, 1.14, -1.2], dist: 3, az: 266, el: 6 } },
    };
    const hits = TOUCHES.map((id) => { const s = spots[id], o = new THREE.Mesh(new THREE.BoxGeometry(...s.size)); o.position.set(...s.at); o.name = id; o.updateMatrixWorld(); return o; });
    const ray = new THREE.Raycaster(), point = new THREE.Vector2();
    const HOME: View = { target: [0, 1.12, -1.2], dist: 5.3, az: 176, el: 8 }, HOME_TALL: View = { target: [-0.4, 1.02, -0.6], dist: 4.8, az: 178, el: 12 };
    let base = HOME;
    const pick = (q: View) => (base = q);
    return {
        scene,
        home: (upright: boolean) => pick(upright ? HOME_TALL : HOME),
        view: (id: string, upright: boolean) => { const s = spots[id as Touch]; return pick((upright && s.tall) || s.view); },
        /** Where a marker sits: just above its object. */
        spot: (id: string, to: THREE.Vector3) => { const s = spots[id as Touch]; return to.set(s.at[0], s.at[1] + (s.size[1] < 0.6 ? s.size[1] * 0.5 : 0), s.at[2]); },
        touch(cam: THREE.Camera, x: number, y: number) { ray.setFromCamera(point.set(x, y), cam); return (ray.intersectObjects(hits)[0]?.object.name as Touch | undefined) ?? null; },
        turn(goal: View, dAz: number, dEl: number, thing: string | null) {
            const reach = thing ? 34 : 80;
            goal.az = THREE.MathUtils.clamp(goal.az + dAz, base.az - reach, base.az + reach); goal.el = THREE.MathUtils.clamp(goal.el + dEl, -4, thing ? 40 : 26);
        },
        zoom(goal: View, f: number, thing: string | null) { goal.dist = THREE.MathUtils.clamp(goal.dist * f, base.dist * 0.55, base.dist * (thing ? 1.6 : 1.1)); },
        /** Stands the camera along `dir` from the target, never through a wall. */
        stand(cam: THREE.PerspectiveCamera, dir: THREE.Vector3, at: View) {
            const k = THREE.MathUtils.clamp;
            cam.position.set(k(at.target[0] + dir.x * at.dist, -W / 2 + 0.3, W / 2 - 0.3), k(at.target[1] + dir.y * at.dist, 0.4, H - 0.25), k(at.target[2] + dir.z * at.dist, -D / 2 + 0.3, D / 2 - 0.25));
            cam.up.set(0, 1, 0); cam.lookAt(...at.target);
        },
        light,
        dispose() { scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); hits.forEach((o) => o.geometry.dispose()); made.forEach((m) => m.dispose()); env?.dispose(); },
    };
}
