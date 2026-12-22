import * as THREE from 'three';

/**
 * Contact shading for faster machines. The scene is drawn once into a
 * multisampled target; creases and corners are then found from its depth at
 * half size and darkened while the picture is copied to the screen.
 */
const QUAD_VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export function createPost(renderer: THREE.WebGLRenderer) {
    const depth = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
    const main = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: depth });
    const half = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const shared = { tDepth: { value: depth }, inv: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, size: { value: new THREE.Vector2() } };
    const POSITION = `
        uniform sampler2D tDepth; uniform mat4 inv, proj; uniform vec2 size; varying vec2 vUv;
        vec3 at(vec2 u){ u = (floor(u*size)+.5)/size; vec4 p = inv*vec4(vec3(u, texture2D(tDepth,u).r)*2.-1.,1.); return p.xyz/p.w; }`;
    const find = new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, toneMapped: false, uniforms: { ...shared, reach: { value: 0.5 } }, vertexShader: QUAD_VERT,
        fragmentShader: `${POSITION}
            uniform float reach;
            void main(){
                vec3 p = at(vUv); vec2 px = 1./size;
                vec3 l=p-at(vUv-vec2(px.x,0.)), r=at(vUv+vec2(px.x,0.))-p, d=p-at(vUv-vec2(0.,px.y)), u=at(vUv+vec2(0.,px.y))-p;
                vec3 n = normalize(cross(abs(l.z)<abs(r.z)?l:r, abs(d.z)<abs(u.z)?d:u));
                float radius = min(reach*proj[1][1]/-p.z*.5, .12), sum = 0.;
                float turn = fract(52.9829189*fract(dot(floor(gl_FragCoord.xy), vec2(.06711056,.00583715))))*6.2831853;
                for (int i=0;i<14;i++){
                    float k=(float(i)+.5)/14., a=turn+float(i)*2.39996;
                    vec3 v = at(vUv+vec2(cos(a)*size.y/size.x,sin(a))*radius*k)-p;
                    float vv=dot(v,v), f=max(reach*reach-vv,0.)/(reach*reach);
                    sum += f*f*max(dot(v,n)-.012*reach-.0012*-p.z,0.)/sqrt(vv+1e-6);
                }
                gl_FragColor = vec4(clamp(1.-sum/14.*2.3,0.,1.),0.,0.,1.);
            }`,
    });
    const show = new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, uniforms: { ...shared, tColor: { value: main.texture }, tShade: { value: half.texture }, amount: { value: 1 } }, vertexShader: QUAD_VERT,
        fragmentShader: `${POSITION}
            uniform sampler2D tColor, tShade; uniform float amount;
            void main(){
                vec3 c = texture2D(tColor,vUv).rgb; float z = at(vUv).z, sum=0., w=0.; vec2 px=2./size;
                for (int x=-2;x<2;x++) for (int y=-2;y<2;y++){ vec2 u=vUv+(vec2(x,y)+.5)*px; float k=exp(-abs(at(u).z-z)*24./max(-z*.4,.3)); sum+=texture2D(tShade,u).r*k; w+=k; }
                float ao = mix(1., sum/max(w,1e-3), amount*step(texture2D(tDepth,vUv).r,.99999));
                // Occluded corners keep a little warmth from the light bounced around them.
                c *= mix(vec3(ao), vec3(1.), (1.-ao)*vec3(.16,.1,.06));
                vec2 q = vUv-.5; c *= 1.-dot(q,q)*.32;
                gl_FragColor = vec4(c,1.);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), show), flat = new THREE.Scene(), eye = new THREE.Camera();
    quad.frustumCulled = false; flat.add(quad);
    const size = new THREE.Vector2();
    return {
        render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, reach: number, amount: number) {
            renderer.getDrawingBufferSize(size);
            if (main.width !== size.x || main.height !== size.y) { main.setSize(size.x, size.y); half.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2)); }
            renderer.setRenderTarget(main); renderer.render(scene, camera);
            const info = { ...renderer.info.render };
            shared.size.value.copy(size); shared.proj.value.copy(camera.projectionMatrix); shared.inv.value.copy(camera.projectionMatrixInverse);
            find.uniforms.reach.value = reach; show.uniforms.amount.value = amount;
            if (amount > 0) { quad.material = find; renderer.setRenderTarget(half); renderer.render(flat, eye); }
            quad.material = show; renderer.setRenderTarget(null); renderer.render(flat, eye);
            return info;
        },
        dispose() { main.dispose(); half.dispose(); depth.dispose(); find.dispose(); show.dispose(); quad.geometry.dispose(); },
    };
}
