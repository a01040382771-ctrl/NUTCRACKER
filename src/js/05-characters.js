/* =====================================================================
   05 · CHARACTERS — porcelain dolls, the Nutcracker, the Mouse King, toys
   All built from lathes, tubes and rounded solids, baked per joint.
   ===================================================================== */

/* ---------------- the Prince's cape ----------------
   A crimson cape clasped at the back of his shoulders with gold, lined in ivory satin and edged in gold. It is a grid of points (the outside, the lining a few millimetres behind it,
   and a rim between them), laid out each frame from a few numbers: how far it stands behind his spine at each height (CAPE.Z0: clear of his bodice, sash, belt and tunic by 3 cm or more,
   so nothing of him can come through it), how wide it is and how far behind his spine its side edges stand (CAPE.XE, CAPE.ZE: the sides stay behind the plane his arms move in), and
   how far it is swung back from the top (the swing grows towards the hem, so it trails like a hanging cloth and not like a plank). Pleats run down it and a ripple runs down them.
   The top row never moves: it is the line the cape hangs from, clasped over his shoulders (two gold clasps and a chain across his chest). */
const CAPE = {
  NU: 31, NV: 28, L: 1.06, TOP: 0.545, T: 0.007,
  Z0: [[0.545, 0.108], [0.5, 0.17], [0.47, 0.205], [0.43, 0.238], [0.3, 0.262], [0.1, 0.24], [0.0, 0.238], [-0.1, 0.252], [-0.2, 0.28], [-0.52, 0.34]],   // [height at rest, distance behind the spine of the cape's middle line]
  XE: [[0, 0.2], [0.06, 0.255], [0.16, 0.31], [0.4, 0.345], [0.7, 0.385], [1, 0.44]],                                                                       // [v, half-width]
  ZE: [[0, 0.1], [0.06, 0.11], [0.16, 0.13], [0.5, 0.14], [1, 0.16]],                                                                                       // [v, distance behind the spine of the side edges]
};
function capeTab(T, x) {   // piecewise-linear table lookup; the table's first column is ascending or descending
  const up = T[T.length - 1][0] > T[0][0];
  for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i]; if (up ? x <= b[0] : x >= b[0]) return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); }
  return T[T.length - 1][1];
}
function buildPrinceCape(C) {
  const { NU, NV, L, TOP, T } = CAPE, G = NU * NV;
  /* the boundary of the grid, going round so that a rim quad between two neighbours and the two skins faces outwards: along the top from right to left, down the left side, along the hem from left to right, up the right side */
  const ring = [];
  for (let i = NU - 1; i >= 0; i--) ring.push([i, 0]);
  for (let j = 1; j < NV; j++) ring.push([0, j]);
  for (let i = 1; i < NU; i++) ring.push([i, NV - 1]);
  for (let j = NV - 2; j >= 1; j--) ring.push([NU - 1, j]);
  const B = ring.length, V = 2 * G + 2 * B;
  const pos = new Float32Array(V * 3), nor = new Float32Array(V * 3), uv = new Float32Array(V * 2), idx = [];
  const at = (i, j) => i + j * NU;
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const s = (2 * i) / (NU - 1) - 1, v = j / (NV - 1), a = at(i, j);
    uv[a * 2] = 0.003 + 0.494 * (s + 1) / 2; uv[a * 2 + 1] = 1 - v;                      // outside: the left half of the picture
    uv[(G + a) * 2] = 0.503 + 0.494 * (1 - s) / 2; uv[(G + a) * 2 + 1] = 1 - v;          // lining: the right half (mirrored: it is seen from the other side)
  }
  for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NU - 1; i++) {
    const a = at(i, j), b = a + 1, c = a + NU, d = c + 1;
    idx.push(a, b, c, b, d, c);                                                          // outside
    idx.push(G + a, G + c, G + b, G + b, G + c, G + d);                                  // lining (the other way round)
  }
  for (let k = 0; k < B; k++) {                                                          // rim: outside → lining along the boundary
    const k2 = (k + 1) % B, A0 = 2 * G + k * 2, B0 = A0 + 1, A1 = 2 * G + k2 * 2, B1 = A1 + 1;
    if (k2 === 0) continue;
    idx.push(A0, A1, B1, A0, B1, B0);
    uv[A0 * 2] = uv[B0 * 2] = uv[A1 * 2] = uv[B1 * 2] = 0.9985; uv[A0 * 2 + 1] = uv[B0 * 2 + 1] = uv[A1 * 2 + 1] = uv[B1 * 2 + 1] = 0.9985;
  }
  const geo = new THREE.BufferGeometry();
  const pa = new THREE.BufferAttribute(pos, 3), na = new THREE.BufferAttribute(nor, 3); pa.setUsage(THREE.DynamicDrawUsage); na.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pa); geo.setAttribute('normal', na); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
  const mat = new THREE.MeshStandardMaterial({ map: TEX.princeCape, roughness: 0.58, metalness: 0.04, envMapIntensity: 0.7 });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.castShadow = true; mesh.name = 'prince-cape';

  const X = new Float32Array(G), Y = new Float32Array(G), Z = new Float32Array(G), N3 = new Float32Array(G * 3), DX = new Float32Array(G), DY = new Float32Array(G), DZ = new Float32Array(G);
  const st = { swing: 0.09, sway: 0, t0: 0 };
  /* the parts of him the cape must lie outside of when they move: [ax, ay, az, bx, by, bz, radius] (two arms of two pieces, two legs, in the body's own coordinates); set each frame from the joints */
  const caps = new Float32Array(7 * 8), floor = { e: [0, 1, 0], by: 0.6 };
  /* push every point (the top row stays) out of the capsules, backwards: a cloth over an arm that swings back, or a leg that kicks back, is pushed back by it */
  const pushOut = () => {
    for (let a = 0; a < NU; a++) { DX[a] = 0; DY[a] = 0; DZ[a] = 0; }
    for (let a = NU; a < G; a++) {
      let px = X[a], py = Y[a], pz = Z[a];
      for (let c = 0; c < caps.length; c += 7) {
        const ax = caps[c], ay = caps[c + 1], az = caps[c + 2], abx = caps[c + 3] - ax, aby = caps[c + 4] - ay, abz = caps[c + 5] - az, r = caps[c + 6], l2 = abx * abx + aby * aby + abz * abz;
        let q = l2 > 1e-9 ? ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / l2 : 0; q = q < 0 ? 0 : q > 1 ? 1 : q;
        const dx = px - (ax + abx * q), dy = py - (ay + aby * q), dz = pz - (az + abz * q), d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < r * r) {   // onto the capsule's surface, on its back side: the direction out of the capsule with its backward part always backward
          const bz = -Math.abs(dz) - (d2 < 1e-6 ? 1e-3 : 0), nl = Math.hypot(dx, dy, bz) || 1, cx = ax + abx * q, cy = ay + aby * q, cz = az + abz * q;
          px = cx + (dx / nl) * r; py = cy + (dy / nl) * r; pz = cz + (bz / nl) * r;
        }
      }
      DX[a] = px - X[a]; DY[a] = py - Y[a]; DZ[a] = pz - Z[a];
    }
    for (let a = 0; a < G; a++) { X[a] += DX[a]; Y[a] += DY[a]; Z[a] += DZ[a]; }
  };
  /* smooth the pushes (one pass of a 1-2-1 blur over the grid), so that the cloth swells round an arm instead of being dented by it */
  const relax = () => {
    for (let a = 0; a < G; a++) { DX[a] = X[a]; DY[a] = Y[a]; DZ[a] = Z[a]; }
    for (let j = 1; j < NV - 1; j++) for (let i = 1; i < NU - 1; i++) {
      const a = at(i, j), w = (o) => 0.36 * o[a] + 0.12 * (o[a - 1] + o[a + 1] + o[a - NU] + o[a + NU]) + 0.04 * (o[a - NU - 1] + o[a - NU + 1] + o[a + NU - 1] + o[a + NU + 1]);
      const bx = w(DX), by = w(DY), bz = w(DZ);
      X[a] = bx; Y[a] = by; Z[a] = Math.min(bz, DZ[a] + 0.03);
    }
  };
  /* lay the cape out: swing = how far it is swung back at the hem (radians), sway = how far its hem has swung sideways (m), flutter = height of the ripple (m) */
  const shape = (swing, sway, flutter, t, flare) => {
    let y = TOP, off = 0, bPrev = 0;
    for (let j = 0; j < NV; j++) {
      const v = j / (NV - 1), beta = swing * Math.pow(v, 1.15);
      if (j > 0) { const dl = L / (NV - 1), bm = (beta + bPrev) / 2; y -= dl * Math.cos(bm); off += dl * Math.sin(bm); }
      bPrev = beta;
      const yRest = TOP - L * v, tun = (flare - 1) * 0.24 * smoothstep(0.12, -0.04, yRest), dc = capeTab(CAPE.Z0, yRest) + off + tun, xe = capeTab(CAPE.XE, v), de = capeTab(CAPE.ZE, v) + off * 0.85;   // (the tunic's skirt flares out when he turns or leaps: the cape stands off it by as much)
      const sb = Math.sin(beta), cb = Math.cos(beta), droop = Math.max(0, 1 - v / 0.16);
      for (let i = 0; i < NU; i++) {
        const s = (2 * i) / (NU - 1) - 1, a = at(i, j), x = xe * s;
        const dist = dc + (de - dc) * s * s;                                              // distance behind the spine: the middle line at the back, the sides curving forward
        const kp = 5.2 * (1.35 - 0.35 * v), pleat = (0.004 + 0.032 * Math.pow(v, 1.15)) * Math.sin(kp * Math.PI * s + 0.6) * (1 - 0.25 * s * s);
        const ripple = flutter * Math.pow(v, 1.2) * Math.sin(3.4 * Math.PI * s + t * 5.3 - 7 * v);
        const out = pleat + ripple;                                                       // along the cape's outward normal (back and a little up)
        X[a] = x + sway * Math.pow(v, 1.5) * (1 - 0.5 * Math.abs(s));
        Y[a] = y + out * sb - droop * Math.max(0, Math.abs(x) - 0.06) * 0.2 - (j === NV - 1 ? 0.012 * Math.sin(s * Math.PI * 6) : 0);
        Z[a] = -(dist * cb + out * cb) - 0 ;
      }
    }
    pushOut(); relax(); pushOut(); relax(); pushOut();   // (pushed, smoothed, pushed again: a rounded swelling over a limb, never less than the clearance)
    /* the floor: no point of the cape is lower than his feet (his body's y axis, in the body's coordinates, is tilted when he leans) */
    { const e = floor.e, fy = 0.014 - floor.by;   // the lowest the cape may be, in the body's coordinates measured from his feet
      for (let a = NU; a < G; a++) { const yr = e[0] * X[a] + e[1] * Y[a] + e[2] * Z[a]; if (yr < fy) Y[a] += (fy - yr) / Math.max(0.3, e[1]); } }
    /* normals from the grid (the outside faces away from his back) */
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const a = at(i, j), i0 = Math.max(0, i - 1), i1 = Math.min(NU - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(NV - 1, j + 1);
      const ux = X[at(i1, j)] - X[at(i0, j)], uy = Y[at(i1, j)] - Y[at(i0, j)], uz = Z[at(i1, j)] - Z[at(i0, j)];
      const vx = X[at(i, j1)] - X[at(i, j0)], vy = Y[at(i, j1)] - Y[at(i, j0)], vz = Z[at(i, j1)] - Z[at(i, j0)];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; N3[a * 3] = nx / l; N3[a * 3 + 1] = ny / l; N3[a * 3 + 2] = nz / l;
    }
    /* the two skins and the rim */
    for (let a = 0; a < G; a++) {
      const nx = N3[a * 3], ny = N3[a * 3 + 1], nz = N3[a * 3 + 2], m = a * 3, m2 = (G + a) * 3;
      pos[m] = X[a]; pos[m + 1] = Y[a]; pos[m + 2] = Z[a]; nor[m] = nx; nor[m + 1] = ny; nor[m + 2] = nz;
      pos[m2] = X[a] - nx * T; pos[m2 + 1] = Y[a] - ny * T; pos[m2 + 2] = Z[a] - nz * T; nor[m2] = -nx; nor[m2 + 1] = -ny; nor[m2 + 2] = -nz;
    }
    for (let k = 0; k < B; k++) {
      const a = at(ring[k][0], ring[k][1]), A0 = (2 * G + k * 2) * 3, B0 = A0 + 3;
      for (let q = 0; q < 3; q++) { pos[A0 + q] = pos[a * 3 + q]; nor[A0 + q] = nor[a * 3 + q]; pos[B0 + q] = pos[(G + a) * 3 + q]; nor[B0 + q] = nor[(G + a) * 3 + q]; }
    }
    pa.needsUpdate = true; na.needsUpdate = true;
  };
  shape(st.swing, 0, 0.003, 0, 1);
  geo.computeBoundingSphere();

  /* the clasps at the corners of its top edge, and a chain over his shoulders and across his chest, with a small medallion: the gold the cape hangs from */
  const gb = new Batch(MAT.gold), gold = '#e4b95f', goldL = '#f6dc92', ruby = '#c0304a';
  for (const sx of [-1, 1]) {
    gb.add(GEO.cyl(14), gold, TRS(sx * 0.2, 0.512, -0.108, Math.PI / 2 - 0.45, sx * 0.35, 0, 0.03, 0.012, 0.03));
    gb.add(GEO.torus(0.03, 0.005, 5, 16), goldL, TRS(sx * 0.2, 0.512, -0.115, 0.2, sx * 0.35, 0));
    gb.add(GEO.sph(8, 6), ruby, TRS(sx * 0.2, 0.512, -0.118, 0, 0, 0, 0.012));
    const pts = [[sx * 0.2, 0.516, -0.092], [sx * 0.2, 0.534, -0.04], [sx * 0.168, 0.54, 0.03], [sx * 0.118, 0.522, 0.1], [sx * 0.07, 0.49, 0.152], [sx * 0.03, 0.455, 0.19]];
    gb.add(taperTube(pts, () => 1, 20, 5, 0.0058), gold);
  }
  { const pts = [[-0.03, 0.455, 0.19], [0, 0.44, 0.205], [0.03, 0.455, 0.19]]; gb.add(taperTube(pts, () => 1, 6, 5, 0.0058), gold); }
  gb.add(GEO.cyl(16), gold, TRS(0, 0.43, 0.208, Math.PI / 2 - 0.12, 0, 0, 0.026, 0.009, 0.026));
  gb.add(starGeo(0.02, 0.009, 0.006, 0.003), goldL, TRS(0, 0.43, 0.219, -0.12, 0, 0));
  const goldMesh = gb.build({ name: 'prince-cape-gold' });

  /* each frame: W walking (0…1), A in the air (0…1), lean (the body's forward lean), twist, roll, t the time, dt the step */
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _e = new THREE.Euler();
  const setCaps = (f) => {
    const d = f.d; if (!d) return;
    let c = 0;
    const put = (ax, ay, az, bx, by, bz, r) => { caps[c++] = ax; caps[c++] = ay; caps[c++] = az; caps[c++] = bx; caps[c++] = by; caps[c++] = bz; caps[c++] = r; };
    for (const arm of [d.armL, d.armR]) {   // the sleeve (shoulder → elbow) and the forearm (elbow → hand), a little fatter than they are
      const S = arm.sh.position; _q.copy(arm.sh.quaternion); _v.set(0, -0.2, 0).applyQuaternion(_q); const ex = S.x + _v.x, ey = S.y + _v.y, ez = S.z + _v.z;
      _q2.copy(_q).multiply(arm.el.quaternion); _v.set(0, -0.2, 0).applyQuaternion(_q2);
      put(S.x, S.y, S.z, ex, ey, ez, 0.075); put(ex, ey, ez, ex + _v.x, ey + _v.y, ez + _v.z, 0.062);
    }
    for (const leg of [d.legL, d.legR]) {   // the leg down to the top of the boot, and the boot (its sole is 0.55 below the hip, and the foot reaches 9 cm forward and back of the leg)
      const H = leg.position; _v.set(0, -0.44, 0).applyQuaternion(leg.quaternion); const kx = H.x + _v.x, ky = H.y + _v.y, kz = H.z + _v.z;
      _v.set(0, -0.58, 0).applyQuaternion(leg.quaternion); put(H.x, H.y, H.z, kx, ky, kz, 0.072); put(kx, ky, kz, H.x + _v.x, H.y + _v.y, H.z + _v.z, 0.098);
    }
  };
  const update = (f) => {
    const dt = clamp(f.dt || 0.016, 0.001, 0.1), k = 1 - Math.exp(-7 * dt);
    setCaps(f);
    _e.set(f.lean || 0, f.twist || 0, f.roll || 0, 'XYZ'); _m.makeRotationFromEuler(_e); floor.e = [_m.elements[1], _m.elements[5], _m.elements[9]]; floor.by = f.by === undefined ? 0.6 : f.by;
    /* a leg kicked far back (a leap, an arabesque) throws the cape back with it: the cape streams out behind and does not have to be dented by the leg */
    const back = f.d ? Math.max(0, f.d.legL.rotation.x, f.d.legR.rotation.x) : 0;
    const swingT = Math.max(0.02, 0.07 + 0.2 * (f.W || 0) + 0.28 * (f.A || 0) + 0.5 * Math.max(0, back - 0.5) + 0.025 * Math.sin(f.t * 1.7) - 0.5 * (f.lean || 0));
    const swayT = -(f.twist || 0) * 0.12 - (f.roll || 0) * 0.5 + 0.012 * Math.sin(f.t * 1.3 + 0.6) + 0.035 * (f.s || 0) * (f.W || 0);
    st.swing += (swingT - st.swing) * k; st.sway += (swayT - st.sway) * k;
    shape(st.swing, st.sway, 0.003 + 0.012 * (f.W || 0) + 0.022 * (f.A || 0), f.t, f.flare || 1);
  };
  return { mesh, gold: goldMesh, update, state: st };
}

/* the prince's tunic torso (a lathe profile) and the order sash worn over it.
   The sash used to be a torus ring tilted across the chest: only its middle poked out of the cloth, so it looked like a floating blue banana. Now it is a band of satin laid on the
   tunic's own surface (the profile is read back through the same spline the lathe uses): from under his right epaulette diagonally across the chest to a rosette with two tails at his
   left hip, then up behind to the shoulder again; it has a gold piping along both edges. */
const PRINCE_TORSO = [[0.0, 0.08], [0.165, 0.08], [0.17, 0.2], [0.19, 0.34], [0.2, 0.43], [0.16, 0.49], [0.07, 0.53], [0.0, 0.535]];
/* the radius of a lathe body at height y, read back through the same spline the lathe itself uses (its surface is a straight line between those samples) */
function lathR(pts, smooth = 16) {
  const prof = new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(smooth);
  return (y) => {
    for (let i = 1; i < prof.length; i++) { const a = prof[i - 1], b = prof[i]; if (a.y !== b.y && (y - a.y) * (y - b.y) <= 0) return lerp(a.x, b.x, (y - a.y) / (b.y - a.y)); }
    return prof[prof.length - 1].x;
  };
}
function princeSash(bd, col, trim) {
  const rAt = lathR(PRINCE_TORSO);   // the tunic's radius at height y
  const NS = 96, ym = 0.335, am = 0.15, ph = -1.2, hv = 0.027;
  const VS = [-1, -0.93, -0.8, -0.6, -0.3, 0, 0.3, 0.6, 0.8, 0.93, 1], NW = VS.length;
  const cGold = new THREE.Color(trim), cSash = new THREE.Color(col), cols = [], pos = [], uv = [], idx = [];
  for (let i = 0; i < NS; i++) {
    const f = (i / NS) * TAU - Math.PI, yc = ym + am * Math.cos(f - ph);   // f = 0 is straight ahead (+z), growing towards his left (+x)
    for (let j = 0; j < NW; j++) {
      const v = VS[j], y = yc + v * hv, r = rAt(y) + 0.0035 + 0.0045 * (1 - v * v);   // a flat, slightly rounded section lying on the cloth
      pos.push(Math.sin(f) * r, y, Math.cos(f) * r); uv.push(i / NS, (v + 1) / 2);
      cols.push(Math.abs(v) > 0.9 ? cGold : cSash);
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NW - 1; j++) {
    const a = i * NW + j, b = ((i + 1) % NS) * NW + j, c = ((i + 1) % NS) * NW + j + 1, d = i * NW + j + 1;
    idx.push(a, b, d, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  bd.add(g, (x, y, z, i) => cols[i]);
  // the rosette on his left hip, with its two tails hanging over the belt
  const fr = 1.25, yr = ym + am * Math.cos(fr - ph), rr = rAt(yr) + 0.012;
  bd.push(TRS(Math.sin(fr) * rr, yr, Math.cos(fr) * rr, 0, fr, 0));
  for (const s of [-1, 1]) {
    bd.add(GEO.torus(0.05, 0.017, 8, 18), col, TRS(s * 0.052, 0, 0.004, 0, 0, s * 0.35, 1, 0.78, 0.6));
    bd.add(GEO.box(), col, TRS(s * 0.032, -0.088, 0, -0.16, 0, s * 0.12, 0.036, 0.17, 0.011));
    bd.add(GEO.box(), trim, TRS(s * 0.032 + s * 0.004, -0.168, 0.003, -0.16, 0, s * 0.12, 0.038, 0.008, 0.013));   // a gold tip on each tail
  }
  bd.add(GEO.sph(10, 8), col, TRS(0, 0, 0.012, 0, 0, 0, 0.03));
  bd.add(GEO.sph(10, 8), trim, TRS(0, 0, 0.034, 0, 0, 0, 0.018, 0.018, 0.012));
  bd.pop();
}

/* the prince's cut-off nape: a piece of hair that hugs the back of his head under the cap and ends in an arch (high behind the ears, low at the middle of the neck).
   Below the cap's back edge he had bare skin; a lathe ring left a hard vertical seam, so this follows the head's own ellipsoid, offset outwards, and blends in at the sides. */
function princeNapeGeo() {
  const HA = 0.255, HB = 0.255 * 1.04, HC = 0.255 * 0.97;   // the head's radii (x, y, z); the origin is its centre
  const NU = 30, NV = 10, TM = 1.8, PT = 1.5, PS = 1.9, PB = 2.5;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NU; i++) {
    const th = (i / NU * 2 - 1) * TM, w = Math.abs(th) / TM;               // th = 0 is exactly behind
    const pb = lerp(PS, PB, 1 - smoothstep(0.3, 1, w));                    // the hairline: a rounded U, level across the middle and rising towards the ears
    const top = 0.012 + 0.018 * Math.pow(1 - w, 1.3);                      // thick where the cap above is thick (behind), thin at the sides
    for (let j = 0; j <= NV; j++) {
      const v = j / NV, ps = lerp(PT, pb, v), sp = Math.sin(ps);
      const hx = -sp * Math.sin(th) * HA, hy = Math.cos(ps) * HB, hz = -sp * Math.cos(th) * HC;
      let nx = hx / (HA * HA), ny = hy / (HB * HB), nz = hz / (HC * HC); const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const off = 0.004 + (top - 0.004) * Math.pow(1 - v, 1.6);
      pos.push(hx + nx * off, hy + ny * off, hz + nz * off); uv.push(i / NU, v);
    }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = i * (NV + 1) + j, b = (i + 1) * (NV + 1) + j, c = (i + 1) * (NV + 1) + j + 1, d = i * (NV + 1) + j + 1;
    idx.push(a, b, d, b, c, d);
  }
  // outward-facing triangles: the winding follows from which way th and ps run, so check it on one quad and flip if it came out the other way
  const mid = Math.floor(NU / 2) * (NV + 1) + 3, nb = mid + (NV + 1), nd = mid + 1;
  const e1 = [pos[nb * 3] - pos[mid * 3], pos[nb * 3 + 1] - pos[mid * 3 + 1], pos[nb * 3 + 2] - pos[mid * 3 + 2]], e2 = [pos[nd * 3] - pos[mid * 3], pos[nd * 3 + 1] - pos[mid * 3 + 1], pos[nd * 3 + 2] - pos[mid * 3 + 2]];
  const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  if (cr[0] * pos[mid * 3] + cr[1] * pos[mid * 3 + 1] + cr[2] * pos[mid * 3 + 2] < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/* ---------------- shared doll rig (Clara · Sugar Plum Fairy · Prince) ---------------- */
/* opts.lod: a lighter build for crowds (the corps de ballet); without it every count below is exactly the original */
function buildDoll(kind, opts = {}) {
  const D = opts.lod ? 0.5 : 1, q = (n, m = 3) => (D === 1 ? n : Math.max(m, Math.round(n * D)));
  const C = {
    clara: { dress: '#f2bccb', dress2: '#f8d8df', trim: '#fdf6ea', sash: '#8a2140', hair: '#6c3a21', hair2: '#8f5634', legs: '#fbf6f1', shoe: '#efb0c0', hip: 0.5, legLen: 0.31, face: TEX.faceClara },
    fairy: { dress: '#f3b3c7', dress2: '#fde0e8', trim: '#fff8fb', sash: '#e2bb69', hair: '#d9a75c', hair2: '#f1cf8c', legs: '#f6d8de', shoe: '#f1b6c6', hip: 0.6, legLen: 0.41, face: TEX.faceFairy },
    prince: { dress: '#f7efe1', dress2: '#e7d7bb', trim: '#d9b05c', sash: '#a9c8ea', hair: '#9a6235', hair2: '#c08a52', legs: '#f7f1e8', shoe: '#7d1d36', hip: 0.6, legLen: 0.4, face: TEX.facePrince },
    snowfairy: { dress: '#bcd8f4', dress2: '#e8f2fd', trim: '#ffffff', sash: '#8db5e6', hair: '#cdd9ee', hair2: '#f1f6fd', legs: '#e8f0fa', shoe: '#b6cde9', hip: 0.6, legLen: 0.41, face: TEX.faceFairy, bodice: '#9cc0ea', accent: '#a9cdf2', gem: '#ffffff', metal: '#dbe6f5', metal2: '#f1f7ff', crown: '#8fd2ff' },
    /* the snowflakes of the corps de ballet: white tutus with silver and ice-blue, a softer cousin of the snow fairy */
    snowflake: { dress: '#ffffff', dress2: '#eef5ff', trim: '#ffffff', sash: '#c3d8f2', hair: '#e2dccf', hair2: '#f6f2ea', legs: '#f2f5fb', shoe: '#d9e5f5', hip: 0.6, legLen: 0.41, face: TEX.faceFairy, bodice: '#e4eefa', accent: '#b9d4f1', gem: '#ffffff', metal: '#e3ebf6', metal2: '#ffffff', crown: '#cfe8ff' },
    /* the Sugar Plum Fairy of the dream gala (chapter V): a lilac and plum tutu with a golden crown, wings and a star wand */
    sugar: { dress: '#e8a0d8', dress2: '#fbe0f4', trim: '#fff6fb', sash: '#c0408f', hair: '#9a62c4', hair2: '#c79cea', legs: '#f8e3ef', shoe: '#e8a0d8', hip: 0.6, legLen: 0.41, face: TEX.faceFairy, bodice: '#8f2c82', accent: '#ff7cc9', gem: '#fff3fb', metal: '#f4d27a', metal2: '#fff1c2', crown: '#ffd870' },
    /* the three dancers of the Kingdom of Sweets (chapter IV): the fairy rig without wings or wand, each with her own costume and props */
    choco: { dancer: 'choco', dress: '#9a2236', dress2: '#c9374e', trim: '#2a1216', sash: '#e2b85e', hair: '#3a2118', hair2: '#5b3726', legs: '#f2d8d2', shoe: '#2a1418', hip: 0.6, legLen: 0.41, face: TEX.faceFairy, bodice: '#5e1626', accent: '#e8475e', gem: '#f3cf7a', metal: '#e2b85e', metal2: '#f6dd96' },
    coffee: { dancer: 'coffee', dress: '#5b2f72', dress2: '#2f8790', trim: '#f2d48a', sash: '#e9c46e', hair: '#221726', hair2: '#3d2c44', legs: '#ecd6dc', shoe: '#e9c46e', hip: 0.6, legLen: 0.41, face: TEX.faceFairy, bodice: '#3e2054', accent: '#53b9b4', gem: '#f2d48a', metal: '#e9c46e', metal2: '#fff0c2' },
    tea: { dancer: 'tea', dress: '#3a957a', dress2: '#f6edd8', trim: '#d13a4c', sash: '#e0b25c', hair: '#1f1a20', hair2: '#3a3138', legs: '#f4e2e2', shoe: '#d13a4c', hip: 0.6, legLen: 0.41, face: TEX.faceFairy, bodice: '#2f7d68', accent: '#e8566e', gem: '#ffe08a', metal: '#e0b25c', metal2: '#ffe9a8' },
  }[kind];
  const isClara = kind === 'clara', isFairy = kind === 'fairy' || kind === 'snowfairy' || kind === 'snowflake' || kind === 'sugar' || !!C.dancer, isPrince = kind === 'prince';
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = C.hip; root.add(body);
  const skin = PAL.skin;
  const shade = (base, amt) => { const c = new THREE.Color(base); return (x, y, z) => { const a = Math.atan2(x, z); const k = 1 - amt + amt * (0.5 + 0.5 * Math.sin(a * 14)); return c.clone().multiplyScalar(k); }; };

  /* --- skirt / tutu / tunic hem (separate so it can flare) --- */
  const sk = new Batch(MAT.satin);
  if (isClara) {
    const g = lathe([[0.0, 0.27], [0.118, 0.27], [0.13, 0.23], [0.17, 0.13], [0.24, 0.02], [0.32, -0.09], [0.37, -0.165], [0.385, -0.19]], 40, 24);
    deform(g, (v) => { const a = Math.atan2(v.x, v.z), w = smoothstep(0.22, -0.18, v.y); const k = 1 + 0.04 * w * Math.sin(a * 14); v.x *= k; v.z *= k; });
    sk.add(g, shade(C.dress, 0.12));
    const pet = lathe([[0.3, -0.08], [0.36, -0.2], [0.355, -0.225], [0.2, -0.2], [0.0, -0.18]], 40, 12);
    deform(pet, (v) => { const a = Math.atan2(v.x, v.z); if (v.y < -0.19) v.y += 0.012 * Math.sin(a * 30); });
    sk.add(pet, C.trim);
    const hem = new THREE.TorusGeometry(0.382, 0.02, 6, 64);
    hem.rotateX(Math.PI / 2);
    deform(hem, (v) => { const a = Math.atan2(v.x, v.z); v.y += 0.012 * Math.sin(a * 28); });
    sk.add(hem, C.trim, TRS(0, -0.19, 0));
    // embroidered gold dots near the hem
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; sk.add(GEO.sph(6, 4), '#e8c070', TRS(Math.sin(a) * 0.335, -0.115, Math.cos(a) * 0.335, 0, 0, 0, 0.014)); }
  } else if (C.dancer === 'coffee') {
    // a long, flowing skirt in two silks: plum over teal, with a gold hem
    const g = lathe([[0.0, 0.2], [0.13, 0.2], [0.16, 0.1], [0.24, -0.08], [0.32, -0.28], [0.38, -0.44], [0.395, -0.47]], 40, 22);
    deform(g, (v) => { const a = Math.atan2(v.x, v.z), w = smoothstep(0.1, -0.4, v.y); const k = 1 + 0.07 * w * Math.sin(a * 9); v.x *= k; v.z *= k; });
    sk.add(g, (x, y, z) => new THREE.Color(C.dress).lerp(new THREE.Color(C.dress2), 0.5 + 0.5 * Math.sin(Math.atan2(x, z) * 9)).lerp(new THREE.Color(C.dress), smoothstep(-0.1, 0.18, y)));
    const hem = new THREE.TorusGeometry(0.39, 0.016, 6, 60); hem.rotateX(Math.PI / 2);
    deform(hem, (v) => { const a = Math.atan2(v.x, v.z); const k = 1 + 0.07 * Math.sin(a * 9); v.x *= k; v.z *= k; });
    sk.add(hem, C.trim, TRS(0, -0.465, 0));
    const belt = new THREE.TorusGeometry(0.15, 0.022, 6, 32); belt.rotateX(Math.PI / 2);
    sk.add(belt, C.trim, TRS(0, 0.18, 0));
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; sk.add(GEO.sph(6, 4), C.metal2, TRS(Math.sin(a) * 0.165, 0.135, Math.cos(a) * 0.165, 0, 0, 0, 0.018)); }
  } else if (isFairy) {
    for (let L = 0; L < 3; L++) {
      const R = 0.52 - L * 0.06, y0 = 0.07 + L * 0.035;
      const g = lathe([[0.1, y0 + 0.05], [0.16, y0 + 0.035], [R * 0.7, y0 + 0.02], [R, y0 - 0.005], [R * 0.98, y0 - 0.03], [R * 0.7, y0 - 0.035], [0.1, y0 - 0.02]], q(48), q(18, 6));
      deform(g, (v) => { const a = Math.atan2(v.x, v.z), r = Math.hypot(v.x, v.z), w = smoothstep(0.15, R, r); v.y += w * 0.022 * Math.sin(a * 22 + L * 2); const k = 1 + w * 0.03 * Math.sin(a * 31 + L); v.x *= k; v.z *= k; });
      sk.add(g, (x, y, z) => { const r = Math.hypot(x, z); return new THREE.Color(L === 2 ? C.dress : C.dress2).lerp(new THREE.Color(C.trim), smoothstep(0.3, 0.55, r) * 0.6); });
    }
    const nGem = opts.lod ? 8 : 26;
    for (let i = 0; i < nGem; i++) { const a = (i / nGem) * TAU, r = rnd(0.22, 0.44); sk.add(GEO.sph(6, 4), i % 3 ? (C.gem || '#f6d68a') : '#ffffff', TRS(Math.sin(a) * r, 0.17, Math.cos(a) * r, 0, 0, 0, 0.012)); }
  } else {
    const g = lathe([[0.0, 0.08], [0.165, 0.08], [0.18, 0.0], [0.205, -0.1], [0.215, -0.135], [0.0, -0.12]], 36, 12);
    deform(g, (v) => { const a = Math.atan2(v.x, v.z); if (v.y < 0.02) { const k = 1 + 0.03 * Math.sin(a * 10); v.x *= k; v.z *= k; } });
    sk.add(g, shade(C.dress, 0.08));
    const band = new THREE.TorusGeometry(0.21, 0.014, 6, 40); band.rotateX(Math.PI / 2);
    sk.add(band, C.trim, TRS(0, -0.128, 0));
  }
  const skirt = sk.build();
  body.add(skirt);

  /* --- bodice / torso --- */
  const bd = new Batch(MAT.satin);
  if (isClara) {
    bd.add(lathe([[0.0, 0.25], [0.12, 0.25], [0.135, 0.32], [0.152, 0.4], [0.142, 0.46], [0.11, 0.5], [0.06, 0.53], [0.0, 0.535]], 28, 16), shade(C.dress, 0.05));
    const sash = new THREE.TorusGeometry(0.124, 0.03, 8, 32); sash.rotateX(Math.PI / 2);
    bd.add(sash, C.sash, TRS(0, 0.262, 0, 0, 0, 0, 1, 0.75, 1));
    for (const s of [-1, 1]) bd.add(GEO.torus(0.06, 0.022, 8, 18), C.sash, TRS(s * 0.06, 0.275, -0.135, 0.15, 0, s * 0.45, 1, 0.68, 0.5));
    bd.add(GEO.sph(10, 8), C.sash, TRS(0, 0.27, -0.13, 0, 0, 0, 0.032));
    for (const s of [-1, 1]) bd.add(GEO.box(), C.sash, TRS(s * 0.04, 0.17, -0.14, 0.15, 0, s * 0.25, 0.04, 0.18, 0.012));
    const collar = new THREE.TorusGeometry(0.078, 0.026, 8, 30); collar.rotateX(Math.PI / 2);
    deform(collar, (v) => { const a = Math.atan2(v.x, v.z); v.y += 0.008 * Math.sin(a * 16); });
    bd.add(collar, C.trim, TRS(0, 0.515, 0));
    for (let i = 0; i < 3; i++) bd.add(GEO.sph(8, 6), '#e3b565', TRS(0, 0.31 + i * 0.055, 0.145 - i * 0.002, 0, 0, 0, 0.013));
  } else if (isFairy) {
    bd.add(lathe([[0.0, 0.2], [0.11, 0.2], [0.118, 0.28], [0.135, 0.36], [0.14, 0.42], [0.125, 0.455], [0.0, 0.46]], q(28), q(14, 6)), shade(C.bodice || '#e58ba6', 0.06));
    const tr = new THREE.TorusGeometry(0.128, 0.012, 6, 30); tr.rotateX(Math.PI / 2);
    bd.add(tr, C.sash, TRS(0, 0.452, 0, 0, 0, 0, 1, 1, 1.04));
    for (let i = 0; i < 4; i++) bd.add(GEO.sph(8, 6), i % 2 ? '#ffffff' : (C.gem || '#f5cf7c'), TRS(0, 0.25 + i * 0.05, 0.12 + i * 0.006, 0, 0, 0, 0.014));
    bd.add(GEO.cyl(14), skin, TRS(0, 0.49, 0, 0, 0, 0, 0.046, 0.08, 0.046));
    bd.add(GEO.sph(14, 10), skin, TRS(0, 0.452, 0, 0, 0, 0, 0.13, 0.04, 0.1));
    const neck = new THREE.TorusGeometry(0.05, 0.007, 6, 24); neck.rotateX(Math.PI / 2.2);
    bd.add(neck, C.metal || '#e8c070', TRS(0, 0.5, 0.012));
    bd.add(GEO.sph(8, 6), C.accent || '#f19bb3', TRS(0, 0.475, 0.055, 0, 0, 0, 0.014));
  } else {
    bd.add(lathe(PRINCE_TORSO, 28, 16), shade(C.dress, 0.04));
    const belt = new THREE.TorusGeometry(0.168, 0.02, 6, 32); belt.rotateX(Math.PI / 2);
    bd.add(belt, C.trim, TRS(0, 0.1, 0));
    princeSash(bd, C.sash, C.trim);
    for (let i = 0; i < 3; i++) { bd.add(GEO.box(), C.trim, TRS(0, 0.22 + i * 0.055, 0.178 + i * 0.006, 0, 0, 0, 0.12 - i * 0.012, 0.012, 0.012)); bd.add(GEO.sph(6, 4), C.trim, TRS(0, 0.22 + i * 0.055, 0.186 + i * 0.006, 0, 0, 0, 0.014)); }
    for (const s of [-1, 1]) { bd.add(GEO.cyl(16), C.trim, TRS(s * 0.17, 0.48, 0, 0, 0, s * 0.35, 0.075, 0.03, 0.075)); }
    bd.add(GEO.cyl(16), C.dress, TRS(0, 0.545, 0, 0, 0, 0, 0.07, 0.05, 0.07));
    bd.add(GEO.torus(0.07, 0.012, 6, 20), C.trim, TRS(0, 0.57, 0, Math.PI / 2, 0, 0));
  }
  if (!isFairy) bd.add(GEO.cyl(14), skin, TRS(0, 0.56, 0, 0, 0, 0, 0.042, 0.1, 0.042));
  const torso = bd.build();
  body.add(torso);

  /* --- cape for the prince --- */
  let cape = null, capeFx = null;
  if (isPrince) {
    const cp = buildPrinceCape(C);
    cape = cp.mesh; capeFx = cp.update;
    body.add(cape, cp.gold);
  }

  /* --- head --- */
  const head = new THREE.Group(); head.position.y = isFairy ? 0.52 : 0.585; body.add(head);
  const hg = new THREE.SphereGeometry(0.255, q(36), q(28));
  planarFaceUV(hg, 0.255, 0.255, 0, 0.47);
  const faceMat = new THREE.MeshStandardMaterial({ map: C.face.smile, roughness: 0.34, metalness: 0 });
  const headMesh = new THREE.Mesh(hg, faceMat);
  headMesh.position.y = 0.23; headMesh.scale.set(1, 1.04, 0.97); headMesh.castShadow = true;
  head.add(headMesh);
  const hb = new Batch(MAT.satin);
  hb.push(TRS(0, 0.23, 0));
  const hairCol = (x, y, z) => new THREE.Color(C.hair).lerp(new THREE.Color(C.hair2), 0.5 + 0.5 * Math.sin(Math.atan2(x, z) * 9 + y * 20));
  if (isClara) {
    hb.add(new THREE.SphereGeometry(0.272, 30, 18, 0, TAU, 0, 1.78), hairCol, TRS(0, 0.004, -0.012, -0.5, 0, 0));
    const back = lathe([[0.262, 0.05], [0.268, -0.06], [0.25, -0.18], [0.215, -0.29], [0.18, -0.35], [0.15, -0.37], [0.13, -0.34]], 22, 16, Math.PI / 2, Math.PI);
    hb.add(back, hairCol, TRS(0, 0, -0.012));
    for (const s of [-1, 1]) {
      for (const [ox, oz, len] of [[0.205, -0.02, 0.32], [0.165, -0.12, 0.3]]) {
        const pts = [];
        for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * TAU * 2.6; pts.push(new THREE.Vector3(s * ox + Math.cos(a) * 0.032, -0.06 - t * len, oz + Math.sin(a) * 0.032)); }
        hb.add(tubeGeo(pts, 0.027 - 0.008 * 0, 60, 7), hairCol);
      }
    }
    // side-swept fringe: one soft sweep and a small curl
    hb.add(GEO.sph(18, 12), hairCol, TRS(-0.035, 0.155, 0.19, -0.42, 0.08, -0.38, 0.165, 0.052, 0.07));
    hb.add(GEO.sph(14, 10), hairCol, TRS(0.135, 0.135, 0.175, -0.3, 0.55, 0.55, 0.085, 0.045, 0.05));
    hb.add(GEO.sph(12, 8), hairCol, TRS(-0.17, 0.11, 0.15, -0.2, -0.6, -0.2, 0.07, 0.05, 0.05));
    /* the big satin bow, high on the back of her head and a little to her left. It lies on the round of her hair (the cap above: radius 0.272
       round (0, 0.004, -0.012)): a knot, two puffed loops of ribbon and two tails with notched ends lying on the hair, so from behind it is a whole
       bow and nothing of it is sunk in her hair or floats off it. Each piece is made flat (x across the bow, y up it, z the height above the hair)
       and then wrapped round the cap. */
    {
      const R0 = 0.272, CC = new THREE.Vector3(0, 0.004, -0.012);
      const EL = 0.9, AZ = 0.45, ROLL = -0.1;   // the knot: how high up the back of her head (rad), how far round to her left (rad); the tilt of the bow
      const d0 = new THREE.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), -Math.cos(AZ) * Math.cos(EL));
      const up = new THREE.Vector3(-Math.sin(EL) * Math.sin(AZ), Math.cos(EL), Math.sin(EL) * Math.cos(AZ));
      const ac = new THREE.Vector3().crossVectors(up, d0), cr = Math.cos(ROLL), sr = Math.sin(ROLL);
      const ex = ac.clone().multiplyScalar(cr).addScaledVector(up, sr), ey = up.clone().multiplyScalar(cr).addScaledVector(ac, -sr);
      const wrap = (v) => {   // flat → on the cap: (x, y) is the distance along the hair from the knot, z the height above it
        const r = Math.hypot(v.x, v.y), a = r / R0, k = r > 1e-9 ? Math.sin(a) / r : 0, x = v.x * k, y = v.y * k, h = v.z;
        return v.copy(d0).multiplyScalar(Math.cos(a)).addScaledVector(ex, x).addScaledVector(ey, y).multiplyScalar(R0 + h).add(CC);
      };
      /* a ribbon swept along at(t, e) → { c centre, T along, W across, w width, th thickness } (flat frame); n rows, a flat section with rounded edges;
         notch: the middle of the far end is that share of the length short of its edges (a swallowtail cut) */
      const ribbon = (n, closed, at, notch = 0) => {
        const NF = 12, rows = closed ? n : n + 1, P = [], idx = [], K = new THREE.Vector3(), v = new THREE.Vector3();
        for (let i = 0; i < rows; i++) for (let j = 0; j < NF; j++) {
          const f = (j / NF) * TAU, ca = Math.cos(f), sb = Math.sin(f), pa = Math.sign(ca) * Math.abs(ca) ** 0.45, pb = Math.sign(sb) * Math.abs(sb) ** 0.45;
          const e = i / n, F = at(e * (1 - notch * (1 - Math.abs(pb))), e);
          K.crossVectors(F.T, F.W);
          v.copy(F.c).addScaledVector(K, (F.th / 2) * pa).addScaledVector(F.W, (F.w / 2) * pb);
          wrap(v); P.push(v.x, v.y, v.z);
        }
        for (let i = 0; i < (closed ? rows : rows - 1); i++) for (let j = 0; j < NF; j++) {
          const a = i * NF + j, b = ((i + 1) % rows) * NF + j, c = ((i + 1) % rows) * NF + ((j + 1) % NF), d = i * NF + ((j + 1) % NF);
          idx.push(a, b, c, a, c, d);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals();
        return g;
      };
      const along = (fn, t, closed) => { const a = fn(closed ? t - 1e-3 : Math.max(0, t - 1e-3)), b = fn(closed ? t + 1e-3 : Math.min(1, t + 1e-3)); return b.sub(a).normalize(); };   // (a closed loop goes on round)
      const sash = new THREE.Color(C.sash);
      const bowCol = (x, y, z) => sash.clone().multiplyScalar(0.74 + 0.26 * smoothstep(0, 0.035, Math.hypot(x - CC.x, y - CC.y, z - CC.z) - R0));   // a little darker where it lies on the hair
      const TH = 0.009;
      for (const s of [-1, 1]) {
        /* a loop: out from the knot along the hair and back over the top, a teardrop seen from the side (lying on the hair underneath, puffed up on top);
           the ribbon is gathered narrow at the knot and opens out towards the end of the loop; the ends lift a little */
        const L = 0.148, X0 = 0.004, H0 = TH / 2, AU = 0.044, AL = 0.012, TILT = 0.22 * s, ct = Math.cos(TILT), st = Math.sin(TILT);
        const mid = (t) => {
          const u = t * TAU, f = Math.sin(u) * Math.abs(Math.cos(u / 2)), x = X0 + (L - X0) * (1 + Math.cos(u)) / 2, z = H0 + AL + lerp(AL, AU, smoothstep(-0.12, 0.12, f)) * (f / 0.77);
          return new THREE.Vector3(s * x * ct, s * x * st, z);
        };
        const W = new THREE.Vector3(-st, ct, 0);
        hb.add(ribbon(44, true, (t) => {
          const u = t * TAU, xn = (1 + Math.cos(u)) / 2, w = (0.028 + 0.068 * xn ** 0.75) * (1 - 0.4 * Math.max(0, (xn - 0.8) / 0.2) ** 2);
          return { c: mid(t), T: along(mid, t, true), W, w, th: TH };
        }), bowCol);
        /* a tail: from under the knot down the back of her head, lying on the hair, a little wavy, with a notched end */
        const LT = 0.18, A = 0.4, D = new THREE.Vector3(s * Math.sin(A), -Math.cos(A), 0), O = new THREE.Vector3(-D.y * s, D.x * s, 0);
        const tc = (t) => new THREE.Vector3(s * 0.006, -0.012, 0).addScaledVector(D, LT * t).addScaledVector(O, 0.012 * Math.sin(Math.PI * t)).setZ(TH / 2 + 0.0005 + 0.0035 * Math.sin(Math.PI * t * 1.6) ** 2 * t);
        hb.add(ribbon(16, false, (t, e) => {
          const T = along(tc, t);
          return { c: tc(t), T, W: new THREE.Vector3(-T.y, T.x, 0).normalize(), w: lerp(0.038, 0.05, t) * (e < 0.08 ? lerp(0.5, 1, e / 0.08) : 1), th: TH * 0.9 * (e < 0.06 ? 0.2 : e > 0.94 ? 0.15 : 1) };
        }, 0.14), bowCol);
      }
      /* the knot over the middle, sitting on the hair */
      hb.add(GEO.sph(14, 10), C.sash, new THREE.Matrix4().makeBasis(ex, ey, d0).scale(new THREE.Vector3(0.032, 0.041, 0.02)).setPosition(wrap(new THREE.Vector3(0, 0, 0.018))));
    }
  } else if (isFairy) {
    hb.add(new THREE.SphereGeometry(0.27, q(30), q(18), 0, TAU, 0, 1.7), hairCol, TRS(0, 0.006, -0.014, -0.42, 0, 0));
    if (C.dancer !== 'tea') {
      hb.add(GEO.sph(q(18), q(14)), hairCol, TRS(0, 0.21, -0.17, 0, 0, 0, 0.1, 0.095, 0.1));
      hb.add(GEO.torus(0.1, 0.022, q(8, 4), q(24)), C.hair2, TRS(0, 0.19, -0.15, -0.6, 0, 0, 1, 1, 0.8));
    }
    for (const s of [-1, 1]) hb.add(GEO.sph(q(12), q(8)), hairCol, TRS(s * 0.19, 0.02, 0.1, 0, 0, s * 0.3, 0.07, 0.1, 0.06));
    if (!C.dancer) {
      // tiara
      const tg = new THREE.TorusGeometry(0.2, 0.012, q(6), q(30), Math.PI * 0.9);
      hb.add(tg, C.metal || '#e8c070', TRS(0, 0.16, 0.04, -0.75, 0, Math.PI * 0.05));
      for (let i = 0; i < 7; i++) { const a = lerp(0.35, Math.PI - 0.35, i / 6); hb.add(GEO.cone(6), C.metal2 || '#f0d080', TRS(Math.cos(a) * 0.2, 0.16 + Math.sin(a) * 0.2 * 0.73, 0.04 + Math.sin(a) * 0.2 * 0.68, -0.75 + Math.PI * 0.0, 0, Math.cos(a) * -0.9, 0.018, i === 3 ? 0.09 : 0.05, 0.018)); }
      hb.add(GEO.sph(10, 8), C.crown || '#f28aa8', TRS(0, 0.33, 0.17, 0, 0, 0, 0.026));
    } else if (C.dancer === 'choco') {
      // a tall comb behind the bun and a red rose over one ear
      hb.add(GEO.torus(0.15, 0.022, 6, 22, Math.PI), '#2a1216', TRS(0, 0.25, -0.24, -0.25, 0, 0, 1, 1.25, 1));
      for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; hb.add(GEO.sph(6, 4), C.metal2, TRS(Math.cos(a) * 0.15, 0.25 + Math.sin(a) * 0.19, -0.24 - Math.sin(a) * 0.05, 0, 0, 0, 0.016)); }
      hb.add(GEO.sph(12, 10), C.accent, TRS(0.2, 0.13, 0.08, 0, 0, 0, 0.058, 0.05, 0.05));
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; hb.add(GEO.sph(8, 6), '#c42a40', TRS(0.2 + Math.cos(a) * 0.045, 0.13 + Math.sin(a) * 0.04, 0.09, 0, 0, 0, 0.032, 0.026, 0.02)); }
      hb.add(GEO.sph(8, 6), '#3f7a46', TRS(0.25, 0.08, 0.06, 0, 0, 0.7, 0.045, 0.016, 0.022));
    } else if (C.dancer === 'coffee') {
      // a gold circlet with a teal jewel and little gold coins across the brow
      const cg = new THREE.TorusGeometry(0.262, 0.012, 6, 40); cg.rotateX(Math.PI / 2);
      hb.add(cg, C.metal, TRS(0, 0.1, -0.02, -0.32, 0, 0));
      hb.add(GEO.sph(12, 10), C.accent, TRS(0, 0.135, 0.255, 0, 0, 0, 0.032, 0.04, 0.02));
      for (let i = -3; i <= 3; i++) { if (!i) continue; const a = i * 0.24; hb.add(GEO.cyl(8), C.metal2, TRS(Math.sin(a) * 0.255, 0.065 - Math.abs(i) * 0.004, Math.cos(a) * 0.245, Math.PI / 2, 0, -a, 0.016, 0.006, 0.016)); }
    } else {
      // two buns on top, tied with red ribbons and small blossoms
      for (const s of [-1, 1]) {
        hb.add(GEO.sph(q(16), q(12)), hairCol, TRS(s * 0.16, 0.2, -0.04, 0, 0, 0, 0.085, 0.08, 0.085));
        hb.add(GEO.torus(0.075, 0.016, 6, 20), C.trim, TRS(s * 0.15, 0.16, -0.035, Math.PI / 2 + s * 0.3, 0, 0, 1, 1, 0.8));
        for (let i = 0; i < 3; i++) { const a = i * 2.1 + (s > 0 ? 0.5 : 0); hb.add(GEO.sph(6, 4), i % 2 ? '#ffd1dc' : C.accent, TRS(s * 0.16 + Math.cos(a) * 0.07, 0.24 + Math.sin(a) * 0.03, 0.02, 0, 0, 0, 0.022)); }
      }
      hb.add(GEO.sph(10, 8), '#1f1a20', TRS(0, 0.13, 0.2, -0.6, 0, 0, 0.17, 0.04, 0.06));
    }
  } else {
    hb.add(new THREE.SphereGeometry(0.27, 30, 18, 0, TAU, 0, 1.68), hairCol, TRS(0, 0.006, -0.014, -0.32, 0, 0));
    hb.add(GEO.sph(12, 10), hairCol, TRS(0.04, 0.2, 0.15, -0.4, 0, -0.3, 0.13, 0.07, 0.1));
    for (const s of [-1, 1]) hb.add(GEO.sph(12, 8), hairCol, TRS(s * 0.22, -0.02, 0.02, 0, 0, s * 0.2, 0.07, 0.11, 0.09));
    // a neatly cut nape: the cap ends above the neck, and bare skin showed from behind
    hb.add(princeNapeGeo(), hairCol);
    const cg = new THREE.TorusGeometry(0.24, 0.016, 6, 34); cg.rotateX(Math.PI / 2);
    hb.add(cg, '#e2bb69', TRS(0, 0.17, -0.02, -0.25, 0, 0));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; hb.add(GEO.cone(6), '#e9c46e', TRS(Math.sin(a) * 0.24, 0.23 + Math.cos(a) * 0.06, Math.cos(a) * 0.24 - 0.02 - Math.cos(a) * 0.06, -0.25, 0, 0, 0.022, 0.08, 0.022)); }
    hb.add(GEO.sph(10, 8), '#c0304a', TRS(0, 0.215, 0.235, 0, 0, 0, 0.022));
  }
  hb.pop();
  const hair = hb.build();
  head.add(hair);

  /* --- arms --- */
  const mkArm = (side) => {
    const sh = new THREE.Group();
    sh.position.set(side * (isPrince ? 0.19 : 0.15), isFairy ? 0.425 : isPrince ? 0.47 : 0.475, 0);
    const ab = new Batch(MAT.satin);
    if (isClara) {
      ab.add(GEO.sph(14, 10), C.dress, TRS(0, -0.02, 0, 0, 0, 0, 0.072, 0.066, 0.072));
      ab.add(GEO.torus(0.052, 0.014, 6, 18), C.trim, TRS(0, -0.07, 0, Math.PI / 2, 0, 0));
    } else if (isPrince) {
      ab.add(GEO.capsule(0.05, 0.14, 4, 10), C.dress, TRS(0, -0.1, 0));
      ab.add(GEO.torus(0.045, 0.014, 6, 18), C.trim, TRS(0, -0.19, 0, Math.PI / 2, 0, 0));
    } else {
      ab.add(GEO.torus(0.036, 0.008, q(6), q(16)), C.metal || '#e8c070', TRS(0, -0.1, 0, Math.PI / 2, 0, 0));
    }
    ab.add(GEO.capsule(0.031, 0.13, q(4, 2), q(10, 5)), skin, TRS(0, isPrince ? -0.06 : -0.12, 0, 0, 0, 0, isPrince ? 0.8 : 1));
    const upper = ab.build();
    sh.add(upper);
    const el = new THREE.Group(); el.position.y = isFairy ? -0.21 : -0.2; sh.add(el);
    const fb = new Batch(MAT.porcelain);
    fb.add(GEO.capsule(0.028, 0.12, q(4, 2), q(10, 5)), isPrince ? C.dress : skin, TRS(0, -0.08, 0));
    if (isPrince) fb.add(GEO.torus(0.034, 0.012, 6, 16), C.trim, TRS(0, -0.15, 0, Math.PI / 2, 0, 0));
    fb.add(GEO.sph(q(12), q(10)), skin, TRS(0, -0.175, 0.005, 0, 0, 0, 0.036, 0.046, 0.03));
    const fore = fb.build();
    el.add(fore);
    const hand = new THREE.Object3D(); hand.position.y = -0.19; el.add(hand);
    body.add(sh);
    return { sh, el, hand };
  };
  const armL = mkArm(1), armR = mkArm(-1);

  /* --- legs --- */
  const mkLeg = (side) => {
    const hip = new THREE.Group(); hip.position.set(side * 0.072, -0.02, 0);
    const lb = new Batch(MAT.satin);
    const L = C.legLen;
    lb.add(GEO.capsule(0.042, L, q(4, 2), q(10, 5)), C.legs, TRS(0, -(0.02 + 0.042 + L / 2), 0));
    const footY = -(C.hip - 0.05);
    if (isPrince) {
      lb.add(GEO.cyl(12), C.shoe, TRS(0, footY + 0.09, 0, 0, 0, 0, 0.05, 0.16, 0.05));
      lb.add(GEO.torus(0.05, 0.01, 6, 16), C.trim, TRS(0, footY + 0.17, 0, Math.PI / 2, 0, 0));
    }
    lb.add(GEO.sph(q(14), q(10)), C.shoe, TRS(0, footY, 0.03, 0, 0, 0, 0.048, 0.032, 0.088));
    lb.add(GEO.torus(0.04, 0.007, q(6), q(16)), C.shoe, TRS(0, footY + 0.05, 0, Math.PI / 2.4, 0, 0));
    const leg = lb.build();
    hip.add(leg);
    body.add(hip);
    return hip;
  };
  const legL = mkLeg(1), legR = mkLeg(-1);

  /* --- the sweets dancers' props: castanets (chocolate) or a paper fan (tea); the coffee dancer's veil is added by the chapter --- */
  if (C.dancer === 'choco') {
    for (const arm of [armL, armR]) {
      const cb = new Batch(MAT.gloss);
      for (const s of [-1, 1]) cb.add(GEO.sph(10, 8), '#3b1d14', TRS(s * 0.014, -0.03, 0.022, 0, 0, 0, 0.012, 0.04, 0.036));
      cb.add(GEO.torus(0.014, 0.005, 4, 10), C.accent, TRS(0, 0.012, 0.02, 0, Math.PI / 2, 0));
      arm.hand.add(cb.build());
    }
  } else if (C.dancer === 'tea') {
    const fb = new Batch(MAT.satin.clone());
    fb.mat.side = THREE.DoubleSide;
    fb.add(new THREE.CircleGeometry(0.22, 18, Math.PI * 1.08, Math.PI * 0.84), (x, y) => { const a = Math.atan2(y, x), r = Math.hypot(x, y); return r > 0.19 ? C.trim : Math.floor(a * 9) % 2 ? '#f6edd8' : '#ffe3e8'; }, TRS(0, -0.01, 0.03));
    for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.1 + (i / 6) * 0.8); fb.add(GEO.box(), '#8a5a3a', TRS(Math.cos(a) * 0.1, -0.01 + Math.sin(a) * 0.1, 0.035, 0, 0, a + Math.PI / 2, 0.006, 0.2, 0.004)); }
    const fan = fb.build(); fan.castShadow = false;
    armR.hand.add(fan);
  }

  /* --- fairy extras: wand and wings --- */
  let wand = null, wings = null;
  if (isFairy && !C.dancer) {
    const wb = new Batch(MAT.gold);
    wb.add(GEO.cyl(8), C.metal || '#e8c070', TRS(0, 0.18, 0, 0, 0, 0, 0.008, 0.36, 0.008));
    wb.add(starGeo(0.06, 0.026, 0.02, 0.012), C.metal2 || '#ffe08a', TRS(0, 0.38, 0, 0, 0, 0));
    wand = wb.build();
    wand.position.set(0, -0.19, 0.02); wand.rotation.x = 0.3;
    armR.el.add(wand);
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0); wingShape.bezierCurveTo(0.12, 0.08, 0.38, 0.32, 0.3, 0.46); wingShape.bezierCurveTo(0.22, 0.56, 0.06, 0.34, 0, 0);
    const wingShape2 = new THREE.Shape();
    wingShape2.moveTo(0, 0); wingShape2.bezierCurveTo(0.1, -0.04, 0.3, -0.12, 0.26, -0.24); wingShape2.bezierCurveTo(0.2, -0.32, 0.05, -0.16, 0, 0);
    const wm = new THREE.MeshBasicMaterial({ color: '#d8e8ff', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    wings = new THREE.Group(); wings.position.set(0, 0.42, -0.12);
    for (const s of [-1, 1]) {
      const w = new THREE.Group();
      const a = new THREE.Mesh(new THREE.ShapeGeometry(wingShape, q(12, 5)), wm); const b = new THREE.Mesh(new THREE.ShapeGeometry(wingShape2, q(10, 5)), wm);
      w.add(a, b); w.scale.x = s; w.rotation.y = s * -0.5;
      wings.add(w);
    }
    body.add(wings);
  }

  const doll = {
    kind, root, body, skirt, torso, head, headMesh, faceMat, hair, armL, armR, legL, legR, cape, capeFx, wand, wings, C,
    a: { t: rnd(0, 5), walk: 0, phase: 0, air: 0, action: null, at: 0, ad: 0, blink: rnd(1, 3), expr: 'smile', exprHold: 0, spin: 0, lookYaw: 0 },
    setExpr(e, hold = 0) { this.a.expr = e; this.a.exprHold = hold; this.applyFace(e); },
    applyFace(e) { const t = C.face[e] || C.face.smile; if (this.faceMat.map !== t) { this.faceMat.map = t; } },
    play(action, dur) { this.a.action = action; this.a.at = 0; this.a.ad = dur; },
  };
  doll.update = (dt, speed = 0, grounded = true, vy = 0) => updateDoll(doll, dt, speed, grounded, vy);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return doll;
}

function updateDoll(d, dt, speed, grounded, vy) {
  const a = d.a, C = d.C;
  a.t += dt;
  a.walk = damp(a.walk, clamp(speed, 0, 1), 10, dt);
  a.air = damp(a.air, grounded ? 0 : 1, grounded ? 14 : 9, dt);
  if (a.walk > 0.03) a.phase += dt * (4.5 + 7.5 * a.walk);
  const s = Math.sin(a.phase);
  const W = a.walk * (1 - a.air), A = a.air;
  const fairy = d.kind === 'fairy' || d.kind === 'snowfairy' || d.kind === 'snowflake' || d.kind === 'sugar' || !!C.dancer, prince = d.kind === 'prince';
  // rest pose
  let by = C.hip + Math.sin(a.t * 2.1) * 0.006, lean = 0, twist = 0, roll = 0;
  let lsx = -0.12, lsz = 0.2, rsx = -0.12, rsz = -0.2, lel = -0.45, rel = -0.45, llx = 0, rlx = 0, llz = 0, rlz = 0;
  let hx = Math.sin(a.t * 0.6) * 0.04, hz = Math.sin(a.t * 0.7) * 0.05, hy = a.lookYaw;
  let flare = 1;
  if (fairy) { lsz = 0.95; rsz = -0.95; lel = -0.55; rel = -0.55; lsx = -0.3; rsx = -0.3; }
  if (d.pose === 'fifth') { lsz = 2.75; rsz = -2.75; lel = -0.75; rel = -0.75; lsx = -0.1; rsx = -0.1; rlx = -0.6; rlz = -0.3; }
  if (prince) { lsz = 0.14; rsz = -0.14; lel = -0.2; rel = -0.2; }
  // locomotion
  by += Math.abs(s) * 0.035 * W;
  lean += 0.13 * W;
  llx += -s * 0.7 * W; rlx += s * 0.7 * W;
  lsx += s * 0.5 * W; rsx += -s * 0.5 * W; lsz += 0.12 * W; rsz -= 0.12 * W;
  roll += s * 0.04 * W;
  // grand jeté in the air
  llx = lerp(llx, -1.2, A); rlx = lerp(rlx, 0.95, A);
  lsz = lerp(lsz, 1.95, A); rsz = lerp(rsz, -1.95, A); lsx = lerp(lsx, -0.35, A); rsx = lerp(rsx, -0.1, A);
  lel = lerp(lel, -0.2, A); rel = lerp(rel, -0.2, A);
  lean = lerp(lean, vy > 0 ? -0.1 : 0.16, A);
  flare = lerp(flare, 1.1, A);
  // actions
  if (a.action) {
    a.at += dt;
    const k = Math.min(1, a.at / a.ad);
    const env = Math.sin(k * Math.PI);
    switch (a.action) {
      case 'throw': {
        const wind = k < 0.4 ? Ease.out(k / 0.4) : 1 - Ease.out((k - 0.4) / 0.6);
        rsx = k < 0.4 ? lerp(rsx, 2.5, Ease.out(k / 0.4)) : lerp(2.5, -1.3, Ease.out(Math.min(1, (k - 0.4) / 0.25)));
        if (k > 0.75) rsx = lerp(-1.3, -0.12, (k - 0.75) / 0.25);
        rsz = lerp(rsz, -0.35, env); rel = lerp(rel, -0.15, env);
        twist = (k < 0.4 ? 0.35 * wind : -0.3 * env);
        lsz = lerp(lsz, 0.9, env); lsx = lerp(lsx, -0.6, env);
        break;
      }
      case 'interact':
        lsx = lerp(lsx, -1.25, env); rsx = lerp(rsx, -1.25, env); lel = lerp(lel, -0.15, env); rel = lerp(rel, -0.15, env);
        lsz = lerp(lsz, 0.08, env); rsz = lerp(rsz, -0.08, env); lean += 0.18 * env; by -= 0.03 * env;
        break;
      case 'cheer':
        lsz = lerp(lsz, 2.6, env); rsz = lerp(rsz, -2.6, env); lel = lerp(lel, -0.3, env); rel = lerp(rel, -0.3, env);
        by += Math.abs(Math.sin(k * Math.PI * 2)) * 0.12; flare = lerp(flare, 1.12, env);
        break;
      case 'spin':
        a.spin = Ease.inOut(k) * TAU;
        lsz = lerp(lsz, 2.75, env); rsz = lerp(rsz, -2.75, env); lel = lerp(lel, -0.7, env); rel = lerp(rel, -0.7, env);
        rlx = lerp(rlx, -0.75, env); rlz = lerp(rlz, -0.35, env); by += 0.05 * env; flare = lerp(flare, 1.2, env);
        break;
      case 'hurt':
        lean = lerp(lean, -0.35, env); lsz = lerp(lsz, 1.2, env); rsz = lerp(rsz, -1.2, env); by -= 0.02 * env;
        break;
      case 'curtsy':
        by -= 0.09 * env; rlx = lerp(rlx, 0.55, env); lsz = lerp(lsz, 0.75, env); rsz = lerp(rsz, -0.75, env);
        lsx = lerp(lsx, -0.4, env); rsx = lerp(rsx, -0.4, env); hx += 0.28 * env; lean += 0.08 * env; flare = lerp(flare, 1.08, env);
        break;
      case 'bow':
        lean += 0.45 * env; rsx = lerp(rsx, -1.2, env); rel = lerp(rel, -1.3, env); lsx = lerp(lsx, 0.5, env); hx += 0.2 * env;
        break;
      case 'wave':
        rsz = lerp(rsz, -2.5, env); rel = lerp(rel, -0.4 + Math.sin(a.at * 14) * 0.45, env);
        break;
      case 'surprise':
        lsz = lerp(lsz, 0.9, env); rsz = lerp(rsz, -0.9, env); lel = lerp(lel, -1.6, env); rel = lerp(rel, -1.6, env); lsx = lerp(lsx, -0.9, env); rsx = lerp(rsx, -0.9, env); by += 0.04 * env;
        break;
      case 'pose': // fairy arabesque
        lsz = lerp(lsz, 2.7, env); rsz = lerp(rsz, -1.4, env); rsx = lerp(rsx, -0.9, env); rlx = lerp(rlx, 1.1, env); lean += 0.25 * env; lel = lerp(lel, -0.6, env);
        break;
      /* the dances of the Kingdom of Sweets (chapter IV) */
      case 'castanet': // arms curved high over the head, wrists flicking, a turn of the shoulders
        lsz = lerp(lsz, 2.45, env); rsz = lerp(rsz, -2.45, env); lsx = lerp(lsx, -0.35, env); rsx = lerp(rsx, -0.35, env);
        lel = lerp(lel, -1.0, env); rel = lerp(rel, -1.0, env);
        twist += Math.sin(k * TAU) * 0.22 * env; hy += Math.sin(k * TAU) * 0.25 * env; by += 0.025 * env; flare = lerp(flare, 1.1, env);
        break;
      case 'stomp': { // hands on the hips, a knee comes up and the heel comes down
        const up = k < 0.45 ? Ease.out(k / 0.45) : 1 - Ease.in(Math.min(1, (k - 0.45) / 0.2));
        rlx = lerp(rlx, -1.05, up); by -= 0.045 * env; lean += 0.06 * env;
        lsz = lerp(lsz, 0.62, env); rsz = lerp(rsz, -0.62, env); lsx = lerp(lsx, 0.25, env); rsx = lerp(rsx, 0.25, env); lel = lerp(lel, -1.85, env); rel = lerp(rel, -1.85, env);
        break;
      }
      case 'veil': { // slow arms sweeping side to side, the body swaying with them
        const w = Math.sin(k * TAU);
        lsz = lerp(lsz, 1.35 + w * 0.65, env); rsz = lerp(rsz, -1.35 + w * 0.65, env); lsx = lerp(lsx, -0.45, env); rsx = lerp(rsx, -0.45, env);
        lel = lerp(lel, -0.35, env); rel = lerp(rel, -0.35, env); roll += w * 0.1 * env; twist += w * 0.18 * env; by += Math.sin(k * TAU * 2) * 0.02 * env; hz -= w * 0.12 * env;
        break;
      }
      case 'hop': // a quick little hop, arms held in front as if with a fan
        by += Math.sin(k * Math.PI) * 0.16; llx = lerp(llx, -0.55, env); rlx = lerp(rlx, -0.55, env); lean -= 0.05 * env;
        lsx = lerp(lsx, -1.1, env); lsz = lerp(lsz, 0.35, env); rsx = lerp(rsx, -1.5, env); rsz = lerp(rsz, -0.25, env); lel = lerp(lel, -1.1, env); rel = lerp(rel, -0.6, env);
        flare = lerp(flare, 1.12, env);
        break;
    }
    if (k >= 1) { a.action = null; a.spin = 0; }
  }
  // apply
  d.body.position.y = by;
  d.body.rotation.set(lean, twist + a.spin, roll);
  d.armL.sh.rotation.set(lsx, 0, lsz); d.armR.sh.rotation.set(rsx, 0, rsz);
  d.armL.el.rotation.x = lel; d.armR.el.rotation.x = rel;
  d.legL.rotation.set(llx, 0, llz); d.legR.rotation.set(rlx, 0, rlz);
  d.head.rotation.set(hx - lean * 0.4, hy, hz);
  d.skirt.scale.set(flare, 1, flare);
  d.skirt.rotation.z = -roll * 1.5;
  if (d.wings) { const f = Math.sin(a.t * 9) * 0.25; d.wings.children[0].rotation.y = -0.5 - f; d.wings.children[1].rotation.y = 0.5 + f; }
  if (d.capeFx) d.capeFx({ dt, t: a.t, W, A, lean, twist: twist + a.spin, roll, s, by, flare, d });
  // blinking & expressions
  if (a.exprHold > 0) a.exprHold -= dt;
  a.blink -= dt;
  if (a.blink < 0) {
    if (a.expr === 'smile' || a.expr === 'determined') d.applyFace('blink');
    if (a.blink < -0.12) { a.blink = rnd(2.2, 4.8); d.applyFace(a.expr); }
  }
  if (a.exprHold <= 0 && a.expr !== 'smile' && a.exprHold > -1) { a.expr = 'smile'; a.exprHold = -2; d.applyFace('smile'); }
}

/* ---------------- the Nutcracker (doll → life size) ----------------
   A young soldier carved and painted by hand: a burgundy velvet tailcoat with an ivory placket, gold frogging, epaulettes and a belt; ivory trousers and tall black boots;
   a painted wooden face with large hazel eyes, a sculpted nose and a curled chestnut moustache; a powdered wig with rolled curls and a ribboned queue; a tall black shako with
   gold lace, a royal crest and a plume of white feathers tipped with burgundy. Built the way the other characters are: lathes, tubes and rounded solids baked per joint (body,
   head, jaw, two arms, two legs), a few painted textures (face, wig, coat, shako) and the measures in NUT (02-textures.js). The rig is the old one: the same joints and pivots,
   the same sword in the right hand, the same update(). */

/* his head: a squared-off superellipsoid (|x/A|^n + |y/B|^n + |z/C|^n = 1), deeper behind than in front (the wig); the face is relief on its front. Coordinates: the head mesh
   (x right, y up from the middle of the head, z forward). The head and the jaw are two meshes that meet at the mouth line y = ym. */
const NUTH = { A: 0.176, B: 0.214, CF: 0.17, CB: 0.205, n: 2.6, mid: 0.25, ym: -0.135 };
const nutG = (d, s) => Math.exp(-(d * d) / (2 * s * s));
/* how far his face stands out of the plain dome at (x, y): the bridge and tip of the nose, its wings, the brow ridge, a hollow for each eye, the cheeks, the pad of the upper lip */
function nutRelief(x, y) {
  const ax = Math.abs(x);
  let z = smoothstep(0.095, -0.045, y) * nutG(x, 0.011 + 0.006 * smoothstep(0.03, -0.05, y)) * 0.02;
  z += nutG(Math.hypot(x, (y + 0.05) * 1.1), 0.0145) * 0.022;
  z += nutG(Math.hypot(ax - 0.02, y + 0.057), 0.0105) * 0.01;
  z += 0.011 * nutG(y - 0.082, 0.02) * smoothstep(0.17, 0.07, ax);
  z -= 0.006 * nutG(Math.hypot((ax - 0.075) / 0.034, (y - 0.012) / 0.022), 1);
  z += 0.009 * nutG(Math.hypot((ax - 0.105) / 0.05, (y + 0.055) / 0.04), 1);
  z += 0.008 * nutG(y + 0.105, 0.018) * smoothstep(0.13, 0.04, ax);
  return z;
}
const nutRing = (y) => { const H = NUTH, s = Math.max(0, 1 - Math.pow(Math.abs(y) / H.B, H.n)), k = Math.pow(s, 1 / H.n), t = 1 - 0.16 * smoothstep(-0.02, -0.2, y); return { a: H.A * k * t, f: H.CF * k, b: H.CB * k }; };
/* the point of a ring at "tau" (0 straight ahead, ±π straight behind; the points lie closer together in front, where the face is): [x, z] */
function nutRingPt(rg, tau) {
  const n = NUTH.n, psi = Math.PI / 2 - tau + 0.45 * Math.sin(tau), cs = Math.cos(psi), sn = Math.sin(psi), c = sn >= 0 ? rg.f : rg.b;
  if (rg.a < 1e-6 || c < 1e-6) return [0, 0];
  const d = Math.pow(Math.pow(Math.abs(cs) / rg.a, n) + Math.pow(Math.abs(sn) / c, n), -1 / n);
  return [d * cs, d * sn];
}
/* the surface of his face in front at (x, y): z */
function nutSurfZ(x, y) {
  const rg = nutRing(y), u = Math.abs(x) / Math.max(1e-6, rg.a); if (u >= 1) return 0;
  const z0 = rg.f * Math.pow(1 - Math.pow(u, NUTH.n), 1 / NUTH.n);
  return z0 + nutRelief(x, y) * smoothstep(0, 0.5, z0 / Math.max(1e-6, rg.f));
}
/* the head (or the jaw): closed rings between two heights; the end that is not the crown or the chin is left open for a cap */
function nutHeadSrc(y0, y1, NX = 64) {
  const B = NUTH.B, NY = Math.max(2, Math.round(((y1 - y0) / (2 * B)) * 34)), pos = [], idx = [];
  for (let j = 0; j <= NY; j++) {
    const y = lerp(y0, y1, j / NY), rg = nutRing(Math.max(-B * 0.9999, Math.min(B * 0.9999, y)));
    for (let i = 0; i < NX; i++) {
      const tau = -Math.PI + (i / NX) * TAU, [x, z] = nutRingPt(rg, tau);
      pos.push(x, y, z + (z > 0 ? nutRelief(x, y) * smoothstep(0, 0.5, z / Math.max(1e-6, rg.f)) : 0));
    }
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * NX + i, b = j * NX + (i + 1) % NX, c = a + NX, d = b + NX; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/* a flat cap over the open end of a head piece (made after faceHeadGeo has cut it): the ring's points copied round a middle point, facing up (+1) or down (-1). Its triangles are put
   with the face's (group 0, the first material) and it takes the colour of one texel of the face texture (NUT.ROOF: a dark red patch in the picture's corner), so that it costs no draw call. */
function nutCap(g, y, up) {
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, n0 = P.count, ring = [], seen = new Set();
  for (let i = 0; i < n0; i++) if (Math.abs(P.getY(i) - y) < 1e-5) { const key = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4); if (!seen.has(key)) { seen.add(key); ring.push([P.getX(i), P.getZ(i)]); } }
  ring.sort((a, b) => Math.atan2(a[0], a[1]) - Math.atan2(b[0], b[1]));
  const k = ring.length, pos = [], nor = [], uv = [], cap = [], [cu, cv] = NUT.ROOF;
  for (const [x, z] of ring) { pos.push(x, y, z); nor.push(0, up, 0); uv.push(cu, cv); }
  pos.push(0, y, 0); nor.push(0, up, 0); uv.push(cu, cv);
  for (let q = 0; q < k; q++) { const a = n0 + q, b = n0 + (q + 1) % k, c = n0 + k; cap.push(...(up > 0 ? [a, b, c] : [a, c, b])); }
  const cat = (a, b) => { const o = new Float32Array(a.array.length + b.length); o.set(a.array); o.set(b, a.array.length); return new THREE.BufferAttribute(o, a.itemSize); };
  const I = g.index.array, g0 = g.groups[0], g1 = g.groups[1], out = new Uint16Array(I.length + cap.length);
  out.set(I.subarray(0, g0.count)); out.set(cap, g0.count); out.set(I.subarray(g1.start, g1.start + g1.count), g0.count + cap.length);
  g.setAttribute('position', cat(P, pos)); g.setAttribute('normal', cat(N, nor)); g.setAttribute('uv', cat(U, uv)); g.setIndex(new THREE.BufferAttribute(out, 1));
  g.clearGroups(); g.addGroup(0, g0.count + cap.length, 0); g.addGroup(g0.count + cap.length, g1.count, 1);
}
/* a lathe's uv for a painted band: u round it as lathe made it, v = height over [y0, y1] */
function nutHeightUV(g, y0, y1) { const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setY(i, (P.getY(i) - y0) / (y1 - y0)); return g; }
/* the same for the coat's texture (NUT.COAT_Y), for a lathe that covers the angles phi0 … phi0 + dphi (lathe's own u runs over them) */
function nutCoatUV(g, phi0, dphi) {
  const P = g.attributes.position, U = g.attributes.uv, [y0, y1] = NUT.COAT_Y;
  for (let i = 0; i < P.count; i++) { const u0 = U.getX(i); U.setXY(i, dphi >= TAU - 1e-6 ? u0 : ((((phi0 + u0 * dphi - Math.PI) / TAU) % 1) + 1) % 1, (P.getY(i) - y0) / (y1 - y0)); }
  return g;
}
/* the same surface seen from inside (for a lining): faces and normals turned round */
function nutInside(g) {
  const o = g.clone(), I = o.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  const N = o.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
  return o;
}
/* a flat shape (a list of [x, y]) pushed out into a thin plate with a rounded edge, bent round a cylinder of radius `wrap` behind it */
function nutPlate(pts, depth, bevel, wrap = 0) {
  const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  if (wrap) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) - P.getX(i) * P.getX(i) / (2 * wrap)); }
  g.computeVertexNormals(); return g;
}
/* a spiral roll of hair: a flat coil in the x–y plane (axis z), a tube that thins towards the middle */
function nutCurlGeo(R, thick, turns = 1.9) {
  const pts = [], N = Math.round(turns * 12);
  for (let i = 0; i <= N; i++) { const t = i / N, a = t * turns * TAU, r = R * (1 - 0.8 * t); pts.push([Math.cos(a) * r, Math.sin(a) * r, 0.004 * t]); }
  return taperTube(pts, (t) => 1 - 0.45 * t, Math.round(N * 1.3), 6, thick);
}

function buildNutcracker() {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = NUT.HIP; root.add(body);
  const K = { burg: '#86172f', burgD: '#5f0f22', trs: '#fbf9f2', ivory: '#f6eddc', ivoryD: '#e4d6bb', gold: '#e4b95f', goldD: '#b98a3a', goldL: '#f6dc92', boot: '#26171c', skin: '#f3cdb0', chest: '#5c331d', chestL: '#9a6234', wig: '#f4efe6', wigD: '#d9ccb6' };
  /* his materials: velvet (the coat's picture, and with it every piece of fabric on the body), satin and enamel (arms, legs, boots), soft hair, gold; each with the sheen it has on a hand-painted toy */
  const mk = (o) => new THREE.MeshStandardMaterial(o);
  const velvetM = mk({ map: TEX.nutCoat, vertexColors: true, roughness: 0.64, metalness: 0, envMapIntensity: 0.75 });
  const satinM = mk({ vertexColors: true, roughness: 0.46, metalness: 0.1, envMapIntensity: 0.65 });
  const hairM = mk({ vertexColors: true, roughness: 0.66, metalness: 0, envMapIntensity: 0.85 });
  const goldM = MAT.gold, W0 = NUT.WHITE;
  const col = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
  const OV = NUT.OVAL;
  /* a point on the front of the coat (x across, y up), pushed `d` out of it: [x, y, z] */
  const onCoat = (x, y, d = 0) => { const R = nutCoatR(y), xx = clamp(x, -R * 0.999, R * 0.999); return [xx * (1 + d / R), y, OV * Math.sqrt(R * R - xx * xx) + d]; };

  /* ===== the coat: a velvet lathe (an oval) and two swallow tails with their lining, belt and buckle, buttons, stand collar and ruffles, epaulettes, an aiguillette, the neck.
     Everything that is fabric is in one batch with the velvet (its pieces borrow a white strip of the coat's picture: uv W0); the gold is the other. ===== */
  const tb = new Batch(velvetM), gb = new Batch(goldM);
  { const g = lathe(NUT.COAT, 40, 26); nutCoatUV(g, Math.PI, TAU);
    tb.add(g, (x, y) => col('#ffffff', 0.9 + 0.1 * smoothstep(-0.2, 0.2, y)), TRS(0, 0, 0, 0, 0, 0, 1, 1, OV)); }
  const tailProf = [[0.244, -0.11], [0.252, -0.2], [0.266, -0.28], [0.282, -0.35]];
  const swallow = (v) => { v.y += 0.075 * smoothstep(0.03, 0.19, Math.abs(v.x)) * smoothstep(-0.2, -0.35, v.y); };   // the outer corner of each tail is cut shorter
  for (const sg of [-1, 1]) {
    const phi0 = sg > 0 ? Math.PI + 0.1 : Math.PI - 0.88, dphi = 0.78;
    const out = lathe(tailProf, 12, 8, phi0, dphi); deform(out, swallow); nutCoatUV(out, phi0, dphi);
    tb.add(out, '#ffffff', TRS(0, 0, 0, 0, 0, 0, 1, 1, OV));
    const lg = lathe(tailProf.map((p) => [p[0] - 0.006, p[1]]), 12, 8, phi0, dphi); deform(lg, swallow);
    tb.add(nutInside(lg), K.burgD, TRS(0, 0, 0, 0, 0, 0, 1, 1, OV), W0);
    { const ybot = (x) => -0.349 + 0.075 * smoothstep(0.03, 0.19, Math.abs(x)), pts = []; for (let i = 0; i <= 12; i++) { const a = phi0 + (i / 12) * dphi, r = 0.283, x = Math.sin(a) * r; pts.push([x, ybot(x), Math.cos(a) * r * OV]); } gb.add(taperTube(pts, () => 1, 14, 4, 0.0042), K.gold);
      for (const e of [0, 1]) { const a = phi0 + e * dphi, p2 = []; for (let i = 0; i <= 8; i++) { const r = lerp(0.245, 0.283, i / 8), x = Math.sin(a) * r, y = lerp(-0.12, ybot(x), i / 8); p2.push([x, y, Math.cos(a) * r * OV]); } gb.add(taperTube(p2, () => 1, 10, 4, 0.0038), K.gold); } }
  }
  tb.add(new THREE.CylinderGeometry(0.168, 0.172, 0.05, 32, 1, true), K.burgD, TRS(0, 0.045, 0, 0, 0, 0, 1, 1, OV), W0);       // the belt
  for (const [y, r] of [[0.071, 0.17], [0.019, 0.174]]) { const t = new THREE.TorusGeometry(r, 0.006, 4, 30); t.rotateX(Math.PI / 2); gb.add(t, K.gold, TRS(0, y, 0, 0, 0, 0, 1, 1, OV)); }
  { const [bx, by, bz] = onCoat(0, 0.045, 0.014);                                                                          // …and its buckle
    gb.add(roundBox(0.082, 0.058, 0.016, 0.012, 2), K.gold, TRS(bx, by, bz + 0.004));
    tb.add(roundBox(0.056, 0.034, 0.008, 0.008, 1), K.burgD, TRS(bx, by, bz + 0.013), W0);
    gb.add(starGeo(0.02, 0.009, 0.006, 0.003), K.goldL, TRS(bx, by, bz + 0.019)); }
  for (const sg of [-1, 1]) for (let i = 0; i < 6; i++) {                                                                   // two columns of buttons on the ivory placket
    const [x, y, z] = onCoat(sg * 0.027, 0.43 - i * 0.068, 0.006);
    gb.add(GEO.sph(7, 5), K.gold, TRS(x, y, z, 0, 0, 0, 0.0125, 0.0125, 0.0075));
  }
  for (const sg of [-1, 1]) { const R = nutCoatR(0.07), x = sg * 0.06; gb.add(GEO.sph(7, 5), K.gold, TRS(x, 0.075, -OV * Math.sqrt(R * R - x * x) - 0.004, 0, 0, 0, 0.0115, 0.0115, 0.0075)); }   // two buttons at the back of the waist
  { tb.add(lathe([[0.112, 0.486], [0.106, 0.568]], 36, 0), K.burg, TRS(0, 0, 0, 0, 0, 0, 1, 1, OV * 0.96), W0);            // the stand collar, lined with ivory
    tb.add(nutInside(lathe([[0.104, 0.486], [0.098, 0.568]], 36, 0)), K.ivoryD, TRS(0, 0, 0, 0, 0, 0, 1, 1, OV * 0.96), W0);
    for (const y of [0.568, 0.49]) { const ct = new THREE.TorusGeometry(0.108, 0.0075, 4, 28); ct.rotateX(Math.PI / 2); gb.add(ct, K.gold, TRS(0, y, 0, 0, 0, 0, 1, 1, OV * 0.96)); }
    const rf = new THREE.TorusGeometry(0.1, 0.022, 5, 40); rf.rotateX(Math.PI / 2); deform(rf, (v) => { const a = Math.atan2(v.x, v.z); v.y += 0.005 * Math.sin(a * 22); v.x *= 1 + 0.035 * Math.sin(a * 22 + 1); v.z *= 1 + 0.035 * Math.sin(a * 22 + 1); });
    tb.add(rf, K.ivory, TRS(0, 0.559, 0.004, 0, 0, 0, 1.04, 1.3, OV), W0);                                                 // the ruffled cravat
    for (let i = 0; i < 2; i++) { const rg2 = new THREE.TorusGeometry(0.086 - i * 0.012, 0.016, 4, 28); rg2.rotateX(Math.PI / 2); deform(rg2, (v) => { const a = Math.atan2(v.x, v.z); v.y += 0.008 * Math.sin(a * 11 + i); }); tb.add(rg2, i ? K.ivoryD : K.ivory, TRS(0, 0.535 - i * 0.012, 0.01, 0, 0, 0, 1, 1, OV * 0.9), W0); } }
  for (const sg of [-1, 1]) {                                                                                               // epaulettes: a gold board, a button and a fringe of bullion
    gb.push(TRS(sg * 0.23, 0.574, 0, 0, 0, -sg * 0.3));
    gb.add(GEO.sph(12, 7), K.gold, TRS(0, 0, 0, 0, 0, 0, 0.088, 0.018, 0.066));
    gb.add(GEO.torus(0.07, 0.006, 4, 16), K.goldD, TRS(0, 0.006, 0, Math.PI / 2, 0, 0, 1.2, 1, 0.9));
    gb.add(GEO.sph(7, 5), K.goldL, TRS(0, 0.018, 0, 0, 0, 0, 0.014));
    for (let i = 0; i < 9; i++) { const a = -0.95 + (i / 8) * 1.9; gb.add(GEO.cyl(4), K.gold, TRS(sg * (0.064 + 0.006 * Math.cos(a)), -0.03, Math.sin(a) * 0.052, 0, 0, 0, 0.0065, 0.04, 0.0065)); }
    gb.pop();
  }
  { const xy = [[-0.12, 0.492], [-0.15, 0.456], [-0.125, 0.41], [-0.088, 0.36], [-0.07, 0.31], [-0.082, 0.278]];                // an aiguillette: a gold cord from under the right epaulette across the chest, lying on the coat, ending in two tassels
    gb.add(taperTube(xy.map(([x, y]) => onCoat(x, y, 0.011)), () => 1, 20, 6, 0.0062), K.gold);
    for (const [x, y] of [[-0.094, 0.268], [-0.07, 0.262]]) { const [tx, ty, tz] = onCoat(x, y, 0.013); gb.add(GEO.cyl(8), K.gold, TRS(tx, ty - 0.012, tz, 0.1, 0, 0, 0.007, 0.05, 0.007)); gb.add(GEO.sph(7, 5), K.goldL, TRS(tx, ty + 0.016, tz, 0, 0, 0, 0.0095)); } }
  tb.add(GEO.cyl(12), K.skin, TRS(0, 0.56, 0, 0, 0, 0, 0.064, 0.14, 0.06), W0);                                            // the neck
  body.add(tb.build({ name: 'nut-coat' }), gb.build({ name: 'nut-gold' }));

  /* ===== head: the wooden face (the face texture on the front half, the wig behind), the jaw, teeth, moustache, beard, wig curls, queue ===== */
  const head = new THREE.Group(); head.position.y = 0.574; body.add(head);
  const H = NUTH, FR = NUT.FACE.r, FS = NUT.FACE.spread;
  const faceMat = mk({ map: TEX.nutFace, roughness: 0.5, envMapIntensity: 1.0 }), wigMat = mk({ map: TEX.nutHair, roughness: 0.64, envMapIntensity: 0.9 });
  const hgeo = faceHeadGeo(nutHeadSrc(H.ym, H.B, 48), FR, FR, 0, FS);   // group 0: the painted face in front (and the roof of the mouth) · group 1: the wig behind
  nutCap(hgeo, H.ym, -1);
  const headMesh = new THREE.Mesh(hgeo, [faceMat, wigMat]); headMesh.position.y = H.mid; headMesh.castShadow = true;
  head.add(headMesh);
  const hy = (y) => y + H.mid;                                                  // head mesh y → head group y
  const lipZ = (x, yh, lift = 0) => nutSurfZ(x, yh - H.mid) + lift;             // the surface of his face at head-group height yh
  const jp = [0, hy(H.ym), -0.045];                                             // the hinge of the jaw, at the mouth line
  const jaw = new THREE.Group(); jaw.position.set(...jp); head.add(jaw);
  { const jg = faceHeadGeo(nutHeadSrc(-H.B, H.ym, 48), FR, FR, 0, FS); nutCap(jg, H.ym, 1);
    const jm = new THREE.Mesh(jg, [faceMat, wigMat]); jm.position.set(0, H.mid - jp[1], -jp[2]); jm.scale.set(1.012, 1, 1.014); jm.castShadow = true; jaw.add(jm); }
  const mb = new Batch(hairM), bb = new Batch(hairM);                           // moustache, upper teeth, wig curls, queue (on the head) · beard and lower teeth (on the jaw)
  bb.push(TRS(-jp[0], -jp[1], -jp[2]));
  { const rg = nutRing(H.ym);                                                   // teeth: two rows of small ivory teeth along the mouth line
    for (let i = 0; i < 8; i++) { const [x, z] = nutRingPt(rg, (i - 3.5) * 0.17), ang = Math.atan2(x, z), px = x * 0.96, pz = z * 0.96;
      mb.add(roundBox(0.0165, 0.02, 0.008, 0.0035, 1), '#fbf6ec', TRS(px, hy(H.ym) - 0.008, pz, 0, ang, 0));
      bb.add(roundBox(0.0155, 0.016, 0.008, 0.0035, 1), '#f4eee2', TRS(px, hy(H.ym) + 0.006, pz, 0, ang, 0)); } }
  { const tone = (x, y) => new THREE.Color(K.chest).lerp(new THREE.Color(K.chestL), smoothstep(0.1, 0.03, y) * 0.8 + 0.08 * Math.sin(x * 260));   // the beard: a short imperial that grows out of the chin, follows it, and ends in a pointed tuft that juts forward and down; seven combed strands (head-group coordinates)
    const wz = (y) => nutSurfZ(0, y - H.mid);                                                                   // (the chin's surface on the middle line at height y)
    for (const [dx, dl, cv] of [[0, 1, 0], [-0.011, 0.84, 0.6], [0.011, 0.84, -0.6], [-0.022, 0.62, 1], [0.022, 0.62, -1], [-0.005, 0.92, 0.3], [0.005, 0.92, -0.3]]) {
      const k = 1 - Math.abs(dx) * 2.4, z = (y, lift) => wz(y) * k + lift, tip = 0.03 - 0.03 * dl;
      const p = [[dx, 0.104, z(0.104, 0.002)], [dx * 1.04, 0.088, z(0.088, 0.004)], [dx * 1.1, 0.07, z(0.07, 0.006)], [dx * 1.18 + cv * 0.004, 0.054, z(0.054, 0.008)], [dx * 1.26 + cv * 0.01, 0.04, z(0.04, 0.013)], [dx * 1.3 + cv * 0.014, 0.025 + tip * 0.5, z(0.04, 0.026 + 0.01 * dl)], [dx * 1.3 + cv * 0.018, tip + 0.012, z(0.04, 0.034 + 0.013 * dl)]];
      bb.add(taperTube(p, (t) => 1 - 0.8 * Math.pow(t, 1.15), 18, 6, 0.0132 - Math.abs(dx) * 0.2), tone); } }
  for (const sg of [-1, 1]) {                                                   // the moustache: a handlebar, full under the nose, tapering to fine tips that curl up and round
    const q = [[-0.01, 0.156], [0.008, 0.157], [0.026, 0.156], [0.052, 0.152], [0.088, 0.149], [0.121, 0.157], [0.143, 0.174], [0.149, 0.194], [0.141, 0.209], [0.128, 0.212], [0.12, 0.203]];
    mb.add(taperTube(q.map(([x, y]) => [sg * x, y, lipZ(x, y, 0.008 * (1 - smoothstep(0.1, 0.15, x)) + 0.0035)]), (t) => 0.9 - 0.82 * Math.pow(t, 0.7) + 0.35 * Math.exp(-Math.pow((t - 0.12) / 0.12, 2)), 34, 7, 0.0125), (x, y) => new THREE.Color(K.chest).lerp(new THREE.Color(K.chestL), smoothstep(0.14, 0.2, y) * 0.8 + 0.15));
  }
  { const shade = (x, y) => new THREE.Color(K.wig).lerp(new THREE.Color(K.wigD), 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 5 + x * 40));   // the wig: three rolled curls over each ear …
    for (const sg of [-1, 1]) for (let i = 0; i < 3; i++) mb.add(nutCurlGeo(0.046 - i * 0.004, 0.0165, 1.7), shade, TRS(sg * (0.172 + 0.004 * i), 0.31 - i * 0.058, 0.012 - i * 0.012, 0.1 * (i - 1), sg * Math.PI / 2, 0));
    for (const [y, R, sc] of [[0.15, 0.05, 1], [0.088, 0.043, 0.95], [0.03, 0.035, 0.9]]) mb.add(nutCurlGeo(R, 0.0165 * sc, 1.7), shade, TRS(0, y, -0.218 - (0.15 - y) * 0.05, 0.12, Math.PI, 0));   // the queue: three rolls falling down his back …
    for (const [y, n, step, R] of [[0.105, 8, 0.31, 0.03]]) for (let i = 0; i < n; i++) { if (i === 3 || i === 4) continue;                                  // … and a row of small curls round the back of the wig, either side of the queue
      const rg = nutRing(y - H.mid), [x, z] = nutRingPt(rg, Math.PI + (i - (n - 1) / 2) * step), ang = Math.atan2(x, z);
      mb.add(nutCurlGeo(R, 0.0115, 1.5), shade, TRS(x * 1.015, y, z * 1.015, 0, ang, 0)); }
    for (const sg of [-1, 1]) { mb.add(GEO.sph(10, 7), K.burg, TRS(sg * 0.035, 0.208, -0.226, 0, 0, sg * 0.3, 0.036, 0.021, 0.011)); mb.add(GEO.sph(8, 6), K.burgD, TRS(sg * 0.035, 0.208, -0.236, 0, 0, sg * 0.3, 0.026, 0.013, 0.004)); }      // the ribbon bow where the queue is tied
    mb.add(GEO.sph(8, 6), K.burgD, TRS(0, 0.207, -0.232, 0, 0, 0, 0.018)); for (const sg of [-1, 1]) mb.add(GEO.capsule(0.0085, 0.065, 2, 5), K.burg, TRS(sg * 0.016, 0.16, -0.234, 0.15, 0, sg * 0.2)); }
  head.add(mb.build()); jaw.add(bb.build());

  /* ===== the shako: a tall black hat with gold lace, a royal crest and a plume of feathers ===== */
  const hat = new THREE.Group(); hat.position.set(0, 0.386, -0.012); hat.rotation.x = -0.05; head.add(hat);
  { const hatMat = mk({ map: TEX.nutHat, vertexColors: true, roughness: 0.55, envMapIntensity: 0.75 });
    const hb = new Batch(hatMat), tg = new Batch(goldM), pb = new Batch(satinM);
    const hg = lathe([[0.176, 0.0], [0.182, 0.014], [0.19, 0.135], [0.2, 0.26], [0.208, 0.32], [0.205, 0.338], [0.0, 0.34]], 40, 16); nutHeightUV(hg, 0, 0.34);
    hb.add(hg, '#ffffff', TRS(0, 0, 0, 0, 0, 0, 1, 1, 0.94));
    hb.add(new THREE.CylinderGeometry(1, 1, 1, 32, 1, false, -1.25, 2.5), '#ffffff', TRS(0, -0.004, 0, 0.2, 0, 0, 0.19, 0.012, 0.27), NUT.FELT);   // the peak: a curved plate of felt, tilted down, edged in gold
    tg.push(TRS(0, -0.004, 0, 0.2, 0, 0));
    { const pts = []; for (let i = 0; i <= 14; i++) { const a = -1.25 + (i / 14) * 2.5; pts.push([Math.sin(a) * 0.19, 0.006, Math.cos(a) * 0.27]); } tg.add(taperTube(pts, () => 1, 22, 4, 0.005), K.gold); }
    tg.pop();
    const band = (y, r, th) => { const t = new THREE.TorusGeometry(r, th, 4, 34); t.rotateX(Math.PI / 2); tg.add(t, K.gold, TRS(0, y, 0, 0, 0, 0, 1, 1, 0.94)); };
    band(0.016, 0.183, 0.0105); band(0.05, 0.186, 0.005); band(0.322, 0.208, 0.01);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; tg.add(GEO.sph(5, 3), K.goldL, TRS(Math.sin(a) * 0.1865, 0.05, Math.cos(a) * 0.1865 * 0.94, 0, 0, 0, 0.0055)); }
    { const cy = 0.165, crestZ = 0.193 * 0.94 + 0.006, sh = [[-0.05, 0.05], [0.05, 0.05], [0.052, 0.0], [0.04, -0.04], [0.0, -0.075], [-0.04, -0.04], [-0.052, 0.0]];   // the royal crest
      tg.add(nutPlate(sh, 0.006, 0.003, 0.18), K.gold, TRS(0, cy, crestZ));
      tg.add(nutPlate(sh.map((p) => [p[0] * 0.78, p[1] * 0.8 - 0.004]), 0.006, 0.0015, 0.18), K.burg, TRS(0, cy, crestZ + 0.006));
      tg.add(starGeo(0.027, 0.012, 0.006, 0.0025), K.goldL, TRS(0, cy - 0.004, crestZ + 0.013));
      tg.add(nutPlate([[-0.034, 0.056], [-0.034, 0.083], [-0.018, 0.07], [0, 0.093], [0.018, 0.07], [0.034, 0.083], [0.034, 0.056]], 0.006, 0.0015, 0.18), K.gold, TRS(0, cy, crestZ));
      for (const x of [-0.034, 0, 0.034]) tg.add(GEO.sph(6, 4), K.goldL, TRS(x, cy + (x ? 0.085 : 0.096), crestZ - x * x * 2.7, 0, 0, 0, 0.0065));
      for (const sg of [-1, 1]) for (let i = 0; i < 6; i++) { const a = i / 5; tg.add(GEO.sph(5, 3), K.gold, TRS(sg * (0.066 + 0.014 * Math.sin(a * 2.2)), cy - 0.05 + a * 0.095, crestZ - 0.012 - Math.pow(0.066, 2) * 2.7, 0, 0, sg * (0.9 - a * 0.9), 0.0145, 0.0062, 0.0045)); } }
    tg.add(lathe([[0.0, 0.0], [0.032, 0.0], [0.038, 0.012], [0.022, 0.04], [0.012, 0.062]], 14, 8), K.gold, TRS(0, 0.32, 0.078));      // the plume: a gold socket and ten feathers
    tg.add(GEO.sph(10, 6), K.goldL, TRS(0, 0.386, 0.078, 0, 0, 0, 0.016));
    for (let k = -3; k <= 3; k++) {                                                                                           // seven broad feathers in a fan, three short ones in front of them
      const len = 0.34 - Math.abs(k) * 0.022 + (k === 0 ? 0.03 : 0), lean = 0.04 + Math.abs(k) * 0.05;
      pb.add(featherGeo(len, 0.062, 0.34, 22, 13), (x, y) => new THREE.Color('#fbf3ea').lerp(new THREE.Color('#b3223f'), smoothstep(0.62, 1.0, y / len) * 0.95), TRS(0, 0.38, 0.078, -lean, k * 0.27, 0));
    }
    for (let k = -1; k <= 1; k++) pb.add(featherGeo(0.2, 0.05, 0.3, 16, 11), (x, y) => new THREE.Color('#fff8f0').lerp(new THREE.Color('#d9566c'), smoothstep(0.6, 1.0, y / 0.2) * 0.9), TRS(0, 0.38, 0.082, -0.3 - Math.abs(k) * 0.05, k * 0.45, 0));
    const dm = satinM.clone(); dm.side = THREE.DoubleSide; const pm = pb.build({ mat: dm }); pm.castShadow = false;
    hat.add(hb.build({ name: 'nut-hat' }), tg.build(), pm); }

  /* ===== arms: a velvet sleeve bent a little at the elbow, a turned-back ivory cuff with gold, a mitten; the hand is where the sword goes ===== */
  const mkArm = (side) => {
    const sh = new THREE.Group(); sh.position.set(side * 0.256, 0.495, 0); body.add(sh);
    const ab = new Batch(satinM), E = TRS(0, -0.225, 0, -0.2, 0, 0);   // E: the elbow's frame, the forearm bent forward
    ab.add(lathe([[0.0, 0.076], [0.062, 0.068], [0.072, 0.03], [0.066, -0.06], [0.06, -0.16], [0.056, -0.225]], 14, 8), (x, y) => col(K.burg, 0.92 + 0.08 * smoothstep(-0.24, 0.07, y)));
    ab.add(GEO.sph(10, 8), K.burg, TRS(0, -0.225, 0, 0, 0, 0, 0.058));
    ab.push(E);
    ab.add(lathe([[0.057, 0.0], [0.054, -0.06], [0.05, -0.12], [0.048, -0.15]], 14, 4), col(K.burg, 0.95));
    ab.add(lathe([[0.047, -0.13], [0.053, -0.155], [0.062, -0.185], [0.058, -0.192], [0.046, -0.166]], 14, 6), K.ivory);   // the turned-back cuff
    ab.add(GEO.torus(0.049, 0.0055, 4, 14), K.gold, TRS(0, -0.148, 0, Math.PI / 2, 0, 0));
    ab.add(GEO.torus(0.058, 0.0045, 4, 14), K.gold, TRS(0, -0.188, 0, Math.PI / 2, 0, 0));
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; ab.add(GEO.sph(4, 3), K.goldL, TRS(Math.sin(a) * 0.0545, -0.17, Math.cos(a) * 0.0545, 0, 0, 0, 0.0048)); }
    ab.add(GEO.sph(10, 8), K.ivory, TRS(0, -0.245, 0.004, 0, 0, 0, 0.045, 0.058, 0.04));                                   // the mitten, with its thumb on the inside
    ab.add(GEO.capsule(0.0175, 0.036, 3, 7), K.ivory, TRS(-side * 0.036, -0.224, 0.022, 0.55, 0, -side * 0.32));
    for (let i = 0; i < 3; i++) ab.add(GEO.cyl(5), K.ivoryD, TRS((i - 1) * 0.0145, -0.282, 0.02, 0.2, 0, 0, 0.0016, 0.026, 0.0016));
    ab.pop();
    sh.add(ab.build());
    const hand = new THREE.Object3D(); hand.position.set(0, -0.463, 0.05); sh.add(hand);
    return { sh, hand };
  };
  const armL = mkArm(1), armR = mkArm(-1);

  /* ===== the sword in his right hand: a slim smallsword with a gold guard, a knuckle-bow, a wrapped grip and a pommel ===== */
  const swb = new Batch(goldM);
  swb.add(GEO.box(), '#dfe5ee', TRS(0, 0, 0.25, 0, 0, 0, 0.019, 0.006, 0.42));                                              // the blade (silver on the metal material): a slim flat shaft …
  swb.add(GEO.cone(4), '#e8edf4', TRS(0, 0, 0.56, Math.PI / 2, 0, 0, 0.0105, 0.2, 0.0035));                                   // … and a long point
  swb.add(GEO.capsule(0.009, 0.14, 3, 6), K.gold, TRS(0, 0, 0.04, 0, 0, Math.PI / 2));
  for (const sx of [-1, 1]) swb.add(GEO.sph(8, 6), K.goldL, TRS(sx * 0.078, 0, 0.04, 0, 0, 0, 0.012));
  { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([0.0, -Math.sin(t * Math.PI) * 0.055, 0.04 - t * 0.14]); } swb.add(taperTube(pts, () => 1, 12, 5, 0.006), K.gold); }
  swb.add(GEO.sph(10, 8), K.gold, TRS(0, 0, -0.1, 0, 0, 0, 0.022));
  swb.add(GEO.cyl(8), '#6a3a32', TRS(0, 0, -0.03, Math.PI / 2, 0, 0, 0.014, 0.1, 0.014));
  for (let i = 0; i < 4; i++) { const t = new THREE.TorusGeometry(0.0145, 0.0028, 4, 8); swb.add(t, K.gold, TRS(0, 0, -0.065 + i * 0.026)); }
  const sword = swb.build({ name: 'nut-sword' }); armR.hand.add(sword); sword.rotation.x = -0.4;

  /* ===== legs: ivory trousers with a gold stripe, tall black boots with a gold cuff and a rosette ===== */
  const mkLeg = (side) => {
    const hip = new THREE.Group(); hip.position.set(side * 0.092, -0.055, 0); body.add(hip);
    const lb = new Batch(satinM);
    lb.add(lathe([[0.0, 0.035], [0.092, 0.035], [0.105, -0.02], [0.1, -0.11], [0.088, -0.25], [0.078, -0.37]], 14, 6), K.trs);
    { const rr = (y) => lerp(0.105, 0.088, clamp((-0.02 - y) / 0.23, 0, 1)) + 0.002;                                     // the gold piping down the outer seam of each leg
      for (const dz of [-0.008, 0.008]) { const pts = []; for (let i = 0; i <= 8; i++) { const y = lerp(-0.012, -0.318, i / 8); pts.push([side * rr(y), y, dz]); } lb.add(taperTube(pts, () => 1, 10, 4, 0.0036), K.gold); } }
    lb.add(lathe([[0.082, -0.32], [0.092, -0.34], [0.092, -0.358], [0.083, -0.4], [0.074, -0.5], [0.06, -0.585]], 14, 6), (x, y) => new THREE.Color(K.boot).lerp(new THREE.Color('#40272c'), smoothstep(-0.4, -0.34, y) * 0.6));
    for (const [y, r, th] of [[-0.34, 0.092, 0.0075], [-0.362, 0.085, 0.0045]]) { const t = new THREE.TorusGeometry(r, th, 4, 14); t.rotateX(Math.PI / 2); lb.add(t, K.gold, TRS(0, y, 0)); }
    lb.add(GEO.sph(8, 6), K.goldL, TRS(0, -0.35, 0.092, 0, 0, 0, 0.012)); lb.add(GEO.sph(6, 4), K.burg, TRS(0, -0.35, 0.102, 0, 0, 0, 0.007));
    lb.add(GEO.sph(12, 8), K.boot, TRS(0, -0.592, 0.058, 0, 0, 0, 0.07, 0.05, 0.135));
    lb.add(GEO.sph(8, 6), '#3a2328', TRS(0, -0.582, 0.135, 0, 0, 0, 0.06, 0.04, 0.058));
    lb.add(GEO.box(), '#2b1a1d', TRS(0, -0.625, -0.045, 0, 0, 0, 0.06, 0.036, 0.055));
    lb.add(GEO.sph(10, 5), '#16090c', TRS(0, -0.63, 0.045, 0, 0, 0, 0.074, 0.012, 0.145));
    hip.add(lb.build());
    return hip;
  };
  const legL = mkLeg(1), legR = mkLeg(-1);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const nut = {
    root, body, head, jaw, armL, armR, legL, legR, sword,
    a: { t: 0, walk: 0, phase: 0, chomp: 0, action: null, at: 0, ad: 0, hop: 0 },
    play(action, dur) { this.a.action = action; this.a.at = 0; this.a.ad = dur; },
    update(dt, speed = 0, doll = false) {
      const a = this.a; a.t += dt;
      a.walk = damp(a.walk, clamp(speed, 0, 1), 8, dt);
      if (a.walk > 0.03) a.phase += dt * (doll ? 12 : 7.5) * (0.5 + a.walk * 0.5);
      const s = Math.sin(a.phase);
      let by = NUT.HIP + Math.sin(a.t * 1.8) * 0.004, lsx = 0, rsx = -0.25, lsz = 0.12, rsz = -0.18, ll = 0, rl = 0, lean = 0;
      if (doll) { by += Math.abs(s) * 0.12 * a.walk; lean = 0.05 * a.walk; }
      else { ll = s * 0.55 * a.walk; rl = -s * 0.55 * a.walk; lsx = -s * 0.35 * a.walk; by += Math.abs(s) * 0.03 * a.walk; }
      a.chomp = Math.max(0, a.chomp - dt);
      let jawOpen = a.chomp > 0 ? Math.abs(Math.sin(a.chomp * 18)) * 0.35 : 0;
      if (a.action) {
        a.at += dt; const k = Math.min(1, a.at / a.ad), env = Math.sin(k * Math.PI);
        if (a.action === 'slash') { rsx = k < 0.35 ? lerp(-0.25, 2.4, Ease.out(k / 0.35)) : lerp(2.4, -1.2, Ease.out(Math.min(1, (k - 0.35) / 0.25))); if (k > 0.8) rsx = lerp(-1.2, -0.25, (k - 0.8) / 0.2); lean = 0.12 * env; }
        if (a.action === 'salute') { rsx = lerp(rsx, -2.2, env); rsz = lerp(rsz, -0.5, env); }
        if (a.action === 'bow') { lean = 0.5 * env; lsx = lerp(lsx, -0.6, env); rsx = lerp(rsx, 0.4, env); }
        if (a.action === 'cheer') { rsx = lerp(rsx, -2.8, env); by += Math.abs(Math.sin(k * Math.PI * 2)) * 0.1; jawOpen = 0.35 * env; }
        if (k >= 1) a.action = null;
      }
      this.body.position.y = by; this.body.rotation.x = lean;
      this.armL.sh.rotation.set(lsx, 0, lsz); this.armR.sh.rotation.set(rsx, 0, rsz);
      this.legL.rotation.x = ll; this.legR.rotation.x = rl;
      this.jaw.rotation.x = jawOpen;
      this.head.rotation.z = Math.sin(a.t * 0.9) * 0.03;
    },
  };
  return nut;
}

/* ---------------- the Mouse King ---------------- */
/* the Mouse King's mantle. It used to be a flat curtain hung 25 cm behind his spine, which is inside his round belly (radius up to 38 cm): the fur came out through the cloth.
   Now it is wrapped round his own back: at every height it stands off his body (read from the same lathe profile) by 3.5 cm under the collar and by up to 11.5 cm at the hem, so it flares like
   a bell, with pleats; it covers his back and stops above his tail, and a roll of ermine runs down both front edges and along the hem. The group hangs from the shoulder line, so when he
   walks the hem swings back (away from him) while the top stays under his ermine collar. */
const KING_TORSO = [[0, -0.2], [0.3, -0.18], [0.38, 0.02], [0.36, 0.28], [0.28, 0.48], [0.16, 0.6], [0, 0.62]];
function kingCape(mat) {
  const rt = lathR(KING_TORSO), NU = 31, NV = 18, yTop = 0.5, yHem = -0.06, hang = 0.52;
  const pt = (u, v, extra = 0) => {
    const y = lerp(yTop, yHem, v), half = lerp(1.12, 1.4, smoothstep(0, 1, v)), phi = u * half;
    const r = rt(y) + 0.035 + 0.08 * Math.pow(v, 1.25) + 0.016 * smoothstep(0.08, 0.5, v) * Math.sin(phi * 6.5) + extra;
    return [Math.sin(phi) * r, y - hang, -Math.cos(phi) * r];
  };
  const pos = [], uv = [], cols = [], idx = [], main = new THREE.Color('#7a1f45'), low = new THREE.Color('#541230'), gold = new THREE.Color('#e0b25c');
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const u = (i / NU) * 2 - 1, v = j / NV;
    pos.push(...pt(u, v)); uv.push(i / NU, v);
    cols.push(Math.abs(Math.abs(u) - 0.9) < 0.022 || Math.abs(v - 0.9) < 0.016 ? gold : main.clone().lerp(low, v * 0.75));   // a thin gold braid inside the ermine
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);   // faces outwards (away from his back)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const cb = new Batch(mat); cb.add(g, (x, y, z, i) => cols[i]);
  const grp = new THREE.Group(); grp.position.y = hang;
  grp.add(cb.build());
  const path = [];
  for (let j = 0; j <= NV; j += 2) path.push(pt(-1, j / NV, 0.012));
  for (let i = 1; i < NU; i += 2) path.push(pt((i / NU) * 2 - 1, 1, 0.012));
  for (let j = NV; j >= 0; j -= 2) path.push(pt(1, j / NV, 0.012));
  const trim = new THREE.Mesh(tubeGeo(path, 0.026, 110, 8), MAT.ermine.clone());
  trim.castShadow = true; grp.add(trim);
  return grp;
}

function buildMouseKing() {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 0.62; root.add(body);
  const furM = MAT.fur.clone(), satM = MAT.satin.clone(), goldM = MAT.gold.clone(), glossM = MAT.gloss.clone();
  satM.side = THREE.DoubleSide;
  const fur = '#8a7c86', furLight = '#d5c8cd', pinkS = '#e8a5b3';
  const fb = new Batch(furM);
  fb.add(lathe([[0, -0.2], [0.3, -0.18], [0.38, 0.02], [0.36, 0.28], [0.28, 0.48], [0.16, 0.6], [0, 0.62]], 30, 16), (x, y, z) => new THREE.Color(fur).lerp(new THREE.Color(furLight), smoothstep(0.05, 0.3, z) * smoothstep(0.55, 0.0, y) * 0.8));
  const torso = fb.build(); body.add(torso);
  // royal cape with ermine collar
  const cape = kingCape(satM); body.add(cape);
  const er = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075, 10, 30), MAT.ermine.clone());
  er.rotation.x = Math.PI / 2; er.position.y = 0.53; er.castShadow = true; body.add(er);
  // head
  const head = new THREE.Group(); head.position.set(0, 0.62, 0.04); body.add(head);
  const hb = new Batch(furM);
  hb.add(GEO.sph(24, 18), (x, y, z) => new THREE.Color(fur).lerp(new THREE.Color(furLight), smoothstep(0.2, 0.9, z) * smoothstep(0.5, -0.6, y) * 0.7), TRS(0, 0.2, 0, 0, 0, 0, 0.27, 0.25, 0.27));
  const snout = lathe([[0, 0], [0.17, 0.0], [0.15, 0.12], [0.09, 0.26], [0.03, 0.33], [0, 0.34]], 20, 12);
  hb.add(snout, (x, y, z) => new THREE.Color(fur).lerp(new THREE.Color(furLight), smoothstep(-0.05, -0.12, z) * 0.0 + 0.25), TRS(0, 0.14, 0.12, Math.PI / 2 - 0.12, 0, 0));
  for (const s of [-1, 1]) {
    hb.add(GEO.cyl(24), fur, TRS(s * 0.24, 0.44, -0.04, Math.PI / 2 - 0.15, 0, s * -0.45, 0.17, 0.035, 0.17));
    hb.add(GEO.cyl(24), pinkS, TRS(s * 0.245, 0.445, -0.02, Math.PI / 2 - 0.15, 0, s * -0.45, 0.12, 0.03, 0.12));
  }
  const headFur = hb.build(); head.add(headFur);
  const eb = new Batch(glossM);
  eb.add(GEO.sph(12, 10), '#1b0f12', TRS(0, 0.17, 0.48, 0, 0, 0, 0.045, 0.04, 0.04));
  for (const s of [-1, 1]) {
    eb.add(GEO.sph(14, 10), '#c41f35', TRS(s * 0.11, 0.28, 0.2, 0, 0, 0, 0.055, 0.06, 0.04));
    eb.add(GEO.sph(8, 6), '#ffffff', TRS(s * 0.1 - 0.015, 0.3, 0.235, 0, 0, 0, 0.016));
    eb.add(GEO.box(), '#3b2a30', TRS(s * 0.11, 0.36, 0.22, 0, 0, s * 0.45, 0.11, 0.025, 0.03));
    for (let w = 0; w < 3; w++) eb.add(GEO.cyl(4), '#f5eef0', TRS(s * 0.17, 0.15 + w * 0.025 - 0.02, 0.38, 0, 0, s * (Math.PI / 2 + (w - 1) * 0.18), 0.004, 0.32, 0.004));
  }
  eb.add(GEO.box(), '#fffaf0', TRS(-0.022, 0.07, 0.39, 0.2, 0, 0, 0.035, 0.06, 0.015));
  eb.add(GEO.box(), '#fffaf0', TRS(0.022, 0.07, 0.39, 0.2, 0, 0, 0.035, 0.06, 0.015));
  head.add(eb.build());
  // crown that carries the stolen stars
  const crown = new THREE.Group(); crown.position.set(0, 0.42, -0.02); head.add(crown);
  const gb = new Batch(goldM);
  gb.add(new THREE.CylinderGeometry(0.17, 0.15, 0.1, 24, 1, true), '#e0b25c', TRS(0, 0, 0));
  gb.add(GEO.torus(0.165, 0.018, 6, 24), '#e0b25c', TRS(0, -0.05, 0, Math.PI / 2, 0, 0));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; gb.add(GEO.cone(6), '#e9c06a', TRS(Math.sin(a) * 0.17, 0.1, Math.cos(a) * 0.17, 0, 0, 0, 0.035, 0.12, 0.035)); gb.add(GEO.sph(8, 6), '#f1d48c', TRS(Math.sin(a) * 0.17, 0.17, Math.cos(a) * 0.17, 0, 0, 0, 0.022)); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; gb.add(GEO.sph(8, 6), i % 2 ? '#3a6ad0' : '#d02a48', TRS(Math.sin(a) * 0.168, 0, Math.cos(a) * 0.168, 0, 0, 0, 0.026)); }
  crown.add(gb.build());
  const crownStars = [];
  for (let i = 0; i < 4; i++) {
    const st = new THREE.Mesh(starGeo(0.07, 0.03, 0.025, 0.012), MAT.starGold);
    const a = -0.9 + i * 0.6;
    st.position.set(Math.sin(a) * 0.19, 0.12, Math.cos(a) * 0.19); st.rotation.y = a;
    crown.add(st); crownStars.push(st);
  }
  // arms & sabre
  const mkArm = (side) => {
    const sh = new THREE.Group(); sh.position.set(side * 0.32, 0.36, 0.02); body.add(sh);
    const ab = new Batch(furM);
    ab.add(GEO.capsule(0.06, 0.22, 4, 10), fur, TRS(0, -0.15, 0));
    ab.add(GEO.sph(10, 8), pinkS, TRS(0, -0.3, 0.02, 0, 0, 0, 0.055, 0.06, 0.05));
    sh.add(ab.build());
    const hand = new THREE.Object3D(); hand.position.y = -0.31; sh.add(hand);
    return { sh, hand };
  };
  const armL = mkArm(1), armR = mkArm(-1);
  const sbb = new Batch(goldM);
  const blade = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; blade.push([0, 0.04 + t * 0.62, Math.sin(t * 1.4) * 0.1]); }
  sbb.add(tubeGeo(blade, 0.02, 20, 4), '#dfe3ea');
  sbb.add(GEO.torus(0.05, 0.012, 6, 14, Math.PI), '#e0b25c', TRS(0, 0.02, 0, 0, Math.PI / 2, 0));
  sbb.add(GEO.cyl(8), '#5a2030', TRS(0, -0.04, 0, 0, 0, 0, 0.02, 0.1, 0.02));
  const sabre = sbb.build(); armR.hand.add(sabre); sabre.rotation.x = 0.6;
  // legs and tail
  const mkLeg = (side) => {
    const hip = new THREE.Group(); hip.position.set(side * 0.16, -0.14, 0.02); body.add(hip);
    const lb = new Batch(furM);
    lb.add(GEO.capsule(0.08, 0.2, 4, 10), fur, TRS(0, -0.17, 0));
    lb.add(GEO.sph(14, 10), pinkS, TRS(0, -0.33, 0.09, 0, 0, 0, 0.09, 0.05, 0.16));
    hip.add(lb.build());
    return hip;
  };
  const legL = mkLeg(1), legR = mkLeg(-1);
  const tail = new THREE.Group(); tail.position.set(0, -0.1, -0.28); body.add(tail);
  const tailSegs = [];
  let parent = tail;
  for (let i = 0; i < 7; i++) {
    const seg = new THREE.Group(); seg.position.set(0, 0, i === 0 ? 0 : -0.13);
    const m = new THREE.Mesh(GEO.capsule(0.03 - i * 0.003, 0.11, 3, 6), furM);
    m.rotation.x = Math.PI / 2; m.position.z = -0.065; m.material = furM;
    m.geometry = GEO.capsule(0.03 - i * 0.003, 0.11, 3, 6);
    seg.add(m); parent.add(seg); parent = seg; tailSegs.push(seg);
  }
  // colour the tail (vertex colours required by the fur material)
  tailSegs.forEach((sg) => { const m = sg.children[0]; const b = new Batch(furM); b.add(m.geometry, pinkS); const built = b.build(); sg.remove(m); built.rotation.copy(m.rotation); built.position.copy(m.position); sg.add(built); });
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const flashMats = [furM, satM, glossM];
  const king = {
    root, body, head, crown, crownStars, armL, armR, legL, legR, tailSegs, cape, flashMats,
    a: { t: 0, walk: 0, phase: 0, mode: 'idle', mt: 0, flash: 0 },
    flash(v) { flashMats.forEach((m) => { m.emissive = m.emissive || new THREE.Color(); m.emissive.setRGB(v, v * 0.85, v * 0.9); }); },
    update(dt, speed = 0) {
      const a = this.a; a.t += dt; a.mt += dt;
      a.walk = damp(a.walk, clamp(speed, 0, 1.5), 8, dt);
      a.phase += dt * (3 + 8 * a.walk);
      const s = Math.sin(a.phase);
      let by = 0.62 + Math.abs(s) * 0.05 * a.walk, lean = 0.08 * a.walk, roll = s * 0.12 * a.walk + Math.sin(a.t * 1.4) * 0.04;
      let rsx = -0.6 + Math.sin(a.t * 2.2) * 0.25, lsx = -0.3 + s * 0.3 * a.walk, rsz = -0.35, lsz = 0.4;
      if (a.mode === 'windup') { lean = -0.3; rsx = -2.6 + Math.sin(a.t * 30) * 0.1; by += 0.06; roll = Math.sin(a.t * 40) * 0.05; }
      if (a.mode === 'charge') { lean = 0.5; rsx = -1.4; }
      if (a.mode === 'dizzy') { roll = Math.sin(a.t * 6) * 0.25; lean = 0.1; rsx = 0.2; this.head.rotation.y = Math.sin(a.t * 5) * 0.4; }
      else this.head.rotation.y = damp(this.head.rotation.y, 0, 6, dt);
      if (a.mode === 'hurt') { lean = -0.4 * Math.max(0, 1 - a.mt * 2); roll = Math.sin(a.mt * 30) * 0.2 * Math.max(0, 1 - a.mt * 2); }
      if (a.mode === 'laugh') { by += Math.abs(Math.sin(a.t * 14)) * 0.05; lean = -0.15; rsx = -2.4; lsz = 1.0; }
      this.body.position.y = by; this.body.rotation.set(lean, 0, roll);
      this.legL.rotation.x = s * 0.6 * a.walk; this.legR.rotation.x = -s * 0.6 * a.walk;
      this.armR.sh.rotation.set(rsx, 0, rsz); this.armL.sh.rotation.set(lsx, 0, lsz);
      this.tailSegs.forEach((sg, i) => { sg.rotation.y = Math.sin(a.t * 3 - i * 0.7) * 0.25; sg.rotation.x = -0.18 + Math.sin(a.t * 2 - i) * 0.05; });
      this.cape.rotation.x = 0.04 + a.walk * 0.15;
      if (a.flash > 0) { a.flash = Math.max(0, a.flash - dt); this.flash(Math.sin(a.flash * 40) > 0 ? 0.6 : 0); if (a.flash === 0) this.flash(0); }
    },
  };
  return king;
}

/* ---------------- mouse soldiers ---------------- */
function buildMouse() {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 0.0; root.add(body);
  const fur = '#958891', light = '#d9ced3';
  const b = new Batch(MAT.fur);
  b.add(GEO.sph(16, 12), (x, y, z) => new THREE.Color(fur).lerp(new THREE.Color(light), smoothstep(0.2, 0.9, z) * 0.7), TRS(0, 0.25, 0, 0, 0, 0, 0.17, 0.2, 0.16));
  b.add(GEO.sph(16, 12), fur, TRS(0, 0.5, 0.04, 0, 0, 0, 0.13, 0.12, 0.13));
  b.add(lathe([[0, 0], [0.1, 0], [0.08, 0.08], [0.04, 0.16], [0, 0.18]], 14, 8), light, TRS(0, 0.47, 0.11, Math.PI / 2 - 0.15, 0, 0));
  b.add(GEO.sph(8, 6), '#e8a5b3', TRS(0, 0.445, 0.29, 0, 0, 0, 0.028));
  for (const s of [-1, 1]) {
    b.add(GEO.cyl(18), fur, TRS(s * 0.11, 0.63, 0, Math.PI / 2 - 0.2, 0, s * -0.4, 0.085, 0.02, 0.085));
    b.add(GEO.cyl(18), '#efb2be', TRS(s * 0.112, 0.632, 0.012, Math.PI / 2 - 0.2, 0, s * -0.4, 0.06, 0.02, 0.06));
    b.add(GEO.sph(8, 6), '#1b0f12', TRS(s * 0.06, 0.54, 0.13, 0, 0, 0, 0.022));
    b.add(GEO.sph(6, 4), '#ffffff', TRS(s * 0.06 - 0.006, 0.55, 0.15, 0, 0, 0, 0.007));
    b.add(GEO.capsule(0.03, 0.12, 3, 8), fur, TRS(s * 0.15, 0.26, 0.08, -1.0, 0, s * 0.3));
    b.add(GEO.sph(10, 8), '#e8a5b3', TRS(s * 0.09, 0.03, 0.06, 0, 0, 0, 0.06, 0.035, 0.09));
  }
  body.add(b.build());
  const m = new Batch(MAT.gold);
  m.add(GEO.hemi(16, 8), '#b9bec8', TRS(0, 0.58, 0.02, -0.15, 0, 0, 0.13, 0.1, 0.13));
  m.add(GEO.cone(8), '#c9ced8', TRS(0, 0.7, 0.0, 0, 0, 0, 0.02, 0.07, 0.02));
  m.add(GEO.cyl(6), '#8a5a3a', TRS(-0.17, 0.3, 0.16, 0.15, 0, 0, 0.012, 0.6, 0.012));
  m.add(GEO.cone(6), '#e2e6ee', TRS(-0.17, 0.62, 0.2, 0.15, 0, 0, 0.025, 0.08, 0.025));
  body.add(m.build());
  const tb = new Batch(MAT.fur);
  const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([Math.sin(t * 3) * 0.08, 0.12 + Math.sin(t * Math.PI) * 0.12, -0.14 - t * 0.38]); }
  tb.add(tubeGeo(pts, 0.018, 16, 5), '#e8a5b3');
  const tail = tb.build(); body.add(tail);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return {
    root, body, tail, a: { t: rnd(0, 5), phase: rnd(0, 5) },
    update(dt, speed) {
      const a = this.a; a.t += dt; a.phase += dt * (6 + 12 * speed);
      this.body.position.y = Math.abs(Math.sin(a.phase)) * 0.06 * clamp(speed, 0.2, 1);
      this.body.rotation.z = Math.sin(a.phase) * 0.1;
      this.tail.rotation.y = Math.sin(a.t * 6) * 0.3;
    },
  };
}

/* ---------------- toy soldiers ---------------- */
function buildSoldier(variant = 0) {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 0.42; root.add(body);
  const coat = variant % 2 ? '#2c4a8a' : '#b02f45', trous = variant % 2 ? '#fbf6ee' : '#2b3767';
  const b = new Batch(MAT.gloss);
  b.add(GEO.cyl(18), coat, TRS(0, 0.2, 0, 0, 0, 0, 0.13, 0.42, 0.11));
  b.add(GEO.box(), '#fbf6ee', TRS(0, 0.22, 0.105, 0, 0, 0.6, 0.03, 0.42, 0.01));
  b.add(GEO.box(), '#fbf6ee', TRS(0, 0.22, 0.105, 0, 0, -0.6, 0.03, 0.42, 0.01));
  b.add(GEO.cyl(16), '#e0b25c', TRS(0, 0.02, 0, 0, 0, 0, 0.135, 0.04, 0.115));
  for (const s of [-1, 1]) { b.add(GEO.cyl(12), '#e0b25c', TRS(s * 0.14, 0.38, 0, 0, 0, s * 0.3, 0.055, 0.02, 0.055)); b.add(GEO.capsule(0.035, 0.22, 3, 8), coat, TRS(s * 0.16, 0.24, 0.0, 0, 0, s * 0.08)); b.add(GEO.sph(8, 6), '#fbf6ee', TRS(s * 0.165, 0.09, 0.0, 0, 0, 0, 0.038)); }
  b.add(GEO.sph(16, 12), '#f6d3b6', TRS(0, 0.53, 0, 0, 0, 0, 0.11, 0.12, 0.1));
  for (const s of [-1, 1]) { b.add(GEO.sph(6, 4), '#1d1418', TRS(s * 0.035, 0.55, 0.095, 0, 0, 0, 0.014)); b.add(GEO.sph(8, 6), '#e9677a', TRS(s * 0.06, 0.51, 0.08, 0, 0, 0, 0.022, 0.018, 0.01)); }
  b.add(GEO.box(), '#1d1418', TRS(0, 0.5, 0.1, 0, 0, 0, 0.05, 0.012, 0.01));
  b.add(GEO.cyl(18, false, 1.1), '#1d1418', TRS(0, 0.75, -0.005, 0, 0, 0, 0.11, 0.3, 0.1));
  b.add(GEO.sph(12, 8), '#1d1418', TRS(0, 0.9, -0.005, 0, 0, 0, 0.12, 0.06, 0.11));
  b.add(GEO.torus(0.105, 0.012, 6, 18), '#e0b25c', TRS(0, 0.47, 0.0, Math.PI / 2 - 0.35, 0, 0));
  b.add(lathe([[0, 0], [0.03, 0.03], [0.03, 0.09], [0, 0.12]], 8, 6), '#e33a52', TRS(0.07, 0.86, 0.04, 0, 0, -0.3));
  b.add(GEO.cyl(6), '#6a3a24', TRS(-0.2, 0.32, 0.03, 0, 0, 0.06, 0.016, 0.62, 0.016));
  b.add(GEO.cyl(6), '#cfd4dc', TRS(-0.21, 0.66, 0.035, 0, 0, 0.06, 0.008, 0.1, 0.008));
  body.add(b.build());
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.06, 0.0, 0); body.add(hip);
    const lb = new Batch(MAT.gloss);
    lb.add(GEO.capsule(0.045, 0.24, 3, 8), trous, TRS(0, -0.17, 0));
    lb.add(GEO.cyl(10), '#1d1418', TRS(0, -0.36, 0.0, 0, 0, 0, 0.05, 0.12, 0.05));
    lb.add(GEO.sph(10, 6), '#1d1418', TRS(0, -0.41, 0.04, 0, 0, 0, 0.05, 0.03, 0.08));
    hip.add(lb.build()); legs.push(hip);
  }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return {
    root, body, legs, a: { t: rnd(0, 3), phase: 0, poke: 0 },
    update(dt, speed) {
      const a = this.a; a.t += dt; a.phase += dt * 9 * speed;
      const s = Math.sin(a.phase);
      this.legs[0].rotation.x = s * 0.6 * Math.min(1, speed); this.legs[1].rotation.x = -s * 0.6 * Math.min(1, speed);
      this.body.position.y = 0.42 + Math.abs(s) * 0.03 * Math.min(1, speed);
      a.poke = Math.max(0, a.poke - dt);
      this.body.rotation.x = Math.sin(a.poke * 10) * 0.25;
    },
  };
}
