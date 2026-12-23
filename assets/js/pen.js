// Draws the current view as a pen drawing: outlines of everything in sight (found where depth or surface
// direction jumps) on paper, with a faint wash of shade. Too heavy for every frame, made for one-off pictures.
import * as THREE from 'three';

export function makePen({ renderer, scene, camera, paper }) {
  const surface = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  const solid = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });  // cut walls: filled in ink
  const leaves = new Map();                                                                // leaf cards keep their cut-out shape
  const leafOf = m => {
    if (!leaves.has(m)) leaves.set(m, new THREE.MeshBasicMaterial({ color: 0x000000, map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest, side: THREE.DoubleSide }));
    return leaves.get(m);
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tN: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, view: { value: new THREE.Matrix3() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D tN, tD; uniform vec2 px, nf; uniform mat3 view;
      // 1 / distance: changes evenly across a flat surface, so only real edges stand out
      float inv(vec2 p){ float d = texture2D(tD, p).x * 2. - 1.; return (nf.y + nf.x - d * (nf.y - nf.x)) / (2. * nf.x * nf.y); }
      vec4 look(vec2 p){
        float c = inv(p), z = 1. / c;
        vec3 n = texture2D(tN, p).xyz; float leaf = step(length(n), .05), cut = step(1.65, length(n));
        float jump = 0., turn = 0., edge = 0.;
        for (int i = 0; i < 2; i++) {
          vec2 o = i == 0 ? vec2(px.x, 0.) : vec2(0., px.y);
          jump = max(jump, abs(inv(p + o) + inv(p - o) - 2. * c) / c);
          vec3 a = texture2D(tN, p + o).xyz, b = texture2D(tN, p - o).xyz;
          turn = max(turn, length(a - b));
          leaf = max(leaf, max(step(length(a), .05), step(length(b), .05)));
        }
        float far = smoothstep(20., 160., z);
        edge = max(smoothstep(.006, .016, jump) * (1. - leaf), smoothstep(.14, .3, turn) * (1. - leaf) * (1. - far));
        edge = max(edge, leaf * (.5 * smoothstep(.003, .03, jump) + .3 * smoothstep(.03, .14, jump)));
        if (z > 9000.) edge = 0.;
        edge *= mix(.92, .4, far);
        vec3 w = view * (n * 2. - 1.);
        float shade = mix(.885, 1., smoothstep(-.35, .6, dot(normalize(w + 1e-4), vec3(.42, .78, .46))));
        if (length(n) < .05) shade = .965;
        shade = mix(shade, 1., max(cut, smoothstep(120., 900., z)));
        return vec4(vec3(shade), max(edge, cut * .97));
      }
      void main(){
        vec4 s = vec4(0.);
        for (int i = 0; i < 4; i++) s += look(vUv + (vec2(float(i / 2), mod(float(i), 2.)) - .5) * px);
        s /= 4.;
        gl_FragColor = vec4(mix(vec3(${paper.join(',')}) * s.x, vec3(.106, .102, .09), s.w), 1.);
      }`,
  }));
  const flat = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.frustumCulled = false; flat.add(quad);

  // draws onto the renderer's canvas, at the same size as the live view
  return () => {
    const c = renderer.domElement, W = c.width * 2, H = c.height * 2;
    const rt = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) });
    const undo = [], near = camera.near, fog = scene.fog;
    scene.traverse(o => {
      if (o.isLine) { undo.push([o, 'visible', o.visible]); o.visible = false; return; }
      if (!o.isMesh) return;
      const m = [].concat(o.material)[0];
      undo.push([o, 'visible', o.visible], [o, 'material', o.material], [o, 'onBeforeRender', o.onBeforeRender]);
      if (m.isShaderMaterial || o.renderOrder === 4 || (m.transparent && m.opacity < .6)) o.visible = false; // sky, grass blades, glass
      else o.material = m.alphaTest > 0 ? leafOf(m) : m.isMeshBasicMaterial ? solid : surface;
    });
    camera.near = .2; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.fog = null;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null);
    const u = quad.material.uniforms;
    u.tN.value = rt.texture; u.tD.value = rt.depthTexture; u.px.value.set(1 / W, 1 / H); u.nf.value.set(camera.near, camera.far);
    u.view.value.setFromMatrix4(camera.matrixWorld);
    renderer.render(flat, eye);
    for (const [o, k, v] of undo) o[k] = v;
    camera.near = near; camera.updateProjectionMatrix(); scene.fog = fog;
    rt.depthTexture.dispose(); rt.dispose();
  };
}
