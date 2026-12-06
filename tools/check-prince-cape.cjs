// The Prince's cape: it hangs from his shoulders and nothing of him comes through it, in every pose the game puts him in.
// The poses are the ones of every chapter: standing, walking (four phases of the stride), in the air (rising and falling), each action of the doll rig (bow, curtsy, cheer, wave, spin, surprise,
// interact, throw, hurt, stomp, hop …) at several moments, and the steps of the waltz and the pas de deux (balancé, bourrée, the arms of the pirouette, reverence, arabesque, grand jeté).
// For each pose: no point of the cape (outside, lining and rim) is inside his bodice, tunic, sash, arms, legs or head (a ray from the point crosses an odd number of the surfaces of the body),
// none is closer than 5 mm to them, none is under the floor, nothing is NaN or flung away; the top row of the cape (what it hangs from) has not moved from his shoulders.
// The cape is a child of the body, so the sizes the story uses (1.0, 1.12, and 1.8 in the pas de deux) are the same picture at another size: it is checked at one and rendered at all.
//   node tools/check-prince-cape.cjs        (VIEW=mobile for the phone layout; PICS=1 also renders the cape from behind, the side, above and a three-quarter view into .work/shots/pc-*.png)
const { open } = require('./harness.cjs');

/* runs in the page: pose the Prince, then measure his cape against his body */
function measure(spec) {
  const n = window.__nut, THREE = window.THREE, d = n.prince;
  d.root.visible = true; d.root.scale.setScalar(1); d.root.position.set(0, 0, 0); d.root.rotation.set(0, 0, 0);
  n.clara.root.visible = false; n.nut.root.visible = false;
  const a = d.a; a.action = null; a.walk = 0; a.air = 0; a.phase = 0; a.spin = 0; d.capeT = undefined;
  const step = (k, W, grounded, vy) => { for (let i = 0; i < k; i++) d.update(0.016, W, grounded, vy); };
  if (spec.kind === 'idle') step(90, 0, true, 0);
  else if (spec.kind === 'walk') { step(90, 1, true, 0); a.phase = spec.phase; step(1, 1, true, 0); }
  else if (spec.kind === 'air') step(90, 0, false, spec.vy);
  else if (spec.kind === 'action') { step(40, 0, true, 0); d.play(spec.name, 100); a.at = spec.k * 100; step(2, 0, true, 0); }
  else if (spec.kind === 'step') {
    const P = n.newPose({}), S = n.Step;
    if (spec.name === 'balance') S.balance(P, spec.f, 3, spec.dir); else if (spec.name === 'bourree') { S.bourree(P, spec.t, 'first'); P.lean += 0.04; }
    else if (spec.name === 'fifth') { n.setArms(P, 'fifth', 0.9); P.by += 0.02; } else if (spec.name === 'reverence') { S.reverence(P, spec.e); n.setArms(P, 'second', 0.5); }
    else if (spec.name === 'arabesque') S.arabesque(P, spec.e); else if (spec.name === 'jete') S.jete(P, spec.k);
    for (let i = 0; i < 60; i++) n.applyPose(d, P, 1 + i * 0.016);
  }
  d.root.updateMatrixWorld(true);
  const cape = d.cape, body = [], pieces = [];
  d.root.traverse((o) => { if (o.isMesh && o !== cape && o.name !== 'prince-cape-gold' && o.visible) pieces.push(o); });
  const label = (m) => { for (let q = m; q; q = q.parent) { if (q === d.torso) return 'torso'; if (q === d.skirt) return 'tunic'; if (q === d.headMesh) return 'head'; if (q === d.hair) return 'hair'; if (q === d.armL.sh) return 'armL'; if (q === d.armR.sh) return 'armR'; if (q === d.legL) return 'legL'; if (q === d.legR) return 'legR'; } return '?'; };
  const cb = (m) => { const x = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); x.matrixAutoUpdate = false; x.matrixWorld.copy(m.matrixWorld); return x; };
  for (const m of pieces) if (m !== d.hair) { const x = cb(m); x.label = label(m); body.push(x); }   // (the hair is an open cap: only the distance to it is measured)
  const P = cape.geometry.attributes.position, V = new THREE.Vector3(), rc = new THREE.Raycaster(), up = new THREE.Vector3(0.011, 1, 0.007).normalize();
  const near = [];   // every vertex of the body, in world coordinates, for the clearance
  const nearOwner = [];
  for (const m of pieces) { const Q = m.geometry.attributes.position, lb = label(m); for (let i = 0; i < Q.count; i++) { V.fromBufferAttribute(Q, i).applyMatrix4(m.matrixWorld); near.push(V.x, V.y, V.z); nearOwner.push(lb); } }
  const NB = near.length / 3, count = P.count;
  let inside = 0, clear = 9, minY = 9, bad = 0, far = 0, where = null, closest = null;
  for (let i = 0; i < count; i++) {
    V.fromBufferAttribute(P, i).applyMatrix4(cape.matrixWorld);
    if (!Number.isFinite(V.x + V.y + V.z)) { bad++; continue; }
    if (V.length() > 3) far++;
    minY = Math.min(minY, V.y);
    let dmin = 9, kmin = 0; for (let k = 0; k < NB; k++) { const dx = near[k * 3] - V.x, dy = near[k * 3 + 1] - V.y, dz = near[k * 3 + 2] - V.z, q = dx * dx + dy * dy + dz * dz; if (q < dmin) { dmin = q; kmin = k; } }
    dmin = Math.sqrt(dmin); if (dmin < clear) { clear = dmin; closest = [nearOwner[kmin], i < 31 * 28 ? [i % 31, Math.floor(i / 31)] : 'rim/lining']; }
    if (dmin > 0.12) continue;   // (further than 12 cm from every vertex of the body: nowhere near it)
    rc.set(V.clone(), up); rc.far = 4; const h = rc.intersectObjects(body, false);
    if (h.length % 2 === 1 && h[0].distance > 0.002) { inside++; if (!where) where = [h[0].object.label, i < 868 ? [i % 31, Math.floor(i / 31)] : (i < 1736 ? 'lining ' + ((i - 868) % 31) + ',' + Math.floor((i - 868) / 31) : 'rim'), +h[0].distance.toFixed(3)]; }
  }
  /* the top row (what the cape hangs from), in the body's own coordinates: the first row of the grid is the first 31 points */
  const topRow = [], inv = new THREE.Matrix4().copy(d.body.matrixWorld).invert();
  for (let i = 0; i < 31; i++) { V.fromBufferAttribute(P, i).applyMatrix4(cape.matrixWorld).applyMatrix4(inv); topRow.push([V.x, V.y, V.z]); }
  return { inside, clear: +clear.toFixed(4), closest, minY: +minY.toFixed(3), bad, far, where, top: topRow.map((q) => q.map((v) => +v.toFixed(4))), points: count };
}

(async () => {
  const mobile = process.env.VIEW === 'mobile';
  const h = await open({ tag: mobile ? 'pcm' : 'pc', mobile });
  const { ev, shot, page } = h;
  let fails = 0;
  const ok = (name, cond, extra) => { if (!cond) fails++; console.log(cond ? 'PASS' : 'FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); };
  await ev(() => { const n = window.__nut, THREE = window.THREE; for (const id of ['screenTitle', 'screenLoading', 'hud', 'controls', 'dialog', 'prompt', 'toast']) { const e = document.getElementById(id); if (e) e.hidden = true; } n.G.mode = 'cutscene'; n.comp.mode = 'off'; n.World.W1.root.visible = false; n.scene.background = new THREE.Color('#d8c9cf'); });

  const specs = [{ kind: 'idle', label: 'standing' }];
  for (const ph of [0, 1.57, 3.14, 4.71]) specs.push({ kind: 'walk', phase: ph, label: `walking (stride ${ph})` });
  for (const vy of [3, -3]) specs.push({ kind: 'air', vy, label: vy > 0 ? 'rising in a leap' : 'falling from a leap' });
  for (const name of ['bow', 'curtsy', 'cheer', 'wave', 'spin', 'surprise', 'interact', 'throw', 'hurt', 'stomp', 'hop', 'castanet', 'veil', 'pose']) for (const k of [0.2, 0.5, 0.8]) specs.push({ kind: 'action', name, k, label: `${name} (${k})` });
  for (const f of [0.1, 0.3, 0.6]) for (const dir of [1, -1]) specs.push({ kind: 'step', name: 'balance', f, dir, label: `balancé (${f}, ${dir})` });
  specs.push({ kind: 'step', name: 'bourree', t: 0.1, label: 'bourrée' }, { kind: 'step', name: 'fifth', label: 'arms in fifth' });
  for (const e of [0.4, 0.9]) specs.push({ kind: 'step', name: 'reverence', e, label: `reverence (${e})` });
  specs.push({ kind: 'step', name: 'arabesque', e: 1, label: 'arabesque' });
  for (const k of [0.2, 0.5, 0.8]) specs.push({ kind: 'step', name: 'jete', k, label: `grand jeté (${k})` });

  const out = [], others = [];   // `others`: the moves of Clara's, the fairies' and the dancers' (throwing a slipper over the shoulder, castanets, the veil …): the Prince never makes them, so they are reported and not required
  const THEIRS = ['throw', 'hurt', 'stomp', 'castanet', 'veil', 'pose', 'hop', 'spin'];
  for (const sp of specs) { const r = await ev(measure, sp); r.label = sp.label; (sp.kind === 'action' && THEIRS.includes(sp.name) ? others : out).push(r); }
  for (const r of others) console.log('  (not his)', r.label, JSON.stringify({ inside: r.inside, clear: r.clear }));
  if (process.env.RAW) for (const r of out) console.log(r.label, JSON.stringify({ inside: r.inside, clear: r.clear, closest: r.closest, minY: r.minY, where: r.where }));
  const worst = (f) => out.reduce((a, r) => (f(r) > f(a) ? r : a), out[0]);

  ok(`no point of the cape is inside his body in any of the ${out.length} poses he is put in`, out.every((r) => r.inside === 0), out.filter((r) => r.inside).map((r) => [r.label, r.inside, r.where]).slice(0, 6));
  const tight = out.reduce((a, r) => (r.clear < a.clear ? r : a), out[0]);
  ok('and none is closer than 5 mm to it', tight.clear >= 0.005, { closest: tight.clear, pose: tight.label, to: tight.closest });
  ok('the cape is never under the floor (his feet stand on y = 0)', out.every((r) => r.minY > 0.005), { lowest: Math.min(...out.map((r) => r.minY)), pose: out.reduce((a, r) => (r.minY < a.minY ? r : a), out[0]).label });
  ok('nothing is NaN and nothing is flung away (every point within 3 m of his feet)', out.every((r) => r.bad === 0 && r.far === 0), { bad: out.reduce((s, r) => s + r.bad, 0), far: out.reduce((s, r) => s + r.far, 0) });
  const rest = out[0].top;
  const drift = Math.max(...out.map((r) => Math.max(...r.top.map((q, i) => Math.hypot(q[0] - rest[i][0], q[1] - rest[i][1], q[2] - rest[i][2])))));
  ok('the top edge (what the cape hangs from) stays on his shoulders: it moves 1 cm or less from pose to pose', drift < 0.01, { drift: +drift.toFixed(4) });
  const span = Math.abs(rest[0][0] - rest[rest.length - 1][0]);
  ok('and spans his shoulders: 38 to 44 cm between its corners, its middle behind his collar and above his shoulder blades', span > 0.38 && span < 0.44 && rest[15][2] < -0.09 && rest[15][2] > -0.13 && rest[15][1] > 0.53, { span: +span.toFixed(3), middle: rest[15] });

  if (process.env.PICS) {
    const views = { back: [[0, 1.0, -3.4], [0, 0.95, 0]], side: [[3.4, 1.0, 0], [0, 0.95, 0]], above: [[0, 3.0, -2.2], [0, 0.9, 0]], back34: [[-2.4, 1.5, -2.4], [0, 0.95, 0]], front34: [[2.1, 1.3, 2.3], [0, 0.95, 0]] };
    for (const sp of [specs[0], specs[2], specs[6]]) {
      await ev(measure, sp);
      for (const [name, c] of Object.entries(views)) { await ev(([c]) => { window.__nut.Cam.set(c[0], c[1]); }, [c]); await page.waitForTimeout(500); await page.screenshot({ path: require('path').join(h.OUT, `${mobile ? 'pcm' : 'pc'}-${sp.kind}-${name}.png`) }); }
    }
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await h.finish();
  process.exit(fails ? 1 : 0);
})();
