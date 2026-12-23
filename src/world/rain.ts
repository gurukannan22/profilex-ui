import * as THREE from 'three';

/** Falling rain in a box that travels with the camera, one draw call of thin streaks. */
export function createRain(count: number) {
    const g = new THREE.InstancedBufferGeometry(), size = new THREE.Vector3(20, 13, 20);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, () => Math.random()), 4));
    g.instanceCount = count;
    const u = { size: { value: size }, gone: { value: new THREE.Vector3() }, fall: { value: 0 }, color: { value: new THREE.Color() }, amount: { value: 0 } };
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: `attribute vec4 seed; uniform vec3 size, gone; uniform float fall, amount; varying float vA;
            void main(){
              float v = .8+.4*seed.w;
              vec3 p = mod(seed.xyz*size + vec3(.12,-1.,.05)*fall*v - gone, size) - size*.5, along = vec3(-.12,1.,-.05);
              float d = length(p);
              p += along*position.y*(.22+.2*seed.w) + normalize(cross(along,p))*position.x*(.003+d*.0008);
              vA = amount*step(seed.w, amount+.02)*smoothstep(1.,3.5,d)*(1.-smoothstep(size.x*.32,size.x*.5,d))*(.35+.65*position.y);
              gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
            }`,
        fragmentShader: `uniform vec3 color; varying float vA;
            void main(){ gl_FragColor = vec4(color, vA*.34);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`,
    }));
    mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.visible = false;
    const was = new THREE.Vector3(), step = new THREE.Vector3(), back = new THREE.Quaternion();
    return {
        mesh,
        /** `turn` stands the box upright where the camera is. */
        update(camera: THREE.Camera, turn: THREE.Quaternion, dt: number, amount: number, color: THREE.Color) {
            mesh.visible = amount > 0.02;
            step.copy(camera.position).sub(was).applyQuaternion(back.copy(turn).invert()); was.copy(camera.position);
            u.gone.value.add(step);
            for (const k of ['x', 'y', 'z'] as const) u.gone.value[k] %= size[k];
            u.fall.value += dt * 15;
            u.amount.value = amount; u.color.value.copy(color).lerp(new THREE.Color('#ffffff'), 0.35);
            mesh.position.copy(camera.position); mesh.quaternion.copy(turn);
        },
    };
}
