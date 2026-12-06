// The title screen's "이어서 하기": it shows up once there is something to continue, says where it leads, and takes the player straight there.
// Checks the rules for what it leads to, the real clicks into chapters II (checkpoint), III and IV (checkpoint), the title after coming back from a
// chapter or from the map, and the hidden ?open=all option (every chapter open for that visit, nothing taken from the saved record).
const path = require('path');
const { open, ROOT } = require('./harness.cjs');
(async () => {
  const h = await open({ tag: 'continue', mobile: true });   // a fresh browser: nothing saved yet
  const { ev, page, shot } = h;
  const until = (cond, label) => h.until(cond, 300000, label);   // also steps through the dialogue lines on the way
  const KEY = 'nutcracker-clara-v1';
  let fails = 0;
  const ok = (name, cond, extra) => { if (!cond) fails++; console.log(cond ? 'PASS' : 'FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const waitTitle = () => page.waitForFunction(() => window.__nut && window.__nut.G.mode === 'title', null, { timeout: 180000 });
  const boot = async () => { await page.reload(); await waitTitle(); await page.waitForTimeout(400); };
  const setSave = (o) => ev(([k, v]) => { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }, [KEY, o === null ? null : JSON.stringify(o)]);
  /* what the title screen shows right now */
  const title = () => ev(() => {
    const vis = (id) => { const e = document.getElementById(id); return !e.hidden && e.getBoundingClientRect().width > 0; };
    return { cont: vis('btnTitleContinue'), sub: document.getElementById('titleContinueSub').textContent, start: document.getElementById('btnStart').textContent, startPrimary: document.getElementById('btnStart').classList.contains('primary'), chapters: vis('btnChapters'), shown: !document.getElementById('screenTitle').hidden };
  });
  const D = (extra) => Object.assign({ stars: 12, time: 300, best: 300 }, extra);
  const cp2 = (tier) => ({ v: 1, tier, time: 200, caught: 0 });
  const cp4 = (n) => ({ v: 1, time: 150, done: Object.fromEntries(['choco', 'coffee', 'tea'].slice(0, n).map((id) => [id, { pass: true }])) });
  const done = (...ids) => Object.fromEntries(ids.map((id) => [id, D()]));

  /* 1. what "이어서 하기" leads to, case by case (the rules, straight from the saved record) */
  const cases = [
    ['first visit', {}, null],
    ['chapter I finished', { done: done('mansion'), unlocked: 2 }, { i: 1, cp: false }],
    ['chapters I-II finished', { done: done('mansion', 'toys'), unlocked: 3 }, { i: 2, cp: false }],
    ['chapters I-III finished', { done: done('mansion', 'toys', 'snow'), unlocked: 4 }, { i: 3, cp: false }],
    ['chapters I-IV finished', { done: done('mansion', 'toys', 'snow', 'sweets'), unlocked: 5 }, { i: 4, cp: false }],
    ['the whole story finished', { done: done('mansion', 'toys', 'snow', 'sweets', 'palace'), unlocked: 5 }, null],
    ['chapter II saved half way (tier 3)', { done: done('mansion'), unlocked: 2, ch2: cp2(3) }, { i: 1, cp: true }],
    ['chapter IV saved half way (2 rehearsals)', { done: done('mansion', 'toys', 'snow'), unlocked: 4, ch4: cp4(2) }, { i: 3, cp: true }],
    ['a half-way save that is not usable (tier 1)', { done: done('mansion'), unlocked: 2, ch2: cp2(1) }, { i: 1, cp: false }],
    ['a half-way save that is not usable (no rehearsal done)', { done: done('mansion', 'toys', 'snow'), unlocked: 4, ch4: cp4(0) }, { i: 3, cp: false }],
    ['chapter II replayed after it was finished: the story goes on with chapter III', { done: done('mansion', 'toys'), unlocked: 3, ch2: cp2(3) }, { i: 2, cp: false }],
    ['chapter IV replayed after the whole story: nothing to continue', { done: done('mansion', 'toys', 'snow', 'sweets', 'palace'), unlocked: 5, ch4: cp4(2) }, null],
    ['made while every chapter was open: chapter IV saved half way, chapter III never finished', { ch4: cp4(1), unlocked: 1 }, { i: 3, cp: true }],
    ['made while every chapter was open: chapter II finished, chapter I never: the story goes back to chapter I', { done: done('toys'), unlocked: 1 }, { i: 0, cp: false }],
  ];
  const got = await ev((list) => {
    const n = window.__nut, keep = JSON.stringify(n.Save.data), out = [];
    for (const [, rec] of list) {
      n.Save.data = n.Save.fix(JSON.parse(JSON.stringify(rec)));
      const p = n.Story.resumePoint();
      out.push(p ? { i: p.i, cp: !!p.cp } : null);
    }
    n.Save.data = JSON.parse(keep);
    return out;
  }, cases);
  const wrong = cases.map((c, i) => ({ case: c[0], want: c[2], got: got[i] })).filter((x) => !same(x.want, x.got));
  ok(`where it leads, case by case (${cases.length} cases)`, wrong.length === 0, wrong);

  /* 2. a first visit: no continue button, the plain "이야기 시작하기" (and the map button) */
  await boot();
  let t = await title();
  ok('first visit: only "이야기 시작하기" and "챕터 선택"', !t.cont && t.start === '이야기 시작하기' && t.startPrimary && t.chapters && t.shown, t);
  await shot('title-first');

  /* 3. chapter I finished: the button names chapter II and starts it from its beginning */
  await setSave({ done: done('mansion'), unlocked: 2 }); await boot();
  t = await title();
  ok('chapter I finished: "이어서 하기 · 제2장 · 장난감 왕국" first, the old start button becomes "처음부터"', t.cont && t.sub === '제2장 · 장난감 왕국' && t.start === '처음부터' && !t.startPrimary && t.chapters, t);
  await shot('title-ch1-done');
  await ev(() => { window.__nut.DEBUG.timeScale = 4; document.getElementById('btnTitleContinue').click(); });
  await until(() => { const n = window.__nut; return n.G.chapter === 2 && n.G.phase === 'explore' && n.G.mode === 'play'; }, 'chapter start');
  let s = await ev(() => { const n = window.__nut; return { ch: n.G.chapter, tier: n.TG.tier, title: !document.getElementById('screenTitle').hidden }; });
  ok('the click starts chapter II from tier 1', s.ch === 2 && s.tier === 1 && !s.title, s);

  /* 4. back to the title mid-chapter: it still names chapter II; a half-way save is picked up from the very tier */
  await ev(() => { const n = window.__nut; n.DEBUG.timeScale = 1; n.Story.toTitle(); });
  await page.waitForTimeout(600);
  t = await title();
  ok('back on the title from inside chapter II: still "제2장 · 장난감 왕국", nothing was finished', t.cont && t.sub === '제2장 · 장난감 왕국', t);
  await ev(() => { const n = window.__nut; n.Save.data.ch2 = { v: 1, tier: 3, time: 200, caught: 0 }; n.Save.write(); n.Story.toTitle(); });
  await page.waitForTimeout(500);
  t = await title();
  ok('a half-way save in chapter II shows the tier: "제2장 · 3단계부터"', t.cont && t.sub === '제2장 · 3단계부터', t);
  await shot('title-ch2-checkpoint');
  await ev(() => { window.__nut.DEBUG.timeScale = 4; document.getElementById('btnTitleContinue').click(); });
  await until(() => { const n = window.__nut; return n.G.chapter === 2 && n.G.phase === 'explore' && n.G.mode === 'play'; }, 'chapter start');
  s = await ev(() => { const n = window.__nut; return { ch: n.G.chapter, tier: n.TG.tier, found: Object.keys(n.TG.found).length, gates: n.Toy.W.gates.map((g) => g.open) }; });
  ok('the click resumes chapter II at tier 3 with the pieces of the first two tiers back in place', s.ch === 2 && s.tier === 3 && s.found === 6, s);

  /* 5. chapters III and IV */
  await ev(() => { const n = window.__nut; n.DEBUG.timeScale = 1; delete n.Save.data.ch2; n.Save.data.done.toys = { pieces: 12, time: 300, best: 300 }; n.Save.data.unlocked = 3; n.Save.write(); n.Story.toTitle(); });
  await page.waitForTimeout(500);
  t = await title();
  ok('chapters I-II finished: "제3장 · 눈송이의 숲"', t.cont && t.sub === '제3장 · 눈송이의 숲', t);
  await ev(() => { document.getElementById('btnTitleContinue').click(); });
  await until(() => window.__nut.G.chapter === 3 && window.__nut.G.mode !== 'title' && window.__nut.G.mode !== 'loading', 'chapter start');
  s = await ev(() => ({ ch: window.__nut.G.chapter, title: !document.getElementById('screenTitle').hidden }));
  ok('the click starts chapter III', s.ch === 3 && !s.title, s);

  await ev(() => { const n = window.__nut; n.Save.data.done.snow = { opened: 100, perfect: 10, total: 12, best: 10 }; n.Save.data.unlocked = 4; n.Save.data.ch4 = { v: 1, time: 150, done: { choco: { pass: true, ok: 5, total: 6, perfect: 20 }, coffee: { pass: true, pct: 80, parts: [80, 80, 80] } } }; n.Save.write(); n.Story.toTitle(); });
  await page.waitForTimeout(500);
  t = await title();
  ok('a half-way save in chapter IV shows the rehearsals: "제4장 · 리허설 2 / 3"', t.cont && t.sub === '제4장 · 리허설 2 / 3', t);
  await shot('title-ch4-checkpoint');
  await ev(() => { window.__nut.DEBUG.timeScale = 4; document.getElementById('btnTitleContinue').click(); });
  await until(() => { const n = window.__nut; return n.G.chapter === 4 && n.G.mode === 'play'; }, 'chapter start');
  s = await ev(() => { const n = window.__nut; return { ch: n.G.chapter, done: Object.keys(n.Sweet.done).sort().join() }; });
  ok('the click resumes chapter IV with the two finished rehearsals', s.ch === 4 && s.done === 'choco,coffee', s);

  /* 6. coming back from the map: the title still follows the saved record */
  await ev(() => { const n = window.__nut; n.DEBUG.timeScale = 1; n.Story.toTitle(); document.getElementById('btnChapters').click(); });
  await page.waitForTimeout(600);
  await ev(() => { document.getElementById('btnMapBack').click(); });
  await page.waitForTimeout(400);
  t = await title();
  ok('title -> map -> back keeps the button', t.cont && t.sub === '제4장 · 리허설 2 / 3' && t.shown, t);

  /* 7. chapter V next, then a finished story: the button goes away again, every chapter stays reachable from the map */
  await ev(() => { const n = window.__nut; delete n.Save.data.ch4; n.Save.data.done.sweets = { stars: 3, time: 500, best: 500 }; n.Save.data.unlocked = 5; n.Save.write(); n.Story.toTitle(); });
  await page.waitForTimeout(500);
  t = await title();
  ok('chapters I-IV finished: "제5장 · 설탕 요정의 궁전"', t.cont && t.sub === '제5장 · 설탕 요정의 궁전', t);
  await ev(() => { document.getElementById('btnTitleContinue').click(); });
  await until(() => window.__nut.G.chapter === 5 && window.__nut.G.mode !== 'title' && window.__nut.G.mode !== 'loading', 'chapter start');
  s = await ev(() => ({ ch: window.__nut.G.chapter, title: !document.getElementById('screenTitle').hidden }));
  ok('the click starts chapter V', s.ch === 5 && !s.title, s);
  await ev(() => { const n = window.__nut; n.Save.data.done.palace = { stars: 3, max: 3, time: 240, best: 240 }; n.Save.write(); n.Story.toTitle(); });
  await page.waitForTimeout(500);
  t = await title();
  ok('the whole story finished: back to "이야기 시작하기" (the map still has every chapter)', !t.cont && t.start === '이야기 시작하기' && t.startPrimary && t.chapters, t);
  await shot('title-all-done');

  /* 8. the real thing across a reload: what a returning player sees */
  await setSave({ done: done('mansion', 'toys'), unlocked: 3 }); await boot();
  t = await title();
  ok('a returning player (chapters I-II finished, page reloaded): "제3장 · 눈송이의 숲"', t.cont && t.sub === '제3장 · 눈송이의 숲' && t.start === '처음부터', t);
  await ev(() => { document.getElementById('btnStart').click(); });
  await until(() => window.__nut.G.chapter === 1 && window.__nut.G.mode !== 'title' && window.__nut.G.mode !== 'loading', 'chapter start');
  s = await ev(() => { const n = window.__nut; return { ch: n.G.chapter, unlocked: n.Save.data.unlocked, done: Object.keys(n.Save.data.done).join() }; });
  ok('"처음부터" starts chapter I and takes nothing from the record', s.ch === 1 && s.unlocked === 3 && s.done === 'mansion,toys', s);

  /* 9. the hidden ?open=all option: every chapter open for that visit, the saved record untouched */
  await setSave({ done: done('mansion'), unlocked: 2 });
  const url = (q) => 'file://' + path.join(ROOT, 'index.html') + q;
  const rowsOf = () => ev(() => document.getElementById('btnChapters').click()).then(() => page.waitForTimeout(700)).then(() => ev(() => [...document.querySelectorAll('#screenMap .toc-item')].map((b) => !b.classList.contains('locked'))));
  for (const [q, want, label] of [['', [true, true, false, false, false], 'no option: chapters I-II open'], ['?open=all', [true, true, true, true, true], '?open=all: every chapter open'], ['?x=1&open=all', [true, true, true, true, true], '?x=1&open=all: every chapter open'], ['?open=allx', [true, true, false, false, false], '?open=allx is not the option'], ['?open=none', [true, true, false, false, false], '?open=none is not the option']]) {
    await page.goto(url(q)); await waitTitle(); await page.waitForTimeout(400);
    const rows = await rowsOf();
    const raw = await h.stored();
    ok(label, same(rows, want) && !!raw && raw.unlocked === 2 && !!(raw.done && raw.done.mansion), { rows, storedUnlocked: raw && raw.unlocked });
  }
  await page.goto(url('?open=all')); await waitTitle(); await page.waitForTimeout(400);
  t = await title();
  ok('?open=all with chapter I finished: the title still leads to the first unfinished chapter (II)', t.cont && t.sub === '제2장 · 장난감 왕국', t);
  await ev(() => { document.getElementById('btnChapters').click(); });
  await page.waitForTimeout(500);
  await ev(() => { document.querySelectorAll('#screenMap .toc-item')[4].click(); });
  await page.waitForTimeout(400);
  const lock = await ev(() => ({ veilHidden: document.getElementById('mapLock').hidden, play: document.getElementById('btnPlayChapter').textContent, disabled: document.getElementById('btnPlayChapter').disabled }));
  ok('?open=all: chapter V can be picked on the map and its button works', lock.veilHidden && !lock.disabled && lock.play === '이야기 펼치기', lock);
  await ev(() => { document.getElementById('btnPlayChapter').click(); });
  await until(() => window.__nut.G.chapter === 5 && window.__nut.G.mode !== 'title' && window.__nut.G.mode !== 'loading', 'chapter start');
  const after = await h.stored();
  ok('?open=all: opening a chapter changes nothing in the saved record', !!after && after.unlocked === 2 && Object.keys(after.done).join() === 'mansion', { unlocked: after && after.unlocked, done: after && Object.keys(after.done).join() });

  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await h.finish();
  process.exit(fails ? 1 : 0);
})();
