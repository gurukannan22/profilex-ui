import * as THREE from 'three';
import { Geo, M, V2, span } from './kit';

/** Road traffic. One unit is a metre, facing +x; white parts take the paint colour. */

/** Side profile pulled out to a width, with rounded edges. Length runs along x. */
function hull(points: V2[], width: number, bevel = 0.08) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: width - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 4 });
    return g.translate(0, 0, -(width - bevel * 2) / 2);
}
function wheel(g: Geo, x: number, z: number, r: number, w = 0.22) {
    g.add(new THREE.CylinderGeometry(r, r, w, 14).rotateX(Math.PI / 2), '#16171a', M(x, r, z));
    g.add(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.03, 10).rotateX(Math.PI / 2), '#a9aeb2', M(x, r, z));
}

/** Small hatchback, 1 unit = 1 metre, facing +x. */
export function carTemplate() {
    const g = new Geo();
    g.add(hull([[-1.95, 0.3], [1.9, 0.28], [1.98, 0.55], [1.86, 0.78], [1.0, 0.95], [-1.9, 0.98], [-2, 0.7]], 1.68, 0.12), '#ffffff');
    g.add(hull([[-1.85, 0.9], [1.12, 0.88], [0.32, 1.42], [-1.35, 1.44]], 1.5, 0.12), '#1a232b');
    g.add(hull([[-1.42, 1.37], [0.36, 1.35], [0.22, 1.49], [-1.25, 1.51]], 1.36, 0.06), '#ffffff');
    for (const z of [-0.7, 0.7]) {
        for (const x of [-0.5, 0.02]) g.box(x - 0.18, 0.92, z * 1.06, 0.07, 0.5, 0.04, '#ffffff');
        g.box(1.86, 0.58, z * 0.84, 0.16, 0.16, 0.36, '#f3f1e6'); g.box(-1.95, 0.68, z * 0.88, 0.1, 0.22, 0.26, '#8f1d18');
        g.box(0.72, 0.92, z * 1.28, 0.14, 0.13, 0.18, '#20262b');
        for (const x of [-1.22, 1.24]) wheel(g, x, z * 1.1, 0.31);
    }
    g.box(1.95, 0.4, 0, 0.06, 0.14, 1, '#1b1d20'); g.box(-1.99, 0.5, 0, 0.04, 0.13, 0.55, '#e8e6da'); g.box(0, 0.16, 0, 3.4, 0.2, 1.4, '#14161a');
    return g.template();
}

/** City bus with a row of windows, doors on the kerb side and a route board. */
export function busTemplate() {
    const g = new Geo();
    g.add(hull([[-4.75, 0.45], [4.7, 0.45], [4.8, 1.4], [4.62, 2.95], [4.45, 3.05], [-4.7, 3.05], [-4.8, 2.9]], 2.46, 0.1), '#ffffff');
    g.box(-0.4, 1.55, 0, 8.3, 0.95, 2.5, '#1b242c');
    for (let x = -4.4; x < 4; x += 1.18) g.box(x, 1.5, 0, 0.09, 1.05, 2.53, '#ffffff');
    g.box(4.66, 1.45, 0, 0.16, 1.25, 2.1, '#1b242c'); g.box(4.68, 2.74, 0, 0.14, 0.24, 1.6, '#1a1a16'); g.box(4.74, 2.78, 0, 0.1, 0.14, 1.3, '#f0a93a');
    g.box(0, 1.18, 0, 9.4, 0.14, 2.49, '#d9d3c0'); g.box(-0.2, 3.03, 0, 5, 0.14, 1.5, '#c9ccc9');
    for (const x of [3.6, -3.4]) g.box(x, 0.55, 1.2, 0.95, 2.1, 0.1, '#242d35');
    for (const z of [-0.9, 0.9]) { g.box(4.74, 0.8, z, 0.1, 0.2, 0.36, '#f3f1e6'); g.box(-4.78, 0.95, z, 0.08, 0.3, 0.24, '#8f1d18'); for (const x of [-2.9, 3]) wheel(g, x, z * 1.22, 0.48, 0.28); }
    g.box(0, 0.28, 0, 8.6, 0.3, 2.1, '#15171a');
    return g.template();
}

/** Yellow autorickshaw. */
export function autoTemplate() {
    const g = new Geo(), Y = '#e9b51c';
    g.add(hull([[-1.3, 0.28], [0.7, 0.28], [1.3, 0.42], [1.2, 0.85], [0.92, 1.02], [-1.32, 0.98]], 1.24, 0.08), Y);
    g.add(hull([[-1.34, 0.95], [-1.28, 1.6], [-1.05, 1.76], [0.55, 1.76], [0.82, 1.6], [0.7, 1.52], [-1.05, 1.5], [-1.12, 0.95]], 1.22, 0.05), '#26251f');
    g.add(new THREE.BoxGeometry(0.03, 0.62, 1.02).rotateZ(0.28), '#33424c', M(0.94, 1.3, 0));
    g.box(-0.72, 0.6, 0, 0.5, 0.75, 1, '#3a2620');
    for (const z of [-0.54, 0.54]) { g.box(0.1, 0.98, z, 0.05, 0.6, 0.05, '#26251f'); wheel(g, -0.84, z, 0.24, 0.13); }
    wheel(g, 1.0, 0, 0.24, 0.13); g.add(new THREE.SphereGeometry(0.1, 8, 6), '#f3f1e6', M(1.28, 0.8, 0));
    g.add(new THREE.SphereGeometry(0.13, 8, 6), '#17120f', M(0.22, 1.42, 0)); g.add(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 8), '#b8a06a', M(0.2, 1.05, 0));
    return g.template();
}

/** Motorcycle; the rider comes along when it is moving. */
export function bikeTemplate(rider = false) {
    const g = new Geo(), limb = (a: [number, number, number], b: [number, number, number], r: number, c: string) => g.add(new THREE.CylinderGeometry(1, 1, 1, 6), c, span(a, b, r));
    for (const x of [-0.64, 0.66]) { g.add(new THREE.TorusGeometry(0.27, 0.05, 6, 16), '#17181a', M(x, 0.32, 0)); g.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10).rotateX(Math.PI / 2), '#8e9398', M(x, 0.32, 0)); }
    g.add(hull([[-0.12, 0.62], [0.4, 0.68], [0.42, 0.86], [0.12, 0.95], [-0.16, 0.82]], 0.26, 0.06), '#ffffff');
    g.add(hull([[-0.85, 0.72], [-0.1, 0.7], [-0.08, 0.82], [-0.8, 0.86]], 0.24, 0.04), '#1a1a1c');
    g.box(0.05, 0.28, 0, 0.42, 0.34, 0.22, '#55595e'); limb([0.66, 0.32, 0.09], [0.4, 0.95, 0.06], 0.03, '#9a9fa4'); limb([0.66, 0.32, -0.09], [0.4, 0.95, -0.06], 0.03, '#9a9fa4');
    limb([0.36, 1.02, -0.34], [0.36, 1.02, 0.34], 0.02, '#2a2b2e'); limb([-0.75, 0.3, 0.14], [0.05, 0.34, 0.14], 0.04, '#a9aeb2'); g.add(new THREE.SphereGeometry(0.09, 8, 6), '#f3f1e6', M(0.5, 0.88, 0));
    if (rider) {
        limb([-0.25, 0.85, 0], [-0.12, 1.38, 0], 0.16, '#5d7fa8'); g.add(new THREE.SphereGeometry(0.15, 10, 8), '#202329', M(-0.04, 1.6, 0));
        for (const e of [-1, 1]) { limb([-0.25, 0.86, e * 0.1], [0.12, 0.74, e * 0.17], 0.08, '#2b2f3a'); limb([0.12, 0.74, e * 0.17], [0.02, 0.32, e * 0.17], 0.06, '#2b2f3a'); limb([-0.12, 1.34, e * 0.17], [0.34, 1.05, e * 0.26], 0.045, '#5d7fa8'); }
    }
    return g.template();
}
