// Christmas-tree decoration audit.
// Every tree in the game has its decorations (baubles, stars, bows, candles, lights, garlands) listed in `tree.decor` / `world.treeDecor`;
// this checks, with rays and with the real foliage meshes, that none of them is buried in the leaves, floating clear of them, or pushed through another part of the tree,
// and that nothing else in the scene (presents, the train, the settee …) pokes into the foliage.
//   node tools/tree-audit.cjs            checks and exits 1 on a failure
//   node tools/tree-audit.cjs --report   prints the numbers only (no pass/fail)
const { open } = require('./harness.cjs');
const REPORT = process.argv.includes('--report');

/* ---- runs inside the page: the mansion tree ---- */
function mansionTree() {
  const n = window.__nut, T = n.World.W1.tree, g = T.group, THREE = window.THREE;
  g.updateMatrixWorld(true);
  const foliage = g.children[0];                       // the needles (every tier, the trunk)
  const dbl = new THREE.Mesh(foliage.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  dbl.matrixAutoUpdate = false; dbl.matrixWorld.copy(foliage.matrixWorld); dbl.matrixWorldInverse = new THREE.Matrix4();
  const rc = new THREE.Raycaster(), cx = g.position.x, cz = g.position.z;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const world = (p) => V(p[0], p[1], p[2]).applyMatrix4(g.matrixWorld);
  /* the share of the views round the front from which the item can be seen (not hidden behind the leaves) */
  const visible = (c, r, samples) => {
    const az = Math.atan2(c.x - cx, c.z - cz);
    let seen = 0, tot = 0;
    for (const da of [-1.05, -0.52, 0, 0.52, 1.05]) for (const el of [-0.1, 0.18, 0.45]) {
      const dir = V(Math.cos(el) * Math.sin(az + da), Math.sin(el), Math.cos(el) * Math.cos(az + da));
      const t1 = V(0, 1, 0).cross(dir).normalize().negate(), t2 = new THREE.Vector3().crossVectors(dir, t1);
      const eye = c.clone().addScaledVector(dir, 9);
      for (let k = 0; k < samples; k++) {
        const tgt = k === 0 ? c.clone().addScaledVector(dir, r) : c.clone().addScaledVector(dir, r * 0.7071).addScaledVector(t1, r * 0.7071 * Math.cos((k - 1) * Math.PI / 2)).addScaledVector(t2, r * 0.7071 * Math.sin((k - 1) * Math.PI / 2));
        const dv = tgt.clone().sub(eye), L = dv.length(); dv.normalize();
        rc.set(eye, dv); rc.far = L - 0.004;
        tot++; if (!rc.intersectObject(foliage, false).length) seen++;
      }
    }
    return seen / tot;
  };
  /* the share of a sphere's surface that is inside the leaves (an upward ray from the point crosses an odd number of leaf surfaces) */
  const buried = (c, r) => {
    const N = 40; let inside = 0;
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * i + 1) / N, rr = Math.sqrt(1 - y * y), ph = i * 2.399963;
      const p = c.clone().add(V(Math.cos(ph) * rr * r, y * r, Math.sin(ph) * rr * r));
      rc.set(p, V(0.013, 1, 0.007).normalize()); rc.far = 30;
      if (rc.intersectObject(dbl, false).length % 2 === 1) inside++;
    }
    return inside / N;
  };
  /* the nearest the item comes to the leaves, from its middle (26 directions), minus its own size: a gap above a few radii means it hangs in the air */
  const gap = (c, r) => {
    let best = 9;
    for (let ix = -1; ix <= 1; ix++) for (let iy = -1; iy <= 1; iy++) for (let iz = -1; iz <= 1; iz++) {
      if (!ix && !iy && !iz) continue;
      rc.set(c, V(ix, iy, iz).normalize()); rc.far = 1.2;
      const h = rc.intersectObject(dbl, false); if (h.length) best = Math.min(best, h[0].distance);
    }
    return best - r;
  };
  const rows = T.decor.map((d) => {
    const c = world(d.p), small = d.r < 0.04 || d.k === 'light' || d.k === 'garland';
    const row = { k: d.k, x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2), vis: visible(c, d.r, small ? 1 : 5) };
    if (!small) { row.bur = buried(c, d.r); row.gap = gap(c, d.r); }
    return row;
  });
  return rows;
}

/* ---- runs inside the page: does anything else in the scene poke into the mansion tree's leaves? ---- */
function mansionNeighbours() {
  const n = window.__nut, T = n.World.W1.tree, g = T.group, THREE = window.THREE;
  g.updateMatrixWorld(true);
  const foliage = g.children[0];
  const dbl = new THREE.Mesh(foliage.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  dbl.matrixAutoUpdate = false; dbl.matrixWorld.copy(foliage.matrixWorld);
  const rc = new THREE.Raycaster(), v = new THREE.Vector3(), dir = new THREE.Vector3(0.013, 1, 0.007).normalize(), dec = T.decor.filter((d) => d.k !== 'light' && d.p[1] < 1.6).map((d) => ({ p: new THREE.Vector3(...d.p).applyMatrix4(g.matrixWorld), r: d.r + 0.04, k: d.k }));
  const cx = g.position.x, cz = g.position.z, found = {}, touch = [];
  let checked = 0;
  n.scene.traverse((o) => {
    if (!o.isMesh || o === foliage || o.parent === g || !o.visible || o.geometry === foliage.geometry) return;
    let anc = o, inTree = false; while (anc) { if (anc === g) inTree = true; anc = anc.parent; } if (inTree) return;
    o.updateMatrixWorld(true);
    const P = o.geometry.attributes.position; if (!P) return;
    const count = o.isInstancedMesh ? o.count : 1, m = new THREE.Matrix4();
    for (let ii = 0; ii < count; ii++) {
      if (o.isInstancedMesh) { o.getMatrixAt(ii, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld);
      for (let i = 0; i < P.count; i += 1) {
        v.fromBufferAttribute(P, i).applyMatrix4(m);
        const dx = v.x - cx, dz = v.z - cz, rr = Math.hypot(dx, dz);
        if (rr > 3.6 || v.y > 7 || v.y < 0.02) continue;
        for (const d of dec) if (v.distanceTo(d.p) < d.r) { touch.push(`${o.name || o.material.type}@${o.id} ${d.k} (${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)})`); break; }
        if (rr > 3.0) continue;
        checked++;
        rc.set(v, dir); rc.far = 30;
        if (rc.intersectObject(dbl, false).length % 2 === 1) { const key = (o.name || o.material.name || o.material.type) + ' @' + o.id; (found[key] = found[key] || []).push([+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]); }
      }
    }
  });
  return { checked, touch: touch.slice(0, 6), touching: touch.length, found: Object.fromEntries(Object.entries(found).map(([k, a]) => [k, { n: a.length, first: a.slice(0, 4) }])) };
}

/* ---- runs inside the page: the toy train goes round the tree; does it touch the leaves or a decoration on its way? ---- */
function trainLoop() {
  const n = window.__nut, W1 = n.World.W1, T = W1.train, tree = W1.tree, g = tree.group, THREE = window.THREE;
  g.updateMatrixWorld(true);
  const foliage = g.children[0], dbl = new THREE.Mesh(foliage.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  dbl.matrixAutoUpdate = false; dbl.matrixWorld.copy(foliage.matrixWorld);
  const dec = tree.decor.filter((d) => d.k !== 'light' && d.p[1] < 1.3).map((d) => ({ p: new THREE.Vector3(...d.p).applyMatrix4(g.matrixWorld), r: d.r + 0.015, k: d.k }));
  const rc = new THREE.Raycaster(), v = new THREE.Vector3(), dir = new THREE.Vector3(0.013, 1, 0.007).normalize(), cx = g.position.x, cz = g.position.z, m = new THREE.Matrix4();
  const th0 = T.th, hitsDec = {}, hitsLeaf = [];
  let checked = 0;
  for (let th = 0; th < Math.PI * 2; th += 0.04) {
    T.th = th; T.place();
    for (const car of T.cars) {
      car.g.updateMatrixWorld(true);
      car.g.traverse((o) => {
        if (!o.isMesh || !o.geometry.attributes.position) return;
        const P = o.geometry.attributes.position; m.copy(o.matrixWorld);
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(m);
          const rr = Math.hypot(v.x - cx, v.z - cz); if (rr < 1.9 || rr > 3.3 || v.y > 1.1) continue;
          checked++;
          for (const d of dec) if (v.distanceTo(d.p) < d.r) { const key = `${d.k}@(${d.p.x.toFixed(2)}, ${d.p.y.toFixed(2)}, ${d.p.z.toFixed(2)})`; hitsDec[key] = (hitsDec[key] || 0) + 1; break; }
          if (v.y > 0.3) { rc.set(v, dir); rc.far = 30; if (rc.intersectObject(dbl, false).length % 2 === 1 && hitsLeaf.length < 8) hitsLeaf.push([th.toFixed(2), car.kind, v.x.toFixed(2), v.y.toFixed(2), v.z.toFixed(2)].join(' ')); }
        }
      });
    }
  }
  T.th = th0; T.place();
  return { checked, decor: Object.keys(hitsDec).length, decorFirst: Object.entries(hitsDec).slice(0, 6), leaf: hitsLeaf.length, leafFirst: hitsLeaf.slice(0, 6) };
}

/* ---- runs inside the page: the toy trees of the toy kingdom (three stacked cones each, baubles on the cones) ---- */
async function toyTrees() {
  const n = window.__nut, THREE = window.THREE;
  await n.Toy.ensure();
  const W = n.Toy.W, root = W.root;
  root.updateMatrixWorld(true);
  const cloth = root.children.find((c) => c.isMesh && c.name === 'cloth');
  const rc = new THREE.Raycaster(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  /* signed distance from the surface of one cone (base radius r, height hh, base at y0); null when the point is above or below it */
  const coneDist = (p, [cx, y0, cz, r, hh]) => { const rho = Math.hypot(p[0] - cx, p[2] - cz), yq = p[1] - y0; if (yq < -0.2 || yq > hh + 0.2) return null; return (rho / r + yq / hh - 1) / Math.sqrt(1 / (r * r) + 1 / (hh * hh)); };
  const trees = new Set(W.treeDecor.map((d) => d.cones));
  const rows = W.treeDecor.map((d) => {
    const own = coneDist(d.p, d.cone), s = d.r;
    let near = 9;                                               // the nearest any OTHER cone of the same tree comes to the ball's middle (outside is positive)
    for (const c of d.cones) { if (c === d.cone) continue; const q = coneDist(d.p, c); if (q !== null) near = Math.min(near, q); }
    const cx = d.cone[0], cz = d.cone[2], az = Math.atan2(d.p[0] - cx, d.p[2] - cz);
    let seen = 0, tot = 0;
    for (const da of [-0.9, -0.45, 0, 0.45, 0.9]) for (const el of [0.25, 0.55, 0.85]) {   // the toy kingdom is seen from above
      const dir = V(Math.cos(el) * Math.sin(az + da), Math.sin(el), Math.cos(el) * Math.cos(az + da)), eye = V(...d.p).addScaledVector(dir, 9);
      const tgt = V(...d.p).addScaledVector(dir, s), dv = tgt.clone().sub(eye), L = dv.length(); dv.normalize();
      rc.set(eye, dv); rc.far = L - 0.003; tot++; if (!rc.intersectObject(cloth, false).length) seen++;
    }
    return { sink: Math.max(0, 1 - own / s), other: near / s, vis: seen / tot };
  });
  return { n: rows.length, trees: trees.size, rows };
}

(async () => {
  const h = await open({ tag: 'treeaudit' });
  const { ev } = h;
  let fails = 0;
  const ok = (name, cond, extra) => { if (!cond && !REPORT) fails++; console.log(REPORT ? 'INFO' : cond ? 'PASS' : 'FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); };
  const mean = (a) => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : 0;

  /* 1. the mansion tree's decorations */
  const rows = await ev(mansionTree);
  const by = {};
  for (const r of rows) (by[r.k] = by[r.k] || []).push(r);
  const sum = {};
  for (const k in by) { const a = by[k]; sum[k] = { n: a.length, vis: mean(a.map((r) => r.vis)), under50: a.filter((r) => r.vis < 0.5).length, under80: a.filter((r) => r.vis < 0.8).length, bur: a[0].bur === undefined ? undefined : mean(a.map((r) => r.bur)), buried: a.filter((r) => r.bur > 0.3).length, float: a.filter((r) => r.gap > 0.12).length }; }
  console.log('mansion tree', JSON.stringify(sum));
  const big = ['bauble', 'star', 'bow'];
  ok('mansion tree: baubles, stars and bows are in full view (average seen ≥ 85 %, none under 60 %)', big.every((k) => !sum[k] || (sum[k].vis >= 0.85 && by[k].every((r) => r.vis >= 0.6))), big.map((k) => sum[k] && { k, vis: sum[k].vis, min: Math.min(...by[k].map((r) => r.vis)) }));
  ok('mansion tree: none of them is sunk into the leaves (no more than a fifth of its surface inside)', big.every((k) => !sum[k] || by[k].every((r) => r.bur <= 0.2)), big.map((k) => sum[k] && { k, worst: Math.max(...by[k].map((r) => r.bur)), where: by[k].filter((r) => r.bur > 0.2).map((r) => `(${r.x}, ${r.y}, ${r.z}) ${r.bur}`) }));
  ok('mansion tree: none of them hangs in the air (touching the branch, or a gap of less than a radius and a half)', big.every((k) => !sum[k] || by[k].every((r) => r.gap <= 0.12)), big.map((k) => sum[k] && { k, worst: +Math.max(...by[k].map((r) => r.gap)).toFixed(2) }));
  ok('mansion tree: the candles stand out of the branches where they can be seen', !sum.candle || sum.candle.vis >= 0.7, sum.candle);
  ok('mansion tree: the fairy lights are not hidden inside the leaves', !sum.light || sum.light.vis >= 0.75, sum.light);
  ok('mansion tree: the garlands run over the outside of the branches (seen along ≥ 70 % of their length)', !sum.garland || sum.garland.vis >= 0.7, sum.garland);

  /* 2. everything else near the tree */
  const nb = await ev(mansionNeighbours);
  ok('mansion: nothing else (presents, train, rails, rug, settee) pokes into the tree\'s leaves', Object.keys(nb.found).length === 0, { checked: nb.checked, found: nb.found });
  ok('mansion: no bauble, star or bow touches a present, the train or anything else around the tree', nb.touching === 0, { n: nb.touching, first: nb.touch });

  /* 3. the toy train, all the way round */
  const tl = await ev(trainLoop);
  ok('mansion: the toy train goes round the tree without touching a decoration', tl.decor === 0, { checkedVertices: tl.checked, decorations: tl.decor, first: tl.decorFirst });
  ok('mansion: ... and without pushing into the leaves', tl.leaf === 0, { n: tl.leaf, first: tl.leafFirst });

  /* 4. the toy trees */
  const toy = await ev(toyTrees);
  const worst = (k) => +Math.max(...toy.rows.map((r) => r[k])).toFixed(2), least = (k) => +Math.min(...toy.rows.map((r) => r[k])).toFixed(2);
  console.log('toy trees', JSON.stringify({ trees: toy.trees, baubles: toy.n, meanVis: mean(toy.rows.map((r) => r.vis)), minVis: least('vis'), worstSink: worst('sink'), nearestOtherCone: least('other') }));
  ok('toy kingdom: every bauble lies on the outside of its cone (no more than a fifth of its radius sunk into it)', toy.rows.every((r) => r.sink <= 0.2), { worstSink: worst('sink') });
  ok('toy kingdom: no bauble reaches into another tier of its tree (its middle is at least 0.8 radius clear of it)', toy.rows.every((r) => r.other >= 0.8), { nearest: least('other') });
  ok('toy kingdom: every bauble can be seen (average ≥ 90 % of the views from above, none under 60 %)', mean(toy.rows.map((r) => r.vis)) >= 0.9 && toy.rows.every((r) => r.vis >= 0.6), { mean: mean(toy.rows.map((r) => r.vis)), min: least('vis') });

  console.log(REPORT ? 'REPORT ONLY' : fails ? `FAILED ${fails}` : 'ALL PASSED');
  await h.finish();
  process.exit(fails ? 1 : 0);
})();
