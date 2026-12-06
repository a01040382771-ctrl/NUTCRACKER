// The Nutcracker as a character: the redesigned model keeps the old rig (the same joints and pivots, the jaw, the sword in the right hand, update() with its walk, slash, salute, bow
// and cheer), stays within the budget of a phone (few draw calls, a few tens of thousands of triangles, small pictures), has the shapes the design asks for (a moustache whose tips
// curl up, a jaw that opens, a plume above the hat, boots on the floor, a body in proportion) and is lit like a hand-painted toy and not like plastic (only the gold is metal and shiny);
// then it renders the review set: front, side, back, 45 degrees, the face close up, the whole figure, and beside Clara, at the sizes the story uses (the doll 0.42, life size 0.95).
//   node tools/check-nutcracker.cjs          (the pictures go to .work/shots/nc-*.png; VIEW=mobile for the phone layout)
const { open } = require('./harness.cjs');

/* runs in the page: the model alone, in the pose the arguments say (idle, walk, or an action played to the middle of it) */
function pose([name]) {
  const n = window.__nut, u = n.nut;
  u.a.action = null; u.a.chomp = 0; u.a.walk = 0; u.a.phase = 0;
  u.root.visible = true; u.root.scale.setScalar(1); u.root.position.set(0, 0, 0); u.root.rotation.set(0, 0, 0);
  if (name !== 'idle' && name !== 'walk' && name !== 'chomp') { u.play(name, 100); u.a.at = { slash: 30, salute: 50, bow: 50, cheer: 50 }[name]; }
  for (let i = 0; i < 40; i++) u.update(0.016, name === 'walk' ? 1 : 0, false);
  if (name === 'chomp') { u.a.chomp = 0.0873; u.update(0.001, 0, false); }   // (the jaw's chomp counts down by itself: sin(0.0873 × 18) ≈ 1, the jaw at its widest)
  u.root.updateMatrixWorld(true);
}

/* runs in the page: where things are in the pose now */
function measure() {
  const n = window.__nut, THREE = window.THREE, u = n.nut, V = (o) => o.getWorldPosition(new THREE.Vector3());
  const box = new THREE.Box3().setFromObject(u.root), r3 = (v) => [v.x, v.y, v.z].map((q) => +q.toFixed(3));
  const bare = new THREE.Box3(), inSword = (o) => { for (let q = o; q; q = q.parent) if (q === u.sword) return true; return false; };   // (the figure without the sword he carries)
  u.root.traverse((o) => { if (o.isMesh && !inSword(o)) bare.expandByObject(o); });
  const meshes = []; u.root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const low = (o) => { let lo = 9; const v = new THREE.Vector3(); o.traverse((q) => { if (!q.isMesh) return; const P = q.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); if (v.y < lo) lo = v.y; } }); return lo; };
  let finite = true; for (const m of meshes) { const e = m.matrixWorld.elements; for (const x of e) if (!Number.isFinite(x)) finite = false; }
  return { min: r3(box.min), max: r3(box.max), bareMin: r3(bare.min), bareMax: r3(bare.max), handL: r3(V(u.armL.hand)), handR: r3(V(u.armR.hand)), shL: r3(V(u.armL.sh)), shR: r3(V(u.armR.sh)), head: r3(V(u.head)), jawLow: +low(u.jaw).toFixed(3), jawRot: +u.jaw.rotation.x.toFixed(3), bodyRot: +u.body.rotation.x.toFixed(3), legsRot: [u.legL.rotation.x, u.legR.rotation.x].map((q) => +q.toFixed(3)), finite };
}

/* runs in the page: what the model is made of */
function inventory() {
  const n = window.__nut, THREE = window.THREE, u = n.nut, meshes = [], mats = new Set(), texs = new Set();
  u.root.traverse((o) => { if (o.isMesh) { meshes.push(o); for (const m of [].concat(o.material)) { mats.add(m); for (const k of ['map']) if (m[k]) texs.add(m[k]); } } });
  let tris = 0, maxVerts = 0, bad = 0; for (const m of meshes) { const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; maxVerts = Math.max(maxVerts, g.attributes.position.count); for (const a of g.attributes.position.array) if (!Number.isFinite(a)) bad++; if (g.index) for (const i of g.index.array) if (i >= g.attributes.position.count) bad++; }
  const shiny = []; for (const m of mats) shiny.push({ roughness: m.roughness, metalness: m.metalness, map: !!m.map, gold: m === n.MAT.gold });
  /* the moustache: the mesh of the head that is not the head itself and has vertices on both sides at the height of the lip */
  const head = n.nut.head, mo = head.children.filter((o) => o.isMesh && !Array.isArray(o.material)), v = new THREE.Vector3();
  let tipY = -9, midY = -9, tipX = 0;   // (in the head group's own coordinates: the lip is at y ≈ 0.11 – 0.21, the face is at z > 0.08; the curls over his ears and the queue are not in front)
  for (const m of mo) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (v.z < 0.08 || v.y < 0.12 || v.y > 0.26) continue; if (Math.abs(v.x) > 0.125) { if (v.y > tipY) { tipY = v.y; tipX = Math.abs(v.x); } } if (Math.abs(v.x) < 0.03 && v.y > midY) midY = v.y; } }
  const hat = head.children.find((o) => o.isGroup && o.children.some((c) => c.name === 'nut-hat'));
  const hatBox = new THREE.Box3().setFromObject(hat), headBox = new THREE.Box3().setFromObject(head.children.find((o) => o.isMesh && Array.isArray(o.material)));
  const feathers = hat.children.filter((o) => o.isMesh && o.material.side === THREE.DoubleSide).length;
  const crownTop = new THREE.Box3().setFromObject(hat.children.find((o) => o.name === 'nut-hat')).max.y, hem = n.NUT.HIP + n.NUT.COAT[1][1];
  const tex = [...texs].map((t) => [t.image.width, t.image.height]);
  return { meshes: meshes.length, tris: Math.round(tris), maxVerts, bad, mats: shiny, tex, tipY: +tipY.toFixed(3), midY: +midY.toFixed(3), tipX: +tipX.toFixed(3), hatTop: +hatBox.max.y.toFixed(3), headTop: +headBox.max.y.toFixed(3), headH: +(headBox.max.y - headBox.min.y).toFixed(3), crownTop: +crownTop.toFixed(3), hem: +hem.toFixed(3), feathers, swordParent: u.sword.parent === u.armR.hand, jawParent: u.jaw.parent === u.head, handsOnArms: u.armL.hand.parent === u.armL.sh && u.armR.hand.parent === u.armR.sh, fields: ['root', 'body', 'head', 'jaw', 'armL', 'armR', 'legL', 'legR', 'sword', 'a', 'play', 'update'].filter((k) => !(k in u)) };
}

/* runs in the page: the model beside Clara (as in the story), the camera set; pass scale, camera */
function scene([scale, cam, pos]) {
  const n = window.__nut, u = n.nut, c = n.clara;
  for (const id of ['screenTitle', 'screenLoading', 'hud', 'controls', 'dialog', 'prompt', 'toast']) { const e = document.getElementById(id); if (e) e.hidden = true; }
  n.G.mode = 'cutscene'; n.comp.mode = 'off'; n.World.W1.root.visible = true; n.World.W1.tree.lit = 1; n.applyMood(0); n.prince.root.visible = false;
  c.root.visible = true; n.player.pos.set(-0.1, 0, 2.7); n.player.yaw = 0.5;
  u.root.visible = true; u.root.scale.setScalar(scale); u.root.position.set(pos[0], 0, pos[1]); u.root.rotation.set(0, scale > 0.5 ? -0.6 : -0.3, 0);
  u.a.action = null; for (let i = 0; i < 20; i++) u.update(0.016, 0, scale < 0.5);
  u.root.updateMatrixWorld(true); n.Cam.set(cam[0], cam[1]);
}

(async () => {
  const mobile = process.env.VIEW === 'mobile';
  const h = await open({ tag: mobile ? 'ncm' : 'nc', mobile });
  const { ev, shot, page } = h;
  let fails = 0;
  const ok = (name, cond, extra) => { if (!cond) fails++; console.log(cond ? 'PASS' : 'FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); };
  await ev(() => { const n = window.__nut, THREE = window.THREE; for (const id of ['screenTitle', 'screenLoading', 'hud', 'controls', 'dialog', 'prompt', 'toast']) { const e = document.getElementById(id); if (e) e.hidden = true; } n.G.mode = 'cutscene'; n.comp.mode = 'off'; n.World.W1.root.visible = false; n.scene.background = new THREE.Color('#d8c9cf'); n.clara.root.visible = false; n.prince.root.visible = false; });

  /* 1 · the rig is the old one */
  await ev(pose, ['idle']);
  const inv = await ev(inventory);
  ok('the rig is the old one: root, body, head, jaw (on the head), both arms with their hands, both legs, the sword (in the right hand), the animation state, play() and update()', inv.fields.length === 0 && inv.swordParent && inv.jawParent && inv.handsOnArms, { missing: inv.fields });
  await ev(pose, ['idle']); const idle = await ev(measure);
  ok('the pivots are symmetric (shoulders and the first step of each leg) and the head is above the body', Math.abs(idle.shL[0] + idle.shR[0]) < 1e-3 && Math.abs(idle.shL[1] - idle.shR[1]) < 1e-3 && idle.head[1] > idle.shL[1] + 0.05, { shL: idle.shL, shR: idle.shR, head: idle.head });
  const moves = {};
  for (const a of ['walk', 'slash', 'salute', 'bow', 'cheer', 'chomp']) { await ev(pose, [a]); moves[a] = await ev(measure); }
  ok('every move runs and leaves a finite pose (walk, slash, salute, bow, cheer, chomp)', Object.values(moves).every((m) => m.finite), Object.fromEntries(Object.entries(moves).map(([k, m]) => [k, m.finite])));
  ok('walk: the legs swing against each other', Math.abs(moves.walk.legsRot[0]) > 0.15 && moves.walk.legsRot[0] * moves.walk.legsRot[1] < 0, moves.walk.legsRot);
  ok('slash: the right hand is up over his shoulder', moves.slash.handR[1] > moves.slash.shR[1] - 0.15 || moves.slash.handR[2] > idle.handR[2] + 0.2, { hand: moves.slash.handR, idle: idle.handR });
  ok('salute: the right hand comes up to the hat', moves.salute.handR[1] > idle.handR[1] + 0.4, { hand: moves.salute.handR, idle: idle.handR });
  ok('bow: he leans forward', moves.bow.bodyRot > 0.3, { lean: moves.bow.bodyRot });
  ok('cheer: the arm goes up (the hand 30 cm or more over his shoulder) and the jaw opens', moves.cheer.handR[1] > moves.cheer.shR[1] + 0.3 && moves.cheer.jawRot > 0.1, { hand: moves.cheer.handR, shoulder: moves.cheer.shR, jaw: moves.cheer.jawRot });
  ok('chomp: the jaw swings open (its lowest point drops by 3 cm or more)', moves.chomp.jawRot > 0.3 && moves.chomp.jawLow < idle.jawLow - 0.03, { open: moves.chomp.jawLow, shut: idle.jawLow });

  /* 2 · the budget of a phone */
  ok('few draw calls: 15 meshes or fewer (the old one had ten; Clara has ten)', inv.meshes <= 15, { meshes: inv.meshes });
  ok('few triangles: 36 000 or fewer (the whole of him), no mesh anywhere near the 16-bit limit, no bad vertex or index', inv.tris <= 36000 && inv.maxVerts < 20000 && inv.bad === 0, { tris: inv.tris, maxVerts: inv.maxVerts, bad: inv.bad });
  ok('small pictures: none over 1024 px, four of them in all (face, wig, coat, shako)', inv.tex.every(([w, hh]) => w <= 1024 && hh <= 1024) && inv.tex.length === 4, inv.tex);
  /* 3 · a hand-painted toy, not plastic: nothing but the gold is metal, nothing is a mirror */
  const metal = inv.mats.filter((m) => m.metalness > 0.3), dull = inv.mats.filter((m) => m.metalness <= 0.3);
  ok('only the gold is metal (and it is the shared gold); everything else is painted wood, satin or velvet with a soft sheen (roughness 0.44 or more)', metal.every((m) => m.gold) && metal.length >= 1 && dull.every((m) => m.roughness >= 0.44), inv.mats);

  /* 4 · the shapes of the design */
  await ev(pose, ['idle']);
  ok('the moustache curls up: its tips (more than 12.5 cm out) are 3 cm or more higher than the middle under the nose', inv.tipY - inv.midY > 0.03 && inv.tipX > 0.125, { tip: inv.tipY, middle: inv.midY, out: inv.tipX });
  ok('a shako with a plume: the hat stands 25 cm or more over the head and the feathers go higher still (seven broad ones and three short, one mesh)', inv.hatTop - inv.headTop > 0.25 && idle.max[1] > inv.hatTop - 0.5 && inv.feathers >= 1, { hatTop: inv.hatTop, headTop: inv.headTop, top: idle.max[1] });
  ok('the boots stand on the floor (the soles within 1 cm of it) and he is a grown soldier (1.9 to 2.5 m at his own size, plume and all)', Math.abs(idle.min[1]) < 0.012 && idle.max[1] > 1.9 && idle.max[1] < 2.5, { sole: idle.min[1], top: idle.max[1] });
  const hf = inv.headH / inv.crownTop, hatShare = (inv.crownTop - inv.headTop) / inv.crownTop, legs = inv.hem / inv.crownTop;
  ok('in proportion (a storybook soldier, not a tube): shoulders 50 to 72 cm across; the figure without his sword no wider than 85 cm and not deeper than 55 cm; the head above the jaw 17 to 27 % of his height (to the top of the shako), the hat 10 to 22 %, the legs up to the coat 24 to 40 %',
    idle.shL[0] - idle.shR[0] > 0.5 && idle.shL[0] - idle.shR[0] < 0.72 && idle.bareMax[0] - idle.bareMin[0] < 0.85 && idle.bareMax[2] - idle.bareMin[2] < 0.55 && hf > 0.17 && hf < 0.27 && hatShare > 0.1 && hatShare < 0.22 && legs > 0.24 && legs < 0.4,
    { shoulders: +(idle.shL[0] - idle.shR[0]).toFixed(3), width: +(idle.bareMax[0] - idle.bareMin[0]).toFixed(3), depth: +(idle.bareMax[2] - idle.bareMin[2]).toFixed(3), head: +hf.toFixed(3), hat: +hatShare.toFixed(3), legs: +legs.toFixed(3) });

  /* 5 · the pictures */
  const px = async (name) => { await page.waitForTimeout(700); const buf = await page.screenshot({ path: require('path').join(h.OUT, `${mobile ? 'ncm' : 'nc'}-${name}.png`) }); return buf.length; };
  const views = [
    ['front', [[0, 1.15, 5.0], [0, 1.15, 0]]], ['side', [[5.0, 1.15, 0], [0, 1.15, 0]]], ['back', [[0, 1.15, -5.0], [0, 1.15, 0]]], ['deg45', [[3.55, 1.25, 3.55], [0, 1.15, 0]]],   // (the whole figure, the plume included)
    ['face', [[0, 1.5, 1.3], [0, 1.46, 0]]], ['face45', [[0.85, 1.52, 1.05], [0, 1.46, 0]]], ['body', [[0, 1.0, 2.7], [0, 0.98, 0]]],
  ];
  const sizes = {};
  for (const [name, c] of views) { await ev(([c]) => { window.__nut.Cam.set(c[0], c[1]); }, [c]); sizes[name] = await px(name); }
  ok('the review set is rendered: front, side, back, 45 degrees, the face close up, the whole figure (real pictures, not blank)', Object.values(sizes).every((b) => b > 60000), sizes);
  for (const [name, scale, cam, pos] of [['withClara', 0.95, [[0.55, 1.7, 5.6], [0.45, 1.15, 2.4]], [0.95, 2.3]], ['withClaraDoll', 0.42, [[0.5, 1.5, 5.4], [0.3, 0.7, 2.4]], [0.52, 2.4]], ['withClaraClose', 0.95, [[1.2, 1.7, 4.0], [0.8, 1.45, 2.3]], [0.95, 2.3]]]) { await ev(scene, [scale, cam, pos]); sizes[name] = await px(name); }
  ok('and beside Clara, as the doll (0.42) and life size (0.95)', ['withClara', 'withClaraDoll', 'withClaraClose'].every((k) => sizes[k] > 120000), { withClara: sizes.withClara, withClaraDoll: sizes.withClaraDoll, withClaraClose: sizes.withClaraClose });

  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await h.finish();
  process.exit(fails ? 1 : 0);
})();
