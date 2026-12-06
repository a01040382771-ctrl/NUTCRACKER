// Chapter map: the chapters open one after another. A fresh save opens only chapter I; the other rows show a lock, their detail names the chapter to finish first,
// and their button is off and does nothing. As chapters are finished the next ones open, chapter V can be played from the map, the whole list fits a phone screen
// without scrolling, and the chapter pictures fill their frame on a phone (the renderer may be narrower than the picture).
const { open } = require('./harness.cjs');
(async () => {
  const h = await open({ tag: 'map', mobile: true });   // 390 × 844, pixel ratio 1, fresh saved data
  const { ev, shot, page } = h;
  let fails = 0;
  const ok = (name, cond, extra) => { if (!cond) fails++; console.log(cond ? 'PASS' : 'FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); };
  const openMap = async () => { await ev(() => document.getElementById('btnChapters').click()); await page.waitForTimeout(900); };
  const pick = (i) => ev((i) => { document.querySelectorAll('#screenMap .toc-item')[i].click(); }, i);
  const rows = () => ev(() => [...document.querySelectorAll('#screenMap .toc-item')].map((b) => ({
    locked: b.classList.contains('locked'), state: b.querySelector('.toc-state').textContent.trim(), bottom: Math.round(b.getBoundingClientRect().bottom),
  })));
  const detail = () => ev(() => ({
    title: document.getElementById('mapTitle').textContent, btn: document.getElementById('btnPlayChapter').textContent, off: document.getElementById('btnPlayChapter').disabled,
    veil: !document.getElementById('mapLock').hidden, lock: document.getElementById('mapLockText').textContent, cont: !document.getElementById('btnContinue').hidden,
  }));
  const finished = (n) => ev((n) => { window.__nut.Save.data.unlocked = n; window.__nut.Story.renderMap(); }, n);   // "chapters I … n-1 are finished"

  await openMap();
  const fresh = await ev(() => window.__nut.Save.data.unlocked);
  let list = await rows();
  ok('fresh save: only chapter I is open, the other four rows are locked', list.length === 5 && !list[0].locked && list.slice(1).every((r) => r.locked && r.state === '잠김') && fresh === 1, { locked: list.map((r) => r.locked), states: list.map((r) => r.state), saved: fresh });
  ok('the whole list fits the 390 × 844 screen without scrolling', list[4].bottom <= 844 - 8, { lastRowBottom: list[4].bottom });

  /* a locked chapter says which chapter to finish first, and its button does nothing */
  const want = ['', '크리스마스 저택을 마치면 열려요', '장난감 왕국을 마치면 열려요', '눈송이의 숲을 마치면 열려요', '과자의 왕국을 마치면 열려요'];
  const seen = []; let lockOk = true;
  for (let i = 1; i < 5; i++) { await pick(i); const d = await detail(); seen.push(d); if (!(d.veil && d.lock === want[i] && d.btn === '잠겨 있어요' && d.off && !d.cont)) lockOk = false; }
  ok('chapters II–V: the veil names the chapter to finish first, the button says "잠겨 있어요" and is off', lockOk, seen.map((d) => [d.title, d.lock, d.btn, d.off]));
  await pick(3);
  await shot('map-locked-ch4');
  const before = await ev(() => ({ mode: window.__nut.G.mode, chapter: window.__nut.G.chapter }));
  await ev(() => { document.getElementById('btnPlayChapter').click(); document.getElementById('btnContinue').click(); });
  await page.waitForTimeout(800);
  const after = await ev(() => ({ mode: window.__nut.G.mode, chapter: window.__nut.G.chapter, map: !document.getElementById('screenMap').hidden }));
  ok("pressing a locked chapter's buttons starts nothing: the map stays open", after.mode === before.mode && after.chapter === before.chapter && after.map, { before, after });
  await pick(0);
  const d1 = await detail();
  ok('chapter I can be played straight away', d1.title === '크리스마스 저택' && !d1.veil && !d1.off && d1.btn === '이야기 펼치기', d1);

  /* finishing chapters opens the next ones, one by one */
  const steps = [[2, [false, false, true, true, true]], [3, [false, false, false, true, true]], [4, [false, false, false, false, true]], [5, [false, false, false, false, false]]];
  for (const [n, locked] of steps) {
    await finished(n); list = await rows();
    ok(`${n - 1} chapter${n > 2 ? 's' : ''} finished: ${n} open, ${5 - n} locked`, JSON.stringify(list.map((r) => r.locked)) === JSON.stringify(locked), list.map((r) => r.state));
  }
  await finished(4); await pick(4);
  const lockV = await detail();
  ok('chapters I–III finished: chapter V still asks for chapter IV first', lockV.veil && lockV.lock === '과자의 왕국을 마치면 열려요' && lockV.off, lockV);
  await finished(5);

  await pick(3);
  const d4 = await detail();
  ok('chapter IV can be played once chapter III is finished', d4.title === '과자의 왕국' && !d4.veil && !d4.off && d4.btn === '이야기 펼치기', d4);
  await pick(4);
  const d5 = await detail();
  ok('chapter V can be played from the map once chapter IV is finished: the dream gala', d5.title === '설탕 요정의 궁전' && !d5.veil && d5.btn === '이야기 펼치기' && (await rows())[4].state === '꿈의 대공연', d5);

  await pick(0);
  await page.waitForTimeout(300);
  const pic = await page.evaluate(async () => {
    const im = new Image(); im.src = document.getElementById('mapImg').src; await im.decode();
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
    const x0 = Math.floor(cv.width * 0.75), d = c.getImageData(x0, 0, cv.width - x0, cv.height).data;
    let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 16 && d[i + 1] < 16 && d[i + 2] < 16) dark++;
    return { w: im.naturalWidth, h: im.naturalHeight, darkShareRightQuarter: +(dark / (d.length / 4)).toFixed(3) };
  });
  ok('the chapter I picture fills its frame on a phone (no black strip on the right)', pic.darkShareRightQuarter < 0.1, pic);
  await shot('map-ch1-phone');

  /* chapter IV really starts from the map… */
  await pick(3);
  await ev(() => { window.__nut.DEBUG.timeScale = 4; document.getElementById('btnPlayChapter').click(); });
  let started = false;
  for (let t = 0; t < 120 && !started; t++) { await page.waitForTimeout(1000); started = await ev(() => window.__nut.G.chapter === 4 && window.__nut.G.mode === 'cutscene'); }
  ok('chapter IV starts from the map once it is open', started, { chapter: await ev(() => window.__nut.G.chapter), mode: await ev(() => window.__nut.G.mode) });

  /* …and so does chapter V, with the stage built the first time it opens */
  await ev(() => { window.__nut.Story.toTitle(); });
  await openMap(); await pick(4);
  await ev(() => { document.getElementById('btnPlayChapter').click(); });
  let gala = false;
  for (let t = 0; t < 180 && !gala; t++) { await page.waitForTimeout(1000); gala = await ev(() => window.__nut.G.chapter === 5 && window.__nut.Recital.running && window.__nut.G.phase === 'show'); }
  ok('chapter V starts from the map once it is open and act I is running', gala, { chapter: await ev(() => window.__nut.G.chapter), phase: await ev(() => window.__nut.G.phase) });
  await shot('map-ch5-started');

  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await h.finish();
  process.exit(fails ? 1 : 0);
})();
