// Chapters open one after another and the saved progress is still there when the player comes back. Checks what is read from the browser storage:
// a first visit, progress that was saved and reloaded, saves from the days when every chapter was open, damaged entries, a second tab that must never
// take a chapter away, and storage that cannot be used at all (private windows). The chapter endings themselves are checked in play-ch1 … play-ch5.
const { open } = require('./harness.cjs');
(async () => {
  const h = await open({ tag: 'unlock', mobile: true });   // a fresh browser: nothing saved yet
  const { ev, page, shot } = h;
  const KEY = 'nutcracker-clara-v1';
  let fails = 0;
  const ok = (name, cond, extra) => { if (!cond) fails++; console.log(cond ? 'PASS' : 'FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); };
  const boot = async () => { await page.reload(); await page.waitForFunction(() => window.__nut && window.__nut.G.mode === 'title', null, { timeout: 180000 }); };
  const openRows = async () => { await ev(() => document.getElementById('btnChapters').click()); await page.waitForTimeout(700); return ev(() => [...document.querySelectorAll('#screenMap .toc-item')].map((b) => !b.classList.contains('locked'))); };
  const setRaw = (raw) => ev(([k, v]) => localStorage.setItem(k, v), [KEY, raw]);
  const sane = () => ev(() => { const d = window.__nut.Save.data; return !!d.done && typeof d.done === 'object' && !Array.isArray(d.done) && Number.isInteger(d.unlocked) && d.unlocked >= 1 && d.unlocked <= 5; });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  /* 1. the rules, case by case */
  const matrix = [
    ['nothing saved', {}, 1], ['two chapters finished', { unlocked: 3 }, 3], ['number kept as text', { unlocked: '4' }, 4], ['not a number', { unlocked: 'abc' }, 1],
    ['negative', { unlocked: -4 }, 1], ['too large', { unlocked: 99 }, 5], ['fraction', { unlocked: 2.9 }, 2], ['null', { unlocked: null }, 1],
    ['"done" is null', { done: null }, 1], ['"done" is a list', { done: [1, 2] }, 1], ['"done" is text, unlocked kept', { done: 'x', unlocked: 2 }, 2],
    ['chapter I finished while every chapter was open', { done: { mansion: { stars: 12 } }, unlocked: 1 }, 2],
    ['chapter II finished', { done: { toys: { pieces: 12 } }, unlocked: 1 }, 3], ['chapter IV finished', { done: { sweets: { stars: 3 } } }, 5], ['chapter V finished', { done: { palace: { stars: 3 } } }, 5],
    ['chapter II checkpoint', { ch2: { v: 1, tier: 2 } }, 2], ['chapter IV checkpoint', { ch4: { v: 1, done: {} } }, 4],
    ['checkpoint that is not an object', { ch2: 'junk' }, 1], ['finished record that is not an object', { done: { toys: 1 } }, 1],
  ];
  const got = await ev((m) => m.map(([, d]) => { const r = window.__nut.Save.fix(JSON.parse(JSON.stringify(d))); return { u: r.unlocked, doneOk: !!r.done && typeof r.done === 'object' && !Array.isArray(r.done) }; }), matrix);
  const wrong = matrix.map((m, i) => ({ case: m[0], want: m[2], got: got[i] })).filter((x) => x.got.u !== x.want || !x.got.doneOk);
  ok(`the rules for what is read from storage (${matrix.length} cases)`, wrong.length === 0, wrong);

  /* 2. a first visit */
  let rows = await openRows();
  ok('first visit: only chapter I is open', same(rows, [true, false, false, false, false]), rows);

  /* 3. saved through the real write path, closed and opened again */
  await ev(() => {
    const n = window.__nut;
    n.Save.data.done.mansion = { stars: 12, time: 400, throws: 20, best: 400 };
    n.Save.data.done.toys = { pieces: 12, time: 300, caught: 0, best: 300 };
    n.Save.data.unlocked = 3; n.Save.write();
  });
  await boot();
  rows = await openRows();
  const back = await ev((k) => ({ mem: window.__nut.Save.data.unlocked, raw: JSON.parse(localStorage.getItem(k)).unlocked, done: Object.keys(window.__nut.Save.data.done).join() }), KEY);
  ok('coming back: chapters I–III are open, IV and V still locked, the finished chapters are remembered', same(rows, [true, true, true, false, false]) && back.mem === 3 && back.raw === 3 && back.done === 'mansion,toys', { rows, back });
  const recs = await ev(() => [...document.querySelectorAll('#screenMap .toc-state')].map((e) => e.textContent.trim()));
  ok('the map shows the finished chapters\' records', recs[0] === '12/12' && recs[1] === '12/12' && recs[2] === '눈송이 리듬' && recs[3] === '잠김', recs);
  await shot('map-after-return');

  /* 4. what an older version, or a damaged entry, may have left behind */
  const entries = [
    ['plain text', 'junk', [true, false, false, false, false]],
    ['an empty list', '[]', [true, false, false, false, false]],
    ['a number', '7', [true, false, false, false, false]],
    ['broken numbers', '{"unlocked":"abc","done":null,"sound":false}', [true, false, false, false, false]],
    ['cut off in the middle', '{"unlocked":3,"done":{"mansion"', [true, false, false, false, false]],
    ['too large', '{"unlocked":99}', [true, true, true, true, true]],
    ['made while every chapter was open: chapter II finished, "unlocked" still 1', '{"done":{"toys":{"pieces":12,"time":50,"best":50}},"unlocked":1}', [true, true, true, false, false]],
    ['made while every chapter was open: chapter IV saved half way', '{"ch4":{"v":1,"done":{},"time":10},"unlocked":1}', [true, true, true, true, false]],
  ];
  for (const [name, raw, want] of entries) {
    await setRaw(raw); await boot();
    const r = await openRows(), s = await sane();
    ok(`stored as ${name}`, same(r, want) && s, { rows: r, sane: s });
  }

  /* 5. an older tab that saves later must not take a chapter away */
  await setRaw('{"unlocked":1,"done":{}}'); await boot();   // this tab has now read "chapter I only"
  await setRaw(JSON.stringify({ unlocked: 3, done: { mansion: { stars: 12 }, toys: { pieces: 12 } } }));   // another tab finishes chapter II
  await ev(() => { const n = window.__nut; n.Save.data.sound = !n.Save.data.sound; n.Save.write(); });   // this tab saves something small afterwards
  const kept = await ev((k) => JSON.parse(localStorage.getItem(k)).unlocked, KEY);
  ok('an older tab saving afterwards leaves chapter III open', kept === 3, { kept });

  /* 6. storage that cannot be used (some private windows) */
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }); });
  await boot();
  const rowsA = await openRows();
  await ev(() => { const n = window.__nut; n.Save.data.unlocked = 2; n.Save.write(); n.Story.renderMap(); });
  const rowsB = await ev(() => [...document.querySelectorAll('#screenMap .toc-item')].map((b) => !b.classList.contains('locked')));
  ok('no usable storage: the game starts with chapter I open, and unlocking still works while the page stays open', same(rowsA, [true, false, false, false, false]) && same(rowsB, [true, true, false, false, false]), { rowsA, rowsB });

  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await h.finish();
  process.exit(fails ? 1 : 0);
})();
