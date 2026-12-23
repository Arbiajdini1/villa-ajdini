(async () => {
  const T = __w.THREE, V = __w.villa, bufs = [], meta = []; let off = 0;
  const lin = c => [c.r, c.g, c.b], cache = new Map();
  const mean = t => {
    if (!t || !t.image || !t.image.width) return [1, 1, 1];
    if (cache.has(t.image)) return cache.get(t.image);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(t.image, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data, s = [0, 0, 0]; let n = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; n++; for (let k = 0; k < 3; k++) { const v = d[i + k] / 255; s[k] += v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; } }
    const r = s.map(v => v / Math.max(1, n)); cache.set(t.image, r); return r;
  };
  V.root.updateMatrixWorld(true);
  const push = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); bufs.push(u); const o = off; off += u.length; return o; };
  for (const [gn, G] of Object.entries(V.groups)) {
    const inv = G.matrixWorld.clone().invert();
    G.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.geometry.isInstancedBufferGeometry) return;
      const m = [].concat(o.material)[0]; if (m.isShaderMaterial) return;
      const p = o.geometry.attributes.position; if (p.count > 400000) return;
      const M = inv.clone().multiply(o.matrixWorld), a = new Float32Array(p.count * 3), v = new T.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); a.set([v.x, v.y, v.z], i * 3); }
      const ix = o.geometry.index ? new Uint32Array(o.geometry.index.array) : null, tm = mean(m.map), c = lin(m.color);
      meta.push({ g: gn, n: o.name, model: !/\|/.test(o.name), count: p.count, pos: push(a), idx: ix ? push(ix) : -1, icount: ix ? ix.length : 0,
        col: c.map((x, k) => +(x * tm[k]).toFixed(4)), metal: m.metalness, rough: m.roughness, cut: m.alphaTest || 0, tr: m.transparent ? m.opacity : 1 });
    });
  }
  const sun = __w.scene.children.find(o => o.isDirectionalLight && o.castShadow);
  const d = sun.position.clone().sub(sun.target.position).normalize().toArray();
  const post = (n, b) => fetch('http://127.0.0.1:8799/' + n, { method: 'POST', body: b });
  await post('scene.json', JSON.stringify({ sun: d, suncol: sun.color.toArray(), sunE: sun.intensity, meta })); await post('scene.bin', new Blob(bufs));
  return JSON.stringify({ sun: d, n: meta.length, mb: off / 1e6, list: meta.map(m => [m.g, m.n, m.count, m.icount, m.col.map(x => x.toFixed(2)).join('/'), m.cut, m.tr].join(' ')) });
})()
