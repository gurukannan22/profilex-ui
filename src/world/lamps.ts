import * as THREE from 'three';
import { ColorLike, V3, shared } from './kit';

/**
 * Festival lights: strings of bulbs on the towers, clay lamps along the walls,
 * and the flame on the hill. All of it is hidden until the festival is on, and
 * each light has its own moment to come on as `uFestival` runs from 0 to 1.
 */
export class Lamps {
    private p: number[] = [];
    private c: number[] = [];
    private a: number[] = [];
    /** Size is the width of the glow in metres; `at` is when it lights, 0 to 1. */
    add(p: V3, color: ColorLike, size: number, at: number) {
        const col = new THREE.Color(color), n = this.p.length;
        this.p.push(...p); this.c.push(col.r, col.g, col.b); this.a.push(size, at, (n * 0.137) % 1);
    }
    row(a: V3, b: V3, gap: number, color: ColorLike, size: number, at: number) {
        const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / gap));
        for (let i = 0; i < n; i++) this.add(a.map((v, k) => v + ((b[k] - v) * i) / n) as V3, color, size, at);
    }
    /** `scale` is planet units per metre. */
    build(scale: number) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
        g.setAttribute('tone', new THREE.Float32BufferAttribute(this.c, 3));
        g.setAttribute('lamp', new THREE.Float32BufferAttribute(this.a, 3));
        const pts = new THREE.Points(g, new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            uniforms: { uTime: shared.uTime, uFestival: shared.uFestival, uPixels: shared.uPixels, scale: { value: scale } },
            vertexShader: `attribute vec3 tone, lamp; uniform float uTime, uFestival, uPixels, scale; varying vec3 vC;
                void main(){
                  vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv;
                  float on = smoothstep(lamp.y, lamp.y+.05, uFestival), size = lamp.x*scale*uPixels/-mv.z;
                  gl_PointSize = clamp(size, 3.2, 90.);
                  vC = tone*on*(.8+.2*sin(uTime*(2.+4.*lamp.z)+lamp.z*40.))*clamp(size/2.4,.55,1.)*1.5;
                }`,
            fragmentShader: `varying vec3 vC;
                void main(){ float d = length(gl_PointCoord-.5)*2.; if (d > 1.) discard;
                  gl_FragColor = vec4(vC*(exp(-d*d*4.5)*.55 + smoothstep(.45,.05,d)*1.6), 1.);
                  #include <tonemapping_fragment>
                  #include <colorspace_fragment>
                }`,
        }));
        pts.renderOrder = 6;
        return pts;
    }
}

/** A tall flame and its glow, always facing the viewer. One unit wide, standing on its origin. */
export function flame() {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uTime: shared.uTime, uFestival: shared.uFestival },
        vertexShader: `varying vec2 q; void main(){ q = position.xy*2.; vec4 c = modelViewMatrix*vec4(0.,0.,0.,1.); float s = length(modelMatrix[0].xyz);
            c.xy += position.xy*s; c.xyz += normalize(-c.xyz)*.6; gl_Position = projectionMatrix*c; }`,
        fragmentShader: `varying vec2 q; uniform float uTime, uFestival;
            void main(){
              float on = smoothstep(.84,1.,uFestival), t = uTime*5., y = q.y+.04;
              float x = q.x + sin(y*26.-t*2.)*.012*clamp(y*8.,0.,1.) + sin(t*.7)*.01;
              float w = .05*smoothstep(-.03,.03,y)*(1.-smoothstep(.02,.3+.03*sin(t*1.3),y)), body = smoothstep(w,w*.2,abs(x))*step(-.03,y)*step(.001,w);
              float r = length(q), glow = exp(-r*r*9.)*.55 + exp(-r*r*70.)*.9;
              glow *= .92+.08*sin(t*1.9); glow *= 1.-smoothstep(.8,1.,r);
              gl_FragColor = vec4((vec3(1.,.42,.1)*glow + mix(vec3(1.,.5,.12),vec3(1.,.92,.6),smoothstep(.12,.0,y))*body*3.)*on, 1.);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`,
    }));
    mesh.renderOrder = 6; mesh.frustumCulled = false;
    return mesh;
}
