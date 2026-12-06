/* =====================================================================
   39 · THE BLANKET — a cloth that really lies over Clara in the last scene
   The blanket is a grid of points over an outline the scene gives it (opts.domain). Each point is lowered onto whatever is under it — opts.support gives the
   height of the settee's seat or of Clara's body there. A blanket has slack and some stiffness: over every support it is rounded (it bends over an edge with a radius
   of a few centimetres, so a crest or a rim under it gives a soft mound and not a ridge), and from there it falls away at a limited slope and lies flat on the seat
   (and over the seat's front edge). That surface is given a few soft folds where it slopes, and drawn with a thickness and a rolled hem, and a gold fringe on the
   ends that opts.fringe asks for.
   While she sleeps the shape is worked out once and kept (a still mesh); only her breathing lifts it a little over her chest (opts.breath gives where).
   While she sits up it is worked out again every frame, the outline sliding from her body to her lap.
   For the last picture the cloth is not a height field any more: bake() drops it, as a real piece of cloth (a net of points held by threads that do not stretch, with a little
   stiffness against bending), onto what lies under it when she sits, and lets it come to rest. It settles into the folds a cloth makes: it gathers round her waist and falls in
   pleats over the rim of her skirt, its corners hang, its edges are not straight. While she sits up the first shape is blended into that one.
   The pattern is the old one (cream with two red stripes, a gold fringe).
   ===================================================================== */
function makeBlanket(opts) {
  const NU = 48, NV = 40, N = NU * NV, TH = 0.022, GAP = 0.012, NF = 22;   // grid (head to feet × across), thickness, a hair's breadth above what it lies on, tassels per end
  const SLOPE = opts.slope || 1.6, BEND = opts.bend || 0.055;   // the steepest the cloth falls away from what holds it up (rise over run); how tightly it bends over an edge (the radius of the rounding, m)
  const group = new THREE.Group(); group.name = 'blanket';

  /* the cloth's pattern, painted once: cream, a faint weave, two red stripes edged with a fine gold line */
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const c2 = cv.getContext('2d');
  c2.fillStyle = '#f7ecda'; c2.fillRect(0, 0, 512, 256);
  c2.globalAlpha = 0.08; c2.strokeStyle = '#b9a07a'; c2.lineWidth = 1;
  for (let i = -256; i < 512; i += 4) { c2.beginPath(); c2.moveTo(i, 0); c2.lineTo(i + 256, 256); c2.stroke(); c2.beginPath(); c2.moveTo(i + 256, 0); c2.lineTo(i, 256); c2.stroke(); }
  c2.globalAlpha = 1;
  for (const f of [0.15, 0.85]) {
    const x0 = f * 512;
    c2.fillStyle = '#a3243f'; c2.fillRect(x0 - 19, 0, 38, 256);
    c2.fillStyle = '#d9ad5a'; c2.fillRect(x0 - 26, 0, 3, 256); c2.fillRect(x0 + 23, 0, 3, 256);
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0 });

  /* the mesh: a top skin and a bottom skin on the same grid, with a rim between them (the rim shares the skins' normals, so the edge reads as a soft rolled hem) */
  const pos = new Float32Array(2 * N * 3), nor = new Float32Array(2 * N * 3), uv = new Float32Array(2 * N * 2), idx = [];
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = i + j * NU; for (const o of [0, N]) { uv[(a + o) * 2] = i / (NU - 1); uv[(a + o) * 2 + 1] = 1 - j / (NV - 1); } }
  for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NU - 1; i++) {
    const a = i + j * NU, b = a + 1, c = a + NU, d = c + 1;
    idx.push(a, c, b, b, c, d, N + a, N + b, N + c, N + b, N + d, N + c);
  }
  for (let i = 0; i < NU - 1; i++) {
    const a0 = i, a1 = i + 1, b0 = i + (NV - 1) * NU, b1 = b0 + 1;
    idx.push(a0, a1, N + a1, a0, N + a1, N + a0, b1, b0, N + b0, b1, N + b0, N + b1);   // far and near edge
  }
  for (let j = 0; j < NV - 1; j++) {
    const c0 = j * NU, c1 = c0 + NU, e0 = c0 + NU - 1, e1 = e0 + NU;
    idx.push(c1, c0, N + c0, c1, N + c0, N + c1, e0, e1, N + e1, e0, N + e1, N + e0);   // head and foot edge
  }
  const geo = new THREE.BufferGeometry();
  const pa = new THREE.BufferAttribute(pos, 3), na = new THREE.BufferAttribute(nor, 3);
  pa.setUsage(THREE.DynamicDrawUsage); na.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pa); geo.setAttribute('normal', na); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true;
  group.add(mesh);

  /* the fringe: little gold tassels along both short ends */
  const fringe = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#d9ad5a', roughness: 0.55, metalness: 0.3 }), 2 * NF);
  fringe.frustumCulled = false; fringe.castShadow = false; fringe.receiveShadow = true; fringe.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(fringe);

  /* the state of the cloth */
  const h = new Float32Array(N), tmp = new Float32Array(N), tgt = new Float32Array(N), gx = new Float32Array(N), gz = new Float32Array(N), top = new Float32Array(N), base = new Float32Array(N), bw = new Float32Array(N);
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);   // the cloth as drawn (the middle of its thickness)
  const bx = new Float32Array(N), by = new Float32Array(N), bz = new Float32Array(N);   // the settled drape for the last picture (bake)
  let D = null, still = false, baked = false, lastK = -1;   // the outline in use; whether the still (sleeping) shape is ready; whether the drape is baked; the last stage drawn
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Pm = new THREE.Vector3(), Sc = new THREE.Vector3(), Dv = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);

  /* work the shape out for the pose `k` (0 asleep … 1 sitting) */
  const shape = (k) => {
    D = opts.domain(k);
    for (let j = 0; j < NV; j++) {
      const z = lerp(D.z0, D.z1, j / (NV - 1)), x0 = D.x0(z), x1 = D.x1(z);
      for (let i = 0; i < NU; i++) {
        const a = i + j * NU, x = lerp(x0, x1, i / (NU - 1));
        gx[a] = x; gz[a] = z;
        tgt[a] = opts.support(x, z, k) + GAP + TH / 2;
      }
    }
    /* from every support the cloth falls away at a limited slope (two sweeps each way spread that over the grid), then it is rounded a little, never below what it lies on */
    const SL = SLOPE, ex = SL * (D.x1(D.z1) - D.x0(D.z1)) / (NU - 1), ez = SL * (D.z1 - D.z0) / (NV - 1), ed = Math.hypot(ex, ez);
    /* a cloth does not bend sharply over an edge: over every support it is rounded (a parabola of radius BEND, out to where it is as steep as the slope limit below), so a crest or a rim under it
       gives a soft mound and not a ridge. The dilation by a paraboloid is separable: along the rows, then across them. */
    const dx0 = (D.x1(D.z1) - D.x0(D.z1)) / (NU - 1), dz0 = (D.z1 - D.z0) / (NV - 1), d0 = BEND * SL, wi = Math.max(1, Math.round(d0 / dx0)), wj = Math.max(1, Math.round(d0 / dz0)), iR = 1 / (2 * BEND);
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const a = i + j * NU; let v = tgt[a];
      for (let di = -wi; di <= wi; di++) { const ii = i + di; if (ii < 0 || ii >= NU || !di) continue; const q = tgt[ii + j * NU] - (di * dx0) * (di * dx0) * iR; if (q > v) v = q; }
      tmp[a] = v;
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const a = i + j * NU; let v = tmp[a];
      for (let dj = -wj; dj <= wj; dj++) { const jj = j + dj; if (jj < 0 || jj >= NV || !dj) continue; const q = tmp[i + jj * NU] - (dj * dz0) * (dj * dz0) * iR; if (q > v) v = q; }
      h[a] = v;
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
        const a = i + j * NU; let v = h[a];
        if (i > 0) v = Math.max(v, h[a - 1] - ex);
        if (j > 0) { v = Math.max(v, h[a - NU] - ez); if (i > 0) v = Math.max(v, h[a - NU - 1] - ed); if (i < NU - 1) v = Math.max(v, h[a - NU + 1] - ed); }
        h[a] = v;
      }
      for (let j = NV - 1; j >= 0; j--) for (let i = NU - 1; i >= 0; i--) {
        const a = i + j * NU; let v = h[a];
        if (i < NU - 1) v = Math.max(v, h[a + 1] - ex);
        if (j < NV - 1) { v = Math.max(v, h[a + NU] - ez); if (i < NU - 1) v = Math.max(v, h[a + NU + 1] - ed); if (i > 0) v = Math.max(v, h[a + NU - 1] - ed); }
        h[a] = v;
      }
    }
    for (let s = 0; s < 6; s++) for (let j = 1; j < NV - 1; j++) for (let i = 1; i < NU - 1; i++) {
      const a = i + j * NU; h[a] = Math.max(tgt[a], 0.5 * h[a] + 0.125 * (h[a - 1] + h[a + 1] + h[a - NU] + h[a + NU]));
    }
    /* a few soft folds across the slopes, and a little unevenness, only ever upwards (so nothing sinks into her) */
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const a = i + j * NU, x = gx[a], z = gz[a], ia = Math.max(1, Math.min(NU - 2, i)), ja = Math.max(1, Math.min(NV - 2, j)), bb = ia + ja * NU;
      const sx = Math.abs(h[bb + 1] - h[bb - 1]) / Math.max(1e-4, Math.abs(gx[bb + 1] - gx[bb - 1])), sz = Math.abs(h[bb + NU] - h[bb - NU]) / Math.max(1e-4, Math.abs(gz[bb + NU] - gz[bb - NU]));
      const fz = clamp(sz * 1.6, 0, 1) * (0.5 + 0.5 * Math.sin(z * 31 + Math.sin(x * 8) * 1.7)), fx = clamp(sx * 1.6, 0, 1) * (0.5 + 0.5 * Math.sin(x * 29 + Math.sin(z * 8) * 1.5));
      const edge = smoothstep(0, 1.5, Math.min(i, NU - 1 - i, j, NV - 1 - j));
      base[a] = h[a] + (0.011 * (fz + fx) + 0.004 * (0.5 + 0.5 * Math.sin(x * 12.5) * Math.sin(z * 9.5))) * edge;
      bw[a] = opts.breath ? opts.breath(x, z) : 0;
    }
  };
  /* the mesh (and the fringe) from the points px, py, pz: every point has a top and a bottom skin ± half the thickness along the cloth's own normal */
  const draw = (k) => {
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const a = i + j * NU, il = i > 0 ? a - 1 : a, ir = i < NU - 1 ? a + 1 : a, jl = j > 0 ? a - NU : a, jr = j < NV - 1 ? a + NU : a;
      const tix = px[ir] - px[il], tiy = py[ir] - py[il], tiz = pz[ir] - pz[il], tjx = px[jr] - px[jl], tjy = py[jr] - py[jl], tjz = pz[jr] - pz[jl];
      let nx = tjy * tiz - tjz * tiy, ny = tjz * tix - tjx * tiz, nz = tjx * tiy - tjy * tix; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
      if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }   // (the upper skin always faces up)
      const m = a * 3, m2 = (a + N) * 3;
      /* the outer ring of points: the skins nearly meet there (the hem is rolled), and the normals lean outwards so that the edge is lit like a round hem */
      const ring = (i === 0 || i === NU - 1 || j === 0 || j === NV - 1);
      const hh = ring ? TH * 0.2 : TH / 2;
      pos[m] = px[a] + nx * hh; pos[m + 1] = py[a] + ny * hh; pos[m + 2] = pz[a] + nz * hh;
      pos[m2] = px[a] - nx * hh; pos[m2 + 1] = py[a] - ny * hh; pos[m2 + 2] = pz[a] - nz * hh;
      if (ring) {
        let ox = 0, oy = 0, oz = 0;   // the way out of the cloth, along it
        if (i === 0) { ox += px[a] - px[a + 1]; oy += py[a] - py[a + 1]; oz += pz[a] - pz[a + 1]; } else if (i === NU - 1) { ox += px[a] - px[a - 1]; oy += py[a] - py[a - 1]; oz += pz[a] - pz[a - 1]; }
        if (j === 0) { ox += px[a] - px[a + NU]; oy += py[a] - py[a + NU]; oz += pz[a] - pz[a + NU]; } else if (j === NV - 1) { ox += px[a] - px[a - NU]; oy += py[a] - py[a - NU]; oz += pz[a] - pz[a - NU]; }
        const ol = Math.hypot(ox, oy, oz) || 1; ox /= ol; oy /= ol; oz /= ol;
        const k1 = 0.7; let tx = nx * 0.8 + ox * k1, ty = ny * 0.8 + oy * k1, tz = nz * 0.8 + oz * k1, tl = Math.hypot(tx, ty, tz) || 1;
        nor[m] = tx / tl; nor[m + 1] = ty / tl; nor[m + 2] = tz / tl;
        tx = -nx * 0.8 + ox * k1; ty = -ny * 0.8 + oy * k1; tz = -nz * 0.8 + oz * k1; tl = Math.hypot(tx, ty, tz) || 1;
        nor[m2] = tx / tl; nor[m2 + 1] = ty / tl; nor[m2 + 2] = tz / tl;
      } else { nor[m] = nx; nor[m + 1] = ny; nor[m + 2] = nz; nor[m2] = -nx; nor[m2 + 1] = -ny; nor[m2 + 2] = -nz; }
    }
    pa.needsUpdate = true; na.needsUpdate = true;
    /* the fringe lies along the seat (or her body) beyond each short end; where the end is in the air it hangs. One end only while she sleeps (the other lies under her arms);
       when she sits both ends show (opts.fringeSit), growing in as she settles. */
    const ends = opts.fringe || [true, true], sit = opts.fringeSit || ends, f1 = smoothstep(0.8, 1, k);
    for (let end = 0; end < 2; end++) {
      const wgt = lerp(ends[end] ? 1 : 0, sit[end] ? 1 : 0, f1);
      for (let q = 0; q < NF; q++) {
        if (wgt < 0.02) { M.makeScale(0, 0, 0); fringe.setMatrixAt(end * NF + q, M); continue; }
        const i = end ? NU - 1 : 0, j = Math.round(q / (NF - 1) * (NV - 1)), a = i + j * NU, i2 = end ? NU - 2 : 1, a2 = i2 + j * NU;
        let ox = px[a] - px[a2], oz = pz[a] - pz[a2]; const ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol;   // outwards along the cloth
        const bxx = px[a], bzz = pz[a], byy = py[a] - 0.004, rest = opts.support(bxx + ox * 0.04, bzz + oz * 0.04, k) + 0.012, air = byy - rest;
        const reach = air > 0.04 ? 0.01 : 0.065, tx = bxx + ox * reach, tz = bzz + oz * reach, ty = air > 0.04 ? byy - Math.min(0.07, air) : rest;
        Dv.set(tx - bxx, ty - byy, tz - bzz); const len = Math.max(0.02, Dv.length()); Dv.normalize();
        Q.setFromUnitVectors(Z, Dv);
        Pm.set((bxx + tx) / 2, (byy + ty) / 2, (bzz + tz) / 2); Sc.set(0.009 * wgt, 0.006 * wgt, len * wgt);
        M.compose(Pm, Q, Sc); fringe.setMatrixAt(end * NF + q, M);
      }
    }
    fringe.instanceMatrix.needsUpdate = true;
  };

  /* ---------- the settled drape ----------
     The cloth is dropped, flat, over what it lies on when she sits (opts.support at k = 1) and left to come to rest: every point of the grid is held to its neighbours by
     threads that may not stretch (along the rows, across them and over the diagonals; a little stiffness against bending), gravity pulls, what lies under it holds it up and
     rubs against it. The edge along her waist is held where it is (it is tucked in under her arms). This is done once, while the screen is dark; what comes out is kept. */
  const bake = (o = {}) => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const STEPS = o.steps || 100, ITER = o.iters || 7, DT = o.dt || 1 / 45, GRAV = o.grav || 9.8, DAMP = o.damp || 0.97, MU = o.mu === undefined ? 0.4 : o.mu;
    const K_SHEAR = o.shear === undefined ? 0.8 : o.shear, K_BEND = o.bend === undefined ? 0.35 : o.bend, K_PUSH = o.push === undefined ? 0.35 : o.push;   // (K_PUSH: how much it resists being squeezed)
    const Dm = opts.domain(1);
    let xa = 9, xb = -9; for (let s = 0; s <= 8; s++) { const z = lerp(Dm.z0, Dm.z1, s / 8); xa = Math.min(xa, Dm.x0(z)); xb = Math.max(xb, Dm.x1(z)); }
    /* what it lies on: the height of the support on a fine grid, raised by the cloth's half thickness along the slope */
    const CS = 0.02, MG = 0.5, ox = xa - MG, oz = Dm.z0 - MG, nx = Math.ceil((xb - xa + 2 * MG) / CS) + 1, nz = Math.ceil((Dm.z1 - Dm.z0 + 2 * MG) / CS) + 1;
    const Hr = new Float32Array(nx * nz), Hs = new Float32Array(nx * nz), Ho = new Float32Array(nx * nz), tm = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) Hr[i + j * nx] = opts.support(ox + i * CS, oz + j * CS, 1);
    /* a cloth does not follow a narrow crevice or a thin spike: over every support it is rounded (as in shape(): a parabola of radius RB), so it bridges what is too fine for it */
    const RB = o.round === undefined ? 0.04 : o.round, wd = Math.max(1, Math.round(RB * 1.6 / CS)), iR = 1 / (2 * RB);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let v = Hr[i + j * nx]; for (let d = -wd; d <= wd; d++) { const ii = i + d; if (ii < 0 || ii >= nx || !d) continue; const q = Hr[ii + j * nx] - d * d * CS * CS * iR; if (q > v) v = q; } tm[i + j * nx] = v; }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let v = tm[i + j * nx]; for (let d = -wd; d <= wd; d++) { const jj = j + d; if (jj < 0 || jj >= nz || !d) continue; const q = tm[i + jj * nx] - d * d * CS * CS * iR; if (q > v) v = q; } Hs[i + j * nx] = v; }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const il = Math.max(0, i - 1), ir = Math.min(nx - 1, i + 1), jl = Math.max(0, j - 1), jr = Math.min(nz - 1, j + 1);
      const sx = (Hs[ir + j * nx] - Hs[il + j * nx]) / ((ir - il) * CS), sz = (Hs[i + jr * nx] - Hs[i + jl * nx]) / ((jr - jl) * CS);
      Ho[i + j * nx] = Hs[i + j * nx] + (GAP + TH / 2) * Math.sqrt(1 + sx * sx + sz * sz);
    }
    const floorAt = (x, z) => {
      let fx = (x - ox) / CS, fz = (z - oz) / CS; fx = fx < 0 ? 0 : fx > nx - 1.001 ? nx - 1.001 : fx; fz = fz < 0 ? 0 : fz > nz - 1.001 ? nz - 1.001 : fz;
      const i = fx | 0, j = fz | 0, tu = fx - i, tv = fz - j, a = i + j * nx;
      return (Ho[a] * (1 - tu) + Ho[a + 1] * tu) * (1 - tv) + (Ho[a + nx] * (1 - tu) + Ho[a + nx + 1] * tu) * tv;
    };
    let top0 = -9; for (let a = 0; a < Hs.length; a++) if (Hs[a] > top0) top0 = Hs[a];
    /* the points: the outline's grid, flat, a little above everything (a faint unevenness so that it does not fall as a perfect plane) */
    const X = new Float32Array(N), Y = new Float32Array(N), Zp = new Float32Array(N), PX = new Float32Array(N), PY = new Float32Array(N), PZ = new Float32Array(N), W = new Float32Array(N).fill(1);
    for (let j = 0; j < NV; j++) {
      const z = lerp(Dm.z0, Dm.z1, j / (NV - 1)), x0 = Dm.x0(z), x1 = Dm.x1(z);
      for (let i = 0; i < NU; i++) {
        const a = i + j * NU;
        X[a] = lerp(x0, x1, i / (NU - 1)); Zp[a] = z;
        if (o.init) { X[a] = (xa + xb) / 2 + (X[a] - (xa + xb) / 2) * o.init; Zp[a] = Dm.z0 + (z - Dm.z0) * o.init; }
        /* a cloth's edge is never a ruler's line: its sides and its front edge wander a few centimetres, and its front corners are rounded off */
        const AW = o.wobble === undefined ? 0.026 : o.wobble;
        if (AW) {
          const wx = 1 - smoothstep(0, 5, Math.min(i, NU - 1 - i)), wz = 1 - smoothstep(0, 5, NV - 1 - j), side = i < NU / 2 ? -1 : 1;
          X[a] += side * wx * AW * (0.8 * Math.sin(j * 0.36 + (side > 0 ? 1.1 : 3.7)) + 0.25 * Math.sin(j * 0.8 + (side > 0 ? 0.3 : 2.2)));
          Zp[a] += wz * AW * (0.8 * Math.sin(i * 0.3 + 0.8) + 0.25 * Math.sin(i * 0.75 + 2.6));
          X[a] -= side * wx * wz * AW * 1.3; Zp[a] -= wx * wz * AW * 1.3;   // (the corners are drawn in)
        }
        Y[a] = top0 + (o.drop === undefined ? 0.1 : o.drop) + 0.012 * Math.sin(i * 1.9 + j * 0.7) * Math.sin(j * 1.3 - i * 0.4);
        PX[a] = X[a]; PY[a] = Y[a]; PZ[a] = Zp[a];
      }
    }
    const PIN = !!o.pin; if (PIN) for (let i = 0; i < NU; i++) { W[i] = 0; Y[i] = PY[i] = floorAt(X[i], Zp[i]); }   // (optionally the waist edge is held where it lies)
    /* the threads */
    const ca = [], cb = [], cr = [], ck = [];
    const SLACK = o.slack || 1.04, SI = o.init || 1, link = (a, b, k) => { ca.push(a); cb.push(b); cr.push(Math.hypot(X[a] - X[b], Zp[a] - Zp[b]) * SLACK / SI); ck.push(k); };   // (SLACK: the cloth is a little bigger than the outline it is dropped on, so it has to gather)
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const a = i + j * NU;
      if (i < NU - 1) link(a, a + 1, 1);
      if (j < NV - 1) link(a, a + NU, 1);
      if (i < NU - 1 && j < NV - 1) { link(a, a + NU + 1, K_SHEAR); link(a + 1, a + NU, K_SHEAR); }
      if (i < NU - 2) link(a, a + 2, K_BEND);
      if (j < NV - 2) link(a, a + 2 * NU, K_BEND);
    }
    const nc = ca.length, A = Uint16Array.from(ca), B = Uint16Array.from(cb), R = Float32Array.from(cr), KK = Float32Array.from(ck);
    const g2 = GRAV * DT * DT;
    for (let step = 0; step < STEPS + 12; step++) {
      const damp = step < STEPS ? DAMP : 0.8;   // (the last few steps take the last motion out of it)
      for (let a = 0; a < N; a++) {
        if (W[a] === 0) continue;
        const vx = (X[a] - PX[a]) * damp, vy = (Y[a] - PY[a]) * damp, vz = (Zp[a] - PZ[a]) * damp;
        PX[a] = X[a]; PY[a] = Y[a]; PZ[a] = Zp[a];
        X[a] += vx; Y[a] += vy - g2; Zp[a] += vz;
      }
      for (let it = 0; it < ITER; it++) {
        const fwd = (it & 1) === 0;
        for (let q = 0; q < nc; q++) {
          const c = fwd ? q : nc - 1 - q, a = A[c], b = B[c], wa = W[a], wb = W[b], ws = wa + wb; if (ws === 0) continue;
          const dx = X[b] - X[a], dy = Y[b] - Y[a], dz = Zp[b] - Zp[a], len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
          const f = (len - R[c]) / len * KK[c] * (len < R[c] ? K_PUSH : 1) / ws;
          X[a] += dx * f * wa; Y[a] += dy * f * wa; Zp[a] += dz * f * wa; X[b] -= dx * f * wb; Y[b] -= dy * f * wb; Zp[b] -= dz * f * wb;
        }
        /* what it lies on holds it up, and rubs against it */
        for (let a = 0; a < N; a++) {
          if (W[a] === 0) continue;
          const fl = floorAt(X[a], Zp[a]);
          if (Y[a] < fl) {
            Y[a] = fl; PY[a] = fl;
            PX[a] += (X[a] - PX[a]) * MU; PZ[a] += (Zp[a] - PZ[a]) * MU;
          }
        }
      }
      if (PIN) for (let i = 0; i < NU; i++) Y[i] = Math.max(Y[i], floorAt(X[i], Zp[i]));
    }
    for (let a = 0; a < N; a++) { bx[a] = X[a]; by[a] = Y[a]; bz[a] = Zp[a]; }
    /* the folds: where the cloth falls away steeply (over the rim of her skirt, over the seat's front edge) it gathers in soft pleats that run down the slope, round her waist.
       They stand off the cloth, never into what is under it. */
    const PA = o.pleat === undefined ? 0.036 : o.pleat;
    if (PA > 0) {
      let ax = 0, az = 0, an = 0, ymax = -9; for (let a = 0; a < N; a++) if (by[a] > ymax) ymax = by[a];
      for (let a = 0; a < N; a++) if (by[a] > ymax - 0.03) { ax += bx[a]; az += bz[a]; an++; }
      ax /= an; az /= an;
      const nxs = new Float32Array(N), nys = new Float32Array(N), nzs = new Float32Array(N), add = new Float32Array(N);
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
        const a = i + j * NU, il = i > 0 ? a - 1 : a, ir = i < NU - 1 ? a + 1 : a, jl = j > 0 ? a - NU : a, jr = j < NV - 1 ? a + NU : a;
        const tix = bx[ir] - bx[il], tiy = by[ir] - by[il], tiz = bz[ir] - bz[il], tjx = bx[jr] - bx[jl], tjy = by[jr] - by[jl], tjz = bz[jr] - bz[jl];
        let qx = tjy * tiz - tjz * tiy, qy = tjz * tix - tjx * tiz, qz = tjx * tiy - tjy * tix; const L = Math.hypot(qx, qy, qz) || 1; qx /= L; qy /= L; qz /= L;
        if (qy < 0) { qx = -qx; qy = -qy; qz = -qz; }
        nxs[a] = qx; nys[a] = qy; nzs[a] = qz;
        const sl = Math.hypot(qx, qz) / Math.max(0.2, qy), r = Math.hypot(bx[a] - ax, bz[a] - az), th = Math.atan2(bx[a] - ax, bz[a] - az);
        const edge = smoothstep(0, 3, Math.min(i, NU - 1 - i, j, NV - 1 - j));
        const amp = PA * smoothstep(0.03, 0.3, sl) * smoothstep(0.1, 0.3, r) * (0.55 + 0.45 * Math.sin(th * 3.3 + 1.7 + r * 5)) * (0.45 + 0.55 * edge);
        const ph = 13 * th + 1.1 * Math.sin(th * 2.1 + r * 8.5) + 2.2 * r;
        add[a] = amp * Math.pow(0.5 - 0.5 * Math.cos(ph), 1.4);
      }
      for (let a = 0; a < N; a++) { bx[a] += nxs[a] * add[a]; by[a] += nys[a] * add[a]; bz[a] += nzs[a] * add[a]; }
    }
    baked = true; lastK = -1;
    return { ms: typeof performance !== 'undefined' ? performance.now() - t0 : 0, constraints: nc, grid: [nx, nz] };
  };

  const api = {
    group, NU, NV, TH, bake,
    reset() { still = false; baked = false; lastK = -1; },
    /* k: how far she has sat up (0 asleep … 1 sitting); breath: 0 … 1. Call after Clara's pose has been set for the frame. */
    update(k, breath = 0) {
      if (baked && k >= 1 && lastK >= 1) return;   // (sitting for good: nothing moves any more)
      if (k > 0 || !still) { shape(k); still = k <= 0; }
      const w = baked ? smoothstep(0.78, 1, k) : 0, bre = k > 0 ? 0 : 0.0045 * breath;
      for (let a = 0; a < N; a++) {
        let x = gx[a], y = base[a] + bre * bw[a], z = gz[a];
        if (w > 0) { x += (bx[a] - x) * w; y += (by[a] - y) * w; z += (bz[a] - z) * w; }
        px[a] = x; py[a] = y; pz[a] = z; top[a] = y;
      }
      draw(k); lastK = k;
      api.top = top; api.domain = D; api.px = px; api.py = py; api.pz = pz;
    },
    dispose() { geo.dispose(); mat.dispose(); tex.dispose(); fringe.geometry.dispose(); fringe.material.dispose(); },
  };
  return api;
}
