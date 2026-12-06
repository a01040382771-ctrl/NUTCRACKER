// Chapter V ending: the dream scatters, the mansion comes back with the pink settee carried in front of the tree, Clara asleep on her side on the settee, her head on the blue cushion,
// the nutcracker in her arms and a blanket over her; the camera comes down, she wakes and sits up with him in her arms, the dialogue, the final card,
// and everything put back where the story had it when the gala is left (the settee, its cushion, Clara's legs, skirt and hair, the nutcracker). tools/sleep-check.cjs and
// tools/blanket-check.cjs measure the pose and the cloth; this one plays the scene through.
const { open } = require('./harness.cjs');
(async () => {
  const h = await open({ tag: process.env.VIEW === 'mobile' ? 'end5m' : 'end5', mobile: process.env.VIEW === 'mobile' });
  const { ev, shot, until, page } = h;
  let fails = 0;
  const ok = (name, cond, extra) => { if (!cond) fails++; console.log(cond ? 'PASS' : 'FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); };

  /* the room as the story has it before the gala */
  const before = await ev(() => {
    const n = window.__nut, S = n.World.W1.settee;
    const hs = (a) => { let t = 0; for (let i = 0; i < a.length; i += 7) t += a[i] * (1 + (i % 5)); return +t.toFixed(4); };
    return { sofa: [S.pivot.position.x, S.pivot.position.z].map((v) => +v.toFixed(2)), sofaYaw: S.pivot.rotation.y, tree: n.World.W1.tree.lit, claraS: n.clara.root.scale.x, claraY: n.clara.root.position.y, nutS: n.nut.root.scale.x, claraVis: n.clara.root.visible, nutVis: n.nut.root.visible, princeVis: n.prince.root.visible, princeS: n.prince.root.scale.x, princeY: n.prince.root.position.y, children: n.scene.children.length,
      cushion: { verts: S.cushion.geometry.attributes.position.count, inner: S.cushion.parent === S.inner, pos: [S.cushion.position.x, S.cushion.position.y, S.cushion.position.z].map((v) => +v.toFixed(3)), rz: +S.cushion.rotation.z.toFixed(3), scale: S.cushion.scale.x },
      hair: hs(n.clara.hair.geometry.attributes.position.array), legs: [n.clara.legL.children.length, n.clara.legR.children.length, n.clara.legL.children[0].visible], skirt: [n.clara.skirt.scale.x, n.clara.skirt.scale.y, n.clara.skirt.scale.z, n.clara.skirt.position.y], sword: +n.nut.sword.rotation.x.toFixed(2) };
  });
  ok('before the gala the settee stands in its corner (as a piece of its own), the tree is dark', before.sofa[0] === -12.15 && before.sofa[1] === 2.6 && before.sofaYaw === 0 && before.tree === 0, before);

  /* the ending on its own, as the last act hands over to it: three finished acts, the whole gala.
     Act III leaves the stage with the pas de deux finished and the Prince still standing on the dais (finT far in the past: the stage keeps showing the pair at their bow) */
  const left = await ev(async () => {
    const n = window.__nut, P = n.Palace;
    n.DEBUG.timeScale = 3;
    await P.preview(2, innerWidth < innerHeight ? 'showPhone' : 'show', false);
    n.PalaceFinale.finT = -1000;
    await new Promise((res) => { const f = () => (n.prince.root.visible ? res() : setTimeout(f, 100)); f(); });
    const q = n.prince.root;
    P.only = -1; P.results = [{ stars: 3 }, { stars: 2 }, { stars: 3 }]; P.galaT = 150; P.showing = true; n.G.mode = 'cutscene';
    P.shot = P.snapshot(); n.PalaceEnding.play(P);
    return { vis: q.visible, pos: [q.position.x, q.position.y, q.position.z].map((v) => +v.toFixed(2)), s: +q.scale.x.toFixed(2) };
  });
  ok('as act III ends the Prince is on the dais at full size (the state the last scene has to clear)', left.vis && left.s === 1.8 && left.pos[1] > 0.3, left);
  await until(() => window.__nut.G.phase === 'ending' && window.__nut.Palace.ending && window.__nut.World.W1.root.visible, 240000, 'the mansion is shown');
  await page.waitForTimeout(600);
  /* the figures of the dream (the Prince, the Sugar Plum Fairy, the leaders, the dancers, the king, the big nutcracker fairy) that are on show */
  const strangers = () => ev(() => {
    const n = window.__nut, P = n.Palace, out = [];
    for (const k of ['prince', 'fairyBig', 'king']) if (n[k].root.visible) out.push(k);
    if (P.fairy.root.visible) out.push('sugarFairy');
    for (const id in P.leaders) if (P.leaders[id].root.visible) out.push('leader:' + id);
    for (const id in P.crowds) if (P.crowds[id].group.visible) out.push('crowd:' + id);
    return out;
  });
  const room = await ev(() => {
    const n = window.__nut, S = n.World.W1.settee, P = n.Palace, E = n.PalaceEnding;
    const THREE = window.THREE, B = n.clara.body, ax = (v) => new THREE.Vector3(...v).transformDirection(B.matrixWorld), hc = n.clara.headMesh.getWorldPosition(new THREE.Vector3()), C = S.cushion.position;
    return { mansion: n.World.W1.root.visible, stage: P.W.root.visible, chapter: n.G.chapter, mode: n.G.mode, sofa: [S.pivot.position.x, S.pivot.position.z].map((v) => +v.toFixed(2)), sofaYaw: +S.pivot.rotation.y.toFixed(2), tree: n.World.W1.tree.lit,
      clara: n.clara.root.visible, spineUp: +ax([0, 1, 0]).y.toFixed(2), leftUp: +ax([1, 0, 0]).y.toFixed(2), frontZ: +ax([0, 0, 1]).z.toFixed(2), claraPos: [n.clara.root.position.x, n.clara.root.position.y, n.clara.root.position.z].map((v) => +v.toFixed(2)), nut: n.nut.root.visible, nutS: +n.nut.root.scale.x.toFixed(2),
      head: [hc.x, hc.y, hc.z].map((v) => +v.toFixed(2)), cushion: [C.x, C.y, C.z].map((v) => +v.toFixed(2)), cushionFlat: +S.cushion.rotation.z.toFixed(2), cushionFree: S.cushion.parent === n.scene, knees: E.knees && E.knees.every((K) => K.thigh.parent === K.hip && !K.orig.visible),
      nutToChest: +n.nut.root.getWorldPosition(new THREE.Vector3()).distanceTo(n.clara.body.getWorldPosition(new THREE.Vector3())).toFixed(2),
      blanket: !!E.blanket && E.blanket.visible && !!E.blanket.parent, camY: +n.camera.position.y.toFixed(1), music: n.Sound.current || '' };
  });
  ok('the mansion is back and the gala\'s stage is away; the settee has been carried in front of the tree and turned to face the room; the tree is lit', room.mansion && !room.stage && room.chapter === 5 && room.mode === 'cutscene' && Math.abs(room.sofa[0]) < 0.01 && Math.abs(room.sofa[1] - -2.75) < 0.01 && Math.abs(room.sofaYaw - -1.57) < 0.02 && room.tree === 1, room);
  ok('Clara lies on her side on the settee (her spine along the seat, her left side up, her front to the room), her head on the blue cushion, with the nutcracker in her arms and a blanket over her',
    room.clara && Math.abs(room.spineUp) < 0.5 && room.leftUp > 0.6 && room.frontZ > 0.5 && room.claraPos[1] > 0.7 && room.claraPos[1] < 1.0 && Math.abs(room.claraPos[2] - -2.85) < 0.3 && Math.abs(room.claraPos[0]) < 1.6
      && Math.hypot(room.head[0] - room.cushion[0], room.head[2] - room.cushion[2]) < 0.15 && room.head[1] > room.cushion[1] && room.cushion[1] < 0.8 && Math.abs(room.cushionFlat - 1.57) < 0.02 && room.cushionFree && room.knees
      && room.nut && room.nutS === 0.21 && room.nutToChest < 0.4 && room.blanket, room);
  const s1 = await strangers();
  ok('nobody from the dream is left in the room: no Prince, no Sugar Plum Fairy, no leaders, no dancers', s1.length === 0, s1);
  await shot('1-room');
  await until(() => document.getElementById('dlgText') && /호두까기 인형을 꼭 안은/.test(document.getElementById('dlgText').textContent), 240000, 'the first line');
  await page.waitForTimeout(300);
  const s2 = await strangers();
  ok('still nobody in front of Clara while she sleeps (the Prince in particular is gone)', s2.length === 0, s2);
  await shot('2-sleeping');
  const lines = [];
  const seen = await (async () => {
    const t0 = Date.now(); let last = '';
    while (Date.now() - t0 < 300000) {
      await ev(() => { const n = window.__nut; if (n.UI.dlg.open) { n.UI.advance(); n.UI.advance(); } });
      const txt = await ev(() => (document.getElementById('dlgText') || {}).textContent || '');
      if (txt && txt !== last && !/호두까기 인형을 꼭 안은/.test(txt) && !lines.includes(txt)) { lines.push(txt); }
      const sit = await ev(() => window.__nut.PalaceEnding.sit);
      if (sit > 0.9 && !seen_sit) { seen_sit = true; await shot('3-sitting'); }
      if (await ev(() => window.__nut.G.mode === 'clear')) return true;
      last = txt; await page.waitForTimeout(150);
    }
    return false;
  })();
  var seen_sit;
  ok('she wakes, sits up and the story goes on to the card', seen && lines.length >= 3, { lines: lines.length });
  const sat = await ev(() => { const n = window.__nut, THREE = window.THREE, q = n.clara.root.quaternion, up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), fr = new THREE.Vector3(0, 0, 1).applyQuaternion(q), E = n.PalaceEnding, zc = n.World.W1.settee.pivot.position.z;
    return { sit: E.sit, up: +up.y.toFixed(3), front: +fr.z.toFixed(2), y: +n.clara.root.position.y.toFixed(2), z: +(n.clara.root.position.z - zc).toFixed(2), nut: +n.nut.root.getWorldPosition(new THREE.Vector3()).distanceTo(n.clara.body.getWorldPosition(new THREE.Vector3())).toFixed(2), blanket: E.blanket.visible }; });
  ok('at the end she sits up on the seat, facing the room, the nutcracker in her arms, the blanket in her lap', sat.sit === 1 && sat.up > 0.99 && sat.front > 0.98 && sat.y > 0.3 && sat.y < 0.5 && Math.abs(sat.z - -0.12) < 0.02 && sat.nut < 0.45 && sat.blanket, sat);
  const s3 = await strangers();
  ok('and nobody else is in the room when she sits up', s3.length === 0, s3);
  const clr = await ev(() => { const n = window.__nut, q = (id) => document.getElementById(id); return { kicker: q('clrKicker').textContent, title: q('clrTitle').textContent, stats: [...document.querySelectorAll('#clrStats div')].map((d) => [d.children[0].textContent, d.children[1].textContent]), saved: n.Save.data.done.palace, unlock: q('clrUnlock').textContent }; });
  ok('the final card: the chapter ends, one line for each act with its stars, the result saved', clr.kicker === '제5장 · 이야기 끝' && clr.title === '꿈에서 깨어나다' && clr.stats.length === 3 && clr.stats[0][1] === '★★★' && clr.stats[1][1] === '★★☆' && clr.stats[2][1] === '★★★' && clr.saved && clr.saved.stars === 8 && clr.saved.max === 9 && /클라라의 크리스마스 이야기/.test(clr.unlock), clr);
  await shot('4-card');

  /* leaving puts everything back where the story had it */
  await ev(() => { document.getElementById('btnClearMap').click(); });
  await page.waitForTimeout(900);
  const back = await ev(() => {
    const n = window.__nut, S = n.World.W1.settee;
    const hs = (a) => { let t = 0; for (let i = 0; i < a.length; i += 7) t += a[i] * (1 + (i % 5)); return +t.toFixed(4); };
    return { sofa: [S.pivot.position.x, S.pivot.position.z].map((v) => +v.toFixed(2)), sofaYaw: S.pivot.rotation.y, tree: n.World.W1.tree.lit, claraS: n.clara.root.scale.x, claraRx: +n.clara.root.rotation.x.toFixed(3), claraOrder: n.clara.root.rotation.order, nutS: n.nut.root.scale.x, nutOrder: n.nut.root.rotation.order,
      cushion: { verts: S.cushion.geometry.attributes.position.count, inner: S.cushion.parent === S.inner, pos: [S.cushion.position.x, S.cushion.position.y, S.cushion.position.z].map((v) => +v.toFixed(3)), rz: +S.cushion.rotation.z.toFixed(3), scale: S.cushion.scale.x },
      hair: hs(n.clara.hair.geometry.attributes.position.array), legs: [n.clara.legL.children.length, n.clara.legR.children.length, n.clara.legL.children[0].visible], skirt: [n.clara.skirt.scale.x, n.clara.skirt.scale.y, n.clara.skirt.scale.z, n.clara.skirt.position.y], sword: +n.nut.sword.rotation.x.toFixed(2), princeVis: n.prince.root.visible, princeS: n.prince.root.scale.x, princeY: n.prince.root.position.y, children: n.scene.children.length, gift: [n.World.W1.props.gift.grp.position.x, n.World.W1.props.gift.grp.position.z], giftOn: n.World.W1.props.gift.col.on, blanket: n.PalaceEnding.blanket ? !!n.PalaceEnding.blanket.parent : false, ending: n.Palace.ending, on: n.PalaceEnding.on };
  });
  ok('leaving the gala: the settee is back in its corner with its blue cushion, the tree dark again, Clara (legs, skirt, hair), the nutcracker and the Prince as they were, the blanket gone', back.sofa[0] === -12.15 && back.sofa[1] === 2.6 && back.sofaYaw === 0 && back.tree === 0 && back.claraS === before.claraS && Math.abs(back.claraRx) < 0.001 && back.claraOrder === 'XYZ' && back.nutS === before.nutS && back.nutOrder === 'XYZ' && JSON.stringify(back.cushion) === JSON.stringify(before.cushion) && back.hair === before.hair && JSON.stringify(back.legs) === JSON.stringify(before.legs) && JSON.stringify(back.skirt) === JSON.stringify(before.skirt) && back.sword === before.sword && back.princeVis === before.princeVis && back.princeS === before.princeS && back.princeY === before.princeY && !back.blanket && !back.ending && !back.on && back.children <= before.children + 1 && back.gift[0] === 0 && back.gift[1] === -1.7 && back.giftOn, { before, back });
  await shot('5-map');

  /* the gala can be played again from its last card too */
  await ev(() => { window.__nut.PalaceFinale.finT = Infinity; });
  await ev(() => { const n = window.__nut; n.DEBUG.timeScale = 1; n.Recital.auto = null; n.Palace.results = [{ stars: 3 }]; n.PalaceEnding.on = false; n.Palace.start(); });
  await until(() => window.__nut.Recital.running && window.__nut.Recital.game === window.__nut.PalaceShow, 300000, 'act I again');
  const again = await ev(() => { const n = window.__nut; return { phase: n.G.phase, act: n.Palace.actNo, stage: n.Palace.W.root.visible, mansion: n.World.W1.root.visible, ending: n.Palace.ending, asleep: n.PalaceShow.D.every((d) => d.st === 0) }; });
  ok('playing the gala again: act I starts on the stage, the dancers asleep', again.phase === 'show' && again.act === 0 && again.stage && !again.mansion && !again.ending && again.asleep, again);

  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await h.finish();
  process.exit(fails ? 1 : 0);
})();
