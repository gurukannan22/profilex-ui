import * as THREE from 'three';
import { NOISE, Place, loadTextures, shared } from './kit';
import { createPost } from './post';
import { createRain } from './rain';
import { Office, Touch, buildOffice } from './office';
import { Sky, lightFor } from './sky';
import { Light, SPACE_LIGHT, STOPS, View, lonAt } from './stops';
import { R, buildPlanet, dirAt, placeMatrix } from './planet';
import { buildCentral } from './places/central';
import { buildTemple } from './places/temple';
import { buildSiruseri } from './places/siruseri';
import { buildJipmer } from './places/jipmer';
import { buildMelandal } from './places/melandal';
import { buildKabilar, buildKcsm, buildLakshmi, buildSky } from './places/schools';
import { buildArunai } from './places/arunai';
import { buildGalent, buildNeurealm } from './places/offices';

const MAKERS: Record<string, (lite: boolean) => Place> = {
    jipmer: buildJipmer, melandal: buildMelandal, lakshmi: buildLakshmi, kcsm: buildKcsm, kabilar: buildKabilar, sky: buildSky, arunai: buildArunai,
    temple: buildTemple, central: buildCentral, galent: buildGalent, neurealm: buildNeurealm, siruseri: buildSiruseri,
};

/** Stop 0 is the whole planet, then the places in order; the last is the planet again, for contact. */
export const LAST = STOPS.length + 1;
const isPlace = (i: number) => i >= 1 && i <= STOPS.length;

/** 'thing' marks an object in the office; `poi` then holds its id. */
export type Marker = { el: HTMLElement; kind: 'stop' | 'poi' | 'thing'; stop: number; poi?: string };
type Hooks = {
    onProgress: (done: number, total: number) => void;
    onArrive: (stop: number) => void;
    onLeave: () => void;
    /** The device cannot keep up, so the page should drop its own costly effects. */
    onSlow: () => void;
    /** Called on every frame of a trip, with k running from 0 to 1. */
    onTravel: (from: number, to: number, k: number) => void;
    /** An object in the office was tapped. */
    onTouch: (id: Touch) => void;
};
/** Cloud over a direction, closing over when it rains; q is the sky flattened onto a plane. */
const CLOUDS = /* glsl */ `
    float billow(vec3 q){ return vnoise(q)*.52+vnoise(q*2.1+3.)*.27+vnoise(q*4.3+7.)*.14+vnoise(q*9.1)*.07; }
    vec4 clouds(vec3 n, float e, vec3 up, vec3 sun, float drift, float rain){
        if (e < .015) return vec4(0.);
        vec3 q = (n-up*e)/(e+.16)*1.15 + up*drift + drift*.7;
        float a = billow(q), b = billow(q+sun*.22), k = smoothstep(.5-.45*rain,.74-.4*rain,a);
        return vec4(vec3(1.)-vec3(.34,.29,.22)*smoothstep(-.06,.12,b-a+k*.05), k*smoothstep(.015,.2,e));
    }`;
type Pose = { pos: THREE.Vector3; at: THREE.Vector3; up: THREE.Vector3 };

const rad = THREE.MathUtils.degToRad;
const bearing = (az: number, el: number, out = new THREE.Vector3()) => out.set(Math.sin(rad(az)) * Math.cos(rad(el)), Math.sin(rad(el)), -Math.cos(rad(az)) * Math.cos(rad(el)));
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const nextFrame = () => new Promise<void>((r) => setTimeout(r, 0));

export type World = Awaited<ReturnType<typeof createWorld>>;

export async function createWorld(canvas: HTMLCanvasElement, hooks: Hooks) {
    const params = new URLSearchParams(location.search);
    const coarse = matchMedia('(pointer: coarse)').matches;
    const lite = params.get('quality') === 'lite' || (params.get('quality') !== 'high' && (coarse || (navigator.hardwareConcurrency ?? 8) <= 4));
    const calm = matchMedia('(prefers-reduced-motion: reduce)');

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    let ratio = Math.min(devicePixelRatio, lite ? 1.5 : 2);
    renderer.setPixelRatio(ratio);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const post = lite ? null : createPost(renderer);
    let shading = !lite, eased = false;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 3000);
    scene.fog = new THREE.FogExp2('#ffffff', 0);

    /* ---------- light and sky ---------- */
    const sun = new THREE.DirectionalLight('#fff', 3);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(lite ? 2048 : 4096);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.035;
    const hemi = new THREE.HemisphereLight('#fff', '#888', 1);
    scene.add(sun, sun.target, hemi);

    const skyU = { zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, up: { value: new THREE.Vector3(0, 1, 0) }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, space: { value: 1 }, stars: { value: 1 }, dip: { value: 0 }, rain: { value: 0 }, drift: shared.uTime };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: skyU,
        vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=(projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.)).xyww; }',
        fragmentShader: `varying vec3 d; uniform vec3 zenith,horizon,up,sunDir,sunCol; uniform float space,stars,dip,rain,drift;
            ${NOISE}${CLOUDS}
            float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
            void main(){ vec3 n=normalize(d); float e=dot(n,up)+dip;
              vec3 air=mix(horizon,zenith,pow(smoothstep(-.02,.42,e),.6));
              float s=max(dot(n,sunDir),0.);
              air+=sunCol*(pow(s,9.)*.16+pow(s,90.)*.35+smoothstep(.9993,.9997,s)*3.*(1.-rain));
              if (space < .98) { vec4 cl = clouds(n,e,up,sunDir,drift*(.006+.012*rain),rain); float day = max(clamp(dot(sunCol,vec3(.4))*1.2,0.,1.), rain*.9); air = mix(air, cl.rgb*mix(horizon,sunCol,.55*(1.-rain))*(1.05+.5*pow(s,6.))*day, cl.a*.86); }
              vec3 deep=mix(zenith*1.5,horizon*.8,smoothstep(-.9,.9,n.y*.8+n.x*.45));
              deep+=sunCol*pow(s,4.)*.1;
              vec3 c=mix(air,deep,space);
              vec3 g=n*190.; vec3 id=floor(g); float r=h(id);
              float st=smoothstep(.42,.0,length(fract(g)-.5))*step(.9925,r)*(.4+.6*h(id+4.));
              c+=st*stars*mix(smoothstep(.05,.4,e),1.,space);
              gl_FragColor=vec4(c,1.);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`,
    }));
    sky.frustumCulled = false; sky.renderOrder = -10;
    scene.add(sky);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.13, 72, 48), new THREE.ShaderMaterial({
        side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { sunDir: skyU.sunDir, k: { value: 1 } },
        vertexShader: 'varying vec3 n,p; void main(){ n=normalize(position); vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader: 'varying vec3 n,p; uniform vec3 sunDir; uniform float k; void main(){ vec3 v=normalize(cameraPosition-p); float f=pow(clamp(-dot(n,v)*1.9,0.,1.),3.); float l=smoothstep(-.6,.7,dot(n,sunDir)); gl_FragColor=vec4(mix(vec3(.2,.3,.75),vec3(1.,.72,.5),l)*f*(.25+.9*l)*k,1.); }',
    }));
    scene.add(halo);

    // What glass, water and metal reflect: the same sky, clouds and sun, over a hazy skyline.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envFor = (l: Light, clear: boolean, wet: number) => {
        const s = new THREE.Scene();
        const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(l.sky) }, b: { value: new THREE.Color(l.horizon) }, g: { value: new THREE.Color(l.ground) }, sun: { value: bearing(l.sun[0], l.sun[1]) }, sc: { value: new THREE.Color(l.sunColor) }, on: { value: clear ? 1 : 0 }, rain: { value: wet }, dim: { value: 1 - 0.7 * l.night } },
            vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: `varying vec3 d; uniform vec3 a,b,g,sun,sc; uniform float on,rain,dim; ${NOISE}${CLOUDS}
                void main(){ vec3 n=normalize(d); float e=n.y; vec3 up=vec3(0.,1.,0.);
                  vec3 sky=mix(b,a,pow(clamp(e,0.,1.),.5)); vec4 c=clouds(n,e,up,sun,0.,rain); sky=mix(sky,c.rgb*mix(b,sc,.5*dim*(1.-rain))*mix(.5,1.15,dim),c.a*on);
                  sky+=sc*pow(max(dot(n,sun),0.),60.)*2.5*on*dim*(1.-rain);
                  float az=atan(n.x,n.z)*9., roof=.03+.07*h13(vec3(floor(az*2.),1.,1.))*step(.35,h13(vec3(floor(az*2.),4.,2.)))+.03*vnoise(vec3(az*3.,0.,0.));
                  vec3 land=mix(g*.55,b*.5,smoothstep(-.2,.08,e));
                  vec3 k=mix(land,sky,smoothstep(roof-.006,roof+.006,mix(e+.03,e,on)));
                  gl_FragColor=vec4(on>.5?k:(e>0.?sky:mix(b*.7,g*.5,clamp(-e*4.,0.,1.))),1.); }` });
        const ball = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m);
        s.add(ball);
        const made = pmrem.fromScene(s);
        ball.geometry.dispose(); m.dispose();
        return made;
    };

    /* ---------- build ---------- */
    const total = 3;
    hooks.onProgress(0, total);
    await nextFrame();
    await loadTextures();
    const planet = buildPlanet(lite);
    scene.add(planet.group, planet.train.group, planet.clouds.mesh);
    const places = STOPS.map((_, i) => {
        const m = placeMatrix(i), root = new THREE.Group();
        root.matrixAutoUpdate = false; root.matrix.copy(m);
        scene.add(root);
        return { m, root, inv: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(m)), built: null as Place | null };
    });
    /** Places are built when first needed; the rest follow in quiet moments. */
    const ensure = (i: number) => {
        const p = places[i];
        if (!p || p.built) return;
        p.built = MAKERS[STOPS[i].id](lite);
        p.root.add(p.built.group, p.built.detail);
        shadowKey = '';
    };
    const deepam = planet.group.getObjectByName('deepam');
    let shadowKey = '';
    const first = STOPS.findIndex((s) => s.id === location.hash.slice(1));
    for (const [n, i] of [Math.max(0, first), Math.max(0, first) + 1].entries()) { hooks.onProgress(n + 1, total); await nextFrame(); ensure(i); }
    const weather: Sky = { time: params.has('still') ? 'day' : 'live', rain: false, festival: false };
    const lights: Light[] = [SPACE_LIGHT, ...STOPS.map((s) => s.light), { ...SPACE_LIGHT, sun: [230, 20], sunColor: '#ffb27c' }];
    /** Reflections are drawn when a stop is first seen under a given sky. */
    const envs = new Map<number, THREE.WebGLRenderTarget>();
    const envOf = (i: number) => {
        if (!envs.has(i)) envs.set(i, envFor(lights[i], isPlace(i), weather.rain ? 1 : 0));
        return envs.get(i)!.texture;
    };
    /** Works out every stop's light again, after the sky was changed or the clock moved on. */
    const relight = () => {
        const when = new Date();
        STOPS.forEach((s, i) => { lights[i + 1] = lightFor(s.light, { ...weather, festival: weather.festival && s.id === 'temple' }, when); });
        envs.forEach((e) => e.dispose());
        envs.clear();
    };
    relight();
    const rain = createRain(lite ? 3000 : 8000);
    scene.add(rain.mesh);

    /* ---------- camera ---------- */
    const FAR_LON = (i: number) => (i ? lonAt(STOPS.length - 1) - 34 : 22);
    let stop = 0, poi: string | null = null;
    const homeView = (i: number): View => (isPlace(i) ? (canvas.clientWidth < canvas.clientHeight && STOPS[i - 1].tall) || STOPS[i - 1].view : { target: [0, 0, 0], dist: 0.86, az: FAR_LON(i), el: 21 });
    let goal: View = { ...homeView(0) }, now: View = { ...goal, target: [...goal.target] };
    let inset = { x: 0, y: 0 };
    const insetNow = { x: 0, y: 0 };
    let idle = 0;

    const fit = () => { const a = canvas.clientWidth / canvas.clientHeight; return a < 1 ? 1 + (1 - a) * 0.75 : 1; };

    const poseOf = (i: number, v: View): Pose => {
        if (!isPlace(i)) {
            const pos = dirAt(rad(v.az), rad(v.el)).multiplyScalar(455 * v.dist * Math.min(2.2, fit() * (canvas.clientWidth < 760 ? 1.45 : 1)));
            return { pos, at: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) };
        }
        const m = places[i - 1].m, at = new THREE.Vector3(...v.target);
        const pos = bearing(v.az, v.el).multiplyScalar(v.dist * fit()).add(at);
        pos.y = Math.max(pos.y, 2.2);
        return { pos: pos.applyMatrix4(m), at: at.applyMatrix4(m), up: new THREE.Vector3(0, 1, 0).transformDirection(m) };
    };

    const lonOf = (i: number) => rad(isPlace(i) ? lonAt(i - 1) : i === 0 ? -11 : lonAt(STOPS.length - 1) + 11);
    let trainLon = lonOf(0);
    planet.train.set(trainLon);

    type Trip = { from: number; to: number; a: Pose; t: number; dur: number; speed: number; lon0: number; lon1: number; ride: boolean };
    let trip: Trip | null = null;

    /** Moves around the globe rather than through it. */
    const blend = (a: Pose, b: Pose, t: number): Pose => {
        const ra = a.pos.length(), rb = b.pos.length(), da = a.pos.clone().normalize(), db = b.pos.clone().normalize();
        const ang = Math.acos(Math.min(1, Math.max(-1, da.dot(db))));
        const dir = ang < 1e-4 ? db : da.multiplyScalar(Math.sin((1 - t) * ang) / Math.sin(ang)).add(db.multiplyScalar(Math.sin(t * ang) / Math.sin(ang)));
        const arc = Math.sin(t * Math.PI) * ang * 14;
        return { pos: dir.normalize().multiplyScalar(ra + (rb - ra) * t + arc), at: a.at.clone().lerp(b.at, t), up: a.up.clone().lerp(b.up, t).normalize() };
    };
    const chase = (lon: number): Pose => ({
        pos: dirAt(lon - 0.125, -0.062).multiplyScalar(R + 5.6),
        at: dirAt(lon + 0.035, 0.022).multiplyScalar(R + 1.2),
        up: dirAt(lon - 0.1, 0),
    });

    const go = (to: number, instant = false) => {
        if (hall && to === stop) { leave(); return; }
        if (to < 0 || to > LAST || (to === stop && !trip && !poi)) return;
        if (to === stop && !trip) { poi = null; goal = { ...homeView(to), target: [...homeView(to).target] }; return; }
        hall = null;
        const from = stop, a: Pose = { pos: camera.position.clone(), at: lastPose.at.clone(), up: lastPose.up.clone() };
        if (isPlace(to)) ensure(to - 1);
        const ride = isPlace(from) && isPlace(to) && Math.abs(to - from) === 1;
        let lon1 = lonOf(to);
        const lon0 = trainLon;
        while (lon1 - lon0 > Math.PI * 1.01) lon1 -= Math.PI * 2;
        while (lon1 - lon0 < -Math.PI * 1.01) lon1 += Math.PI * 2;
        stop = to; poi = null; idle = 0;
        goal = { ...homeView(to), target: [...homeView(to).target] };
        now = { ...goal, target: [...goal.target] };
        hooks.onLeave();
        trip = { from, to, a, t: 0, dur: ride ? 7 : 4.2, speed: 1, lon0, lon1, ride };
        if (instant || calm.matches) trip.t = 1;
    };

    let lastPose: Pose = poseOf(0, now);

    /* ---------- inside the office ---------- */
    let office: Office | null = null;
    /** Set while the visitor is indoors. */
    let hall: { goal: View; now: View; thing: string | null } | null = null;
    const roomCam = new THREE.PerspectiveCamera(50, 1, 0.03, 60);
    const tall = () => canvas.clientWidth < canvas.clientHeight;
    const copyView = (q: View): View => ({ ...q, target: [...q.target] });
    const enter = () => {
        if (trip || !isPlace(stop) || STOPS[stop - 1].id !== 'neurealm') return;
        office ??= buildOffice(renderer, lite);
        const view = office.home(tall());
        hall = { goal: copyView(view), now: { ...copyView(view), dist: view.dist * 1.12 }, thing: null };
        renderer.shadowMap.needsUpdate = true;
        idle = 0;
    };
    const leave = () => { hall = null; shadowKey = ''; };

    /* ---------- input ---------- */
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0, press = { x: 0, y: 0, moved: 0 };
    const limits = () => (isPlace(stop) ? { lo: 2, hi: 82 } : { lo: -35, hi: 60 });
    const down = (e: PointerEvent) => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); pinch = 0; idle = 0; press = { x: e.clientX, y: e.clientY, moved: 0 }; };
    const move = (e: PointerEvent) => {
        const p = pointers.get(e.pointerId);
        if (!p && hall && office && e.pointerType === 'mouse') canvas.style.cursor = office.touch(roomCam, ...ndc(e)) ? 'pointer' : '';
        if (!p || trip) { if (p) { p.x = e.clientX; p.y = e.clientY; } return; }
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX; p.y = e.clientY; idle = 0; press.moved = Math.max(press.moved, Math.hypot(p.x - press.x, p.y - press.y), pointers.size > 1 ? 99 : 0);
        if (pointers.size === 2) {
            const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
            if (pinch) zoom(pinch / d);
            pinch = d;
            return;
        }
        if (hall && office) { office.turn(hall.goal, dx * 0.16, dy * 0.11, hall.thing); return; }
        const k = isPlace(stop) ? 0.26 : 0.2;
        goal.az += isPlace(stop) ? dx * k : -dx * k;
        goal.el = THREE.MathUtils.clamp(goal.el + dy * k * 0.7, limits().lo, limits().hi);
    };
    const ndc = (e: PointerEvent): [number, number] => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2]; };
    const lift = (e: PointerEvent) => {
        if (e.type === 'pointerup' && pointers.size === 1 && press.moved < 7 && hall && office) { const id = office.touch(roomCam, ...ndc(e)); if (id) hooks.onTouch(id); }
        pointers.delete(e.pointerId); pinch = 0;
    };
    const zoom = (f: number) => {
        if (hall && office) { office.zoom(hall.goal, f, hall.thing); return; }
        const far = isPlace(stop) ? STOPS[stop - 1].view.dist * 1.35 : 1.35, near = isPlace(stop) ? 24 : 0.62;
        goal.dist = THREE.MathUtils.clamp(goal.dist * f, near, far); idle = 0;
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); if (!trip) zoom(Math.exp(THREE.MathUtils.clamp(e.deltaY, -120, 120) * 0.0016)); };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', lift);
    canvas.addEventListener('pointercancel', lift);
    canvas.addEventListener('wheel', wheel, { passive: false });

    /* ---------- frame ---------- */
    const markers = new Set<Marker>();
    const cur = { sunDir: new THREE.Vector3(0.5, 0.6, 0.6), sunColor: new THREE.Color(), sky: new THREE.Color(), horizon: new THREE.Color(), ground: new THREE.Color(), power: 3, hemi: 1, exposure: 1, night: 0, space: 1, wet: 0 };
    const sunDirOf = (i: number, from?: THREE.Vector3) => {
        const l = lights[i], d = bearing(l.sun[0], l.sun[1]);
        if (isPlace(i)) return d.applyQuaternion(places[i - 1].inv).normalize();
        // In space the sun sits over the camera's shoulder, so the near side is lit.
        const p = (from ?? poseOf(i, homeView(i)).pos).clone().normalize(), side = new THREE.Vector3(0, 1, 0).cross(p).normalize();
        return p.multiplyScalar(0.62).addScaledVector(side, i === 0 ? -0.45 : 0.45).addScaledVector(new THREE.Vector3(0, 1, 0), 0.5).normalize();
    };
    const applyLight = (i: number, k: number) => {
        const l = lights[i], c = new THREE.Color();
        cur.sunDir.lerp(sunDirOf(i, trip ? undefined : camera.position), k).normalize();
        cur.sunColor.lerp(c.set(l.sunColor), k); cur.sky.lerp(c.set(l.sky), k); cur.horizon.lerp(c.set(l.horizon), k); cur.ground.lerp(c.set(l.ground), k);
        const mix = (a: number, b: number) => a + (b - a) * k;
        cur.power = mix(cur.power, l.sunPower); cur.hemi = mix(cur.hemi, l.hemi); cur.exposure = mix(cur.exposure, l.exposure);
        cur.night = mix(cur.night, l.night); cur.space = mix(cur.space, isPlace(i) ? 0 : 1);
    };
    applyLight(0, 1);

    const resize = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        renderer.setPixelRatio(ratio);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const upright = new THREE.Matrix4(), east = new THREE.Vector3(), south = new THREE.Vector3(), stand = new THREE.Quaternion();
    /** Moves the markers over what they point at; `spot` gives the place, or null to hide one. */
    const mark = (cam: THREE.Camera, spot: (m: Marker) => THREE.Vector3 | null) => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        for (const m of markers) {
            const q = spot(m)?.project(cam), show = !!q && q.z < 1 && Math.abs(q.x) < 0.97 && Math.abs(q.y) < 0.95;
            m.el.style.opacity = show ? '1' : '0';
            m.el.style.visibility = show ? 'visible' : 'hidden';
            if (show) m.el.style.transform = `translate(${((q.x + 1) / 2) * w}px, ${((1 - q.y) / 2) * h}px)`;
        }
    };
    const v = new THREE.Vector3(), turn = new THREE.Quaternion(), turned = new THREE.Euler();
    /** One frame inside the office. */
    const indoors = (at: NonNullable<typeof hall>, room: Office, dt: number) => {
        const w = canvas.clientWidth, h = canvas.clientHeight, k = calm.matches ? 1 : 1 - Math.exp(-dt * 3.4), ik = calm.matches ? 1 : 1 - Math.exp(-dt * 4);
        at.now.az += (at.goal.az - at.now.az) * k; at.now.el += (at.goal.el - at.now.el) * k; at.now.dist += (at.goal.dist - at.now.dist) * k;
        for (let i = 0; i < 3; i++) at.now.target[i] += (at.goal.target[i] - at.now.target[i]) * k;
        insetNow.x += (inset.x - insetNow.x) * ik; insetNow.y += (inset.y - insetNow.y) * ik;
        applyLight(stop, 1 - Math.exp(-dt * 2));
        shared.uNight.value = cur.night;
        roomCam.aspect = w / h; roomCam.fov = tall() ? 62 : 50;
        room.stand(roomCam, bearing(at.now.az, at.now.el, v), at.now);
        roomCam.setViewOffset(w, h, insetNow.x / 2, insetNow.y / 2, w, h);
        roomCam.updateMatrixWorld();
        room.light(cur);
        renderer.toneMappingExposure = 1;
        if (post && shading) drawn = post.render(room.scene, roomCam, 0.35, 0.9);
        else { renderer.render(room.scene, roomCam); drawn = renderer.info.render; }
        mark(roomCam, (m) => (m.kind === 'thing' ? room.spot(m.poi!, v) : null));
    };
    let sinceSky = 0;
    let arrived = -1, quiet = 0, drawn: { triangles: number; calls: number } = renderer.info.render;
    const frame = (dt: number, time: number) => {
        shared.uTime.value = calm.matches ? 0 : time;
        sinceSky += dt;
        if (sinceSky > 300) { sinceSky = 0; if (weather.time === 'live') relight(); }
        const settle = calm.matches ? 1 : 1 - Math.exp(-dt * 1.6);
        cur.wet += ((weather.rain ? 1 : 0) - cur.wet) * settle;
        const lit = weather.festival ? 1 : 0, now0 = shared.uFestival.value;
        shared.uFestival.value = calm.matches ? lit : lit > now0 ? Math.min(1, now0 + dt / 6) : Math.max(0, now0 - dt / 1.5);
        shared.uWet.value = cur.wet;
        if (hall && office) { indoors(hall, office, dt); return; }
        // Where are we?
        let pose: Pose;
        if (trip) {
            trip.t = Math.min(1, trip.t + (dt * trip.speed) / trip.dur);
            const t = trip.t, end = poseOf(trip.to, now);
            trainLon = trip.lon0 + (trip.lon1 - trip.lon0) * ease(clamp01((t - 0.04) / 0.86));
            hooks.onTravel(trip.from, trip.to, ease(clamp01((t - 0.04) / 0.86)));
            if (trip.ride) {
                const c = chase(trainLon);
                pose = t < 0.3 ? blend(trip.a, c, ease(t / 0.3)) : t > 0.7 ? blend(c, end, ease((t - 0.7) / 0.3)) : c;
            } else pose = blend(trip.a, end, ease(t));
            applyLight(trip.to, trip.t >= 1 ? 1 : 1 - Math.exp(-dt * trip.speed * (trip.ride ? 0.7 : 1.4)));
            if (trip.t >= 1) trip = null;
        } else {
            idle += dt;
            if (!calm.matches && idle > 2.5 && !pointers.size) goal.az += dt * (isPlace(stop) ? (poi ? 0.7 : 1.1) : 1.6);
            const k = calm.matches ? 1 : 1 - Math.exp(-dt * 3.2);
            now.az += (goal.az - now.az) * k; now.el += (goal.el - now.el) * k; now.dist += (goal.dist - now.dist) * k;
            for (let i = 0; i < 3; i++) now.target[i] += (goal.target[i] - now.target[i]) * k;
            pose = poseOf(stop, now);
            applyLight(stop, 1 - Math.exp(-dt * 2));
            if (arrived !== stop) { arrived = stop; hooks.onArrive(stop); }
        }
        if (trip) arrived = -1;
        lastPose = pose;
        camera.position.copy(pose.pos); camera.up.copy(pose.up); camera.lookAt(pose.at);
        const alt = camera.position.length() - R, dist = camera.position.distanceTo(pose.at);
        camera.near = Math.max(0.05, Math.min(dist * 0.02, 5)); camera.far = 1400;

        // Keep the subject clear of the panel.
        const ik = 1 - Math.exp(-dt * 4);
        insetNow.x += (inset.x - insetNow.x) * ik; insetNow.y += (inset.y - insetNow.y) * ik;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        camera.setViewOffset(w, h, insetNow.x / 2, insetNow.y / 2, w, h);
        camera.updateMatrixWorld();

        // Light.
        const focus = isPlace(stop) || trip;
        sun.color.copy(cur.sunColor); sun.intensity = cur.power;
        hemi.color.copy(cur.sky).lerp(cur.horizon, 0.45); hemi.groundColor.copy(cur.ground); hemi.intensity = cur.hemi;
        hemi.position.copy(pose.up);
        renderer.toneMappingExposure = cur.exposure;
        shared.uNight.value = cur.night;
        skyU.zenith.value.copy(cur.sky); skyU.horizon.value.copy(cur.horizon); skyU.sunCol.value.copy(cur.sunColor).multiplyScalar(1 - 0.72 * cur.night * (1 - cur.space)); skyU.rain.value = cur.wet; skyU.sunDir.value.copy(cur.sunDir);
        skyU.up.value.copy(camera.position).normalize();
        // On so small a world the horizon sits well below eye level.
        const over = R / Math.max(R, camera.position.length());
        skyU.dip.value = Math.sqrt(1 - over * over);
        const high = clamp01((alt - 45) / 150);
        skyU.space.value = Math.max(cur.space * clamp01((alt - 20) / 80), high); skyU.stars.value = Math.max(high, cur.night * 0.9 * (1 - cur.wet));
        (halo.material as THREE.ShaderMaterial).uniforms.k.value = high; halo.visible = high > 0.01;
        const fog = scene.fog as THREE.FogExp2;
        fog.color.copy(cur.horizon).lerp(cur.sky, 0.25); fog.density = (0.0036 + 0.006 * cur.wet) * (1 - clamp01(alt / 110));
        scene.environment = envOf(stop); scene.environmentIntensity = 0.55;
        // Places stand at an angle on the globe, so their sky has to turn with them.
        if (isPlace(stop)) { turned.setFromQuaternion(turn.copy(places[stop - 1].inv).invert()); scene.environmentRotation.set(-turned.x, -turned.y, -turned.z); } else scene.environmentRotation.set(0, 0, 0);
        planet.clouds.mat.opacity = 0.94 * clamp01((alt - 34) / 40); planet.clouds.mesh.visible = alt > 34;
        if (!calm.matches) planet.clouds.mesh.rotation.y = time * 0.004;

        south.crossVectors(east.set(0, 1, 0).cross(v.copy(camera.position).normalize()).normalize(), v);
        rain.update(camera, stand.setFromRotationMatrix(upright.makeBasis(east, v, south)), Math.min(dt, 0.05), calm.matches ? 0 : cur.wet * (1 - clamp01((alt - 30) / 30)), cur.horizon);
        shared.uPixels.value = (renderer.domElement.height / 2) * camera.projectionMatrix.elements[5];
        if (deepam) deepam.visible = shared.uFestival.value > 0.84;

        // Shadows follow the subject and refresh only when something moved.
        const centre = focus ? pose.at : v.set(0, 0, 0);
        const reach = focus ? THREE.MathUtils.clamp(dist * 0.75, 5, 44) : R * 1.25;
        const span = trip ? 40 : reach;
        const key = [centre.x, centre.y, centre.z, span, trainLon].map((n) => n.toFixed(1)).join() + [cur.sunDir.x, cur.sunDir.z].map((n) => n.toFixed(2)).join();
        if (key !== shadowKey) {
            shadowKey = key;
            const back = focus ? 110 : 260;
            sun.target.position.copy(centre); sun.position.copy(centre).addScaledVector(cur.sunDir, back);
            sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
            const s = sun.shadow.camera;
            s.left = s.bottom = -span; s.right = s.top = span; s.near = 1; s.far = back * 2;
            s.updateProjectionMatrix();
            renderer.shadowMap.needsUpdate = true;
        }

        planet.train.set(trainLon);
        places.forEach((p, i) => {
            if (!p.built) return;
            const d = camera.position.distanceTo(v.setFromMatrixPosition(p.m));
            // From orbit, skip the places on the far side of the globe.
            const facing = v.normalize().dot(camera.position) > R * 0.82;
            const here = i === stop - 1, near = d < 62 || (here && d < 110);
            p.root.visible = near || (alt > 60 && facing) || (here && facing);
            p.built.detail.visible = near;
            if (p.built.festival) p.built.festival.visible = shared.uFestival.value > 0;
            if (near && !calm.matches) p.built.tick?.(Math.min(dt, 0.05), time);
        });

        mark(camera, (m) => {
            if (trip || m.kind === 'thing') return null;
            const p = places[m.stop - 1];
            if (m.kind === 'poi') return stop === m.stop ? v.set(...STOPS[m.stop - 1].pois.find((q) => q.id === m.poi)!.view.target).applyMatrix4(p.m) : null;
            v.set(0, 10 / STOPS[m.stop - 1].scale, 0).applyMatrix4(p.m);
            return !isPlace(stop) && v.dot(camera.position) > R * R * 1.12 ? v : null;
        });

        sky.position.copy(camera.position);
        const near = clamp01(1 - (alt - 60) / 60);
        if (post && shading) drawn = post.render(scene, camera, isPlace(stop) && !trip ? 4.5 * STOPS[stop - 1].scale : 0.6, near);
        else { renderer.render(scene, camera); drawn = renderer.info.render; }

        // Build one waiting place at a time while nothing is moving, the next stop first.
        quiet = trip || pointers.size ? 0 : quiet + dt;
        if (quiet > (isPlace(stop) ? 1.6 : 0.35)) {
            const next = [stop, ...STOPS.keys()].find((i) => places[i] && !places[i].built);
            if (next !== undefined) { ensure(next); quiet = 0; }
        }
    };

    let raf = 0, last = performance.now(), slow = 0, frames = 0, running = true, clock = 0;
    const loop = (t: number) => {
        if (!running) return;
        raf = requestAnimationFrame(loop);
        const real = (t - last) / 1000; // long gaps are builds or tab switches, not slow frames
        last = t;
        const dt = Math.min(real, 0.1);
        clock += dt;
        // Drop resolution if the device cannot keep up.
        if (real < 0.3) { slow += real; frames++; }
        if (frames >= 50) {
            const avg = slow / frames;
            if (avg > 0.03 && !eased) { eased = true; hooks.onSlow(); }
            else if (avg > 0.03 && shading) shading = false;
            else if (avg > 0.03 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.82); resize(); }
            slow = 0; frames = 0;
        }
        frame(dt, clock);
    };
    const visibility = () => { if (document.hidden) { running = false; cancelAnimationFrame(raf); } else if (!running) { running = true; sinceSky = Infinity; last = performance.now(); raf = requestAnimationFrame(loop); } };
    document.addEventListener('visibilitychange', visibility);

    hooks.onProgress(total, total);
    await nextFrame();
    if (params.has('still')) running = false;
    else raf = requestAnimationFrame((t) => { last = t; loop(t); });

    return {
        go,
        look(id: string | null) {
            if (!isPlace(stop) || trip) return;
            if (hall && office) { hall.thing = id; hall.goal = copyView(id ? office.view(id, tall()) : office.home(tall())); return; }
            poi = id;
            const p = id && STOPS[stop - 1].pois.find((q) => q.id === id);
            const target = p ? p.view : homeView(stop);
            // Turn the short way round.
            const turn = ((((target.az - goal.az) % 360) + 540) % 360) - 180;
            goal = { target: [...target.target], dist: target.dist, el: target.el, az: goal.az + turn };
            idle = 0;
        },
        enter, leave,
        setSky(s: Sky) { Object.assign(weather, s); relight(); },
        hurry() { if (trip) trip.speed = 5; },
        setInset(x: number, y: number) { inset = { x, y }; },
        addMarker(m: Marker) { markers.add(m); return () => { markers.delete(m); }; },
        /** Draws one frame on demand (used with ?still for screenshots). */
        step(dt = 0.016) { clock += dt; frame(dt, clock); return { triangles: drawn.triangles, calls: drawn.calls }; },
        dispose() {
            running = false;
            cancelAnimationFrame(raf);
            ro.disconnect();
            document.removeEventListener('visibilitychange', visibility);
            canvas.removeEventListener('pointerdown', down);
            canvas.removeEventListener('pointermove', move);
            canvas.removeEventListener('pointerup', lift);
            canvas.removeEventListener('pointercancel', lift);
            canvas.removeEventListener('wheel', wheel);
            scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); });
            envs.forEach((e) => e.dispose());
            office?.dispose(); pmrem.dispose();
            post?.dispose();
            renderer.dispose();
        },
    };
}
