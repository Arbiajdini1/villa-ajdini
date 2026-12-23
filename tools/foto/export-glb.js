// run in index.html?debug: sends the whole villa with its textures to recv.mjs (tools/light) as villa.glb + mats.json
(async () => {
  const T = __w.THREE, V = __w.villa, { GLTFExporter } = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/exporters/GLTFExporter.js');
  V.root.updateMatrixWorld(true); __w.scene.updateMatrixWorld(true);
  const root = new T.Group(), info = {}, seen = new Set(); let n = 0;
  const src = t => t?.image?.src?.split('/').pop() || (t ? 'canvas' : 0);
  const add = (o, M, tag) => {
    if (!o.isMesh || o.geometry.isInstancedBufferGeometry) return;
    const m = [].concat(o.material)[0]; if (!m.isMeshStandardMaterial) return;
    const key = /\|/.test(o.name) ? o.name.split('|')[1] : (o.name || tag + '_' + n);
    const c = o.isInstancedMesh ? new T.InstancedMesh(o.geometry, m, o.count) : new T.Mesh(o.geometry, m);
    if (o.isInstancedMesh) c.instanceMatrix = o.instanceMatrix;
    if (!m.name) m.name = key;
    c.name = tag + '__' + (o.name || n); n++; c.matrixAutoUpdate = false; c.matrix.copy(M); M.decompose(c.position, c.quaternion, c.scale); root.add(c);
    info[m.name] = { alpha: m.alphaMap ? src(m.alphaMap) : 0, map: src(m.map), at: m.alphaTest, col: m.color.getHexString(), r: m.roughness, me: m.metalness };
  };
  for (const [gn, G] of Object.entries(V.groups)) { const inv = G.matrixWorld.clone().invert(); G.traverse(o => { seen.add(o); add(o, inv.clone().multiply(o.matrixWorld), gn); }); }
  __w.scene.traverse(o => { if (!seen.has(o)) add(o, o.matrixWorld, 'land'); });
  const glb = await new Promise((res, rej) => new GLTFExporter().parse(root, res, rej, { binary: true, onlyVisible: false, maxTextureSize: 2048 }));
  const post = (f, body) => fetch('http://127.0.0.1:8799/' + f, { method: 'POST', body });
  await post('villa.glb', glb); await post('mats.json', JSON.stringify(info)); return n + ' pieces, ' + (glb.byteLength / 1e6).toFixed(0) + ' MB';
})()
