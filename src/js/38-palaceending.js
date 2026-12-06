/* =====================================================================
   38 · CHAPTER V ENDING — the dream scatters into snow and candy dust, and Clara wakes on the pink settee in front of the tree
   The mansion is shown again with the settee carried from its corner to the tree and the tree lit. Clara sleeps on her side on the settee, her head sunk in the
   blue cushion, the little nutcracker held against her chest in both arms and a blanket over her from the shoulders to the toes. The camera comes down from the
   star on the tree to her face; she wakes, sits up with him still in her arms, and the nutcracker seems to wink.
   The doll rig was made for standing and dancing; the last scene adds what lying asleep needs and takes it away again afterwards:
   knees (each leg, one stiff piece in the rig, is drawn as a thigh and a shin), a skirt that lies down instead of standing out like a bell, arms placed by reaching
   for the doll (two-bone reach: the hands rest on him whatever the body does), and a body that is set down on the seat and the cushion without sinking into them.
   The gala's own frame loop keeps running (G.chapter stays 5); this file poses Clara, the nutcracker, the cushion and the blanket.
   ===================================================================== */
const PalaceEnding = {
  on: false, sit: 0, wake: 0, blanket: null, cloth: null, lit0: 0, nutXf: null, glint: 0, giftXf: null, knees: null, rest: null, pillow: null, hairRest: null, hairLying: null,
  /* where things go: the settee's middle in front of the tree */
  SOFA: { x: 0, z: -2.75, yaw: -Math.PI / 2 },
  SEAT: 0.73,
  /* the sleeping pose. Angles in radians; her body's own axes: x her left side, y up her spine, z her front. Lying on her right side her left side is up. */
  SLEEP: {
    roll: 0.28,                   // turned a little onto her back about her spine, so that the room sees her face
    head: [0.1, -0.08],           // nod (towards the doll) and turn; the tilt onto the cushion is found by settle()
    legL: [-0.5, 0.95, 0.06],     // hip forward, knee bent, a little apart
    legR: [-0.78, 1.2, -0.02],    // (the lower leg a little further forward)
    skirt: [0.52, 0.7],           // the skirt lying down: squashed across her (her left–right) and front–back; its lift onto the seat is found by settle()
    headX: -1.02,                 // her head on the settee (x), and the line of her spine across the seat (z, from the settee's middle)
    spineZ: -0.1,
    under: 0.065,                 // how high the cushion holds the lowest point of her head above the seat (the cushion is soft: it is pressed down to that under her)
    /* the nutcracker against her chest: his scale, his place in her body's coordinates (y: his feet, at her waist; his back against the front of her bodice,
       `gap` off it), a little turn of his face to the room and a little lean of his head away from her chin */
    nut: { s: 0.21, y: 0.0, gap: 0.004, turn: 0.22, lean: 0.08 },
    /* where her hands rest on him: [round him (0 his front, + his left, which is up), his height (his own units, from his feet), off his coat (m)];
       which way her elbows point (her body's coordinates) */
    handL: [0.9, 1.0, 0.045], poleL: [1, -0.25, 0.25],
    handR: [-1.0, 0.78, 0.08], poleR: [-0.6, -0.3, 1],
  },
  /* sitting up (the end of the scene): the doll stays in her arms, a little lower and further out */
  SITTING: { nut: { y: 0.07, out: 0.1, turn: 0.0, lean: -0.12 }, handL: [0.9, 1.0, 0.05], handR: [-1.0, 0.78, 0.08], legs: [-1.5, 0], head: [0.22, 0],
    z: -0.12,                     // her seat on the settee: from its middle (z), towards the backrest, so that her legs lie along the seat and not over its edge
    skirtY: 0.74 },               // the skirt spread out on the seat: not as tall as the bell it is when she stands
  CAM: {
    sleep: [[0.35, 1.62, -0.85], [-0.55, 1.12, -2.85]],   // in front of her and a little to the side of her feet, a little above: her face, her arms round the doll, the blanket, the lower branches of the tree behind
    wake: [[0.75, 1.75, -0.35], [-0.15, 1.12, -2.75]],
    end: [[3.4, 3.4, 5.4], [0, 1.7, -3.6]],
  },
  /* a tall phone sees little from side to side: the camera backs off (pull) and looks a little more towards her middle (dx) */
  CAMP: { sleep: { dx: -0.32, pull: 1.3 }, wake: { dx: 0, pull: 1.3 }, end: { dx: 0, pull: 1.12 } },
  camAt(key) {
    const [p, t] = this.CAM[key], a = camera.aspect, f = a >= 1 ? 0 : clamp((1 - a) / 0.55, 0, 1), C = this.CAMP[key];
    if (!f) return [p, t];
    const t2 = [t[0] + C.dx * f, t[1], t[2]], k = 1 + (C.pull - 1) * f;
    return [[t2[0] + (p[0] + C.dx * f - t2[0]) * k, t2[1] + (p[1] - t2[1]) * k, t2[2] + (p[2] - t2[2]) * k], t2];
  },

  helpText() { return '꿈에서 깨어나는 마지막 장면이에요. 화면을 눌러(또는 Space · Enter) 이야기를 넘겨요.'; },

  /* ---------- the script ---------- */
  async play(P) {
    this.on = true;
    G.phase = 'ending'; G.mode = 'cutscene'; G.locked = true;
    UI.hide('recital'); UI.hide('hud'); UI.hide('controls'); P.showing = false; Recital.stop();
    /* the stage scatters */
    await guard(tween(1.9, () => {
      for (let i = 0; i < 2; i++) burst(rnd(-9, 9), rnd(0.2, 4), rnd(-8, 7), { n: 10, speed: 3, up: 2, g: -0.6, life: 1.6, size: 1.7, colors: ['#ffffff', '#ffd1ee', '#d9c2ff', '#fff3c4', '#bfe6ff'] });
    }, Ease.linear));
    await guard(UI.fade(1, 1.3));
    this.toRoom(P);
    await guard(UI.fade(0, 1.4));
    await guard(Cam.to(...this.camAt('sleep'), 4.6));
    await guard(UI.say('narrator', '크리스마스 아침, 트리 앞 분홍 소파에서 클라라는 호두까기 인형을 꼭 안은 채 곤히 잠들어 있었어요.'));
    /* she stirs */
    this.wake = 1;
    await guard(Cam.to(...this.camAt('wake'), 2.2));
    clara.setExpr('surprised', 0);
    await guard(wait(0.7));
    await guard(tween(2.2, (k) => { this.sit = k; }, Ease.inOut));
    clara.setExpr('smile', 0);
    await guard(UI.say('clara', '…으음… 어? 여기는… 우리 집 거실이잖아?'));
    await guard(UI.say('clara', '꿈이었구나. 하늘 위의 무대, 설탕 요정, 그리고 반짝이던 커다란 별까지… 정말 멋진 꿈이었어.'));
    this.glint = 1; Sound.sfxChime(); { const h = nut.head.getWorldPosition(V3()); burst(h.x, h.y + 0.05, h.z + 0.05, { n: 26, speed: 2.4, up: 1.4, g: -0.5, colors: ['#fff3c4', '#ffe08a', '#ffffff'] }); }
    await guard(wait(0.9));
    await guard(UI.say('narrator', '품 안의 호두까기 인형이 눈을 반짝이며 속삭인 것 같았어요.'));
    await guard(UI.say('nut', '…또 만나요, 클라라.'));
    clara.setExpr('happy', 0);
    await guard(UI.say('clara', '응, 꼭 또 만나자!'));
    await guard(Cam.to(...this.camAt('end'), 3.4));
    await guard(UI.say('narrator', '꿈은 끝났지만, 클라라의 마음속에는 반짝이는 무대가 오래오래 남았답니다.'));
    await guard(UI.fade(1, 1.2));
    P.clear();
    await guard(UI.fade(0, 0.6));
  },

  /* ---------- the room as the last scene needs it ---------- */
  toRoom(P) {
    P.setVisible(false); P.fairy.root.visible = false; P.fairyBlob.visible = false; P.pdBlobs.forEach((b) => { b.visible = false; });
    P.W.starGroup.visible = false; P.W.spotGroup.visible = false;
    P.hideCast(true);   // the Prince of the pas de deux is still standing on the dais when act III ends: whoever came out of the dream is put away, only Clara and the nutcracker are in the room
    World.use(1); G.chapter = 5; P.ending = true;      // the mansion is shown, and the gala's frame loop goes on (now with this file's frame)
    const W1 = World.W1, S = W1.settee, SF = this.SOFA;
    applyMood(0); this.lit0 = W1.tree.lit; W1.tree.lit = 1;
    S.pivot.position.set(SF.x, 0, SF.z); S.pivot.rotation.y = SF.yaw; S.pivot.updateMatrixWorld(true);
    const gp = W1.props.gift; this.giftXf = { p: gp.grp.position.clone(), v: gp.grp.visible, on: gp.col.on }; gp.grp.position.set(3.1, 0, -1.0); gp.grp.rotation.y = 0.5; gp.col.on = false;   // Drosselmeyer's box stands beside the settee, out of the way
    this.nutXf = { p: nut.root.position.clone(), q: nut.root.quaternion.clone(), s: nut.root.scale.clone() };
    clara.root.visible = true; blobs.clara.visible = false; nut.root.visible = true; blobs.nut.visible = false;
    clara.setExpr('blink', 0);
    this.dress();
    this.sit = 0; this.wake = 0; this.glint = 0;
    this.settle();
    if (!this.cloth) {
      this.cloth = makeBlanket({ domain: (k) => this.clothDomain(k), support: (x, z, k) => this.under(x, z, k), breath: (x, z) => this.breathWeight(x, z), fringe: [false, true], fringeSit: [true, true] });   // (the gold fringe at the foot end only while she lies: the head end lies under her arms; both ends once she sits)
      this.blanket = this.cloth.group;
    }
    this.blanket.visible = true; scene.add(this.blanket); this.cloth.reset();
    renderer.shadowMap.needsUpdate = true;
    Cam.set([0.8, 7.2, 4.6], [0, 6.0, -6]);   // high in the room, looking at the star on the tree
    Sound.playMusic('waltz');
    this.bakeSit();
    this.frame(P, 0.016);
  },
  /* the blanket's last shape, for when she sits: for a moment she is put in her sitting pose, the cloth is dropped on her lap and left to settle (the screen is dark), then she lies down again */
  bakeSit() {
    this.pose(0, 0, 0); if (!this.rest.anchors) this.rest.anchors = this.anchors();
    this.pose(1, 0, 0); this._frame = this.bodyFrame();
    this.bakeInfo = this.cloth.bake();
    this.pose(0, 0, 0);
  },

  /* what the scene adds to the doll and the settee (and takes away again in restore) */
  dress() {
    const C = clara.C, L = C.legLen, kneeY = -(0.062 + L / 2), footY = -(C.hip - 0.05);
    if (!this.knees) {
      /* knees: the stiff leg is drawn as a thigh (from the hip) and a shin with the shoe (from the knee), with the same stocking and shoe */
      this.knees = [clara.legL, clara.legR].map((hip) => {
        const tb = new Batch(MAT.satin), sb = new Batch(MAT.satin);
        tb.add(GEO.capsule(0.042, L / 2, 4, 10), C.legs, TRS(0, (-0.062 + kneeY) / 2, 0));
        sb.add(GEO.capsule(0.042, L / 2, 4, 10), C.legs, TRS(0, -L / 4, 0));
        sb.add(GEO.sph(14, 10), C.shoe, TRS(0, footY - kneeY, 0.03, 0, 0, 0, 0.048, 0.032, 0.088));
        sb.add(GEO.torus(0.04, 0.007, 6, 16), C.shoe, TRS(0, footY - kneeY + 0.05, 0, Math.PI / 2.4, 0, 0));
        const thigh = tb.build({ cast: false, receive: true }), knee = new THREE.Group(), shin = sb.build({ cast: false, receive: true });
        knee.position.y = kneeY; knee.add(shin);
        return { hip, orig: hip.children[0], thigh, knee, shin };
      });
      /* the cushion under her head: the blue cushion of the settee, laid flat, made finer so that it can take the shape of her head */
      const pb = new Batch(MAT.satin); pb.add(roundBox(0.18, 0.5, 0.5, 0.13, 4, 22), '#a9c8ea');   // (22 rows across its top: fine enough to take the round of her head)
      const pm = pb.build(); this.pillow = { geo: pm.geometry, rest: pm.geometry.attributes.position.array.slice() };
    }
    for (const K of this.knees) { K.orig.visible = false; K.hip.add(K.thigh, K.knee); }
    if (!this.hairRest) this.hairRest = clara.hair.geometry.attributes.position.array.slice();
    nut.armL.sh.rotation.set(0.06, 0, 0.1); nut.armR.sh.rotation.set(0.06, 0, -0.1); nut.sword.rotation.x = Math.PI / 2; nut.legL.rotation.x = 0; nut.legR.rotation.x = 0; nut.jaw.rotation.x = 0; nut.head.rotation.set(0, 0, 0);
    const cu = World.W1.settee.cushion;
    this.pillow.orig = cu.geometry; cu.geometry = this.pillow.geo; scene.attach(cu);
  },
  undress() {
    if (this.knees) for (const K of this.knees) { K.orig.visible = true; K.hip.remove(K.thigh, K.knee); K.knee.rotation.set(0, 0, 0); }
    const S = World.W1 && World.W1.settee;
    if (S && this.pillow && this.pillow.orig) { const cu = S.cushion; S.inner.attach(cu); cu.geometry = this.pillow.orig; this.pillow.orig = null; cu.position.copy(S.cushionHome.p); cu.rotation.copy(S.cushionHome.r); cu.scale.set(1, 1, 1); }
    clara.skirt.position.set(0, 0, 0); clara.skirt.scale.set(1, 1, 1); clara.torso.scale.set(1, 1, 1);
    for (const arm of [clara.armL, clara.armR]) arm.sh.rotation.set(0, 0, 0);
    clara.head.rotation.set(0, 0, 0);
    if (this.hairRest) { const Ph = clara.hair.geometry.attributes.position; Ph.array.set(this.hairRest); Ph.needsUpdate = true; clara.hair.geometry.computeVertexNormals(); }
    this.hairLying = null;
    nut.sword.rotation.x = -0.4;
  },

  /* ---------- the pose: k = 0 asleep on her side … 1 sitting up; b = breath (0 … 1) ---------- */
  pose(k, t, b) {
    const SL = this.SLEEP, ST = this.SITTING, R = this.rest, zc = World.W1.settee.pivot.position.z, e = smoothstep(0, 1, k);
    const PP = this._P || (this._P = newPose({}));
    newPose(PP);
    PP.by = lerp(0, -0.05, e);
    PP.hx = lerp(SL.head[0], ST.head[0], e); PP.hy = lerp(SL.head[1], ST.head[1], e) + 0.45 * this.wake * Math.sin(Math.min(1, k * 1.15) * Math.PI); PP.hz = lerp(R.tilt, 0, e);
    PP.llx = lerp(SL.legL[0], ST.legs[0], e); PP.llz = lerp(SL.legL[2], 0.05, e); PP.rlx = lerp(SL.legR[0], ST.legs[0], e); PP.rlz = lerp(SL.legR[2], -0.05, e);
    applyPose(clara, PP, t);
    this.knees[0].knee.rotation.x = lerp(SL.legL[1], ST.legs[1], e); this.knees[1].knee.rotation.x = lerp(SL.legR[1], ST.legs[1], e);
    /* the skirt lies down (squashed across and lifted onto the seat) while she lies, and stands out again as she sits up */
    const sy = lerp(1, ST.skirtY, e);
    clara.skirt.scale.set(lerp(SL.skirt[0], 1, e), sy, lerp(SL.skirt[1], 1, e)); clara.skirt.position.set(lerp(R.skirtLift, 0, e), 0.27 * (1 - sy), 0);   // (about her waist)
    clara.torso.scale.set(1 + 0.022 * b, 1, 1 + 0.018 * b);   // breathing: her chest rises and falls a little
    /* the body: on her side on the settee → upright on the seat */
    const qs = R.q, qt = this._qt || (this._qt = new THREE.Quaternion());
    clara.root.quaternion.copy(qs).slerp(qt, e);
    clara.root.position.set(lerp(R.pos.x, 0, e), lerp(R.pos.y, 0.35, e) + this.seatLift(k), lerp(R.pos.z, zc + ST.z, e));
    clara.root.scale.setScalar(1);
    clara.root.updateMatrixWorld(true);
    /* the nutcracker in her arms: against her chest (his back to her bodice, his feet at her hips), in her body's coordinates, so that he goes where she goes */
    const N = SL.nut, NS = ST.nut, s = N.s;
    const m = this._m || (this._m = new THREE.Matrix4()), q = this._q || (this._q = new THREE.Quaternion()), eu = this._eu || (this._eu = new THREE.Euler());
    const chest = 0.158 * (1 + 0.018 * b);   // (the front of her bodice: its buttons, 0.158 from her spine; breathing)
    eu.set(lerp(N.lean, NS.lean, e), lerp(N.turn, NS.turn, e), 0, 'YXZ'); q.setFromEuler(eu);
    m.compose(V3(0, lerp(N.y, NS.y, e), chest + NUT.BACK * s + N.gap + lerp(0, NS.out, e)), q, V3(s, s, s));
    m.premultiply(clara.body.matrixWorld);
    m.decompose(nut.root.position, nut.root.quaternion, nut.root.scale);
    nut.root.updateMatrixWorld(true);
    /* her arms reach for him: the hands rest on his coat */
    const hand = (A, B) => this.handOn(lerp(A[0], B[0], e), lerp(A[1], B[1], e), lerp(A[2], B[2], e));
    const hl = hand(SL.handL, ST.handL), hr = hand(SL.handR, ST.handR);
    reachArm(clara.armL, clara.body.worldToLocal(hl), V3(...SL.poleL).normalize());
    reachArm(clara.armR, clara.body.worldToLocal(hr), V3(...SL.poleR).lerp(V3(-0.6, -0.6, 0.6), e).normalize());
    clara.root.updateMatrixWorld(true);
  },

  /* a point for her hand on the doll's coat (world): round him at angle a (0 his front, + his left), at height y (his own units, from his feet), `off` metres off the coat.
     His coat is an oval (NUT.OVAL: depth ÷ width) whose profile NUT.COAT is in his body's coordinates (the body hangs NUT.HIP above his feet). */
  handOn(a, y, off) {
    const R = nutCoatR(y - NUT.HIP), OV = NUT.OVAL, M = nut.root.matrixWorld;
    const p = V3(Math.sin(a) * R, y, Math.cos(a) * R * OV).applyMatrix4(M);
    return p.addScaledVector(V3(Math.sin(a), 0, Math.cos(a) / OV).normalize().transformDirection(M), off);
  },

  /* ---------- set her down: the slope of her spine and her height so that her shoulder and her legs rest on the seat, the tilt of her head onto the cushion,
     the skirt lying on the seat, the cushion under her head pressed to the shape of it ---------- */
  settle() {
    const SL = this.SLEEP, SEAT = this.SEAT, zc = World.W1.settee.pivot.position.z;
    const lowest = (objs) => { let lo = 9; const v = new THREE.Vector3(); for (const o of objs) o.traverse((q) => { if (!q.isMesh || !q.visible) return; const P = q.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); if (v.y < lo) lo = v.y; } }); return lo; };
    const upper = [clara.torso, clara.armL.sh, clara.armR.sh], lower = this.knees.flatMap((K) => [K.thigh, K.shin]);
    const qFor = (tau) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, SL.roll, Math.PI / 2 + tau, 'ZYX'));
    this.rest = { q: qFor(0), pos: V3(0, 1.2, zc), tilt: -0.3, skirtLift: 0, tau: 0 };
    /* the slope of her spine (head end up) at which her shoulder and her legs reach the seat together */
    let best = null;
    for (let tau = -0.3; tau <= 0.1001; tau += 0.01) {
      this.rest.q = qFor(tau); this.pose(0, 0, 0);
      const lu = lowest(upper), ll = lowest(lower), d = Math.abs(lu - ll);
      if (!best || d < best.d) best = { tau, d };
    }
    this.rest.tau = best.tau; this.rest.q = qFor(best.tau); this.pose(0, 0, 0);
    this.rest.pos.y += SEAT + 0.004 - Math.min(lowest(upper), lowest(lower));
    this.pose(0, 0, 0);
    /* along the settee: her head over the cushion, her spine on its line */
    const hc = clara.headMesh.getWorldPosition(V3()), sp = clara.body.getWorldPosition(V3());
    this.rest.pos.x += SL.headX - hc.x; this.rest.pos.z += zc + SL.spineZ - sp.z;
    /* her head's tilt onto the cushion: the lowest point of her head (the round of her hair, radius 0.272; the long curls will lie on the cushion) the cushion's height above the seat */
    const capLow = () => this.cap().y - 0.272;
    let lo = -0.9, hi = 0.4;
    for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; this.rest.tilt = mid; this.pose(0, 0, 0); if (capLow() < SEAT + SL.under) hi = mid; else lo = mid; }
    this.rest.tilt = (lo + hi) / 2; this.pose(0, 0, 0);
    /* the skirt lies on the seat: lift (or lower) it so that its lowest point just touches it (her left side, the skirt's x, is up) */
    const up = new THREE.Vector3(1, 0, 0).transformDirection(clara.body.matrixWorld).y;
    this.rest.skirtLift += (SEAT + 0.006 - lowest([clara.skirt])) / Math.max(0.3, up);
    this.pose(0, 0, 0);
    this.layPillow();
    /* sitting up: how far her body has to be raised at each stage so that her legs and her skirt rest on the seat and do not sink into it */
    const NL = 24; this.rest.lift = null; const lift = new Float32Array(NL + 1);
    for (let i = 1; i <= NL; i++) { this.pose(i / NL, 0, 0); lift[i] = Math.max(0, SEAT + 0.004 - Math.min(lowest(lower), lowest([clara.skirt]))); }
    for (let i = 2; i < NL; i++) lift[i] = 0.5 * lift[i] + 0.25 * (lift[i - 1] + lift[i + 1]);   // (smoothly)
    this.rest.lift = lift;
    this.pose(0, 0, 0);
  },
  /* the lift of her body above its path (settle's table) at the stage k of sitting up */
  seatLift(k) { const T = this.rest.lift; if (!T || k <= 0) return 0; const f = Math.min(k, 1) * (T.length - 1), i = Math.min(T.length - 2, Math.floor(f)); return lerp(T[i], T[i + 1], f - i); },
  /* the centre of the round of her hair (the head's hair cap, radius 0.272) */
  cap() { return V3(0, 0.234, -0.012).applyMatrix4(clara.head.matrixWorld); },
  /* the blue cushion flat on the seat under her head, a little thicker than the gap it fills; where her head rests its top is pressed down to the round of her head
     (it is soft: nothing sinks into it). Then the hair that falls on it (the long curls on the lower side of her face) lies on it instead of passing through it. */
  layPillow() {
    const SEAT = this.SEAT, cu = World.W1.settee.cushion, c = this.cap(), R = 0.276;
    const th = this.SLEEP.under + 0.05, sy = th / 0.18;   // its thickness: the gap under her head, and the depth of the dent
    cu.position.set(c.x - 0.03, SEAT + th / 2, c.z - 0.02); cu.rotation.set(0, 0, Math.PI / 2); cu.scale.set(sy, 1, 1);
    cu.updateMatrixWorld(true);
    const G = this.pillow.geo, P = G.attributes.position, A = this.pillow.rest, v = new THREE.Vector3(), inv = new THREE.Matrix4().copy(cu.matrixWorld).invert();
    for (let i = 0; i < P.count; i++) {
      v.set(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]).applyMatrix4(cu.matrixWorld);
      const dx = v.x - c.x, dz = v.z - c.z, r2 = R * R - dx * dx - dz * dz;
      if (v.y > SEAT + th * 0.3 && r2 > 0) v.y = Math.max(SEAT + 0.02, Math.min(v.y, c.y - Math.sqrt(r2)));
      v.applyMatrix4(inv); P.setXYZ(i, v.x, v.y, v.z);
    }
    P.needsUpdate = true; G.computeVertexNormals(); G.computeBoundingSphere();
    this.pillow.dent = P.array.slice(); this._pw = 0;   // (its shape under her head; it springs back to flat as she lifts her head)
    cu.updateMatrixWorld(true);
    /* the hair on the cushion side: every point of it that would be in the cushion (or the seat) lies on top of it instead */
    const H = clara.hair, Ph = H.geometry.attributes.position, HR = this.hairRest, hinv = new THREE.Matrix4().copy(H.matrixWorld).invert(), rc = new THREE.Raycaster(), down = V3(0, -1, 0);
    clara.root.updateMatrixWorld(true);
    for (let i = 0; i < Ph.count; i++) {
      v.set(HR[i * 3], HR[i * 3 + 1], HR[i * 3 + 2]).applyMatrix4(H.matrixWorld);
      if (v.y < SEAT + th + 0.01) {
        rc.set(V3(v.x, SEAT + 0.4, v.z), down); rc.far = 0.6;
        const hit = rc.intersectObject(cu, false)[0], floor = (hit ? hit.point.y : SEAT) + 0.004;
        if (v.y < floor) v.y = floor;
      }
      v.applyMatrix4(hinv); Ph.setXYZ(i, v.x, v.y, v.z);
    }
    Ph.needsUpdate = true; H.geometry.computeVertexNormals();
    this.hairLying = Ph.array.slice(); this._hw = 0;
    renderer.shadowMap.needsUpdate = true;
  },

  /* ---------- the blanket's outline and what it lies on ---------- */
  /* asleep: from behind her shoulders (at the back) and from her waist (in front, so that her face, her arms and the doll stay out) to past her toes, and from near
     the backrest to over the settee's front edge. Sitting: across her lap. */
  clothDomain(k) {
    const zc = World.W1.settee.pivot.position.z, e = smoothstep(0.1, 0.9, k), A = this.rest.anchors;
    const z0 = zc + lerp(-0.43, this.SITTING.z - 0.04, e), z1 = zc + 0.66, back = A.spineZ - 0.34, front = A.spineZ + 0.2;   // (the edge runs over her body from the shoulder at her back down to the waist in front, in one long curve)
    /* as she lifts her head and her shoulders out of it the cloth slides down: its edge keeps clear of her head */
    const hc = k > 0 ? this.cap() : null, hr = 0.31;
    return {
      z0, z1,
      x0: (z) => {
        let v = lerp(lerp(A.shoulderX - 0.03, A.waistX, smoothstep(back, front, z)), -0.6, e);
        if (hc && hc.y - 0.272 < 1.35) { const dz = z - hc.z; if (Math.abs(dz) < hr) v = Math.max(v, hc.x + Math.sqrt(hr * hr - dz * dz)); }
        return v;
      },
      x1: (z) => lerp(A.toesX + 0.13, 0.6, e),
    };
  },
  /* the height of what the cloth lies on at (x, z): the seat (its rounded front lip, the drop in front of it) or Clara's body, whichever is higher */
  under(x, z, k) {
    const zc = World.W1.settee.pivot.position.z, d = z - (zc + 0.505), SEAT = this.SEAT;
    const seat = d <= 0 ? SEAT : d <= 0.1 ? SEAT - 0.1 + Math.sqrt(Math.max(0, 0.01 - d * d)) : Math.max(0.2, SEAT - 0.1 - 4 * (d - 0.1));
    return Math.max(seat, this.bodyTop(x, z, lerp(1.6, 0.97, smoothstep(0.12, 0.62, k))));
  },
  /* how much the cloth at (x, z) rises and falls with her breathing: over her chest and shoulder, not over her legs */
  breathWeight(x, z) { const A = this.rest.anchors; return Math.max(0, 1 - Math.abs(x - A.chestX) / 0.3) * Math.max(0, 1 - Math.abs(z - A.spineZ) / 0.35); },

  /* Clara as a solid for the cloth: her skirt and bodice are one surface of revolution about her spine (radius by height along it, read off their lathe profiles
     with the skirt's ruffle and gold hem), squashed like the skirt while she lies; her legs (thighs, shins, shoes) are rows of spheres. Recomputed for each pose. */
  bodyFrame() {
    const B = this._B || (this._B = { m: new THREE.Matrix4(), spheres: [] }), SL = this.SLEEP;
    B.m.copy(clara.body.matrixWorld).invert();
    B.sx = clara.skirt.scale.x; B.sz = clara.skirt.scale.z; B.sy = clara.skirt.scale.y; B.lift = clara.skirt.position.x; B.oy = clara.skirt.position.y;
    B.spheres.length = 0;
    const p = new THREE.Vector3(), L = clara.C.legLen;
    for (const K of this.knees) {
      for (const s of [0, 0.5, 1]) { p.set(0, -(0.062 + s * L / 2), 0).applyMatrix4(K.hip.matrixWorld); B.spheres.push([p.x, p.y, p.z, 0.046]); }
      for (const s of [0, 0.33, 0.66, 1]) { p.set(0, -s * L / 2, 0).applyMatrix4(K.knee.matrixWorld); B.spheres.push([p.x, p.y, p.z, 0.046]); }
      p.set(0, -(clara.C.hip - 0.05) + L / 2 + 0.062, 0.035).applyMatrix4(K.knee.matrixWorld); B.spheres.push([p.x, p.y, p.z, 0.06]);
    }
    /* the doll's legs and the hem of his coat lie under the blanket too */
    const ns = nut.root.scale.x;
    for (const [x, y, z, r] of [[0.092, 0.06, 0.07, 0.15], [-0.092, 0.06, 0.07, 0.15], [0.092, 0.3, 0, 0.12], [-0.092, 0.3, 0, 0.12], [0, 0.6, 0, 0.255], [0, 0.85, 0, 0.225]]) { p.set(x, y, z).applyMatrix4(nut.root.matrixWorld); B.spheres.push([p.x, p.y, p.z, r * ns + 0.012]); }
    return B;
  },
  bodyTop(x, z, yMax) {
    const B = this._frame, el = B.m.elements, SEAT = this.SEAT;
    const RP = PalaceEnding.RP, RT = 80, RV0 = -0.232, RV1 = 0.54, RTAB = PalaceEnding.RTAB;
    const inBody = (y) => {
      const ly0 = el[1] * x + el[5] * y + el[9] * z + el[13], sk = ly0 < 0.27 ? 1 : 0, ly = sk ? (ly0 - B.oy) / B.sy : ly0;   // (the skirt part is squashed, lowered and lifted like the skirt; the bodice is not)
      if (ly < RV0 || ly > RV1) return false;
      const lx = el[0] * x + el[4] * y + el[8] * z + el[12], lz = el[2] * x + el[6] * y + el[10] * z + el[14], f = (ly - RV0) / (RV1 - RV0) * RT, q = Math.min(RT - 1, Math.floor(f)), R = lerp(RTAB[q], RTAB[q + 1], f - q);
      const sx = sk ? B.sx : 1, sz = sk ? B.sz : 1, ox = sk ? B.lift : 0;
      const ux = (lx - ox) / sx, uz = lz / sz;
      return ux * ux + uz * uz <= R * R;
    };
    let best = -9;
    for (let y = yMax; y > SEAT - 0.02; y -= 0.025) {
      if (!inBody(y)) continue;
      if (y >= yMax) { best = yMax; break; }
      let a = y, b = y + 0.025; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (inBody(m)) a = m; else b = m; }
      best = a; break;
    }
    for (const s of B.spheres) { const dx = x - s[0], dz = z - s[2], d2 = dx * dx + dz * dz; if (d2 < s[3] * s[3]) best = Math.max(best, Math.min(yMax, s[1] + Math.sqrt(s[3] * s[3] - d2))); }
    return best;
  },

  /* ---------- every frame: she breathes in her sleep; she wakes and sits up; the room goes on ---------- */
  frame(P, dt) {
    const t = P.t, zc = World.W1.settee.pivot.position.z;
    updateProps(dt);
    const k = this.sit, asleep = k <= 0 && !this.wake, b = 0.5 + 0.5 * Math.sin(t * 1.35);
    this.pose(k, t, asleep ? b : 0);
    /* as her head leaves the cushion her hair falls back into its own shape */
    const hw = smoothstep(0, 0.35, k);
    if (this.pillow && this.pillow.dent && hw !== this._pw) { const G = this.pillow.geo, Pp = G.attributes.position.array, Dn = this.pillow.dent, Fl = this.pillow.rest; for (let i = 0; i < Pp.length; i++) Pp[i] = Dn[i] + (Fl[i] - Dn[i]) * hw; G.attributes.position.needsUpdate = true; G.computeVertexNormals(); this._pw = hw; }
    if (this.hairLying && hw !== this._hw) { const Ph = clara.hair.geometry.attributes.position, A = Ph.array, L0 = this.hairLying, R0 = this.hairRest; for (let i = 0; i < A.length; i++) A[i] = L0[i] + (R0[i] - L0[i]) * hw; Ph.needsUpdate = true; clara.hair.geometry.computeVertexNormals(); this._hw = hw; }
    this._frame = this.bodyFrame();
    if (!this.rest.anchors) this.rest.anchors = this.anchors();
    this.cloth.update(k, asleep ? b : 0);
    /* a few last specks of the dream over her, and the nutcracker's glint */
    if (this.sit < 0.6 && Math.random() < dt * 5) FX.add.spawn({ x: rnd(-1.2, 0.6), y: rnd(1.15, 1.6), z: zc + rnd(-0.3, 0.3), vx: rnd(-0.05, 0.05), vy: rnd(0.12, 0.3), vz: 0, g: 0, drag: 0.5, life: rnd(1.4, 2.4), size: rnd(0.1, 0.2), size1: 0.02, color: pick(['#fff3c4', '#ffd1ee', '#d9c2ff']), cell: CELL.sparkle, rot: rnd(0, TAU), vr: rnd(-2, 2), flicker: 0.6 });
    if (this.glint > 0) {
      this.glint = Math.max(0, this.glint - dt * 0.6);
      if (Math.random() < dt * 14) { const h = nut.head.getWorldPosition(this._g || (this._g = V3())); FX.add.spawn({ x: h.x + rnd(-0.06, 0.06), y: h.y + rnd(-0.02, 0.1), z: h.z + 0.08, vx: 0, vy: rnd(0.1, 0.4), vz: 0, g: 0, drag: 1, life: rnd(0.4, 0.8), size: rnd(0.12, 0.22), size1: 0.02, color: '#fff3c4', cell: CELL.star, rot: rnd(0, TAU), vr: rnd(-3, 3), flicker: 0.5 }); }
    }
  },
  /* landmarks of the sleeping pose for the blanket's outline (world x of her shoulder, waist and toes, z of her spine, x of her chest) */
  anchors() {
    const w = (o, x, y, z) => V3(x, y, z).applyMatrix4(o.matrixWorld);
    const sh = w(clara.body, 0, 0.47, 0), wa = w(clara.body, 0, 0.12, 0), ch = w(clara.body, 0, 0.38, 0);
    let toes = -9; for (const K of this.knees) toes = Math.max(toes, w(K.knee, 0, -(clara.C.hip - 0.05) + clara.C.legLen / 2 + 0.062, 0.1).x);
    return { shoulderX: sh.x, waistX: wa.x, chestX: ch.x, spineZ: sh.z, toesX: toes };
  },

  /* leaving the gala (from the map button or the pause menu, or after the card): everything back where the story had it */
  restore() {
    if (!this.on) return;
    this.on = false;
    const W1 = World.W1;
    this.undress();
    if (W1 && W1.settee) { W1.settee.pivot.position.copy(W1.settee.home); W1.settee.pivot.rotation.y = 0; }
    if (W1 && W1.tree) W1.tree.lit = this.lit0;
    if (W1 && this.giftXf) { const gp = W1.props.gift; gp.grp.position.copy(this.giftXf.p); gp.grp.rotation.y = 0; gp.col.on = this.giftXf.on; this.giftXf = null; }
    if (this.blanket) { this.blanket.visible = false; if (this.blanket.parent) this.blanket.parent.remove(this.blanket); }
    clara.root.rotation.set(0, 0, 0, 'XYZ'); nut.root.rotation.order = 'XYZ';
    if (this.nutXf) { nut.root.position.copy(this.nutXf.p); nut.root.quaternion.copy(this.nutXf.q); nut.root.scale.copy(this.nutXf.s); this.nutXf = null; }
    clara.setExpr('smile', 0);
    this.rest = null;
    renderer.shadowMap.needsUpdate = true;
  },
};
/* Clara's skirt and bodice as a radius along her spine (body coordinates; the lathe radii + 0.02 for the skirt's ruffle and the gold hem rim) */
PalaceEnding.RP = [[-0.232, 0], [-0.226, 0.375], [-0.19, 0.422], [-0.165, 0.404], [-0.09, 0.348], [0.02, 0.268], [0.13, 0.198], [0.23, 0.158], [0.27, 0.15], [0.32, 0.16], [0.4, 0.177], [0.46, 0.167], [0.5, 0.138], [0.53, 0.086], [0.54, 0]];
PalaceEnding.RTAB = (() => { const RP = PalaceEnding.RP, RT = 80, T = new Float32Array(RT + 1); for (let q = 0; q <= RT; q++) { const v = lerp(-0.232, 0.54, q / RT); let j = 0; while (j < RP.length - 2 && RP[j + 1][0] < v) j++; T[q] = lerp(RP[j][1], RP[j + 1][1], clamp((v - RP[j][0]) / (RP[j + 1][0] - RP[j][0]), 0, 1)); } return T; })();

/* two-bone reach: turn the shoulder and bend the elbow so that the hand comes to H (in the body's coordinates); `pole` is the way the elbow points */
function reachArm(arm, H, pole) {
  const S = arm.sh.position, a = arm.el.position.length(), b = arm.hand.position.length();
  const D = H.clone().sub(S); let d = D.length(); D.divideScalar(d || 1);
  d = clamp(d, Math.abs(a - b) + 1e-3, a + b - 1e-3);
  const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const Pp = pole.clone().addScaledVector(D, -pole.dot(D)); if (Pp.lengthSq() < 1e-8) Pp.set(0, 0, 1); Pp.normalize();
  const E = S.clone().addScaledVector(D, a * cosA).addScaledVector(Pp, a * sinA);
  const Hc = S.clone().addScaledVector(D, d);
  const u = E.clone().sub(S).normalize(), f = Hc.clone().sub(E).normalize();
  const yAx = u.clone().negate();
  const zAx = f.clone().addScaledVector(u, -f.dot(u)); if (zAx.lengthSq() < 1e-8) zAx.copy(Pp); zAx.normalize();
  const xAx = new THREE.Vector3().crossVectors(yAx, zAx);
  arm.sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAx, yAx, zAx));
  arm.el.rotation.set(-Math.acos(clamp(u.dot(f), -1, 1)), 0, 0);
}
