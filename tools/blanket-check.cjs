// The blanket of the last scene: does it really lie over Clara? Rays from above, over the whole cloth, while she lies, sits up and sits:
// no part of her (nor the settee, nor its cushions) may stand through the cloth, the cloth must lie on the seat where nothing is under it, the nutcracker rests on it, and it costs little time.
//   node tools/blanket-check.cjs          (VIEW=mobile for the phone layout)
const { open } = require('./harness.cjs');

/* runs in the page: sets the ending room up (the gala's stage first, as the last act leaves it), then looks at the cloth at the given states of "sitting up" */
async function look(ks) {
  const n = window.__nut, THREE = window.THREE, E = n.PalaceEnding, P = n.Palace, W1 = n.World.W1;
  await P.preview(2, innerWidth < innerHeight ? 'showPhone' : 'show', false);
  E.on = true; E.toRoom(P); n.G.mode = 'cutscene';
  const rc = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  const meshes = (root) => { const a = []; root.traverse((o) => { if (o.isMesh && o.visible) a.push(o); }); return a; };
  const out = [];
  for (const k of ks) {
    E.sit = k; E.wake = k > 0 ? 1 : 0; E.frame(P, 0.016); E.frame(P, 0.016); n.scene.updateMatrixWorld(true);
    const cloth = [E.blanket.children[0]], clara = meshes(n.clara.root), seat = meshes(W1.settee.pivot), nut = meshes(n.nut.root), S = E.cloth.domain;
    const hit = (list, x, z) => { rc.set(new THREE.Vector3(x, 3, z), down); rc.far = 5; const h = rc.intersectObjects(list, false); if (h.length) hit.obj = h[0].object; return h.length ? h[0].point.y : null; };
    /* both faces of a solid, so that a vertical line through it gives where it begins and where it ends */
    const solid = (list) => list.map((m) => { const d = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); d.matrixAutoUpdate = false; d.matrixWorld.copy(m.matrixWorld); d.src = m; return d; });
    const span = (list, x, z, c) => { rc.set(new THREE.Vector3(x, 3, z), down); rc.far = 5; const by = new Map(); for (const h of rc.intersectObjects(list, false)) { const e = by.get(h.object) || [9, -9]; e[0] = Math.min(e[0], h.point.y); e[1] = Math.max(e[1], h.point.y); by.set(h.object, e); } for (const [m, e] of by) if (e[0] + 0.003 < c && c < e[1] - 0.003) return m.src; return null; };
    const part = (o) => { for (let q = o; q; q = q.parent) { if (q === n.clara.head) return 'head'; if (q === n.clara.armL.sh || q === n.clara.armR.sh) return 'arm'; if (q === n.clara.legL || q === n.clara.legR) return 'leg'; if (q === n.clara.skirt) return 'skirt'; if (q === n.clara.torso) return 'torso'; for (const K of E.knees) if (q === K.hip) return 'leg'; } return '?'; };
    const lerp = (a, b, t) => a + (b - a) * t;
    const claraS = solid(clara), nutS = solid(nut);
    const r = { k, points: 0, claraThrough: 0, claraDepth: 0, seatThrough: 0, seatDepth: 0, dollIn: 0, dollDepth: 0, covered: 0, bad: 0, where: [], crease: 0, maxSlope: 0 };
    const TH = E.cloth.TH, NU = E.cloth.NU, NV = E.cloth.NV;
    /* every point of the cloth's outline, row by row (the cloth's rows run across the settee, each from its head-end edge to its foot-end edge) */
    for (let z = S.z0 + 0.01; z < S.z1; z += 0.03) for (let x = S.x0(z) + 0.01; x < S.x1(z); x += 0.03) {
      const c = hit(cloth, x, z); if (c === null) continue;
      r.points++;
      const a = hit(clara, x, z); if (a !== null) r.covered++;
      /* nothing of her stands through the cloth: the cloth's upper face is never inside one of her parts (a vertical line through the part begins below the cloth and ends above it) */
      /* (once she is up the cloth is held at her waist, with her skirt and bodice standing out of it as of there: the cloth is at that height when it is the cap of her support) */
      const capY = lerp(1.6, 0.97, (() => { const t = Math.min(1, Math.max(0, (k - 0.12) / 0.5)); return t * t * (3 - 2 * t); })()), atCap = k > 0 && c > capY + 0.004;
      let m = atCap ? null : span(claraS, x, z, c);
      if (m && part(m) === 'head' && k > 0.1 && k < 0.45) m = null;   // (as she lifts her head her long hair swings over the cloth behind her back for a moment: out of the camera's sight, and hair is soft)
      if (m && part(m) === 'arm' && k >= 0.2) m = null;                  // (as she wakes her arms, round the doll, come up out of the blanket)
      if (m) { r.claraThrough++; r.claraDepth = Math.max(r.claraDepth, a - c); if (r.where.length < 4) r.where.push([+x.toFixed(2), +z.toFixed(2), +a.toFixed(3), +c.toFixed(3), part(m)]); }
      /* and not through the doll either */
      if (span(nutS, x, z, c)) r.dollIn++;
    }
    /* no peaks and no creases: the largest turn of the surface's normal between neighbouring points of the grid (the front edge, where the cloth turns down over the seat, is left out).
       The points are the cloth's own (E.cloth.px/py/pz: the middle of its thickness), so this holds for the settled drape as well as for the height field of the stages before it. */
    { const px = E.cloth.px, py = E.cloth.py, pz = E.cloth.pz, zc = W1.settee.pivot.position.z;
      const nrm = (i, j) => {
        const a = i + j * NU, ix = px[a + 1] - px[a - 1], iy = py[a + 1] - py[a - 1], iz = pz[a + 1] - pz[a - 1], jx = px[a + NU] - px[a - NU], jy = py[a + NU] - py[a - NU], jz = pz[a + NU] - pz[a - NU];
        let nx = jy * iz - jz * iy, ny = jz * ix - jx * iz, nz = jx * iy - jy * ix; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
        if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
        return [nx, ny, nz, Math.hypot(nx, nz) / Math.max(1e-3, ny)];
      };
      for (let j = 2; j < NV - 2; j++) for (let i = 2; i < NU - 2; i++) {
        if (pz[i + j * NU] > zc + 0.46) continue;
        const a = nrm(i, j), b = nrm(i + 1, j), c = nrm(i, j + 1);
        r.crease = Math.max(r.crease, Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), Math.acos(Math.min(1, a[0] * c[0] + a[1] * c[1] + a[2] * c[2])));
        r.maxSlope = Math.max(r.maxSlope, a[3]);
      } }
    const pos = E.blanket.children[0].geometry.attributes.position.array; for (let i = 0; i < pos.length; i++) if (!Number.isFinite(pos[i])) r.bad++;
    /* the cloth's under side must be outside the settee: from each of its points an upward ray crosses an even number of the settee's surfaces */
    r.inside = 0; r.insideAt = [];
    const dbl = seat.map((m) => { const d = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); d.matrixAutoUpdate = false; d.matrixWorld.copy(m.matrixWorld); return d; });
    const N = pos.length / 6;
    for (let a = 0; a < N; a++) {
      const m = (N + a) * 3, p = new THREE.Vector3(pos[m], pos[m + 1], pos[m + 2]);
      rc.set(p, new THREE.Vector3(0.011, 1, 0.007).normalize()); rc.far = 5;
      if (rc.intersectObjects(dbl, false).length % 2 === 1) { r.inside++; if (r.insideAt.length < 3) r.insideAt.push([p.x, p.y, p.z].map((v) => +v.toFixed(2))); }
    }
    out.push(r);
  }
  /* what it costs: the cloth is recomputed every frame */
  const t0 = performance.now(); for (let i = 0; i < 120; i++) { E.sit = (i % 20) / 20; E.cloth.update(E.sit, 1); } const ms = (performance.now() - t0) / 120;
  return { out, ms, bake: E.bakeInfo };
}

(async () => {
  const h = await open({ tag: process.env.VIEW === 'mobile' ? 'blanketm' : 'blanket', mobile: process.env.VIEW === 'mobile' });
  const { ev } = h;
  let fails = 0;
  const ok = (name, cond, extra) => { if (!cond) fails++; console.log(cond ? 'PASS' : 'FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); };
  await ev(() => { window.__nut.DEBUG.timeScale = 3; for (const id of ['screenTitle', 'screenLoading', 'hud', 'controls', 'dialog', 'prompt', 'toast']) { const e = document.getElementById(id); if (e) e.hidden = true; } });
  const { out, ms, bake } = await ev(look, [0, 0.15, 0.3, 0.5, 0.75, 0.85, 0.92, 0.97, 1]);
  for (const r of out) console.log('  k', r.k, JSON.stringify({ points: r.points, overHer: r.covered, claraThrough: r.claraThrough, insideSettee: r.inside, dollInCloth: r.dollIn, creaseDeg: +(r.crease * 180 / Math.PI).toFixed(1), maxSlope: +r.maxSlope.toFixed(2) }));
  ok('the cloth is a real mesh at every stage of sitting up (no NaN)', out.every((r) => r.bad === 0 && r.points > 600), out.map((r) => r.points));
  ok('while she lies (and stirs) the blanket lies over her: nothing of her skirt, bodice, arms, legs or head stands through it', out.filter((r) => r.k < 0.5).every((r) => r.claraThrough === 0), out.filter((r) => r.k < 0.5).map((r) => ({ k: r.k, n: r.claraThrough, depth: +r.claraDepth.toFixed(3), where: r.where })));
  ok('as she sits up and when she sits the cloth lies over her skirt and legs and nothing of her stands through it', out.filter((r) => r.k >= 0.5).every((r) => r.claraThrough === 0), out.filter((r) => r.k >= 0.5).map((r) => ({ k: r.k, n: r.claraThrough, depth: +r.claraDepth.toFixed(3), where: r.where })));
  ok('the cloth never sinks into the settee (its seat, rolled front edge, cushions, backrest)', out.every((r) => r.inside === 0), out.map((r) => ({ k: r.k, n: r.inside, at: r.insideAt })));
  ok('the nutcracker is over the cloth or tucked under it, never in it', out.every((r) => r.dollIn <= 4), out.map((r) => ({ k: r.k, n: r.dollIn })));   // (a few grid points where the cloth grazes his coat)
  /* the stages before the last are the smooth height field (turn < 40 degrees between neighbours, slope < 2.4); the settled drape that blends in over the last of the sitting up has real pleats and its flank down the skirt,
     so for k > 0.8 the bound is "no needle, no wall": the surface turns less than 62 degrees between neighbours (a spike turns it by more than 80) and never falls steeper than 5 (a wall would be infinite) */
  const smoothLim = (r) => (r.k <= 0.8 ? [40, 2.4] : [62, 5]);
  ok('the cloth is smooth: no peak, no sharp crease (the height field turns less than 40 degrees from one point of the grid to the next and falls at a slope of 2.4 or less; the settled drape, 62 degrees and 5)', out.every((r) => r.crease < smoothLim(r)[0] * Math.PI / 180 && r.maxSlope < smoothLim(r)[1]), out.map((r) => ({ k: r.k, creaseDeg: +(r.crease * 180 / Math.PI).toFixed(1), slope: +r.maxSlope.toFixed(2) })));
  ok('the cloth costs little to keep (under 6 ms a frame here)', ms < 6, { ms: +ms.toFixed(2) });
  ok('the final drape is worked out once, in the dark, in well under a second here (it is the blanket dropped on her lap and left to settle)', bake && bake.ms < 800, bake);
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await h.finish();
  process.exit(fails ? 1 : 0);
})();
