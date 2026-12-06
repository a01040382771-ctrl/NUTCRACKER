// The last scene, measured: does Clara really lie asleep on the settee with the nutcracker in her arms?
// Her head rests on the cushion, her shoulder, hip, legs and skirt rest on the seat, nothing of her is inside the settee; the doll lies against her chest, between
// her arms, not in her and not on her face, and both her hands rest on him; her arms do not pass through him or through her own body; from the scene's camera her
// face, the doll and her hands are seen (the blanket covers none of them) and the blanket covers her from the shoulders to the toes. All of it while she breathes in
// and out, and again (contacts only) as she sits up.
//   node tools/sleep-check.cjs        (VIEW=mobile for the phone layout; SHOTS=1 also renders her from the front, both sides, diagonally and from above;
//                                      SET='{"nut":{"s":0.25}}' tries other values of PalaceEnding.SLEEP)
const { open } = require('./harness.cjs');

/* runs in the page: the ending room as the last act leaves it */
async function setup(set) {
  const n = window.__nut, P = n.Palace, E = n.PalaceEnding;
  n.DEBUG.timeScale = 3;
  for (const id of ['screenTitle', 'screenLoading', 'hud', 'controls', 'dialog', 'prompt', 'toast']) { const e = document.getElementById(id); if (e) e.hidden = true; }
  if (set) { const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) merge(a[k], b[k]); else a[k] = b[k]; } }; merge(E.SLEEP, set); }
  await P.preview(2, innerWidth < innerHeight ? 'showPhone' : 'show', false);
  E.on = true; E.toRoom(P); n.G.mode = 'cutscene';
  return true;
}

/* runs in the page: the pose at "sitting up" k with breath b, measured */
function measure([k, b, full]) {
  const n = window.__nut, THREE = window.THREE, E = n.PalaceEnding, P = n.Palace, W1 = n.World.W1, clara = n.clara, nut = n.nut, SEAT = E.SEAT;
  E.sit = k; E.wake = k > 0 ? 1 : 0;
  E.frame(P, 0.016);
  E.pose(k, P.t, b); E._frame = E.bodyFrame(); E.cloth.update(k, k <= 0 ? b : 0);
  n.scene.updateMatrixWorld(true);
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), r3 = (x) => +x.toFixed(3);
  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const meshes = (root) => { const a = []; root.traverse((o) => { if (o.isMesh && shown(o)) a.push(o); }); return a; };
  const verts = (list, keep) => { const out = []; for (const m of list) { const A = m.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const v = V().fromBufferAttribute(A, i); if (keep && !keep(v, m)) continue; v.applyMatrix4(m.matrixWorld); v.m = m; out.push(v); } } return out; };
  const within = (o, root) => { for (let q = o; q; q = q.parent) if (q === root) return true; return false; };
  const part = (m) => within(m, clara.head) ? 'head' : within(m, clara.armL.sh) ? 'armL' : within(m, clara.armR.sh) ? 'armR' : E.knees.some((K) => within(m, K.hip)) ? 'legs' : within(m, clara.skirt) ? 'skirt' : within(m, clara.torso) ? 'torso' : 'other';
  const claraMeshes = meshes(clara.root), nutMeshes = meshes(nut.root), claraV = verts(claraMeshes), nutV = verts(nutMeshes);
  const zc = W1.settee.pivot.position.z;

  /* 1 · nothing of her (nor of the doll) is inside the settee or the cushion: an upward ray from a point inside crosses an odd number of their surfaces */
  const sofa = [...meshes(W1.settee.pivot), W1.settee.cushion].map((m) => { const d = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); d.matrixAutoUpdate = false; d.matrixWorld.copy(m.matrixWorld); return d; });
  const rc = new THREE.Raycaster(), up = V(0.011, 1, 0.007).normalize();
  const inSofa = (list) => { const r = { n: 0, depth: 0, parts: {} }; for (const v of list) { if (v.y > SEAT + 0.2 && v.z > zc - 0.3) continue; rc.set(v, up); rc.far = 4; const h = rc.intersectObjects(sofa, false); if (h.length % 2 === 1 && h[0].distance > 0.002) { r.n++; r.depth = Math.max(r.depth, h[0].distance); const p = part(v.m); r.parts[p] = (r.parts[p] || 0) + 1; } } r.depth = r3(r.depth); return r; };

  /* 2 · her head on the cushion: the lowest point of the round of her hair (radius 0.272) and the cushion under it */
  const c = E.cap(); rc.set(c.clone(), V(0, -1, 0)); rc.far = 1.5;
  const ph = rc.intersectObject(W1.settee.cushion, false)[0];
  const headGap = ph ? r3(c.y - 0.272 - ph.point.y) : null;

  /* 3 · what rests on the seat: the lowest point of each part */
  const low = {}; for (const v of claraV) { const p = part(v.m); low[p] = Math.min(low[p] === undefined ? 9 : low[p], v.y); }
  for (const p in low) low[p] = r3(low[p]);

  /* her body as a solid (skirt and bodice: a surface of revolution about her spine, the skirt squashed as it lies; the same as the blanket's) */
  const B = E._frame, el = B.m.elements, RT = 80, RV0 = -0.232, RV1 = 0.54, RTAB = E.RTAB;
  const bodyDepth = (v) => {
    const ly0 = el[1] * v.x + el[5] * v.y + el[9] * v.z + el[13], sk = ly0 < 0.27, ly = sk ? (ly0 - B.oy) / B.sy : ly0; if (ly < RV0 || ly > RV1) return -1;
    const lx = el[0] * v.x + el[4] * v.y + el[8] * v.z + el[12], lz = el[2] * v.x + el[6] * v.y + el[10] * v.z + el[14];
    const f = (ly - RV0) / (RV1 - RV0) * RT, q = Math.min(RT - 1, Math.floor(f)), R = RTAB[q] + (RTAB[q + 1] - RTAB[q]) * (f - q);
    const sx = sk ? B.sx : 1, sz = sk ? B.sz : 1, ox = sk ? B.lift : 0;
    return (R - Math.hypot((lx - ox) / sx, lz / sz)) * (sk ? Math.min(sx, sz) : 1);
  };
  /* her face (a sphere of 0.255 in the head mesh's own space) and the round of her hair */
  const hinv = new THREE.Matrix4().copy(clara.headMesh.matrixWorld).invert();
  const faceDepth = (v) => 0.255 - v.clone().applyMatrix4(hinv).length();
  const hairDepth = (v) => 0.272 - v.distanceTo(c);
  /* the doll as a solid, in his body's coordinates (the same measures as buildNutcracker's: NUT.COAT, NUT.OVAL): the coat (an oval lathe, with the two tails behind), the sleeves and mittens,
     the legs and boots, the head (an ellipsoid) and the hat (a cylinder) */
  const s = nut.root.scale.x, ninv = new THREE.Matrix4().copy(nut.body.matrixWorld).invert(), NUT = n.NUT, OV = NUT.OVAL;
  const coatR = (y) => { const C = NUT.COAT; if (y < C[1][1] || y > C[C.length - 1][1]) return -1; let j = 2; while (j < C.length - 1 && C[j][1] < y) j++; const a = C[j - 1], b = C[j]; return a[0] + (b[0] - a[0]) * Math.min(1, Math.max(0, (y - a[1]) / (b[1] - a[1]))); };
  const seg = (p, a, bb, r) => { const ab = bb.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return r - p.distanceTo(a.clone().addScaledVector(ab, t)); };
  const armSegs = (arm) => { const m = new THREE.Matrix4().copy(ninv).multiply(arm.sh.matrixWorld), e = new THREE.Matrix4().copy(m).multiply(new THREE.Matrix4().makeTranslation(0, -0.225, 0)).multiply(new THREE.Matrix4().makeRotationX(-0.2));
    return [[V(0, 0, 0).applyMatrix4(m), V(0, -0.225, 0).applyMatrix4(m), 0.066], [V(0, 0, 0).applyMatrix4(e), V(0, -0.2, 0.004).applyMatrix4(e), 0.056], [V(0, -0.225, 0.004).applyMatrix4(e), V(0, -0.262, 0.004).applyMatrix4(e), 0.048]]; };
  const nA = [armSegs(nut.armL), armSegs(nut.armR)];
  const headM = new THREE.Matrix4().copy(ninv).multiply(nut.head.matrixWorld), headInv = new THREE.Matrix4().copy(headM).invert();
  /* her hand's depth in the doll's coat (positive: pressed in) and, for her arms and body, in any part of him */
  const coatDepth = (v) => { const l = v.clone().applyMatrix4(ninv), R = coatR(l.y); if (R < 0) return -9; return (R - Math.hypot(l.x, l.z / OV)) * Math.min(1, OV) * s; };
  const dollDepth = (v) => {
    const l = v.clone().applyMatrix4(ninv);   // (his body's coordinates, unscaled)
    let d = coatDepth(v) / s;
    if (l.z < 0 && l.y < -0.1 && l.y > -0.35) d = Math.max(d, (0.244 + (0.282 - 0.244) * ((-0.11 - l.y) / 0.24)) - Math.hypot(l.x, l.z / OV));   // the tails
    for (const A of nA) for (const [a, bb, r] of A) d = Math.max(d, seg(l, a, bb, r));
    for (const sx of [-0.092, 0.092]) d = Math.max(d, seg(l, V(sx, -0.055, 0), V(sx, -0.6, 0.03), 0.095));
    const hl = l.clone().applyMatrix4(headInv);   // (the head group's coordinates)
    d = Math.max(d, 1 - Math.hypot(hl.x / 0.176, (hl.y - 0.25) / 0.214, (hl.z + 0.01) / 0.19));   // the head, as an ellipsoid (in units of its own radius: close enough for "is she in it")
    d = Math.max(d, Math.min(0.2 - Math.hypot(hl.x, (hl.z + 0.012) / 0.94), 0.34 - Math.abs(hl.y - 0.556)));   // the hat
    return d * s;
  };

  /* 4 · the doll against her chest: not in her body, not in her face, not floating (his nearest point to her bodice) */
  let dIn = 0, dInN = 0, dGap = 9, fIn = 0, fGap = 9, hrIn = 0;
  for (const v of nutV) { const d = bodyDepth(v); if (d > 0.004) dInN++; dIn = Math.max(dIn, d); dGap = Math.min(dGap, -d); const f = faceDepth(v); fIn = Math.max(fIn, f); fGap = Math.min(fGap, -f); hrIn = Math.max(hrIn, hairDepth(v)); }
  const torsoV = claraV.filter((v) => part(v.m) === 'torso');
  let chest = 9; for (const v of nutV) for (const w of torsoV) { const d = v.distanceToSquared(w); if (d < chest) chest = d; }
  chest = Math.sqrt(chest);

  /* 5 · her hands on him: the points of each hand (the end of the forearm) — the nearest is on his surface (a little pressed in at most) */
  const hand = (arm) => verts(arm.el.children.filter((o) => o.isMesh), (v) => v.y < -0.13);
  const handInfo = (arm) => { let near = 9, sink = 0; for (const v of hand(arm)) { let dn = 9; for (const w of nutV) { const q = v.distanceToSquared(w); if (q < dn) dn = q; } near = Math.min(near, Math.sqrt(dn)); sink = Math.max(sink, coatDepth(v)); } return { gap: r3(near), sink: r3(Math.max(0, sink)) }; };
  /* 6 · her arms: not through the doll (beyond the hands), not through her own body (beyond the shoulder), not through her face */
  const armInfo = (arm) => {
    const S = arm.sh.getWorldPosition(V()); let doll = 0, body = 0, face = 0;
    for (const v of verts(meshes(arm.sh))) { if (v.distanceTo(S) > 0.13) body = Math.max(body, bodyDepth(v)); face = Math.max(face, faceDepth(v)); /* (the sleeve's inner side overlaps her side as it does when she stands: from the elbow on) */ if (!(v.m.parent === arm.el && v.clone().applyMatrix4(new THREE.Matrix4().copy(arm.el.matrixWorld).invert()).y < -0.13)) doll = Math.max(doll, dollDepth(v)); }
    return { doll: r3(doll), body: r3(body), face: r3(face) };
  };

  const out = {
    k, b,
    sofa: inSofa(claraV), dollSofa: inSofa(nutV).n,
    headGap, low,
    doll: { inBody: r3(dIn), inBodyN: dInN, gapBody: r3(dGap), chest: r3(chest), inFace: r3(fIn), faceGap: r3(fGap), inHair: r3(hrIn) },
    handL: handInfo(clara.armL), handR: handInfo(clara.armR),
    armL: armInfo(clara.armL), armR: armInfo(clara.armR),
  };

  if (full) {
    /* 7 · from the camera of the scene: are her face, the doll's face and her hands seen (and in the frame)? */
    const cam = n.camera, C = E.camAt(k > 0 ? 'wake' : 'sleep');
    cam.position.set(...C[0]); cam.lookAt(V(...C[1])); cam.updateMatrixWorld(true);
    const all = meshes(n.scene).filter((m) => !m.isInstancedMesh && !(m.material && m.material.transparent));
    const first = (p) => { const d = p.clone().sub(cam.position), L = d.length(); rc.set(cam.position.clone(), d.normalize()); rc.far = L + 0.05; const h = rc.intersectObjects(all, false); return { h: h[0], L }; };
    const inFrame = (p) => { const q = p.clone().project(cam); return Math.abs(q.x) < 0.97 && Math.abs(q.y) < 0.97 && q.z < 1; };
    const look = (pts, mine) => { let seen = 0, tot = 0, frame = 0, cloth = 0; for (const p of pts) { tot++; if (inFrame(p)) frame++; const { h, L } = first(p); if (h && mine(h.object) && h.distance > L - 0.04) seen++; if (h && within(h.object, E.blanket)) cloth++; } return { seen, tot, frame, cloth }; };
    const face = [];
    for (const a of [-0.45, 0, 0.45]) for (const bb of [-0.35, -0.15, 0.05]) { /* (the lower part of her face: the forehead is under her fringe) */ const p = V(a, bb, 1).normalize().multiplyScalar(0.255).applyMatrix4(clara.headMesh.matrixWorld); const nrm = p.clone().sub(clara.headMesh.getWorldPosition(V())).normalize(); if (nrm.dot(cam.position.clone().sub(p).normalize()) > 0.15) face.push(p); }
    const dollFace = []; for (const a of [-0.07, 0, 0.07]) for (const y of [0.16, 0.24, 0.3]) dollFace.push(V(a, y, 0.175).applyMatrix4(nut.head.matrixWorld));
    const handPt = (arm) => { const p = V(0, -0.175, 0.005).applyMatrix4(arm.el.matrixWorld); return [p.clone().addScaledVector(cam.position.clone().sub(p).normalize(), 0.03)]; };
    out.view = {
      face: look(face, (o) => o === clara.headMesh),
      doll: look(dollFace, (o) => within(o, nut.root)),
      handL: look(handPt(clara.armL), (o) => within(o, clara.armL.sh)),
      handR: look(handPt(clara.armR), (o) => within(o, clara.armR.sh)),
    };
    /* 8 · the blanket from above: between her shoulders and her toes, how much of her body (skirt, legs, bodice) is seen from straight above */
    if (k <= 0) {
      const A = E.rest.anchors, down = V(0, -1, 0); let bare = 0, tot = 0; const bareAt = [];
      const top = meshes(n.scene).filter((m) => within(m, clara.root) || within(m, nut.root) || within(m, E.blanket));
      /* from her waist to her toes: nothing of her skirt, hips or legs is seen from above (the blanket lies over all of it) */
      for (let x = A.waistX + 0.02; x < A.toesX; x += 0.03) for (let z = A.spineZ - 0.4; z < A.spineZ + 0.45; z += 0.03) {
        rc.set(V(x, 3, z), down); rc.far = 3; const h = rc.intersectObjects(top, false)[0]; if (!h) continue;
        const p = within(h.object, clara.root) ? part(h.object) : 'x';
        tot++; if (p === 'torso' || p === 'skirt' || p === 'legs') { bare++; if (bareAt.length < 4) bareAt.push([+x.toFixed(2), +z.toFixed(2), p]); }
      }
      /* between her shoulders and her waist the blanket is drawn up at her back and down to her waist in front, so that her arms, the doll and her hands are out; what is seen of her there is her bodice only */
      let other = 0;
      for (let x = A.shoulderX - 0.05; x < A.waistX; x += 0.03) for (let z = A.spineZ - 0.4; z < A.spineZ + 0.45; z += 0.03) {
        rc.set(V(x, 3, z), down); rc.far = 3; const h = rc.intersectObjects(top, false)[0]; if (!h) continue;
        const p = within(h.object, clara.root) ? part(h.object) : 'x'; if (p === 'skirt' || p === 'legs') other++;
      }
      out.cover = { bare, tot, bareAt, otherSkirtLegs: other };
    }
  }
  return out;
}

/* runs in the page: renders the scene from a camera (pos, target) */
function look([pos, tgt]) { const n = window.__nut; n.Cam.set(pos, tgt); }

module.exports = { setup, measure };
if (require.main === module) (async () => {
  const mobile = process.env.VIEW === 'mobile';
  const h = await open({ tag: mobile ? 'sleepm' : 'sleep', mobile });
  const { ev, shot, page } = h;
  let fails = 0;
  const ok = (name, cond, extra) => { if (!cond) fails++; console.log(cond ? 'PASS' : 'FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); };
  await ev(setup, process.env.SET ? JSON.parse(process.env.SET) : null);
  const asleep = [await ev(measure, [0, 0, true]), await ev(measure, [0, 1, true])];
  const up = [];
  for (const k of [0.25, 0.5, 0.75, 1]) up.push(await ev(measure, [k, 0, k === 1]));
  if (process.env.RAW) for (const r of [...asleep, ...up]) console.log(JSON.stringify(r));

  const A = asleep;
  ok('nothing of her is inside the settee or the cushion (asleep, breathing in and out)', A.every((r) => r.sofa.n === 0), A.map((r) => r.sofa));
  ok('nor of the doll', A.every((r) => r.dollSofa === 0), A.map((r) => r.dollSofa));
  ok('her head rests on the cushion (the round of her hair on it, within 1 cm)', A.every((r) => r.headGap !== null && r.headGap > -0.004 && r.headGap < 0.01), A.map((r) => r.headGap));
  ok('her shoulder, her legs and her skirt rest on the seat (their lowest points at the seat, within 1.2 cm)', A.every((r) => [Math.min(r.low.torso, r.low.armR), r.low.legs, r.low.skirt].every((q) => q > 0.726 && q < 0.742) && r.low.torso < 0.78), A.map((r) => r.low));
  ok('the doll is not inside her body (bodice, skirt)', A.every((r) => r.doll.inBody < 0.006), A.map((r) => [r.doll.inBody, r.doll.inBodyN]));
  ok('the doll lies against her (his nearest point to her bodice and skirt within 2 cm: not floating)', A.every((r) => r.doll.gapBody < 0.02 && r.doll.gapBody > -0.004), A.map((r) => r.doll.gapBody));
  ok('the doll is not on her face: 1.5 cm or more between him and her face and hair', A.every((r) => r.doll.faceGap > 0.015 && r.doll.inHair <= 0), A.map((r) => [r.doll.faceGap, r.doll.inHair]));
  ok('both her hands rest on him (touching his coat or his sleeve, pressed into the soft doll 1.5 cm at most)', A.every((r) => [r.handL, r.handR].every((q) => q.gap < 0.01 && q.sink < 0.015)), A.map((r) => [r.handL, r.handR]));
  ok('her arms do not pass through him', A.every((r) => r.armL.doll < 0.006 && r.armR.doll < 0.006), A.map((r) => [r.armL.doll, r.armR.doll]));
  ok('her arms do not pass through her own body (from the elbow on) or her face', A.every((r) => r.armL.body < 0.015 && r.armR.body < 0.015 && r.armL.face <= 0 && r.armR.face <= 0), A.map((r) => [r.armL, r.armR]));
  const v = A[0].view;
  ok('from the scene\'s camera her face is seen, in the frame, nothing over it', v.face.seen === v.face.tot && v.face.frame === v.face.tot && v.face.tot >= 5, v.face);
  ok('and the doll\'s face', v.doll.seen >= v.doll.tot - 1 && v.doll.frame === v.doll.tot && v.doll.cloth === 0, v.doll);
  ok('and her hands on him (at least one seen, none under the blanket)', (v.handL.seen + v.handR.seen) >= 1 && v.handL.cloth + v.handR.cloth === 0 && v.handL.frame + v.handR.frame === 2, [v.handL, v.handR]);
  ok('the blanket covers her from the waist to the toes (nothing of her skirt, hips or legs is seen from above) and next to nothing of them is seen above the waist either', A[0].cover.bare === 0 && A[0].cover.otherSkirtLegs <= 6, A[0].cover);   // (at most a few cm² of the skirt's waist ruffle may show at the blanket's edge)
  ok('as she sits up the doll stays in her arms: not in her body or face, her hands on him (at the end: 4 cm clear of her face, within 4 cm of her body)', up.every((r) => r.doll.inBody < 0.006 && r.doll.faceGap > 0.015 && r.handL.gap < 0.012 && r.handR.gap < 0.012 && r.handL.sink < 0.02 && r.handR.sink < 0.02) && up[3].doll.faceGap > 0.03 && up[3].doll.gapBody < 0.04, up.map((r) => ({ k: r.k, inBody: r.doll.inBody, face: r.doll.faceGap, body: r.doll.gapBody, hands: [r.handL, r.handR] })));
  ok('as she sits up nothing of her or of the doll goes into the settee (her skirt and legs rest on the seat, her head leaves the cushion)', up.every((r) => r.sofa.n <= 3 && r.dollSofa === 0) && up[3].sofa.n === 0 && up[3].low.legs > 0.72, up.map((r) => [r.k, r.sofa.n, r.dollSofa, r.low.legs]));
  const w = up[up.length - 1].view;
  ok('sitting, from the camera: her face and the doll\'s face are seen', w.face.seen === w.face.tot && w.doll.seen >= w.doll.tot - 1, [w.face, w.doll]);

  if (process.env.SHOTS) {
    await ev(measure, [0, 0.5, false]);
    const zc = -2.75;
    const views = {
      game: null,
      front: [[-0.35, 1.0, zc + 2.2], [-0.35, 0.92, zc]],
      head: [[-2.4, 1.25, zc - 0.05], [-0.4, 0.92, zc - 0.05]],
      feet: [[1.9, 1.3, zc + 0.2], [-0.4, 0.92, zc - 0.05]],
      diagL: [[-1.6, 1.75, zc + 1.6], [-0.5, 0.95, zc]],
      diagR: [[1.2, 1.85, zc + 1.7], [-0.4, 0.95, zc]],
      top: [[-0.35, 2.75, zc + 0.35], [-0.35, 0.9, zc]],
      face: [[-0.5, 1.2, zc + 0.95], [-0.78, 1.0, zc]],
      backTop: [[-0.45, 2.7, zc - 1.2], [-0.45, 0.9, zc - 0.1]],   // (from behind and above, over the backrest)
    };
    for (const [name, c] of Object.entries(views)) {
      await ev(([c]) => { const n = window.__nut, E = n.PalaceEnding; const C = c || E.camAt('sleep'); n.Cam.set(C[0], C[1]); }, [c]);
      await page.waitForTimeout(1200); await shot(name);
    }
    for (const k of [0.5, 1]) { await ev(measure, [k, 0, false]); await ev(() => { const n = window.__nut, E = n.PalaceEnding; const C = E.camAt('wake'); n.Cam.set(C[0], C[1]); }); await page.waitForTimeout(1200); await shot('sit' + k); }
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await h.finish();
  process.exit(fails ? 1 : 0);
})();
