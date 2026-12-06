// Who faces where in the scripted walks: Clara looks the way she walks, and in the opening of the Kingdom of Sweets she and the prince look the same way.
// A cutscene moves Clara by lerping player.pos and only sets player.speed (for the walk cycle), so her velocity stays 0. updatePlayer used to turn her towards atan2(vel) = atan2(0, 0) = 0
// (facing +z) whatever the script had set: in the opening of chapter IV the prince faced the camera while Clara had her back to it, and she walked into the star doors backwards.
// Part A plays the opening of chapter IV and samples both of them every frame; part B walks Clara into the star door of chapter II (chapter I's door is the same code).
//   node tools/check-facing.cjs        (VIEW=mobile for the phone layout)
const { open } = require('./harness.cjs');
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const deg = (r) => Math.abs(r) * 180 / Math.PI;
let bad = 0;
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) bad++; };

/* in the page: one sample per rendered frame (game time, not wall time) of who stands where and which way each model is turned */
const recorder = () => {
  const n = window.__nut;
  window.__rec = [];
  const cu = n.Cam.update.bind(n.Cam);
  n.Cam.update = (dt) => {
    cu(dt);
    window.__rec.push({ mode: n.G.mode, ph: n.G.phase, hold: n.comp.hold, c: { x: n.player.pos.x, z: n.player.pos.z, yaw: n.clara.root.rotation.y, sp: n.player.speed }, p: { x: n.comp.pos.x, z: n.comp.pos.z, yaw: n.prince.root.rotation.y, sp: n.comp.speed } });
  };
};

/* the angle between the way a model is turned and the way it moved since the previous frame, for the frames in which it is walking */
function headingError(rec, who) {
  const out = [];
  for (let i = 1; i < rec.length; i++) {
    const a = rec[i - 1][who], b = rec[i][who], dx = b.x - a.x, dz = b.z - a.z;
    if (Math.hypot(dx, dz) < 0.004 || b.sp < 0.4) continue;
    out.push(deg(wrap(b.yaw - Math.atan2(dx, dz))));
  }
  return out;
}
const stat = (a) => (a.length ? `${a.length} frames, mean ${(a.reduce((s, v) => s + v, 0) / a.length).toFixed(1)}°, worst ${Math.max(...a).toFixed(1)}°` : 'no frames');

(async () => {
  const mobile = process.env.VIEW === 'mobile';

  /* ---------- A: the opening of the Kingdom of Sweets ---------- */
  {
    const h = await open({ tag: 'cf4' + (mobile ? 'm' : ''), mobile });
    const { ev, until, page } = h;
    await ev(recorder);
    await ev(() => { const n = window.__nut; n.Save.data.unlocked = 4; delete n.Save.data.ch4; n.DEBUG.timeScale = 4; n.Sweet.start(); });
    await until(() => window.__nut.G.chapter === 4 && window.__nut.G.phase === 'explore' && window.__nut.G.mode === 'play', 420000, 'explore');
    await page.waitForTimeout(4500);          // free play at four times the speed: the prince steps over to his place beside her and settles
    const rec = await ev(() => window.__rec);
    const cut = rec.filter((r) => r.mode === 'cutscene' && r.hold).slice(5);   // (the very first frames still have the models at their previous turn, behind the loading screen)
    const walk = cut.filter((r) => r.c.sp > 0.4);
    check(cut.length >= 30 && walk.length >= 8, `opening of chapter IV: ${cut.length} cutscene frames sampled, ${walk.length} of them while the two walk out of the gate`);
    const apart = cut.map((r) => deg(wrap(r.c.yaw - r.p.yaw)));
    check(Math.max(...apart) < 15, `Clara and the prince face the same way in every frame of the opening cutscene (worst ${Math.max(...apart).toFixed(1)}° apart)`);
    const hc = headingError(cut, 'c'), hp = headingError(cut, 'p');
    check(hc.length >= 6 && Math.max(...hc) < 20, `Clara looks where she walks out of the gate (${stat(hc)})`);
    check(hp.length >= 6 && Math.max(...hp) < 20, `the prince looks where he walks out of the gate (${stat(hp)})`);
    const play = rec.filter((r) => r.mode === 'play'), last = play[play.length - 1];
    check(play.length >= 10, `free play followed (${play.length} frames)`);
    check(deg(wrap(last.c.yaw - Math.PI)) < 25 && deg(wrap(last.p.yaw - Math.PI)) < 25, `at the start of free play both face the palace, the way the avenue runs (Clara ${deg(wrap(last.c.yaw - Math.PI)).toFixed(1)}°, the prince ${deg(wrap(last.p.yaw - Math.PI)).toFixed(1)}° off)`);
    check(h.logs.length === 0, 'no page errors (chapter IV)');
    if (h.logs.length) console.log(h.logs.join('\n'));
    await h.browser.close();
  }

  /* ---------- B: the walk into the star door of chapter II ---------- */
  {
    const h = await open({ tag: 'cf2' + (mobile ? 'm' : ''), mobile });
    const { ev, until, page } = h;
    await ev(recorder);
    await ev(() => { const n = window.__nut; n.Save.data.unlocked = 2; delete n.Save.data.ch2; n.DEBUG.timeScale = 4; n.Toy.start(); });
    await until(() => window.__nut.G.chapter === 2 && window.__nut.G.phase === 'explore' && window.__nut.G.mode === 'play', 420000, 'explore2');
    await ev(() => { window.__nut.DEBUG.timeScale = 1; });
    await page.waitForTimeout(800);
    await ev(() => {
      const n = window.__nut, dest = n.Toy.portal.position;
      n.G.phase = 'portal2'; n.player.pos.set(dest.x + 0.6, 0, dest.z + 3.4); n.player.yaw = Math.PI; n.player.vel.set(0, 0, 0);
      window.__rec.length = 0; n.Toy.enterPortal();
    });
    for (let i = 0; i < 80; i++) {           // until she has walked in (the camera swings round first, then she walks, then she spins up into the light)
      await page.waitForTimeout(500);
      const st = await ev(() => { const r = window.__rec, last = r[r.length - 1]; return { walked: r.some((x) => x.c.sp > 0.4), sp: last ? last.c.sp : 0 }; });
      if (st.walked && st.sp < 0.4) break;
    }
    const rec = await ev(() => window.__rec);
    const hc = headingError(rec.filter((r) => r.mode === 'cutscene'), 'c');
    check(hc.length >= 4 && Math.max(...hc) < 20, `Clara walks into the star door facing it (${stat(hc)})`);
    check(h.logs.length === 0, 'no page errors (chapter II)');
    if (h.logs.length) console.log(h.logs.join('\n'));
    await h.browser.close();
  }

  console.log(bad ? `FAILED: ${bad} check(s)` : 'ALL FACING CHECKS PASSED');
  process.exitCode = bad ? 1 : 0;
})();
